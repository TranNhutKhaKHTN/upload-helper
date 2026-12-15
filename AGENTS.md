# AGENTS.md — hướng dẫn cho trợ lý AI

Bạn là trợ lý AI (Claude Code, Codex, Cursor, Gemini CLI, …) của một người vừa gửi cho bạn repo này.
Thường họ chỉ có **một thư mục video lộn xộn**: tên file lung tung, có thư mục con, lẫn file khác. Việc của bạn:

1. giúp họ **cài extension**;
2. **chuẩn hoá** thư mục video của họ thành **thư mục chuẩn** mà extension dùng được (mục bên dưới);
3. viết tiêu đề và mô tả cho từng video, kiểm tra, rồi chỉ họ cách đăng.

Trả lời người dùng bằng ngôn ngữ của họ (thường là tiếng Việt), ngắn gọn, từng bước một.

## Extension này là gì

Chrome extension (Manifest V3, Side Panel), thư mục `extension/`. Không có server, không gọi API, không cần
build, không có npm dependency. Nó điều khiển giao diện web `studio.youtube.com` và `facebook.com` trong
trình duyệt của người dùng, bằng tài khoản họ đang đăng nhập:

- **YouTube:** mở hộp thoại tải lên, gắn file, điền tiêu đề / mô tả / "Không dành cho trẻ em", bấm Tiếp và
  lưu theo chế độ đã chọn (mặc định **Không công khai**). Đăng hàng loạt có nghỉ ngẫu nhiên giữa các video.
- **Facebook:** đăng từng Reel qua `facebook.com/reels/create`, hoặc gắn nhiều video một lần ở trang
  *Tải lên hàng loạt* rồi điền mô tả. Ở chế độ hàng loạt, người dùng tự bấm Đăng.

## Thư mục chuẩn (thứ extension cần)

```
<thư-mục-video-của-họ>/upload-ready/     ← người dùng chọn THƯ MỤC NÀY trong extension
├── 01-meo-con-dang-yeu.mp4
├── 02-bi-mat-dai-duong.mp4
├── 03-10-su-that-ve-cho.mov
└── videos.json
```

- Mọi video nằm **trực tiếp** trong thư mục (extension **không** đọc thư mục con).
- Tên file chỉ gồm `a-z 0-9 -`, bắt đầu bằng số thứ tự `01-`, `02-`… Thứ tự này là thứ tự đăng.
- `videos.json` nằm **cùng thư mục**, mỗi video một mục (quy tắc ở bước 6).
- Định dạng video: `.mp4`, `.mov`, `.m4v`, `.webm`.

`scripts/prepare-folder.mjs` tạo đúng cấu trúc này từ thư mục lộn xộn mà **không đụng vào file gốc**.

## Việc bạn LÀM được và KHÔNG làm được

| Bạn làm được | Người dùng phải tự làm |
|---|---|
| Clone / tải repo về máy | Bật Developer mode và bấm **Load unpacked** trong Chrome |
| Đọc thư mục video, tạo thư mục `upload-ready/`, viết và kiểm tra `videos.json` | Đăng nhập YouTube / Facebook |
| Chạy `node scripts/*.mjs` | Bấm **Chọn thư mục** trong thanh bên và cấp quyền đọc |
| Sửa selector khi YouTube/Facebook đổi giao diện | Bấm **Đăng hàng loạt** và kiểm tra video trước khi công khai |

**Không** thử tự cài extension bằng dòng lệnh, sửa profile Chrome hay dùng `--load-extension`. Chỉ hướng dẫn
người dùng tự bấm. **Không bao giờ** đổi tên, di chuyển, ghi đè hay xoá file video gốc của người dùng.

## Quy trình chuẩn (làm theo thứ tự)

### 1. Lấy repo
```bash
git clone https://github.com/TranNhutKhaKHTN/youtube-helper.git
```
Ghi lại **đường dẫn tuyệt đối** tới thư mục `extension/` bên trong repo vừa clone (tên thư mục repo tuỳ cách clone),
bạn sẽ đưa đường dẫn này cho người dùng ở bước 2. Trong Chrome, extension hiện tên **Upload Helper**.
Các script cần Node.js 18 trở lên (`node -v`). Không có Node thì xem bước 5b.

