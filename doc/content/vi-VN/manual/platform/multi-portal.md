---
title: Multi-portal
metaDescription: "Tổ chức nhiều cổng nghiệp vụ trong cùng một ứng dụng NocoBase Enterprise: ranh giới năng lực, vòng đời portal và gỡ cài đặt an toàn, trình chuyển My portals, phân quyền 3 tầng cho vai trò và API key, cùng mẫu prompt cho coding agent."
minimumEdition: enterprise
---

Sử dụng **Multi-portal** khi một ứng dụng NocoBase 3 phục vụ nhiều mảng nghiệp vụ — chẳng hạn như Kho hàng, Đơn hàng và Tài sản — mỗi mảng cần nhận diện thương hiệu, trang chủ và thanh điều hướng riêng nhưng vẫn dùng chung danh bạ người dùng, runtime và lịch phát hành.

## Ranh giới năng lực

Khi bước vào một portal, khung giao diện sẽ chuyển sang bố cục, logo và menu điều hướng riêng của portal đó, đồng thời vẫn giữ các thao tác dùng chung ở góc trên bên phải của ứng dụng (hộp thư thông báo, Business Agent và menu tài khoản):

::figure architecture-style+architecture-portals | Nhiều cổng nghiệp vụ chạy trong cùng một ứng dụng, dùng chung xác thực và runtime.

- **Dùng chung định danh và phát hành**: Mọi portal chia sẻ chung người dùng, vai trò, cấu hình và runtime, đồng thời được build, triển khai và nâng cấp cùng với ứng dụng.
- **Không phải ranh giới cô lập khách thuê**: Portal giúp tổ chức các không gian nghiệp vụ bên trong một ứng dụng; quyền truy cập dữ liệu vẫn được kiểm soát bằng phân quyền vai trò và phạm vi dữ liệu (ứng dụng của bạn vẫn có thể kết nối đồng thời nhiều [cơ sở dữ liệu](../foundation/database.md)). Khi cần tách riêng mã nguồn, cơ sở dữ liệu và lịch phát hành, hãy dùng [Multi-app](multi-app.md) hoặc [Đa khách thuê (Multi-tenant)](multi-tenant/overview.md).

## Bật Multi-portal và quản lý vòng đời

Multi-portal là năng lực thuộc bản Enterprise (đăng ký giấy phép thương mại qua NocoBase Customer Portal). Bạn có thể khởi tạo dự án mới từ mẫu Multi-portal, hoặc yêu cầu coding agent bật Multi-portal ngay trong ứng dụng Enterprise hiện có và dựng khung cho các cổng nghiệp vụ cần thiết.

**Settings › Portals** quản lý toàn bộ portal được đăng ký trong mã nguồn ứng dụng (portal được đóng gói sẵn cùng ứng dụng thay vì tải động từ kho ngoài):

