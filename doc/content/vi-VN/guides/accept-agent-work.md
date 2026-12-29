---
title: Nghiệm thu kết quả của agent
metaDescription: "Lấy ví dụ bổ sung ngày cần nhận trên yêu cầu cấp thiết bị để tự chạy kiểm thử cùng dữ liệu hiện có, và trả lại yêu cầu sửa đổi kèm các bước tái hiện cùng kết quả kỳ vọng khi phát hiện sai sót."
deprecated: true
---

Chương này bổ sung trường "ngày cần nhận" vào yêu cầu cấp thiết bị, qua đó đi trọn quy trình nghiệm thu và trả lại công việc cho agent chỉnh sửa.

## 1. Gửi yêu cầu

```prompt
Thêm một trường tùy chọn "ngày cần nhận" vào yêu cầu cấp thiết bị. Ngày này không được sớm hơn hôm nay và phải hiển thị ở cả danh sách lẫn trang chi tiết. Các yêu cầu đã gửi trước đó giữ nguyên để trống.
```

## 2. Tự chạy kịch bản nghiệp vụ

Đăng nhập bằng tài khoản Alice rồi mở **Device requests**:

![Các yêu cầu cũ hiển thị năm 1970, còn yêu cầu mới bị thừa thêm giờ](https://static-docs.nocobase.com/20261030-itam-lite-accept-needed-by-wrong.webp)

Có hai vấn đề:

- Các yêu cầu cũ đã gửi ở hai chương Yêu cầu cấp thiết bị và phê duyệt và Vai trò và phân quyền vốn không có ngày cần nhận, nhưng lại hiển thị `Jan 1, 1970, 7:30 AM`.
- Yêu cầu mới lại hiển thị `Nov 6, 2026, 8:00 AM`, thừa thêm phần giờ phía sau ngày.

Khi nghiệm thu, hãy dùng chính dữ liệu hiện có và đi qua công việc hằng ngày của từng vai trò. Khi một kịch bản đã ổn định, bạn có thể yêu cầu agent chuyển nó thành bài kiểm thử trình duyệt tự động; xem [Kiểm thử](../develop/app/testing.md).

## 3. Trả lại yêu cầu sửa đổi

Hãy trả lại công việc khi một tiêu chí nghiệm thu chưa đạt, dữ liệu cũ bị hiển thị hoặc xử lý sai, hay phân quyền không đúng. Luôn nêu rõ các bước tái hiện cùng kết quả kỳ vọng:

```prompt
Trường ngày cần nhận đang hiển thị sai:
1. Trong mục Device requests của Alice, các yêu cầu cũ không có ngày lại hiển thị Jan 1, 1970, 7:30 AM; đáng ra phải hiển thị "—".
2. Một yêu cầu chọn ngày 6 tháng 11 lại hiển thị Nov 6, 2026, 8:00 AM; đáng ra chỉ hiển thị phần ngày.
Hãy sửa cả ở danh sách lẫn trang chi tiết. Sau khi sửa xong, kiểm tra lại bằng tài khoản Alice và đính kèm ảnh chụp màn hình.
```

Agent đã bổ sung một hàm định dạng chỉ hiển thị phần ngày và hiển thị "—" khi không có giá trị, đồng thời đổi kiểu dữ liệu sang cho phép null; các bài kiểm thử mới đều vượt qua trên ba múi giờ: UTC, Los Angeles và Thượng Hải. Kiểm tra lại một lần nữa:

![Các yêu cầu cũ hiển thị "—", còn yêu cầu mới chỉ hiển thị phần ngày](https://static-docs.nocobase.com/20261030-itam-lite-accept-needed-by-fixed.webp)

Thử chọn ngày hôm qua rồi bấm gửi lại: dòng thông báo `Choose today or a later date.` xuất hiện ngay cạnh trường ngày. Đăng nhập bằng tài khoản Ben, ngày cần nhận trong yêu cầu của Alice cũng hiển thị đầy đủ trên danh sách.

**Tiêu chí hoàn thành**: ngày cần nhận của yêu cầu mới chỉ hiển thị phần ngày trên cả danh sách và trang chi tiết, còn yêu cầu cũ hiển thị "—"; ngày sớm hơn hôm nay không thể gửi được và có thông báo ngay cạnh ô nhập; Ben có thể nhìn thấy ngày này; toàn bộ bài kiểm thử đều đạt.
