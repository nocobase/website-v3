---
title: "Dữ liệu mẫu"
description: "Trải nghiệm NocoITAM với dữ liệu của một công ty giả định được nạp sẵn ở lần khởi chạy đầu tiên, và đăng nhập bằng các tài khoản mẫu để xem quyền hạn của từng vai trò."
---

Dữ liệu mẫu sẽ nạp vào NocoITAM toàn bộ tài sản CNTT của một công ty giả định để bạn trải nghiệm mọi trang chức năng trước khi nhập dữ liệu thực tế của mình.

## Nạp dữ liệu mẫu

Dữ liệu mẫu được nạp thông qua cơ chế sample data của NocoBase, mỗi hệ thống chỉ thực hiện một lần:

- **Ở lần khởi chạy đầu tiên**: khởi chạy với `APP_SAMPLE_DATA=true`, hoặc đặt `app.sampleData: true` trong `config.yml`.

  ```bash
  APP_SAMPLE_DATA=true pnpm dev
  ```

  Các lần khởi chạy sau sẽ không nạp lại nữa.
- **Nạp sau trong môi trường phát triển**: trên hệ thống đã khởi chạy trước đó, chạy lệnh `pnpm nocobase db sample`.

Ngôn ngữ của dữ liệu mẫu tuân theo ngôn ngữ mặc định của hệ thống: hệ thống đặt mặc định là tiếng Trung (Giản thể hoặc Phồn thể) sẽ nhận dữ liệu tiếng Trung Giản thể, còn mọi hệ thống khác sẽ nhận dữ liệu tiếng Anh. Mặc định hệ thống dùng tiếng Anh; để nạp dữ liệu tiếng Trung Giản thể, trước tiên hãy đặt `i18n.defaultLocale: zh-CN` trong `config.yml`, hoặc thêm `APP_DEFAULT_LOCALE=zh-CN` trước lệnh khởi chạy.

Bộ dữ liệu mẫu bao gồm:

- một công ty khoảng 40 nhân sự với văn phòng tại Thượng Hải và Tokyo;
- thiết bị, phụ kiện, vật tư tiêu hao, linh kiện và bản quyền phần mềm (bản quyền vĩnh viễn và thuê bao) kèm nhiều năm lịch sử sử dụng, sửa chữa và kiểm kê;
- đơn mua hàng ở đủ các trạng thái, phiếu sửa chữa với nhiều kết quả khác nhau (một số kèm báo giá từ nhà cung cấp và tư vấn nên sửa hay thay mới từ Asset Steward), đợt kiểm kê và các phiếu thanh lý theo hình thức hủy, tặng, bán hoặc bị từ chối;
- một người nghỉ việc và hai nhân viên mới chuẩn bị nhận việc;
- hai nền tảng Intune và Jamf mẫu để bạn dùng thử trang đối soát MDM mà không cần kết nối nền tảng thật;
- các đề xuất từ Approval assistant và tính năng xử lý chênh lệch MDM, các thiết bị Asset Steward đã chọn sẵn cho nhân viên mới, cùng vài cuộc hội thoại mẫu với Asset Steward.

Bộ dữ liệu này cố ý tạo sẵn một vài tình huống tồn đọng như thiết bị cho mượn quá hạn, bản quyền phần mềm cấp phát vượt mức, chênh lệch kiểm kê và máy tính vẫn chưa thu hồi sau khi người dùng nghỉ việc. Toàn bộ mốc ngày đều tính tương đối theo ngày nạp dữ liệu. Các đề xuất AI trong dữ liệu mẫu được soạn sẵn nên hệ thống không gọi tới model khi nạp dữ liệu. Giá tiền được quy đổi theo cài đặt **Currency**; các cuộc hội thoại mẫu chỉ được thêm vào khi đơn vị tiền tệ đó khớp với ngôn ngữ của dữ liệu mẫu (nhân dân tệ cho tiếng Trung, đô la Mỹ cho tiếng Anh).

Khi nạp dữ liệu mẫu, nếu múi giờ nghiệp vụ vẫn đang ở giá trị ban đầu, hệ thống sẽ tự đặt sang múi giờ của bộ dữ liệu mẫu: Thượng Hải cho tiếng Trung và miền Đông Hoa Kỳ cho tiếng Anh.

## Tài khoản mẫu

Tài khoản quản trị viên có tên đăng nhập là `nocobase` và mật khẩu `admin123`. Khi cài đặt bằng Docker, tài khoản quản trị viên là `admin` kèm mật khẩu hiển thị ở cuối quá trình cài đặt. Trong dữ liệu mẫu, tài khoản này cũng giữ vai trò IT Asset Manager và phụ trách một số đơn mua hàng, phiếu sửa chữa, thanh lý và kiểm kê, nên trang Workbench của tài khoản này cũng có sẵn công việc để trải nghiệm.

Dữ liệu mẫu còn tạo sẵn các tài khoản CNTT sau. Mật khẩu của mỗi tài khoản là tên đăng nhập cộng thêm `123`.

| Ngôn ngữ | IT Asset Manager | IT Support | Người nghỉ việc (đã khóa đăng nhập) |
| --- | --- | --- | --- |
| Tiếng Trung | `sunqiang` (孙强), `wujing` (吴静) | `zhouyu` (周宇) | `chenjie` (陈杰) |
| Tiếng Anh | `daniel` (Daniel Brooks), `emily` (Emily Carter) | `ryanm` (Ryan Mitchell) | `markt` (Mark Taylor) |

Hãy đăng nhập bằng tài khoản IT Support để kiểm chứng vai trò này được làm gì và không được làm gì. Các nhân viên khác chỉ là hồ sơ nhân sự trong sổ tài sản và không có tài khoản đăng nhập.

## Dùng cho môi trường thực tế

Dữ liệu mẫu không thể xóa bỏ riêng lẻ. Để đưa vào sử dụng thực tế, hãy khởi chạy NocoITAM trên một cơ sở dữ liệu mới mà không bật `APP_SAMPLE_DATA`; xem [Bắt đầu](get-started.md#install).

[Bản dùng thử trực tuyến](https://solutions.nocobase.com/itam/) sử dụng cùng bộ dữ liệu mẫu này, được tạo bởi plugin Demo Mode của NocoBase. Hệ thống sẽ tự động đăng nhập cho bạn vào một tài khoản mẫu và đặt lại dữ liệu hằng ngày. Trên bản dùng thử trực tuyến, bạn không thể bắt đầu cuộc hội thoại mới với Asset Steward nhưng vẫn có thể đọc các cuộc hội thoại mẫu.
