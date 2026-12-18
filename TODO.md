# Việc chờ làm (chưa sửa — đợi người dùng yêu cầu)

## Lên lịch sai ngày bị lưu thật trên YouTube (ghi 2026-12-18)

**Chuyện đã xảy ra:** Video 31 `31-dong-ho-dung` cần lên lịch 20/12/2026 07:30, nhưng trên YouTube Studio lại "Đã lên lịch" **20/2/2027**.

> 1.1.6: đã bỏ cách bấm ngày trên lịch, thay bằng gõ ngày rồi bấm ra ngoài để đóng lịch (theo ý người dùng), nhưng vẫn lỗi.
> 1.1.7: điền giờ trước → YouTube báo "Hãy chọn thời điểm trong tương lai" (ô ngày còn là hôm nay).
> 1.1.8: gõ ngày → bấm ô giờ → điền giờ: ngày vẫn không nhận (ô ngày giữ 18 thg 12).
> 1.1.9: thêm chuyển focus thật sang ô giờ + Enter có keyCode 13. Người dùng báo: chỉ lỗi video ngày 18, ngày 19 thì được.
> 1.1.10: nghi do giờ "7:00" (thiếu số 0) → Studio coi không hợp lệ; giờ luôn viết "07:00".
> 1.1.11: theo người dùng, ô giờ là danh sách: chọn ngày → bấm ô giờ → chọn mục giờ trong danh sách (gõ chỉ là dự phòng). Chưa chạy thử. Nếu vẫn hỏng: cần xem DOM của ytcp-date-picker (người dùng mở lịch rồi Copy thông tin trang). Hai mục đầu trong "Việc cần làm" vẫn còn.

**Nguyên nhân:**
1. Bản 1.1.2 gõ ngày không được nên bấm thẳng vào lịch. Lịch hiện nhiều tháng cùng lúc, nên nó bấm số 20 của tháng cuối cùng, tức tháng 2/2027. (Bản 1.1.3 đã sửa chỗ chọn tháng, chưa chạy thử.)
2. Extension phát hiện ngày sai và dừng, nhưng **để nguyên ngày sai trong hộp thoại**. Ai bấm "Lên lịch" sau đó (người dùng bấm tay) thì YouTube lưu luôn ngày 20/2/2027. Lỗi gốc ở extension, không phải do người dùng thao tác sai.

**Việc cần làm khi được yêu cầu:**
- Khi đặt ngày hoặc giờ thất bại: trả ô ngày về giá trị ban đầu, hoặc chuyển chế độ về Riêng tư, để bấm "Lên lịch" nhầm không lưu lịch sai.
- Báo lỗi rõ hơn, ví dụ "Ô ngày đang SAI (20 thg 2, 2027), đừng bấm Lên lịch. Hãy sửa tay thành 20 thg 12, 2026 hoặc đóng hộp thoại."
- (Tuỳ chọn) Sau khi lên lịch xong, đọc lại ngày trong danh sách Nội dung để đối chiếu.
- Chạy thử bản 1.1.3 với lịch nhiều tháng. Nếu vẫn sai, xin dòng `Days:` từ **Copy thông tin trang** (mở sẵn lịch trước khi copy).

**Sửa tay video 31:** Studio → Nội dung → video 31 → Chế độ hiển thị → đổi ngày thành 20/12/2026 07:30.
