---
title: Tổng quan triển khai production
metaDescription: "Triển khai độc lập ứng dụng NocoBase 3 trên máy chủ của bạn: so sánh Docker và PM2 (app-installer), chuẩn bị cấu hình và lưu trữ production, nắm rõ khác biệt giữa triển khai lần đầu và cập nhật phiên bản, cùng nguyên tắc kiểm tra và rollback."
---

Sau khi xây dựng và kiểm thử ứng dụng trên máy cục bộ, bạn có thể triển khai ứng dụng độc lập lên máy chủ của riêng mình. Ứng dụng NocoBase 3 sau khi build hoàn toàn tự vận hành, không phụ thuộc vào máy phát triển và phục vụ trực tiếp toàn bộ lưu lượng hằng ngày từ hạ tầng của bạn.

## Chọn phương thức triển khai

NocoBase 3 cung cấp hai phương thức triển khai chính thức trên một máy chủ đơn: **Docker** và **PM2 (`app-installer`)**. Cả hai đều có thể thực hiện **tự động thông qua coding agent cục bộ** hoặc **thủ công bằng dòng lệnh**:

| Phương thức | Cách vận hành | Phù hợp nhất với | Hướng dẫn |
| --- | --- | --- | --- |
| **Docker** | Build image production và chạy bằng Docker Compose với cấu hình cùng thư mục lưu trữ bền vững được mount từ máy chủ | Đội ngũ đã quen dùng container, container registry và cần tách biệt môi trường chặt chẽ | [Triển khai bằng Docker](docker.md) |
| **PM2 (`app-installer`)** | Đóng gói bản dựng triển khai (hoặc cài đặt gói ứng dụng đã phát hành trên npm) trên Linux; `app-installer` quản lý phiên bản phát hành, sao lưu và PM2 | Đội ngũ vận hành trực tiếp tiến trình Node.js trên máy chủ Linux mà không dùng container | [Triển khai bằng PM2 (app-installer)](pm2.md) |

Dù chọn phương thức nào, bạn đều cần cấu hình tên miền, HTTPS và reverse proxy phía trước khi mở truy cập công khai (xem [Cấu hình reverse proxy và HTTPS](reverse-proxy.md)). Để mở rộng ngang trên nhiều máy chủ hoặc Kubernetes, hãy xem tiếp [Triển khai cụm](../cluster/overview.md).

## Trước khi triển khai

Hãy rà soát bốn yếu tố cốt lõi trước khi đưa lên vận hành:

- **Mã nguồn build được và đã qua kiểm thử**: Các bài test đều đạt, `pnpm-lock.yaml` đã được commit, và nền tảng build mục tiêu (như `linux-x64` hoặc `linux-arm64`) khớp với máy chủ. Với PostgreSQL, MySQL hoặc cơ sở dữ liệu khác ngoài SQLite, hãy cài driver tương ứng vào mục `dependencies` của production trước khi build.
- **Phương án máy chủ và điểm truy cập**: Xác định sẵn thư mục triển khai, cổng lắng nghe, đường dẫn mount (mặc định `/main`) và origin công khai (`app.publicOrigin`). Chuẩn bị sẵn tên miền, chứng chỉ TLS và reverse proxy trước khi cho phép truy cập từ bên ngoài.
- **Cấu hình và khóa bí mật riêng cho production**: Khởi tạo tệp `config.yml` riêng trên máy chủ, bảo vệ tệp `secrets.keys` được sinh ra và tuyệt đối không commit các tệp chứa bí mật lên Git (xem [Cấu hình ứng dụng](../configuration.md)).
- **Lưu trữ bền vững và sao lưu**: Xác định rõ nơi lưu cơ sở dữ liệu và tệp tải lên (hoặc object storage), cùng quy trình sao lưu và khôi phục tương ứng.