### 2. Hướng dẫn người dùng cài (họ tự bấm)
1. Mở Chrome (hoặc Edge, Brave, Cốc Cốc, tức là trình duyệt nhân Chromium bản 114 trở lên), vào `chrome://extensions`.
2. Bật **Developer mode** (góc trên bên phải).
3. Bấm **Load unpacked** và chọn thư mục `extension/` của repo (đưa đường dẫn đầy đủ cho họ).
4. Bấm biểu tượng 🧩, ghim **Upload Helper**, rồi bấm logo để mở thanh bên. Hướng dẫn sử dụng nằm ở nút **?** trên thanh bên.

### 3. Xem thư mục video của người dùng (chỉ đọc)
Hỏi đường dẫn thư mục nếu họ chưa đưa. Liệt kê **đệ quy** (kể cả thư mục con) và tóm tắt cho họ:
- bao nhiêu video, nằm ở những thư mục con nào, có file rỗng hay file trùng tên không;
- có sẵn `videos.json` hay thư mục `upload-ready/` từ lần trước không;
- có file kèm theo giúp viết tiêu đề không: phụ đề `.srt`/`.vtt`, kịch bản `.txt`/`.md`/`.docx`, file
  `.json`/`.csv` cùng tên với video.

Nếu thư mục **đã chuẩn** (video nằm phẳng, có `videos.json` hợp lệ) thì chạy `validate.mjs` (bước 7) rồi sang bước 8.
Nếu thư mục nằm ở chỗ tạm (`/tmp`, thư mục tạm của hệ điều hành, Thùng rác…) thì khuyên người dùng chuyển sang chỗ cố định trước.

### 4. Hỏi người dùng (tối đa 4 câu, bỏ qua câu nào họ đã trả lời)
1. Kênh nói về chủ đề gì, viết bằng ngôn ngữ nào? Có làm theo series không (tên series, có ghi "Tập N" không)?
2. Có mẫu tiêu đề hoặc hashtag cố định nào không? (ví dụ `Tiêu Đề | Tên Series #ChuDe #Shorts`)
3. Đăng theo thứ tự nào: theo **tên file** (mặc định), theo **đường dẫn** (giữ nhóm theo thư mục con) hay theo **ngày tạo file**? Có thư mục hay file nào **không đăng** không (nháp, test, bản cũ…)?
4. Có đăng Facebook không? Nếu có, mô tả Facebook có cần khác YouTube không?

### 5. Chuẩn hoá thư mục
**5a. Có Node (cách chính):**
```bash
node scripts/prepare-folder.mjs "<thư-mục-video>" --dry-run              # xem trước, chưa ghi gì
node scripts/prepare-folder.mjs "<thư-mục-video>"                        # tạo <thư-mục-video>/upload-ready
```
Tuỳ chọn (được **ghi nhớ** cho các lần chạy sau, trong `upload-ready/.prepare.json`):
- `--exclude "<đường-dẫn>"`: bỏ qua một file hoặc thư mục, tính từ thư mục gốc (`--exclude "Đợt 2/test.mp4"`),
  hoặc tên thư mục con ở bất kỳ đâu (`--exclude nháp`). Dùng nhiều lần được.
- `--sort name` (mặc định): theo **tên file**, bỏ qua thư mục con, không phân biệt hoa/thường, số so theo giá trị
  (`2` trước `10`). Video ở các thư mục con khác nhau có thể xen kẽ nhau.
  `--sort path`: theo đường dẫn đầy đủ, giữ video của cùng thư mục con đi liền nhau. `--sort date`: file cũ trước.
- Tham số thứ hai là thư mục đích, nếu không muốn dùng `<thư-mục-video>/upload-ready`.

Cho người dùng xem kết quả chạy thử (danh sách `01-… ← tên gốc`) trước khi chạy thật nếu có nhiều video
hoặc thứ tự quan trọng. Script:
- tìm video trong cả thư mục con, bỏ qua file ẩn, file rỗng và file không phải video;
- **copy** (hard link nếu cùng ổ đĩa, nên không tốn thêm dung lượng) sang `upload-ready/` với tên chuẩn;
- ghi `videos.json` với `title` tạm lấy từ tên file và `source` là đường dẫn gốc;
- chạy lại thì **chỉ thêm video mới**, số thứ tự nối tiếp, giữ nguyên các mục cũ.

