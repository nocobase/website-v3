---
title: Yêu cầu cấp thiết bị và phê duyệt
metaDescription: "Nhân viên gửi yêu cầu cấp thiết bị, các yêu cầu cần duyệt được chuyển đến quản lý tài sản, còn hỗ trợ IT thực hiện cấp phát và ghi nhận vào danh mục thiết bị; quy trình và thông báo tái sử dụng các plugin quy trình và thông báo tích hợp sẵn của Core."
deprecated: true
---

Chương này thực hiện bước 2 trong [tài liệu thiết kế](https://github.com/nocobase/docs-examples-v3/blob/main/apps/itam-lite/docs/design.md): nhân viên gửi yêu cầu cấp thiết bị; yêu cầu laptop, điện thoại và yêu cầu từ người đã sử dụng đủ hạn mức thiết bị sẽ chuyển đến quản lý tài sản phê duyệt; sau đó hỗ trợ IT cấp phát thiết bị và danh mục thiết bị tự động ghi nhận người đang sử dụng.

## 1. Gửi yêu cầu

```prompt
Thực hiện bước 2 của docs/design.md: yêu cầu cấp thiết bị và phê duyệt. Gửi thông báo cho những người liên quan ở mỗi bước; quản trị viên có thể điều chỉnh loại thiết bị nào cần phê duyệt và giới hạn số thiết bị trên mỗi người.
Tạo sẵn các vai trò Nhân viên, Hỗ trợ IT và Quản lý tài sản ngay bây giờ; quy định ai xem được bản ghi nào sẽ thực hiện ở bước 3.
```

Những gì agent đã xây dựng:

| Thành phần | Năng lực Core được sử dụng |
| --- | --- |
| Quy trình yêu cầu: Bản nháp → Chờ phê duyệt / Sẵn sàng cấp phát → Đã cấp phát, cùng Đã từ chối và Đã rút lại | Quy trình (`@nocobase/lifecycle`): trạng thái chỉ chuyển đổi theo đúng các bước chuyển đã khai báo, mọi bước đều ghi nhận ai thực hiện và vào lúc nào, đồng thời trang mở cũ không thể ghi đè quyết định của người khác |
| Quy tắc phê duyệt: các loại thiết bị cần phê duyệt và giới hạn số thiết bị mỗi người | Tham số quy trình, do quản trị viên điều chỉnh tại **System settings › Workflow management** và được đọc mỗi khi một yêu cầu được gửi lên |
| Thông báo trong ứng dụng: cần phê duyệt, sẵn sàng cấp phát, đã phê duyệt, đã từ chối, đã cấp phát | Các plugin thông báo và tin nhắn trong ứng dụng; được gửi dưới dạng hành động tiếp nối của quy trình và tự động thử lại nếu thất bại |
| Các vai trò Nhân viên, Hỗ trợ IT và Quản lý tài sản | Plugin phân quyền: mỗi thao tác là một quyền nghiệp vụ riêng biệt |
| Trang **Device requests**, mục **Inbox** trên thanh bên và trang **Workflow management** | Sơ đồ quy trình và các thành phần quản lý quy trình tích hợp sẵn trong template |

Để xem danh sách đầy đủ các năng lực, xem [NocoBase Core](../core/using-plugins/overview.md); để tra cứu gói cung cấp quy trình, xem [Danh mục gói Core và công cụ](../core/reference/packages.md); về thông báo, xem [Thông báo](../core/using-plugins/notifications/notification.md). Nếu bạn cần phê duyệt nhiều cấp, đồng ký hoặc ủy quyền, hãy sử dụng [Phê duyệt](../manual/foundation/approvals/overview.md).

## 2. Chuẩn bị ba tài khoản

```prompt
Tạo ba người dùng kiểm thử: Alice Wang là Nhân viên, Ben Zhou là Hỗ trợ IT và Cathy Liu là Quản lý tài sản. Cho tôi biết tên đăng nhập và mật khẩu của họ.
```

Agent tạo ra ba tài khoản sau:

| Người dùng | Vai trò |
| --- | --- |
| Alice Wang | Nhân viên |
| Ben Zhou | Hỗ trợ IT |
| Cathy Liu | Quản lý tài sản |

## 3. Chạy thử toàn bộ quy trình

Đăng nhập từng tài khoản trên các trình duyệt khác nhau (hoặc cửa sổ ẩn danh):

1. **Alice** mở **Device requests › New request**, chọn laptop, ghi lý do sử dụng rồi gửi. Yêu cầu chuyển sang trạng thái **Pending approval** (Chờ phê duyệt). Tiếp theo, Alice gửi một yêu cầu màn hình; yêu cầu này chuyển thẳng sang **Ready to issue** (Sẵn sàng cấp phát).

   ![Gửi yêu cầu cấp thiết bị](https://static-docs.nocobase.com/20261030-itam-lite-requests-new-request.webp)

2. **Cathy** mở **Inbox**, nhấp vào thông báo để mở yêu cầu rồi nhấp **Approve**.

   ![Quản lý tài sản nhận được thông báo trong ứng dụng về yêu cầu cần phê duyệt](https://static-docs.nocobase.com/20261030-itam-lite-requests-inbox-approval.webp)

3. **Ben** mở thông báo sẵn sàng cấp phát trong **Inbox**, nhấp **Issue** rồi chọn một chiếc laptop đang có trong kho.

   ![Hỗ trợ IT chọn một thiết bị để cấp phát](https://static-docs.nocobase.com/20261030-itam-lite-requests-issue-device.webp)

4. Mở **Devices**: chiếc laptop đó giờ đã ở trạng thái **In use** (Đang sử dụng) và được gán cho Alice. Alice cũng nhận được thông báo trong ứng dụng báo thiết bị đã được cấp phát.

## 4. Điều chỉnh quy tắc phê duyệt

Quản trị viên mở **System settings › Workflow management** và nhấp vào **Device requests**: bên trái là sơ đồ quy trình, bên phải là các quy tắc phê duyệt. Sau khi tích chọn thêm máy tính để bàn rồi lưu lại, các yêu cầu máy tính để bàn mới sẽ chuyển sang Chờ phê duyệt; những yêu cầu đã gửi trước đó không bị ảnh hưởng.

![Định nghĩa quy trình và các quy tắc phê duyệt](https://static-docs.nocobase.com/20261030-itam-lite-requests-workflow-definition.webp)

Thẻ **Executions** ghi nhận một mục riêng cho từng yêu cầu, hiển thị đầy đủ các bước đã đi qua, ai là người thực hiện và từng thông báo trong ứng dụng đã được gửi thành công hay chưa.

![Bản ghi thực thi của một yêu cầu](https://static-docs.nocobase.com/20261030-itam-lite-requests-workflow-execution.webp)

**Tiêu chí hoàn thành**: sau khi quản lý tài sản phê duyệt yêu cầu laptop và hỗ trợ IT cấp phát, thiết bị trong danh mục chuyển sang Đang sử dụng và được gán cho người yêu cầu; yêu cầu màn hình đi thẳng sang Sẵn sàng cấp phát; Cathy, Ben và Alice đều nhận đúng thông báo trong ứng dụng tương ứng; **Workflow management** hiển thị sơ đồ quy trình, quy tắc phê duyệt và lịch sử thực thi.
