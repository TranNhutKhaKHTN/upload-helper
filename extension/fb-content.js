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
    if (!box) return { ok: false, msg: t("fb_no_caption") };
    if (!(await setCaption(box, caption(video)))) return { ok: false, msg: t("fb_caption_fail", { box: describe(box) }) };
    const links = productLinks(video);
    if (!links.length) return { ok: true, msg: t("fb_caption_ok") };
    for (const link of links) {
      const r = await addProduct(link);
      if (!r.ok) return { ok: false, msg: t("fb_caption_ok") + " " + r.msg };
    }
    return { ok: true, msg: t("fb_caption_ok") + " " + t("fb_product_ok", { n: links.length }) };
  }

  // ---- "Thêm sản phẩm" / "Add product": attach affiliate product links to the reel ----
  // fb_product_link in videos.json: one URL or an array of URLs.
  const productLinks = (v) => [].concat(v.fb_product_link ?? []).map((s) => String(s).trim()).filter(Boolean);
  const PRODUCT_LABELS = ["thêm sản phẩm", "add product", "add products", "gắn thẻ sản phẩm", "tag product", "tag products",
    "thêm liên kết sản phẩm", "add product link", "liên kết sản phẩm", "product link", "sản phẩm", "products"];
  const LINK_HINT = /liên kết|link|url|đường dẫn|dán|paste|https?:/i;
  const CONFIRM = ["thêm", "add", "lưu", "save", "xong", "done", "áp dụng", "apply", "xác nhận", "confirm", "tiếp", "next", "gắn thẻ", "tag"];

  // The entry point is a button or a row whose first line of text is one of the labels.
  function findProductButton() {
    for (const el of document.querySelectorAll('[role="button"], button, [role="link"], [role="menuitem"]')) {
      if (!visible(el) || el.closest('[role="dialog"][aria-label*="sản phẩm" i], [role="dialog"][aria-label*="product" i]')) continue;
      const first = ((el.getAttribute("aria-label") || el.innerText || "").split("\n")[0] || "").trim().toLowerCase();
      if (PRODUCT_LABELS.includes(first)) return el;
    }
    return null;
  }
  // Topmost visible dialog (the product picker opens above the reel composer).
  const topDialog = () => [...document.querySelectorAll('[role="dialog"]')].filter(visible).pop() || null;
  function linkField(root) {
    const fields = editables(root).filter((el) => !CAPTION_HINT.test(fieldHint(el)) || LINK_HINT.test(fieldHint(el)));
    return fields.find((el) => LINK_HINT.test(fieldHint(el))) || (fields.length === 1 ? fields[0] : null);
  }
  function findIn(root, labels) {
    for (const el of root.querySelectorAll('[role="button"], button')) {
      if (enabled(el) && labels.includes(label(el))) return el;
    }
    return null;
  }

  async function addProduct(link) {
    const btn = await waitFor(findProductButton, 5000);
    if (!btn) return { ok: false, msg: t("fb_product_no_btn") };
    const composer = topDialog();
    btn.click();
    const dlg = await waitFor(() => { const d = topDialog(); return d && d !== composer && linkField(d) ? d : null; }, 8000)
      || await waitFor(() => { const d = topDialog(); return d && linkField(d) ? d : null; }, 2000);
    if (!dlg) return { ok: false, msg: t("fb_product_no_input") };
    const field = linkField(dlg);
    if (!(await setInput(field, link))) return { ok: false, msg: t("fb_product_no_input") };
    await sleep(2500); // Facebook looks up the product behind the link
    // Click Add / Save / Done until the picker closes (some flows confirm twice).
    for (let i = 0; i < 4 && visible(dlg) && dlg.isConnected; i++) {
      const ok = await waitFor(() => findIn(dlg, CONFIRM), 15000);
      if (!ok) break;
      ok.click();
      await sleep(1800);
    }
    if (visible(dlg) && dlg.isConnected) return { ok: false, msg: t("fb_product_fail") };
    return { ok: true };
  }

  async function publish() {
    const btn = await waitFor(() => findButton(PUBLISH), 180000); // stays disabled while Facebook processes the video
    if (!btn) return { ok: false, msg: t("fb_publish_fail") };
    btn.click();
    const gone = await waitFor(() => !onCreatePage() || !findButton(PUBLISH, false), 90000);
    return gone
      ? { ok: true, msg: t("fb_published") }
      : { ok: true, msg: t("fb_publish_unconfirmed") };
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
    if (title && f.title && (await setInput(title, f.title))) did.push("title");
    if (desc && (await setInput(desc, f.caption))) did.push("caption");
    return did;
  }

  // Per-video caption boxes on the bulk page, in page order.
  const captionFields = () => editables(document).filter(
    (el) => (el.getAttribute("contenteditable") === "true" || el.tagName === "TEXTAREA") && CAPTION_HINT.test(fieldHint(el)));

  async function bulkUpload({ files }) {
    if (!onBulkPage()) return { ok: false, msg: t("fb_not_bulk") };
    const input = fileInput();
    if (!input) return { ok: false, msg: t("fb_no_bulk_input") };
    const list = [];
    for (const f of files) {
      const parts = incoming[f.id];
      delete incoming[f.id];
      if (!parts || parts.some((p) => p === undefined)) return { ok: false, msg: t("fb_file_incomplete", { name: f.name }) };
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
        results.push({ name: f.name, ok: did.includes("caption"), did });
        await sleep(400);
      }
    } else {
      // Facebook does not show file names: match caption boxes to files by order.
      const boxes = captionFields();
      if (boxes.length === files.length) {
        warn = t("fb_order_warn");
        for (const [i, f] of files.entries()) {
          const ok = await setCaption(boxes[i], f.caption);
          results.push({ name: f.name, ok, did: ok ? ["caption_order"] : [] });
          await sleep(400);
        }
      } else {
        warn = t("fb_count_warn", { boxes: boxes.length, n: files.length });
        files.forEach((f) => results.push({ name: f.name, ok: false, did: [] }));
      }
    }
    const filled = results.filter((r) => r.ok).length;
    return {
      ok: true,
      results,
      msg: t("fb_bulk_done", { n: files.length, filled, warn }),
    };
  }

  // Compact outline of the page's fields and buttons, for debugging selector problems.
  function dump() {
    const lines = [`URL: ${location.pathname}`];
    for (const el of document.querySelectorAll('input[type="file"]')) lines.push(`FILE accept="${el.accept.slice(0, 30)}" multiple=${el.multiple}`);
    const fields = editables(document);
    lines.push(`--- ${fields.length} fields, ${captionFields().length} caption boxes`);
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
    lines.push("--- buttons");
    for (const [k, n] of Object.entries(btns)) lines.push(`BTN "${k}"${n > 1 ? " ×" + n : ""}`);
    lines.push("--- text resembling file names / video titles");
    const tw = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    let c = 0;
    for (let n = tw.nextNode(); n && c < 40; n = tw.nextNode()) {
      const t = n.nodeValue.trim();
      if (/\.(mp4|mov|webm|m4v)\b|^[a-z0-9]+(-[a-z0-9]+){2,}$/i.test(t) && visible(n.parentElement)) { lines.push(`TEXT "${t.slice(0, 60)}"`); c++; }
    }
    lines.push(`--- videos on page: ${document.querySelectorAll("video").length}`);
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
    if (!parts || parts.some((p) => p === undefined)) return { ok: false, msg: t("file_incomplete") };
    const input = fileInput();
    if (!input) return { ok: false, msg: t("fb_no_input") };

    const dt = new DataTransfer();
    dt.items.add(new File(parts.map(b64ToBytes), name, { type: mime || "video/mp4" }));
    input.files = dt.files;
    input.dispatchEvent(new Event("input", { bubbles: true }));
    input.dispatchEvent(new Event("change", { bubbles: true }));

    const r = await fill(video);
    if (!r.ok) return { ...r, msg: t("sent_prefix", { name }) + r.msg };
    if (!autoFinish) return { ...r, msg: t("uploaded_prefix", { name }) + r.msg };
    await sleep(1000);
    const p = await publish();
    return { ok: p.ok, finished: p.ok, msg: t(p.ok ? "ok_prefix" : "partial_prefix", { name }) + p.msg };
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
