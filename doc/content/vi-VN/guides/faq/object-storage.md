---
title: "Có thể lưu tệp trên Alibaba Cloud OSS hoặc các dịch vụ lưu trữ đối tượng khác không?"
deprecated: true
---

Có. Thư viện lưu trữ của Core cung cấp sẵn driver `oss` nguyên bản và driver `s3` cho các dịch vụ tương thích S3. Plugin tệp tin bổ sung thêm bản ghi tệp, tính năng tải lên, tải xuống và kiểm soát quyền truy cập ở lớp trên các driver lưu trữ. Xem [Lưu trữ tệp và các driver](../../core/framework/file-storage.md) và [Quản lý tệp](../../core/using-plugins/data-and-files/file-management.md).

Đối với Alibaba Cloud OSS, hãy thêm một ổ đĩa với `driver: oss` trong `drive.disks`, cấu hình bucket, region và thông tin xác thực phía máy chủ, sau đó chọn nó qua `drive.default` hoặc cấu hình tệp của tính năng nghiệp vụ tương ứng. Sử dụng thông tin xác thực AccessKey hoặc ECS RAM Role khi môi trường chạy đáp ứng điều kiện. Xem [cấu hình driver OSS](https://github.com/nocobase/nocobase/blob/2d79f24347b38e9286ffc5eac0ba451d7dae2841/packages/libs/drive/skills/nocobase-drive/references/oss.md) để biết chi tiết các trường cấu hình và yêu cầu mạng.

Hãy giữ các khóa bí mật trong cấu hình phía máy chủ. Thiết lập riêng chính sách truy cập bucket và quyền tệp ở tầng ứng dụng, sau đó kiểm chứng cả thao tác tải lên, tải xuống lẫn trường hợp người dùng không có quyền truy cập. Việc thay đổi ổ đĩa mặc định chỉ áp dụng cho các thao tác tệp mới dùng ổ đĩa mặc định đó; nó không tự di chuyển các đối tượng hiện có hay cập nhật bản ghi tệp. Quá trình di chuyển còn đòi hỏi sao chép đối tượng và cập nhật lại bản ghi.