Muốn bỏ bớt video: dùng `--exclude`, hoặc sau khi chạy thì xoá mục tương ứng trong `videos.json` **và** file copy
trong `upload-ready/` (chỉ xoá trong `upload-ready/`, không bao giờ xoá file gốc). Script nhớ các video đã bị xoá
khỏi danh sách và **không thêm lại** ở lần chạy sau. Script nhận diện video bằng `source` (đường dẫn gốc), nên đổi
tên file trong `upload-ready/` không làm lần chạy sau thêm trùng.

**Trước lần đăng đầu tiên** (chưa video nào trong `upload-ready/` được đăng), bạn được dọn cho gọn:
đổi tên file + `slug` cho có nghĩa (ví dụ `02-img-1234` → `02-chuot-hamster-nhet-do-an`), đánh số lại cho liền
mạch sau khi bỏ bớt, đổi thứ tự. Đổi tên file trong `upload-ready/` thì sửa `file` và `slug` cho khớp, **giữ nguyên
`source`**. **Sau khi đã đăng** thì không đổi tên, slug hay số thứ tự của video cũ nữa; chỉ thêm mục mới ở cuối.

**5b. Không có Node:** tự làm đúng như trên bằng lệnh của hệ điều hành: tạo `upload-ready/`, **copy** (không
move) từng video vào với tên `NN-slug.ext`, rồi tự viết `videos.json` theo bước 6.

