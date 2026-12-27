---
title: Cấu hình lưu trữ
metaDescription: Cấu hình ổ đĩa cục bộ, dịch vụ lưu trữ đối tượng tương thích S3 hoặc Alibaba Cloud OSS cho tệp đính kèm nhiệm vụ, skill và artifact phát hành của Studio cùng giới hạn kích thước tải lên.
---

Studio có thể lưu tệp đính kèm nhiệm vụ và hội thoại, tệp thư viện skill cũng như artifact bản build phát hành trên ổ đĩa cục bộ, dịch vụ lưu trữ đối tượng tương thích S3 hoặc Alibaba Cloud OSS. Bạn có thể tách riêng dữ liệu người dùng tải lên với artifact bản build cho phù hợp kiến trúc triển khai và cấu hình độc lập giới hạn kích thước tệp cho từng ổ đĩa.

Để xem các nguyên tắc chung khi chỉnh sửa, gộp cấu hình và tạo lại container sau khi thay đổi `config.yml`, xem [Tài liệu tham khảo cấu hình](config.md). Dưới đây là các driver lưu trữ được hỗ trợ cùng mẫu cấu hình sẵn sàng gộp vào tệp cấu hình:

| Driver (`driver`) | Hệ thống lưu trữ đích | Tệp đính kèm tải lên | Artifact phát hành |
| --- | --- | --- | --- |
| `fs` | Ổ đĩa cục bộ bền vững hoặc phân vùng gắn chung | Hỗ trợ | Hỗ trợ |
| `s3` | Amazon S3 và các dịch vụ tương thích S3 (MinIO, R2, v.v.) | Hỗ trợ | Hỗ trợ |
| `oss` | API gốc của Alibaba Cloud OSS | Hỗ trợ | Chưa hỗ trợ tham chiếu theo tên ổ đĩa |

## Lưu trữ trên ổ đĩa cục bộ

Studio mặc định dùng hệ thống tệp cục bộ (`driver: fs`). Khi triển khai bằng Docker, luôn gắn (mount) `/app/storage` vào một thư mục bền vững trên máy chủ và đảm bảo tiến trình Studio có quyền đọc/ghi:

```yaml
drive:
  default: local
  disks:
    local:
      driver: fs
      location: /app/storage
      visibility: private
```

Với các triển khai không dùng Docker, hãy đặt `location` trỏ tới thư mục lưu trữ bền vững của bạn.

## Lưu trữ đối tượng tương thích S3

Với Amazon S3, MinIO, Cloudflare R2 và các dịch vụ tương thích S3 khác, cấu hình `driver: s3` ở chế độ riêng tư:

```yaml
drive:
  default: s3
  disks:
    s3:
      driver: s3
      bucket: example-studio-files
      region: us-east-1
      supportsACL: false
      visibility: private
      credentials:
        accessKeyId: replace-with-access-key-id
        secretAccessKey: replace-with-access-key-secret
```

| Trường | Mô tả |
| --- | --- |
| `bucket` / `region` | Tên bucket và khu vực (region) |
| `endpoint` | URL endpoint dịch vụ cho MinIO, Cloudflare R2 hoặc dịch vụ tương thích S3 khác; bỏ trống với Amazon S3 |
| `forcePathStyle` | Đặt thành `true` khi dịch vụ yêu cầu URL bucket dạng path-style |
| `supportsACL` | Đặt thành `false` với các bucket đã tắt ACL cấp đối tượng |
| `credentials` | Cặp khóa truy cập; đặt thành `{}` để dùng chuỗi xác thực mặc định của AWS SDK (như IAM role) |

Hãy đảm bảo bản thân bucket được thiết lập ở chế độ riêng tư trong bảng điều khiển đám mây — thuộc tính `visibility: private` không thay đổi chính sách bucket từ xa.

## Alibaba Cloud OSS

Alibaba Cloud OSS sử dụng driver gốc `driver: oss`. Lưu ý trường khóa bí mật của driver này có tên là `accessKeySecret` (khác với `secretAccessKey` của S3):

```yaml
drive:
  default: oss
  disks:
    oss:
      driver: oss
      bucket: example-studio-files
      region: oss-cn-hangzhou
      visibility: private
      credentials:
        accessKeyId: replace-with-access-key-id
        accessKeySecret: replace-with-access-key-secret
```

