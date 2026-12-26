---
title: "Dữ liệu mẫu"
description: "Dùng thử NocoSupport với dữ liệu của đội hỗ trợ thuộc một công ty phần mềm giả định, được thêm ngay trong lần khởi chạy đầu tiên, và dùng các tài khoản demo để trải nghiệm hệ thống dưới góc nhìn của nhân viên hỗ trợ, Supervisor và khách hàng."
---

Dữ liệu mẫu lấp đầy NocoSupport bằng hoạt động của đội hỗ trợ thuộc một công ty phần mềm giả định, giúp bạn trải nghiệm mọi trang và mọi năng lực Agent trước khi kết nối các kênh và khách hàng thật của mình.

## Thêm dữ liệu mẫu

Dữ liệu mẫu được nạp thông qua cơ chế sample data của NocoBase, mỗi hệ thống chỉ thêm một lần:

- **Thêm ngay trong lần khởi chạy đầu tiên**: khởi chạy với `APP_SAMPLE_DATA=true`, hoặc đặt `app.sampleData: true` trong `config.yml`.

  ```bash
  APP_SAMPLE_DATA=true pnpm dev
  ```

  Các lần khởi chạy sau sẽ không thêm lại nữa.
- **Thêm sau đó trong môi trường phát triển**: với hệ thống đã khởi chạy trước đó, chạy lệnh `pnpm nocobase db sample`.

Ngôn ngữ của dữ liệu mẫu đi theo ngôn ngữ mặc định của hệ thống: dữ liệu tiếng Trung giản thể khi ngôn ngữ mặc định là tiếng Trung, và dữ liệu tiếng Anh trong các trường hợp còn lại. Hệ thống mặc định dùng tiếng Anh; để thêm dữ liệu tiếng Trung giản thể, trước tiên hãy đặt `i18n.defaultLocale: zh-CN` trong `config.yml`, hoặc đặt `APP_DEFAULT_LOCALE=zh-CN` trước lệnh khởi chạy. Khi dữ liệu được thêm vào, ngôn ngữ làm việc của Agent cũng sẽ tự động đặt theo ngôn ngữ của dữ liệu mẫu.

## Bộ dữ liệu bao gồm những gì

Bối cảnh xoay quanh **Perchwood** (栖木 trong bộ dữ liệu tiếng Trung giản thể), một nhà cung cấp phần mềm giả định có đội hỗ trợ phục vụ các khách hàng doanh nghiệp sử dụng **Perchwood ERP**:

- **15 công ty khách hàng** và 42 liên hệ thuộc nhiều ngành nghề khác nhau, bao gồm cả đối tác và nhà phân phối. Dịch vụ họ đã mua trải dài đủ mọi trạng thái: đang hoạt động, sắp hết hạn, đã hết hạn, chưa bắt đầu và chưa mua dịch vụ nào. Phần lớn công ty đều có logo riêng vẽ cho bản demo.
- **99 ticket**, đa số gửi từ cổng khách hàng và phần còn lại đến từ email, Lark / Feishu, Slack, Discord, Teams, dịch vụ khách hàng WeChat, WhatsApp, API và biểu mẫu web, ở đủ mọi trạng thái. Có thêm 10 ticket bằng tiếng Nhật, tiếng Hàn, tiếng Tây Ban Nha, tiếng Đức, tiếng Nga và tiếng Anh.
- Một **đợt tăng đột biến** có chủ đích: số lượng ticket của một công ty trong bảy ngày gần nhất cao gấp sáu lần mức thông thường. Ngoài ra còn có **cùng một lỗi** do ba công ty báo cáo để bạn thử nghiệm tính năng gom nhóm cùng vấn đề và xác định sự cố nổi bật.
- **Tác vụ** liên kết với các issue trên GitHub, Linear, Jira và NocoBase Studio, cùng các **phê duyệt** ở đủ mọi trạng thái.
- Các bài viết trợ giúp trong **kho tri thức**, một số trong đó trả lời chính xác câu hỏi của vài ticket; kèm theo các khoảng trống tri thức và một tuần dữ liệu **Insights hằng tuần**.
- Kết quả của từng năng lực Agent: phân loại, gom nhóm ticket tương tự, ghi chú tìm hiểu, tóm tắt, v.v. đều là bản ghi từ các lượt chạy model thực tế, nên việc nạp dữ liệu mẫu không gọi bất kỳ model nào. Tính năng tự động trả lời được đặt ở chế độ **On trial**.
- Các bản ghi đánh giá và một quy tắc Ticket push đẩy thông báo sang Slack.

### Kết nối demo

Dữ liệu mẫu tạo sẵn một **kết nối demo** cho mỗi kênh email, Lark / Feishu, Slack, Discord, Teams, WhatsApp và dịch vụ khách hàng WeChat, cũng như cho GitHub, Linear, Jira và NocoBase Studio (chỉ tạo khi hệ thống chưa có kết nối thuộc loại đó). Các kết nối này chỉ phản hồi cục bộ và không bao giờ gửi dữ liệu tới các nền tảng thật. Hộp thư hỗ trợ là `support@perchwood.demo.example`, và trang cài đặt của nó ghi rõ đây là hộp thư demo, không gửi hay nhận email thật.

## Tài khoản demo

Tài khoản quản trị viên có tên đăng nhập là `nocobase` và mật khẩu là `admin123`. Khi cài đặt bằng Docker, quản trị viên là `admin` với mật khẩu hiển thị ở cuối quá trình cài đặt. Trong bộ dữ liệu mẫu, tài khoản này cũng đóng vai trò Supervisor và đang phụ trách một số ticket cùng tác vụ.

Dữ liệu mẫu cũng tạo sẵn các tài khoản cho đội hỗ trợ:

| Ngôn ngữ | Supervisor | Nhân viên hỗ trợ |
| --- | --- | --- |
| Tiếng Trung | `shenjiayi` (沈嘉怡) | `limingxuan` (李明轩), `wangsiqi` (王思琪) |
| Tiếng Anh | `sarahmitchell` | `danielbrooks`, `oliviagrant` |

Các liên hệ khách hàng cũng có tài khoản [cổng khách hàng](customer-portal.md) với địa chỉ email dạng `<name>@<company>.demo.example`, bạn có thể xem trong trang chi tiết của từng liên hệ. Mật khẩu của mọi tài khoản demo là phần trước ký tự `@` của email ghép thêm `123`, ví dụ `sarahmitchell123` hoặc `shenjiayi123`.

Hãy đăng nhập bằng tài khoản nhân viên hỗ trợ để xem vai trò đó được làm và không được làm gì, và mở `/portal` bằng tài khoản khách hàng để trải nghiệm cổng khách hàng giống như khách hàng thấy.

## Sử dụng cho môi trường thật

Không thể xóa dữ liệu mẫu sau khi đã nạp. Để sử dụng cho môi trường thật, hãy khởi chạy NocoSupport trên một cơ sở dữ liệu mới mà không đặt `APP_SAMPLE_DATA`; xem [Bắt đầu](get-started.md#install).

Bản [demo trực tuyến](https://solutions.nocobase.com/support/) sử dụng chính bộ dữ liệu mẫu này, được tạo bởi plugin chế độ demo của NocoBase. Khi mở trang, bạn sẽ tự động đăng nhập bằng một tài khoản demo, có thể chuyển đổi tài khoản ngay trên thanh trên cùng; dữ liệu ở chế độ chỉ đọc và tự động đặt lại mỗi ngày. Trong bản demo trực tuyến, Agent dùng model mô phỏng nên không bao giờ gọi model thật hay gửi email thật.
