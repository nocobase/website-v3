---
title: NocoBase 2 và NocoBase 3
deprecated: true
---

## Sản phẩm và phương thức phát triển

NocoBase 2 chủ yếu duy trì các trang no-code, định nghĩa bảng dữ liệu (collection), phân quyền và quy trình công việc thông qua cấu hình trên nền tảng. Một ứng dụng NocoBase 3 Core duy trì các trang, API, logic nghiệp vụ và migration cơ sở dữ liệu ngay trong mã nguồn ứng dụng. Core cung cấp runtime, các thư viện nền tảng và plugin dưới dạng gói npm, kèm bộ Skills hướng dẫn agent sử dụng các năng lực đó.

Mã nguồn ứng dụng có thể do agent hoặc con người bảo trì. Mọi thay đổi mã đều đi qua nhánh Git, rà soát mã nguồn, kiểm thử và triển khai. Dữ liệu quản trị hằng ngày như người dùng và gán vai trò vẫn có thể lưu trong cơ sở dữ liệu và quản lý qua các trang được kết nối trong ứng dụng mà không phải lúc nào cũng cần sửa code. Xem [Core cung cấp những năng lực nào](core-capabilities.md) để hiểu rõ ranh giới giữa năng lực nền tảng và phần phát triển nghiệp vụ.

## AI Portal và ứng dụng Core

