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
| `extension/content.js` | Chạy trong YouTube Studio: mở hộp thoại, gắn file, điền, Tiếp → Không công khai → Lưu |
| `extension/background.js` | Mở thanh bên khi bấm biểu tượng |
| `make_metadata.py` | Sinh tiêu đề `<tiêu đề> \| Tâm Linh Dân Gian #hashtag` và mô tả |
