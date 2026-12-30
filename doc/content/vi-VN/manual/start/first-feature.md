---
title: Xây dựng tính năng nghiệp vụ đầu tiên
metaDescription: Mô tả mô-đun Đơn bán hàng bằng ngôn ngữ tự nhiên cho coding agent, sau đó kiểm chứng giao diện, lược đồ cơ sở dữ liệu, phân quyền theo vai trò và thông báo ngay trên ứng dụng đang chạy.
---

Khi ứng dụng đã khởi chạy, hãy mở coding agent trong thư mục dự án và mô tả tính năng đầu tiên bằng ngôn ngữ nghiệp vụ thông thường. Ví dụ dưới đây dùng mô-đun **Đơn bán hàng** để minh họa trọn vẹn vòng lặp từ lúc đặt yêu cầu đến khi kiểm chứng.

## Đặt yêu cầu và xây dựng

### Mô tả quy tắc nghiệp vụ và rà soát kế hoạch

Tập trung vào **ai là người sử dụng tính năng, cần theo dõi dữ liệu gì và áp dụng những quy tắc phân quyền hay thông báo nào**. Bạn không cần chỉ định tên bảng cơ sở dữ liệu, đường dẫn API hay tên plugin tích hợp sẵn. Hãy yêu cầu agent trình bày kế hoạch trước:

```prompt
Xây dựng tính năng Đơn bán hàng (Sales Orders):
- Mỗi đơn hàng theo dõi mã đơn, khách hàng, giá trị đơn hàng, tỷ lệ chiết khấu, trạng thái (Nháp, Chờ phê duyệt, Đã phê duyệt, Đã giao hàng, Hoàn tất), nhân viên kinh doanh, chi nhánh và ngày đặt hàng.
- Hỗ trợ các thẻ lọc theo trạng thái, tìm kiếm theo mã đơn hoặc khách hàng và lọc theo chi nhánh.
- Nhân viên kinh doanh được tạo đơn hàng và chỉ được xem hoặc sửa đơn của chính mình; trưởng phòng kinh doanh xem được tất cả đơn hàng và có quyền phê duyệt (đánh dấu thao tác phê duyệt là nhạy cảm).
- Khi có kết quả phê duyệt, gửi thông báo trong ứng dụng tới nhân viên kinh doanh phụ trách đơn đó.

Hãy chia sẻ kế hoạch thiết kế trước và chờ tôi xác nhận rồi mới viết code.
```

### Để coding agent triển khai

Rà soát lại các trường dữ liệu, phạm vi dữ liệu theo vai trò và lớp bảo vệ thao tác nhạy cảm mà agent đề xuất, sau đó xác nhận. Agent sẽ đọc `AGENTS.md` và bộ Skills của dự án để sinh migration, API, trang giao diện, quy tắc phân quyền, kết nối thông báo và bài kiểm thử — tự động tái sử dụng khung giao diện, xác thực, phân quyền và hộp thư đến có sẵn của NocoBase.

## Kiểm chứng trên ứng dụng đang chạy

Luôn tự kiểm tra trực tiếp trên trình duyệt thay vì chỉ dựa vào bản tóm tắt của agent:

### Kiểm tra trang nghiệp vụ và lược đồ cơ sở dữ liệu

1. Tải lại ứng dụng và mở **Orders** từ menu bên trái. Kiểm tra bảng dữ liệu, các thẻ trạng thái, tìm kiếm, bộ lọc chi nhánh và luồng **New order**.

![Trang Orders được gắn vào menu chính với các thẻ trạng thái, thanh tìm kiếm, bộ lọc chi nhánh và nút New order](https://static-docs.nocobase.com/v3/manual/start/first-feature-orders-v2.webp)

2. Mở **System settings › Database**, chọn bảng `orders`, và xác nhận khóa chính, chỉ mục duy nhất cho mã đơn hàng, các giá trị mặc định (`draft`, `0`) cùng kiểu dữ liệu của từng trường khớp với kế hoạch.

![Kiểm tra định nghĩa logic của bảng orders, khóa chính, chỉ mục duy nhất và giá trị mặc định trong trình duyệt Database](https://static-docs.nocobase.com/v3/manual/start/first-feature-db-v2.webp)

### Kiểm tra vai trò và phạm vi dữ liệu theo từng dòng

Mở **System settings › Roles & permissions** và chọn vai trò nhân viên kinh doanh (`sales_rep`):

- Tại thẻ **Page access**, xác nhận **Orders** được phép truy cập còn các mục cài đặt quản trị vẫn tắt.
- Tại thẻ **Business operations**, kiểm tra **Orders › View** có phạm vi là **Records I Own**, **Edit** đặt là **Same as view**, còn **Approve** được gắn nhãn **Sensitive** và không được chọn.

![Kiểm tra các thao tác của Orders và phạm vi Records I Own cho vai trò sales_rep trong mục Business operations](https://static-docs.nocobase.com/v3/manual/start/first-feature-roles-v2.webp)

Đăng nhập bằng một tài khoản nhân viên kinh doanh thực tế để xác nhận mục **System settings** đã ẩn, danh sách chỉ hiển thị đơn hàng của chính họ và họ không thể phê duyệt hay mở đơn hàng của người khác.

### Xác nhận thông báo tích hợp sẵn

Mở **System settings › Notifications › Notification templates** để kiểm tra mẫu thông báo mới đã được đăng ký tự động. Thực hiện một thao tác phê duyệt, sau đó đăng nhập bằng tài khoản nhân viên kinh doanh và kiểm tra mục **Inbox** trên thanh trên cùng để xác nhận thông báo gửi tới kèm liên kết hoạt động đúng.

## Bước tiếp theo

- Tìm hiểu cách lặp và cải tiến với bản mẫu HTML, phản hồi cụ thể và rà soát chéo giữa nhiều model: [Phát triển liên tục và cộng tác](../agent/workflow.md)
- Xem cách kiểm tra mức độ tái sử dụng năng lực có sẵn và tùy chỉnh trang tiêu chuẩn cục bộ: [Tái sử dụng và tùy chỉnh năng lực tích hợp sẵn](../agent/built-in-capabilities.md)
- Lưu lại các mẫu yêu cầu dùng lại được: [Các prompt thường dùng](../agent/prompts.md)
