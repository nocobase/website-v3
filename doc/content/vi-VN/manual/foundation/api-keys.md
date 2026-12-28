---
title: API keys
metaDescription: So sánh API key cá nhân và API key hệ thống trong NocoBase, cấp phát khóa theo nguyên tắc quyền tối thiểu, rà soát khóa của thành viên, thiết lập quy tắc chung và xử lý lỗi xác thực API.
---

Khi script, pipeline CI/CD, tác vụ đồng bộ BI, dịch vụ bên thứ ba, [CLI của ứng dụng](cli-and-mcp.md) hoặc client MCP gọi ứng dụng mà không có phiên trình duyệt, hệ thống xác thực qua header `x-api-key`. Mọi yêu cầu dùng API key đều đi qua đúng cơ chế kiểm tra phía server giống như [Vai trò & phân quyền](roles-and-permissions.md).

- **Khóa cá nhân**: **Personal settings › Personal API keys** (`/main/me/api-keys`)
- **Quản trị toàn hệ thống**: **System settings › API keys** (`/main/settings/api-keys`)

## Khóa cá nhân và khóa hệ thống

Tuyệt đối không chạy tích hợp production bằng khóa cá nhân (hệ thống sẽ đứt gãy ngay khi nhân sự đó nghỉ việc), và không giao khóa hệ thống cho script cá nhân (vì thiếu lớp cô lập dữ liệu theo từng người dùng):

| Tiêu chí | Khóa cá nhân | Khóa hệ thống |
| --- | --- | --- |
| **Danh tính thực thi** | Đại diện cho người dùng: **quyền hiện tại của người dùng ∩ phạm vi đã chọn** | Tài khoản dịch vụ và tập quyền riêng (không mạo danh người phụ trách) |
| **Khi nhân sự biến động** | Tự động mất hiệu lực hoặc thu hẹp quyền nếu người dùng bị vô hiệu hóa hay mất vai trò | Người phụ trách chỉ nhận thông báo hết hạn/nhàn rỗi; **vẫn tiếp tục chạy nếu người phụ trách nghỉ việc** |
| **Sửa quyền về sau** | Không (phải cấp khóa mới và thu hồi khóa cũ) | Chỉnh sửa trực tuyến bất cứ lúc nào kèm đầy đủ lịch sử thay đổi |
| **Phạm vi dữ liệu theo dòng** | Theo người dùng, có thể thu hẹp thêm xuống các bản ghi cụ thể | **All** hoặc **Specific records** (vẫn chịu ràng buộc các quy tắc hạn chế) |
| **Tình huống phổ biến** | Script cá nhân, gỡ lỗi cục bộ, truy cập CLI / MCP cá nhân | Đồng bộ ERP/CRM, nạp dữ liệu BI, CI/CD production dùng chung |

Cả hai loại khóa đều có chung ba giới hạn cứng: **không có quyền truy cập trang giao diện**, **không thể gọi các thao tác `humanOnly`**, và **không thể tạo, xoay vòng hay thu hồi khóa khác**.

## Cấp phát, xoay vòng và quản trị

### Khóa cá nhân

Mọi người dùng đã đăng nhập đều có thể xem và thu hồi khóa của mình; việc tạo mới và xoay vòng yêu cầu quyền **Create personal API keys**. Chỉ chọn đúng các thao tác thực sự cần thiết — chuỗi khóa dạng văn bản thuần chỉ hiển thị một lần lúc tạo hoặc xoay vòng, vì vậy nếu làm mất hãy xoay vòng trực tiếp ngay trên khóa đó.

### Khóa hệ thống và rà soát khóa thành viên

Quản trị viên quản lý các khóa hệ thống dùng chung tại **System settings › API keys**, đồng thời kiểm tra hoặc thu hồi các khóa thành viên tiềm ẩn rủi ro hoặc lâu không sử dụng trong **Review member keys** (mà không làm lộ chuỗi khóa thuần).