[AI Portal](https://nocode.docs.nocobase.com/ai-builder/ai-portal/) xây dựng giao diện tùy chỉnh dựa trên dữ liệu, xác thực, phân quyền và API do nền tảng no-code cung cấp. Bản thân dự án Portal chủ yếu gồm mã nguồn phía client; agent đi kèm cũng có thể dùng công cụ của nền tảng để tạo collection và cấu hình phân quyền.

Một ứng dụng V3 Core duy trì cả client, API phía máy chủ, các dịch vụ nghiệp vụ và migration cơ sở dữ liệu trong chính kho mã nguồn của mình, đồng thời tái sử dụng các năng lực của Core. Sự khác biệt nằm ở cấu trúc ứng dụng và cách bảo trì phần backend, không đơn thuần là việc có dùng AI viết code hay không. V3 không kế thừa các giao diện dựng trang no-code và mô hình hóa dữ liệu của V2. Xem [Bảng dữ liệu và khởi tạo dữ liệu](../../core/developing-apps/data-models-and-migrations.md) cho các thay đổi lược đồ.

## Đối chiếu tính năng

| NocoBase 2 | NocoBase 3 | Ghi chú |
| --- | --- | --- |
| Người dùng, vai trò và phân quyền | Các plugin xác thực, người dùng và phân quyền, cộng thêm ba plugin cho phạm vi dữ liệu mặc định, quy tắc chia sẻ và quy tắc giới hạn | Mẫu mặc định đã đăng ký các plugin liên quan; bạn kết nối các trang quản trị theo nhu cầu và tự định nghĩa thao tác nghiệp vụ cùng phạm vi dữ liệu |
| Nguồn dữ liệu và bảng dữ liệu (collection) | Thư viện nền tảng cơ sở dữ liệu và migration; cơ sở dữ liệu ngoài được nối vào như một kết nối thứ hai | Hỗ trợ SQLite, PostgreSQL, MySQL, SQL Server và Oracle; Dameng, KingbaseES và OceanBase thuộc các phiên bản thương mại |
| Trình quản lý tệp | Plugin tệp tin và thư viện nền tảng lưu trữ | Lưu trữ cục bộ, lưu trữ tương thích S3 và Alibaba Cloud OSS |
| Quy trình công việc (Workflow) | Vòng đời bản ghi (thư viện nền tảng) và plugin tác vụ định kỳ | Cấu trúc luồng xử lý được viết bằng code, không có trình thiết kế kéo thả |
| Phê duyệt | Plugin phê duyệt <span class="tag pro">Thương mại</span> | Phê duyệt nhiều cấp, tất cả cùng duyệt, một người duyệt, thêm người phê duyệt, chuyển tiếp và trả về |
| Thông báo và tin nhắn trong ứng dụng | Các plugin thông báo, tin nhắn trong ứng dụng và kênh thông báo | Tin nhắn trong ứng dụng; email (SMTP, Resend); bot nhóm Feishu và DingTalk |
| Quản lý email | Plugin hộp thư (mail) | Liên kết hộp thư cá nhân, sau đó gửi, nhận và đồng bộ email |
| AI employee và kho tri thức AI | Plugin Agents và plugin kho tri thức | Các gói phụ thuộc đã có sẵn trong mẫu mặc định; khi cần thì đăng ký plugin, kết nối giao diện và cấu hình model hoặc nguồn tri thức |
| Đa ngôn ngữ và giao diện chủ đề | Plugin đa ngôn ngữ; chủ đề (theme) nằm trong mẫu ứng dụng | |
| API key | Plugin API key | Được bật sẵn trong mẫu mặc định |
| In theo mẫu | Bộ skill in theo mẫu | Chỉ đóng vai trò hướng dẫn cho agent. Agent sẽ tự triển khai tính năng này trong ứng dụng |
| Biểu đồ, nhập xuất dữ liệu và các khối khác | Do agent triển khai trong ứng dụng | Thư viện UI cung cấp các component như bảng dữ liệu và bảng điều khiển (dashboard) |
| Nhật ký kiểm toán | Chưa khả dụng | Mục kiểm toán trong **App foundation** hiển thị chưa phát hiện nhà cung cấp nào |
| LDAP, SAML, DingTalk, WeCom, Feishu, Slack và các phương thức đăng nhập khác | Plugin xác thực | Mở rộng Better Auth cho từng nhà cung cấp và giao thức cụ thể, kèm bước cấu hình hoặc phát triển và kiểm chứng ánh xạ tài khoản cùng callback; không phải phương thức nào cũng sẵn dùng ngay |

Xem [Quản lý plugin](../../core/developing-apps/manage-plugins.md) để kiểm tra, đăng ký, cập nhật hoặc gỡ bỏ các plugin mà ứng dụng đang sử dụng.

## NocoBase 2 có tiếp tục nhận cập nhật không?

Có. NocoBase 2 và NocoBase 3 được duy trì song song. Việc ra mắt V3 không bắt buộc bạn phải chuyển đổi các ứng dụng V2 hiện có. Xem [thông tin đối tác chính thức](https://www.nocobase.com/partner/) để biết rõ chính sách này và [lịch sử phát hành NocoBase 2](https://nocode.nocobase.com/en/blog/timeline) cho các tính năng, cải tiến và bản sửa lỗi. Do kiến trúc và phương thức phát triển của hai phiên bản khác nhau, việc duy trì song song không có nghĩa là mọi tính năng đều sẽ xuất hiện ở cả hai phiên bản.

## NocoBase 3 có yêu cầu phải cài NocoBase 2 không?

Không. Một ứng dụng V3 Core có runtime, cơ sở dữ liệu và các năng lực nền tảng riêng. Ứng dụng có thể được phát triển, triển khai và vận hành độc lập mà không cần cài đặt V2.

Nếu đã có hệ thống V2, bạn có thể tích hợp nó với ứng dụng mới thông qua API hoặc các giao diện phù hợp khác. Đây là tích hợp tùy chọn, không phải phụ thuộc runtime của V3. Hãy xác định rõ ranh giới về danh tính, dữ liệu và phân quyền như hướng dẫn tại [Tích hợp hệ thống hiện có](existing-systems.md).

## Di chuyển ứng dụng hiện có

Cấu trúc của hai phiên bản khác nhau. Việc chỉ đổi số phiên bản hoặc Docker image không thể nâng cấp trực tiếp một ứng dụng V2 thành ứng dụng V3 Core. Việc di chuyển nhìn chung đồng nghĩa với xây dựng lại các trang, API, cấu trúc dữ liệu và phân quyền theo yêu cầu nghiệp vụ ban đầu, sau đó nhập dữ liệu nghiệp vụ vào.

Hãy kiểm kê các bảng và quan hệ, vai trò và phạm vi dữ liệu, quy trình công việc, tệp đính kèm cũng như các tích hợp bên ngoài trước khi di chuyển. Sau khi di chuyển, cần xác minh lại ánh xạ dữ liệu và các thao tác nghiệp vụ thực tế. Không nên mặc định rằng cấu hình no-code, cấu hình plugin hay cấu hình AI employee cũ có thể tái sử dụng trực tiếp. Xem [Thêm AI nghiệp vụ](business-ai.md) cho phần tích hợp AI và [Sao lưu, khôi phục và di chuyển dữ liệu](backup-and-migration.md) cho việc di chuyển dữ liệu.

[Hướng dẫn nâng cấp Core](../../core/developing-apps/upgrade-nocobase-core.md) dùng để cập nhật các thư viện phụ thuộc của framework và mẫu ứng dụng trong phạm vi ứng dụng V3, không phải là công cụ di chuyển tự động từ V2 lên V3.
