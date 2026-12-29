---
title: Nâng cấp và sao lưu
metaDescription: Sao lưu cơ sở dữ liệu, cấu hình, khóa mã hóa và tệp lưu trữ của Studio, nâng cấp máy chủ, runner và CLI an toàn, đồng thời kiểm chứng rollback nhất quán.
---

Sao lưu đồng bộ và nâng cấp đúng quy trình giúp bạn sớm đón nhận các tính năng mới và bản vá bảo mật của Studio, đồng thời đảm bảo nhiệm vụ, thông tin xác thực đã mã hóa và gói build luôn có thể khôi phục trọn vẹn. Luôn thực hiện một bản sao lưu nhất quán trước khi nâng cấp.

## Chiến lược sao lưu

Một bản sao lưu đầy đủ bắt buộc phải bao gồm đồng thời cả bốn thành phần — không được bỏ sót thành phần nào:

| Thành phần | Phạm vi | Ghi chú |
| --- | --- | --- |
| Cơ sở dữ liệu | Bản dump PostgreSQL hoặc snapshot của cơ sở dữ liệu quản lý (managed database) | Lưu dự án, nhiệm vụ, phân quyền, lịch sử chạy và siêu dữ liệu |
| Cấu hình | `config.yml`, tệp Compose và cấu hình reverse proxy | Khôi phục thiết lập vận hành và các điểm đầu vào tích hợp |
| Khóa mã hóa | `secrets.keys` và `push.privateKey` trong `config.yml` | Mất các khóa này sẽ không thể giải mã thông tin xác thực đã lưu và làm mất hiệu lực các đăng ký thông báo đẩy |
| Tệp tin và gói build | Thư mục `storage` cục bộ, hoặc tệp đính kèm, skill và gói build trên S3 / OSS | Cơ sở dữ liệu của ứng dụng nghiệp vụ cần được sao lưu riêng theo kế hoạch sao lưu của chính ứng dụng đó |

Lấy mô hình Docker Compose và PostgreSQL từ [Triển khai Studio](../setup/install.md) làm ví dụ, chạy lệnh sao lưu logic cơ sở dữ liệu từ thư mục triển khai của bạn:

```bash
mkdir -p backup
BACKUP_FILE="backup/studio-$(date +%F-%H%M%S).dump"
docker compose exec -T postgres pg_dump -U studio -Fc studio > "$BACKUP_FILE"
printf '%s\n' "$BACKUP_FILE"
```

Thay tên người dùng và tên cơ sở dữ liệu cho khớp với môi trường của bạn. Để đảm bảo bản ghi cơ sở dữ liệu và tệp lưu trữ đồng nhất với nhau, hãy tạm dừng ghi dữ liệu trong khung thời gian sao lưu hoặc dùng dịch vụ lưu trữ hỗ trợ chụp snapshot nhất quán.

## Nâng cấp Studio

Tệp Compose mặc định dùng thẻ `latest` (xem [Triển khai Studio](../setup/install.md)), nên khi nâng cấp chỉ cần kéo lại image:

1. Hoàn tất sao lưu đầy đủ cơ sở dữ liệu, cấu hình, khóa mã hóa và các tệp lưu trữ bền vững, đồng thời ghi lại phiên bản Studio hiện tại để dùng khi cần khôi phục.
2. Kiểm tra `services.studio.image` trong tệp Compose đang dùng thẻ `latest`. Chỉ dùng thẻ phiên bản khi cần một phiên bản cụ thể, chẳng hạn khi thời hạn nâng cấp của giấy phép thương mại đã hết.
3. Kéo image mới về và tạo lại container Studio:

```bash
docker compose pull studio
docker compose up -d studio
docker compose ps
docker compose logs --tail=100 studio
```

Studio sẽ tự động chạy các bước migration cơ sở dữ liệu cần thiết khi khởi động. Sau khi container hoạt động ổn định, hãy kiểm tra lại thao tác đăng nhập, danh sách nhiệm vụ dự án, tải tệp đính kèm, kết nối Git và trạng thái trực tuyến của các runtime.

## Cập nhật runner và CLI

Sau khi nâng cấp máy chủ Studio, cả runner lẫn CLI cục bộ đều kéo trực tiếp phiên bản tương thích từ chính máy chủ Studio đang kết nối mà không cần registry bên ngoài:

- **Runner (`nocobase-runner`)**: Các runner cài bằng tập lệnh thiết lập được bật sẵn chế độ tự động cập nhật và sẽ tự nâng cấp giữa các nhiệm vụ. Bạn cũng có thể kích hoạt cập nhật thủ công trên máy runner bằng lệnh `nocobase-runner update` (truyền thêm `--server` nếu kết nối nhiều phiên bản Studio). Xem [Tài liệu tham khảo CLI nocobase-runner](../reference/runner.md).
- **CLI cục bộ (`nb-studio`)**: Chạy `nb-studio update` để nâng cấp CLI và tự động làm mới các skill đã đăng ký cho công cụ lập trình cục bộ. Xem [Tài liệu tham khảo CLI nb-studio](../reference/cli.md).

Khi phiên bản runner hoặc CLI không tương thích với máy chủ, trang Runtimes trên Studio và màn hình dòng lệnh CLI sẽ nhắc bạn nâng cấp.

## Rollback và kiểm chứng

Nếu bản nâng cấp phát sinh sự cố ngoài ý muốn hoặc cần khôi phục sau thảm họa, hãy rollback chặt chẽ về đúng một mốc sao lưu đồng nhất:

1. Dừng dịch vụ Studio hiện tại và lưu riêng một bản sao cô lập của trạng thái đang có.
2. Khôi phục `config.yml` (đặc biệt là trọn bộ `secrets.keys` và `push.privateKey`), các tệp lưu trữ và cơ sở dữ liệu từ cùng một mốc sao lưu.
3. Khởi chạy phiên bản image Studio khớp với mốc sao lưu đó.
4. Kiểm tra lại đăng nhập, chi tiết nhiệm vụ, tải tệp đính kèm, kết nối Git và tín hiệu hoạt động (heartbeat) của runner.

Với bản dump logic của PostgreSQL, hãy khôi phục vào một **cơ sở dữ liệu trống** (thay đường dẫn tệp sao lưu, tên người dùng và tên cơ sở dữ liệu theo môi trường của bạn):

```bash
BACKUP_FILE="backup/studio-2026-12-18-093000.dump"
docker compose exec -T postgres pg_restore -U studio -d studio < "$BACKUP_FILE"
```

> [!WARNING] Lưu ý khi rollback và migration
> - Tuyệt đối không khôi phục đè trực tiếp lên cơ sở dữ liệu đã có dữ liệu. Hãy làm sạch hoặc chuyển sang một cơ sở dữ liệu trống mới theo đúng quy trình khôi phục của đội để tránh xung đột bản ghi.
> - Nếu bản phát hành mới hơn đã chạy các bước migration lược đồ hoặc dữ liệu không thể đảo ngược, đừng chỉ hạ thẻ image. Hãy khôi phục cơ sở dữ liệu và tệp tin trước nâng cấp trước, rồi mới khởi chạy image phiên bản cũ tương ứng.
> - Luôn giữ nguyên `secrets.keys` gốc trong quá trình khôi phục — nếu không, thông tin xác thực Git đã mã hóa, biến runtime và đăng ký thông báo đẩy sẽ không thể giải mã.
