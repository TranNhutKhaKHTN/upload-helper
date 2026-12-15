#!/usr/bin/env node
// Check a videos.json against the rules the extension and YouTube/Facebook enforce.
// Usage: node scripts/validate.mjs <video-folder | path/to/videos.json>
// Exit code 0 = OK (warnings allowed), 1 = errors found.
import fs from "node:fs";
import path from "node:path";

const arg = process.argv[2];
if (!arg) { console.error("Cách dùng: node scripts/validate.mjs <thư-mục-video | videos.json>"); process.exit(2); }
const jsonPath = fs.existsSync(arg) && fs.statSync(arg).isDirectory() ? path.join(arg, "videos.json") : arg;
const dir = path.dirname(jsonPath);
if (!fs.existsSync(jsonPath)) { console.error(`✗ Không thấy ${jsonPath}`); process.exit(1); }

const errors = [], warns = [];
const len = (s) => [...s].length; // count characters, not UTF-16 units
let data;
try { data = JSON.parse(fs.readFileSync(jsonPath, "utf8")); }
catch (e) { console.error(`✗ JSON không hợp lệ: ${e.message}`); process.exit(1); }
if (!Array.isArray(data)) { console.error("✗ videos.json phải là một mảng [ … ]"); process.exit(1); }
if (!data.length) errors.push("Danh sách rỗng.");

const VIDEO_RE = /\.(mp4|mov|m4v|webm)$/i;
const slugs = new Map(), files = new Map();
let noTags = 0;
data.forEach((v, i) => {
  const at = `#${i + 1}${v && v.file ? ` (${v.file})` : ""}`;
  if (!v || typeof v !== "object" || Array.isArray(v)) return errors.push(`${at}: phải là object { … }`);
  if (typeof v.file !== "string" || !v.file.trim()) return errors.push(`${at}: thiếu "file"`);
  if (/[\\/]/.test(v.file)) errors.push(`${at}: "file" chỉ được là tên file, không chứa đường dẫn`);
  if (!VIDEO_RE.test(v.file)) errors.push(`${at}: "file" phải có đuôi .mp4/.mov/.m4v/.webm`);
  else if (!fs.existsSync(path.join(dir, v.file))) errors.push(`${at}: không có file này trong ${dir}`);
  if (files.has(v.file)) errors.push(`${at}: trùng "file" với #${files.get(v.file)}`); else files.set(v.file, i + 1);

  const slug = v.slug ?? v.file.replace(VIDEO_RE, "");
  if (v.slug !== undefined && !/^[a-z0-9][a-z0-9-]*$/.test(v.slug)) warns.push(`${at}: slug nên chỉ gồm a-z, 0-9 và dấu "-"`);
  if (slugs.has(slug)) errors.push(`${at}: trùng slug "${slug}" với #${slugs.get(slug)}`); else slugs.set(slug, i + 1);

  for (const k of ["title", "description", "fb_description", "hashtags", "slug", "publish_at"])
    if (v[k] !== undefined && typeof v[k] !== "string") errors.push(`${at}: "${k}" phải là chuỗi`);
  const t = typeof v.title === "string" ? v.title : "";
  const d = typeof v.description === "string" ? v.description : "";
  if (!t.trim()) warns.push(`${at}: chưa có title, YouTube sẽ dùng tên file`);
  if (len(t) > 100) errors.push(`${at}: title dài ${len(t)} ký tự (tối đa 100)`);
  if (/[<>]/.test(t + d)) errors.push(`${at}: YouTube không cho phép dấu < hoặc > trong title/description`);
  if (len(d) > 5000) errors.push(`${at}: description dài ${len(d)} ký tự (tối đa 5000)`);
  if (typeof v.fb_description === "string" && len(v.fb_description) > 5000) errors.push(`${at}: fb_description quá 5000 ký tự`);
  if (v.tags !== undefined) {
    const tags = typeof v.tags === "string" ? v.tags.split(",") : v.tags;
    if (!Array.isArray(tags) || tags.some((x) => typeof x !== "string")) errors.push(`${at}: "tags" phải là mảng chuỗi hoặc chuỗi cách nhau bằng dấu phẩy`);
    else {
      const clean = tags.map((x) => x.replace(/^#+/, "").trim()).filter(Boolean);
      const total = clean.reduce((n, x, k) => n + len(x) + (x.includes(" ") ? 2 : 0) + (k ? 1 : 0), 0);
      if (total > 500) warns.push(`${at}: tags dài ${total} ký tự (YouTube cho tối đa 500), phần vượt sẽ bị bỏ`);
      if (clean.some((x) => /[<>]/.test(x))) errors.push(`${at}: tag không được chứa < hoặc >`);
      const bad = tags.map((x) => x.trim()).filter((x) => /^#|\p{Ll}\p{Lu}/u.test(x));
      if (bad.length) warns.push(`${at}: tag nên là cụm từ khóa có dấu, cách nhau bằng dấu cách (ví dụ "tâm linh dân gian"), không viết dính kiểu hashtag: ${bad.slice(0, 3).join(", ")}`);
    }
  }
  else noTags++;
  if (v.fb_product_link !== undefined) {
    const links = [].concat(v.fb_product_link);
    if (links.some((x) => typeof x !== "string" || !/^https?:\/\/\S+$/.test(x.trim()))) errors.push(`${at}: "fb_product_link" phải là link http(s) hoặc mảng các link`);
  }
  if (v.publish_at !== undefined && v.publish_at !== "") {
    const m = /^(\d{4})-(\d{2})-(\d{2})[T ](\d{1,2}):(\d{2})/.exec(String(v.publish_at));
    const when = m && new Date(+m[1], m[2] - 1, +m[3], +m[4], +m[5]);
    if (!when || isNaN(when)) errors.push(`${at}: publish_at "${v.publish_at}" phải có dạng YYYY-MM-DD HH:mm`);
    else if (when < Date.now()) warns.push(`${at}: publish_at ${v.publish_at} đã qua, lên lịch sẽ báo lỗi`);
    else if (when.getMinutes() % 15) warns.push(`${at}: publish_at sẽ được làm tròn lên mốc 15 phút`);
  }
});

if (noTags) warns.push(`${noTags} video chưa có "tags" (thẻ YouTube). Nên thêm 5–15 cụm từ khóa đúng chủ đề, ví dụ ["tâm linh dân gian", "kiêng kị", "tâm linh việt nam"]`);

if (fs.existsSync(dir)) {
  const extra = fs.readdirSync(dir).filter((f) => VIDEO_RE.test(f) && !files.has(f));
  if (extra.length) warns.push(`Có ${extra.length} file video trong thư mục chưa nằm trong videos.json: ${extra.slice(0, 5).join(", ")}${extra.length > 5 ? ", …" : ""}`);
}

for (const w of warns) console.log(`⚠ ${w}`);
for (const e of errors) console.log(`✗ ${e}`);
console.log(errors.length ? `\n✗ ${errors.length} lỗi, ${warns.length} cảnh báo trong ${jsonPath}` : `\n✓ ${data.length} video hợp lệ (${warns.length} cảnh báo) · ${jsonPath}`);
process.exit(errors.length ? 1 : 0);
