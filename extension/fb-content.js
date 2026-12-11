// Upload Helper — runs on facebook.com, driven by the side panel.
// Flow on facebook.com/reels/create: attach file → Tiếp → … → caption → (optional) Đăng.
// Facebook's class names are obfuscated, so everything is found by role, aria-label and visible text.
(() => {
  "use strict";
  const LOAD_ID = Date.now() + "-" + Math.random().toString(36).slice(2); // changes on every page load

  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const visible = (el) => {
    if (!el || !el.getClientRects().length) return false;
    const s = getComputedStyle(el);
    return s.visibility !== "hidden" && s.display !== "none";
  };
  const enabled = (el) => visible(el) && el.getAttribute("aria-disabled") !== "true" && !el.disabled;
  async function waitFor(fn, ms = 8000) {
    for (let t = 0; t < ms; t += 300) { const v = fn(); if (v) return v; await sleep(300); }
    return null;
  }
  const label = (el) => ((el.getAttribute("aria-label") || el.innerText || "").trim().toLowerCase());

  const NEXT = ["tiếp", "next", "tiếp tục", "continue"];
  const PUBLISH = ["đăng", "publish", "chia sẻ", "share", "chia sẻ ngay", "share now", "đăng ngay", "post"];
  const CAPTION_HINT = /mô tả|describe|description|caption|chú thích|viết gì đó|write something|bạn đang nghĩ gì|what's on your mind|nói gì đó|say something/i;
  const NOT_CAPTION = /tin nhắn|message|bình luận|comment|tìm kiếm|search/i;

  const onCreatePage = () => /\/reels\/create/.test(location.pathname);
  const onBulkPage = () => /\/bulk_upload/.test(location.pathname);

  function fileInput() {
    const all = [...document.querySelectorAll('input[type="file"]')];
    if (onBulkPage()) return all.find((i) => i.multiple && /video|^$/i.test(i.accept || "")) || all.find((i) => i.multiple) || null;
    return all.find((i) => /video/i.test(i.accept || "")) || (onCreatePage() ? all[0] : null) || null;
  }
  function findButton(labels, needEnabled = true) {
    for (const el of document.querySelectorAll('[role="button"], button')) {
      if (!visible(el) || (needEnabled && !enabled(el))) continue;
      if (labels.includes(label(el))) return el;
    }
    return null;
  }
  function captionBox() {
    const boxes = [...document.querySelectorAll('[contenteditable="true"]')].filter((el) => {
      if (!visible(el)) return false;
      const a = (el.getAttribute("aria-label") || "") + " " + (el.getAttribute("aria-placeholder") || "") + " " + (el.closest("[aria-label]")?.getAttribute("aria-label") || "");
      return !NOT_CAPTION.test(a);
    });
    const hinted = boxes.find((el) => CAPTION_HINT.test((el.getAttribute("aria-label") || "") + " " + (el.getAttribute("aria-placeholder") || "") + " " + (el.parentElement?.innerText || "").slice(0, 120)));
    return hinted || boxes[0] || null;
  }

  const caption = (v) => v.fb_description || v.description || ""; // side panel sends the final caption

  // Facebook uses a Lexical editor: it applies edits a moment later, so wait before checking.
  const flat = (t) => (t || "").replace(/\s+/g, " ").trim();
  async function setCaption(el, text) {
    const probe = flat(text).slice(0, 15);
    const has = () => flat(el.innerText).includes(probe);
    const settle = async () => { for (let t = 0; t < 1500 && !has(); t += 150) await sleep(150); return has(); };

    el.click();
    el.focus();
    document.execCommand("selectAll", false);
    document.execCommand("insertText", false, text);
    if (await settle()) return true;

    el.focus();
    document.execCommand("selectAll", false);
    const dt = new DataTransfer();
    dt.setData("text/plain", text);
    el.dispatchEvent(new ClipboardEvent("paste", { clipboardData: dt, bubbles: true, cancelable: true }));
    return settle();
  }
  const describe = (el) =>
    `[aria-label="${el.getAttribute("aria-label") || ""}" placeholder="${el.getAttribute("aria-placeholder") || ""}" role="${el.getAttribute("role") || ""}"]`;

  // Click "Tiếp" until the caption box shows up (upload step → edit step → settings step).
  async function reachCaption() {
    for (let i = 0; i < 4; i++) {
      const box = captionBox();
      if (box) return box;
      const next = await waitFor(() => findButton(NEXT) || captionBox(), i === 0 ? 180000 : 20000);
      if (!next) return null;
      if (next.getAttribute("contenteditable") === "true") return next;
      next.click();
      await sleep(1500);
    }
    return captionBox();
  }

  async function fill(video) {
    const box = await reachCaption();
    if (!box) return { ok: false, msg: "Không thấy ô mô tả thước phim. Có thể Facebook đã đổi giao diện — hãy tự dán nội dung (nút Copy)." };
    return (await setCaption(box, caption(video)))
      ? { ok: true, msg: "Đã điền mô tả. Kiểm tra lại rồi tự bấm Đăng." }
      : { ok: false, msg: `Không điền được mô tả vào ô ${describe(box)}. Hãy dán thủ công (nút Copy).` };
  }

  async function publish() {
    const btn = await waitFor(() => findButton(PUBLISH), 180000); // stays disabled while Facebook processes the video
    if (!btn) return { ok: false, msg: "Nút “Đăng” chưa bấm được (video có thể vẫn đang xử lý)." };
    btn.click();
    const gone = await waitFor(() => !onCreatePage() || !findButton(PUBLISH, false), 90000);
    return gone
      ? { ok: true, msg: "Đã đăng thước phim." }
      : { ok: true, msg: "Đã bấm Đăng nhưng chưa thấy Facebook xác nhận — hãy kiểm tra lại." };
  }

  // ---- Professional Dashboard → Bulk upload ----
  // Attach all files at once, then fill each video's fields. Never clicks Publish/Schedule.
  const editables = (root) => [...root.querySelectorAll('[contenteditable="true"], textarea, input[type="text"], input:not([type])')].filter(visible);
  const fieldHint = (el) => ((el.getAttribute("aria-label") || "") + " " + (el.getAttribute("placeholder") || "") + " " + (el.getAttribute("aria-placeholder") || "")).toLowerCase();
  const baseName = (n) => n.replace(/\.[^.]+$/, "");

  // Elements that show a given file name: text nodes, or inputs pre-filled with it.
  function anchorsFor(name) {
    const keys = [name, baseName(name)];
    const out = [];
    const tw = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let n = tw.nextNode(); n; n = tw.nextNode()) {
      const t = n.nodeValue.trim();
      if (t && keys.some((k) => t === k || t.includes(name)) && visible(n.parentElement)) out.push(n.parentElement);
    }
    for (const el of editables(document)) {
      const val = el.value ?? el.innerText ?? "";
      if (keys.includes(val.trim())) out.push(el);
    }
    return out;
  }

  // Smallest ancestor holding editable fields but no other file's name = that video's card.
  function cardFor(name, others) {
    for (const a of anchorsFor(name)) {
      let card = null;
      for (let el = a; el && el !== document.body; el = el.parentElement) {
        const txt = el.innerText || "";
        if (others.some((o) => txt.includes(baseName(o)))) break;
        if (editables(el).length) card = el;
      }
      if (card) return card;
    }
    return null;
  }

  function setInput(el, text) {
    if (el.getAttribute("contenteditable") === "true") return setCaption(el, text);
    const proto = el.tagName === "TEXTAREA" ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
    Object.getOwnPropertyDescriptor(proto, "value").set.call(el, text);
    el.dispatchEvent(new Event("input", { bubbles: true }));
    el.dispatchEvent(new Event("change", { bubbles: true }));
    return Promise.resolve(el.value === text);
  }

  async function fillCard(card, f) {
    const fields = editables(card);
    const title = fields.find((el) => /tiêu đề|title/.test(fieldHint(el)));
    const desc = fields.find((el) => el !== title && CAPTION_HINT.test(fieldHint(el)))
      || fields.find((el) => el !== title && el.getAttribute("contenteditable") === "true")
      || fields.find((el) => el !== title && el.tagName === "TEXTAREA");
    const did = [];
    if (title && f.title && (await setInput(title, f.title))) did.push("tiêu đề");
    if (desc && (await setInput(desc, f.caption))) did.push("mô tả");
    return did;
  }

  // Per-video caption boxes on the bulk page, in page order.
  const captionFields = () => editables(document).filter(
    (el) => (el.getAttribute("contenteditable") === "true" || el.tagName === "TEXTAREA") && CAPTION_HINT.test(fieldHint(el)));

  async function bulkUpload({ files }) {
    if (!onBulkPage()) return { ok: false, msg: "Tab không ở trang Tải lên hàng loạt." };
    const input = fileInput();
    if (!input) return { ok: false, msg: "Không thấy ô chọn nhiều video trên trang Tải lên hàng loạt." };
    const list = [];
    for (const f of files) {
      const parts = incoming[f.id];
      delete incoming[f.id];
      if (!parts || parts.some((p) => p === undefined)) return { ok: false, msg: `Nhận file ${f.name} bị thiếu, thử lại.` };
      list.push(new File(parts.map(b64ToBytes), f.name, { type: f.mime || "video/mp4" }));
    }
    const dt = new DataTransfer();
    list.forEach((file) => dt.items.add(file));
    input.files = dt.files;
    input.dispatchEvent(new Event("input", { bubbles: true }));
    input.dispatchEvent(new Event("change", { bubbles: true }));

    // wait until every file shows up: by name, or one caption box per new video
    const names = files.map((f) => f.name);
    const before = captionFields().length;
    await waitFor(() => names.every((n) => anchorsFor(n).length) || captionFields().length >= before + files.length, 120000);
    await sleep(2000);

    const results = [];
    let warn = "";
    if (names.every((n) => anchorsFor(n).length)) {
      for (const f of files) {
        const card = cardFor(f.name, names.filter((n) => n !== f.name));
        const did = card ? await fillCard(card, f) : [];
        results.push({ name: f.name, ok: did.includes("mô tả"), did });
        await sleep(400);
      }
    } else {
      // Facebook does not show file names: match caption boxes to files by order.
      const boxes = captionFields();
      if (boxes.length === files.length) {
        warn = " Facebook không hiện tên file nên mô tả được điền THEO THỨ TỰ — hãy kiểm tra mỗi mô tả khớp đúng video.";
        for (const [i, f] of files.entries()) {
          const ok = await setCaption(boxes[i], f.caption);
          results.push({ name: f.name, ok, did: ok ? ["mô tả (theo thứ tự)"] : [] });
          await sleep(400);
        }
      } else {
        warn = ` Có ${boxes.length} ô mô tả cho ${files.length} video nên không ghép được — hãy dán thủ công (nút Copy) và gửi “Copy thông tin trang” cho AI của bạn.`;
        files.forEach((f) => results.push({ name: f.name, ok: false, did: [] }));
      }
    }
    const filled = results.filter((r) => r.ok).length;
    return {
      ok: true,
      results,
      msg: `Đã gắn ${files.length} video, điền mô tả cho ${filled}/${files.length}. Kiểm tra lại rồi tự bấm Đăng / Lên lịch trên Facebook.${warn}`,
    };
  }

  // Compact outline of the page's fields and buttons, for debugging selector problems.
  function dump() {
    const lines = [`URL: ${location.pathname}`];
    for (const el of document.querySelectorAll('input[type="file"]')) lines.push(`FILE accept="${el.accept.slice(0, 30)}" multiple=${el.multiple}`);
    const fields = editables(document);
    lines.push(`--- ${fields.length} ô nhập, ${captionFields().length} ô mô tả`);
    for (const el of fields) {
      // text around the field (its card), to see how videos are labelled
      let ctx = el.parentElement;
      for (let k = 0; k < 6 && ctx && flat(ctx.innerText).length < 30; k++) ctx = ctx.parentElement;
      lines.push(`FIELD <${el.tagName.toLowerCase()}${el.getAttribute("contenteditable") ? " ce" : ""}> hint="${fieldHint(el).trim()}" text="${flat(el.value ?? el.innerText).slice(0, 30)}" near="${flat(ctx?.innerText).slice(0, 80)}"`);
    }
    const btns = {};
    for (const el of document.querySelectorAll('[role="button"], button')) {
      if (!visible(el)) continue;
      const l = label(el).replace(/\s+/g, " ").slice(0, 40);
      if (l) { const k = l + (el.getAttribute("aria-disabled") === "true" ? " (disabled)" : ""); btns[k] = (btns[k] || 0) + 1; }
    }
    lines.push("--- nút");
    for (const [k, n] of Object.entries(btns)) lines.push(`BTN "${k}"${n > 1 ? " ×" + n : ""}`);
    lines.push("--- chữ giống tên file / tiêu đề video");
    const tw = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    let c = 0;
    for (let n = tw.nextNode(); n && c < 40; n = tw.nextNode()) {
      const t = n.nodeValue.trim();
      if (/\.(mp4|mov|webm|m4v)\b|^[a-z0-9]+(-[a-z0-9]+){2,}$/i.test(t) && visible(n.parentElement)) { lines.push(`TEXT "${t.slice(0, 60)}"`); c++; }
    }
    lines.push(`--- video trên trang: ${document.querySelectorAll("video").length}`);
    return lines.slice(0, 300).join("\n");
  }

  // ---- receiving the file from the side panel in base64 chunks ----
  const incoming = {};
  function b64ToBytes(b64) {
    const bin = atob(b64);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }

  async function uploadAndFill({ id, name, mime, video, autoFinish }) {
    const parts = incoming[id];
    delete incoming[id];
    if (!parts || parts.some((p) => p === undefined)) return { ok: false, msg: "Nhận file bị thiếu, thử lại." };
    const input = fileInput();
    if (!input) return { ok: false, msg: "Không thấy ô tải video trên trang tạo thước phim." };

    const dt = new DataTransfer();
    dt.items.add(new File(parts.map(b64ToBytes), name, { type: mime || "video/mp4" }));
    input.files = dt.files;
    input.dispatchEvent(new Event("input", { bubbles: true }));
    input.dispatchEvent(new Event("change", { bubbles: true }));

    const r = await fill(video);
    if (!r.ok) return { ...r, msg: "Đã gửi " + name + ". " + r.msg };
    if (!autoFinish) return { ...r, msg: "Đã tải lên " + name + ". " + r.msg };
    await sleep(1000);
    const p = await publish();
    return { ok: p.ok, finished: p.ok, msg: (p.ok ? "✓ " + name + ": " : "Đã tải lên và điền " + name + ", nhưng ") + p.msg };
  }

  chrome.runtime.onMessage.addListener((msg, _sender, reply) => {
    switch (msg?.type) {
      case "status":
        reply({ loadId: LOAD_ID, create: onCreatePage(), bulk: onBulkPage(), input: !!fileInput(), caption: !onBulkPage() && !!captionBox() });
        return;
      case "chunk":
        (incoming[msg.id] ||= new Array(msg.n))[msg.i] = msg.data;
        reply({ ok: true });
        return;
      case "upload":
        uploadAndFill(msg).then(reply);
        return true;
      case "bulk":
        bulkUpload(msg).then(reply);
        return true;
      case "dump":
        reply({ ok: true, text: dump() });
        return;
      case "fill":
        fill(msg.video).then(reply);
        return true;
    }
  });
})();
