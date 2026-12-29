---
title: Triển khai ứng dụng
metaDescription: "Yêu cầu agent đóng gói image itam-lite từ Dockerfile sẵn có của ứng dụng và chạy trên máy chủ bằng Docker Compose; cấu hình, dữ liệu và image được tách biệt hoàn toàn để ứng dụng vận hành độc lập sau khi đưa vào hoạt động."
deprecated: true
---

Trong quá trình phát triển, `itam-lite` chạy ở chế độ `pnpm dev` cùng cơ sở dữ liệu phát triển. Chương này triển khai ứng dụng lên máy chủ bằng Docker để ứng dụng chạy độc lập. Bản thân ứng dụng đã đi kèm tệp `Dockerfile` và skill triển khai `nocobase-deployment`, nên agent sẽ làm theo đúng chuẩn đó. Để cân nhắc giữa Docker và PM2, xem [Chọn phương thức triển khai](../core/deployment/choose-a-deployment-method.md).

## 1. Chuẩn bị máy chủ

Một máy chủ Linux đã cài sẵn Docker cùng plugin Docker Compose, và máy phát triển có thể kết nối tới qua SSH. Hãy chốt trước thư mục triển khai, URL truy cập và mật khẩu quản trị viên. Tên miền, HTTPS và reverse proxy được cấu hình trực tiếp trên máy chủ.

## 2. Yêu cầu agent triển khai

Mở một phiên làm việc mới trong thư mục `itam-lite` và thay các phần nằm trong dấu ngoặc nhọn:

```prompt
Triển khai ứng dụng này bằng Docker lên máy chủ <user>@<địa-chỉ-máy-chủ>, đặt tại thư mục <đường-dẫn>/itam-lite, với URL https://<tên-miền>/itam/ và một cơ sở dữ liệu trống mới.
Lưu cấu hình và dữ liệu ngay trong thư mục triển khai để khi tạo lại container không làm mất bất kỳ dữ liệu nào. Tôi sẽ gửi mật khẩu quản trị viên riêng; tuyệt đối không ghi mật khẩu vào code hay báo cáo.
Sau khi triển khai, hãy đăng nhập, tạo thử một thiết bị, tạo lại container và xác nhận thiết bị đó vẫn còn nguyên. Cuối cùng, cho tôi biết những phần nào chưa được cấu hình, chẳng hạn HTTPS.
```

Những gì agent đã thực hiện:

| Bước | Nội dung thực hiện |
| --- | --- |
| Build | Build thư mục `dist/` trên máy phát triển đúng với nền tảng kiến trúc của máy chủ, đóng gói thành image `itam-lite:1` bằng `Dockerfile`, rồi chuyển sang máy chủ |
| Cấu hình | Trong thư mục triển khai, sinh tệp `config/config.yml` (bao gồm app secret) bằng lệnh có sẵn trong image và thiết lập mật khẩu quản trị viên |
| Khởi chạy | Tạo tệp `compose.yml`: gắn tệp cấu hình ở chế độ chỉ đọc vào `/app/config.yml`, gắn thư mục `storage/` vào `/app/storage` và đặt `APP_BASE_PATH` là `/itam` |
| Kiểm tra | Chạy `config check --connect` để kiểm tra cấu hình cùng kết nối cơ sở dữ liệu, rồi chạy `up -d --wait` để chờ đến khi health check đạt |

Để xem đầy đủ từng lệnh và toàn bộ tệp Compose, xem [Triển khai với Docker](../manual/operations/deployment/docker.md).

## 3. Tách biệt cấu hình, dữ liệu và image

| | Vị trí lưu trữ | Cách bảo quản |
| --- | --- | --- |
| Image | `itam-lite:1` trên máy chủ hoặc trên image registry | Mỗi phiên bản mang một tag riêng; có thể build lại từ mã nguồn bất cứ lúc nào |
| Cấu hình | `config/config.yml` trong thư mục triển khai | Chứa khóa bí mật nên tuyệt đối không đưa vào kho mã nguồn hay image; sao lưu cùng với cơ sở dữ liệu và không sinh lại |
| Dữ liệu | `storage/` trong thư mục triển khai: cơ sở dữ liệu SQLite và các tệp tải lên | Sao lưu định kỳ và luôn sao lưu trước mỗi lần nâng cấp |

Cơ sở dữ liệu mới chỉ chứa các bảng do migration tạo ra, tài khoản quản trị viên ban đầu và ba vai trò mặc định. Tài khoản của Alice, Ben, Cathy cùng các thiết bị và yêu cầu tạo lúc phát triển sẽ không đi theo; sau khi ứng dụng đi vào hoạt động, hãy tạo người dùng thực tế trong **System settings › Users** và gán vai trò cho họ.

## 4. Xác minh

Mở `https://<tên-miền>/itam/`, đăng nhập bằng tài khoản quản trị viên và tạo thử một thiết bị:

![Danh mục thiết bị sau khi triển khai](https://static-docs.nocobase.com/20261030-itam-lite-deploy-docker-devices.webp)

Sau khi agent tạo lại container, thiết bị vừa tạo vẫn còn nguyên và phiên đăng nhập cũng được giữ nguyên.

Khi phát hành phiên bản mới, hãy build một image mang tag mới, sao lưu thư mục triển khai trước rồi mới thay thế image trong khi vẫn giữ nguyên cấu hình và dữ liệu hiện có; xem [Phát hành phiên bản mới](../manual/operations/deployment/docker.md).

## 5. Ghi chép lại cách triển khai

Quá trình triển khai không thay đổi mã nguồn. Hãy yêu cầu agent ghi lại phương thức triển khai cùng kết quả xác minh vào tệp README.

**Tiêu chí hoàn thành**: URL truy cập mở được và quản trị viên đăng nhập thành công; thiết bị tạo trước khi tạo lại container vẫn còn sau khi khởi động lại; `config.yml` và cơ sở dữ liệu nằm trong thư mục triển khai trên máy chủ, không nằm trong image hay kho mã nguồn.
