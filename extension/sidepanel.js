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
const PRIVACY = ["UNLISTED", "PRIVATE", "PUBLIC", "SCHEDULE"];
const privLabel = (p = $("privacy").value) => t("priv_" + p);
const scheduling = () => platform === "yt" && $("privacy").value === "SCHEDULE";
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
  if (st !== "granted") { $("permMsg").textContent = t("perm_denied"); return; }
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
    if (e.name !== "AbortError") setStatus(t("pick_fail", { msg: e.message }), "err");
  }
}

function showFolder() {
  $("folderName").textContent = dirHandle ? "📁 " + dirHandle.name : t("folder_none");
  $("pickFolder").textContent = dirHandle ? t("change_folder") : t("pick_folder");
}

// ---------- data ----------
async function load() {
  const st = await chrome.storage.local.get(["done", "doneFb", "platform", "settings"]);
  chrome.storage.local.remove("customVideos"); // left over from ≤0.8 "Nhập danh sách .json"
  platform = st.platform === "fb" ? "fb" : "yt";
  done = st[doneKey()] || {};
  applySettings(st.settings || {});
  dirHandle = (await kv("dir").catch(() => null)) || null;
  await refreshList();
  applyI18n();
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
      if (list) src = { key: "src_folder", p: { name: dirHandle.name } };
    } catch (e) { setStatus(t("json_err", { msg: e.message }), "err"); }
  } else if (dirHandle) {
    const { listCache } = await chrome.storage.local.get("listCache");
    if (listCache && listCache.folder === dirHandle.name && Array.isArray(listCache.list)) { list = listCache.list; src = typeof listCache.src === "object" ? listCache.src : { key: "src_folder", p: { name: dirHandle.name } }; }
  }
  if (!list) {
    const bundled = await fetch(chrome.runtime.getURL("videos.json")).then((r) => r.json()).catch(() => null);
    if (Array.isArray(bundled) && bundled.length) { list = bundled; src = { key: "src_bundled", p: {} }; }
  }
  if (!list && folderOk) {
    list = await listFolderVideos();
    src = { key: "src_files", p: { n: list.length } };
  }
  videos = normalize(list || []);
  if (folderOk && list) chrome.storage.local.set({ listCache: { folder: dirHandle.name, src, list } });
  listSrc = src;
  srcNoAccess = !!dirHandle && !folderOk;
  showSource();
}

let listSrc = null, srcNoAccess = false;
// "List: …" line under the folder picker (re-rendered when the language changes).
function showSource(noAccess = srcNoAccess) {
  const el = $("source");
  el.onclick = null; el.style.cursor = "";
  if (noAccess && !videos.length) {
    el.textContent = t("perm_needed_list");
    el.style.cursor = "pointer";
    el.onclick = () => askPermission();
  } else {
    el.textContent = videos.length && listSrc ? t("list_label", { src: t(listSrc.key, listSrc.p) }) : t("list_empty");
  }
}

async function readFolderJson() {
  let fh;
  try { fh = await dirHandle.getFileHandle("videos.json"); } catch { return null; }
  const data = JSON.parse(await (await fh.getFile()).text());
  if (!Array.isArray(data)) throw new Error(t("json_not_array"));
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
    return { ...v, slug, title: String(v.title || base), description: String(v.description || ""), tags: normTags(v) };
  });
}

