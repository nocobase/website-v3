---
title: Vai trò và phân quyền
metaDescription: "Tìm hiểu mô hình phân quyền thống nhất của NocoBase — quyền truy cập trang, thao tác nghiệp vụ, phạm vi dữ liệu theo dòng, quyền đọc/ghi theo trường, quy tắc mặc định/chia sẻ/giới hạn, rà soát thay đổi trước khi lưu và công cụ kiểm tra quyền dùng chung cho người dùng, API key và agent nghiệp vụ."
---

**Vai trò và phân quyền** cung cấp một mô hình phân quyền thống nhất bao trùm từ menu và trang, thao tác nghiệp vụ, **phạm vi dữ liệu theo dòng**, **quyền đọc/ghi theo trường** cho đến yêu cầu xác nhận bởi người thật ở các thao tác rủi ro cao. Mọi yêu cầu từ trình duyệt, [agent nghiệp vụ](business-agents.md), [CLI ứng dụng](cli-and-mcp.md) và [API key](api-keys.md) đều đi qua cùng một lớp kiểm tra phía máy chủ, trong đó quy tắc dòng và trường được thực thi trực tiếp ngay tại tầng truy vấn cơ sở dữ liệu.

- **Lối vào quản trị**: **System settings › Roles & permissions** (`/main/settings/roles`)

## Mô hình phân quyền thống nhất

| Chủ thể | Nguồn quyền | Truy cập trang | Phạm vi dữ liệu theo dòng | Thao tác `humanOnly` |
| --- | --- | --- | --- | --- |
| **Vai trò (người dùng)** | Một hoặc nhiều vai trò được gán (**hợp** quyền giữa các vai trò) | **Có** | Phạm vi của vai trò kết hợp với quy tắc dữ liệu | **Được phép** (phiên trình duyệt) |
| **API key** | Key cá nhân = quyền người dùng ∩ phạm vi đã chọn; System key = bộ quyền riêng | Không | Key cá nhân theo người dùng và có thể thu hẹp thêm; system key bỏ qua các phạm vi "của tôi" nhưng vẫn tuân thủ quy tắc giới hạn | **Bị chặn** |
| **Agent nghiệp vụ** | Mặc định đi theo quyền thao tác nghiệp vụ của người kích hoạt (không gồm System settings), có thể đặt trần quyền riêng | Không | Luôn kế thừa từ thành viên kích hoạt | **Bị chặn** |

Các thao tác rủi ro cao như chỉnh sửa vai trò, quản lý API key, xóa người dùng hoặc hủy đơn hàng quan trọng được gắn cờ **`humanOnly`** để chỉ người dùng thật đã đăng nhập trên trình duyệt mới được thực hiện — tuyệt đối không cho API key hay agent nghiệp vụ chạy thay.

## Vai trò và các chiều phân quyền

