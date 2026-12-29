---
title: Vai trò và phân quyền
metaDescription: "Đăng nhập lần lượt bằng cả ba tài khoản và đối chiếu với ma trận phân quyền trong tài liệu thiết kế để nhân viên chỉ thấy dữ liệu của chính mình, các nút thao tác hiển thị đúng theo vai trò và API từ chối mọi yêu cầu vượt quyền tương ứng."
deprecated: true
---

Chương này kiểm tra từng hạng mục theo ma trận phân quyền ở mục 6 của [tài liệu thiết kế](https://github.com/nocobase/docs-examples-v3/blob/main/apps/itam-lite/docs/design.md) bằng cách chuyển đổi qua lại giữa các tài khoản, sau đó yêu cầu agent sửa mọi sai lệch phát hiện được.

## 1. Kiểm tra bằng từng tài khoản

Đăng nhập lần lượt với tài khoản Alice (Nhân viên), Ben (Hỗ trợ IT) và Cathy (Quản lý tài sản), rồi đối chiếu với bảng sau:

| Hạng mục kiểm tra | Kỳ vọng | Thực tế |
| --- | --- | --- |
| Trang **Device requests** của Alice | Chỉ hiển thị các yêu cầu của chính Alice | Alice thấy yêu cầu của tất cả mọi người |
| Trang **Devices** của Alice | Chỉ hiển thị các thiết bị được gán cho Alice | Alice thấy toàn bộ thiết bị |
| Ben mở một yêu cầu đang chờ phê duyệt | Không có nút **Approve** hay **Reject** | Vẫn hiển thị nút **Approve**; nhấp vào thì hệ thống báo Ben không có quyền |
| Cathy mở một yêu cầu sẵn sàng cấp phát | Không có nút **Issue** | Vẫn hiển thị nút **Issue**; nhấp vào thì hệ thống báo Cathy không có quyền |
| Quản trị viên hệ thống mở vai trò Nhân viên trong **Permission management** | Hiển thị đầy đủ từng thao tác nghiệp vụ và phạm vi dữ liệu tương ứng | Chỉ hiển thị quyền truy cập trang |

![Hỗ trợ IT vẫn thấy nút Approve và bị từ chối khi nhấp vào](https://static-docs.nocobase.com/20261030-itam-lite-roles-it-support-approve-denied.webp)

Khi Ben nhấp **Approve**, thao tác bị từ chối, chứng tỏ lớp kiểm tra phân quyền ở phía máy chủ đã hoạt động đúng.

## 2. Yêu cầu chỉnh sửa

```prompt
Chỉnh sửa phân quyền theo đúng ma trận phân quyền trong docs/design.md:
1. Nhân viên chỉ được xem và rút lại yêu cầu của chính mình, đồng thời chỉ thấy các thiết bị được gán cho mình trong danh mục thiết bị.
2. Màn hình chi tiết yêu cầu chỉ hiển thị những nút thao tác mà vai trò hiện tại được phép thực hiện.
3. Mọi thao tác và phạm vi dữ liệu của thiết bị và yêu cầu cấp thiết bị đều có thể cấu hình trong Permission management.
```

Cách agent khắc phục từng vấn đề:

| Vấn đề | Cách khắc phục |
| --- | --- |
| Nhân viên nhìn thấy toàn bộ dữ liệu | Thêm một bản seed mới đặt phạm vi xem và rút lại của vai trò Nhân viên thành "Yêu cầu do tôi gửi" và phạm vi thiết bị thành "Thiết bị được gán cho tôi"; bản seed chỉ cập nhật vai trò nếu vai trò đó vẫn giữ cấu hình ban đầu |
| Các nút bấm không theo vai trò | API chi tiết yêu cầu trả về danh sách các thao tác mà vai trò hiện tại được phép thực hiện, và giao diện chỉ hiển thị những nút được cả quy trình lẫn vai trò cho phép |
| Các thao tác nghiệp vụ chưa xuất hiện trong Permission management | Đăng ký hai nhóm thao tác nghiệp vụ và mục cài đặt quản lý quy trình vào trình chỉnh sửa phân quyền |
| Gọi API vượt quyền | Bổ sung các bài kiểm thử phân quyền gọi trực tiếp API bằng ba tài khoản người dùng thường, bao phủ toàn bộ các hạng mục nghiệm thu ở trên |

Agent ghi dữ liệu seed mới vào cơ sở dữ liệu đang chạy bằng lệnh `pnpm nocobase db apply`.

## 3. Kiểm tra lại

Alice giờ chỉ thấy ba yêu cầu do chính Alice gửi và hai thiết bị được gán cho Alice; khi Ben mở một yêu cầu đang chờ phê duyệt, màn hình chỉ hiển thị thông báo "Nothing for you to do on this request now." (Hiện không có thao tác nào dành cho bạn trên yêu cầu này). Nếu Alice gửi trực tiếp yêu cầu phê duyệt qua API mà bỏ qua giao diện, hệ thống vẫn từ chối.

![Nhân viên chỉ nhìn thấy các yêu cầu của chính mình](https://static-docs.nocobase.com/20261030-itam-lite-roles-employee-own-requests.webp)

Khi quản trị viên hệ thống chỉnh sửa vai trò Nhân viên trong **System settings › Permission management**, mục **Business operations** liệt kê đầy đủ từng thao tác cùng phạm vi dữ liệu tương ứng, và từ đây về sau bạn có thể điều chỉnh trực tiếp ngay tại màn hình này.

![Các thao tác nghiệp vụ và phạm vi dữ liệu của một vai trò](https://static-docs.nocobase.com/20261030-itam-lite-roles-business-operations.webp)

Để tìm hiểu cách khai báo, kiểm tra và xác minh phân quyền, xem [Xác thực, phân quyền và phạm vi dữ liệu](../core/developing-apps/authentication-and-permissions.md); về trang quản lý phân quyền, xem [Quản lý phân quyền](../core/using-plugins/authorization/permissions.md).

**Tiêu chí hoàn thành**: những gì cả ba tài khoản nhìn thấy và thao tác được khớp với ma trận phân quyền; trong bộ kiểm thử phân quyền, mọi lệnh gọi API vượt quyền từ tài khoản người dùng thường đều bị từ chối; **Permission management** hiển thị đầy đủ từng thao tác nghiệp vụ cùng phạm vi dữ liệu và cho phép bạn điều chỉnh trực tiếp.
