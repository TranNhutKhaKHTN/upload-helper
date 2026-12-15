<p align="center"><img src="docs/logo-512.png" width="112" alt="Upload Helper"></p>

<h1 align="center">Upload Helper</h1>

<p align="center">Extension Chrome <b>miễn phí</b> giúp đăng hàng loạt video lên <b>YouTube Studio</b> và <b>Facebook Reels</b>.<br>
Chỉ cần một thư mục video và một file <code>videos.json</code>. Không cần API key, không qua server nào.</p>

---

## 🚀 Cách nhanh nhất: nhờ AI của bạn

Dán đoạn sau cho Claude Code, Codex, Cursor hoặc trợ lý AI bạn đang dùng:

```text
Cài giúp tôi extension này: https://github.com/TranNhutKhaKHTN/youtube-helper
Đọc AGENTS.md trong repo rồi làm theo. Video của tôi nằm ở thư mục: <đường dẫn thư mục video>
Kênh của tôi nói về: <chủ đề>
```

AI sẽ tải repo, hướng dẫn bạn bấm cài, **gom video (kể cả trong thư mục con) vào thư mục chuẩn `upload-ready/`**
mà không đụng file gốc, hỏi vài câu về kênh, rồi viết tiêu đề và mô tả cho từng video vào `videos.json`.
Phần của bạn chỉ là bấm **Load unpacked** một lần, sau đó bấm **Đăng hàng loạt**.

## ✨ Làm được gì

<img src="docs/screenshot.png" width="340" align="right" alt="Thanh bên Upload Helper">

- **YouTube:** tự mở hộp thoại tải lên, gắn file, điền tiêu đề / mô tả, chọn "Không dành cho trẻ em", lưu ở chế độ
  **Không công khai** (hoặc Riêng tư / Công khai), **điền tag** và **lên lịch công khai** theo giờ hẹn.
- **Facebook Reels:** đăng từng video (có thể **gắn link affiliate** vào mục *Thêm sản phẩm*), hoặc gắn nhiều video cùng lúc ở trang *Tải lên hàng loạt* và tự điền mô tả.
- **Đăng hàng loạt** với thời gian nghỉ ngẫu nhiên giữa các video. Gặp lỗi thì dừng lại để bạn kiểm tra.
- Nhớ video nào đã đăng, tách riêng cho YouTube và Facebook.
- Giao diện **tiếng Việt và tiếng Anh**, đổi bằng nút VI / EN.
- Dữ liệu ở lại trên máy bạn, extension không gửi đi đâu cả.

## 🛠 Cài thủ công (3 bước)

1. Tải repo về: nút **Code → Download ZIP** rồi giải nén, hoặc lấy file zip ở mục [Releases](../../releases).
2. Mở `chrome://extensions` → bật **Developer mode** → **Load unpacked** → chọn thư mục `extension/`.
3. Ghim extension, bấm logo để mở thanh bên.

Dùng được trên Chrome, Edge, Brave, Cốc Cốc (bản 114 trở lên).

## 📂 Chuẩn bị video

Đặt các file video và một file `videos.json` vào chung một thư mục:

```
my-shorts/
├── 01-vi-sao-bau-troi-mau-xanh.mp4
├── 02-vi-sao-bien-man.mp4
└── videos.json
```

```json
[
  {
    "slug": "01-vi-sao-bau-troi-mau-xanh",
    "file": "01-vi-sao-bau-troi-mau-xanh.mp4",
    "title": "Vì Sao Bầu Trời Màu Xanh? | Khoa Học Đời Thường #Shorts",
    "description": "Ánh sáng mặt trời có đủ mọi màu…\n\n#khoahoc #shorts",
    "tags": ["khoa học đời thường", "vì sao bầu trời màu xanh", "hiện tượng tự nhiên"],
    "publish_at": "2026-12-20 19:00",
    "fb_description": "(tuỳ chọn) mô tả riêng cho Facebook",
    "fb_product_link": "(tuỳ chọn) link affiliate gắn vào Thêm sản phẩm trên Facebook"
  }
]
```

Chỉ trường `file` là bắt buộc; thiếu `title` thì extension lấy tên file. Chưa có `videos.json` thì extension vẫn liệt kê mọi
video trong thư mục. Chi tiết xem [`videos.schema.json`](videos.schema.json) và [`examples/`](examples/).