![Trang Settings › Portals lọc theo All, Enabled, Disabled và Not installed, hiển thị Inventory và Orders đang bật còn Assets chưa cài đặt](https://static-docs.nocobase.com/v3/manual/platform/multi-portal-settings.webp)

Dùng menu thao tác trên từng dòng để quản lý vòng đời của portal:

| Trạng thái | Thao tác khả dụng | Cơ chế hoạt động & cam kết |
| --- | --- | --- |
| **Not installed** | **Install** | Kiểm tra phụ thuộc, chạy tác vụ khởi tạo cơ sở dữ liệu, sau đó tự động bật portal |
| **Enabled** | **Open**, **Disable**, **Uninstall** | **Disable** chặn truy cập ngay lập tức đối với mọi thành viên, API key và agent nhưng vẫn giữ nguyên dữ liệu và phân quyền vai trò để có thể bật lại tức thì |
| **Disabled** | **Enable**, **Uninstall** | Khôi phục lối vào với toàn bộ quyền vai trò và API key trước đó được giữ nguyên |
| **Failed** | **Retry** | Tiếp tục khôi phục từ bước gặp lỗi sau khi đã xử lý xong vấn đề phụ thuộc hoặc cơ sở dữ liệu |

> [!NOTE] Gỡ cài đặt vẫn giữ lại dữ liệu nghiệp vụ
> **Gỡ cài đặt (Uninstall) một portal** sẽ đóng lối vào và dừng tài nguyên chạy của portal đó nhưng **vẫn giữ nguyên toàn bộ dữ liệu nghiệp vụ, cấu hình và lịch sử migration** để có thể cài đặt lại về sau. Nếu có một portal khác đang cài đặt phụ thuộc vào nó, nền tảng sẽ chặn thao tác gỡ cài đặt cho đến khi các portal phụ thuộc được gỡ trước.

## Mở và chuyển đổi từ My portals

Thành viên sau khi đăng nhập mở **My portals** từ thanh bên chính để thấy thẻ của mọi portal đang bật mà mình có quyền truy cập; quản trị viên có thêm lối tắt **Portals** ở góc trên bên phải để mở trang quản lý:

![Trang My portals hiển thị các thẻ cho hai portal Inventory và Orders đang bật mà thành viên hiện tại được phép truy cập](https://static-docs.nocobase.com/v3/manual/platform/multi-portal-my-portals.webp)

Nhấn vào bất kỳ thẻ nào để bước vào không gian làm việc riêng của portal đó:

![Không gian làm việc của portal Inventory với logo riêng, trình chuyển portal, các trang được phép trên thanh bên và nhóm điều khiển dùng chung trên thanh tiêu đề ứng dụng](https://static-docs.nocobase.com/v3/manual/platform/multi-portal-workspace.webp)

- Góc trên bên trái hiển thị thương hiệu riêng của portal cùng **trình chuyển portal**, giúp thành viên chuyển thẳng giữa các portal được cấp quyền hoặc quay lại **My portals**.
- Thanh bên tự động ẩn những trang mà thành viên không có quyền mở. Nếu mọi trang được phép đều yêu cầu tham số bản ghi cụ thể, portal sẽ mở một trang đón hướng dẫn thành viên mở từ liên kết bản ghi.
- Góc trên bên phải giữ nguyên các công cụ dùng chung của ứng dụng như thông báo, email, Business Agent và cài đặt cá nhân.

## Phân quyền portal

Portal tái sử dụng hệ thống [Vai trò & phân quyền](../foundation/roles-and-permissions.md) sẵn có của ứng dụng — không cần tạo tài khoản riêng. Portal mới cài đặt mặc định **chỉ hiển thị với quản trị viên hệ thống** cho đến khi được cấp quyền rõ ràng.

Trong **Settings › Roles & permissions**, chọn một vai trò, mở thẻ **Portals** rồi chọn portal ở phía trên để cấu hình **công tắc tổng cùng hai thẻ con**:

1. **Công tắc tổng**: Kiểm soát việc vai trò đó có được vào portal hay không. Khi tắt, portal sẽ ẩn khỏi **My portals** và trình chuyển portal, đồng thời chặn toàn bộ trang và route API nhưng **vẫn giữ nguyên các ô đã tích chọn** nếu bạn bật lại sau này.
2. **Page access**: Kiểm soát những trang vai trò được phép mở. Bạn có thể tích chọn từng trang hoặc bật **All pages** (tự động bao gồm cả các trang thêm mới vào portal về sau). Nếu chỉ bật công tắc tổng mà chưa cấp quyền cho ít nhất một trang thì thành viên vẫn không thể vào portal.

![Mục Roles & permissions › Portals › Page access hiển thị bộ chọn portal, công tắc tổng cho Inventory, tùy chọn All pages và các ô chọn từng trang](https://static-docs.nocobase.com/v3/manual/platform/multi-portal-role-pages.webp)

3. **Business operations**: Kiểm soát các thao tác tài nguyên do máy chủ khai báo (xem, tạo, sửa, xóa, v.v.) và phạm vi dữ liệu bên trong portal. Nếu một vai trò được cấp quyền mở trang nhưng thiếu thao tác xem tương ứng, giao diện sẽ cảnh báo khoảng thiếu này để bạn bổ sung gọn gàng.

![Mục Roles & permissions › Portals › Business operations hiển thị danh sách thao tác tài nguyên trong portal Inventory](https://static-docs.nocobase.com/v3/manual/platform/multi-portal-role-operations-v2.webp)

- **Quyền quản trị so với quyền nghiệp vụ**: Quyền cài đặt, tắt hoặc gỡ cài đặt portal nằm trong nhóm quyền System settings của vai trò và chỉ áp dụng cho phiên đăng nhập tương tác của người dùng.
- **Cấp quyền portal cho API key**: Các [API key](../foundation/api-keys.md) giới hạn phạm vi có thể được cấp **công tắc tổng** và **Business operations** của portal (không bao giờ được cấp quyền truy cập trang hay quản lý portal). Một key không bao giờ vượt quá quyền của người tạo và được kiểm tra trực tiếp trên từng yêu cầu dựa theo trạng thái portal lẫn quyền hiện hành của người tạo key.

## Đóng gói và nâng cấp cùng ứng dụng

Portal được phát hành và nâng cấp như một phần của ứng dụng chủ, không đánh phiên bản riêng lẻ. Khi nâng cấp cơ sở dữ liệu của ứng dụng, chỉ các portal **đã cài đặt** mới chạy migration tăng dần; những portal chưa cài đặt không bị tác động. Hãy giữ nguyên mã nguồn và các tệp migration của những portal đã tắt hoặc đã gỡ cài đặt để các lần kiểm tra và cài đặt lại sau này diễn ra suôn sẻ.

## Nhờ coding agent thêm và mở rộng portal

Mô tả không gian nghiệp vụ bằng ngôn ngữ tự nhiên để coding agent dựng sẵn portal, các trang và cấu hình phân quyền:

```prompt
Hãy bật Multi-portal trong ứng dụng Enterprise này và thêm portal "Inventory":
- Bao gồm các trang Overview, Materials và Warehouses theo đúng mẫu bảng và ngăn kéo (drawer) chuẩn của ứng dụng;
- Tách riêng các thao tác "View materials", "Create stock-in" và "Manage warehouses" để nhân viên kho có thể xem và ghi nhận nhập kho, còn bộ phận tài chính chỉ có quyền xem.
```

## Tài liệu liên quan

- So sánh Multi-portal, Multi-app và Multi-tenant: [Tổng quan nền tảng](overview.md)
- Tách ứng dụng độc lập hoặc thực thể riêng cho từng khách hàng: [Multi-app](multi-app.md), [Đa khách thuê (Multi-tenant)](multi-tenant/overview.md)
- Cấu hình quyền theo vai trò và API key: [Vai trò & phân quyền](../foundation/roles-and-permissions.md), [API key](../foundation/api-keys.md)
- Tài liệu lập trình portal: [Phát triển › Khi nào nên viết portal](../../develop/portal/start/when-to-write.md)
