---
title: Thành viên, vai trò và khóa API
description: Mời thành viên vào dự án, đặt quyền của từng người bằng vai trò, tạo vai trò tùy chỉnh, và quản lý khóa API cá nhân và tổ chức.
---

Thành viên nhận quyền từ vai trò; vai trò quyết định họ xem được dự án nào và làm được gì. Agent trò chuyện và khóa API cũng tuân theo các quyền này.

## Mời thành viên

Trong **Cài đặt › Thành viên & vai trò**, nhấp **Mời thành viên**, nhập tối đa 50 địa chỉ email mỗi lần, phân cách bằng xuống dòng, dấu phẩy hoặc khoảng trắng, và chọn các dự án họ tham gia. Liên kết mời có hiệu lực 7 ngày. Nếu chưa thiết lập email, hãy sao chép liên kết và tự gửi.

![Trang thành viên, liệt kê thành viên cùng vai trò và dự án](https://static-docs.nocobase.com/v3/apps/reach/en/members.webp)

Người chấp nhận lời mời tham gia với vai trò **Thành viên**. Sau đó bạn có thể đổi vai trò và dự án, đặt lại mật khẩu hoặc xóa họ. Lời mời chưa được chấp nhận nằm trong tab **Lời mời đang chờ**.

<span id="roles-and-what-they-can-do"></span>
## Vai trò và quyền

Có ba vai trò có sẵn:

| Vai trò | Dự án | Quyền |
| --- | --- | --- |
| **Quản trị viên hệ thống** | Tất cả | Mọi thứ, bao gồm cài đặt hệ thống |
| **Quản trị viên nghiệp vụ** | Tất cả | Mọi tính năng nghiệp vụ của NocoReach và phần quản trị của chúng |
| **Thành viên** | Các dự án tham gia | Xem dữ liệu, chạy nghiên cứu và phân tích, tạo và xử lý tác vụ, sử dụng và cấu hình nguồn dữ liệu |

Một người có thể có nhiều vai trò, và các quyền được cộng gộp.

<span id="custom-roles"></span>
## Vai trò tùy chỉnh

Trong tab **Vai trò**, tạo vai trò, chọn những dự án áp dụng và đánh dấu các quyền:

- **Công việc trong dự án**: xem dữ liệu, chạy nghiên cứu và phân tích, tạo và xử lý tác vụ, chỉnh sửa cài đặt dự án;
- **Nguồn dữ liệu**: đặt riêng cho từng nguồn dữ liệu có được sử dụng và có được cấu hình hay không;
- **Quản trị**: tạo dự án, quản lý thành viên và vai trò, khóa API tổ chức, kỹ năng, đội ngũ AI, mạng, v.v.

![Biểu mẫu vai trò mới, với phạm vi dự án và các quyền](https://static-docs.nocobase.com/v3/apps/reach/en/role-form.webp)

Ví dụ, cho tư vấn viên bên ngoài một vai trò chỉ xem được dữ liệu, hoặc cho biên tập viên nội dung một vai trò xử lý được tác vụ nhưng không thay đổi được nguồn dữ liệu. Không thể xóa vai trò khi vẫn còn thành viên giữ vai trò đó.

<span id="personal-and-organization-keys"></span>
## Khóa cá nhân và khóa tổ chức

Các hệ thống khác và coding agent truy cập NocoReach bằng khóa API, gửi trong header yêu cầu `x-api-key`. Tạo khóa trong **Cài đặt › Khóa API**:

- **Khóa cá nhân**: đại diện cho bạn, với quyền không vượt quá vai trò của bạn;
- **Khóa tổ chức**: đại diện cho nhóm và phù hợp cho tự động hóa. Khóa vẫn hoạt động sau khi người tạo rời đi, và do quản trị viên có quyền này quản lý.

![Biểu mẫu khóa API mới, với phạm vi dự án, quyền và thời hạn](https://static-docs.nocobase.com/v3/apps/reach/en/api-key.webp)

Khi tạo khóa, hãy chọn phạm vi dự án, quyền (đọc, đọc và ghi, hoặc quản trị nghiệp vụ) và thời hạn: 1–365 ngày, mặc định 90. Khóa chỉ hiển thị một lần, vì vậy hãy lưu lại ngay. Khi bạn thay khóa, khóa cũ lập tức hết hiệu lực.
