#!/usr/bin/env node
// Create a starter videos.json from the video files in a folder.
// Usage: node scripts/init-videos-json.mjs <video-folder> [--force]
// Titles are derived from file names; edit them (or let your AI write them) afterwards.
import fs from "node:fs";
import path from "node:path";

const args = process.argv.slice(2);
const dir = args.find((a) => !a.startsWith("--"));
const force = args.includes("--force");
if (!dir) { console.error("Cách dùng: node scripts/init-videos-json.mjs <thư-mục-video> [--force]"); process.exit(2); }
if (!fs.existsSync(dir) || !fs.statSync(dir).isDirectory()) { console.error(`Không thấy thư mục: ${dir}`); process.exit(2); }

const out = path.join(dir, "videos.json");
if (fs.existsSync(out) && !force) { console.error(`${out} đã tồn tại. Thêm --force để ghi đè.`); process.exit(1); }

const VIDEO_RE = /\.(mp4|mov|m4v|webm)$/i;
const files = fs.readdirSync(dir).filter((f) => VIDEO_RE.test(f) && !f.startsWith("."))
  .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
if (!files.length) { console.error("Thư mục không có file video (.mp4/.mov/.m4v/.webm)."); process.exit(1); }

const slugify = (s) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/g, "d").replace(/Đ/g, "D")
  .toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "video";
const prettify = (s) => s.replace(/^\d+[-_. ]*/, "").replace(/[-_]+/g, " ").trim().replace(/^./, (c) => c.toUpperCase());

const used = new Set();
const list = files.map((file) => {
  const base = file.replace(VIDEO_RE, "");
  let slug = slugify(base);
  while (used.has(slug)) slug += "-2";
  used.add(slug);
  return { slug, file, title: prettify(base) || base, description: "" };
});
fs.writeFileSync(out, JSON.stringify(list, null, 2) + "\n");
console.log(`Đã tạo ${out} với ${list.length} video. Hãy viết lại title/description rồi chạy scripts/validate.mjs.`);
