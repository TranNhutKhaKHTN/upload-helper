# Changelog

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
