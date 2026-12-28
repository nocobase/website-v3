---
title: "Ứng dụng sau khi phát triển có thể triển khai và chạy độc lập không?"
deprecated: true
---

Có. Một ứng dụng nghiệp vụ xây dựng trên Core hoàn toàn có thể chạy trên máy chủ của chính bạn sau khi triển khai. Các yêu cầu nghiệp vụ hằng ngày không đi qua Studio. Việc dùng Studio để phát triển không yêu cầu ứng dụng production phải chạy bên trong Studio.

## Triển khai với Docker và PM2

Bạn có thể build một Docker image từ mã nguồn ứng dụng, hoặc cài đặt gói triển khai bằng app-installer rồi quản lý tiến trình Node.js bằng PM2. Hãy chọn phương án phù hợp với quy trình vận hành container hoặc máy chủ của đội ngũ; xem [Chọn phương thức triển khai](../../core/deployment/choose-a-deployment-method.md).

Cả hai hướng đều bao phủ từ triển khai lần đầu đến cập nhật phiên bản: [Triển khai với Docker](../../core/tutorials/deploy-with-docker.md) và [Triển khai với PM2](../../core/tutorials/deploy-with-app-installer.md). Môi trường build và môi trường chạy phải đáp ứng các yêu cầu về phiên bản, hệ điều hành và kiến trúc CPU của ứng dụng.

## Cấu hình production và dữ liệu bền vững

Hãy chuẩn bị riêng cấu hình production, cơ sở dữ liệu, các khóa ổn định và không gian lưu trữ tệp. Các bản build không tự động đóng gói kèm cơ sở dữ liệu phát triển, tệp đã tải lên hay khóa bí mật lúc chạy. Bạn cần chuyển riêng những dữ liệu cần thiết. Dữ liệu nghiệp vụ trong vùng lưu trữ bền vững phải vẫn sử dụng được sau khi tạo lại container hoặc thay thế phiên bản ứng dụng.

Các dịch vụ bên ngoài cũng cần có cấu hình production riêng. Ví dụ, AI nghiệp vụ cần một dịch vụ model khả dụng kèm thông tin xác thực truy cập. Vận hành độc lập không có nghĩa là mọi tính năng đều không có phụ thuộc bên ngoài.

## Cập nhật và bảo trì

Sau khi chỉnh sửa và kiểm thử mã nguồn, hãy build lại và cập nhật theo đúng phương thức triển khai ban đầu. Luôn sao lưu dữ liệu trước khi phát hành, sau đó kiểm tra lại dữ liệu hiện có, quyền người dùng và các thao tác nghiệp vụ trọng yếu. Xem [Phát hành phiên bản ứng dụng mới](../../core/deployment/publish-app-release.md).

Việc rollback ứng dụng không tự động hoàn tác các thay đổi trên cơ sở dữ liệu. Xem [Sao lưu, khôi phục và di chuyển dữ liệu](backup-and-migration.md) để nắm rõ phạm vi sao lưu và các yêu cầu khôi phục.
