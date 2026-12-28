---
title: "Làm sao tích hợp với hệ thống Java, Spring Boot hoặc hệ thống nghiệp vụ hiện có?"
deprecated: true
---

Bạn có thể giữ nguyên các hệ thống hiện có và để ứng dụng Core gọi API của chúng nhằm bổ sung các trang nghiệp vụ hoặc tính năng mới. Ví dụ, Spring Boot có thể tiếp tục quản lý các dịch vụ chất lượng và thiết bị, trong khi ứng dụng NocoBase hiển thị dữ liệu, gửi thao tác và kết nối tương tác người dùng. Xem [Dịch vụ phía máy chủ](../../core/developing-apps/server-business-services.md) để biết nên đặt mã tích hợp ở đâu.

Hãy ưu tiên gọi API của dịch vụ gốc cho những thao tác ghi do dịch vụ đó làm chủ, nhằm giữ nguyên cơ chế kiểm tra hợp lệ, giao dịch (transaction) và quy trình nghiệp vụ sẵn có. Cần định nghĩa rõ cơ chế ánh xạ tài khoản, phân quyền, thử lại và xử lý gửi trùng giữa các hệ thống. Một giao dịch cơ sở dữ liệu cục bộ của NocoBase không thể tự động bao gồm lời gọi tới một dịch vụ từ xa.

Để truy cập trực tiếp vào cơ sở dữ liệu hiện có, hãy sử dụng kết nối với `schemaManagement: 'external'` để hệ thống gốc tiếp tục nắm quyền quản lý lược đồ. Lưu ý rằng `external` không đồng nghĩa với chỉ đọc: thông tin xác thực cơ sở dữ liệu và phân quyền ứng dụng vẫn là yếu tố quyết định quyền truy cập. Xem [Kết nối cơ sở dữ liệu hiện có](../../core/developing-apps/existing-databases.md).

Bạn có thể tích hợp nền tảng định danh sẵn có thông qua cơ chế mở rộng [xác thực](../../core/using-plugins/authentication/sign-in.md), triển khai luồng đăng nhập và ánh xạ tài khoản theo giao thức của nền tảng đó. Dùng chung danh tính không tự động đồng bộ phân quyền nghiệp vụ; cần xác định rõ ranh giới phân quyền ở cả hai phía.
