// Upload Helper — runs in YouTube Studio, driven by the side panel.
// It attaches the chosen file, fills title / description / tags and (when "auto finish" is on) saves
// with the visibility chosen in the panel: Unlisted (default), Private, Public, or Scheduled at a time.
(() => {
  "use strict";

  const SEL = {
    dialog: "ytcp-uploads-dialog",
    fileInput: 'ytcp-uploads-dialog input[type="file"]',
    title: "#title-textarea #textbox",
    description: "#description-textarea #textbox",
    notForKids: 'tp-yt-paper-radio-button[name="VIDEO_MADE_FOR_KIDS_NOT_MFK"]',
    // "Show more" on the details step reveals the Tags box.
    moreToggle: "ytcp-video-metadata-editor #toggle-button, ytcp-uploads-details #toggle-button, #toggle-button",
    tagsInput: "#tags-container input#text-input, ytcp-free-text-chip-bar input#text-input, #tags-container input",
    tagChip: "#tags-container ytcp-chip, ytcp-free-text-chip-bar ytcp-chip",
  };
  const MORE_LABELS = ["hiện thêm", "show more", "xem thêm"];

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

  // Type into a plain <input> like a user (fires real input events), falling back to the value setter.
  function typeInto(input, text, replace = true) {
    input.focus();
    if (replace) input.select();
    if (!document.execCommand("insertText", false, text)) {
      const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set;
      set.call(input, (replace ? "" : input.value) + text);
      input.dispatchEvent(new Event("input", { bubbles: true }));
    }
  }
  const pressEnter = (el) => {
    for (const type of ["keydown", "keypress", "keyup"]) {
      const ev = new KeyboardEvent(type, { key: "Enter", code: "Enter", keyCode: 13, which: 13, charCode: type === "keypress" ? 13 : 0, bubbles: true, cancelable: true, composed: true });
      // older handlers read keyCode/which, which the constructor may leave at 0
      for (const k of ["keyCode", "which"]) if (ev[k] !== 13) Object.defineProperty(ev, k, { get: () => 13 });
      el.dispatchEvent(ev);
    }
  };

  function findTagsInput(dlg) {
    for (const el of dlg.querySelectorAll(SEL.tagsInput)) if (visible(el)) return el;
    return null;
  }
  function findMoreToggle(dlg) {
    for (const el of dlg.querySelectorAll(SEL.moreToggle)) if (visible(el)) return el;
    for (const el of dlg.querySelectorAll("ytcp-button, button")) {
      const txt = (el.innerText || "").trim().toLowerCase();
      if (visible(el) && MORE_LABELS.includes(txt)) return el;
    }
    return null;
  }

  // Tags live under "Show more". YouTube turns each comma-terminated piece into a chip.
  async function fillTags(dlg, tags) {
    let input = findTagsInput(dlg);
    if (!input) {
      const more = findMoreToggle(dlg);
      if (!more) return false;
      more.click();
      input = await waitFor(() => findTagsInput(dlg), 5000);
      if (!input) return false;
    }
    const before = dlg.querySelectorAll(SEL.tagChip).length;
    for (const tag of tags) { typeInto(input, tag + ",", false); await sleep(120); }
    if (input.value.trim()) { pressEnter(input); await sleep(200); }
    input.blur();
    return dlg.querySelectorAll(SEL.tagChip).length > before || !input.value.trim();
  }

  async function fill(video) {
    const dlg = detailsForm();
    if (!dlg) return { ok: false, msg: t("yt_no_details") };
    const done = [];
    const title = dlg.querySelector(SEL.title);
    const desc = dlg.querySelector(SEL.description);
    if (title) { setEditable(title, video.title); done.push(t("did_title")); }
    if (desc) { setEditable(desc, video.description); done.push(t("did_caption")); }
    const kids = dlg.querySelector(SEL.notForKids);
    if (kids) {
      if (kids.getAttribute("aria-checked") !== "true") kids.click();
      done.push(t("did_kids"));
    }
    if (!done.length) return { ok: false, msg: t("yt_no_fields") };
    const tags = Array.isArray(video.tags) ? video.tags : [];
    if (tags.length) {
      await sleep(300);
      if (await fillTags(dlg, tags)) done.push(t("did_tags", { n: tags.length }));
      else return { ok: false, msg: t("yt_tags_fail") };
    }
    return { ok: true, msg: t("yt_filled", { fields: done.join(", ") }) };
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
    if (detailsForm()) return { ok: false, msg: t("dialog_busy") };
    if (dialog() && document.querySelector(SEL.fileInput)) return { ok: true };
    const quick = document.querySelector("#upload-icon, ytcp-icon-button#upload-icon");
    if (visible(quick)) {
      quick.click();
    } else {
      const create = findCreateButton();
      if (!create) return { ok: false, msg: t("yt_no_create") };
      create.click();
      const item = await waitFor(findUploadMenuItem, 4000);
      if (!item) return { ok: false, msg: t("yt_no_upload_item") };
      item.click();
    }
    const ok = await waitFor(() => dialog() && document.querySelector(SEL.fileInput));
    return ok ? { ok: true } : { ok: false, msg: t("yt_open_fail") };
  }

  // ---- Next → Next → Next → <visibility> → Done ----
  const PRIVACY = ["UNLISTED", "PRIVATE", "PUBLIC"];
  const NAV = {
    next: "ytcp-uploads-dialog #next-button",
    done: "ytcp-uploads-dialog #done-button",
    radio: (p) => `ytcp-uploads-dialog tp-yt-paper-radio-button[name="${p}"]`,
    // newer Studio folds "Save or publish" (the radios) under an expand button on the Visibility step
    saveToggle: "ytcp-uploads-dialog #first-container-expand-button",
    close: "ytcp-video-share-dialog #close-button, ytcp-uploads-still-processing-dialog #close-button, ytcp-prechecks-warning-dialog #primary-action-button",
  };
  const enabled = (el) => visible(el) && el.getAttribute("aria-disabled") !== "true" && !el.hasAttribute("disabled");

  // ---- scheduling (visibility step → Schedule → date + time) ----
  const SCHED = {
    toggle: "ytcp-uploads-dialog #second-container-expand-button, ytcp-uploads-dialog #schedule-radio-button",
    scheduler: "ytcp-uploads-dialog ytcp-visibility-scheduler, ytcp-uploads-dialog #schedule-date-time-container",
    dateTrigger: "ytcp-uploads-dialog #datepicker-trigger",
    // newer Studio: the date box is an id-less dropdown trigger showing the date ("20 thg 12, 2026")
    anyTrigger: "ytcp-uploads-dialog ytcp-datetime-picker ytcp-dropdown-trigger, ytcp-uploads-dialog ytcp-visibility-scheduler ytcp-dropdown-trigger, ytcp-uploads-dialog ytcp-dropdown-trigger",
    dateInput: "ytcp-date-picker tp-yt-paper-input input, ytcp-date-picker input",
    timeInput: "ytcp-uploads-dialog #time-of-day-container input, ytcp-uploads-dialog ytcp-datetime-picker #time-of-day-container input",
  };
  const SCHED_LABELS = ["lên lịch", "schedule"];
  const clean = (s) => (s || "").replace(/[\s\u00a0\u202f]+/g, " ").trim().toLowerCase();
  const firstVisible = (sel) => [...document.querySelectorAll(sel)].find(visible) || null;

  function findScheduleToggle() {
    const el = firstVisible(SCHED.toggle);
    if (el) return el;
    const review = document.querySelector("ytcp-uploads-dialog ytcp-uploads-review") || dialog();
    for (const b of review?.querySelectorAll("ytcp-icon-button, tp-yt-paper-radio-button, [role=button], .expand-button") || []) {
      if (visible(b) && SCHED_LABELS.some((l) => clean(b.innerText || b.getAttribute("aria-label")).startsWith(l))) return b;
    }
    return null;
  }

  // Studio shows dates in the UI language ("Dec 20, 2026", "20 thg 12, 2026", "20/12/2026"…).
  // Find the formatter that reproduces the date it currently shows, then write ours the same way.
  function dateFormatter(shown) {
    const locales = [...new Set([document.documentElement.lang, navigator.language, "vi-VN", "en-US", "en-GB"].filter(Boolean))];
    const opts = [
      { month: "short", day: "numeric", year: "numeric" },
      { month: "long", day: "numeric", year: "numeric" },
      { day: "2-digit", month: "2-digit", year: "numeric" },
      { day: "numeric", month: "numeric", year: "numeric" },
    ];
    const want = clean(shown);
    const today = new Date();
    for (const loc of locales) for (const o of opts) {
      let f; try { f = new Intl.DateTimeFormat(loc, o); } catch { continue; }
      for (let d = -2; d <= 60; d++) {
        const x = new Date(today.getFullYear(), today.getMonth(), today.getDate() + d);
        if (clean(f.format(x)) === want) return f;
      }
    }
    return null;
  }

  function timeText(shown, when) {
    const h = when.getHours(), m = String(when.getMinutes()).padStart(2, "0");
    const ampm = /(am|pm|sa|ch)\b/i.exec(shown || "");
    // 24-hour box: Studio writes "07:00" (it starts as "00:00"); "7:00" leaves the time invalid
    if (!ampm) return `${String(h).padStart(2, "0")}:${m}`;
    const vi = /sa|ch/i.test(ampm[1]);
    const lower = ampm[1] === ampm[1].toLowerCase();
    let suf = h < 12 ? (vi ? "SA" : "AM") : (vi ? "CH" : "PM");
    if (lower) suf = suf.toLowerCase();
    return `${h % 12 || 12}:${m} ${suf}`;
  }

  function findDateTrigger() {
    const el = firstVisible(SCHED.dateTrigger);
    if (el) return el;
    return [...document.querySelectorAll(SCHED.anyTrigger)].find((t) => visible(t) && dateFormatter(t.innerText)) || null;
  }

  // The time box sits next to the date box; newer Studio dropped the #time-of-day-container id.
  function findTimeInput(trigger) {
    const el = firstVisible(SCHED.timeInput);
    if (el) return el;
    for (let p = trigger?.parentElement, i = 0; p && i < 6; p = p.parentElement, i++) {
      const hit = [...p.querySelectorAll("input")].find((x) => visible(x) && !trigger.contains(x) && !x.closest("ytcp-date-picker") && x.type !== "file");
      if (hit) return hit;
    }
    return null;
  }

  // Close the date picker the way a person does: click an empty, non-interactive spot of the upload
  // dialog (a heading), outside the calendar. Studio commits the typed date when the picker closes.
  const INTERACTIVE = "button, a, input, textarea, [role=button], [role=radio], [role=option], [contenteditable=true], " +
    "ytcp-button, ytcp-icon-button, ytcp-dropdown-trigger, tp-yt-paper-radio-button, ytcp-date-picker, ytcp-datetime-picker, ytcp-visibility-scheduler";
  function findNeutralSpot() {
    const d = dialog();
    if (!d) return null;
    const ok = (el) => visible(el) && !el.closest(INTERACTIVE) && !el.querySelector(INTERACTIVE) && (el.innerText || "").trim();
    const named = [...d.querySelectorAll("h1, h2, h3, #dialog-title, .title, [class*=title], [class*=header]")].find(ok);
    if (named) return named;
    return [...d.querySelectorAll("div, span, p")].find((el) => el.children.length === 0 && ok(el)) || null;
  }
  function clickOutside(input) {
    input.blur();
    input.dispatchEvent(new FocusEvent("focusout", { bubbles: true }));
    const spot = findNeutralSpot();
    if (!spot) return false;
    clickAt(spot);
    return true;
  }
  // A full mouse click (pointer + mouse events) on an element, like a real click there.
  function clickAt(el) {
    const r = el.getBoundingClientRect();
    const at = { bubbles: true, cancelable: true, composed: true, view: window, clientX: r.left + Math.min(8, r.width / 2), clientY: r.top + r.height / 2, button: 0 };
    for (const type of ["pointerdown", "mousedown", "pointerup", "mouseup", "click"])
      el.dispatchEvent(type.startsWith("pointer") ? new PointerEvent(type, { ...at, pointerType: "mouse", isPrimary: true }) : new MouseEvent(type, at));
  }

  async function setSchedule(when) {
    if (!(when instanceof Date) || isNaN(when)) return { ok: false, msg: t("yt_sched_bad") };
    if (!findDateTrigger()) {
      const tog = findScheduleToggle();
      if (!tog) return { ok: false, msg: t("yt_sched_no_toggle") };
      tog.click();
      await sleep(700);
    }
    const trigger = await waitFor(findDateTrigger, 5000);
    if (!trigger) return { ok: false, msg: t("yt_sched_no_toggle") };

    // Date first (a time typed while the box still shows today can be in the past, and Studio then
    // flags "pick a time in the future"). Type the date, then click into the time box, outside the
    // calendar, so the picker closes and Studio commits it, as a person would.
    const timeIn = await waitFor(() => findTimeInput(trigger), 4000);
    if (!timeIn) return { ok: false, msg: t("yt_sched_time_fail") };
    trigger.click();
    const dateIn = await waitFor(() => firstVisible(SCHED.dateInput), 4000);
    if (!dateIn) return { ok: false, msg: t("yt_sched_date_fail") };
    const fmt = dateFormatter(dateIn.value) || dateFormatter(trigger.innerText);
    if (!fmt) return { ok: false, msg: t("yt_sched_date_fmt", { shown: dateIn.value }) };
    const dateStr = fmt.format(when);
    const dateOk = () => clean(trigger.innerText) === clean(dateStr);
    typeInto(dateIn, dateStr);
    dateIn.dispatchEvent(new Event("change", { bubbles: true }));
    pressEnter(dateIn);
    await sleep(500);
    const pickerOpen = () => !!firstVisible(SCHED.dateInput);
    if (pickerOpen() || !dateOk()) {
      // a synthetic click does not move focus, so move it by hand: the date box blurs and commits
      clickAt(timeIn);
      dateIn.dispatchEvent(new Event("change", { bubbles: true }));
      dateIn.blur();
      dateIn.dispatchEvent(new FocusEvent("focusout", { bubbles: true, composed: true, relatedTarget: timeIn }));
      timeIn.focus();
      await sleep(700);
    }
    if (pickerOpen()) { clickOutside(dateIn); await sleep(600); }
    if (!dateOk()) return { ok: false, msg: t("yt_sched_date_fail") + ` (${dateStr} ≠ ${trigger.innerText.trim()})` };

    // then the time: Studio's time box is a dropdown of 15-minute steps (the panel rounds before
    // sending). Pick the matching entry from that list, as a person does; type it only if no list opens.
    const want = when.getHours() * 60 + when.getMinutes();
    const timeOk = () => minutesOf(timeIn.value) === want;
    let how = await pickTimeFromList(timeIn, want);
    if (!timeOk()) {
      const timeStr = timeText(timeIn.value, when);
      typeInto(timeIn, timeStr);
      pressEnter(timeIn);
      await sleep(500);
      timeIn.blur();
      await sleep(400);
      how = "typed";
    }
    if (!timeOk()) return { ok: false, msg: t("yt_sched_time_fail") + ` (${timeText("", when)} ≠ ${timeIn.value})` };
    const warn = schedWarning();
    if (warn) return { ok: false, msg: t("yt_sched_time_fail") + ` (${warn})` };
    return { ok: true, label: `${dateStr} ${timeIn.value.trim()}`, how };
  }

  // "07:30", "7:30", "7:30 SA", "7:30 PM" → minutes since midnight (NaN if not a time).
  function minutesOf(text) {
    const m = /(\d{1,2})[:.](\d{2})\s*(am|pm|sa|ch)?/i.exec(text || "");
    if (!m) return NaN;
    let h = +m[1] % 24;
    const suf = (m[3] || "").toLowerCase();
    if (suf) { h %= 12; if (suf === "pm" || suf === "ch") h += 12; }
    return h * 60 + +m[2];
  }

  // Open the time dropdown and click the entry for `want` minutes. Returns "list" when it clicked one.
  async function pickTimeFromList(timeIn, want) {
    const OPTS = "tp-yt-paper-item, [role=option]"; // not li: the dialog shows durations like "0:45"
    const findOpt = () => [...document.querySelectorAll(OPTS)].find((el) =>
      visible(el) && el !== timeIn && !el.contains(timeIn) && (el.innerText || "").trim().length < 20 && minutesOf(el.innerText) === want);
    let opt = findOpt();
    if (!opt) {
      clickAt(timeIn);
      timeIn.focus();
      timeIn.click();
      opt = await waitFor(findOpt, 2500);
    }
    if (!opt) {
      // the list may only render entries near the current one: scroll it through once
      const list = [...document.querySelectorAll(OPTS)].find((el) => visible(el) && minutesOf(el.innerText) >= 0)?.parentElement;
      for (let y = 0; list && !opt && y <= list.scrollHeight; y += Math.max(100, list.clientHeight - 40)) {
        list.scrollTop = y;
        await sleep(120);
        opt = findOpt();
      }
    }
    if (!opt) return "";
    opt.scrollIntoView({ block: "center" });
    await sleep(150);
    clickAt(opt);
    if (opt.isConnected && visible(opt)) opt.click();
    await sleep(600);
    return "list";
  }

  // Studio's red note under the date/time boxes, e.g. "Hãy chọn thời điểm trong tương lai".
  function schedWarning() {
    const d = dialog();
    if (!d) return "";
    const hit = [...d.querySelectorAll("*")].find((el) => el.children.length === 0 && visible(el) &&
      /tương lai|in the future|future time/i.test(el.textContent || "") && (el.textContent || "").length < 120);
    return hit ? hit.textContent.trim() : "";
  }

  // publishAt (ms) → schedule instead of picking a visibility radio.
  async function finishWith(privacy = "UNLISTED", publishAt = null) {
    if (!PRIVACY.includes(privacy)) privacy = "UNLISTED";
    const label = t("priv_" + privacy);
    // walk forward to the Visibility step (the last one: Done/Save/Schedule shows instead of Next).
    // Don't wait for the radios here: newer Studio keeps them folded away on that step.
    const atLastStep = () => visible(document.querySelector(NAV.radio(privacy))) || visible(document.querySelector(NAV.done));
    for (let i = 0; i < 5 && !atLastStep(); i++) {
      const next = await waitFor(() => { const b = document.querySelector(NAV.next); return enabled(b) ? b : null; }, 15000);
      if (!next) return { ok: false, msg: t("yt_next_fail") };
      next.click();
      await sleep(900);
    }
    let saved;
    if (publishAt) {
      const s = await setSchedule(new Date(publishAt));
      if (!s.ok) return s;
      saved = t("yt_scheduled", { when: s.label });
    } else {
      const findRadio = () => { const r = document.querySelector(NAV.radio(privacy)); return visible(r) ? r : null; };
      if (!findRadio()) {
        const tog = firstVisible(NAV.saveToggle);
        if (tog) { tog.click(); await sleep(600); }
      }
      const radio = await waitFor(findRadio, 8000);
      if (!radio) return { ok: false, msg: t("yt_no_radio", { label }) };
      radio.click();
      await sleep(600);
      if (radio.getAttribute("aria-checked") !== "true") return { ok: false, msg: t("yt_radio_fail", { label }) };
      saved = t("yt_saved", { label });
    }
    const done = await waitFor(() => { const b = document.querySelector(NAV.done); return enabled(b) ? b : null; }, 30000);
    if (!done) return { ok: false, msg: t("yt_done_fail") };
    done.click();
    // close the follow-up dialog (share link / still processing) so the next upload can start
    const closeBtn = await waitFor(() => { const b = document.querySelector(NAV.close); return visible(b) ? b : null; }, 20000);
    if (closeBtn) { closeBtn.click(); await sleep(500); }
    return { ok: true, msg: saved };
  }

  // ---- receiving the file from the side panel in base64 chunks ----
  const incoming = {}; // id -> array of base64 chunks

  function b64ToBytes(b64) {
    const bin = atob(b64);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }

  async function uploadAndFill({ id, name, mime, video, autoFinish, privacy, publishAt }) {
    const parts = incoming[id];
    delete incoming[id];
    if (!parts || parts.some((p) => p === undefined)) return { ok: false, msg: t("file_incomplete") };
    if (detailsForm()) return { ok: false, msg: t("dialog_busy") };
    const input = document.querySelector(SEL.fileInput);
    if (!dialog() || !input) return { ok: false, msg: t("yt_need_dialog") };

    const file = new File(parts.map(b64ToBytes), name, { type: mime || "video/mp4" });
    const dt = new DataTransfer();
    dt.items.add(file);
    input.files = dt.files;
    input.dispatchEvent(new Event("change", { bubbles: true }));

    // wait for the details form, then let Studio pre-fill the title before overwriting it
    for (let i = 0; i < 60 && !detailsForm(); i++) await sleep(500);
    if (!detailsForm()) return { ok: false, msg: t("yt_no_details_after") };
    await sleep(1500);
    const r = await fill(video);
    if (!r.ok) return r;
    if (!autoFinish) { r.msg = t("uploaded_prefix", { name }) + r.msg; return r; }
    await sleep(800);
    const f = await finishWith(privacy, publishAt);
    return { ok: f.ok, finished: f.ok, msg: t(f.ok ? "ok_prefix" : "partial_prefix", { name }) + f.msg };
  }

  // Text snapshot of the upload dialog / header for debugging selectors (pasted to an AI assistant).
  function dump() {
    const root = dialog() || document.querySelector("ytcp-header") || document.body;
    const picker = firstVisible("ytcp-date-picker"); // the schedule calendar is mounted outside the dialog
    const lines = [`URL: ${location.href}`, `Dialog: ${!!dialog()} · Details: ${!!detailsForm()} · DatePicker: ${!!picker}`];
    const sel = "button, ytcp-button, ytcp-icon-button, ytcp-dropdown-trigger, ytcp-chip, tp-yt-paper-item, tp-yt-paper-radio-button, input, [contenteditable=true], [role=button], [role=radio]";
    const els = [...root.querySelectorAll(sel), ...(picker ? picker.querySelectorAll(sel) : [])];
    for (const el of els) {
      if (!visible(el)) continue;
      const attrs = ["id", "name", "aria-label", "aria-checked", "aria-disabled", "type", "aria-expanded"]
        .map((a) => el.getAttribute(a) && `${a}="${el.getAttribute(a)}"`).filter(Boolean).join(" ");
      const txt = (el.tagName === "INPUT" ? `value="${el.value}"` : (el.innerText || "").trim()).replace(/\s+/g, " ").slice(0, 60);
      lines.push(`<${el.tagName.toLowerCase()} ${attrs}> ${txt}`);
      if (lines.length > 250) break;
    }
    // time dropdown entries (often mounted outside the dialog)
    const times = [...document.querySelectorAll("tp-yt-paper-item, [role=option]")].filter((el) => visible(el) && !root.contains(el) && /\d:\d\d/.test(el.innerText || ""));
    if (times.length) lines.push(`Times: ` + times.slice(0, 4).map((el) => `<${el.tagName.toLowerCase()}${el.getAttribute("role") ? ` role="${el.getAttribute("role")}"` : ""}> ${el.innerText.trim()}`).join(" · ") + ` … (${times.length})`);
    // calendar day cells: leaf elements with a day number, with their tag and class, to fix day picking
    if (picker) {
      const days = [...picker.querySelectorAll("*")].filter((el) => el.children.length === 0 && visible(el) && /^\d{1,2}$/.test((el.textContent || "").trim()));
      if (days.length) lines.push(`Days: ` + days.slice(0, 6).map((el) => `<${el.tagName.toLowerCase()} class="${el.className}"${el.getAttribute("aria-disabled") ? ` aria-disabled="${el.getAttribute("aria-disabled")}"` : ""}> ${el.textContent.trim()}`).join(" · ") + ` … (${days.length})`);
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
        fill(msg.video).then(reply);
        return true; // async reply
      case "dump":
        reply({ ok: true, text: dump() });
        return;
    }
  });
})();