![System settings › Roles & permissions: 1 các tab cấp trên, 2 danh sách vai trò, 3 bốn chiều phân quyền, 4 thao tác nghiệp vụ và phạm vi theo dòng](https://static-docs.nocobase.com/v3/manual/foundation/roles-editor-v2.webp)

Đối chiếu từng khu vực trong ảnh chụp màn hình trên:

1. **Roles / Data rules / Permission check**: Cấu hình quyền nền theo vai trò, chồng thêm lớp chia sẻ liên nhóm hoặc trần giới hạn, và chẩn đoán quyền thực tế của bất kỳ thành viên hay API key nào.
2. **Danh sách vai trò**: Vai trò tích hợp **System administrator (`root`)** có toàn quyền (phải luôn có ít nhất một thành viên nắm giữ) và **Member (`member`)** giữ các quyền cơ bản — hãy gán các thao tác nghiệp vụ nhạy cảm vào những vai trò nghiệp vụ chuyên biệt (như nhân viên kinh doanh, quản lý kinh doanh, tài chính).
3. **Bốn chiều phân quyền**:
   - **Page access**: Kiểm soát việc hiển thị menu và truy cập trực tiếp qua URL (chỉ áp dụng cho vai trò); ẩn các trang chưa chọn và chặn mở URL trực tiếp mà không chặn tầng dữ liệu API.
   - **Business operations**: Thực thi kiểm tra quyền truy cập API và cơ sở dữ liệu phía máy chủ.
   - **System settings**: Ủy quyền riêng từng phân hệ quản trị cụ thể (ví dụ chỉ cho quản lý Thông báo và Tác vụ định kỳ).
   - **Members**: Quản lý thành viên thuộc vai trò (dùng chung với [Người dùng](users.md), có hiệu lực ngay); mọi thay đổi ở ba tab còn lại sẽ mở màn hình **Review & save** trước, liệt kê chi tiết từng quyền được thêm, gỡ hoặc mở rộng và cảnh báo các thay đổi rủi ro cao trước khi áp dụng.
4. **Thao tác, phạm vi theo dòng và quyền theo trường**:
   - **Phạm vi theo dòng**: Chọn phạm vi bản ghi trực tiếp trên từng thao tác — có sẵn các tùy chọn: **All records, Records I own, Records I created, My departments, My departments and subdepartments, Custom filter, Specific records**, hoặc liên kết phạm vi thao tác với phạm vi xem (**Same as view**). Trong ảnh minh họa cho vai trò `sales_rep`, Đơn hàng và Khách hàng được giới hạn ở **Records I own**, thao tác Sửa liên kết theo **Same as view**, còn **Approve** được gắn nhãn **Sensitive** và để trống.
   - **Quyền theo trường**: Kiểm soát độc lập **trường được đọc và trường được ghi cho từng thao tác** (xem, tạo, sửa, xuất) — ví dụ ẩn `costPrice` và `margin` khi nhân viên kinh doanh xem đơn hàng, hoặc chỉ cho phép sửa ghi chú mà khóa cứng giá chốt. Quy tắc theo trường được lọc bỏ hoặc chặn ngay trên máy chủ nên giao diện, API, tệp xuất và agent luôn nhất quán.

## Quy tắc dữ liệu (Data rules)

Khi phạm vi của vai trò chưa đủ để diễn tả quyền xem nền mặc định, chia sẻ liên nhóm theo điều kiện hay bản ghi cụ thể, hoặc đặt trần giới hạn cứng, hãy chuyển sang **Data rules**:

> **Bản ghi thực tế thấy được = (Default access + Phạm vi vai trò + Sharing rules) ∩ Restriction rules**

Điều kiện tiên quyết: **Quy tắc dữ liệu không bao giờ tự cấp quyền thao tác** — người dùng phải có sẵn quyền thao tác đó trước (chẳng hạn `Orders › View`).

![System settings › Roles & permissions › Data rules hiển thị Default access, Sharing rules và Restriction rules](https://static-docs.nocobase.com/v3/manual/foundation/roles-data-rules-v2.webp)

- **Default access (bản ghi nền mặc định)**: Ví dụ, bất kỳ ai có quyền `Orders › View` đều xem được đơn hàng của chính mình, hoặc mọi người đều đọc được thông báo đã xuất bản — chỉ cần cấu hình một lần thay vì lặp lại ở từng vai trò. Vì quy tắc này hợp (union) với phạm vi vai trò, nếu đặt là "All records" thì riêng vai trò sẽ không thể thu hẹp lại được.
- **Sharing rules (chia sẻ theo điều kiện hoặc theo bản ghi cụ thể)**: Chia sẻ các bản ghi thỏa mãn một **điều kiện lọc** (như toàn bộ đơn hàng khu vực miền Đông trên `500.000 USD` được chia sẻ liên tục cho giám đốc khách hàng doanh nghiệp) hoặc **các bản ghi cụ thể** (như ba đơn hàng trọng điểm chia sẻ cho trưởng nhóm hậu mãi trong đợt giao hàng cuối tháng) tới người dùng hoặc vai trò chỉ định mà không mở cả bảng (không cho phép chia sẻ "All records").
- **Restriction rules (trần giới hạn cứng, độ ưu tiên cao nhất)**: Ví dụ, thực tập sinh thuộc vai trò Kinh doanh tuyệt đối không được xem hợp đồng đã lưu trữ hoặc hợp đồng mật — hãy thêm một quy tắc giới hạn **chỉ định phần vẫn được phép xem** (như `status ≠ archived`); mọi bản ghi nằm ngoài phạm vi đó đều bị máy chủ từ chối, ghi đè mọi vai trò và quy tắc chia sẻ.

## Kiểm tra quyền (Permission check)

Khi có người báo không thấy bản ghi — hoặc khi bạn cần rà soát một API key hay phân hệ vừa xây dựng — hãy mở **Permission check** (chỉ dành cho quản trị viên hệ thống):

![System settings › Roles & permissions › Permission check kiểm tra quyền thực tế và tính nhất quán giữa trang và thao tác](https://static-docs.nocobase.com/v3/manual/foundation/roles-permission-check-v2.webp)

- **Check access**: Chọn bất kỳ thành viên, system key hoặc personal key nào để xem quyền hiệu lực thực tế và tính nhất quán giữa trang với thao tác (chẳng hạn được mở trang nhưng thiếu quyền xem dữ liệu). Nhấn **Why?** ở bất kỳ mục nào để truy vết chính xác vai trò, quy tắc dữ liệu hay chặn `humanOnly` đang tác động.
- **Configuration health**: Quét tìm các quyền cũ không còn dùng, tài nguyên chưa gắn hoặc route thiếu tiêu đề.

## Yêu cầu Coding Agent khai báo phân quyền nghiệp vụ

Các trang không khai báo phân quyền sẽ mặc định chỉ dành cho quản trị viên hệ thống, phạm vi theo dòng được biên dịch thẳng thành truy vấn cơ sở dữ liệu, và lệnh `pnpm nocobase authorization check` giúp phát hiện tĩnh các vị trí thiếu kiểm tra quyền:

```prompt
Xây dựng phân hệ Hợp đồng (Contracts):
Chuyên viên pháp chế chỉ được xem và sửa hợp đồng của chính mình; quản lý pháp chế được xem toàn bộ hợp đồng thuộc phòng ban của mình và các phòng ban trực thuộc.
Đánh dấu thao tác "Hủy hiệu lực hợp đồng" là rủi ro cao và chỉ dành cho người thật (human-only) đối với quản lý pháp chế (chặn API key và agent nghiệp vụ), đồng thời không gắn bất kỳ quyền hợp đồng nào vào vai trò Member mặc định.
```

## Tài liệu liên quan

- Quản lý tài khoản và gán vai trò: [Người dùng](users.md)
- Phạm vi bản ghi theo phòng ban: [Cơ cấu tổ chức](organization.md)
- Khóa xác thực cá nhân và hệ thống: [API key](api-keys.md)
- Phân biệt ẩn menu với thu hồi quyền: [Trang và menu](pages-and-menus.md)
- Tài liệu dành cho lập trình viên: [Phát triển › Phân quyền](../../core/using-plugins/authorization/permissions.md)
