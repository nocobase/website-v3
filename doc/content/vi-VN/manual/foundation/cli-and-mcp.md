---
title: CLI và MCP
metaDescription: "Kết nối an toàn ứng dụng NocoBase 3 đang chạy với Claude Code, Cursor, Codex, OpenCode và các script CI: so sánh App CLI và MCP Server, cấu hình công tắc MCP, chế độ chỉ đọc, quyền theo phân hệ và cài đặt App CLI động."
---

Ngoài [Agent nghiệp vụ](business-agents.md) ngay trong ứng dụng, đội ngũ của bạn có thể kết nối trực tiếp ứng dụng NocoBase 3 đang chạy với các AI client cài trên máy cá nhân (Claude Code, Cursor, Codex, OpenCode) và các tác vụ tự động hóa trên terminal. NocoBase tích hợp sẵn hai kênh bổ trợ cho nhau: **MCP Server** cho phép client truy cập mà không cần cài đặt thêm, và **App CLI** phục vụ chạy script trên terminal, truyền tải tệp cùng bộ skill đóng gói theo ứng dụng. Cả hai đều cưỡng chế chính xác [vai trò và phân quyền](roles-and-permissions.md) cùng phạm vi dữ liệu theo từng dòng của người gọi, và không bao giờ mở các thao tác gắn cờ `humanOnly` hay bị giới hạn gọi từ bên ngoài.

- **Quản trị MCP**: **System settings › AI › MCP** (`/main/settings/mcp`)
- **Thiết lập cho thành viên**: Mở menu tài khoản ở góc trên bên phải và chọn **Use in MCP client** hoặc **Use `<App>` in agent**

## Chọn giữa MCP và App CLI

| Tiêu chí | MCP Server (**Use in MCP client**) | App CLI (**Use `<App>` in agent**) |
| --- | --- | --- |
| **Cài đặt cục bộ** | **Không cần cài đặt** — chỉ cần dán URL endpoint và API key vào MCP client | Cài CLI của ứng dụng trên máy (Node.js 24+, macOS / Linux / Windows WSL) |
| **Xác thực** | **Chỉ dùng API keys** (`X-API-Key` hoặc `Bearer`) | Đăng nhập thiết bị qua trình duyệt (lưu vào keychain hệ điều hành), API key hoặc runtime token |
| **Khả năng** | Đọc/ghi thuần JSON (không hỗ trợ tải lên/tải xuống tệp), tối đa 50 dòng/trang, giới hạn phản hồi `64 KiB` | Tải lên/tải xuống tệp, xuất định dạng gói `--json`, `--dry-run`, khóa chống trùng lặp (idempotency key), kèm sẵn Skill, tự cập nhật |
| **Kiểm soát quản trị** | Công tắc tổng (mặc định tắt), **chế độ chỉ đọc toàn cục**, danh sách chặn phân hệ + kiểm tra kép quyền "Use MCP" trên cả vai trò lẫn key | Quyền theo vai trò "Use application CLI" + kiểm soát theo tuyến `cliRoute` / `humanOnly` |
| **Phù hợp nhất** | Tra cứu dữ liệu nhanh và thao tác gọn nhẹ từ Cursor, Claude Code hoặc Codex | Chạy batch trên terminal, pipeline CI, quy trình agent chuyên sâu trên máy và xử lý tệp đính kèm |

> [!TIP] Phân biệt App CLI và `pnpm nocobase`
> `pnpm nocobase` là **CLI phát triển dự án** chạy bên trong kho mã nguồn (`dev`, `build`, migration, kiểm tra cấu hình). Còn `<bin>` **App CLI** (mặc định là `nocobase-app`, tự đổi tên theo từng ứng dụng) được phân phối cho thành viên và các agent bên ngoài để gọi **ứng dụng đang chạy** qua HTTP.

## Bật và kiểm soát quyền truy cập MCP

Cấu hình công tắc tổng, chế độ bảo vệ chỉ đọc và danh sách phân hệ được phép tại **System settings › AI › MCP**:

![Trang System settings › AI › MCP với chú thích cho công tắc tổng và chế độ chỉ đọc, endpoint MCP cùng hướng dẫn thiết lập và quyền truy cập phân hệ kèm xem trước hành động](https://static-docs.nocobase.com/v3/manual/foundation/ai-mcp.webp)

1. **Công tắc tổng và chế độ chỉ đọc**: Mặc định ở trạng thái tắt (`/main/api/mcp` trả về `404` khi chưa bật) — hãy chọn trước các phân hệ được phép rồi mới bật. Kích hoạt **Read-only operations only** sẽ chặn toàn bộ thao tác ghi ở phía máy chủ, rất phù hợp cho nhu cầu phân tích dữ liệu hoặc giai đoạn triển khai thí điểm.
2. **Endpoint MCP và hướng dẫn thiết lập**: Cung cấp ba meta-tool động (`list_modules`, `list_actions`, `invoke_action`) qua giao thức Streamable HTTP không trạng thái. Nhấn **Setup guide** (hoặc mở từ menu tài khoản) để sao chép endpoint cùng đoạn cấu hình sẵn cho **Claude Code, Cursor, Codex, OpenCode**, hoặc prompt dùng chung cho mọi agent.
3. **Quyền truy cập phân hệ và hành động**: Chia nhóm theo phân hệ nghiệp vụ và phân hệ hệ thống theo cơ chế loại trừ (phân hệ nghiệp vụ mới mặc định mở trừ khi bạn bỏ tích); nhấn **View actions** trên từng phân hệ để rà soát chi tiết các hành động `READ` và `WRITE`.

*(Nếu kho lưu cấu hình lúc chạy bị tắt qua `config.store.type: none`, trang này sẽ chuyển sang chế độ chỉ đọc — hãy cấu hình `agents.mcp` trong `config.yml` rồi khởi động lại.)*

### Xác thực kép cho MCP

- Cookie trình duyệt và token của agent trực tuyến không thể gọi `/main/api/mcp`; mọi yêu cầu bắt buộc phải dùng [API key](api-keys.md).
- Với các khóa có giới hạn phạm vi (scoped key), **cả vai trò sở hữu lẫn phạm vi riêng của khóa đều phải cấp quyền "MCP client › Use MCP"** đi kèm quyền thao tác nghiệp vụ tương ứng — đừng bao giờ cấp khóa không giới hạn nếu một khóa giới hạn phạm vi đã đáp ứng đủ.

## Cài đặt và sử dụng App CLI

### 1. Cấp quyền và thiết lập cho agent bên ngoài

1. Trong **System settings › Roles and permissions › Business operations**, cấp quyền **Application CLI › Use application CLI** cho các vai trò cần thiết (mặc định bật cho quản trị viên, tắt với các vai trò khác).
2. Thành viên được cấp quyền mở menu tài khoản › **Use `<App>` in agent** để nhận một token tải về ngắn hạn (**hiệu lực 30 phút, tối đa 3 lượt tải**, chỉ cấp qua phiên trình duyệt của người dùng thật).
3. Sao chép **Prompt for agent** dán vào Claude Code, Codex hoặc Cursor để công cụ tự kiểm tra Node.js 24+, cài `<bin>`, chạy `<bin> skills install` để đăng ký Skill đi kèm của ứng dụng, kích hoạt đăng nhập qua trình duyệt `/device` và xác minh bằng `whoami`. Với tác vụ CI chạy nền không cần giao diện, chuyển sang **Manual setup** và xác thực bằng một API key giới hạn phạm vi:

```bash
export NOCOBASE_APP_SERVER=https://your-app.example.com
export NOCOBASE_APP_API_KEY=<your-api-key>
nocobase-app whoami --json
```

*(Bản dựng production `pnpm build` tự đóng gói sẵn CLI đa nền tảng; trong quá trình chạy cục bộ `pnpm dev`, quản trị viên sẽ thấy gợi ý chạy `pnpm nocobase cli build --universal` nếu chưa dựng trước đó.)*

### 2. Tự động khám phá lệnh và sử dụng hằng ngày

App CLI tự động lấy danh sách lệnh từ máy chủ đang chạy theo đúng tài khoản đã đăng nhập:

```bash
# Xem danh tính hiện tại và các thao tác được cấp quyền
nocobase-app whoami --json

# Khám phá các nhóm lệnh nghiệp vụ và tài liệu từng lệnh
nocobase-app --help
nocobase-app docs orders

# Truy vấn bản ghi nghiệp vụ (lọc theo phạm vi dòng của người gọi, xuất JSON có cấu trúc)
nocobase-app orders list --json

# Chuyển môi trường hoặc tự cập nhật CLI cùng Skill đi kèm sau bản phát hành mới
nocobase-app profile list
nocobase-app update
```

- **Cưỡng chế phân quyền đồng nhất**: Chạy lệnh `list` bằng tài khoản quản trị viên hay chuyên viên đều trả về đúng phạm vi bản ghi mà họ thấy trên trình duyệt; các thao tác gắn `humanOnly` hoặc bị chặn gọi từ bên ngoài không bao giờ xuất hiện trong cây lệnh và sẽ bị từ chối ở máy chủ.
- **Thân thiện với script tự động hóa**: Cờ `--json` trả về định dạng gói nhất quán kèm mã thoát chuẩn (`0` thành công, `1` lỗi thực thi/máy chủ, `2` lỗi cú pháp lệnh); các lệnh ghi có tính lũy đẳng hỗ trợ `--operation-key <key>` và `--dry-run`.

## Yêu cầu coding agent mở lệnh nghiệp vụ

```prompt
Mở các thao tác xem danh sách, xem chi tiết, tạo mới và cập nhật ghi chú cho đơn hàng bán ra App CLI và MCP client để đội ngũ có thể tra cứu và ghi chú trực tiếp từ terminal hoặc công cụ AI trên máy.
Giữ các thao tác "Phê duyệt", "Từ chối" và "Hủy đơn hàng" ở chế độ chỉ dành cho con người trên trình duyệt và tuyệt đối không mở qua CLI hay MCP.
```

## Tài liệu liên quan

- Tạo khóa cá nhân hoặc khóa hệ thống theo nguyên tắc đặc quyền tối thiểu: [API keys](api-keys.md)
- Cấp quyền "Use MCP" và "Use application CLI": [Vai trò và phân quyền](roles-and-permissions.md)
- Cộng tác với agent tích hợp ngay trên trình duyệt: [Agent nghiệp vụ](business-agents.md)
- Cấu hình `agents.mcp` trong `config.yml`: [Cấu hình ứng dụng](../operations/configuration.md)
- Hướng dẫn tùy chỉnh App CLI cho nhà phát triển: [Phát triển › CLI ứng dụng](../../core/developing-apps/cli-client.md)
