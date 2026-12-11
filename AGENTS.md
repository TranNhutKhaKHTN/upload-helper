# AGENTS.md — hướng dẫn cho trợ lý AI

Bạn là trợ lý AI (Claude Code, Codex, Cursor, Gemini CLI, …) của một người vừa gửi cho bạn repo này.
Mục tiêu: giúp họ **cài extension** và **tạo `videos.json`** cho thư mục video của họ, để họ đăng hàng loạt
video lên YouTube Studio và Facebook Reels. Trả lời người dùng bằng ngôn ngữ của họ (thường là tiếng Việt),
ngắn gọn, từng bước một.

## Extension này là gì

Chrome extension (Manifest V3, Side Panel), thư mục `extension/`. Không có server, không gọi API, không cần
build, không có npm dependency. Nó điều khiển giao diện web `studio.youtube.com` và `facebook.com` trong
trình duyệt của người dùng, bằng tài khoản họ đang đăng nhập:

- **YouTube:** mở hộp thoại tải lên, gắn file, điền tiêu đề / mô tả / "Không dành cho trẻ em", bấm Tiếp và
  lưu theo chế độ đã chọn (mặc định **Không công khai**). Đăng hàng loạt có nghỉ ngẫu nhiên giữa các video.
- **Facebook:** đăng từng Reel qua `facebook.com/reels/create`, hoặc gắn nhiều video một lần ở trang
  *Tải lên hàng loạt* rồi điền mô tả. Ở chế độ hàng loạt, người dùng tự bấm Đăng.

## Việc bạn LÀM được và KHÔNG làm được

| Bạn làm được | Người dùng phải tự làm |
|---|---|
| Clone / tải repo về máy | Bật Developer mode và bấm **Load unpacked** trong Chrome |
| Tạo, viết và kiểm tra `videos.json` | Đăng nhập YouTube / Facebook |
| Chạy `node scripts/*.mjs` | Bấm **Chọn thư mục** trong thanh bên và cấp quyền đọc |
| Sửa selector khi YouTube/Facebook đổi giao diện | Bấm **Đăng hàng loạt** và kiểm tra video trước khi công khai |

**Không** thử tự cài extension bằng dòng lệnh, sửa profile Chrome hay dùng `--load-extension`. Chỉ hướng dẫn
người dùng tự bấm.

## Quy trình chuẩn (làm theo thứ tự)

### 1. Lấy repo
```bash
git clone https://github.com/TranNhutKhaKHTN/youtube-helper.git
```
Ghi lại **đường dẫn tuyệt đối** tới thư mục `youtube-helper/extension`, bạn sẽ đưa đường dẫn này cho người dùng ở bước 2.

### 2. Hướng dẫn người dùng cài (họ tự bấm)
1. Mở Chrome (hoặc Edge, Brave, Cốc Cốc, tức là trình duyệt nhân Chromium bản 114 trở lên), vào `chrome://extensions`.
2. Bật **Developer mode** (góc trên bên phải).
3. Bấm **Load unpacked** và chọn thư mục `…/youtube-helper/extension` (đưa đường dẫn đầy đủ cho họ).
4. Bấm biểu tượng 🧩, ghim **Upload Helper**, rồi bấm logo để mở thanh bên. Hướng dẫn sử dụng nằm ở nút **?** trên thanh bên.

### 3. Hỏi người dùng (tối đa 4 câu, bỏ qua câu nào họ đã trả lời)
1. Thư mục chứa video nằm ở đâu?
2. Kênh nói về chủ đề gì, tên series là gì, viết bằng ngôn ngữ nào?
3. Có mẫu tiêu đề hoặc hashtag cố định nào không? (ví dụ `Tiêu Đề | Tên Series #ChuDe #Shorts`)
4. Có đăng Facebook không? Nếu có, mô tả Facebook có cần khác YouTube không?

### 4. Tạo `videos.json` trong thư mục video
```bash
node scripts/init-videos-json.mjs "<thư-mục-video>"      # tạo khung từ tên file
```
Sau đó **viết lại** `title` / `description` cho từng video. Nếu có kịch bản, phụ đề hoặc ghi chú thì dựa vào
đó; nếu không có thì dựa vào tên file và hỏi người dùng. Không bịa nội dung video.

Quy tắc (định nghĩa đầy đủ ở `videos.schema.json`, file mẫu ở `examples/videos.example.json`):

- File là một **mảng** JSON, tên là `videos.json`, nằm **cùng thư mục** với các file video.
- `file` *(bắt buộc)*: chỉ là tên file, phải trùng chính xác kể cả hoa/thường và dấu tiếng Việt.
- `slug`: duy nhất, gồm `a-z0-9-`, nên bắt đầu bằng số thứ tự (`01-…`). Extension dùng slug để nhớ video
  nào đã đăng, vì vậy **không đổi slug** của video đã đăng.
- `title`: tối đa **100 ký tự**, không có `<` hoặc `>`.
- `description`: tối đa 5000 ký tự. Hashtag viết thẳng vào đây. Trường `hashtags` **không** được tự điền.
- `fb_description` *(tuỳ chọn)*: mô tả riêng cho Facebook. Nếu bỏ trống, Facebook dùng title (bỏ hashtag)
  và description (bỏ `#shorts`).
- Thứ tự trong mảng chính là thứ tự đăng.

### 5. Kiểm tra (bắt buộc trước khi báo xong)
```bash
node scripts/validate.mjs "<thư-mục-video>"
```
Sửa cho tới khi hết lỗi `✗`. Các cảnh báo `⚠` thì báo lại cho người dùng.