Video đang để lộn xộn (tên lung tung, nằm trong nhiều thư mục con)? Có Node.js thì một lệnh là xong:

```bash
node scripts/prepare-folder.mjs ~/Videos/my-videos --exclude nháp   # copy video (trừ thư mục nháp) vào ~/Videos/my-videos/upload-ready/ với tên 01-…, 02-… + tạo videos.json
node scripts/validate.mjs ~/Videos/my-videos/upload-ready   # kiểm tra trước khi đăng
```

File gốc giữ nguyên. Có thêm video thì chạy lại lệnh đầu: script chỉ thêm video mới và đánh số nối tiếp.
Trong extension, chọn thư mục **`upload-ready`**.

## ▶️ Đăng video

1. Mở tab `studio.youtube.com` (hoặc `facebook.com`) và đăng nhập đúng kênh hoặc Page.
2. Trong thanh bên bấm **Chọn thư mục** và chọn thư mục chứa video **cùng** `videos.json`. Nếu đã chuẩn hoá bằng AI hoặc `prepare-folder.mjs` thì đó là thư mục **`upload-ready`**.
3. Đăng thử 1 video bằng nút ⬆ trên thẻ video. Thấy ổn thì tích chọn nhiều video và bấm **Đăng hàng loạt**.

Thanh bên tự chuyển giữa chế độ YouTube và Facebook theo tab bạn đang mở. Hướng dẫn chi tiết có ngay trong extension: bấm nút **?** trên thanh bên.

## 📅 Lên lịch đăng và tag YouTube

*Có từ bản 1.1.0. Chỉ áp dụng cho YouTube.*

### Lên lịch đăng

Tải video lên trước, để YouTube tự công khai đúng giờ. Ví dụ: tải 7 video tối Chủ nhật, mỗi ngày tự lên 1 video lúc 19:00.

1. Ở mục **Chế độ hiển thị** trong thanh bên, chọn **Lên lịch công khai theo giờ hẹn**.
2. Điền hai ô vừa hiện ra:
   - **Video đầu đăng lúc**: giờ video đầu tiên được công khai.
   - **Các video cách nhau**: số giờ giữa hai video. `24` là mỗi ngày 1 video, `12` là ngày 2 video, `0.5` là cách 30 phút.
3. Dòng chữ nhỏ bên dưới cho biết video kế tiếp sẽ lên lúc nào. Xem lại cho đúng.
4. Đăng thử 1 video bằng nút ⬆, rồi tích chọn các video còn lại và bấm **Đăng hàng loạt**.

Extension tải video lên ngay, mở mục **Lên lịch** ở bước *Chế độ hiển thị*, điền ngày giờ rồi bấm **Lên lịch**.
Trong YouTube Studio, video nằm ở chế độ Riêng tư kèm giờ hẹn, nên bạn vẫn xem lại được trước khi nó lên sóng.

Ví dụ, chọn giờ bắt đầu là 19:00 ngày 20/12 và cách nhau 24 giờ, rồi đăng 3 video:

| Video | Công khai lúc |
|---|---|
| 01 | 20/12 19:00 |
| 02 | 21/12 19:00 |
| 03 | 22/12 19:00 |

Sau khi đăng xong, ô **Video đầu đăng lúc** tự chuyển sang 23/12 19:00. Hôm sau bạn đăng tiếp thì lịch nối tiếp,
không bị trùng giờ với các video đã hẹn.

**Muốn mỗi video một giờ riêng:** thêm `publish_at` vào `videos.json`, theo giờ của máy bạn, dạng `YYYY-MM-DD HH:mm`:

```json
{ "file": "05-tet.mp4", "title": "…", "publish_at": "2027-01-28 06:00" }
```

Video có `publish_at` dùng đúng giờ đó. Video không có thì lấy mốc kế tiếp trong thanh bên. `publish_at` chỉ có tác dụng
khi đang chọn **Lên lịch**. Ở chế độ khác, video vẫn lưu Không công khai / Riêng tư / Công khai như thường.

