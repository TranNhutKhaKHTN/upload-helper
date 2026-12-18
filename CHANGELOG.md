# Changelog

## 1.1.12 — 2026-12-18 · Nhật ký thu gọn cắt bằng "…"
- Khi thu gọn, dòng nhật ký dài bị cắt và kết thúc bằng "…" thay vì tràn ra ngoài thanh bên (khung đăng hàng loạt không còn giãn theo chiều dài dòng chữ).

## 1.1.11 — 2026-12-18 · Lên lịch: chọn giờ trong danh sách
- Ô giờ của Studio là danh sách thả xuống (mốc 15 phút). Chọn ngày xong, extension bấm vào ô giờ và chọn đúng mục giờ trong danh sách thay vì gõ; chỉ gõ khi không mở được danh sách. Giờ được so theo số phút, nên "7:00", "07:00", "7:00 SA" đều khớp.
- **Copy thông tin trang** ghi thêm các mục trong danh sách giờ (nếu đang mở).

## 1.1.10 — 2026-12-18 · Lên lịch: giờ viết đủ 2 chữ số
- Giờ trước 10h được gõ thành "7:00" thay vì "07:00" như Studio, nên Studio coi giờ không hợp lệ: nút Lên lịch bị khoá và báo "Hãy chọn thời điểm trong tương lai". Giờ 19:00 không bị vì vốn có 2 chữ số. Giờ (dạng 24 giờ) giờ luôn viết đủ 2 chữ số.

## 1.1.9 — 2026-12-18 · Lên lịch: chuyển focus thật để chốt ngày
- Studio vẫn không nhận ngày gõ vào (ô ngày giữ ngày hôm nay). Bấm giả không làm ô ngày mất focus như bấm thật, nên giờ extension tự chuyển focus từ ô ngày sang ô giờ (blur + focusout), và phím Enter giả có đủ `keyCode`/`which` = 13.
- Đổi chữ chế độ hiển thị "Lên lịch công khai theo giờ hẹn" / "Schedule to go public at a set time" thành **Lên lịch** / **Schedule**.

## 1.1.8 — 2026-12-18 · Lên lịch: ngày trước, bấm ô giờ để chốt, rồi điền giờ
- Bản 1.1.7 điền giờ trước khi đổi ngày, nên khi ô ngày còn là hôm nay mà giờ đã qua, Studio báo "Hãy chọn thời điểm trong tương lai". Giờ extension gõ ngày, bấm vào ô giờ để đóng lịch (Studio nhận ngày), rồi mới điền giờ.
- Còn cảnh báo "thời điểm trong tương lai" thì điền lại giờ một lần; vẫn còn thì dừng và báo đúng câu của YouTube.

## 1.1.7 — 2026-12-18 · Lên lịch: điền giờ trước, ngày sau
- Đổi thứ tự: điền giờ trước, rồi mới gõ ngày. Gõ ngày xong, extension bấm vào ô giờ (nằm ngoài lịch) để đóng lịch, giống người dùng làm tay; vẫn chưa đóng thì bấm vào tiêu đề hộp thoại. Sau đó kiểm tra lại cả ngày lẫn giờ (giờ bị reset thì điền lại).

## 1.1.6 — 2026-12-18 · Lên lịch: gõ ngày rồi bấm ra ngoài
- Bỏ cách bấm vào ô ngày trên lịch (bản 1.1.2–1.1.3), vì lịch hiện nhiều tháng nên dễ bấm nhầm tháng (từng lưu nhầm 20/2/2027). Giờ extension gõ ngày, rồi bấm vào một chỗ trống trong hộp thoại (tiêu đề, không phải nút) để đóng lịch như người dùng làm tay. Studio nhận ngày khi lịch đóng. Ngày vẫn chưa đúng thì dừng và báo lỗi.

## 1.1.5 — 2026-12-18 · Nhật ký gọn một dòng
- Nhật ký đăng chỉ hiện dòng mới nhất; bấm ▾ để xem toàn bộ, ▴ để thu gọn. Khi có lỗi, nhật ký tự mở đầy đủ.

## 1.1.4 — 2026-12-18 · Nút đánh dấu đã đăng
- Mỗi thẻ video có thêm nút **✓** để tự đánh dấu "đã đăng" (khi bạn tự đăng hoặc tự lên lịch video trên trang). Đăng hàng loạt sẽ bỏ qua video đó; bấm ↺ để bỏ đánh dấu.

## 1.1.3 — 2026-12-18 · Lên lịch chọn đúng tháng
- Lịch chọn ngày của Studio hiện nhiều tháng một lúc, nên bản 1.1.2 bấm nhầm số ngày của tháng cuối (cần 20 thg 12, 2026 nhưng chọn 20 thg 2, 2027). Giờ extension chỉ bấm ngày nằm trong khối tháng cần chọn, hoặc ngày đầu tiên ngay sau tiêu đề của tháng đó. Không xác định được tháng thì dừng và báo lỗi, không đoán.

## 1.1.2 — 2026-12-18 · Sửa lỗi lên lịch không nhận ngày
- Lên lịch hàng loạt báo "Chưa đặt được ngày lên lịch": Studio giữ chữ ngày vừa gõ trong ô nhập nhưng không áp dụng, ô ngày vẫn hiện ngày cũ. Extension giờ gửi thêm sự kiện `change`, và nếu ngày vẫn chưa đổi thì chuyển tháng trên lịch rồi bấm thẳng vào ngày cần chọn.
- **Copy thông tin trang** ghi thêm các ô ngày trong lịch (thẻ, class) để dễ sửa khi giao diện lịch đổi.

