---
title: NocoBase là gì
metaDescription: "NocoBase là nền móng mã nguồn mở để xây dựng phần mềm doanh nghiệp cùng AI, tích hợp sẵn hơn 30 năng lực doanh nghiệp như xác thực, phân quyền, quản lý cơ cấu tổ chức và phê duyệt, giúp coding agent phát triển nhanh và ổn định hơn."
---

NocoBase là nền móng mã nguồn mở để xây dựng phần mềm doanh nghiệp cùng AI. Với hơn 30 năng lực doanh nghiệp tích hợp sẵn — từ xác thực, phân quyền, cơ cấu tổ chức đến phê duyệt — coding agent có thể tập trung thẳng vào mã nghiệp vụ của bạn, bàn giao nhanh và ổn định hơn.

![Coding agent tạo bảng dữ liệu và trang trong dự án ở bên trái; bảng điều khiển kinh doanh mà agent vừa xây dựng chạy trên NocoBase ở bên phải](https://static-docs.nocobase.com/v3/manual/start/agent-builds-app.webp)

## Vì sao nên bắt đầu trên NocoBase

AI viết code rất nhanh, nhưng phần mềm doanh nghiệp đáng tin cậy không nên phải xây lại từ đầu ở mỗi dự án.

- **Năng lực đã được kiểm chứng, dùng ngay lập tức**: Các phân hệ rủi ro cao như xác thực, phân quyền chi tiết, cơ cấu tổ chức, phê duyệt, tệp tin, thông báo và nhật ký kiểm toán đều sẵn sàng đi kèm giao diện quản trị. AI không cần tự xây lại từng dự án, còn quản trị viên có thể điều chỉnh quy tắc ngay trên giao diện mà không cần sửa code.
- **Chuẩn mực nhất quán, hạn chế lệch kiến trúc**: Mọi dự án đều có cấu trúc thư mục chuẩn, hợp đồng API rõ ràng và bộ Skills đi kèm, giữ kiến trúc đồng nhất giữa các lập trình viên, công cụ coding và model khác nhau.
- **Làm chủ hoàn toàn và dễ mở rộng**: Mã nghiệp vụ nằm trọn trong kho mã nguồn của bạn, không bị ràng buộc vào công cụ coding, model hay cơ sở dữ liệu nào. Các tính năng chuẩn có thể tùy biến cục bộ theo từng trang hoặc API (`eject`), ứng dụng sau khi triển khai chạy độc lập, và cùng một nền móng đó có thể mở rộng lên mô hình Multi-portal, Multi-app, đa khách thuê và tính sẵn sàng cao.

## Các năng lực cốt lõi

Mỗi ứng dụng NocoBase đều đi kèm các phân hệ doanh nghiệp sẵn sàng tái sử dụng hoặc bật theo nhu cầu:

| Nhóm năng lực | Tính năng |
| --- | --- |
| **Định danh & truy cập** | [Người dùng](foundation/users.md), [cơ cấu tổ chức](foundation/organization.md), [vai trò & phân quyền](foundation/roles-and-permissions.md) (quyền trang, thao tác, cấp dòng và cấp trường), [xác thực](foundation/authentication.md) (SSO, LDAP, 2FA, passkey), [API key](foundation/api-keys.md), [nhật ký kiểm toán](foundation/audit-logs.md) |
| **Quy trình & cộng tác** | [Phê duyệt](foundation/approvals/overview.md), [vòng đời bản ghi](foundation/lifecycles.md), [thông báo](foundation/notifications.md), [email](foundation/mail.md), [tác vụ định kỳ](foundation/schedules.md) |
| **Dữ liệu & tệp tin** | [Cơ sở dữ liệu](foundation/database.md) (hỗ trợ 8 hệ quản trị, kết nối ngoài, migration có phiên bản, trình duyệt chỉ đọc), [lưu trữ tệp](foundation/file-storage.md) (lưu cục bộ và S3/OSS, xem trước trên trình duyệt), [in theo mẫu](foundation/template-print.md) |
| **AI** | [Business agent](foundation/business-agents.md) (kế thừa quyền người dùng và có bước nghiệm thu của con người), [model](foundation/models.md), [runtime](foundation/runtimes.md), [skills](foundation/skills.md), [kho tri thức](foundation/knowledge.md), [mức sử dụng](foundation/usage.md), [CLI & MCP ứng dụng](foundation/cli-and-mcp.md) |
| **Giao diện & mở rộng** | [Thành phần giao diện](foundation/ui-components.md), [trang & menu](foundation/pages-and-menus.md), [giao diện hiển thị](foundation/appearance.md), [plugin](foundation/plugins.md) và cơ chế tách mã nguồn (`eject`) chi tiết |
| **Vận hành & nền tảng** | [Cấu hình](operations/configuration.md), [triển khai production](operations/deployment/overview.md), [nâng cấp](operations/upgrade.md), [cụm máy chủ](operations/cluster/overview.md), [Multi-portal / Multi-app / Đa khách thuê](platform/overview.md) |

## Bước tiếp theo

- Tạo dự án và khởi chạy cục bộ: [Tạo và khởi chạy ứng dụng](start/create-and-start.md)
- Xây dựng và nghiệm thu tính năng nghiệp vụ đầu tiên cùng Coding Agent: [Xây dựng tính năng nghiệp vụ đầu tiên](start/first-feature.md)
- Tra cứu cấu trúc dự án, API của framework và cách phát triển plugin: [Phát triển › Tổng quan dành cho nhà phát triển](../develop/index.md)
- Điều phối nhiều thành viên và nhiều Coding Agent trong cùng một không gian làm việc: [Studio là gì](../studio/index.md)