> [!IMPORTANT]
> **Bản dựng không mang theo dữ liệu hay khóa bí mật từ môi trường phát triển**: Cả Docker image lẫn gói lưu trữ `dist.tar.gz` đều không chứa cơ sở dữ liệu dev cục bộ, tệp tải lên hay khóa dev. Trên cơ sở dữ liệu mới, các bản migration và dữ liệu khởi tạo bắt buộc sẽ tự động chạy, còn các bản ghi nghiệp vụ mẫu, tài khoản thử nghiệm hoặc vai trò tùy chỉnh tạo thủ công khi phát triển sẽ không được sao chép sang.

## Triển khai lần đầu so với phát hành phiên bản mới

Khi phát hành các bản cập nhật tính năng tiếp theo, bạn chỉ cần build lại và cập nhật theo đúng phương thức triển khai hiện tại mà không khởi tạo lại cấu hình hay cơ sở dữ liệu:

| Khía cạnh | Triển khai lần đầu | Phát hành phiên bản mới |
| --- | --- | --- |
| **Thư mục và cấu hình** | Chuẩn bị thư mục trống sạch; khởi tạo `config.yml` và tài khoản quản trị ban đầu | Tái sử dụng thư mục, `config.yml` và `secrets.keys` hiện có; không chạy lại `config init` |
| **Cơ sở dữ liệu và tệp tin** | Chạy migration và dữ liệu khởi tạo bắt buộc trên cơ sở dữ liệu mới; kiểm tra quyền ghi của thư mục lưu trữ | Sao lưu cơ sở dữ liệu, cấu hình và tệp tải lên trước; xem trước và áp dụng các migration mới |
| **Quy trình Docker** | Build và chuyển image → mount `config.yml` và `storage/` → khởi chạy Compose | Build tag mới → sao lưu → cập nhật tag image trong Compose và tạo lại container |
| **Quy trình PM2** | Build gói lưu trữ `--tar` (hoặc dùng `--app`) → `app-installer install` → `pm2 startup` | Build và tải lên gói lưu trữ mới → chạy `app-installer upgrade` để xem trước, sao lưu và chuyển phiên bản |

Khi nâng cấp framework NocoBase hoặc các gói plugin chính thức, hãy hoàn tất việc nâng cấp gói phụ thuộc và kiểm thử tương thích ngay trên mã nguồn trước (xem [Nâng cấp và bảo trì](../upgrade.md)), sau đó triển khai theo quy trình phát hành phiên bản ở trên.

## Nguyên tắc kiểm tra và rollback

- **Không chỉ dựa vào health check**: Endpoint `/main/api/healthz` trả về `ok: true` mới chỉ xác nhận tiến trình đang chạy. Sau mỗi lần triển khai ban đầu hoặc cập nhật phiên bản, hãy kiểm tra trực tiếp qua URL công khai thực tế: **đăng nhập và tải lại phiên, thao tác đọc/ghi nghiệp vụ cốt lõi, phân quyền của người dùng thông thường, tải lên/tải xuống tệp và độ bền vững dữ liệu sau khi khởi động lại hoặc tạo lại container**.
- **Rollback mã nguồn không rollback dữ liệu**: Quay lại image hoặc bản phát hành cũ chỉ khôi phục mã ứng dụng—**không hoàn tác các migration cơ sở dữ liệu đã áp dụng và không giữ lại dữ liệu ghi mới sau thời điểm sao lưu**. Hãy luôn giữ lại image/gói lưu trữ trước đó, cấu hình tương ứng cùng bản sao lưu cơ sở dữ liệu và tệp tin cùng thời điểm trước mỗi đợt phát hành.

## Tài liệu liên quan

- Triển khai bằng container: [Triển khai bằng Docker](docker.md)
- Triển khai tiến trình Node.js trên Linux: [Triển khai bằng PM2 (app-installer)](pm2.md)
- Thiết lập tên miền, HTTPS và proxy WebSocket: [Cấu hình reverse proxy và HTTPS](reverse-proxy.md)
- Các lớp cấu hình, kho lưu trữ runtime và khóa chính: [Cấu hình ứng dụng](../configuration.md)
- Nâng cấp framework và mở rộng quy mô: [Nâng cấp phiên bản](../upgrade.md) và [Tổng quan triển khai cụm](../cluster/overview.md)