## 1.1.1 — 2026-12-18 · Sửa lỗi bước Chế độ hiển thị trên YouTube Studio mới
- YouTube Studio đổi giao diện bước Chế độ hiển thị: các lựa chọn Riêng tư/Không công khai/Công khai bị thu gọn, ô ngày lên lịch mất `id`, ô giờ không còn nằm trong `#time-of-day-container`. Extension giờ nhận ra bước cuối qua nút Lưu/Lên lịch, tự mở mục bị thu gọn, tìm ô ngày theo chữ ngày hiển thị và ô giờ nằm cạnh ô ngày.
- **Copy thông tin trang** ghi thêm giá trị của ô nhập và trạng thái mở/thu gọn.

## 1.1.0 — 2026-12-16 · Lên lịch đăng, tag YouTube, link affiliate Facebook
- **Link affiliate trên Facebook:** trường mới `fb_product_link` (một link hoặc mảng). Khi đăng từng Reel, extension bấm *Thêm sản phẩm*, dán link, xác nhận rồi mới đăng; không gắn được thì dừng, không đăng. Video có link hiện 🛒. Trang Tải lên hàng loạt không có mục Thêm sản phẩm, nên khi đăng hàng loạt, video có link được đăng lần lượt (có nghỉ giữa các video), video không có link vẫn đi qua trang Tải lên hàng loạt.
- **Lên lịch đăng YouTube:** chế độ hiển thị mới *Lên lịch công khai theo giờ hẹn*. Đặt giờ video đầu và khoảng cách giữa các video; video tải lên ngay, để Riêng tư và tự công khai đúng giờ. Giờ làm tròn lên mốc 15 phút. Mốc lịch tự nối tiếp sau mỗi video, nên lần đăng sau không trùng giờ.
- `videos.json` có thêm `publish_at` (`YYYY-MM-DD HH:mm`) để đặt giờ riêng cho từng video.
- **Tag YouTube:** điền ô Thẻ (mục "Hiện thêm") từ trường `tags`: các cụm từ khóa có dấu, đúng chủ đề (ví dụ `"tâm linh dân gian", "kiêng kị"`). Tự bỏ thẻ trùng và cắt cho vừa giới hạn 500 ký tự. `validate.mjs` nhắc video chưa có `tags` hoặc thẻ viết kiểu hashtag.
- Lên lịch hàng loạt kiểm tra trước mọi giờ đăng; giờ sai hoặc đã qua thì không đăng video nào.
- Không đặt được ngày/giờ hay tag thì dừng và báo lỗi, không lưu video sai.
- Nút **Copy thông tin trang** chụp thêm hộp chọn ngày lên lịch.
- `validate.mjs` kiểm tra `tags` và `publish_at`.

## 1.0.0 — 2026-12-12 · Bản phát hành công khai đầu tiên
- Đổi tên thành **Upload Helper** (bỏ "Tâm linh Shorts"), dùng cho mọi loại video, có logo mới.
- Tự đọc `videos.json` nằm trong thư mục video. Nếu thư mục chưa có `videos.json` thì liệt kê mọi file video và lấy tên file làm tiêu đề.
- `videos.json` chỉ bắt buộc trường `file`; các trường khác tự lấy mặc định.
- Bỏ nút **Nhập danh sách .json** và **Dùng danh sách mặc định**: danh sách luôn lấy từ `videos.json` trong thư mục video, tự đọc lại khi bấm vào thanh bên.
- Thêm trang **Hướng dẫn sử dụng** ngay trong thanh bên (nút **?**), có nút copy câu lệnh để gửi AI.
- Thêm nút **☕ Gửi cà phê** hiện mã VietQR để ủng hộ nhà phát triển.
- Hết quyền đọc thư mục (sau khi khởi động lại Chrome): vẫn hiện danh sách đã lưu, đến lúc bấm đăng mới hiện hộp xin quyền, cho phép xong thì đăng tiếp.
- Hai ngôn ngữ **tiếng Việt / tiếng Anh** (nút VI / EN). Mặc định theo ngôn ngữ trình duyệt; toàn bộ chữ nằm trong `extension/i18n.js`.
- Gọn giao diện: bỏ ô trạng thái và đoạn giới thiệu Facebook, hướng dẫn chuyển thành thông báo lỗi khi bấm đăng.
- Thêm lựa chọn chế độ hiển thị trên YouTube: Không công khai (mặc định) / Riêng tư / Công khai.
- Lưu cài đặt (chế độ hiển thị, thời gian nghỉ) giữa các lần mở.
- Nút **Copy thông tin trang** dùng được cho cả YouTube và Facebook, để gửi cho AI khi giao diện đổi.
- `scripts/prepare-folder.mjs`: gom video từ thư mục lộn xộn (kể cả thư mục con) vào `upload-ready/` với tên chuẩn + `videos.json`, không đụng file gốc, chạy lại chỉ thêm video mới. AGENTS.md hướng dẫn AI quy trình chuẩn hoá từng bước.
- Thêm `AGENTS.md`, `videos.schema.json`, `scripts/init-videos-json.mjs`, `scripts/validate.mjs`, `scripts/pack.sh`.
- Gỡ dữ liệu riêng (danh sách video mặc định) khỏi repo.

## 0.8.0
- Nút đăng riêng và nút reset trên từng thẻ video.

## 0.7.0
- Đăng Facebook Reels (từng video và Tải lên hàng loạt).

## 0.1.0
- YouTube Studio: điền tiêu đề / mô tả, đăng hàng loạt ở chế độ Không công khai.