// YouTube tags come only from "tags" (array or "a, b, c"): keyword phrases people search for, e.g.
// "tâm linh dân gian". "hashtags" is not used, since "#TamLinh" makes a poor tag.
// YouTube allows 500 characters in total: commas count, and a tag with spaces counts its quotes too.
const TAGS_MAX = 500;
function normTags(v) {
  let raw = v.tags ?? [];
  if (typeof raw === "string") raw = raw.split(",");
  if (!Array.isArray(raw)) return [];
  const out = [], seen = new Set();
  let total = 0;
  for (let tag of raw) {
    tag = String(tag ?? "").replace(/^#+/, "").replace(/[<>,]/g, "").replace(/\s+/g, " ").trim();
    if (!tag || seen.has(tag.toLowerCase())) continue;
    const cost = tag.length + (tag.includes(" ") ? 2 : 0) + (out.length ? 1 : 0);
    if (total + cost > TAGS_MAX) break;
    total += cost; seen.add(tag.toLowerCase()); out.push(tag);
  }
  return out;
}

// ---------- scheduling ----------
// "publish_at" in videos.json wins ("2026-12-20 19:00", local time); other videos take the next free
// slot from the panel (start time + gap), and the start moves forward after each scheduled upload.
const QUARTER = 15 * 60 * 1000;
const roundUp15 = (ms) => Math.ceil(ms / QUARTER) * QUARTER;
const pad = (n) => String(n).padStart(2, "0");
const toLocalInput = (ms) => { const d = new Date(ms); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`; };
const fmtWhen = (ms) => new Date(ms).toLocaleString(LANG === "vi" ? "vi-VN" : "en-GB", { weekday: "short", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
function parseWhen(s) {
  const m = /^(\d{4})-(\d{2})-(\d{2})[T ](\d{1,2}):(\d{2})/.exec(String(s || "").trim());
  if (!m) return NaN;
  return new Date(+m[1], m[2] - 1, +m[3], +m[4], +m[5]).getTime();
}
function defaultStart() {
  const d = new Date(); d.setDate(d.getDate() + 1); d.setHours(19, 0, 0, 0);
  return d.getTime();
}
const gapMs = () => Math.max(0.25, +$("schedGap").value || 24) * 3600 * 1000;
// Throws when the time is unusable; returns ms rounded up to Studio's 15-minute grid.
function slotFor(v) {
  const own = v.publish_at != null && v.publish_at !== "";
  const ms = own ? parseWhen(v.publish_at) : parseWhen($("schedStart").value);
  if (isNaN(ms)) throw new Error(own ? t("sched_bad_json", { val: v.publish_at }) : t("sched_bad_start"));
  const at = roundUp15(ms);
  if (at < Date.now() + 20 * 60 * 1000) throw new Error(t("sched_past", { when: fmtWhen(at) }));
  return { at, own };
}
// After a video took the panel's slot, move the start to the next one.
function advanceSlot(at) {
  $("schedStart").value = toLocalInput(at + gapMs());
  saveSettings(); showSchedule();
}
function showSchedule() {
  $("schedRow").hidden = !scheduling();
  if (!scheduling()) return;
  const ms = parseWhen($("schedStart").value);
  $("schedHint").textContent = isNaN(ms) ? t("sched_bad_start") : t("sched_hint", { when: fmtWhen(roundUp15(ms)) });
}

// ---------- settings (persisted) ----------
function applySettings(s) {
  if (I18N[s.lang]) LANG = s.lang;
  $("privacy").value = PRIVACY.includes(s.privacy) ? s.privacy : "UNLISTED";
  if (s.delayMin) $("delayMin").value = s.delayMin;
  if (s.delayMax) $("delayMax").value = s.delayMax;
  // a start time already in the past is replaced by tomorrow 19:00
  const start = parseWhen(s.schedStart);
  $("schedStart").value = toLocalInput(!isNaN(start) && start > Date.now() ? start : defaultStart());
  if (s.schedGap) $("schedGap").value = s.schedGap;
}
function saveSettings() {
  return chrome.storage.local.set({ settings: {
    lang: LANG, privacy: $("privacy").value, delayMin: +$("delayMin").value, delayMax: +$("delayMax").value,
    schedStart: $("schedStart").value, schedGap: +$("schedGap").value,
  } });
}
$("privacy").onchange = () => {
  if ($("privacy").value === "PUBLIC" && !confirm(t("public_confirm"))) $("privacy").value = "UNLISTED";
  saveSettings(); showPlatform();
};
$("delayMin").onchange = $("delayMax").onchange = saveSettings;
$("schedStart").onchange = $("schedGap").onchange = () => { saveSettings(); showSchedule(); };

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
      `<span class="acts"><button class="ibtn up">⬆</button><button class="ibtn mk">✓</button><button class="ibtn rs">↺</button></span>`;
    const cb = el.querySelector(".pick");
    cb.checked = picked.has(v.slug);
    cb.disabled = !!done[v.slug] || batchRunning;
    const toggle = () => { if (cb.disabled) return; picked.has(v.slug) ? picked.delete(v.slug) : picked.add(v.slug); render(); };
    cb.onclick = (e) => { e.stopPropagation(); e.preventDefault(); toggle(); };
    el.onclick = toggle;
    el.querySelector(".num").textContent = num(v.slug);
    el.querySelector(".t").textContent = (platform === "fb" && v.fb_product_link ? "🛒 " : "") + v.title;
    el.title = v.file || v.slug;
    const up = el.querySelector(".up"), mk = el.querySelector(".mk"), rs = el.querySelector(".rs");
    up.disabled = busy || !!done[v.slug];
    up.title = done[v.slug] ? t("up_done_title") : t("up_title");
    rs.title = t("rs_title");
    mk.title = t("mk_title");
    mk.disabled = busy || batchRunning || !!done[v.slug];
    rs.disabled = busy || !done[v.slug];
    up.onclick = (e) => { e.stopPropagation(); uploadSingle(v); };
    rs.onclick = (e) => { e.stopPropagation(); resetOne(v); };
    mk.onclick = (e) => { e.stopPropagation(); markOne(v); };
    list.appendChild(el);
  }
  $("progress").textContent = t("progress", { done: videos.filter((v) => done[v.slug]).length, total: videos.length });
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
  catch { throw new Error(t("file_missing", { file: v.file, folder: dirHandle.name })); }
}
async function markDone(v) {
  done[v.slug] = true;
  await chrome.storage.local.set({ [doneKey()]: done });
  render();
}

async function uploadOne(v, tab, autoFinish, log) {
  if (!(await ensureFolderPermission())) throw new Error(t("perm_missing"));
  const st = await send(tab, { type: "status" }).catch(() => null);
  if (!st) throw new Error(t("reload_tab", { site: SITE() }));
  if (st.details) throw new Error(t("dialog_busy"));
  const sched = scheduling() ? slotFor(v) : null; // fails before anything is sent
  const file = await readVideo(v);
  if (platform === "fb") {
    log(t("fb_opening"));
    await openFbComposer(tab, st.loadId);
    v = { ...v, fb_description: fbCaption(v) };
  } else if (!st.dialog) {
    log(t("yt_opening"));
    const o = await send(tab, { type: "open" });
    if (!o.ok) throw new Error(o.msg);
  }
  const bytes = new Uint8Array(await file.arrayBuffer());
  const n = Math.ceil(bytes.length / CHUNK), id = Date.now() + "-" + Math.random().toString(36).slice(2);
  for (let i = 0; i < n; i++) {
    log(t("sending", { p: Math.round((i / n) * 100) }));
    await send(tab, { type: "chunk", id, i, n, data: toBase64(bytes.subarray(i * CHUNK, (i + 1) * CHUNK)) });
  }
  log(autoFinish ? t(platform === "fb" ? "finishing_fb" : "finishing_yt") : t("waiting", { site: SITE() }));
  const privacy = sched ? "PRIVATE" : $("privacy").value; // privacy is only used to find the visibility step
  const r = await send(tab, { type: "upload", id, name: file.name, mime: file.type, video: v, autoFinish, privacy, publishAt: sched?.at ?? null });
  if (!r.ok) throw new Error(r.msg);
  if (r.finished) {
    await markDone(v);
    if (sched && !sched.own) advanceSlot(sched.at);
  }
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
  throw new Error(t("fb_open_fail"));
}

function preflight(tab) {
  if (!tab && platform === "fb") return t("no_tab_fb");
  if (!tab) return t("no_tab_yt");
  if (!dirHandle) return t("no_folder");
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
  if (!(await askPermission())) return setStatus(t("no_perm_upload"), "err");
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
  if (!confirm(t("reset_confirm", { title: v.title, where }))) return;
  delete done[v.slug];
  await chrome.storage.local.set({ [doneKey()]: done });
  setStatus(t("reset_done", { slug: v.slug }), "ok");
  batchLog(t("reset_log", { slug: v.slug, where }));
  render();
}

// Per-card ✓: mark as posted by hand (e.g. finished or scheduled yourself in Studio) so batches skip it.
async function markOne(v) {
  if (busy || batchRunning || done[v.slug]) return;
  const where = platform === "fb" ? "Facebook" : "YouTube";
  done[v.slug] = true;
  picked.delete(v.slug);
  await chrome.storage.local.set({ [doneKey()]: done });
  setStatus(t("mark_done", { slug: v.slug, where }), "ok");
  batchLog(t("mark_log", { slug: v.slug, where }));
  render();
}

// ---------- batch ----------

function batchLog(msg, kind = "") {
  const li = document.createElement("div");
  li.className = "blog " + kind;
  li.textContent = new Date().toLocaleTimeString(LANG === "vi" ? "vi-VN" : "en-GB", { hour: "2-digit", minute: "2-digit", second: "2-digit" }) + "  " + msg;
  $("batchLog").prepend(li);
  $("logWrap").hidden = false;
  setLogOpen(kind === "err" || !$("batchLog").classList.contains("collapsed")); // errors open the full log
}
// The log shows only its newest line until opened with ▾.
function setLogOpen(open) {
  $("batchLog").classList.toggle("collapsed", !open);
  $("logToggle").textContent = open ? "▴" : "▾";
  $("logToggle").title = t(open ? "log_hide" : "log_show");
  $("logToggle").setAttribute("aria-expanded", String(open));
}
$("logToggle").onclick = () => setLogOpen($("batchLog").classList.contains("collapsed"));
function updatePicked() {
  $("pickedCount").textContent = picked.size ? t("picked", { n: picked.size }) : t("pick_hint");
  $("batchStart").disabled = busy || !picked.size;
}
async function countdown(sec) {
  for (let s = sec; s > 0; s--) {
    if (stopRequested) return;
    $("batchNow").textContent = t("resting", { s });
    await new Promise((r) => setTimeout(r, 1000));
  }
}

$("pickAll").onclick = () => {
  picked = new Set(videos.filter((v) => !done[v.slug]).map((v) => v.slug));
  render();
};
$("pickNone").onclick = () => { picked.clear(); render(); };
$("batchStop").onclick = () => { stopRequested = true; $("batchNow").textContent = t("stopping"); };

$("batchStart").onclick = async () => {
  if (busy || !picked.size) return;
  await followActiveTab();
  const tab = await studioTab();
  const err = preflight(tab);
  if (err) return batchLog(err, "err");
  if (!(await askPermission())) return batchLog(t("no_perm_upload"), "err");
  const queue = videos.filter((v) => picked.has(v.slug) && !done[v.slug]);
  if (platform === "fb") return fbBatch(queue, tab);
  if (scheduling()) {
    // check every time before uploading anything, so a typo in publish_at does not stop the batch halfway
    try { for (const v of queue) slotFor(v); } catch (e) { return batchLog(e.message, "err"); }
  }
  batchLog(t("batch_begin", { n: queue.length, where: platformLabel() }));
  await runSequential(queue, tab);
};

const restSeconds = () => {
  const minD = Math.max(10, +$("delayMin").value || 60), maxD = Math.max(minD, +$("delayMax").value || 120);
  return Math.round(minD + Math.random() * (maxD - minD));
};

// One video after another with a random pause; stops at the first error. Returns true if all went up.
async function runSequential(queue, tab) {
  batchRunning = true; stopRequested = false; setBusy(true);
  let ok = 0, fail = 0;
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
      batchLog(t("batch_halt", { site: SITE() }), "err");
      break;
    }
    if (i < queue.length - 1) await countdown(restSeconds());
  }
  const stopped = stopRequested;
  batchLog(t("batch_end", { ok, fail, stopped: stopped ? t("stopped_suffix") : "" }), fail ? "err" : "ok");
  $("batchNow").textContent = "";
  selected = null;
  batchRunning = false; stopRequested = false; setBusy(false);
  render();
  return !fail && !stopped;
}

// Facebook: the Bulk upload page has no "Add product", so videos with fb_product_link are posted one by one
// through reels/create first; the rest then go through Bulk upload as before.
async function fbBatch(queue, tab) {
  const linked = queue.filter((v) => v.fb_product_link), rest = queue.filter((v) => !v.fb_product_link);
  if (linked.length) {
    if (!confirm(t("fb_seq_confirm", { n: linked.length, nums: linked.map((v) => num(v.slug)).join(", "), rest: rest.length }))) return;
    batchLog(t("fb_seq_begin", { n: linked.length }));
    if (!(await runSequential(linked, tab))) return;
    if (!rest.length) return;
    batchRunning = true; setBusy(true);
    await countdown(restSeconds());
    batchRunning = false; setBusy(false);
    if (stopRequested) { stopRequested = false; $("batchNow").textContent = ""; return batchLog(t("batch_end", { ok: linked.length, fail: 0, stopped: t("stopped_suffix") }), "ok"); }
  }
  if (rest.length) return fbBulk(rest, tab);
}

// Facebook: one pass through Professional Dashboard → Bulk upload.
async function fbBulk(queue, tab) {
  batchRunning = true; setBusy(true);
  const now = (m) => { $("batchNow").textContent = m; };
  try {
    batchLog(t("fb_bulk_begin", { n: queue.length }));
    const files = [];
    for (const v of queue) files.push({ v, file: await readVideo(v) });
    const st = await send(tab, { type: "status" }).catch(() => null);
    now(t("fb_bulk_opening"));
    await openFbComposer(tab, st?.loadId, FB_BULK);
    const meta = [];
    for (const [k, { v, file }] of files.entries()) {
      const bytes = new Uint8Array(await file.arrayBuffer());
      const n = Math.ceil(bytes.length / CHUNK), id = `${Date.now()}-${k}`;
      for (let i = 0; i < n; i++) {
        now(t("fb_sending", { name: file.name, k: k + 1, n: files.length, p: Math.round((i / n) * 100) }));
        await send(tab, { type: "chunk", id, i, n, data: toBase64(bytes.subarray(i * CHUNK, (i + 1) * CHUNK)) });
      }
      const fb = { ...v, fb_description: fbCaption(v) };
      meta.push({ id, name: file.name, mime: file.type, title: fb.title.replace(/\s*#\S+/g, "").trim(), caption: fb.fb_description, slug: v.slug });
    }
    now(t("fb_filling"));
    const r = await send(tab, { type: "bulk", files: meta });
    if (!r.ok) throw new Error(r.msg);
    for (const x of r.results) {
      const m = meta.find((f) => f.name === x.name);
      if (x.ok) { done[m.slug] = true; picked.delete(m.slug); }
      batchLog(`${x.name}: ${x.ok ? t("fb_filled", { fields: x.did.map((d) => t("did_" + d)).join(", ") }) : t("fb_not_filled")}`, x.ok ? "ok" : "err");
    }
    await chrome.storage.local.set({ [doneKey()]: done });
    batchLog(r.msg + t("fb_marked"), "ok");
    if (r.results.some((x) => !x.ok)) batchLog(t("fb_fix_hint"), "err");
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
  if (!tab) return setStatus(t("dump_no_tab"), "err");
  const r = await send(tab, { type: "dump" }).catch(() => null);
  if (!r) return setStatus(t("reload_tab", { site: SITE() }), "err");
  const head = `Upload Helper v${chrome.runtime.getManifest().version} · ${SITE()} · ${navigator.language}\n`;
  await navigator.clipboard.writeText(head + r.text);
  setStatus(t("dump_done", { n: r.text.split("\n").length }), "ok");
};

// ---------- buy-me-a-coffee modal ----------
$("coffeeBtn").onclick = () => { $("coffee").hidden = false; };
$("coffeeClose").onclick = () => { $("coffee").hidden = true; };
$("coffee").onclick = (e) => { if (e.target === $("coffee")) $("coffee").hidden = true; };
document.addEventListener("keydown", (e) => { if (e.key === "Escape") { $("coffee").hidden = true; showGuide(false); if (!$("perm").hidden) closePerm(false); } });
$("copyAcct").onclick = async () => {
  await navigator.clipboard.writeText("109883608362");
  $("copyAcct").textContent = t("copied");
  setTimeout(() => { $("copyAcct").textContent = t("copy_acct"); }, 2000);
};

// ---------- in-panel guide ----------
const REPO_URL = "https://github.com/TranNhutKhaKHTN/youtube-helper";
const showGuide = (open) => { $("guide").hidden = !open; };
$("helpBtn").onclick = () => showGuide(true);
$("guideClose").onclick = $("guideDone").onclick = () => showGuide(false);
// #copyPrompt lives inside the translated guide HTML, so it is re-bound after every language change.
function bindCopyPrompt() {
  $("copyPrompt").onclick = async () => {
    await navigator.clipboard.writeText(t("ai_prompt", { repo: REPO_URL }));
    $("copyPrompt").textContent = t("prompt_copied");
    setTimeout(() => { $("copyPrompt").textContent = t("copy_prompt"); }, 2500);
  };
}

// ---------- language (VI / EN) ----------
function applyI18n() {
  document.documentElement.lang = LANG;
  document.querySelectorAll("[data-i18n]").forEach((el) => { el.textContent = t(el.dataset.i18n); });
  document.querySelectorAll("[data-i18n-html]").forEach((el) => { el.innerHTML = t(el.dataset.i18nHtml); });
  document.querySelectorAll("[data-i18n-title]").forEach((el) => { el.title = t(el.dataset.i18nTitle); });
  document.querySelectorAll("[data-i18n-ph]").forEach((el) => { el.placeholder = t(el.dataset.i18nPh); });
  document.querySelectorAll("#langBtn [data-l]").forEach((el) => el.classList.toggle("on", el.dataset.l === LANG));
  if (dirHandle) $("permName").textContent = dirHandle.name;
  bindCopyPrompt();
  showFolder();
  showSource();
  showPlatform();
  render();
}
$("langBtn").onclick = () => {
  LANG = LANG === "vi" ? "en" : "vi";
  saveSettings();
  applyI18n();
};

$("search").oninput = render;
// Re-read videos.json whenever the panel gets focus, so edits made by an AI show up without re-picking the folder.
window.addEventListener("focus", async () => { if (!busy) { await refreshList(); render(); } });
$("hideDone").onchange = render;



// ---------- platform switch ----------
function platformLabel() {
  return platform === "fb" ? t("label_fb") : t("label_yt", { priv: privLabel() });
}
function showPlatform() {
  document.querySelectorAll(".tab").forEach((tab) => tab.classList.toggle("on", tab.dataset.p === platform));
  document.querySelectorAll(".ytonly").forEach((el) => { el.hidden = platform === "fb"; });
  showSchedule();
  pollState();
}

document.querySelectorAll(".tab").forEach((tab) => {
  tab.onclick = () => { if (!busy) switchPlatform(tab.dataset.p); };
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
