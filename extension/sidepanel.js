const $ = (id) => document.getElementById(id);
let videos = [];
let done = {};        // slug -> true (posted on the current platform)
let platform = "yt";  // "yt" | "fb"
const doneKey = () => (platform === "fb" ? "doneFb" : "done");
const FB_CREATE = "https://www.facebook.com/reels/create/";
const FB_BULK = "https://www.facebook.com/professional_dashboard/bulk_upload/";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
// Facebook caption: title without hashtags + description without #shorts (or fb_description if given).
const fbCaption = (v) => v.fb_description || [
  (v.title || "").replace(/\s*#\S+/g, "").trim(),
  (v.description || "").replace(/(^|\s)#shorts\b/gi, "").replace(/[ \t]+\n/g, "\n").trim(),
].filter(Boolean).join("\n\n");
let selected = null;  // slug currently being uploaded (highlighted)
let dirHandle = null; // FileSystemDirectoryHandle of the video folder
let busy = false;
let picked = new Set();
let batchRunning = false;
let stopRequested = false;

const norm = (s) => (s || "").trim().toLowerCase();
// Short label on each card: leading number of the slug ("07-abc" → "07"), else the position in the list.
const num = (slug) => (/^\d+/.exec(slug) || [String(videos.findIndex((v) => v.slug === slug) + 1)])[0];
const VIDEO_RE = /\.(mp4|mov|m4v|webm)$/i;
const PRIVACY = { UNLISTED: "Không công khai", PRIVATE: "Riêng tư", PUBLIC: "Công khai" };
const CHUNK = 4 * 1024 * 1024; // bytes per message

// ---------- folder handle persisted in IndexedDB ----------
function idb() {
  return new Promise((res, rej) => {
    const r = indexedDB.open("upload-helper", 1);
    r.onupgradeneeded = () => r.result.createObjectStore("kv");
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
}
async function kv(key, value) {
  const db = await idb();
  return new Promise((res, rej) => {
    const tx = db.transaction("kv", value === undefined ? "readonly" : "readwrite");
    const st = tx.objectStore("kv");
    const r = value === undefined ? st.get(key) : st.put(value, key);
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
}

const hasFolderPermission = async () =>
  !!dirHandle && (await dirHandle.queryPermission({ mode: "read" }).catch(() => "denied")) === "granted";
// Kept for uploadOne: by then askPermission() has already run, so this only re-checks.
const ensureFolderPermission = hasFolderPermission;

// Chrome drops folder read access after a restart and only re-grants it on a user click.
// askPermission() resolves true right away if access is still there; otherwise it opens the
// permission modal and resolves when the user allows (true) or dismisses it (false).
let permResolve = null;
async function askPermission() {
  if (!dirHandle) return false;
  if (await hasFolderPermission()) return true;
  $("permName").textContent = dirHandle.name;
  $("permMsg").textContent = "";
  $("perm").hidden = false;
  return new Promise((res) => { permResolve = res; });
}
function closePerm(ok) {
  $("perm").hidden = true;
  const r = permResolve; permResolve = null;
  if (r) r(ok);
}
$("permAllow").onclick = async () => {
  const st = await dirHandle.requestPermission({ mode: "read" }).catch(() => "denied");
  if (st !== "granted") { $("permMsg").textContent = "Chrome chưa cấp quyền. Bấm “Cho phép” lần nữa và chọn “Xem tệp / Cho phép”."; return; }
  await refreshList();
  render();
  closePerm(true);
};
$("permOther").onclick = () => { closePerm(false); pickFolder(); };
$("permClose").onclick = () => closePerm(false);
$("perm").onclick = (e) => { if (e.target === $("perm")) closePerm(false); };

$("pickFolder").onclick = () => pickFolder();
async function pickFolder() {
  try {
    dirHandle = await window.showDirectoryPicker({ id: "videos", mode: "read" });
    await kv("dir", dirHandle);
    showFolder();
    await refreshList();
    render();
  } catch (e) {
    if (e.name !== "AbortError") setStatus("Không chọn được thư mục: " + e.message, "err");
  }
}

function showFolder() {
  $("folderName").textContent = dirHandle ? "📁 " + dirHandle.name : "Chưa chọn thư mục video";
  $("pickFolder").textContent = dirHandle ? "Đổi" : "Chọn thư mục";
}

// ---------- data ----------
async function load() {
  const st = await chrome.storage.local.get(["done", "doneFb", "platform", "settings"]);
  chrome.storage.local.remove("customVideos"); // left over from ≤0.8 "Nhập danh sách .json"
  platform = st.platform === "fb" ? "fb" : "yt";
  done = st[doneKey()] || {};
  applySettings(st.settings || {});
  dirHandle = (await kv("dir").catch(() => null)) || null;
  showFolder();
  await refreshList();
  showPlatform();
  render();
}

// Where the video list comes from, first match wins:
//   1. videos.json inside the chosen video folder (what an AI assistant generates)
//   2. extension/videos.json bundled with the extension (optional, git-ignored)
//   3. every video file in the folder, titled by file name
// Without read access (after a Chrome restart) the last list read from the same folder is shown;
// it is re-read for real once the user allows access when uploading.
async function refreshList() {
  const folderOk = await hasFolderPermission();
  let list = null, src = "";
  if (folderOk) {
    try {
      list = await readFolderJson();
      if (list) src = `videos.json trong 📁 ${dirHandle.name}`;
    } catch (e) { setStatus(`videos.json trong thư mục bị lỗi: ${e.message}`, "err"); }
  } else if (dirHandle) {
    const { listCache } = await chrome.storage.local.get("listCache");
    if (listCache && listCache.folder === dirHandle.name && Array.isArray(listCache.list)) { list = listCache.list; src = listCache.src; }
  }
  if (!list) {
    const bundled = await fetch(chrome.runtime.getURL("videos.json")).then((r) => r.json()).catch(() => null);
    if (Array.isArray(bundled) && bundled.length) { list = bundled; src = "videos.json đi kèm extension"; }
  }
  if (!list && folderOk) {
    list = await listFolderVideos();
    src = `${list.length} file video trong thư mục (chưa có videos.json, tiêu đề lấy theo tên file)`;
  }
  videos = normalize(list || []);
  if (folderOk && list) chrome.storage.local.set({ listCache: { folder: dirHandle.name, src, list } });
  const el = $("source");
  el.onclick = null; el.style.cursor = "";
  if (dirHandle && !folderOk && !videos.length) {
    el.textContent = "📁 Cần cấp quyền đọc thư mục để hiện danh sách. Bấm vào đây.";
    el.style.cursor = "pointer";
    el.onclick = () => askPermission();
  } else {
    el.textContent = videos.length ? "Danh sách: " + src : "Chưa có video. Bấm “Chọn thư mục” và chọn thư mục chứa file .mp4 (kèm videos.json nếu có).";
  }
}

async function readFolderJson() {
  let fh;
  try { fh = await dirHandle.getFileHandle("videos.json"); } catch { return null; }
  const data = JSON.parse(await (await fh.getFile()).text());
  if (!Array.isArray(data)) throw new Error("phải là một mảng [ … ]");
  return data;
}

async function listFolderVideos() {
  const out = [];
  for await (const h of dirHandle.values()) if (h.kind === "file" && VIDEO_RE.test(h.name)) out.push({ file: h.name });
  return out.sort((a, b) => a.file.localeCompare(b.file, undefined, { numeric: true }));
}

// Fill in missing fields so a minimal entry like { "file": "a.mp4" } still works.
function normalize(list) {
  const seen = new Set();
  return list.filter((v) => v && typeof v.file === "string" && v.file.trim()).map((v) => {
    const base = v.file.replace(VIDEO_RE, "");
    let slug = String(v.slug || base);
    while (seen.has(slug)) slug += "-2";
    seen.add(slug);
    return { ...v, slug, title: String(v.title || base), description: String(v.description || "") };
  });
}

// ---------- settings (persisted) ----------
function applySettings(s) {
  $("privacy").value = PRIVACY[s.privacy] ? s.privacy : "UNLISTED";
  if (s.delayMin) $("delayMin").value = s.delayMin;
  if (s.delayMax) $("delayMax").value = s.delayMax;
}
function saveSettings() {
  return chrome.storage.local.set({ settings: { privacy: $("privacy").value, delayMin: +$("delayMin").value, delayMax: +$("delayMax").value } });
}
$("privacy").onchange = () => {
  if ($("privacy").value === "PUBLIC" && !confirm("Video sẽ được đăng CÔNG KHAI ngay, bạn sẽ không kịp kiểm tra trước.\nTiếp tục?")) $("privacy").value = "UNLISTED";
  saveSettings(); showPlatform();
};
$("delayMin").onchange = $("delayMax").onchange = saveSettings;

function render() {
  const q = norm($("search").value);
  const hide = $("hideDone").checked;
  const list = $("list");
  list.innerHTML = "";
  for (const v of videos) {
    if (hide && done[v.slug]) continue;
    if (q && !norm(v.slug + " " + v.title).includes(q)) continue;
    const el = document.createElement("div");
    el.className = "item" + (v.slug === selected && busy ? " working" : "") + (done[v.slug] ? " done" : "");
    el.innerHTML = `<input type="checkbox" class="pick"><span class="num"></span><span class="t"></span>` +
      `<span class="acts"><button class="ibtn up" title="Upload riêng video này">⬆</button>` +
      `<button class="ibtn rs" title="Reset: bỏ đánh dấu đã đăng để đăng lại">↺</button></span>`;
    const cb = el.querySelector(".pick");
    cb.checked = picked.has(v.slug);
    cb.disabled = !!done[v.slug] || batchRunning;
    const toggle = () => { if (cb.disabled) return; picked.has(v.slug) ? picked.delete(v.slug) : picked.add(v.slug); render(); };
    cb.onclick = (e) => { e.stopPropagation(); e.preventDefault(); toggle(); };
    el.onclick = toggle;
    el.querySelector(".num").textContent = num(v.slug);
    el.querySelector(".t").textContent = v.title;
    el.title = v.file || v.slug;
    const up = el.querySelector(".up"), rs = el.querySelector(".rs");
    up.disabled = busy || !!done[v.slug];
    up.title = done[v.slug] ? "Đã đăng — bấm ↺ để reset trước khi đăng lại" : "Upload riêng video này";
    rs.disabled = busy || !done[v.slug];
    up.onclick = (e) => { e.stopPropagation(); uploadSingle(v); };
    rs.onclick = (e) => { e.stopPropagation(); resetOne(v); };
    list.appendChild(el);
  }
  $("progress").textContent = `${videos.filter((v) => done[v.slug]).length}/${videos.length} đã đăng`;
  updatePicked();
}

function setStatus(msg, kind = "") {
  $("status").textContent = msg;
  $("status").className = "status " + kind;
}

// ---------- talking to the YouTube Studio / Facebook tab ----------
const TAB_RE = { yt: /^https:\/\/studio\.youtube\.com\//, fb: /^https:\/\/(www|web)\.facebook\.com\// };
const SITE = () => (platform === "fb" ? "Facebook" : "YouTube Studio");
async function studioTab() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  return tab && tab.url && TAB_RE[platform].test(tab.url) ? tab : null;
}
const send = (tab, msg) => chrome.tabs.sendMessage(tab.id, msg);

// Follow the site in the active tab: Facebook tab → Facebook mode, YouTube Studio tab → YouTube mode.
async function followActiveTab() {
  if (busy) return;
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true }).catch(() => []);
  const site = tab?.url && Object.keys(TAB_RE).find((k) => TAB_RE[k].test(tab.url));
  if (site && site !== platform) await switchPlatform(site);
}

// Runs every 1.5s: keep the panel on the platform of the active tab (YouTube Studio ↔ Facebook).
async function pollState() {
  await followActiveTab();
}

function toBase64(bytes) {
  let s = "";
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
  return btoa(s);
}

// Upload one video; throws Error(msg) on failure, returns content-script result.
async function readVideo(v) {
  try { return await (await dirHandle.getFileHandle(v.file)).getFile(); }
  catch { throw new Error(`Không thấy file ${v.file} trong thư mục ${dirHandle.name}.`); }
}
async function markDone(v) {
  done[v.slug] = true;
  await chrome.storage.local.set({ [doneKey()]: done });
  render();
}

async function uploadOne(v, tab, autoFinish, log) {
  if (!(await ensureFolderPermission())) throw new Error("Chưa được cấp quyền đọc thư mục.");
  const st = await send(tab, { type: "status" }).catch(() => null);
  if (!st) throw new Error(`Tải lại trang ${SITE()} rồi thử lại.`);
  if (st.details) throw new Error("Hộp thoại đang có video khác. Đóng nó rồi thử lại.");
  const file = await readVideo(v);
  if (platform === "fb") {
    log("Đang mở trang tạo thước phim…");
    await openFbComposer(tab, st.loadId);
    v = { ...v, fb_description: fbCaption(v) };
  } else if (!st.dialog) {
    log("Đang mở hộp thoại tải lên…");
    const o = await send(tab, { type: "open" });
    if (!o.ok) throw new Error(o.msg);
  }
  const bytes = new Uint8Array(await file.arrayBuffer());
  const n = Math.ceil(bytes.length / CHUNK), id = Date.now() + "-" + Math.random().toString(36).slice(2);
  for (let i = 0; i < n; i++) {
    log(`Đang gửi file… ${Math.round((i / n) * 100)}%`);
    await send(tab, { type: "chunk", id, i, n, data: toBase64(bytes.subarray(i * CHUNK, (i + 1) * CHUNK)) });
  }
  const site = platform === "fb" ? "Facebook" : "YouTube";
  log(autoFinish ? `${site} đang nhận file, điền thông tin và ${platform === "fb" ? "đăng" : "lưu"}…` : `Đang chờ ${site} nhận file…`);
  const r = await send(tab, { type: "upload", id, name: file.name, mime: file.type, video: v, autoFinish, privacy: $("privacy").value });
  if (!r.ok) throw new Error(r.msg);
  if (r.finished) await markDone(v);
  return r;
}

// Load a fresh Facebook page (reels/create or bulk upload) and wait until its file input exists.
async function openFbComposer(tab, oldLoadId, url = FB_CREATE) {
  await chrome.tabs.update(tab.id, { url });
  for (let t = 0; t < 40000; t += 500) {
    await sleep(500);
    const st = await send(tab, { type: "status" }).catch(() => null);
    if (st && st.loadId !== oldLoadId && st.input) return st;
  }
  throw new Error("Không mở được trang tải video của Facebook. Kiểm tra đã đăng nhập chưa; muốn đăng lên Page thì chuyển sang Page trước rồi thử lại.");
}

function preflight(tab) {
  if (!tab && platform === "fb") return "Chưa thấy tab Facebook. Mở facebook.com, đăng nhập (muốn đăng lên Page thì chuyển sang Page trước) rồi bấm lại.";
  if (!tab) return "Chưa thấy tab YouTube Studio. Mở studio.youtube.com, đăng nhập đúng kênh rồi bấm lại (hoặc mở tab facebook.com để đăng lên Facebook).";
  if (!dirHandle) return "Bấm “Chọn thư mục” và chọn thư mục chứa video trước.";
  return null;
}
function setBusy(b) {
  busy = b;
  $("batchStart").disabled = b || !picked.size;
  $("batchStop").hidden = !b || !batchRunning;
  render();
}

// Per-card ⬆: upload just this video (auto-finish like batch mode).
async function uploadSingle(v) {
  if (busy) return;
  await followActiveTab();
  const tab = await studioTab();
  const err = preflight(tab);
  if (err) return setStatus(err, "err");
  if (!(await askPermission())) return setStatus("Chưa cấp quyền đọc thư mục nên chưa đăng.", "err");
  v = videos.find((x) => x.slug === v.slug) || v; // list was re-read after permission was granted
  selected = v.slug;
  setBusy(true);
  try {
    const r = await uploadOne(v, tab, true, (m) => setStatus(`${num(v.slug)} · ${m}`));
    setStatus(r.msg, "ok");
    batchLog(`${v.slug}: ${r.msg}`, "ok");
  } catch (e) {
    setStatus(`${v.slug}: ${e.message}`, "err");
    batchLog(`${v.slug}: ${e.message}`, "err");
  } finally {
    selected = null;
    setBusy(false);
  }
}

// Per-card ↺: forget that this video was posted on the current platform so it can be uploaded again.
async function resetOne(v) {
  if (busy || !done[v.slug]) return;
  const where = platform === "fb" ? "Facebook" : "YouTube";
  if (!confirm(`Reset “${v.title}”?\nVideo sẽ được coi là CHƯA đăng trên ${where} để bạn đăng lại.\n(Bản đã đăng sai trên ${where} bạn tự xoá nếu cần.)`)) return;
  delete done[v.slug];
  await chrome.storage.local.set({ [doneKey()]: done });
  setStatus(`Đã reset ${v.slug} — có thể đăng lại.`, "ok");
  batchLog(`Reset ${v.slug} trên ${where}.`);
  render();
}

// ---------- batch ----------

function batchLog(msg, kind = "") {
  const li = document.createElement("div");
  li.className = "blog " + kind;
  li.textContent = new Date().toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit", second: "2-digit" }) + "  " + msg;
  $("batchLog").prepend(li);
}
function updatePicked() {
  $("pickedCount").textContent = picked.size ? `Đã chọn ${picked.size} video` : "Tích chọn video để đăng hàng loạt";
  $("batchStart").disabled = busy || !picked.size;
}
async function countdown(sec) {
  for (let s = sec; s > 0; s--) {
    if (stopRequested) return;
    $("batchNow").textContent = `Nghỉ ${s}s trước video tiếp theo…`;
    await new Promise((r) => setTimeout(r, 1000));
  }
}

$("pickAll").onclick = () => {
  picked = new Set(videos.filter((v) => !done[v.slug]).map((v) => v.slug));
  render();
};
$("pickNone").onclick = () => { picked.clear(); render(); };
$("batchStop").onclick = () => { stopRequested = true; $("batchNow").textContent = "Sẽ dừng sau khi xong video đang chạy…"; };

$("batchStart").onclick = async () => {
  if (busy || !picked.size) return;
  await followActiveTab();
  const tab = await studioTab();
  const err = preflight(tab);
  if (err) return batchLog(err, "err");
  if (!(await askPermission())) return batchLog("Chưa cấp quyền đọc thư mục nên chưa đăng.", "err");
  const queue = videos.filter((v) => picked.has(v.slug) && !done[v.slug]);
  if (platform === "fb") return fbBulk(queue, tab);
  const minD = Math.max(10, +$("delayMin").value || 60), maxD = Math.max(minD, +$("delayMax").value || 120);
  batchRunning = true; stopRequested = false; setBusy(true);
  let ok = 0, fail = 0;
  batchLog(`Bắt đầu đăng ${queue.length} video lên ${platformLabel()}.`);
  for (let i = 0; i < queue.length && !stopRequested; i++) {
    const v = queue[i];
    selected = v.slug; render();
    $("batchNow").textContent = `(${i + 1}/${queue.length}) ${v.slug}`;
    try {
      const r = await uploadOne(v, tab, true, (m) => { $("batchNow").textContent = `(${i + 1}/${queue.length}) ${m}`; });
      ok++; picked.delete(v.slug);
      batchLog(r.msg, "ok");
    } catch (e) {
      fail++;
      batchLog(`${v.slug}: ${e.message}`, "err");
      batchLog(`Dừng hàng loạt để bạn kiểm tra trên ${SITE()}.`, "err");
      break;
    }
    if (i < queue.length - 1) await countdown(Math.round(minD + Math.random() * (maxD - minD)));
  }
  batchLog(`Kết thúc: ${ok} thành công, ${fail} lỗi${stopRequested ? " (đã dừng theo yêu cầu)" : ""}.`, fail ? "err" : "ok");
  $("batchNow").textContent = "";
  batchRunning = false; stopRequested = false; setBusy(false);
  render();
};

// Facebook: one pass through Professional Dashboard → Bulk upload.
async function fbBulk(queue, tab) {
  batchRunning = true; setBusy(true);
  const now = (m) => { $("batchNow").textContent = m; };
  try {
    batchLog(`Tải lên hàng loạt ${queue.length} video qua trang Bulk upload của Facebook.`);
    const files = [];
    for (const v of queue) files.push({ v, file: await readVideo(v) });
    const st = await send(tab, { type: "status" }).catch(() => null);
    now("Đang mở trang Tải lên hàng loạt…");
    await openFbComposer(tab, st?.loadId, FB_BULK);
    const meta = [];
    for (const [k, { v, file }] of files.entries()) {
      const bytes = new Uint8Array(await file.arrayBuffer());
      const n = Math.ceil(bytes.length / CHUNK), id = `${Date.now()}-${k}`;
      for (let i = 0; i < n; i++) {
        now(`Đang gửi ${file.name} (${k + 1}/${files.length})… ${Math.round((i / n) * 100)}%`);
        await send(tab, { type: "chunk", id, i, n, data: toBase64(bytes.subarray(i * CHUNK, (i + 1) * CHUNK)) });
      }
      const fb = { ...v, fb_description: fbCaption(v) };
      meta.push({ id, name: file.name, mime: file.type, title: fb.title.replace(/\s*#\S+/g, "").trim(), caption: fb.fb_description, slug: v.slug });
    }
    now("Facebook đang nhận file, đang điền mô tả…");
    const r = await send(tab, { type: "bulk", files: meta });
    if (!r.ok) throw new Error(r.msg);
    for (const x of r.results) {
      const m = meta.find((f) => f.name === x.name);
      if (x.ok) { done[m.slug] = true; picked.delete(m.slug); }
      batchLog(`${x.name}: ${x.ok ? "đã điền " + x.did.join(", ") : "chưa điền được mô tả — dán thủ công (nút Copy)"}`, x.ok ? "ok" : "err");
    }
    await chrome.storage.local.set({ [doneKey()]: done });
    batchLog(r.msg + " Video điền xong đã được đánh dấu “Đã đăng” — bỏ tích nếu bạn không đăng.", "ok");
    if (r.results.some((x) => !x.ok)) batchLog("Nếu điền lỗi: bấm “Copy thông tin trang” và gửi cho AI của bạn để sửa.", "err");
  } catch (e) {
    batchLog(e.message, "err");
  } finally {
    now("");
    batchRunning = false; setBusy(false);
    render();
  }
}

// Copy a text snapshot of the open YouTube Studio / Facebook page so an AI assistant can fix selectors.
$("dump").onclick = async () => {
  await followActiveTab();
  const tab = await studioTab();
  if (!tab) return setStatus("Hãy mở tab YouTube Studio hoặc Facebook đang bị lỗi.", "err");
  const r = await send(tab, { type: "dump" }).catch(() => null);
  if (!r) return setStatus(`Tải lại trang ${SITE()} rồi thử lại.`, "err");
  const head = `Upload Helper v${chrome.runtime.getManifest().version} · ${SITE()} · ${navigator.language}\n`;
  await navigator.clipboard.writeText(head + r.text);
  setStatus(`Đã copy thông tin trang (${r.text.split("\n").length} dòng). Dán cho AI của bạn kèm mô tả lỗi.`, "ok");
};

// ---------- buy-me-a-coffee modal ----------
$("coffeeBtn").onclick = () => { $("coffee").hidden = false; };
$("coffeeClose").onclick = () => { $("coffee").hidden = true; };
$("coffee").onclick = (e) => { if (e.target === $("coffee")) $("coffee").hidden = true; };
document.addEventListener("keydown", (e) => { if (e.key === "Escape") { $("coffee").hidden = true; showGuide(false); if (!$("perm").hidden) closePerm(false); } });
$("copyAcct").onclick = async () => {
  await navigator.clipboard.writeText("109883608362");
  $("copyAcct").textContent = "✓ Đã copy";
  setTimeout(() => { $("copyAcct").textContent = "Copy STK"; }, 2000);
};

// ---------- in-panel guide ----------
const REPO_URL = "https://github.com/TranNhutKhaKHTN/youtube-helper";
const AI_PROMPT = `Đọc AGENTS.md trong repo ${REPO_URL} rồi giúp tôi tạo file videos.json cho extension Upload Helper.
Thư mục video của tôi: <dán đường dẫn thư mục>
Kênh của tôi nói về: <chủ đề, tên series, ngôn ngữ>
Viết tiêu đề và mô tả hấp dẫn cho từng video, rồi chạy scripts/validate.mjs để kiểm tra.`;
const showGuide = (open) => { $("guide").hidden = !open; };
$("helpBtn").onclick = () => showGuide(true);
$("guideClose").onclick = $("guideDone").onclick = () => showGuide(false);
$("copyPrompt").onclick = async () => {
  await navigator.clipboard.writeText(AI_PROMPT);
  $("copyPrompt").textContent = "✓ Đã copy, dán vào AI của bạn";
  setTimeout(() => { $("copyPrompt").textContent = "Copy câu lệnh gửi AI"; }, 2500);
};

$("search").oninput = render;
// Re-read videos.json whenever the panel gets focus, so edits made by an AI show up without re-picking the folder.
window.addEventListener("focus", async () => { if (!busy) { await refreshList(); render(); } });
$("hideDone").onchange = render;



// ---------- platform switch ----------
function platformLabel() {
  return platform === "fb" ? "Facebook (trang Tải lên hàng loạt)" : `YouTube (${PRIVACY[$("privacy").value]})`;
}
function showPlatform() {
  document.querySelectorAll(".tab").forEach((t) => t.classList.toggle("on", t.dataset.p === platform));
  document.querySelector(".delays").hidden = platform === "fb";
  document.querySelectorAll(".ytonly").forEach((el) => { el.hidden = platform === "fb"; });
  pollState();
}

document.querySelectorAll(".tab").forEach((t) => {
  t.onclick = () => { if (!busy) switchPlatform(t.dataset.p); };
});

async function switchPlatform(p) {
  if (p === platform) return;
  platform = p;
  const st = await chrome.storage.local.get(doneKey());
  done = st[doneKey()] || {};
  for (const slug of picked) if (done[slug]) picked.delete(slug); // keep picks that are still to post here
  await chrome.storage.local.set({ platform });
  setStatus("");
  showPlatform();
  render();
}

load().then(() => setInterval(pollState, 1500));
