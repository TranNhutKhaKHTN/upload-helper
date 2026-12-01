const $ = (id) => document.getElementById(id);
let videos = [];
let done = {};        // slug -> true (posted)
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
  const st = await chrome.storage.local.get(["customVideos", "done"]);
  done = st.done || {};
  videos = Array.isArray(st.customVideos) && st.customVideos.length
    ? st.customVideos
    : await (await fetch(chrome.runtime.getURL("videos.json"))).json();
  dirHandle = (await kv("dir").catch(() => null)) || null;
  showFolder();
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
  $("dDone").checked = !!done[v.slug];
}

function setStatus(msg, kind = "") {
  $("status").textContent = msg;
  $("status").className = "status " + kind;
}

// ---------- talking to the Studio tab ----------
async function studioTab() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  return tab && tab.url && tab.url.startsWith("https://studio.youtube.com/") ? tab : null;
}
const send = (tab, msg) => chrome.tabs.sendMessage(tab.id, msg);

async function pollState() {
  const box = $("state");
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
async function uploadOne(v, tab, autoFinish, log) {
  if (!(await ensureFolderPermission())) throw new Error("Chưa được cấp quyền đọc thư mục.");
  const st = await send(tab, { type: "status" }).catch(() => null);
  if (!st) throw new Error("Tải lại trang YouTube Studio rồi thử lại.");
  if (st.details) throw new Error("Hộp thoại đang có video khác. Đóng nó rồi thử lại.");
  let fh;
  try { fh = await dirHandle.getFileHandle(v.file); }
  catch { throw new Error(`Không thấy file ${v.file} trong thư mục ${dirHandle.name}.`); }
  const file = await fh.getFile();
  if (!st.dialog) {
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
  log(autoFinish ? "YouTube đang nhận file, điền thông tin và lưu…" : "Đang chờ YouTube nhận file…");
  const r = await send(tab, { type: "upload", id, name: file.name, mime: file.type, video: v, autoFinish });
  if (!r.ok) throw new Error(r.msg);
  if (r.finished) {
    done[v.slug] = true;
    await chrome.storage.local.set({ done });
    render();
  }
  return r;
}

function preflight(tab) {
  if (!tab) return "Hãy mở tab YouTube Studio.";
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
  const tab = await studioTab();
  const err = preflight(tab);
  if (err) return batchLog(err, "err");
  if (!(await ensureFolderPermission())) return batchLog("Chưa được cấp quyền đọc thư mục.", "err");
  const queue = videos.filter((v) => picked.has(v.slug) && !done[v.slug]);
  const minD = Math.max(10, +$("delayMin").value || 60), maxD = Math.max(minD, +$("delayMax").value || 120);
  batchRunning = true; stopRequested = false; setBusy(true);
  let ok = 0, fail = 0;
  batchLog(`Bắt đầu đăng ${queue.length} video (Không công khai).`);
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
      batchLog("Dừng hàng loạt để bạn kiểm tra hộp thoại trên YouTube Studio.", "err");
      break;
    }
    if (i < queue.length - 1) await countdown(Math.round(minD + Math.random() * (maxD - minD)));
  }
  batchLog(`Kết thúc: ${ok} thành công, ${fail} lỗi${stopRequested ? " (đã dừng theo yêu cầu)" : ""}.`, fail ? "err" : "ok");
  $("batchNow").textContent = "";
  batchRunning = false; stopRequested = false; setBusy(false);
  render();
};

$("fill").onclick = async () => {
  const v = videos.find((x) => x.slug === selected);
  const tab = await studioTab();
  if (!v || !tab) return setStatus("Hãy mở tab YouTube Studio.", "err");
  const r = await send(tab, { type: "fill", video: v }).catch(() => ({ ok: false, msg: "Tải lại trang YouTube Studio rồi thử lại." }));
  setStatus(r.msg, r.ok ? "ok" : "err");
};

document.querySelectorAll(".copy[data-k]").forEach((b) => {
  b.onclick = async () => {
    const v = videos.find((x) => x.slug === selected);
    if (!v) return;
    await navigator.clipboard.writeText(v[b.dataset.k]);
    b.textContent = "Đã copy"; b.classList.add("copied");
    setTimeout(() => { b.textContent = "Copy"; b.classList.remove("copied"); }, 1200);
  };
});

$("dDone").onchange = async (e) => {
  if (e.target.checked) done[selected] = true; else delete done[selected];
  await chrome.storage.local.set({ done });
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

load().then(() => setInterval(pollState, 1500));
