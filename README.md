# youtube-helper

Chrome extension (Side Panel) giúp đăng video lên YouTube Studio nhanh hơn: chọn video trong thanh bên → extension tự mở hộp thoại tải lên, đưa file vào, điền tiêu đề / mô tả / "Không dành cho trẻ em", và (tùy chọn) lưu ở chế độ **Không công khai**. Có chế độ đăng hàng loạt với thời gian nghỉ ngẫu nhiên giữa các video.

> ⚠️ Tự động thao tác trên giao diện YouTube Studio không nằm trong API chính thức. Hãy đăng ít video mỗi lần, để chế độ Không công khai và tự kiểm tra trước khi công khai.

## Cài đặt

1. Mở `chrome://extensions`, bật **Developer mode**.
2. **Load unpacked** → chọn thư mục `extension/`.
3. Ghim extension, bấm biểu tượng để mở thanh bên.

## Sử dụng

1. Trong thanh bên bấm **Chọn thư mục** → chọn thư mục chứa các file `.mp4`.
2. Mở tab `studio.youtube.com`.
3. Một video: chọn video → **▶ Bắt đầu**.
   Hàng loạt: tích chọn video → **▶▶ Đăng hàng loạt**.
4. Bỏ tích **Tự hoàn thành** nếu muốn tự kiểm tra và bấm Lưu.

## Đăng lên Facebook (Reels)

Chọn tab **Facebook** ở đầu thanh bên. Extension thao tác trên giao diện `facebook.com/reels/create` giống như với YouTube Studio.

1. Mở một tab `facebook.com` và đăng nhập. Muốn đăng lên Page thì chuyển sang trang cá nhân của Page trước.
2. Chọn video rồi bấm **▶ Bắt đầu**. Extension tự mở trang tạo thước phim, gắn file, bấm **Tiếp** và điền mô tả.
3. Nếu tích **Tự bấm Đăng**, extension bấm luôn nút **Đăng** (công khai). Nếu bỏ tích, bạn tự kiểm tra rồi tự bấm Đăng.
4. **Đăng hàng loạt** dùng trang *Bảng điều khiển chuyên nghiệp → Tải lên hàng loạt* (`facebook.com/professional_dashboard/bulk_upload/`):
   - extension mở trang này, gắn tất cả video đã tích **trong một lần**, rồi tìm khung của từng video theo tên file để điền tiêu đề (nếu có ô tiêu đề) và mô tả;
   - **không** tự bấm Đăng / Lên lịch: bạn tự kiểm tra rồi tự bấm trên Facebook;
   - video điền xong được đánh dấu "Đã đăng"; bỏ tích nếu bạn không đăng video đó;
   - nếu điền sai hoặc không điền được, bấm **Copy thông tin trang** trong thanh bên và gửi cho Claude để sửa lại cách tìm ô.
   Tab Facebook phải là tab đang xem khi bấm.

- Mô tả gồm tiêu đề (đã bỏ hashtag) và mô tả, đã bỏ `#shorts`. Muốn viết riêng cho Facebook thì thêm trường `fb_description` vào `videos.json`.
- Trạng thái "đã đăng" được lưu riêng cho YouTube và Facebook.
- Giao diện Facebook dùng class bị mã hóa, nên extension tìm nút theo chữ hiển thị / aria-label (Tiếp/Next, Đăng/Publish/Chia sẻ/Share). Nếu Facebook đổi giao diện, bấm nút **Copy** cạnh "Mô tả Facebook" để dán thủ công.

## Danh sách video

Extension đọc `extension/videos.json`:

```json
[{ "slug": "01-ten-video", "file": "01-ten-video.mp4", "title": "…", "description": "…", "hashtags": "…" }]
```

- `make_metadata.py` sinh `extension/videos.json` và `videos.csv` từ kịch bản (`../_work/topics*.json`).
- Có thể nhập file `.json` khác ngay trong thanh bên (**Nhập danh sách .json**).

## Cấu trúc

| File | Vai trò |
|---|---|
| `extension/sidepanel.*` | Giao diện thanh bên, đọc thư mục video, điều phối đăng đơn / hàng loạt |
| `extension/fb-content.js` | Chạy trên facebook.com: gắn file vào trang tạo thước phim, bấm Tiếp, điền mô tả, (tùy chọn) bấm Đăng |
| `extension/content.js` | Chạy trong YouTube Studio: mở hộp thoại, gắn file, điền, Tiếp → Không công khai → Lưu |
| `extension/background.js` | Mở thanh bên khi bấm biểu tượng |
| `make_metadata.py` | Sinh tiêu đề `<tiêu đề> \| Tâm Linh Dân Gian #hashtag` và mô tả |
