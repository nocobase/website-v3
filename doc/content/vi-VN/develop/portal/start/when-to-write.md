---
title: Khi nào nên viết portal
metaDescription: "Tìm hiểu portal trong NocoBase 3 Enterprise là gì, sự khác biệt so với trang trong không gian làm việc, plugin, kiến trúc Multi-app và Multi-tenant, cũng như mối liên hệ giữa tài liệu portal và hướng dẫn phát triển plugin."
---

Trong NocoBase 3 Enterprise, **portal** là một gói thuộc quyền sở hữu của ứng dụng (`packages/app-portal-<name>/`) được xây dựng trên nền tảng plugin Client (`defineClientPlugin`) và Server (`defineServerPlugin`) chuẩn, đồng thời được quản lý bởi plugin Enterprise `@nocobase/app-plugin-multi-portal`. Hãy viết một portal khi cùng một ứng dụng phục vụ nhiều mảng nghiệp vụ khác nhau, trong đó mỗi mảng cần thương hiệu, bố cục và thanh điều hướng riêng nhưng vẫn dùng chung danh bạ người dùng, runtime và nhịp độ phát hành.

## Portal là gì

Portal không đưa ra một runtime plugin tách biệt. Vì `app-portal-*` chia sẻ toàn bộ hợp đồng gói plugin với `app-plugin-*` (Server, Client, Cơ sở dữ liệu, CLI, Cấu hình, Đa ngôn ngữ, cùng các tính năng tùy chọn như Portal Skills và `plugin eject`), portal chỉ bổ sung thêm các hợp đồng của Multi-portal lên trên những năng lực plugin tiêu chuẩn:

- **Thương hiệu và khung không gian làm việc riêng**: Mỗi portal sở hữu tệp `client/layout.tsx` riêng (xây dựng trên `PortalLayout`), logo và cây điều hướng riêng. `definePortalRoutes` gắn portal tại `/portals/<key>` mà không hiển thị thanh bên mặc định của ứng dụng chủ, đồng thời vẫn cho phép cấu hình các thao tác dùng chung trên thanh tiêu đề và menu tài khoản.
- **Tiền tố API nghiệp vụ riêng**: Các route server khai báo qua `definePortalApiRoutes` tiếp nhận yêu cầu dưới `/api/portals/<key>`, đi qua bộ điều phối (dispatcher) của Multi-portal nhằm kiểm tra xác thực phiên đăng nhập, trạng thái cài đặt và công tắc tổng của portal trước khi chuyển tiếp yêu cầu.
- **Công tắc tổng và bề mặt phân quyền riêng**: Khi đăng ký một portal lên `portalCenterServiceToken`, hệ thống tự động đăng ký bề mặt phân quyền `portalSurface(portalId)`. Trình chỉnh sửa vai trò và API key hiển thị gọn trong cùng một nơi cả công tắc tổng `portalAccess(portalId)`, quyền truy cập trang và các thao tác nghiệp vụ.
- **Quản lý vòng đời ngay trong ứng dụng**: Portal được build và triển khai cùng ứng dụng chủ, mặc định ở trạng thái chưa cài đặt, và được quản trị viên cài đặt, bật, tắt hoặc gỡ cài đặt tại **Settings › Portals** (thao tác gỡ cài đặt vẫn giữ nguyên dữ liệu nghiệp vụ và lịch sử migration).

## So sánh portal với các phương án khác

Trước khi tách một tính năng thành portal, hãy so sánh năm mô hình tổ chức trong NocoBase 3:

| Tiêu chí | Trang trong không gian làm việc | Plugin tái sử dụng | Multi-portal (Enterprise) | Multi-app | Đa khách thuê (Multi-tenant) |
| --- | --- | --- | --- | --- | --- |
| Đơn vị sở hữu | Các trang và route nằm trong mã nguồn ứng dụng chủ | `packages/app-plugin-*` hoặc gói npm đã xuất bản | Gói `packages/app-portal-*` thuộc ứng dụng chủ | Các ứng dụng triển khai độc lập, liên kết qua ứng dụng chính (Main app) | Mỗi khách hàng một thực thể ứng dụng riêng |
| Thương hiệu và bố cục | Dùng chung bố cục và thanh điều hướng chính của ứng dụng | Tích hợp vào menu ứng dụng chủ hoặc các điểm mở rộng giao diện | Logo, trang chủ và khung điều hướng độc lập cho từng portal | Frontend, tên miền và thương hiệu tách biệt cho từng ứng dụng | Tên miền, thương hiệu và thực thể riêng cho từng khách thuê |
| Runtime và cơ sở dữ liệu | Một tiến trình duy nhất và các kết nối cơ sở dữ liệu của ứng dụng | Chạy bên trong tiến trình ứng dụng chủ | Dùng chung tiến trình, cấu hình và các kết nối cơ sở dữ liệu đã khai báo của ứng dụng chủ | Tiến trình, cấu hình và cơ sở dữ liệu riêng cho từng ứng dụng | Cô lập vật lý cơ sở dữ liệu, tệp tin và runtime theo từng khách thuê |
| Phân quyền và vòng đời | Quyền truy cập trang và thao tác nghiệp vụ của ứng dụng | Bật qua `plugin register`, không có công tắc tổng của portal | Tái sử dụng vai trò của ứng dụng cùng công tắc tổng `portalAccess`, `portalSurface` và vòng đời cài đặt/bật/gỡ cài đặt | Vai trò riêng cho từng ứng dụng con; Main app chỉ cung cấp định danh SSO | Bảng điều khiển nền tảng kiểm soát gói portal và vận hành thực thể |
| Phù hợp nhất cho | Các màn hình hàng ngày trong cùng một miền nghiệp vụ | Các năng lực dùng chung giữa nhiều ứng dụng hoặc phân hệ theo module trong một ứng dụng | Nhiều không gian làm việc theo phòng ban trong cùng một ứng dụng (Kho hàng, Đơn hàng, Tài sản) | Các đội ngũ độc lập, sở hữu dữ liệu riêng và lịch phát hành riêng | Mô hình SaaS / ISV nhiều khách hàng hoặc triển khai cô lập theo công ty con |

