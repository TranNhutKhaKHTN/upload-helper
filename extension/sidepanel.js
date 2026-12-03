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
let selected = null;  // slug
let dirHandle = null; // FileSystemDirectoryHandle of the video folder
let busy = false;
let picked = new Set();
let batchRunning = false;
let stopRequested = false;

const norm = (s) => (s || "").trim().toLowerCase();
const num = (slug) => slug.split("-")[0];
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

async function ensureFolderPermission() {
  if (!dirHandle) return false;
  if ((await dirHandle.queryPermission({ mode: "read" })) === "granted") return true;
  return (await dirHandle.requestPermission({ mode: "read" })) === "granted";
}

$("pickFolder").onclick = async () => {
  try {
    dirHandle = await window.showDirectoryPicker({ id: "videos", mode: "read" });
    await kv("dir", dirHandle);
    showFolder();
  } catch (e) {
    if (e.name !== "AbortError") setStatus("Không chọn được thư mục: " + e.message, "err");
  }
};

function showFolder() {
  $("folderName").textContent = dirHandle ? "📁 " + dirHandle.name : "Chưa chọn thư mục video";
  $("pickFolder").textContent = dirHandle ? "Đổi" : "Chọn thư mục";
}

// ---------- data ----------
async function load() {
  const st = await chrome.storage.local.get(["customVideos", "done", "doneFb", "platform"]);
  platform = st.platform === "fb" ? "fb" : "yt";
  done = st[doneKey()] || {};
  videos = Array.isArray(st.customVideos) && st.customVideos.length
    ? st.customVideos
    : await (await fetch(chrome.runtime.getURL("videos.json"))).json();
  dirHandle = (await kv("dir").catch(() => null)) || null;
  showFolder();
  showPlatform();
  render();
}

function render() {
  const q = norm($("search").value);
  const hide = $("hideDone").checked;
  const list = $("list");
  list.innerHTML = "";
  for (const v of videos) {
    if (hide && done[v.slug]) continue;
    if (q && !norm(v.slug + " " + v.title).includes(q)) continue;
    const el = document.createElement("div");
    el.className = "item" + (v.slug === selected ? " active" : "") + (done[v.slug] ? " done" : "");
    el.innerHTML = `<input type="checkbox" class="pick"><span class="num"></span><span class="t"></span>`;
    const cb = el.querySelector(".pick");
    cb.checked = picked.has(v.slug);
    cb.disabled = !!done[v.slug] || batchRunning;
    cb.onclick = (e) => { e.stopPropagation(); cb.checked ? picked.add(v.slug) : picked.delete(v.slug); updatePicked(); };
    el.querySelector(".num").textContent = num(v.slug);
    el.querySelector(".t").textContent = v.title;
    el.onclick = () => { selected = v.slug; setStatus(""); render(); };
    list.appendChild(el);
  }
  $("progress").textContent = `${videos.filter((v) => done[v.slug]).length}/${videos.length} đã đăng`;
  updatePicked();
  const v = videos.find((x) => x.slug === selected);
  $("detail").hidden = !v;
  if (!v) return;
  $("dSlug").textContent = v.file || v.slug;
  $("dTitle").textContent = v.title;
  $("tLen").textContent = `(${v.title.length}/100)`;
  $("dDesc").textContent = v.description;
  $("dFbText").textContent = platform === "fb" ? fbCaption(v) : "";
  $("dCaption").hidden = platform !== "fb";
  $("dDone").checked = !!done[v.slug];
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

async function pollState() {
  await followActiveTab();
  const box = $("state");
  if (platform === "fb") {
    const tab = await studioTab().catch(() => null);
    const st = tab ? await send(tab, { type: "status" }).catch(() => null) : null;
    if (!tab) { box.textContent = "Mở tab facebook.com (đã đăng nhập đúng trang cá nhân / Page muốn đăng)."; box.className = "detect"; }
    else if (!st) { box.textContent = "Tải lại trang Facebook để kết nối extension."; box.className = "detect"; }
    else if (st.caption) { box.textContent = "Đang ở bước nhập mô tả thước phim."; box.className = "detect ok"; }
    else { box.textContent = "Sẵn sàng: chọn video rồi bấm “Bắt đầu” — extension sẽ tự mở trang tạo thước phim."; box.className = "detect ok"; }
    return;
  }
  const tab = await studioTab().catch(() => null);
  const st = tab ? await send(tab, { type: "status" }).catch(() => null) : null;
  if (!tab) { box.textContent = "Mở tab YouTube Studio (studio.youtube.com)."; box.className = "detect"; }
  else if (!st) { box.textContent = "Tải lại trang YouTube Studio để kết nối extension."; box.className = "detect"; }
  else if (st.details) { box.textContent = "Đang ở màn hình nhập thông tin video."; box.className = "detect ok"; }
  else if (st.dialog) { box.textContent = "Hộp thoại tải lên đang mở. Chọn video rồi bấm “Bắt đầu”."; box.className = "detect ok"; }
  else { box.textContent = "Sẵn sàng: chọn video rồi bấm “Bắt đầu”."; box.className = "detect ok"; }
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
  const r = await send(tab, { type: "upload", id, name: file.name, mime: file.type, video: v, autoFinish });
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
  throw new Error("Không thấy ô tải video trên trang tạo thước phim. Bạn đã đăng nhập Facebook chưa?");
}

function preflight(tab) {
  if (!tab && platform === "yt") return "Hãy mở tab YouTube Studio, hoặc mở tab facebook.com để đăng lên Facebook.";
  if (!tab) return `Hãy mở tab ${platform === "fb" ? "facebook.com" : "YouTube Studio"}.`;
  if (!dirHandle) return "Bấm “Chọn thư mục” và chọn thư mục chứa video trước.";
  return null;
}
function setBusy(b) {
  busy = b;
  $("upload").disabled = b;
  $("batchStart").disabled = b;
  $("batchStop").hidden = !b || !batchRunning;
}

$("upload").onclick = async () => {
  if (busy) return;
  const v = videos.find((x) => x.slug === selected);
  if (!v) return;
  await followActiveTab();
  const tab = await studioTab();
  const err = preflight(tab);
  if (err) return setStatus(err, "err");
  setBusy(true);
  try {
    const r = await uploadOne(v, tab, $("autoFinish").checked, (m) => setStatus(m));
    setStatus(r.msg, "ok");
  } catch (e) {
    setStatus(e.message, "err");
  } finally {
    setBusy(false);
  }
};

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
  if (!(await ensureFolderPermission())) return batchLog("Chưa được cấp quyền đọc thư mục.", "err");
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
    if (r.results.some((x) => !x.ok)) batchLog("Nếu điền lỗi: bấm “Copy thông tin trang” và gửi cho Claude để sửa.", "err");
  } catch (e) {
    batchLog(e.message, "err");
  } finally {
    now("");
    batchRunning = false; setBusy(false);
    render();
  }
}

