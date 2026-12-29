---
title: Dữ liệu mẫu
description: Thêm dữ liệu của hai sản phẩm giả định trong lần khởi chạy đầu tiên để dùng thử NocoReach, và đăng nhập bằng các tài khoản mẫu có vai trò khác nhau.
---

Dữ liệu mẫu đưa vào NocoReach công việc tăng trưởng của hai sản phẩm giả định, nên bạn có thể dùng thử mọi trang, gồm nhận định, cơ hội, tác vụ, từ khóa và thảo luận cộng đồng, trước khi kết nối dữ liệu của mình.

## Thêm dữ liệu mẫu

Mỗi hệ thống chỉ thêm dữ liệu mẫu một lần:

- **Trong lần khởi chạy đầu tiên**: thêm `--sample-data` khi cài đặt bằng Docker, hoặc đặt `APP_SAMPLE_DATA=true` khi chạy từ mã nguồn.

  ```bash
  APP_SAMPLE_DATA=true pnpm dev
  ```

- **Về sau, trong quá trình phát triển**: với hệ thống đã chạy, hãy chạy `pnpm nocobase db sample`.

Dữ liệu mẫu theo ngôn ngữ mặc định của hệ thống và không thay đổi sau đó. Dữ liệu có bản tiếng Anh và tiếng Trung giản thể: hệ thống có ngôn ngữ mặc định là tiếng Trung giản thể nhận dữ liệu tiếng Trung, các hệ thống khác nhận dữ liệu tiếng Anh. Ngôn ngữ mặc định là tiếng Anh trừ khi bạn thay đổi.

## Nội dung

Có hai dự án: **Acme**, phần mềm quản lý dự án, và **Acme CRM**, phần mềm quản lý khách hàng. Dữ liệu gồm:

- 16 tháng dữ liệu lưu lượng trang web và tìm kiếm;
- từ khóa, tìm kiếm AI, đối thủ, GitHub, lượt tải xuống và thảo luận cộng đồng;
- phát hiện của phân tích hằng ngày, cùng cơ hội và tác vụ ở các trạng thái khác nhau;
- bài viết và thay đổi trang đang chờ duyệt, và kết quả của các thay đổi đã lên trang;
- bộ nhớ dự án, cơ sở tri thức và thông báo trong hộp thư đến.

Các dự án mẫu không bao giờ gọi dịch vụ bên ngoài, và phân tích hằng ngày bỏ qua chúng. Bạn có thể xem và duyệt các tác vụ, nhưng để agent thực sự thực hiện, hãy kết nối [môi trường thực thi](agents.md#runtimes) của riêng bạn.

## Tài khoản mẫu

Ngoài quản trị viên, dữ liệu mẫu tạo năm thành viên. Mật khẩu của mỗi người là tên người dùng theo sau bởi `123`, ví dụ `grace123`.

| Dữ liệu tiếng Anh | Dữ liệu tiếng Trung | Công việc |
| --- | --- | --- |
| `grace` | `xulan` | Phụ trách tăng trưởng |
| `ethan` | `linyao` | Biên tập viên nội dung |
| `sophie` | `zhouning` | Thành viên |
| `henry` | `hechuan` | Cộng đồng và quan hệ lập trình viên |
| `chloe` | `chencheng` | Chỉ xem |

Hãy đăng nhập bằng các tài khoản khác nhau để so sánh mỗi vai trò xem được và làm được gì.

## Dùng cho công việc thực tế

Dữ liệu mẫu không thể xóa, và mật khẩu của các tài khoản mẫu là công khai. Để sử dụng thực tế, hãy khởi chạy NocoReach với cơ sở dữ liệu mới không có dữ liệu mẫu; xem [Bắt đầu](get-started.md#install).