## Những điều portal không phải là

Hãy nắm rõ bốn ranh giới kiến trúc sau để tránh dùng sai portal như một lớp cô lập:

- **Không phải ranh giới cô lập khách thuê**: Tất cả portal chạy trong cùng một tiến trình ứng dụng và dùng chung một danh bạ định danh lẫn vai trò. Phạm vi hiển thị dữ liệu giữa các portal được kiểm soát bằng vai trò, thao tác nghiệp vụ và chính sách bản ghi. Khi khách hàng yêu cầu cô lập vật lý, hãy dùng [Đa khách thuê (Multi-tenant)](../../../manual/platform/multi-tenant/overview.md).
- **Không phải một tiến trình tách biệt**: Portal khởi động và dừng cùng ứng dụng chủ, đồng thời chia sẻ chung môi trường runtime và kho cấu hình của ứng dụng chủ.
- **Không tự tạo cơ sở dữ liệu riêng**: Khai báo `database.connections.main` chỉ tham chiếu tới kết nối định danh thuộc ứng dụng chủ, không bao giờ tự khởi tạo một cơ sở dữ liệu mới. Ứng dụng có thể cấu hình nhiều kết nối khác nhau cho các portal, nhưng ứng dụng chủ luôn là bên sở hữu và cấu hình các kết nối đó.
- **Không phải đơn vị phát hành độc lập**: Portal được biên dịch, đóng gói, triển khai và nâng cấp đồng thời với ứng dụng chủ. Khi các mảng nghiệp vụ cần kho mã nguồn, cơ sở dữ liệu và lịch phát hành riêng biệt, hãy tách bằng [Multi-app](../../../manual/platform/multi-app.md).

## Điều kiện tiên quyết và phân định trách nhiệm

Hãy bắt đầu từ một ứng dụng Enterprise đã bật Multi-portal:

- `@nocobase/app-plugin-multi-portal` phải được cài đặt trong ứng dụng và đăng ký ở cả `client/plugins.ts` lẫn `server/plugins.ts`.
- Để tạo ứng dụng Enterprise, bật Multi-portal và vận hành portal trên giao diện, hãy xem [Tạo và khởi chạy ứng dụng](../../../manual/start/create-and-start.md) và [hướng dẫn Multi-portal](../../../manual/platform/multi-portal.md). Phần tài liệu này tập trung vào hợp đồng dành cho lập trình viên thay vì vận hành hay nâng cấp.

Hãy sử dụng loạt hướng dẫn này song hành với tài liệu phát triển plugin:

- **Cơ chế plugin chung**: Các cơ chế chuẩn cho Server, Client, Cơ sở dữ liệu, CLI, Cấu hình, Đa ngôn ngữ, Skills và build/kiểm thử nằm tại [Khi nào nên viết plugin](../../plugins/start/when-to-write.md), [Cấu trúc plugin](../../plugins/start/plugin-structure.md), [Mở rộng Server](../../plugins/extensions/server.md), [Mở rộng Client](../../plugins/extensions/client.md), [Mở rộng cơ sở dữ liệu](../../plugins/extensions/database.md), [Mở rộng CLI](../../plugins/extensions/cli.md), [Mở rộng cấu hình](../../plugins/extensions/configuration.md) và [Mở rộng đa ngôn ngữ](../../plugins/extensions/i18n.md).
- **Hợp đồng riêng của portal**: Siêu dữ liệu portal trong `package.json`, đăng ký vào trung tâm portal, `PortalLayout` và `definePortalRoutes`, `definePortalApiRoutes` và `usePortalApi()`, cách nối ghép CLI, cấu hình và đa ngôn ngữ cho portal (xem [Mở rộng CLI](../extensions/cli.md), [Mở rộng cấu hình](../extensions/configuration.md) và [Mở rộng đa ngôn ngữ](../extensions/i18n.md)), công tắc tổng `portalAccess` cùng `portalSurface`, phụ thuộc giữa các portal và vòng đời cài đặt đều được trình bày chi tiết trong mục này.

## Bước tiếp theo

- Xây dựng hoàn chỉnh một portal với phân quyền nghiệp vụ, route API và trang giao diện: [Viết portal đầu tiên](first-portal.md)
- Xem cây thư mục được tạo, lược đồ manifest và các quy tắc phụ thuộc: [Cấu trúc portal](portal-structure.md)
- Tùy chỉnh trang, thanh điều hướng và khung bố cục portal: [Mở rộng Client](../extensions/client.md)
