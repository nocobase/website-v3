---
title: Câu hỏi thường gặp
description: Những câu hỏi thường gặp của người đề xuất, người xử lý và quản trị viên phê duyệt cùng hướng xử lý.
---

## Người đề xuất và người xử lý

### Không thấy một quy trình phê duyệt trong Start an approval

Quy trình đó chưa được bật, hoặc tài khoản của bạn không nằm trong phạm vi người được phép khởi tạo. Hãy liên hệ quản trị viên phê duyệt.

### Bản nháp báo quy trình phê duyệt đã được cập nhật

Quy trình phê duyệt hiện đã chuyển sang phiên bản mới. Hãy điền bổ sung các thông tin mới theo hướng dẫn trên màn hình; những nội dung cũ được liệt kê trong thông báo sẽ không được gửi đi.

### Nếu bản ghi nghiệp vụ liên kết thay đổi sau này, các yêu cầu trước đó có đổi theo không?

Không. Tại thời điểm gửi, yêu cầu sẽ lưu lại bản chụp nội dung của bản ghi được chọn, và người xử lý luôn xem bản chụp này. Việc chỉnh sửa bản ghi nghiệp vụ sau đó không làm thay đổi các yêu cầu đã gửi.

### Vì sao tôi không rút lại được yêu cầu?

Có thể quy trình không cho phép rút lại, hoặc đã có người xử lý yêu cầu; thao tác chuyển tiếp và thêm người ký cũng được tính là đã xử lý. Di chuột lên nút rút lại để xem lý do cụ thể. Về quy tắc chi tiết, xem [Rút lại hoặc hủy yêu cầu](center.md#withdraw-or-cancel).

### Nút nhắc duyệt không nhấn được

Tính năng nhắc duyệt đi kèm bản Pro. Mỗi yêu cầu chỉ được nhắc tối đa một lần mỗi giờ, và không thể nhắc sau khi yêu cầu đã kết thúc.

### Hệ thống báo yêu cầu đã thay đổi

Đã có người khác xử lý yêu cầu trước bạn. Hãy tải lại trang và thử lại; phần nhận xét bạn đang nhập vẫn được giữ nguyên.

### Vì sao người khác lại xử lý yêu cầu được giao cho tôi?

Có thể bạn đã thiết lập ủy quyền, hoặc quản trị viên đã gán lại bước này hay thực hiện bàn giao các tác vụ tồn đọng của bạn. Nhật ký hoạt động của yêu cầu sẽ ghi rõ thao tác cụ thể đã diễn ra.

### Không thấy mẫu in của công ty

Có thể yêu cầu chưa ở trạng thái mà mẫu in cho phép, hoặc bạn nằm ngoài phạm vi được phép in. Hãy nhờ quản trị viên phê duyệt kiểm tra [thiết lập in ấn](designer.md#basic-information) trong trình thiết kế.

## Quản trị viên phê duyệt

### Mục Approvals không xuất hiện trong System settings

Vai trò của bạn cần được cấp cả quyền vào trang Approvals lẫn ít nhất một quyền xem. Xem [Phân quyền](manage.md#permissions).

### Bản Community không có nút New approval

Trên Community, [agent cục bộ](design-with-agent.md#local-orchestration-and-review) tạo và chỉnh sửa quy trình phê duyệt trực tiếp trong kho mã nguồn ứng dụng. Để thiết kế ngay trong ứng dụng, hãy [cài đặt Pro](quickstart.md#install-pro-optional).

### Không thấy tùy chọn phòng ban và cấp trên khi chọn người xử lý

Các tùy chọn này thuộc bản Pro và cần bật thêm plugin phòng ban. Xem [Quy tắc chọn người xử lý](designer.md#handler-rules).

### Thiếu bảng dữ liệu khi nhập trường

Hãy nhờ lập trình viên đăng ký bảng đó, đồng thời xác nhận bạn có quyền đọc trên bảng. Các bảng hệ thống như users và files không thể nhập trường.

### Vì sao tôi không sửa được phiên bản này?

Phiên bản này đã từng phát sinh yêu cầu nên mọi chỉnh sửa phải thực hiện trên phiên bản mới. Xem [Trạng thái phiên bản](versions.md#version-states).

### Tôi đã triển khai hoặc nhập phiên bản mới, vì sao yêu cầu mới vẫn chạy theo phiên bản cũ?

Sau khi phiên bản mới có mặt trên môi trường, vẫn cần con người chủ động chuyển sang dùng nó. Ba thao tác dưới đây đảm nhiệm ba việc riêng biệt:

- **Triển khai code / nhập gói phê duyệt**: chỉ tạo phiên bản ứng viên và không ảnh hưởng tới phiên bản đang chạy. Việc nhập gói yêu cầu Pro.
- **Use this version**: con người chuyển phiên bản có hiệu lực; các yêu cầu khởi tạo từ thời điểm đó sẽ chạy theo phiên bản mới.
- **Enable**: cho phép người dùng khởi tạo yêu cầu, không làm thay đổi phiên bản đang chạy.

Hãy rà soát phiên bản ứng viên rồi nhấn **Use this version**. Xem [Chuyển đổi và rollback phiên bản](versions.md#switch-and-roll-back).

### Làm sao kiểm tra trước phạm vi đọc và ghi dữ liệu nghiệp vụ của một phiên bản trước khi dùng?

Hộp thoại xác nhận trên bản Pro liệt kê đầy đủ quyền truy cập dữ liệu được thêm mới hoặc gỡ bỏ. Nếu có mục nào hiển thị dấu hoa thị (`*`), hãy hỏi lập trình viên chính xác dữ liệu nào nằm trong phạm vi đó.

### Sau khi bàn giao tác vụ, người cũ vẫn tiếp tục nhận các yêu cầu phê duyệt mới

[Bàn giao tác vụ](manage.md#task-handover) chỉ chuyển các tác vụ đang tồn đọng. Bạn cần điều chỉnh lại vai trò của người đó; nếu luồng có chỉ định đích danh họ thì hãy [thay thế người đó](designer.md#replace-a-person) trong trình thiết kế.
