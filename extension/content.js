// Upload Helper — runs in YouTube Studio, driven by the side panel.
// It attaches the chosen file, fills the fields and (when "auto finish" is on) saves with the
// visibility chosen in the panel: Unlisted (default), Private or Public.
(() => {
  "use strict";

  const SEL = {
    dialog: "ytcp-uploads-dialog",
    fileInput: 'ytcp-uploads-dialog input[type="file"]',
    title: "#title-textarea #textbox",
    description: "#description-textarea #textbox",
    notForKids: 'tp-yt-paper-radio-button[name="VIDEO_MADE_FOR_KIDS_NOT_MFK"]',
  };

  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  // offsetParent is null for position:fixed elements (Studio's top bar), so use layout boxes instead.
  const visible = (el) => {
    if (!el || !el.getClientRects().length) return false;
    const s = getComputedStyle(el);
    return s.visibility !== "hidden" && s.display !== "none";
  };

  function dialog() {
    const d = document.querySelector(SEL.dialog);
    return visible(d) ? d : null;
  }
  function detailsForm() {
    const d = dialog();
    return d && d.querySelector(SEL.title) ? d : null;
  }

  // Replace the text of a contenteditable box the way a user would,
  // so Studio's own listeners register the change.
  function setEditable(el, text) {
    el.focus();
    const range = document.createRange();
    range.selectNodeContents(el);
    const sel = window.getSelection();
    sel.removeAllRanges();
    sel.addRange(range);
    const ok = document.execCommand("insertText", false, text);
    if (!ok || el.innerText.trim() !== text.trim()) {
      el.innerText = text;
      el.dispatchEvent(new InputEvent("input", { bubbles: true }));
    }
    el.blur();
  }

  function fill(video) {
    const dlg = detailsForm();
    if (!dlg) return { ok: false, msg: "Chưa thấy màn hình nhập thông tin video." };
    const done = [];
    const title = dlg.querySelector(SEL.title);
    const desc = dlg.querySelector(SEL.description);
    if (title) { setEditable(title, video.title); done.push("tiêu đề"); }
    if (desc) { setEditable(desc, video.description); done.push("mô tả"); }
    const kids = dlg.querySelector(SEL.notForKids);
    if (kids) {
      if (kids.getAttribute("aria-checked") !== "true") kids.click();
      done.push("không dành cho trẻ em");
    }
    return done.length
      ? { ok: true, msg: "Đã điền " + done.join(", ") + ". Kiểm tra lại rồi tự bấm Tiếp / Lên lịch." }
      : { ok: false, msg: "Không tìm thấy ô nhập. Có thể YouTube đã đổi giao diện." };
  }

  // Open the upload dialog: dashboard "upload" icon if present, else Create → Upload videos.
  async function waitFor(fn, ms = 8000) {
    for (let t = 0; t < ms; t += 250) { const v = fn(); if (v) return v; await sleep(250); }
    return null;
  }
  const UPLOAD_LABELS = ["tải video lên", "upload videos", "upload video"];
  function findUploadMenuItem() {
    const items = document.querySelectorAll("tp-yt-paper-item, ytcp-text-menu tp-yt-paper-item, #text-item-0");
    for (const it of items) {
      if (!visible(it)) continue;
      const txt = (it.innerText || "").trim().toLowerCase();
      if (it.id === "text-item-0" || UPLOAD_LABELS.some((l) => txt.includes(l))) return it;
    }
    return null;
  }
  // The Create button (camera icon + "Tạo"/"Create"): try known ids, then match by text or aria-label.
  const CREATE_LABELS = ["tạo", "create"];
  function findCreateButton() {
    for (const s of ["#create-icon", "ytcp-button#create-icon", "ytcp-button[id*='create']", "button[aria-label*='Tạo']", "button[aria-label*='Create']"]) {
      const el = document.querySelector(s);
      if (visible(el)) return el;
    }
    const cands = document.querySelectorAll("ytcp-header button, ytcp-header ytcp-button, ytcp-header tp-yt-paper-button, header button, ytcp-button, button");
    for (const el of cands) {
      if (!visible(el)) continue;
      const txt = (el.innerText || "").trim().toLowerCase();
      const aria = (el.getAttribute("aria-label") || "").trim().toLowerCase();
      if (CREATE_LABELS.includes(txt) || CREATE_LABELS.includes(aria)) return el;
    }
    return null;
  }

  async function openUploadDialog() {
    if (detailsForm()) return { ok: false, msg: "Hộp thoại đang có video khác. Đóng nó rồi thử lại." };
    if (dialog() && document.querySelector(SEL.fileInput)) return { ok: true };
    const quick = document.querySelector("#upload-icon, ytcp-icon-button#upload-icon");
    if (visible(quick)) {
      quick.click();
    } else {
      const create = findCreateButton();
      if (!create) return { ok: false, msg: "Không thấy nút Tạo trên trang. Thử tải lại trang YouTube Studio." };
      create.click();
      const item = await waitFor(findUploadMenuItem, 4000);
      if (!item) return { ok: false, msg: "Đã bấm Tạo nhưng không thấy mục “Tải video lên”." };
      item.click();
    }
    const ok = await waitFor(() => dialog() && document.querySelector(SEL.fileInput));
    return ok ? { ok: true } : { ok: false, msg: "Không mở được hộp thoại tải lên." };
  }

  // ---- Next → Next → Next → <visibility> → Done ----
  const PRIVACY_LABEL = { UNLISTED: "Không công khai", PRIVATE: "Riêng tư", PUBLIC: "Công khai" };
  const NAV = {
    next: "ytcp-uploads-dialog #next-button",
    done: "ytcp-uploads-dialog #done-button",
    radio: (p) => `ytcp-uploads-dialog tp-yt-paper-radio-button[name="${p}"]`,
    close: "ytcp-video-share-dialog #close-button, ytcp-uploads-still-processing-dialog #close-button, ytcp-prechecks-warning-dialog #primary-action-button",
  };
  const enabled = (el) => visible(el) && el.getAttribute("aria-disabled") !== "true" && !el.hasAttribute("disabled");

  async function finishWith(privacy = "UNLISTED") {
    if (!PRIVACY_LABEL[privacy]) privacy = "UNLISTED";
    const label = PRIVACY_LABEL[privacy];
    // walk forward until the visibility step shows the radio buttons
    for (let i = 0; i < 5 && !visible(document.querySelector(NAV.radio(privacy))); i++) {
      const next = await waitFor(() => { const b = document.querySelector(NAV.next); return enabled(b) ? b : null; }, 15000);
      if (!next) return { ok: false, msg: "Không bấm được “Tiếp”. Hãy kiểm tra hộp thoại." };
      next.click();
      await sleep(900);
    }
    const radio = await waitFor(() => { const r = document.querySelector(NAV.radio(privacy)); return visible(r) ? r : null; }, 8000);
    if (!radio) return { ok: false, msg: `Không thấy lựa chọn “${label}”.` };
    radio.click();
    await sleep(600);
    if (radio.getAttribute("aria-checked") !== "true") return { ok: false, msg: `Chưa chọn được “${label}”.` };
    const done = await waitFor(() => { const b = document.querySelector(NAV.done); return enabled(b) ? b : null; }, 30000);
    if (!done) return { ok: false, msg: "Nút “Lưu/Hoàn thành” chưa bấm được." };
    done.click();
    // close the follow-up dialog (share link / still processing) so the next upload can start
    const closeBtn = await waitFor(() => { const b = document.querySelector(NAV.close); return visible(b) ? b : null; }, 20000);
    if (closeBtn) { closeBtn.click(); await sleep(500); }
    return { ok: true, msg: `Đã lưu ở chế độ ${label}.` };
  }

  // ---- receiving the file from the side panel in base64 chunks ----
  const incoming = {}; // id -> array of base64 chunks

  function b64ToBytes(b64) {
    const bin = atob(b64);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }

  async function uploadAndFill({ id, name, mime, video, autoFinish, privacy }) {
    const parts = incoming[id];
    delete incoming[id];
    if (!parts || parts.some((p) => p === undefined)) return { ok: false, msg: "Nhận file bị thiếu, thử lại." };
    if (detailsForm()) return { ok: false, msg: "Hộp thoại đang có video khác. Đóng nó rồi bấm Tạo → Tải video lên." };
    const input = document.querySelector(SEL.fileInput);
    if (!dialog() || !input) return { ok: false, msg: "Hãy bấm Tạo → Tải video lên trên YouTube Studio trước." };

    const file = new File(parts.map(b64ToBytes), name, { type: mime || "video/mp4" });
    const dt = new DataTransfer();
    dt.items.add(file);
    input.files = dt.files;
    input.dispatchEvent(new Event("change", { bubbles: true }));

    // wait for the details form, then let Studio pre-fill the title before overwriting it
    for (let i = 0; i < 60 && !detailsForm(); i++) await sleep(500);
    if (!detailsForm()) return { ok: false, msg: "Đã gửi file nhưng chưa thấy màn hình nhập thông tin. Bấm “Điền lại” khi nó hiện ra." };
    await sleep(1500);
    const r = fill(video);
    if (!r.ok) return r;
    if (!autoFinish) { r.msg = "Đã tải lên " + name + ". " + r.msg; return r; }
    await sleep(800);
    const f = await finishWith(privacy);
    return { ok: f.ok, finished: f.ok, msg: (f.ok ? "✓ " + name + ": " : "Đã tải lên và điền " + name + ", nhưng ") + f.msg };
  }

  // Text snapshot of the upload dialog / header for debugging selectors (pasted to an AI assistant).
  function dump() {
    const root = dialog() || document.querySelector("ytcp-header") || document.body;
    const lines = [`URL: ${location.href}`, `Dialog: ${!!dialog()} · Details: ${!!detailsForm()}`];
    const sel = "button, ytcp-button, tp-yt-paper-item, tp-yt-paper-radio-button, input, [contenteditable=true], [role=button], [role=radio]";
    for (const el of root.querySelectorAll(sel)) {
      if (!visible(el)) continue;
      const attrs = ["id", "name", "aria-label", "aria-checked", "aria-disabled", "type"]
        .map((a) => el.getAttribute(a) && `${a}="${el.getAttribute(a)}"`).filter(Boolean).join(" ");
      const txt = (el.innerText || "").trim().replace(/\s+/g, " ").slice(0, 60);
      lines.push(`<${el.tagName.toLowerCase()} ${attrs}> ${txt}`);
      if (lines.length > 250) break;
    }
    return lines.join("\n");
  }

  chrome.runtime.onMessage.addListener((msg, _sender, reply) => {
    switch (msg?.type) {
      case "status":
        reply({ dialog: !!dialog(), details: !!detailsForm() });
        return;
      case "chunk":
        (incoming[msg.id] ||= new Array(msg.n))[msg.i] = msg.data;
        reply({ ok: true });
        return;
      case "open":
        openUploadDialog().then(reply);
        return true; // async reply
      case "upload":
        uploadAndFill(msg).then(reply);
        return true; // async reply
      case "fill":
        reply(fill(msg.video));
        return;
      case "dump":
        reply({ ok: true, text: dump() });
        return;
    }
  });
})();