### 6. Hướng dẫn người dùng đăng
1. Mở tab `studio.youtube.com` (hoặc `facebook.com`) và đăng nhập đúng kênh hoặc Page.
2. Trong thanh bên bấm **Chọn thư mục** và chọn thư mục video. Extension tự đọc `videos.json` trong đó.
3. Lần đầu nên đăng thử 1 video (nút ⬆ trên thẻ video), kiểm tra rồi mới bấm **Đăng hàng loạt**.
4. Khuyên họ để chế độ **Không công khai**, đăng ít video mỗi lần (5–10) và giữ khoảng nghỉ mặc định.

## Khi có lỗi: YouTube hoặc Facebook đổi giao diện

1. Nhờ người dùng mở đúng trang đang lỗi, bấm **Copy thông tin trang (gửi AI khi lỗi)** ở chân thanh bên,
   dán cho bạn kèm mô tả bước bị kẹt.
2. Đọc đoạn đó (danh sách nút, `id`, `name`, `aria-label`, chữ hiển thị) và sửa:
   - YouTube: `SEL`, `NAV`, `UPLOAD_LABELS`, `CREATE_LABELS` trong `extension/content.js`.
   - Facebook: `NEXT`, `PUBLISH` và các hàm tìm ô trong `extension/fb-content.js`.
3. Ưu tiên tìm theo thuộc tính ổn định (`name`, `id`, `aria-label`). Khi tìm theo chữ hiển thị, phải
   có **cả tiếng Việt lẫn tiếng Anh**.
4. Tăng `version` trong `extension/manifest.json`, ghi vào `CHANGELOG.md`, rồi nhờ người dùng bấm ↻
   (Reload) extension ở `chrome://extensions` và **tải lại tab** YouTube hoặc Facebook.

## Lỗi thường gặp

| Triệu chứng | Cách xử lý |
|---|---|
| "Tải lại trang … rồi thử lại" | Tải lại tab YouTube Studio / Facebook (sau khi cài hoặc reload extension) |
| "Không thấy file … trong thư mục" | `file` trong JSON sai tên. Chạy `validate.mjs` |
| Hộp "Cho phép đọc thư mục video" hiện khi bấm đăng | Chrome thu hồi quyền sau khi khởi động lại; bấm **Cho phép** là extension đăng tiếp. Trong lúc chưa có quyền, thanh bên hiện danh sách đã lưu từ lần đọc trước |
| Danh sách không đổi sau khi sửa `videos.json` | Bấm vào thanh bên (extension tự đọc lại khi thanh bên được chọn), hoặc bấm **Đổi** và chọn lại thư mục |
| Video đăng nhầm, muốn đăng lại | Nút ↺ trên thẻ video để bỏ đánh dấu "đã đăng" |
| Đăng hàng loạt dừng giữa chừng | Đây là chủ ý: gặp lỗi thì dừng để người dùng kiểm tra. Xem log trong thanh bên |

## Cấu trúc repo

| Đường dẫn | Vai trò |
|---|---|
| `extension/manifest.json` | Khai báo MV3, quyền `storage` + `sidePanel`, chỉ chạy trên studio.youtube.com và facebook.com |
| `extension/sidepanel.{html,js,css}` | Thanh bên: đọc thư mục và danh sách, cài đặt, điều phối đăng đơn lẻ / hàng loạt |
| `extension/content.js` | Chạy trong YouTube Studio: mở hộp thoại, gắn file, điền, chọn chế độ hiển thị, lưu |
| `extension/fb-content.js` | Chạy trên Facebook: trang tạo Reel và trang Tải lên hàng loạt |
| `extension/i18n.js` | Toàn bộ chữ hiển thị, tiếng Việt + tiếng Anh, dùng chung cho thanh bên và content script |
| `extension/_locales/` | Mô tả extension trong Chrome (vi / en) |
| `extension/background.js` | Mở thanh bên khi bấm biểu tượng |
| `extension/icons/` | Logo (`logo.svg` là bản gốc, PNG 16/32/48/128) |
| `videos.schema.json` | JSON Schema của `videos.json` |
| `scripts/init-videos-json.mjs` | Tạo khung `videos.json` từ thư mục video |
| `scripts/validate.mjs` | Kiểm tra `videos.json` |
| `scripts/pack.sh` | Đóng gói `dist/upload-helper-v<version>.zip` để phát hành |

Thanh bên lấy danh sách theo thứ tự: `videos.json` trong thư mục video → `extension/videos.json` (tuỳ chọn,
bị git bỏ qua) → mọi file video trong thư mục (tiêu đề = tên file). Không có nút nhập JSON thủ công: muốn đổi
danh sách thì sửa `videos.json` trong thư mục video.

## Khi sửa code

- JavaScript thuần, không build. Kiểm tra cú pháp: `node --check extension/*.js`.
- Không thêm quyền mới vào manifest nếu không thật cần, và không thêm thư viện ngoài hay mã tải từ mạng.
- Không bao giờ commit `extension/videos.json` hay video của người dùng.
- Không viết cứng chữ hiển thị trong JS/HTML: thêm khoá vào **cả hai** ngôn ngữ `vi` và `en` trong `extension/i18n.js`, rồi gọi `t("khoa", { thamSo })` (HTML dùng `data-i18n`, `data-i18n-html`, `data-i18n-title`, `data-i18n-ph`).
- Khi đổi hành vi của extension, cập nhật luôn trang hướng dẫn (khoá `guide_html` trong `extension/i18n.js`, cả hai ngôn ngữ).
- Không tự gỡ các bước an toàn: mặc định Không công khai, dừng khi lỗi, nghỉ giữa các video.
