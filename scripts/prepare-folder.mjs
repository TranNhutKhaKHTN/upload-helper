#!/usr/bin/env node
// Turn a messy folder of videos into a clean folder Upload Helper can use.
//
// Usage:
//   node scripts/prepare-folder.mjs <raw-folder> [out-folder] [--exclude <path>]... [--sort name|path|date] [--dry-run]
//
//   raw-folder   the user's folder; searched recursively (hidden files and the out-folder are skipped)
//   out-folder   default: <raw-folder>/upload-ready
//   --exclude    skip a file or folder: a path relative to raw-folder ("nháp", "Đợt 2/test.mp4")
//                or a folder name that may appear anywhere ("nháp"). Repeatable. Remembered for later runs.
//   --sort       upload order: "name" = by file name (default), "path" = by full relative path,
//                "date" = by file date, oldest first. Remembered for later runs.
//   --dry-run    only print what would happen
//
// What it does:
//   - COPIES every video (.mp4 .mov .m4v .webm) into out-folder as 01-<slug>.mp4, 02-…
//     (hard link when possible to save disk space; the original files are never moved, renamed or deleted)
//   - writes out-folder/videos.json with file, slug, title (from the file name), description "",
//     and "source" = the original path, relative to raw-folder
//   - running it again later only ADDS new videos, continuing the numbering. Existing entries are kept, and a
//     video whose entry you deleted from videos.json is NOT added back (remembered in out-folder/.prepare.json).
import fs from "node:fs";
import path from "node:path";

// ---------- arguments ----------
const args = process.argv.slice(2);
const pos = [], excludeArg = [];
let sortArg = null, dry = false;
for (let i = 0; i < args.length; i++) {
  const a = args[i];
  if (a === "--dry-run") dry = true;
  else if (a === "--sort") sortArg = args[++i];
  else if (a.startsWith("--sort=")) sortArg = a.slice(7);
  else if (a === "--exclude") excludeArg.push(args[++i]);
  else if (a.startsWith("--exclude=")) excludeArg.push(a.slice(10));
  else if (a.startsWith("--")) { console.error(`✗ Không hiểu tuỳ chọn ${a}`); process.exit(2); }
  else pos.push(a);
}
if (!pos[0]) {
  console.error("Cách dùng: node scripts/prepare-folder.mjs <thư-mục-video-gốc> [thư-mục-đích] [--exclude <đường-dẫn>]... [--sort name|path|date] [--dry-run]");
  process.exit(2);
}
const raw = path.resolve(pos[0]);
const out = path.resolve(pos[1] || path.join(raw, "upload-ready"));
if (!fs.existsSync(raw) || !fs.statSync(raw).isDirectory()) { console.error(`✗ Không thấy thư mục: ${raw}`); process.exit(2); }

// ---------- remembered settings (out-folder/.prepare.json) ----------
const statePath = path.join(out, ".prepare.json");
let state = { sort: "name", exclude: [], seen: [] };
if (fs.existsSync(statePath)) {
  try { state = { ...state, ...JSON.parse(fs.readFileSync(statePath, "utf8")) }; } catch { console.log(`⚠ ${statePath} hỏng, bỏ qua.`); }
}
const nfc = (s) => String(s).normalize("NFC").replace(/\\/g, "/").replace(/^\.\/|\/+$/g, "");
const sort = sortArg || state.sort || "name";
if (!["name", "path", "date"].includes(sort)) { console.error('✗ --sort chỉ nhận "name", "path" hoặc "date"'); process.exit(2); }
const exclude = [...new Set([...(state.exclude || []), ...excludeArg].map(nfc).filter(Boolean))];
const isExcluded = (src) => exclude.some((p) => src === p || src.startsWith(p + "/") || src.split("/").slice(0, -1).includes(p));

// ---------- helpers ----------
const VIDEO_RE = /\.(mp4|mov|m4v|webm)$/i;
// "01-abc", "01_abc", "01. abc" → drop the old number; "10 sự thật…" keeps it (part of the title).
const LEAD_NUM = /^\d+\s*[-_.]\s*/;
// Export leftovers that make bad titles: "final", "v2", "copy", "(1)", "edit", "export", "render".
const JUNK = /[\s_-]*(\((\d+|final|copy)\)|\b(final|copy|edit(ed)?|export(ed)?|render(ed)?|v\d+)\b)/gi;
const clean = (base) => base.normalize("NFC").replace(LEAD_NUM, "").replace(JUNK, "").replace(/[-_]+/g, " ").replace(/\s+/g, " ").trim();
const slugify = (s) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/g, "d").replace(/Đ/g, "D")
  .toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60).replace(/-+$/, "") || "video";
const rel = (p) => nfc(path.relative(raw, p).split(path.sep).join("/"));
const byName = (a, b) => path.basename(a.src).localeCompare(path.basename(b.src), undefined, { numeric: true, sensitivity: "base" })
  || a.src.localeCompare(b.src, undefined, { numeric: true, sensitivity: "base" });