![Trang System settings › API keys quản lý các khóa hệ thống cho tích hợp, người phụ trách và lịch sử thay đổi](https://static-docs.nocobase.com/v3/manual/foundation/api-keys-system-v2.webp)

### Quy tắc khóa toàn hệ thống

Trong thẻ **Key rules**, thiết lập chuẩn an toàn chung cho toàn tổ chức áp dụng với mọi khóa mới tạo hoặc xoay vòng (chuyển sang chỉ đọc nếu đang bị khóa bởi biến môi trường hoặc `config.locked`):

![Trang System settings › API keys › Key rules cấu hình chính sách phạm vi quyền, thời hạn tối đa/mặc định và tự động vô hiệu hóa khóa không hoạt động](https://static-docs.nocobase.com/v3/manual/foundation/api-keys-rules-v2.webp)

- Mặc định tắt tùy chọn khóa cá nhân **"Same permissions as me"** (giữ nguyên quyền như tài khoản của bạn) để buộc phải chọn phạm vi tường minh;
- Giới hạn thời hạn sống tối đa và mặc định cho khóa cá nhân (mặc định `90` ngày);
- Tùy chọn tự động vô hiệu hóa khóa không hoạt động sau 30–180 ngày và báo trước cho chủ sở hữu một tuần.

## Gọi API và xử lý lỗi

```bash
# Gọi một endpoint đã bật cho API key theo phạm vi
curl -H "x-api-key: <your-api-key>" https://your-app.example.com/api/orders

# Lấy OpenAPI JSON (Swagger UI tại /api/swagger/docs)
curl -H "x-api-key: <your-api-key>" https://your-app.example.com/api/swagger
```

| Mã lý do lỗi | Ý nghĩa & cách xử lý |
| --- | --- |
| `401 KEY_EXPIRED` / `KEY_NOT_FOUND` | Khóa đã hết hạn, bị thu hồi, bị vô hiệu hóa hoặc tài khoản sở hữu bị vô hiệu hóa — xoay vòng khóa hoặc kiểm tra trạng thái |
| `403 SCOPED_KEY_FORBIDDEN` | Endpoint chưa được mở cho khóa theo phạm vi — yêu cầu coding agent mở quyền nếu đúng chủ đích |
| `403 KEY_SCOPE` | Thao tác chưa được cấp cho khóa hoặc người dùng đã mất quyền — kiểm tra bằng [Kiểm tra phân quyền](roles-and-permissions.md) |
| `403 KEY_HUMAN_ONLY` | Thao tác rủi ro cao chỉ dành cho phiên trình duyệt — không thể gọi bằng bất kỳ API key nào |

## Yêu cầu coding agent mở endpoint cho API key

Mặc định, các endpoint nghiệp vụ từ chối API key theo phạm vi cho đến khi được gắn rõ lớp kiểm soát quyền và chính sách dữ liệu:

```prompt
Bật quyền truy cập bằng API key cho Đơn bán hàng: cho phép lấy danh sách đơn hàng và cập nhật trạng thái giao hàng qua API key nhưng vẫn tuân thủ phạm vi theo vai trò hoặc theo bản ghi đã chọn; giữ nguyên hai thao tác "Hủy đơn hàng" và "Hoàn tiền" ở chế độ chỉ thực hiện bởi người dùng trên trình duyệt (human-only).
```

## Tài liệu liên quan

- Kiểm tra quyền thực tế của khóa: [Vai trò & phân quyền](roles-and-permissions.md)
- Dùng API key trong CI không giao diện cùng CLI: [CLI và MCP](cli-and-mcp.md)
- Biến môi trường & khóa cấu hình: [Cấu hình ứng dụng](../operations/configuration.md)
- Tài liệu cho nhà phát triển: [Phát triển › API key và tài khoản dịch vụ](../../develop/app/server/authentication.md#api-key-và-tài-khoản-dịch-vụ)
