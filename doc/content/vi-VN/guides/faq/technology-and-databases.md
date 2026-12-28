---
title: "NocoBase 3 sử dụng frontend, backend và cơ sở dữ liệu nào?"
deprecated: true
---

Ứng dụng Core sử dụng React ở frontend và Node.js ở phía máy chủ, với Hono đảm nhận định tuyến HTTP. Giao diện mặc định tuân theo các quy ước component của shadcn/ui. Bạn có thể tái sử dụng các component của ứng dụng và NocoBase UI Library, đồng thời tùy chỉnh giao diện thông qua chủ đề (theme). Xem [Client runtime](../../core/framework/runtime/client.md), [Server runtime](../../core/framework/runtime/server.md) và [Chủ đề và kiểu dáng](../../core/developing-apps/themes-and-styles.md).

Bạn có thể chọn trong số các driver cơ sở dữ liệu được hỗ trợ: SQLite, PostgreSQL, MySQL/MariaDB, SQL Server và Oracle. Các driver cho Dameng, KingbaseES và OceanBase yêu cầu giấy phép thương mại tương ứng và có các giới hạn về chế độ tương thích hoặc tính năng thử nghiệm. Xem [Hỗ trợ cơ sở dữ liệu và mức độ tương thích](../../core/developing-apps/compatibility.md) để biết chi tiết phiên bản, driver và điều kiện áp dụng.

Mẫu mặc định dùng SQLite, nhưng không bắt buộc cho mọi ứng dụng. Bạn có thể cài đặt driver khác và cấu hình kết nối khi tạo ứng dụng; xem [Tạo ứng dụng với cơ sở dữ liệu khác](../../core/developing-apps/database-configuration.md). Việc thay đổi cấu hình kết nối hoặc hệ quản trị (dialect) không tự di chuyển dữ liệu hiện có. Hãy lên kế hoạch [di chuyển dữ liệu](backup-and-migration.md) riêng biệt.