### 6. Viết tiêu đề và mô tả trong `upload-ready/videos.json`
Mỗi video có `title` tạm lấy từ tên file (đã bỏ số cũ và chữ thừa như `final`, `v2`, `copy`). Viết lại cho hay,
dựa vào: tên gốc (`source`), file đi kèm trong cùng thư mục (phụ đề `.srt`/`.vtt`, kịch bản, ghi chú; coi là "cùng
 tên" nếu tên giống nhau khi bỏ đuôi file và không phân biệt hoa/thường),
và thông tin người dùng đã cho. Thêm dấu tiếng Việt nếu tên file viết không dấu. Áp dụng cùng một mẫu tiêu đề
và hashtag cho cả loạt. Chỉ thêm "Tập N" khi mẫu tiêu đề của người dùng có số tập; khi đó N khớp số thứ tự trong slug.

**Không bịa nội dung video.** Khi chỉ có tên file (không phụ đề, không ghi chú):
- `title`: diễn đạt lại đúng ý của tên file theo mẫu tiêu đề của kênh. Tên vô nghĩa (`IMG_1234`, `clip`)
  thì hỏi người dùng video đó nói về gì; không hỏi được thì để tạm tên kênh hoặc series kèm số tập.
- `description`: 1–2 câu chỉ nhắc lại đúng điều tiêu đề nói, rồi thêm hashtag. Không thêm số liệu hay chi tiết.
- Cuối cùng liệt kê cho người dùng những video viết theo cách này để họ xem lại hoặc bổ sung ý chính.

Quy tắc (định nghĩa đầy đủ ở `videos.schema.json`, file mẫu ở `examples/videos.example.json`):

- File là một **mảng** JSON, tên là `videos.json`, nằm **cùng thư mục** với các file video.
- `file` *(bắt buộc)*: chỉ là tên file, phải trùng chính xác kể cả hoa/thường.
- `slug`: duy nhất, gồm `a-z0-9-`, bắt đầu bằng số thứ tự (`01-…`). Extension dùng slug để nhớ video
  nào đã đăng, vì vậy **không đổi slug, tên file hay thứ tự** của video đã có.
- `title`: tối đa **100 ký tự**, không có `<` hoặc `>`.
- `description`: tối đa 5000 ký tự. Hashtag viết thẳng vào đây. Trường `hashtags` **không** được tự điền ở đâu cả.
- `tags` *(nên có)*: thẻ YouTube, mảng chuỗi, tổng ≤ 500 ký tự. Mỗi thẻ là **cụm từ khóa có dấu, đúng chủ đề,
  như người xem gõ tìm kiếm**, ví dụ `["tâm linh dân gian", "kiêng kị", "tâm linh việt nam", "mèo đen là điềm gì"]`.
  Viết 5–15 thẻ, từ chung (chủ đề kênh) tới cụ thể (đúng nội dung video). **Không** chép hashtag (`TamLinh`,
  `#Shorts`), không viết dính chữ hay bỏ dấu. Extension không lấy thẻ từ `hashtags`; thiếu `tags` thì ô Thẻ để trống.
- `publish_at` *(tuỳ chọn)*: giờ công khai khi người dùng chọn **Lên lịch** trong thanh bên, dạng `YYYY-MM-DD HH:mm`
  theo giờ máy, mốc 15 phút, ở tương lai. Chỉ ghi khi người dùng đưa lịch cụ thể; nếu họ chỉ nói "mỗi ngày 1 video"
  thì không cần, vì thanh bên tự chia lịch theo giờ bắt đầu + khoảng cách.
- `fb_description` *(tuỳ chọn)*: mô tả riêng cho Facebook. Nếu bỏ trống, Facebook dùng title (bỏ hashtag)
  và description (bỏ `#shorts`).
- `fb_product_link` *(tuỳ chọn)*: link affiliate (hoặc mảng link) để extension gắn vào mục **Thêm sản phẩm** của Reel
  Facebook khi đăng từng video. Chỉ ghi khi người dùng đưa link; **không bao giờ tự bịa hay đoán link**.
- `source` *(do script ghi)*: đường dẫn file gốc, để chạy lại không thêm trùng. Giữ nguyên, không xoá.
- Thứ tự trong mảng chính là thứ tự đăng.

### 7. Kiểm tra (bắt buộc trước khi báo xong)
```bash
node scripts/validate.mjs "<thư-mục-video>/upload-ready"
```
Sửa cho tới khi hết lỗi `✗`. Các cảnh báo `⚠` thì báo lại cho người dùng.

### 8. Hướng dẫn người dùng đăng
1. Mở tab `studio.youtube.com` (hoặc `facebook.com`) và đăng nhập đúng kênh hoặc Page.
2. Trong thanh bên bấm **Chọn thư mục** và chọn **`upload-ready`** (không phải thư mục gốc). Đưa họ đường dẫn đầy đủ.
3. Lần đầu nên đăng thử 1 video (nút ⬆ trên thẻ video), kiểm tra rồi mới bấm **Đăng hàng loạt**.
4. Khuyên họ để chế độ **Không công khai**, đăng ít video mỗi lần (5–10) và giữ khoảng nghỉ mặc định.

### 9. Lần sau có thêm video
Người dùng bỏ video mới vào thư mục gốc như thường lệ. Chạy lại `prepare-folder.mjs` (chỉ thêm video mới),
viết tiêu đề cho **các mục mới**, chạy `validate.mjs`. Trong extension, bấm vào thanh bên là danh sách cập nhật;
video đã đăng vẫn được nhớ.

## Khi có lỗi: YouTube hoặc Facebook đổi giao diện

1. Nhờ người dùng mở đúng trang đang lỗi, bấm **Copy thông tin trang (gửi AI khi lỗi)** ở chân thanh bên,
   dán cho bạn kèm mô tả bước bị kẹt.
2. Đọc đoạn đó (danh sách nút, `id`, `name`, `aria-label`, chữ hiển thị) và sửa:
   - YouTube: `SEL`, `NAV`, `UPLOAD_LABELS`, `CREATE_LABELS` trong `extension/content.js`.
   - Facebook: `NEXT`, `PUBLISH`, `PRODUCT_LABELS`, `CONFIRM` và các hàm tìm ô trong `extension/fb-content.js`.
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
| `scripts/prepare-folder.mjs` | Chuẩn hoá thư mục video lộn xộn thành `upload-ready/` + `videos.json` (không đụng file gốc) |
| `scripts/init-videos-json.mjs` | Tạo khung `videos.json` cho thư mục đã phẳng sẵn (không copy, không đổi tên) |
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