// ---------- 1. find videos ----------
const found = [], skipped = [];
(function walk(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (e.name.startsWith(".")) continue;
    const p = path.join(dir, e.name);
    if (e.isDirectory()) { if (path.resolve(p) !== out) walk(p); continue; }
    if (!e.isFile() || !VIDEO_RE.test(e.name)) continue;
    const src = rel(p);
    if (isExcluded(src)) { skipped.push(src); continue; }
    const st = fs.statSync(p);
    if (st.size === 0) { console.log(`⚠ Bỏ qua file rỗng: ${src}`); continue; }
    found.push({ abs: p, src, mtime: st.mtimeMs, ext: path.extname(e.name).toLowerCase() });
  }
})(raw);
found.sort(sort === "date" ? (a, b) => a.mtime - b.mtime : sort === "path" ? (a, b) => a.src.localeCompare(b.src, undefined, { numeric: true, sensitivity: "base" }) : byName);

// ---------- 2. what was prepared before ----------
const jsonPath = path.join(out, "videos.json");
let list = [];
if (fs.existsSync(jsonPath)) {
  try { list = JSON.parse(fs.readFileSync(jsonPath, "utf8")); } catch (e) { console.error(`✗ ${jsonPath} hỏng: ${e.message}. Sửa hoặc xoá file này rồi chạy lại.`); process.exit(1); }
  if (!Array.isArray(list)) { console.error(`✗ ${jsonPath} phải là một mảng.`); process.exit(1); }
}
const inList = new Set(list.map((v) => v.source && nfc(v.source)).filter(Boolean));
const seen = new Set((state.seen || []).map(nfc));
const usedSlugs = new Set(list.map((v) => v.slug).filter(Boolean));
const usedFiles = new Set(list.map((v) => v.file));
let n = list.reduce((m, v) => Math.max(m, parseInt(/^\d+/.exec(v.slug || v.file || "")?.[0] || "0", 10)), 0);

// ---------- 3. add new videos ----------
const removedByUser = found.filter((f) => seen.has(f.src) && !inList.has(f.src));
const fresh = found.filter((f) => !seen.has(f.src) && !inList.has(f.src));
const width = Math.max(2, String(n + fresh.length).length);
const added = [];
for (const f of fresh) {
  n++;
  const base = clean(path.basename(f.src, path.extname(f.src))) || path.basename(f.src, path.extname(f.src));
  let slug = `${String(n).padStart(width, "0")}-${slugify(base)}`;
  while (usedSlugs.has(slug) || usedFiles.has(slug + f.ext)) slug += "-2";
  usedSlugs.add(slug); usedFiles.add(slug + f.ext);
  added.push({ f, entry: { slug, file: slug + f.ext, title: base.replace(/^./, (c) => c.toUpperCase()), description: "", source: f.src } });
}

// ---------- 4. report / write ----------
console.log(`Thư mục gốc : ${raw}`);
console.log(`Thư mục đích: ${out}`);
console.log(`Thứ tự: ${sort}${exclude.length ? ` · bỏ qua: ${exclude.join(", ")}` : ""}`);
console.log(`Tìm thấy ${found.length} video · đã có ${list.length} · thêm mới ${added.length}${dry ? " (chạy thử, chưa ghi gì)" : ""}`);
for (const { entry } of added) console.log(`  + ${entry.file}  ←  ${entry.source}`);
if (skipped.length) console.log(`  (bỏ qua theo --exclude: ${skipped.length} video)`);
if (removedByUser.length) console.log(`  (không thêm lại ${removedByUser.length} video đã bị xoá khỏi videos.json: ${removedByUser.slice(0, 3).map((f) => f.src).join(", ")}${removedByUser.length > 3 ? ", …" : ""})`);
const missing = list.filter((v) => v.source && !found.some((f) => f.src === nfc(v.source)) && !isExcluded(nfc(v.source)));
if (missing.length) console.log(`⚠ ${missing.length} mục trong videos.json không còn file gốc (vẫn giữ nguyên): ${missing.slice(0, 3).map((v) => v.source).join(", ")}`);
if (dry) process.exit(0);

fs.mkdirSync(out, { recursive: true });
let linked = 0, copied = 0;
for (const { f, entry } of added) {
  const dest = path.join(out, entry.file);
  if (fs.existsSync(dest)) { console.error(`✗ ${dest} đã tồn tại nhưng không có trong videos.json. Dừng để tránh ghi đè.`); process.exit(1); }
  try { fs.linkSync(f.abs, dest); linked++; } catch { fs.copyFileSync(f.abs, dest); copied++; }
}
if (added.length || !fs.existsSync(jsonPath)) fs.writeFileSync(jsonPath, JSON.stringify([...list, ...added.map((a) => a.entry)], null, 2) + "\n");
const allSeen = [...new Set([...seen, ...inList, ...added.map((a) => a.f.src)])];
fs.writeFileSync(statePath, JSON.stringify({ sort, exclude, seen: allSeen }, null, 2) + "\n");
if (!added.length) { console.log("Không có video mới."); process.exit(0); }
console.log(`✓ Đã ghi ${added.length} video vào ${out} (${linked} hard link, ${copied} bản copy) và cập nhật videos.json.`);
console.log("Tiếp theo: viết title/description cho các video mới, rồi chạy: node scripts/validate.mjs " + JSON.stringify(out));
