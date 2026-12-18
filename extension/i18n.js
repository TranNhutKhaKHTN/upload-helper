// Upload Helper — Vietnamese / English strings, shared by the side panel and both content scripts.
// Add every new string to BOTH languages. Placeholders look like {name}.
// LANG: saved choice (settings.lang) → otherwise the browser language (vi → Vietnamese, else English).

const I18N = {
  vi: {
    // ---- side panel: static UI ----
    lang_title: "Đổi ngôn ngữ / Language",
    help_title: "Hướng dẫn sử dụng",
    folder_none: "Chưa chọn thư mục video",
    pick_folder: "Chọn thư mục",
    change_folder: "Đổi",
    search_ph: "Tìm video…",
    hide_done: "Ẩn video đã đăng",
    batch_title: "Đăng hàng loạt",
    pick_all: "Chọn tất cả chưa đăng",
    pick_none: "Bỏ chọn",
    privacy_label: "Chế độ hiển thị",
    priv_UNLISTED_opt: "Không công khai (khuyên dùng)",
    priv_UNLISTED: "Không công khai",
    priv_PRIVATE: "Riêng tư",
    priv_PUBLIC: "Công khai",
    priv_SCHEDULE: "Lên lịch",
    priv_SCHEDULE_opt: "Lên lịch",
    sched_start_label: "Video đầu đăng lúc",
    sched_gap_label: "Các video cách nhau",
    hours: "giờ",
    sched_hint: "Video kế tiếp: {when}. Video có publish_at trong videos.json dùng giờ riêng. Trước giờ hẹn video ở chế độ Riêng tư.",
    sched_bad_start: "Giờ bắt đầu không hợp lệ.",
    sched_bad_json: "publish_at \"{val}\" không đúng dạng YYYY-MM-DD HH:mm.",
    sched_past: "Giờ đăng {when} đã qua hoặc quá gần (cần sau hiện tại ít nhất 20 phút).",
    delay_label: "Nghỉ giữa video",
    seconds: "giây",
    batch_start: "Đăng hàng loạt",
    stop: "■ Dừng",
    dump_btn: "Copy thông tin trang (gửi AI khi lỗi)",
    dump_title: "Copy cấu trúc trang đang mở để dán cho AI khi extension không tìm được nút",
    coffee_btn: "☕ Gửi cà phê",
    close: "Đóng",
    up_title: "Đăng riêng video này",
    up_done_title: "Đã đăng — bấm ↺ để reset trước khi đăng lại",
    rs_title: "Reset: bỏ đánh dấu đã đăng để đăng lại",
    mk_title: "Đánh dấu đã đăng (khi bạn tự đăng/lên lịch trên trang), đăng hàng loạt sẽ bỏ qua video này",
    progress: "{done}/{total} đã đăng",
    picked: "Đã chọn {n} video",
    pick_hint: "Tích chọn video để đăng hàng loạt",

    // ---- permission modal ----
    perm_title: "📁 Cho phép đọc thư mục video",
    perm_body: "Để đăng video, extension cần đọc thư mục <b id=\"permName\"></b>. Chrome tự thu hồi quyền này sau mỗi lần khởi động lại nên cần bạn xác nhận.",
    perm_note: "Extension chỉ đọc video và videos.json, không sửa hay xoá gì. Nếu Chrome có lựa chọn <b>“Cho phép mỗi lần truy cập”</b>, hãy chọn để lần sau không phải hỏi lại.",
    perm_allow: "Cho phép",
    perm_other: "Chọn thư mục khác",
    perm_denied: "Chrome chưa cấp quyền. Bấm “Cho phép” lần nữa và chọn “Xem tệp / Cho phép”.",
    perm_needed_list: "📁 Cần cấp quyền đọc thư mục để hiện danh sách. Bấm vào đây.",
    no_perm_upload: "Chưa cấp quyền đọc thư mục nên chưa đăng.",

    // ---- coffee modal ----
    coffee_title: "☕ Mời nhà phát triển ly cà phê",
    coffee_body: "Upload Helper miễn phí và sẽ luôn miễn phí. Nếu extension giúp bạn tiết kiệm thời gian, có thể ủng hộ tuỳ tâm để mình có thêm động lực duy trì và cập nhật mỗi khi YouTube hoặc Facebook đổi giao diện. Cảm ơn anh em! 🙏",
    coffee_hint: "Mở app ngân hàng bất kỳ và quét mã VietQR (Napas 247).",
    copy_acct: "Copy STK",
    copied: "✓ Đã copy",

    // ---- list / folder ----
    pick_fail: "Không chọn được thư mục: {msg}",
    src_folder: "videos.json trong 📁 {name}",
    src_bundled: "videos.json đi kèm extension",
    src_files: "{n} file video trong thư mục (chưa có videos.json, tiêu đề lấy theo tên file)",
    json_err: "videos.json trong thư mục bị lỗi: {msg}",
    json_not_array: "phải là một mảng [ … ]",
    list_label: "Danh sách: {src}",
    list_empty: "Chưa có video. Bấm “Chọn thư mục” và chọn thư mục chứa file .mp4 (kèm videos.json nếu có).",
    public_confirm: "Video sẽ được đăng CÔNG KHAI ngay, bạn sẽ không kịp kiểm tra trước.\nTiếp tục?",

    // ---- uploading ----
    file_missing: "Không thấy file {file} trong thư mục {folder}.",
    perm_missing: "Chưa được cấp quyền đọc thư mục.",
    reload_tab: "Tải lại trang {site} rồi thử lại.",
    dialog_busy: "Hộp thoại đang có video khác. Đóng nó rồi thử lại.",
    fb_opening: "Đang mở trang tạo thước phim…",
    yt_opening: "Đang mở hộp thoại tải lên…",
    sending: "Đang gửi file… {p}%",
    finishing_fb: "Facebook đang nhận file, điền thông tin và đăng…",
    finishing_yt: "YouTube đang nhận file, điền thông tin và lưu…",
    waiting: "Đang chờ {site} nhận file…",
    fb_open_fail: "Không mở được trang tải video của Facebook. Kiểm tra đã đăng nhập chưa; muốn đăng lên Page thì chuyển sang Page trước rồi thử lại.",
    no_tab_fb: "Chưa thấy tab Facebook. Mở facebook.com, đăng nhập (muốn đăng lên Page thì chuyển sang Page trước) rồi bấm lại.",
    no_tab_yt: "Chưa thấy tab YouTube Studio. Mở studio.youtube.com, đăng nhập đúng kênh rồi bấm lại (hoặc mở tab facebook.com để đăng lên Facebook).",
    no_folder: "Bấm “Chọn thư mục” và chọn thư mục chứa video trước.",
    reset_confirm: "Reset “{title}”?\nVideo sẽ được coi là CHƯA đăng trên {where} để bạn đăng lại.\n(Bản đã đăng sai trên {where} bạn tự xoá nếu cần.)",
    reset_done: "Đã reset {slug} — có thể đăng lại.",
    reset_log: "Reset {slug} trên {where}.",
    mark_done: "Đã đánh dấu {slug} là đã đăng trên {where}.",
    mark_log: "Đánh dấu tay {slug} đã đăng trên {where}.",
    log_show: "Xem toàn bộ nhật ký",
    log_hide: "Thu gọn nhật ký",
    resting: "Nghỉ {s}s trước video tiếp theo…",
    stopping: "Sẽ dừng sau khi xong video đang chạy…",
    batch_begin: "Bắt đầu đăng {n} video lên {where}.",
    batch_halt: "Dừng hàng loạt để bạn kiểm tra trên {site}.",
    batch_end: "Kết thúc: {ok} thành công, {fail} lỗi{stopped}.",
    stopped_suffix: " (đã dừng theo yêu cầu)",
    label_fb: "Facebook (trang Tải lên hàng loạt)",
    label_yt: "YouTube ({priv})",

    // ---- Facebook bulk (side panel) ----
    fb_bulk_begin: "Tải lên hàng loạt {n} video qua trang Bulk upload của Facebook.",
    fb_bulk_opening: "Đang mở trang Tải lên hàng loạt…",
    fb_sending: "Đang gửi {name} ({k}/{n})… {p}%",
    fb_filling: "Facebook đang nhận file, đang điền mô tả…",
    fb_filled: "đã điền {fields}",
    fb_not_filled: "chưa điền được mô tả — dán thủ công (nút Copy)",
    fb_marked: " Video điền xong đã được đánh dấu “Đã đăng” — bỏ tích nếu bạn không đăng.",
    fb_fix_hint: "Nếu điền lỗi: bấm “Copy thông tin trang” và gửi cho AI của bạn để sửa.",
    fb_product_ok: "Đã gắn {n} sản phẩm.",
    fb_product_no_btn: "Không thấy nút “Thêm sản phẩm” — chưa đăng. Trang/kênh có thể chưa được bật tính năng gắn sản phẩm.",
    fb_product_no_input: "Đã mở “Thêm sản phẩm” nhưng không thấy ô dán liên kết — chưa đăng.",
    fb_product_fail: "Không gắn được liên kết sản phẩm (hộp thêm sản phẩm chưa đóng) — chưa đăng. Kiểm tra link rồi thử lại.",
    fb_seq_confirm: "{n} video có link sản phẩm ({nums}) sẽ được đăng LẦN LƯỢT và CÔNG KHAI ngay, vì trang Tải lên hàng loạt không có mục Thêm sản phẩm.\n{rest} video còn lại sẽ đi qua trang Tải lên hàng loạt sau đó.\nTiếp tục?",
    fb_seq_begin: "Đăng lần lượt {n} video có link sản phẩm.",
    did_title: "tiêu đề",
    did_caption: "mô tả",
    did_caption_order: "mô tả (theo thứ tự)",
    did_kids: "không dành cho trẻ em",
    did_tags: "{n} tag",
    yt_tags_fail: "Không điền được tag (không thấy ô Thẻ sau khi bấm “Hiện thêm”).",
    yt_scheduled: "Đã lên lịch công khai lúc {when}.",
    yt_sched_bad: "Giờ lên lịch không hợp lệ.",
    yt_sched_no_toggle: "Không thấy mục “Lên lịch” ở bước Chế độ hiển thị.",
    yt_sched_date_fail: "Chưa đặt được ngày lên lịch",
    yt_sched_date_fmt: "Không nhận ra định dạng ngày của YouTube (“{shown}”).",
    yt_sched_time_fail: "Chưa đặt được giờ lên lịch",

    // ---- copy page info ----
    dump_no_tab: "Hãy mở tab YouTube Studio hoặc Facebook đang bị lỗi.",
    dump_done: "Đã copy thông tin trang ({n} dòng). Dán cho AI của bạn kèm mô tả lỗi.",

    // ---- YouTube content script ----
    yt_no_details: "Chưa thấy màn hình nhập thông tin video.",
    yt_filled: "Đã điền {fields}. Kiểm tra lại rồi tự bấm Tiếp / Lên lịch.",
    yt_no_fields: "Không tìm thấy ô nhập. Có thể YouTube đã đổi giao diện.",
    yt_no_create: "Không thấy nút Tạo trên trang. Thử tải lại trang YouTube Studio.",
    yt_no_upload_item: "Đã bấm Tạo nhưng không thấy mục “Tải video lên”.",
    yt_open_fail: "Không mở được hộp thoại tải lên.",
    yt_next_fail: "Không bấm được “Tiếp”. Hãy kiểm tra hộp thoại.",
    yt_no_radio: "Không thấy lựa chọn “{label}”.",
    yt_radio_fail: "Chưa chọn được “{label}”.",
    yt_done_fail: "Nút “Lưu/Hoàn thành” chưa bấm được.",
    yt_saved: "Đã lưu ở chế độ {label}.",
    yt_need_dialog: "Hãy bấm Tạo → Tải video lên trên YouTube Studio trước.",
    yt_no_details_after: "Đã gửi file nhưng chưa thấy màn hình nhập thông tin. Bấm “Điền lại” khi nó hiện ra.",
    file_incomplete: "Nhận file bị thiếu, thử lại.",
    uploaded_prefix: "Đã tải lên {name}. ",
    ok_prefix: "✓ {name}: ",
    partial_prefix: "Đã tải lên và điền {name}, nhưng ",
    sent_prefix: "Đã gửi {name}. ",

    // ---- Facebook content script ----
    fb_no_caption: "Không thấy ô mô tả thước phim. Có thể Facebook đã đổi giao diện — hãy tự dán nội dung (nút Copy).",
    fb_caption_ok: "Đã điền mô tả. Kiểm tra lại rồi tự bấm Đăng.",
    fb_caption_fail: "Không điền được mô tả vào ô {box}. Hãy dán thủ công (nút Copy).",
    fb_publish_fail: "Nút “Đăng” chưa bấm được (video có thể vẫn đang xử lý).",
    fb_published: "Đã đăng thước phim.",
    fb_publish_unconfirmed: "Đã bấm Đăng nhưng chưa thấy Facebook xác nhận — hãy kiểm tra lại.",
    fb_not_bulk: "Tab không ở trang Tải lên hàng loạt.",
    fb_no_bulk_input: "Không thấy ô chọn nhiều video trên trang Tải lên hàng loạt.",
    fb_file_incomplete: "Nhận file {name} bị thiếu, thử lại.",
    fb_order_warn: " Facebook không hiện tên file nên mô tả được điền THEO THỨ TỰ — hãy kiểm tra mỗi mô tả khớp đúng video.",
    fb_count_warn: " Có {boxes} ô mô tả cho {n} video nên không ghép được — hãy dán thủ công (nút Copy) và gửi “Copy thông tin trang” cho AI của bạn.",
    fb_bulk_done: "Đã gắn {n} video, điền mô tả cho {filled}/{n}. Kiểm tra lại rồi tự bấm Đăng / Lên lịch trên Facebook.{warn}",
    fb_no_input: "Không thấy ô tải video trên trang tạo thước phim.",

    // ---- guide ----
    guide_title: "Hướng dẫn sử dụng",
    guide_done: "Đã hiểu, bắt đầu thôi",
    copy_prompt: "Copy câu lệnh gửi AI",
    prompt_copied: "✓ Đã copy, dán vào AI của bạn",
    ai_prompt: "Đọc AGENTS.md trong repo {repo} rồi làm theo: chuẩn hoá thư mục video của tôi thành thư mục upload-ready dùng được cho extension Upload Helper (không đụng file gốc), viết tiêu đề và mô tả cho từng video, rồi kiểm tra bằng scripts/validate.mjs.\nThư mục video của tôi: <dán đường dẫn thư mục>\nKênh của tôi nói về: <chủ đề, tên series, ngôn ngữ>",
    guide_html: `
    <p class="lead">Upload Helper đăng hàng loạt video từ một thư mục trên máy lên <b>YouTube Studio</b> và <b>Facebook</b>, bằng chính tài khoản bạn đang đăng nhập trên Chrome.</p>

    <h3><span class="step">1</span>Chuẩn bị thư mục video</h3>
    <ul>
      <li>Để tất cả video (<code>.mp4</code>, <code>.mov</code>, <code>.webm</code>) vào <b>một thư mục</b>.</li>
      <li>Trong thư mục đó, thêm file <code>videos.json</code> chứa tiêu đề và mô tả của từng video. Nếu không có file này, tiêu đề sẽ lấy theo tên file.</li>
      <li><b>Cách nhanh nhất:</b> nhờ AI (Claude, ChatGPT, Cursor…). Video đang lộn xộn cũng không sao: AI sẽ gom tất cả vào thư mục <code>upload-ready</code> với tên chuẩn và tạo sẵn <code>videos.json</code>, file gốc giữ nguyên. Bạn chọn thư mục <code>upload-ready</code> ở bước 2.
        <button id="copyPrompt" class="copy small-btn">Copy câu lệnh gửi AI</button></li>
    </ul>
    <details>
      <summary>Mẫu videos.json</summary>
<pre>[
  {
    "file": "01-ten-video.mp4",
    "title": "Tiêu đề (tối đa 100 ký tự)",
    "description": "Mô tả… #hashtag",
    "tags": ["tâm linh dân gian", "kiêng kị", "tâm linh việt nam"],
    "publish_at": "2026-12-20 19:00",
    "fb_description": "Mô tả riêng cho Facebook (tuỳ chọn)",
    "fb_product_link": "https://link-affiliate-cua-ban (tuỳ chọn)"
  }
]</pre>
      <p class="muted">Chỉ <code>file</code> là bắt buộc, và phải trùng chính xác với tên file video. Thứ tự trong file chính là thứ tự đăng. <code>tags</code> là thẻ YouTube: các cụm từ khóa có dấu, đúng chủ đề, như người xem gõ tìm (ví dụ <i>tâm linh dân gian, kiêng kị, tâm linh việt nam</i>). <code>publish_at</code> chỉ dùng khi chọn <b>Lên lịch</b>.</p>
    </details>

    <h3><span class="step">2</span>Chọn thư mục</h3>
    <ul>
      <li>Bấm <b>Chọn thư mục</b>, chọn thư mục video, rồi bấm <b>Cho phép / Xem tệp</b>.</li>
      <li>Danh sách video hiện ra. Dòng "Danh sách: …" cho biết danh sách đang được lấy từ đâu.</li>
      <li>Nếu bạn (hoặc AI) vừa sửa <code>videos.json</code>, bấm vào thanh bên là danh sách tự cập nhật.</li>
      <li>Sau khi khởi động lại Chrome, lần đầu bấm đăng sẽ hiện hộp <b>Cho phép đọc thư mục</b>. Bấm <b>Cho phép</b> là extension đăng tiếp.</li>
    </ul>

    <h3><span class="step">3</span>Đăng lên YouTube</h3>
    <ol>
      <li>Mở tab <b>studio.youtube.com</b> và đăng nhập <b>đúng kênh</b>. Thanh bên tự chuyển sang chế độ YouTube.</li>
      <li>Chọn <b>Chế độ hiển thị</b>. Nên để <b>Không công khai</b> để kiểm tra trước, sau đó mới công khai.</li>
      <li>Đăng thử 1 video bằng nút <span class="k">⬆</span> trên thẻ video.</li>
      <li>Thấy ổn thì tích chọn nhiều video (hoặc bấm <b>Chọn tất cả chưa đăng</b>), rồi bấm <b>Đăng hàng loạt</b>.</li>
      <li>Extension tự mở hộp thoại tải lên, điền tiêu đề, mô tả và tag, chọn "Không dành cho trẻ em" rồi lưu. Giữa hai video có một khoảng nghỉ ngẫu nhiên. Bấm <b>■ Dừng</b> nếu muốn dừng sau video đang chạy.</li>
    </ol>
    <p class="note">Trong lúc extension đang đăng, đừng bấm vào tab YouTube Studio và đừng đóng tab đó.</p>
    <p><b>Lên lịch đăng:</b> chọn <b>Lên lịch</b>, đặt giờ đăng video đầu và khoảng cách giữa các video (ví dụ 24 giờ = mỗi ngày 1 video). Video được tải lên ngay, để Riêng tư và tự công khai đúng giờ. Giờ được làm tròn lên mốc 15 phút, theo giờ của máy. Video có <code>publish_at</code> trong videos.json dùng giờ đó. Sau mỗi video, giờ bắt đầu tự lùi sang mốc kế tiếp, nên lần đăng sau sẽ nối tiếp lịch.</p>

    <h3><span class="step">4</span>Đăng lên Facebook</h3>
    <ol>
      <li>Mở tab <b>facebook.com</b> và đăng nhập. Muốn đăng lên <b>Page</b> thì chuyển sang Page trước.</li>
      <li><span class="k">⬆</span> <b>Đăng từng video:</b> extension mở trang tạo thước phim, gắn video, điền mô tả rồi <b>tự bấm Đăng (công khai ngay)</b>.</li>
      <li><b>Đăng hàng loạt:</b> extension mở trang <i>Tải lên hàng loạt</i>, gắn tất cả video đã chọn và điền mô tả. <b>Bạn tự kiểm tra rồi bấm Đăng hoặc Lên lịch</b> trên Facebook.</li>
    </ol>
    <p class="note">Mô tả trên Facebook lấy theo <code>fb_description</code>. Nếu không có trường này, extension dùng tiêu đề (bỏ hashtag) và mô tả (bỏ #shorts).</p>
    <p><b>Gắn link affiliate:</b> thêm <code>fb_product_link</code> (một link, hoặc danh sách nhiều link) vào video trong videos.json. Khi đăng từng video bằng <span class="k">⬆</span>, extension bấm <b>Thêm sản phẩm</b>, dán link, xác nhận rồi mới đăng; không gắn được thì dừng, không đăng. Video có link hiện 🛒 trong danh sách. Trang Tải lên hàng loạt không có mục Thêm sản phẩm, nên khi bấm <b>Đăng hàng loạt</b>, video có link được đăng lần lượt (công khai ngay, có nghỉ giữa các video), video không có link vẫn đi qua trang Tải lên hàng loạt. Trang hoặc trang cá nhân phải được Facebook bật tính năng gắn sản phẩm.</p>

    <h3><span class="step">5</span>Ý nghĩa các nút</h3>
    <table>
      <tr><td><span class="k">⬆</span></td><td>Đăng riêng video này</td></tr>
      <tr><td><span class="k">✓</span></td><td>Đánh dấu "đã đăng" khi bạn tự đăng hoặc tự lên lịch video trên trang</td></tr>
      <tr><td><span class="k">↺</span></td><td>Bỏ đánh dấu "đã đăng" để đăng lại</td></tr>
      <tr><td><b>x/y đã đăng</b></td><td>Số video đã đăng trên nền tảng đang chọn. YouTube và Facebook được tính riêng.</td></tr>
      <tr><td><b>Ẩn video đã đăng</b></td><td>Chỉ hiện những video còn lại</td></tr>
      <tr><td><b>VI / EN</b></td><td>Đổi ngôn ngữ giao diện</td></tr>
    </table>

    <h3><span class="step">6</span>Khi gặp lỗi</h3>
    <table>
      <tr><td>"Tải lại trang…"</td><td>Tải lại (F5) tab YouTube hoặc Facebook rồi thử lại.</td></tr>
      <tr><td>"Không thấy file…"</td><td>Tên <code>file</code> trong videos.json không khớp với tên file thật.</td></tr>
      <tr><td>"Chưa thấy tab…"</td><td>Tab YouTube Studio hoặc Facebook phải là tab đang mở khi bạn bấm.</td></tr>
      <tr><td>Không bấm được nút, điền sai ô</td><td>Có thể YouTube hoặc Facebook vừa đổi giao diện. Bấm <b>Copy thông tin trang</b> ở cuối thanh bên, rồi dán cho AI kèm mô tả lỗi để AI sửa extension.</td></tr>
    </table>

    <h3><span class="step">!</span>Dùng an toàn</h3>
    <ul>
      <li>Extension tự thao tác trên giao diện web như người bấm tay. Đây <b>không phải API chính thức</b>, nên YouTube hoặc Facebook có thể coi là vi phạm nếu bạn lạm dụng.</li>
      <li>Mỗi lần chỉ đăng <b>5–10 video</b> và giữ khoảng nghỉ mặc định (60–150 giây).</li>
      <li>Chỉ đăng nội dung bạn có bản quyền. Bạn tự chịu trách nhiệm với tài khoản của mình.</li>
    </ul>`,
  },

  en: {
    lang_title: "Language / Đổi ngôn ngữ",
    help_title: "How to use",
    folder_none: "No video folder selected",
    pick_folder: "Choose folder",
    change_folder: "Change",
    search_ph: "Search videos…",
    hide_done: "Hide posted videos",
    batch_title: "Bulk upload",
    pick_all: "Select all unposted",
    pick_none: "Clear",
    privacy_label: "Visibility",
    priv_UNLISTED_opt: "Unlisted (recommended)",
    priv_UNLISTED: "Unlisted",
    priv_PRIVATE: "Private",
    priv_PUBLIC: "Public",
    priv_SCHEDULE: "Scheduled",
    priv_SCHEDULE_opt: "Schedule",
    sched_start_label: "First video goes live",
    sched_gap_label: "Time between videos",
    hours: "hours",
    sched_hint: "Next video: {when}. Videos with publish_at in videos.json use their own time. Until then they stay Private.",
    sched_bad_start: "The start time is not valid.",
    sched_bad_json: "publish_at \"{val}\" must look like YYYY-MM-DD HH:mm.",
    sched_past: "Publish time {when} has passed or is too close (needs to be at least 20 minutes from now).",
    delay_label: "Pause between videos",
    seconds: "sec",
    batch_start: "Bulk upload",
    stop: "■ Stop",
    dump_btn: "Copy page info (send to AI on errors)",
    dump_title: "Copy the open page's structure to paste to an AI when the extension can't find a button",
    coffee_btn: "☕ Buy me a coffee",
    close: "Close",
    up_title: "Upload this video only",
    up_done_title: "Already posted — press ↺ to reset before posting again",
    rs_title: "Reset: mark as not posted so you can post it again",
    mk_title: "Mark as posted (when you posted or scheduled it yourself); bulk upload will skip it",
    progress: "{done}/{total} posted",
    picked: "{n} video(s) selected",
    pick_hint: "Tick videos to bulk upload",

    perm_title: "📁 Allow access to the video folder",
    perm_body: "To upload, the extension needs to read the folder <b id=\"permName\"></b>. Chrome revokes this access every time it restarts, so please confirm.",
    perm_note: "The extension only reads videos and videos.json — it never changes or deletes anything. If Chrome offers <b>“Allow on every visit”</b>, choose it so you won't be asked again.",
    perm_allow: "Allow",
    perm_other: "Choose another folder",
    perm_denied: "Chrome did not grant access. Press “Allow” again and choose “View files / Allow”.",
    perm_needed_list: "📁 Folder access is needed to show the list. Click here.",
    no_perm_upload: "Folder access not granted, nothing was uploaded.",

    coffee_title: "☕ Buy the developer a coffee",
    coffee_body: "Upload Helper is free and always will be. If it saves you time, a tip of any size keeps me motivated to maintain it and update it whenever YouTube or Facebook changes their UI. Thank you! 🙏",
    coffee_hint: "Open any Vietnamese banking app and scan the VietQR code (Napas 247).",
    copy_acct: "Copy account no.",
    copied: "✓ Copied",

    pick_fail: "Couldn't open the folder: {msg}",
    src_folder: "videos.json in 📁 {name}",
    src_bundled: "videos.json bundled with the extension",
    src_files: "{n} video file(s) in the folder (no videos.json, titles taken from file names)",
    json_err: "videos.json in the folder is invalid: {msg}",
    json_not_array: "must be an array [ … ]",
    list_label: "List: {src}",
    list_empty: "No videos yet. Press “Choose folder” and pick a folder with .mp4 files (plus videos.json if you have one).",
    public_confirm: "Videos will be published PUBLICLY right away — you won't get a chance to review them first.\nContinue?",

    file_missing: "File {file} not found in folder {folder}.",
    perm_missing: "Folder access has not been granted.",
    reload_tab: "Reload the {site} page and try again.",
    dialog_busy: "The upload dialog already holds another video. Close it and try again.",
    fb_opening: "Opening the reel composer…",
    yt_opening: "Opening the upload dialog…",
    sending: "Sending file… {p}%",
    finishing_fb: "Facebook is receiving the file, filling in details and posting…",
    finishing_yt: "YouTube is receiving the file, filling in details and saving…",
    waiting: "Waiting for {site} to receive the file…",
    fb_open_fail: "Couldn't open Facebook's video upload page. Check that you're logged in; to post to a Page, switch to that Page first and try again.",
    no_tab_fb: "No Facebook tab found. Open facebook.com, log in (switch to your Page first to post there), then press again.",
    no_tab_yt: "No YouTube Studio tab found. Open studio.youtube.com on the right channel, then press again (or open facebook.com to post to Facebook).",
    no_folder: "Press “Choose folder” and pick your video folder first.",
    reset_confirm: "Reset “{title}”?\nThe video will be treated as NOT posted on {where} so you can post it again.\n(Delete the wrong post on {where} yourself if needed.)",
    reset_done: "Reset {slug} — it can be posted again.",
    reset_log: "Reset {slug} on {where}.",
    mark_done: "Marked {slug} as posted on {where}.",
    mark_log: "Marked {slug} as posted on {where} by hand.",
    log_show: "Show the full log",
    log_hide: "Collapse the log",
    resting: "Pausing {s}s before the next video…",
    stopping: "Will stop after the current video finishes…",
    batch_begin: "Uploading {n} video(s) to {where}.",
    batch_halt: "Bulk upload stopped so you can check {site}.",
    batch_end: "Finished: {ok} succeeded, {fail} failed{stopped}.",
    stopped_suffix: " (stopped on request)",
    label_fb: "Facebook (Bulk upload page)",
    label_yt: "YouTube ({priv})",

    fb_bulk_begin: "Bulk uploading {n} video(s) through Facebook's Bulk upload page.",
    fb_bulk_opening: "Opening the Bulk upload page…",
    fb_sending: "Sending {name} ({k}/{n})… {p}%",
    fb_filling: "Facebook is receiving the files, filling in captions…",
    fb_filled: "filled {fields}",
    fb_not_filled: "caption not filled — paste it manually (Copy button)",
    fb_marked: " Filled videos are marked “Posted” — untick any you don't publish.",
    fb_fix_hint: "If fields were filled wrongly: press “Copy page info” and send it to your AI to fix.",
    fb_product_ok: "Added {n} product(s).",
    fb_product_no_btn: "Couldn't find “Add product” — not posted. The page may not have product tagging enabled.",
    fb_product_no_input: "Opened “Add product” but found no box to paste the link — not posted.",
    fb_product_fail: "Couldn't attach the product link (the product box didn't close) — not posted. Check the link and try again.",
    fb_seq_confirm: "{n} video(s) with a product link ({nums}) will be posted ONE BY ONE and PUBLICLY right away, because the Bulk upload page has no Add product.\n{rest} other video(s) go through Bulk upload afterwards.\nContinue?",
    fb_seq_begin: "Posting {n} video(s) with product links one by one.",
    did_title: "title",
    did_caption: "caption",
    did_caption_order: "caption (by order)",
    did_kids: "not made for kids",
    did_tags: "{n} tags",
    yt_tags_fail: "Couldn't add tags (no Tags box after clicking “Show more”).",
    yt_scheduled: "Scheduled to go public at {when}.",
    yt_sched_bad: "The schedule time is not valid.",
    yt_sched_no_toggle: "Couldn't find “Schedule” on the Visibility step.",
    yt_sched_date_fail: "Couldn't set the schedule date",
    yt_sched_date_fmt: "Couldn't read YouTube's date format (“{shown}”).",
    yt_sched_time_fail: "Couldn't set the schedule time",

    dump_no_tab: "Open the YouTube Studio or Facebook tab that has the problem.",
    dump_done: "Page info copied ({n} lines). Paste it to your AI with a description of the problem.",

    yt_no_details: "The video details screen isn't showing yet.",
    yt_filled: "Filled {fields}. Review, then press Next / Schedule yourself.",
    yt_no_fields: "Input fields not found. YouTube may have changed its UI.",
    yt_no_create: "Create button not found. Try reloading YouTube Studio.",
    yt_no_upload_item: "Pressed Create but couldn't find “Upload videos”.",
    yt_open_fail: "Couldn't open the upload dialog.",
    yt_next_fail: "Couldn't press “Next”. Please check the dialog.",
    yt_no_radio: "Option “{label}” not found.",
    yt_radio_fail: "Couldn't select “{label}”.",
    yt_done_fail: "Couldn't press “Save/Done” yet.",
    yt_saved: "Saved as {label}.",
    yt_need_dialog: "Press Create → Upload videos in YouTube Studio first.",
    yt_no_details_after: "File sent but the details screen hasn't appeared. Press “Fill again” once it shows up.",
    file_incomplete: "File was received incompletely, please try again.",
    uploaded_prefix: "Uploaded {name}. ",
    ok_prefix: "✓ {name}: ",
    partial_prefix: "Uploaded and filled {name}, but ",
    sent_prefix: "Sent {name}. ",

    fb_no_caption: "Reel caption box not found. Facebook may have changed its UI — paste the text yourself (Copy button).",
    fb_caption_ok: "Caption filled. Review, then press Post yourself.",
    fb_caption_fail: "Couldn't fill the caption into {box}. Paste it manually (Copy button).",
    fb_publish_fail: "Couldn't press “Post” yet (the video may still be processing).",
    fb_published: "Reel posted.",
    fb_publish_unconfirmed: "Pressed Post but Facebook hasn't confirmed — please check.",
    fb_not_bulk: "The tab is not on the Bulk upload page.",
    fb_no_bulk_input: "Multi-video file input not found on the Bulk upload page.",
    fb_file_incomplete: "File {name} was received incompletely, please try again.",
    fb_order_warn: " Facebook doesn't show file names, so captions were filled IN ORDER — check that each caption matches its video.",
    fb_count_warn: " Found {boxes} caption boxes for {n} videos, so they couldn't be matched — paste manually (Copy button) and send “Copy page info” to your AI.",
    fb_bulk_done: "Attached {n} video(s), filled captions for {filled}/{n}. Review, then press Post / Schedule on Facebook yourself.{warn}",
    fb_no_input: "Video file input not found on the reel composer.",

    guide_title: "How to use",
    guide_done: "Got it, let's go",
    copy_prompt: "Copy prompt for your AI",
    prompt_copied: "✓ Copied — paste it into your AI",
    ai_prompt: "Read AGENTS.md in the repo {repo} and follow it: turn my video folder into an upload-ready folder for the Upload Helper extension (without touching the original files), write a title and description for each video, then check it with scripts/validate.mjs.\nMy video folder: <paste the folder path>\nMy channel is about: <topic, series name, language>",
    guide_html: `
    <p class="lead">Upload Helper bulk-uploads videos from a folder on your computer to <b>YouTube Studio</b> and <b>Facebook</b>, using the account you're already logged into in Chrome.</p>

    <h3><span class="step">1</span>Prepare a video folder</h3>
    <ul>
      <li>Put all your videos (<code>.mp4</code>, <code>.mov</code>, <code>.webm</code>) in <b>one folder</b>.</li>
      <li>In that folder, add a <code>videos.json</code> file with each video's title and description. Without it, titles are taken from file names.</li>
      <li><b>Fastest way:</b> ask an AI (Claude, ChatGPT, Cursor…). Messy folder? No problem: the AI gathers every video into an <code>upload-ready</code> folder with clean names and creates <code>videos.json</code>, leaving your originals untouched. Pick the <code>upload-ready</code> folder in step 2.
        <button id="copyPrompt" class="copy small-btn">Copy prompt for your AI</button></li>
    </ul>
    <details>
      <summary>videos.json example</summary>
<pre>[
  {
    "file": "01-my-video.mp4",
    "title": "Title (max 100 characters)",
    "description": "Description… #hashtag",
    "tags": ["folk beliefs", "superstitions", "vietnamese culture"],
    "publish_at": "2026-12-20 19:00",
    "fb_description": "Separate Facebook caption (optional)",
    "fb_product_link": "https://your-affiliate-link (optional)"
  }
]</pre>
      <p class="muted">Only <code>file</code> is required and it must match the video's file name exactly. The order in the file is the upload order. <code>tags</code> are YouTube tags: keyword phrases about the topic, the way viewers search (e.g. <i>folk beliefs, vietnamese superstitions</i>). <code>publish_at</code> is only used with <b>Schedule</b>.</p>
    </details>

    <h3><span class="step">2</span>Choose the folder</h3>
    <ul>
      <li>Press <b>Choose folder</b>, pick your video folder, then press <b>Allow / View files</b>.</li>
      <li>The video list appears. The "List: …" line shows where the list comes from.</li>
      <li>If you (or your AI) just edited <code>videos.json</code>, click the side panel and the list refreshes.</li>
      <li>After Chrome restarts, your first upload shows an <b>Allow access to the video folder</b> box. Press <b>Allow</b> and the upload continues.</li>
    </ul>

    <h3><span class="step">3</span>Upload to YouTube</h3>
    <ol>
      <li>Open <b>studio.youtube.com</b> and sign in to the <b>right channel</b>. The panel switches to YouTube mode by itself.</li>
      <li>Choose the <b>Visibility</b>. <b>Unlisted</b> is recommended so you can review before going public.</li>
      <li>Try one video first with the <span class="k">⬆</span> button on its card.</li>
      <li>If it looks good, tick several videos (or press <b>Select all unposted</b>) and press <b>Bulk upload</b>.</li>
      <li>The extension opens the upload dialog, fills in the title, description and tags, selects "Not made for kids" and saves. It pauses for a random time between videos. Press <b>■ Stop</b> to stop after the current video.</li>
    </ol>
    <p class="note">While uploading, don't click into the YouTube Studio tab and don't close it.</p>
    <p><b>Scheduling:</b> choose <b>Schedule</b>, set when the first video goes live and the time between videos (24 hours = one a day). Videos upload now, stay Private and go public on time. Times round up to 15 minutes, in your computer's time zone. A video with <code>publish_at</code> in videos.json uses that time. After each video the start time moves to the next slot, so the next batch continues the schedule.</p>

    <h3><span class="step">4</span>Upload to Facebook</h3>
    <ol>
      <li>Open <b>facebook.com</b> and log in. To post to a <b>Page</b>, switch to that Page first.</li>
      <li><span class="k">⬆</span> <b>One video:</b> the extension opens the reel composer, attaches the video, fills the caption and <b>presses Post itself (public right away)</b>.</li>
      <li><b>Bulk upload:</b> the extension opens the <i>Bulk upload</i> page, attaches all selected videos and fills the captions. <b>You review and press Post or Schedule</b> on Facebook yourself.</li>
    </ol>
    <p class="note">The Facebook caption comes from <code>fb_description</code>. Without it, the extension uses the title (without hashtags) and the description (without #shorts).</p>
    <p><b>Affiliate links:</b> add <code>fb_product_link</code> (one link, or a list) to a video in videos.json. When posting one video with <span class="k">⬆</span>, the extension clicks <b>Add product</b>, pastes the link, confirms, then posts; if that fails it stops without posting. Videos with a link show 🛒 in the list. The Bulk upload page has no Add product, so with <b>Bulk upload</b> the videos with a link are posted one by one (public right away, with pauses), and the rest still go through the Bulk upload page. Your page or profile must have Facebook's product tagging enabled.</p>

    <h3><span class="step">5</span>What the buttons do</h3>
    <table>
      <tr><td><span class="k">⬆</span></td><td>Upload this video only</td></tr>
      <tr><td><span class="k">✓</span></td><td>Mark as posted when you posted or scheduled it yourself</td></tr>
      <tr><td><span class="k">↺</span></td><td>Mark as not posted so you can post it again</td></tr>
      <tr><td><b>x/y posted</b></td><td>Videos posted on the current platform. YouTube and Facebook are counted separately.</td></tr>
      <tr><td><b>Hide posted videos</b></td><td>Show only the remaining videos</td></tr>
      <tr><td><b>VI / EN</b></td><td>Switch the interface language</td></tr>
    </table>

    <h3><span class="step">6</span>Troubleshooting</h3>
    <table>
      <tr><td>"Reload the … page"</td><td>Reload (F5) the YouTube or Facebook tab and try again.</td></tr>
      <tr><td>"File … not found"</td><td>The <code>file</code> name in videos.json doesn't match the real file name.</td></tr>
      <tr><td>"No … tab found"</td><td>The YouTube Studio or Facebook tab must be the active tab when you press the button.</td></tr>
      <tr><td>Buttons not clicked, wrong fields filled</td><td>YouTube or Facebook may have changed their UI. Press <b>Copy page info</b> at the bottom of the panel and paste it to your AI with a description of the problem so it can fix the extension.</td></tr>
    </table>

    <h3><span class="step">!</span>Use it safely</h3>
    <ul>
      <li>The extension clicks through the web UI like a person would. It is <b>not an official API</b>, so YouTube or Facebook may treat heavy use as a violation.</li>
      <li>Upload only <b>5–10 videos</b> at a time and keep the default pause (60–150 seconds).</li>
      <li>Only upload content you own the rights to. You are responsible for your own account.</li>
    </ul>`,
  },
};

let LANG = (navigator.language || "").toLowerCase().startsWith("vi") ? "vi" : "en";

function t(key, p = {}) {
  const s = I18N[LANG]?.[key] ?? I18N.vi[key] ?? key;
  return s.replace(/\{(\w+)\}/g, (m, k) => (k in p ? p[k] : m));
}

// Content scripts follow the language chosen in the side panel.
chrome.storage.local.get("settings").then((st) => { if (I18N[st.settings?.lang]) LANG = st.settings.lang; }).catch(() => {});
chrome.storage.onChanged.addListener((ch) => { const l = ch.settings?.newValue?.lang; if (I18N[l]) LANG = l; });