$("fbDump").onclick = async () => {
  const tab = await studioTab();
  if (!tab || platform !== "fb") return setStatus("Hãy mở tab Facebook.", "err");
  const r = await send(tab, { type: "dump" }).catch(() => null);
  if (!r) return setStatus("Tải lại trang Facebook rồi thử lại.", "err");
  await navigator.clipboard.writeText(r.text);
  setStatus(`Đã copy thông tin trang (${r.text.split("\n").length} dòng). Dán cho Claude.`, "ok");
};

$("fill").onclick = async () => {
  const v = videos.find((x) => x.slug === selected);
  const tab = await studioTab();
  if (!v || !tab) return setStatus(`Hãy mở tab ${SITE()}.`, "err");
  const video = platform === "fb" ? { ...v, fb_description: fbCaption(v) } : v;
  const r = await send(tab, { type: "fill", video }).catch(() => ({ ok: false, msg: `Tải lại trang ${SITE()} rồi thử lại.` }));
  setStatus(r.msg, r.ok ? "ok" : "err");
};

document.querySelectorAll(".copy[data-k]").forEach((b) => {
  b.onclick = async () => {
    const v = videos.find((x) => x.slug === selected);
    if (!v) return;
    await navigator.clipboard.writeText(b.dataset.k === "fbCaption" ? fbCaption(v) : v[b.dataset.k]);
    b.textContent = "Đã copy"; b.classList.add("copied");
    setTimeout(() => { b.textContent = "Copy"; b.classList.remove("copied"); }, 1200);
  };
});

$("dDone").onchange = async (e) => {
  if (e.target.checked) done[selected] = true; else delete done[selected];
  await chrome.storage.local.set({ [doneKey()]: done });
  render();
};
$("search").oninput = render;
$("hideDone").onchange = render;

$("file").onchange = async (e) => {
  const f = e.target.files[0];
  if (!f) return;
  try {
    const data = JSON.parse(await f.text());
    if (!Array.isArray(data) || !data.every((v) => v.slug && v.title && v.file)) throw new Error("sai định dạng");
    await chrome.storage.local.set({ customVideos: data });
    setStatus(`Đã nhập ${data.length} video.`, "ok");
    load();
  } catch (err) { setStatus("Không nhập được: " + err.message, "err"); }
};
$("reset").onclick = async () => {
  await chrome.storage.local.remove("customVideos");
  setStatus("Đã dùng lại danh sách mặc định.", "ok");
  load();
};

chrome.storage.local.get("autoFinish").then(({ autoFinish }) => { if (autoFinish === false) $("autoFinish").checked = false; });
$("autoFinish").onchange = (e) => chrome.storage.local.set({ autoFinish: e.target.checked });

// ---------- platform switch ----------
function platformLabel() {
  return platform === "fb" ? "Facebook (trang Tải lên hàng loạt)" : "YouTube (Không công khai)";
}
function showPlatform() {
  document.querySelectorAll(".tab").forEach((t) => t.classList.toggle("on", t.dataset.p === platform));
  $("fbBox").hidden = platform !== "fb";
  document.querySelector(".delays").hidden = platform === "fb";
  $("autoText").textContent = platform === "fb" ? "Tự bấm Đăng (công khai)" : "Tự hoàn thành (Không công khai)";
  $("batchStart").textContent = "▶▶ Đăng hàng loạt — " + platformLabel();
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
