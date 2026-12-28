---
title: Multi-app
metaDescription: "Tách các hệ thống nghiệp vụ độc lập với NocoBase Enterprise Multi-app: gói bản dựng tập trung, runtime node, thực thể chạy theo nhu cầu, SSO cho ứng dụng ngoài, My Apps cùng thanh chuyển ứng dụng và ranh giới phân quyền rõ ràng."
minimumEdition: enterprise
---

Sử dụng **Multi-app** khi các hệ thống nghiệp vụ như CRM, vận hành kho và tài chính cần đội ngũ phát triển riêng, cơ sở dữ liệu và cấu hình độc lập, cũng như lịch phát hành riêng — trong khi nhân sự vẫn chỉ cần đăng nhập một lần bằng tài khoản nền tảng duy nhất và chuyển đổi mượt mà giữa các ứng dụng.

## Vai trò và khái niệm cốt lõi

Multi-app kết hợp một **ứng dụng chính (Main app)** với số lượng tùy ý các **ứng dụng con (child app)** độc lập và **ứng dụng bên ngoài (external application)**:

::figure architecture-style+architecture-apps | Ứng dụng chính quản lý tài khoản, SSO và lưu trữ vận hành; mỗi ứng dụng con chạy độc lập với cơ sở dữ liệu riêng.

| Khái niệm | Trách nhiệm |
| --- | --- |
| **Main app** | Mặt phẳng điều khiển và cổng vào thống nhất: quản lý tài khoản nền tảng, OIDC platform SSO, **My Apps** và **Settings › Application hosting** |
| **Ứng dụng con được host** | Ứng dụng Enterprise phát triển độc lập với mã nguồn, cơ sở dữ liệu, cấu hình và phiên bản riêng (bên trong vẫn có thể bật [Multi-portal](multi-portal.md)) |
| **Build artifact & phiên bản** | Các gói bản dựng bất biến được tải lên; một phiên bản có thể triển khai thành nhiều thực thể cô lập |
| **Runtime node** | Các máy chủ chạy thực thể ứng dụng — gồm **Local Host** tích hợp sẵn và các **remote node** gắn thêm qua daemon gọn nhẹ |
| **Ứng dụng bên ngoài** | Ứng dụng NocoBase chạy độc lập, công cụ bên thứ ba hỗ trợ OIDC hoặc ứng dụng web thông thường đặt ở nơi khác, được đăng ký để có lối vào thống nhất và tùy chọn platform SSO |

Vòng đời lưu trữ ứng dụng chuẩn gồm: **tải lên build artifact bất biến → tạo thực thể cô lập trên runtime node → cấp quyền truy cập theo vai trò → mở từ My Apps với đăng nhập một lần**. Việc tải lên phiên bản mới không bao giờ tự động thay đổi các thực thể đang chạy.

> Multi-app là năng lực thuộc bản Enterprise (đăng ký giấy phép thương mại qua NocoBase Customer Portal). Bạn có thể yêu cầu coding agent khởi tạo Main app, ứng dụng con, hoặc bật Multi-app trên dự án Enterprise hiện có. Trước khi đưa lên production, hãy chốt tên miền công khai ổn định và cấu hình chuyển tiếp cả đường dẫn của Main app lẫn đường dẫn gắn (mount path) của các ứng dụng con (bao gồm WebSocket) qua [reverse proxy](../operations/deployment/reverse-proxy.md).

## Lưu trữ và vận hành ứng dụng con

Quản trị viên quản lý **Build artifacts**, **Application instances**, **External applications**, **Runtime nodes** và **Deployment records** tại **Settings › Application hosting**.

### 1. Build artifact và phiên bản bất biến

Trong **Application hosting › Build artifacts**, bạn có thể tải trực tiếp gói bản dựng của ứng dụng con ngay trên giao diện quản trị hoặc đẩy tự động từ CI / CLI triển khai:

![Trang Settings › Application hosting › Build artifacts liệt kê các gói ứng dụng, phiên bản mới nhất, số lượng phiên bản, số thực thể và nút Upload build artifact](https://static-docs.nocobase.com/v3/manual/platform/multi-app-build-artifacts.webp)

- Các phiên bản đã phát hành là bất biến; bạn có thể kiểm tra hệ điều hành đích, kiến trúc CPU, phiên bản Node.js yêu cầu và các biến cấu hình khai báo của từng phiên bản.
- Bạn có thể đánh dấu ngừng dùng (deprecate) các phiên bản cũ để chặn tạo thực thể mới hoặc nâng cấp lên bản đó (không ảnh hưởng thực thể đang chạy), khôi phục lại nếu cần, hoặc xóa hẳn khi không còn thực thể hay lịch sử nào tham chiếu.

### 2. Thực thể ứng dụng: cập nhật cấu hình nóng, tự ngủ theo nhu cầu và xóa an toàn

Khi tạo thực thể trong **Application instances**, bạn chọn gói ứng dụng, phiên bản, node chạy và chỉ định một **cơ sở dữ liệu cô lập** (dùng SQLite để thử nhanh; dùng cơ sở dữ liệu PostgreSQL hoặc MySQL riêng cho từng thực thể trên production). Sau khi triển khai lần đầu hoàn tất, hãy **lưu lại mật khẩu quản trị viên ban đầu** từ thông báo ở trang chi tiết thực thể (sau khi xác nhận đã lưu, Main app sẽ không còn giữ mật khẩu này).

Các thao tác vận hành thường ngày được thực hiện ngay trong trang chi tiết thực thể:

- **Khởi động, dừng, khởi động lại & mở rộng theo nhu cầu**: Dừng thực thể vẫn giữ nguyên toàn bộ dữ liệu và cấu hình. Các thực thể nhàn rỗi hoặc ít lưu lượng có thể tự động dừng để thu hồi bộ nhớ và tự thức dậy khi có lượt truy cập kế tiếp.
- **Cập nhật cấu hình không cần khởi động lại**: Xem trước cách thay đổi cấu hình được áp dụng trước khi lưu — thay đổi cấu hình động sẽ áp dụng nóng vào thực thể đang chạy **mà không cần khởi động lại**, còn thay đổi biến môi trường hoặc tham số khởi động sẽ yêu cầu xác nhận sao lưu và triển khai lại một cách an toàn.
- **Nâng cấp có kiểm soát, sao lưu & di chuyển**: Nâng cấp thực thể lên phiên bản mới theo lịch của bạn, chạy sao lưu toàn bộ hoặc khôi phục khi node có sẵn công cụ cơ sở dữ liệu, hoặc di chuyển thực thể giữa các node đang trực tuyến.
- **Xóa an toàn**: Mặc định, xóa thực thể chỉ gỡ bỏ tài nguyên chạy mà **vẫn giữ lại dữ liệu lưu trữ**; để xóa sạch dữ liệu cục bộ, bạn phải chủ động tích chọn tùy chọn dọn dữ liệu và nhập lại ID thực thể.

### 3. Local node, remote node, phê duyệt và nhật ký

Tại **Application hosting › Runtime nodes**, bạn theo dõi trạng thái sẵn sàng, địa chỉ lắng nghe, số thực thể đang hoạt động và tải bộ nhớ của từng node:

![Trang Application hosting › Runtime nodes hiển thị Local Host cùng nhiều remote node production và staging với mức tải trực tiếp, số lượng thực thể và nút Add remote node](https://static-docs.nocobase.com/v3/manual/platform/multi-app-runtime-nodes.webp)

- **Local Host**: Tự động khởi chạy cùng Main app để lưu trữ ứng dụng ngay không cần cài thêm.
- **Remote node**: Nhấn **Add remote node** và làm theo trình hướng dẫn để cài daemon gọn nhẹ lên các máy chủ Linux bổ sung; lưu lượng trình duyệt vẫn đi qua cổng vào thống nhất của Main app.
- **Chính sách node & phê duyệt triển khai**: Bật/tắt việc cho phép node nhận triển khai mới, cấu hình thu hồi bộ nhớ khi áp lực cao, hoặc bật **phê duyệt triển khai** — yêu cầu một quản trị viên có thẩm quyền **thứ hai** phê duyệt thao tác tạo mới, nâng cấp, sửa cấu hình và xóa (người khởi tạo không được tự phê duyệt).
- **Hai luồng nhật ký tách biệt**: Kiểm tra **Deployment records / deployment logs** khi gặp lỗi giải nén, migration hoặc kích hoạt (các lần triển khai bị gián đoạn có thể tiếp tục từ bản ghi); kiểm tra **Runtime logs** của thực thể khi xử lý lỗi ứng dụng.

## Gắn kết ứng dụng bên ngoài

Những hệ thống đang chạy độc lập trên máy chủ khác không cần phải di chuyển sang cơ chế lưu trữ của nền tảng — chỉ cần đăng ký chúng trong **Application hosting › External applications**:

![Trang Application hosting › External applications hiển thị BI Analytics dùng Platform SSO và Partner Portal dùng Own sign-in](https://static-docs.nocobase.com/v3/manual/platform/multi-app-external-apps.webp)

| Phương thức đăng nhập | Phù hợp với | Nền tảng cung cấp |
| --- | --- | --- |
| **Own sign-in (link)** | Ứng dụng web, SaaS bên thứ ba hoặc công cụ giữ cơ chế đăng nhập riêng | Thẻ lối vào trong **My Apps** mở thẳng URL đích |
| **Platform SSO** | Ứng dụng NocoBase độc lập hoặc hệ thống bên thứ ba hỗ trợ OIDC | Thông tin OIDC client riêng (secret chỉ hiển thị một lần khi cấp) để đăng nhập một lần |

Tắt một ứng dụng bên ngoài sẽ ẩn thẻ của nó và chặn phiên đăng nhập SSO mới mà không tác động tới hệ thống bên ngoài; gỡ liên kết sẽ thu hồi OIDC client và xóa toàn bộ quyền cấp theo vai trò.

## My Apps, thanh chuyển ứng dụng và ranh giới phân quyền

### Cổng khởi chạy thống nhất và chuyển đổi mượt mà

Thành viên mở **My Apps** từ thanh bên chính để khởi chạy mọi ứng dụng con được host và ứng dụng bên ngoài mà mình được cấp quyền:

![Không gian My Apps hiển thị các ứng dụng con được host và ứng dụng bên ngoài kèm nhãn Hosted/External và Platform sign-in/Own sign-in](https://static-docs.nocobase.com/v3/manual/platform/multi-app-my-apps.webp)

Khi đang ở trong bất kỳ ứng dụng con nào kết nối qua Platform SSO, nhấn **App switcher** ở góc trên bên phải để chuyển thẳng sang ứng dụng được phép khác hoặc quay về **My Apps** mà không phải đăng nhập lại:

![Thanh chuyển ứng dụng trên tiêu đề trong một ứng dụng con được host, cho phép chuyển nhanh giữa các ứng dụng được cấp quyền trong khi ứng dụng con vẫn duy trì người dùng và vai trò độc lập](https://static-docs.nocobase.com/v3/manual/platform/multi-app-child-switcher.webp)

### Cấp quyền ứng dụng theo vai trò và công tắc lối vào/SSO độc lập

Trong **Settings › Roles & permissions**, mở thẻ **Applications** của một vai trò để bật hoặc tắt quyền truy cập cho từng thực thể được host hoặc ứng dụng bên ngoài:

![Thẻ Roles & permissions › Applications bật tắt quyền truy cập của vai trò đối với các thực thể được host và ứng dụng bên ngoài](https://static-docs.nocobase.com/v3/manual/platform/multi-app-role-applications.webp)

- Vai trò thường mới tạo mặc định không có quyền truy cập ứng dụng nào; các [API key](../foundation/api-keys.md) giới hạn phạm vi chỉ có thể chọn trong số những ứng dụng mà người tạo key được phép vào.
- Trên thẻ truy cập nền tảng của từng thực thể hoặc ứng dụng bên ngoài, **Platform entry** và **Platform SSO** là hai công tắc độc lập: tắt lối vào sẽ ẩn quyền truy cập, còn tắt SSO vẫn giữ nguyên thông tin cấu hình và chuyển về đăng nhập cục bộ của ứng dụng con.

### Ranh giới bảo mật: đăng nhập thống nhất ≠ quyền trong ứng dụng con

- **Platform SSO chỉ xác minh danh tính — không bao giờ cấp quyền nghiệp vụ hay quyền quản trị bên trong ứng dụng con.** Quản trị viên của Main app không mặc nhiên trở thành quản trị viên của ứng dụng con.
- Sau khi đăng nhập qua SSO, những gì thành viên được xem hoặc chỉnh sửa trong ứng dụng con hoàn toàn do **Roles & permissions** của chính ứng dụng con đó quyết định (như minh họa trong ảnh thanh chuyển ứng dụng ở trên).
- Mỗi ứng dụng con được host luôn giữ lại lối đăng nhập khôi phục cục bộ để quản trị viên ban đầu có thể thiết lập vai trò hoặc khôi phục quyền truy cập khi platform SSO gặp sự cố.

## Nhờ coding agent đóng gói và phát hành ứng dụng con

Bạn có thể yêu cầu coding agent bằng ngôn ngữ tự nhiên để đóng gói, tải lên và triển khai theo từng giai đoạn ngay từ kho mã nguồn của ứng dụng con:

```prompt
Hãy build và tải ứng dụng con "Warehouse Ops" lên nền tảng Main, cập nhật thực thể staging trên node kiểm thử trước, rồi xác nhận ứng dụng khởi chạy ổn định trước khi hướng dẫn tôi cách phát hành lên production.
```

## Tài liệu liên quan

- So sánh Multi-portal, Multi-app và Multi-tenant: [Tổng quan nền tảng](overview.md)
- Chia nhiều không gian làm việc trong cùng một ứng dụng: [Multi-portal](multi-portal.md)
- Triển khai SaaS theo mô hình mỗi khách hàng một thực thể riêng: [Đa khách thuê (Multi-tenant)](multi-tenant/overview.md)
- Cấu hình đường dẫn proxy và chuyển tiếp WebSocket: [Cấu hình reverse proxy và HTTPS](../operations/deployment/reverse-proxy.md)
- Kiểm soát truy cập theo vai trò và API key: [Vai trò & phân quyền](../foundation/roles-and-permissions.md), [API key](../foundation/api-keys.md)
