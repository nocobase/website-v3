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

Có thể quy trình không cho phép rút lại, hoặc đã có người xử lý yêu cầu; thao tác chuyển tiếp và thêm người ký cũng được tính là đã xử lý. Di chuột lên nút rút lại để xem lý do cụ thể. Về quy tắc chi tiết, xem [Thu hồi hoặc hủy yêu cầu](center.md#thu-hồi-hoặc-hủy-yêu-cầu).

### Nút nhắc duyệt không nhấn được

Tính năng nhắc duyệt đi kèm bản Pro. Mỗi yêu cầu chỉ được nhắc tối đa một lần mỗi giờ, và không thể nhắc sau khi yêu cầu đã kết thúc.

### Hệ thống báo yêu cầu đã thay đổi

Đã có người khác xử lý yêu cầu trước bạn. Hãy tải lại trang và thử lại; phần nhận xét bạn đang nhập vẫn được giữ nguyên.

### Vì sao người khác lại xử lý yêu cầu được giao cho tôi?

Có thể bạn đã thiết lập ủy quyền, hoặc quản trị viên đã gán lại bước này hay thực hiện bàn giao các tác vụ tồn đọng của bạn. Nhật ký hoạt động của yêu cầu sẽ ghi rõ thao tác cụ thể đã diễn ra.

### Không thấy mẫu in của công ty

Có thể yêu cầu chưa ở trạng thái mà mẫu in cho phép, hoặc bạn nằm ngoài phạm vi được phép in. Hãy nhờ quản trị viên phê duyệt kiểm tra [thiết lập in ấn](config.md#thông-tin-cơ-bản) trong trình thiết kế.

## Quản trị viên phê duyệt

### Mục Approvals không xuất hiện trong System settings

Vai trò của bạn cần được cấp cả quyền vào trang Approvals lẫn ít nhất một quyền xem. Xem [Phân quyền](manage.md#phân-quyền).

### Bản Community không có nút New approval

Trên Community, [agent cục bộ](agent.md#cấu-hình-phê-duyệt-bằng-agent-cục-bộ) tạo và chỉnh sửa quy trình phê duyệt trực tiếp trong kho mã nguồn ứng dụng. Để thiết kế ngay trong ứng dụng, hãy [cài đặt Pro](quickstart.md#cài-đặt-pro-tùy-chọn).

### Không thấy tùy chọn phòng ban và cấp trên khi chọn người xử lý

Các tùy chọn này xuất hiện khi đã bật plugin phòng ban, và người đề xuất phải có phòng ban chính. Cấp trên trực tiếp cần plugin phòng ban của bản Enterprise. Ở bản Community, Agent cục bộ thiết lập các quy tắc này trong gói phê duyệt; với bản Pro, bạn còn có thể chọn trong trình thiết kế. Xem [Quy tắc chọn người xử lý](nodes.md#phê-duyệt).

### Thiếu bảng dữ liệu khi nhập trường

Hãy nhờ lập trình viên đăng ký bảng đó, đồng thời xác nhận bạn có quyền đọc trên bảng. Các bảng hệ thống như users và files không thể nhập trường.

### Vì sao tôi không sửa được phiên bản này?

Phiên bản này đã từng phát sinh yêu cầu nên bị đóng băng, bao gồm cả người xử lý. Nhấn **Copy as new version** trên thanh tiêu đề rồi chỉnh sửa trên bản sao (cả Community và Pro đều hỗ trợ sao chép phiên bản đã dùng để điều chỉnh người xử lý); xem [Trạng thái phiên bản](config.md#kiểm-soát-phiên-bản). Việc sửa trực tiếp một phiên bản đang chạy chưa bị đóng băng cũng yêu cầu quyền **Publish approval flows**.

### Tôi đã triển khai hoặc nhập phiên bản mới, vì sao yêu cầu mới vẫn chạy theo phiên bản cũ?

Sau khi phiên bản mới có mặt trên môi trường, vẫn cần con người chủ động chuyển sang dùng nó. Ba thao tác dưới đây đảm nhiệm ba việc riêng biệt:

- **Triển khai code / nhập gói phê duyệt**: chỉ tạo phiên bản ứng viên và không ảnh hưởng tới phiên bản đang chạy. Việc nhập gói yêu cầu Pro.
- **Use this version**: con người chuyển phiên bản có hiệu lực; các yêu cầu khởi tạo từ thời điểm đó sẽ chạy theo phiên bản mới.
- **Enable**: cho phép người dùng khởi tạo yêu cầu, không làm thay đổi phiên bản đang chạy.

Hãy rà soát phiên bản ứng viên rồi nhấn **Use this version**. Xem [Chuyển đổi và rollback phiên bản](config.md#kiểm-soát-phiên-bản).

### Làm sao kiểm tra trước phạm vi đọc và ghi dữ liệu nghiệp vụ của một phiên bản trước khi dùng?

Hộp thoại xác nhận trên bản Pro liệt kê đầy đủ quyền truy cập dữ liệu được thêm mới hoặc gỡ bỏ. Nếu có mục nào hiển thị dấu hoa thị (`*`), hãy hỏi lập trình viên chính xác dữ liệu nào nằm trong phạm vi đó.

### Sau khi bàn giao tác vụ, người cũ vẫn tiếp tục nhận các yêu cầu phê duyệt mới

[Bàn giao tác vụ](manage.md#bàn-giao-tác-vụ) chỉ chuyển các tác vụ đang tồn đọng. Bạn cần điều chỉnh lại vai trò của người đó; nếu luồng có chỉ định đích danh họ thì hãy [thay thế người đó](config.md#thiết-kế-luồng) trong trình thiết kế.

## Khắc phục sự cố cấu hình và khởi động

### `config check` báo `approvals` không phải là mục đã biết

Mục cấu hình phê duyệt chưa được đăng ký (`config set` cũng báo `UNKNOWN_KEY`). Từ thư mục gốc ứng dụng, chạy lại `pnpm nocobase plugin register approvals` (hoặc `pnpm nocobase plugin register approvals approvals-pro` cho bản Pro) để đăng ký mục cấu hình.

### Thay đổi `approvals` trong `config.yml` không có tác dụng

Một biến môi trường `APPROVALS_*` tương ứng (chẳng hạn `APPROVALS_UI_PACKAGES` hoặc `APPROVALS_DIR`) đang được thiết lập trong môi trường và thay thế hoàn toàn giá trị trong `config.yml`. Hãy cập nhật hoặc bỏ đặt biến môi trường đó rồi khởi động lại ứng dụng.

### Khởi động thất bại với lỗi `APPROVALS_… is set but empty`

Biến môi trường được khai báo bằng chuỗi rỗng. Giá trị rỗng không giữ lại thiết lập trong `config.yml`, không quay về mặc định và ngăn ứng dụng khởi động. Hãy bỏ đặt biến đó hoặc cung cấp một giá trị hợp lệ, rồi khởi động lại.

## Các mã lỗi thường gặp

Bảng dưới đây liệt kê các mã lỗi lúc chạy mà bạn có thể gặp trong quá trình sử dụng hằng ngày, quản trị hoặc triển khai. Về mã lỗi khi viết gói phê duyệt, kiểm tra kiểu hook và biên dịch trang biểu mẫu tùy chỉnh, xem [Phát triển › Mã lỗi phát triển và biên dịch](../../../develop/app/approvals/cli.md#mã-lỗi-phát-triển-và-biên-dịch).

| Mã lỗi | Ý nghĩa và cách xử lý |
| --- | --- |
| `NOT_INITIATOR` / `NOT_PARTICIPANT` / `APPROVAL_DISABLED` | Ngoài phạm vi người khởi tạo, không phải người tham gia hay người xem của yêu cầu, hoặc quy trình phê duyệt đang tắt |
| `ACTION_NOT_ALLOWED` / `WITHDRAW_NOT_ALLOWED` / `COMMENT_REQUIRED` / `FIELD_NOT_WRITABLE` | Thao tác bị tắt trên nút, quy tắc thu hồi không cho phép rút lại, thiếu nhận xét bắt buộc, hoặc gửi lên trường chỉ xem/ẩn |
| `URGE_TOO_FREQUENT` / `DOCUMENT_CHANGED` / `APPROVAL_BUSY` | Đã nhắc duyệt trong vòng một giờ gần nhất (Pro), yêu cầu đã bị người khác chỉnh sửa (tải lại và thử lại), hoặc đang có tiến trình nhập/chuyển phiên bản |
| `NO_ASSIGNEE` | Không tìm thấy người xử lý khi chính sách trống người xử lý đặt là báo lỗi; bổ sung thành viên vai trò hoặc người xử lý rồi thử lại |
| `ENV_MISSING` / `ENV_UNUSED` | Một bước thiếu người xử lý trên môi trường này (cần gán trước khi kích hoạt), hoặc tệp nhân sự vẫn còn mục không dùng đến |
| `VERSION_ACTIVE` / `VERSION_FROZEN` | Agent không thể sửa trực tiếp phiên bản đang hoạt động, còn phiên bản đã dùng là bất biến; sao chép thành phiên bản mới trước |
| `HOOK_REJECTED` / `HOOK_FAILED` | Kiểm tra của sự kiện từ chối thao tác, hoặc sự kiện đồng bộ / hàm ngoài gặp lỗi và rollback |
| `CODE_NOT_ALLOWED` / `CONFIRMATION_REQUIRED` / `PERMISSION_DENIED` | Thiếu quyền "Edit approval code" hoặc quyền bắt buộc khác, hoặc agent trực tuyến chạy lệnh cần xác nhận |
| `PARALLEL_INVALID` / `SUBFLOW_INVALID` / `NUMBERING_INVALID` | Có ít hơn hai nhánh phê duyệt song song, quy trình đích hoặc ánh xạ trường của luồng con không hợp lệ, hoặc định dạng số chứng từ không hợp lệ |
| `REFERENCE_NOT_FOUND` / `PEOPLE_NOT_PORTABLE` | Phòng ban hoặc vai trò được tham chiếu không tồn tại trên môi trường này (chặn kích hoạt), hoặc `flow.json` chỉ định đích danh ID người dùng/phòng ban theo môi trường (cảnh báo) |
| `KEY_EXISTS` | Khóa phê duyệt đã được sử dụng; hãy chọn khóa khác |
