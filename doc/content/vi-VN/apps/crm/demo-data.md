---
title: "Dữ liệu mẫu"
description: "Dùng thử NocoCRM với dữ liệu của một đội bán hàng giả định được thêm ngay trong lần khởi chạy đầu tiên và đăng nhập bằng tài khoản nhân viên kinh doanh mẫu."
---

Dữ liệu mẫu nạp sẵn hoạt động của một đội bán hàng giả định vào NocoCRM, giúp bạn trải nghiệm mọi trang trước khi nhập dữ liệu thực tế: khách hàng tiềm năng, cơ hội, công ty, liên hệ, tác vụ, phê duyệt, các cuộc trao đổi qua email và WhatsApp cùng đề xuất của các agent.

## Thêm dữ liệu mẫu

Dữ liệu mẫu được nạp thông qua cơ chế sample data của NocoBase, chỉ thực hiện một lần cho mỗi hệ thống:

- **Trong lần khởi chạy đầu tiên**: khởi chạy với `APP_SAMPLE_DATA=true`, hoặc đặt `app.sampleData: true` trong `config.yml`.

  ```bash
  APP_SAMPLE_DATA=true pnpm dev
  ```

  Các lần khởi chạy sau sẽ không nạp lại dữ liệu mẫu.
- **Sau này, trong môi trường phát triển**: trên hệ thống đã khởi chạy trước đó, chạy lệnh `pnpm nocobase db sample`.

Ngôn ngữ của dữ liệu mẫu tuân theo ngôn ngữ mặc định của hệ thống: hệ thống có ngôn ngữ mặc định là tiếng Trung (Giản thể hoặc Phồn thể) sẽ nạp dữ liệu tiếng Trung Giản thể, còn mọi hệ thống khác sẽ nạp dữ liệu tiếng Anh. Mặc định hệ thống dùng tiếng Anh; để nạp dữ liệu tiếng Trung Giản thể, trước tiên hãy đặt `i18n.defaultLocale: zh-CN` trong `config.yml`, hoặc thêm `APP_DEFAULT_LOCALE=zh-CN` trước lệnh khởi chạy.

Bộ dữ liệu bao gồm:

- khoảng 30 công ty, hơn 60 cơ hội và hơn 40 khách hàng tiềm năng (một vài trong số đó nằm trong kho khách hàng tiềm năng), đi kèm các liên hệ, tác vụ, phê duyệt, dòng thời gian và bình luận tương ứng;
- khoảng 100 cuộc trao đổi email trong các hộp thư mẫu — các hộp thư này không bao giờ gửi email ra bên ngoài bản demo;
- hai số WhatsApp mẫu và gần 60 cuộc hội thoại;
- dữ liệu hoạt động của các agent trong vòng một tháng, cùng các đề xuất đang chờ xử lý trong To decide;
- một bộ trường tùy chỉnh trên công ty và liên hệ đã điền sẵn giá trị nhưng đang ở trạng thái tắt, nên chúng sẽ xuất hiện ngay khi bạn bật lên;
- bốn cuộc hội thoại đã hoàn tất với Sales Expert.

Việc nạp dữ liệu mẫu cũng thiết lập đơn vị tiền tệ, múi giờ, ngôn ngữ làm việc của AI và hướng dẫn nghiệp vụ, nhưng chỉ áp dụng với các mục vẫn đang ở giá trị mặc định. Quá trình này cũng bật tùy chọn **Stalled leads return to the lead pool**.

## Tài khoản mẫu

Tài khoản quản trị viên có tên đăng nhập là `nocobase` và mật khẩu là `admin123`. Khi cài đặt bằng Docker, tên đăng nhập quản trị viên là `admin` kèm mật khẩu hiển thị ở bước cuối của trình cài đặt. Trong bộ dữ liệu mẫu, tài khoản này cũng đồng thời là quản lý kinh doanh.

Dữ liệu mẫu còn tạo thêm bốn nhân viên kinh doanh. Mật khẩu của từng tài khoản là tên đăng nhập ghép thêm `123`.

| Ngôn ngữ | Quản lý kinh doanh | Nhân viên kinh doanh |
| --- | --- | --- |
| Tiếng Anh | `daniel`, `emily` | `sophie`, `oliver` |
| Tiếng Trung | `liming`, `zhaomin` | `wangxiaofang`, `chenxiaohao` |

Mỗi tài khoản đều có một hộp thư mẫu (`<username>@demo.example`). Hãy đăng nhập bằng tài khoản nhân viên kinh doanh để xem phạm vi thao tác của vai trò đó.

## Sử dụng cho môi trường thực tế

Không thể gỡ bỏ dữ liệu mẫu sau khi đã nạp. Để sử dụng thực tế, hãy khởi chạy NocoCRM trên một cơ sở dữ liệu mới mà không bật `APP_SAMPLE_DATA`; xem [Bắt đầu](get-started.md#install).

[Bản demo trực tuyến](https://solutions.nocobase.com/crm/) sử dụng cùng bộ dữ liệu mẫu này, được tạo bởi plugin Demo Mode của NocoBase và tự động đặt lại mỗi ngày.