**Cần biết:**
- YouTube chỉ cho chọn giờ theo mốc 15 phút, nên extension làm tròn **lên**. Ví dụ 19:10 thành 19:15.
- Giờ đăng phải sau thời điểm bấm đăng ít nhất 20 phút.
- Trước khi đăng hàng loạt, extension kiểm tra hết các giờ. Chỉ cần một giờ sai hoặc đã qua là không đăng video nào và báo lỗi trong log.
- Giờ được tính theo múi giờ của máy tính. Nếu kênh để múi giờ khác, hãy xem lại giờ hiển thị trong YouTube Studio sau lần đăng thử đầu tiên.

### Tag YouTube

Extension bấm **Hiện thêm** trong bước *Chi tiết* rồi điền ô **Thẻ**. Có hai cách khai báo trong `videos.json`:

```json
{ "file": "01-a.mp4", "tags": ["tâm linh dân gian", "kiêng kị", "tâm linh việt nam"] }
{ "file": "02-b.mp4", "tags": "tâm linh dân gian, kiêng kị, tâm linh việt nam" }
```

**Thẻ là từ khóa, không phải hashtag.** Mỗi thẻ là một cụm từ có dấu, đúng chủ đề, viết như người xem gõ vào ô tìm kiếm.
Nên có 5–15 thẻ, đi từ chung tới cụ thể:

| Loại thẻ | Ví dụ (video "Mèo đen chạy qua nhà là điềm gì") |
|---|---|
| Chủ đề chung của kênh | `tâm linh dân gian`, `tâm linh việt nam` |
| Nhóm nội dung | `kiêng kị`, `điềm báo`, `mê tín dân gian` |
| Đúng nội dung video | `mèo đen chạy qua nhà`, `mèo đen là điềm gì` |
| Tên series | `tâm linh dân gian việt nam` |

Không dùng kiểu `#TamLinh` hay `TamLinh` (dính chữ, không dấu), vì người xem không gõ như vậy. Trường `hashtags`
**không** được dùng làm thẻ: video không có `tags` thì ô Thẻ để trống, và `validate.mjs` sẽ nhắc.
- YouTube giới hạn tổng **500 ký tự** cho tag (tính cả dấu phẩy). Extension bỏ bớt các tag cuối cho vừa và bỏ tag trùng.
- Tag không được chứa `<` hoặc `>`.

Chạy `node scripts/validate.mjs <thư-mục>` để kiểm tra `tags` và `publish_at` trước khi đăng.

## 🛒 Gắn link affiliate cho Reel Facebook

*Có từ bản 1.1.0.* Khi tạo Reel, Facebook có mục **Thêm sản phẩm** để gắn link sản phẩm (link affiliate). Extension điền mục này giúp bạn.

1. Trong `videos.json`, thêm `fb_product_link` cho video cần gắn link. Video nào không cần thì bỏ trống.

   ```json
   { "file": "03-dau-goi.mp4", "title": "…", "fb_product_link": "https://s.shopee.vn/abc123" }
   ```

   Gắn nhiều sản phẩm thì ghi dạng danh sách: `"fb_product_link": ["https://…", "https://…"]`.
2. Mở tab Facebook. Video có link hiện biểu tượng 🛒 trước tiêu đề trong thanh bên.
3. Bấm ⬆ trên thẻ video. Extension gắn video, điền mô tả, bấm **Thêm sản phẩm**, dán link, xác nhận, rồi mới bấm **Đăng**.

**Cần biết:**
- Không gắn được sản phẩm (không thấy nút, link sai, Facebook không nhận link) thì extension **dừng và không đăng**, để bạn kiểm tra.
- Trang hoặc trang cá nhân phải được Facebook bật tính năng gắn sản phẩm. Nếu khi tự tạo Reel bạn không thấy mục **Thêm sản phẩm**, extension cũng không làm được.
- Trang *Tải lên hàng loạt* của Facebook **không có** mục Thêm sản phẩm, nên khi bấm **Đăng hàng loạt**:
  - video **có** `fb_product_link` được đăng **lần lượt** qua trang tạo Reel: gắn sản phẩm, đăng công khai, nghỉ 60–150 giây rồi tới video kế. Extension hỏi xác nhận trước khi bắt đầu;
  - video **không có** link vẫn đi qua trang *Tải lên hàng loạt* như cũ, sau khi các video có link đã đăng xong.
  - Một video có link bị lỗi thì cả đợt dừng lại, các video sau (kể cả nhóm không có link) chưa đăng.