| Trường | Mô tả |
| --- | --- |
| `region` | Mã khu vực có tiền tố `oss-`, ví dụ `oss-cn-hangzhou` |
| `internal` | Đặt thành `true` để kết nối qua endpoint nội bộ của Alibaba Cloud (yêu cầu mạng có thể truy cập được) |
| `domain` | Tên miền HTTPS tùy chỉnh gắn với bucket (không kèm đường dẫn) |
| `timeout` | Thời gian chờ yêu cầu tính bằng mili-giây (mặc định: `600000`) |
| `supportsACL` | Có kiểm soát quyền truy cập đối tượng thông qua ACL hay không |

Nếu Studio chạy trên máy chủ Alibaba Cloud ECS có gắn RAM role, hãy dùng xác thực bằng vai trò máy chủ thay vì lưu khóa tĩnh (không trộn khóa tĩnh cùng với `provider`):

```yaml
credentials:
  provider: aliyun-ecs-ram-role
  # roleName: studio-storage # Tùy chọn; tự động phát hiện từ metadata của máy chủ nếu bỏ trống
```

## Giới hạn kích thước

### Giới hạn kích thước mỗi tệp đính kèm

Giới hạn kích thước tệp đính kèm cho nhiệm vụ, bình luận và hội thoại agent được kiểm soát riêng theo từng ổ đĩa đích qua `maxFileSizeMb` (số nguyên dương tính bằng MiB; mặc định `20`):

```yaml
drive:
  disks:
    local:
      maxFileSizeMb: 50
```

- Mỗi ổ đĩa có thể khai báo giới hạn riêng; đặt số nguyên không dương trên bất kỳ ổ đĩa nào sẽ khiến Studio không khởi động được.
- Khi tăng giới hạn tải lên, hãy tăng tương ứng giới hạn kích thước thân yêu cầu trên reverse proxy (như `client_max_body_size` trong Nginx) và `api.bodyLimit` trong `config.yml` (nếu đã bật), đồng thời chừa thêm dư địa cho phần mã hóa multipart form. Khởi động lại Studio và tải lại trình duyệt sau khi áp dụng thay đổi.

### Lưu trữ và giới hạn kích thước artifact phát hành

Artifact bản build phát hành được cấu hình độc lập với tệp tải lên của người dùng: thay đổi `drive.default` không di chuyển nơi lưu artifact (mặc định là `/app/storage/releases/artifacts`). Để lưu artifact trên dịch vụ lưu trữ đối tượng, hãy tham chiếu đến một ổ đĩa `fs` hoặc `s3` riêng tư đã khai báo dưới mục `releases.artifact`:

```yaml
releases:
  maxArtifactSizeMB: 256 # Giới hạn mỗi artifact bản build tính bằng MiB (mặc định: 256)
  artifact:
    disk: s3
    prefix: releases/artifacts
```

- **Khả năng truy cập từ cả hai tầng**: Cả máy chủ Studio lẫn dịch vụ lưu trữ bản xem trước đều phải đọc được nơi lưu artifact. Khi ổ đĩa tệp cấp URL tải trực tiếp cho trình duyệt, tên miền lưu trữ đó cũng phải truy cập được từ trình duyệt của người dùng.
- **Không tự động di chuyển dữ liệu**: Chuyển ổ đĩa hoặc đổi `prefix` không tự sao chép tệp hay artifact hiện có. Hãy sao chép các đối tượng cũ và giữ nguyên khóa (key) trước khi cập nhật `config.yml`. Ngay cả khi dùng lưu trữ đối tượng cho mọi dữ liệu, vẫn phải gắn bền vững thư mục `storage` của container Studio.

Sau khi chuyển đổi lưu trữ, hãy kiểm chứng khả năng truy cập đầu cuối theo ba bước:

1. Tải một tệp thử nghiệm lên nhiệm vụ hoặc mục kho tri thức, tải lại trang rồi tải tệp xuống.
2. Chạy một bản build ứng dụng và xác nhận artifact tải lên thành công.
3. Mở bản xem trước PR hoặc ứng dụng kiểm thử tương ứng và xác nhận dịch vụ xem trước tải được artifact và khởi động trơn tru.