- Chỉ áp dụng cho Facebook. Trên YouTube, muốn có link thì viết thẳng vào `description`.

## ❓ Hỏi đáp

| Gặp chuyện gì | Làm gì |
|---|---|
| "Tải lại trang … rồi thử lại" | Tải lại tab YouTube Studio hoặc Facebook |
| "Không thấy file … trong thư mục" | Tên `file` trong `videos.json` chưa trùng với tên file thật |
| Hộp "Cho phép đọc thư mục video" khi bấm đăng | Bấm **Cho phép**. Chrome hỏi lại quyền sau mỗi lần khởi động |
| Sửa `videos.json` mà danh sách không đổi | Bấm vào thanh bên để extension đọc lại, hoặc bấm **Đổi** và chọn lại thư mục |
| Đăng nhầm, muốn đăng lại | Nút ↺ trên thẻ video |
| "Không thấy mục Lên lịch…" / "Chưa đặt được ngày (giờ) lên lịch" | YouTube vừa đổi giao diện. Mở lại hộp thoại tới bước *Chế độ hiển thị*, bấm mở mục **Lên lịch** và hộp chọn ngày, rồi bấm **Copy thông tin trang** và gửi cho AI |
| "Giờ đăng … đã qua hoặc quá gần" | Sửa ô **Video đầu đăng lúc** hoặc `publish_at` thành giờ sau hiện tại ít nhất 20 phút |
| "Không điền được tag" | YouTube đổi nút **Hiện thêm** hoặc ô **Thẻ**. Mở tới bước *Chi tiết*, bấm **Hiện thêm**, rồi **Copy thông tin trang** gửi AI |
| "Không thấy nút Thêm sản phẩm" / "Không gắn được liên kết sản phẩm" | Tự tạo thử một Reel xem có mục **Thêm sản phẩm** không. Có mà extension vẫn lỗi: mở hộp **Thêm sản phẩm** trên trang tạo Reel, bấm **Copy thông tin trang** rồi gửi AI |
| Kênh có nhiều tài khoản thương hiệu | Chuyển sang đúng kênh trong YouTube Studio trước khi bấm đăng |
| Facebook: muốn đăng lên Page | Chuyển sang trang cá nhân của Page trên Facebook trước |
| Extension không bấm được nút nào (YouTube/Facebook đổi giao diện) | Bấm **Copy thông tin trang (gửi AI khi lỗi)** ở chân thanh bên, dán cho AI kèm repo này để AI sửa |

## ⚠️ Lưu ý quan trọng

Extension thao tác trên giao diện web giống như bạn tự bấm. Đây **không phải API chính thức** của YouTube hay Facebook,
nên tự động hoá có thể vi phạm điều khoản sử dụng của họ. Hãy dùng có chừng mực:

- Mỗi lần chỉ đăng **5–10 video**, giữ khoảng nghỉ mặc định (60–150 giây).
- Để chế độ **Không công khai**, kiểm tra lại rồi mới công khai.
- Chỉ đăng nội dung bạn sở hữu bản quyền.

Bạn tự chịu trách nhiệm với tài khoản của mình. Phần mềm được cung cấp "nguyên trạng" theo giấy phép [MIT](LICENSE).

## ☕ Ủng hộ nhà phát triển

Upload Helper miễn phí. Nếu nó giúp bạn tiết kiệm thời gian, có thể mời mình ly cà phê tuỳ tâm. Trong extension, bấm **☕ Gửi cà phê** ở cuối thanh bên, hoặc quét mã dưới đây:

<p><img src="docs/donate-qr.png" width="260" alt="VietQR – VietinBank 109883608362 – TRAN NHUT KHA"></p>

VietinBank · **109883608362** · TRAN NHUT KHA

## 🤝 Đóng góp

Khi YouTube hoặc Facebook đổi giao diện, mọi người có thể gửi Issue (kèm đoạn "Copy thông tin trang") hoặc Pull Request.
Kiến trúc và quy tắc sửa code có trong [`AGENTS.md`](AGENTS.md). Lịch sử phiên bản xem ở [`CHANGELOG.md`](CHANGELOG.md).
