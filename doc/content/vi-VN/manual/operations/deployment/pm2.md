---
title: Triển khai bằng PM2 (app-installer)
metaDescription: Build gói lưu trữ triển khai NocoBase 3 và cài đặt lên máy chủ Linux bằng @nocobase/app-installer để quản lý tiến trình PM2, tự khởi chạy khi khởi động máy, nâng cấp an toàn và rollback.
---

Với phương thức triển khai bằng PM2, `@nocobase/app-installer` sẽ giải nén gói lưu trữ triển khai vào một thư mục riêng, khởi tạo cấu hình và chạy migration, quản lý việc chuyển phiên bản nguyên tử (atomic), sao lưu, rollback và chạy ứng dụng dưới PM2. Mã nguồn ở lại máy build, trong khi cấu hình và dữ liệu nằm tách biệt bên ngoài từng thư mục phiên bản.

## Trước khi bắt đầu

> [!WARNING]
> Các ví dụ dùng IP máy chủ trực tiếp và HTTP dưới đây chỉ dành cho việc kiểm tra nội bộ trong mạng tin cậy. Hãy cấu hình tên miền, HTTPS và reverse proxy theo [Cấu hình reverse proxy và HTTPS](reverse-proxy.md) trước khi mở truy cập công khai.

- **Máy build**: Node.js 24+, pnpm 11, các bài test đều đạt (xem [Tạo và khởi chạy ứng dụng](../../start/create-and-start.md) nếu bạn bắt đầu từ đầu).
- **Máy chủ đích**: Linux (hoặc macOS; dùng WSL trên Windows), Node.js 24+ và PM2 4.3+ đã cài ở phạm vi toàn cục (`npm install -g pm2`; không dùng `npx pm2` vì `pm2 startup` cần tệp thực thi cài toàn cục cố định).

Các ví dụ dưới đây dùng **Linux x64/glibc, một instance SQLite đơn**, đích SSH `deploy@server`, thư mục cài đặt `/srv/nocobase/my-app`, tên PM2 `nocobase-my-app`, cổng `13000` và đường dẫn gốc `/main`. Với các cơ sở dữ liệu ngoài SQLite, hãy cài sẵn gói driver (chẳng hạn `pnpm add @nocobase/db-postgres`) trước khi đóng gói bản dựng.

> **Cài đặt ứng dụng đã phát hành trên npm (`--app`)**: Ngoài gói lưu trữ `--archive` cục bộ, `app-installer` có thể cài đặt và nâng cấp trực tiếp ứng dụng đã phát hành lên npm registry công khai hoặc nội bộ ngay trên máy chủ thông qua lệnh `npx --yes @nocobase/app-installer install /srv/nocobase/crm --app @acme/crm --origin https://crm.example.com` (yêu cầu máy chủ có sẵn pnpm 11+ cùng đủ bộ nhớ và dung lượng ổ đĩa để build).

## Triển khai bằng Agent

Cấp cho coding agent cục bộ quyền SSH dưới tài khoản dịch vụ và cung cấp các bí mật bên ngoài prompt.

### Triển khai lần đầu

```prompt
Hãy build, đóng gói và tải ứng dụng hiện tại từ máy này lên máy chủ, sau đó chạy @nocobase/app-installer trên máy chủ để cài đặt lần đầu với PM2.

Máy chủ: <SSH user và host>
Thư mục cài đặt: <đường dẫn tuyệt đối trên máy chủ, ví dụ /srv/nocobase/my-app>
URL truy cập: <URL đầy đủ kèm đường dẫn gốc, ví dụ https://apps.example.com/main/>
Cơ sở dữ liệu: Cơ sở dữ liệu SQLite mới, không nhập dữ liệu phát triển hay dữ liệu mẫu

Thiết lập mật khẩu quản trị ban đầu một cách an toàn và giữ cấu hình cùng dữ liệu tách biệt khỏi các thư mục phiên bản phát hành.
Sau khi cài đặt, hãy kiểm tra đăng nhập, một thao tác đọc/ghi nghiệp vụ cốt lõi và thử khởi động lại PM2 để xác nhận dữ liệu bền vững; báo cáo URL truy cập, kết quả lệnh status và tình trạng cấu hình tự khởi chạy cùng hệ thống.
```

### Triển khai phiên bản mới

```prompt
Hãy build, đóng gói và tải phiên bản mới của dự án hiện tại lên máy chủ, sau đó chạy @nocobase/app-installer upgrade trên máy chủ đang vận hành.

Máy chủ: <SSH user và host>
Thư mục cài đặt hiện có: <đường dẫn tuyệt đối trên máy chủ>
Thời gian ngừng dịch vụ cho phép: <khung bảo trì>

Giữ nguyên URL truy cập, config.yml, secrets.keys, cơ sở dữ liệu và tệp tải lên hiện có—không khởi tạo lại.
Xem trước kế hoạch nâng cấp và phạm vi sao lưu trước, sau đó áp dụng bản nâng cấp rồi kiểm tra dữ liệu cũ, phân quyền và các tính năng mới. Nếu thất bại, hãy báo cáo trạng thái rollback và tác động tới dữ liệu.
```

## Cài đặt thủ công lần đầu

Sử dụng hai cửa sổ terminal: **máy build** đảm nhận đóng gói và tải lên, còn **terminal máy chủ** (luôn dùng cùng một tài khoản dịch vụ) chạy toàn bộ các lệnh `@nocobase/app-installer` và `pm2`.

### Build gói lưu trữ và chuẩn bị máy chủ

Build theo đúng kiến trúc phần cứng và phiên bản chính của Node trên **máy build**:

```bash
pnpm build --target linux-x64 --node-version 24 --tar
```

Lệnh này tạo tệp `storage/exports/dist.tar.gz` chứa mã đã biên dịch, các gói phụ thuộc production và mẫu cấu hình (không có cơ sở dữ liệu dev, khóa hay tệp tải lên)—máy chủ không cần chạy `pnpm install`. Dùng `linux-arm64` cho máy chủ ARM64 hoặc target musl tương ứng nếu chạy trên Alpine.

Tải gói lưu trữ lên máy chủ:

```bash
scp storage/exports/dist.tar.gz deploy@server:/tmp/my-app.tar.gz
```

Trên **máy chủ**, kiểm tra Node cùng PM2 và tạo một thư mục đích trống mới:

```bash
node --version
node -p "process.platform + '-' + process.arch"
command -v pm2 || npm install -g pm2

sudo mkdir -p /srv/nocobase/my-app
sudo chown "$(id -u):$(id -g)" /srv/nocobase/my-app
```

### Chạy app-installer và cấu hình địa chỉ truy cập

Trong cùng terminal **máy chủ** đó, export mật khẩu quản trị ban đầu, chạy `install` rồi xóa ngay biến môi trường sau khi xong (thay `YOUR_SERVER_IP` bằng địa chỉ máy chủ của bạn):

```bash
read -r -s -p 'Initial admin password: ' MY_APP_ADMIN_PASSWORD
export MY_APP_ADMIN_PASSWORD

npx --yes @nocobase/app-installer install /srv/nocobase/my-app \
  --archive /tmp/my-app.tar.gz \
  --origin http://YOUR_SERVER_IP:13000 \
  --base-path /main \
  --host 0.0.0.0 \
  --port 13000 \
  --name nocobase-my-app \
  --dialect sqlite \
  --set app.sampleData=false \
  --set-from-env users.initialAdmin.password=MY_APP_ADMIN_PASSWORD \
  --json

unset MY_APP_ADMIN_PASSWORD
```

*(Trong giai đoạn thử nghiệm bản phát hành trước, hãy thêm `@beta` hoặc ghim phiên bản cụ thể vào sau `@nocobase/app-installer`. Luôn truyền bí mật bằng `--set-from-env`, tuyệt đối không truyền trực tiếp qua `--set`.)*

- **Cơ sở dữ liệu bên ngoài (ví dụ PostgreSQL)**: Đổi `--dialect` thành `postgres` và truyền thêm `--set database.connections.main.host=...`, `--set database.connections.main.username=...` cùng `--set-from-env database.connections.main.password=...`.
- **Đứng sau reverse proxy HTTPS cục bộ**: Truyền `--origin https://apps.example.com --base-path /main --host 127.0.0.1 --port 13000` và làm theo [Cấu hình reverse proxy và HTTPS](reverse-proxy.md).

### Kiểm tra trạng thái, bật tự khởi chạy và xác minh độ bền vững

```bash
npx --yes @nocobase/app-installer status --dir /srv/nocobase/my-app --json
curl --fail http://127.0.0.1:13000/main/api/healthz
```

Xác nhận `result.health.ok` là `true`, `result.process.status` là `online` và `result.pending` là `null`. Tiếp theo, cấu hình tự khởi chạy cùng hệ thống (chạy lệnh hệ thống mà `pm2 startup` in ra, sau đó chạy `pm2 save`):

```bash
pm2 startup
pm2 save
```

Quá trình cài đặt giữ cấu hình và dữ liệu tách gọn bên ngoài `releases/`:

```text
/srv/nocobase/my-app/
├── installer.json    # Siêu dữ liệu cài đặt và thông tin nguồn
├── app.env           # Cổng, public origin và đường dẫn gốc
├── config.yml        # Cấu hình ứng dụng và secrets.keys
├── storage/          # Cơ sở dữ liệu SQLite và tệp tải lên
├── logs/             # Nhật ký tiến trình
├── backups/          # Bản sao lưu tự động trước khi nâng cấp
├── current -> releases/<release>/app
└── releases/
```

Đăng nhập qua trình duyệt, tạo một bản ghi và tải lên một tệp, chạy `pm2 restart nocobase-my-app`, rồi đăng nhập lại để xác nhận dữ liệu vẫn được giữ nguyên.

## Cập nhật phiên bản thủ công

### Build, tải lên và xem trước kế hoạch nâng cấp

Build lại và tải lên từ **máy build** (nếu muốn lưu trữ bản cũ, hãy sao chép tệp `storage/exports/dist.tar.gz` cũ ra nơi khác trước):

```bash
pnpm build --target linux-x64 --node-version 24 --tar
scp storage/exports/dist.tar.gz deploy@server:/tmp/my-app-new.tar.gz
```

Trên **máy chủ**, kiểm tra trạng thái và xem trước bản nâng cấp mà chưa truyền cờ `--yes` ở cuối lệnh (không lặp lại các cờ cài đặt lần đầu như `--origin`, `--port` hay `--set`):

```bash
npx --yes @nocobase/app-installer status --dir /srv/nocobase/my-app --json

npx --yes @nocobase/app-installer upgrade \
  --dir /srv/nocobase/my-app \
  --archive /tmp/my-app-new.tar.gz --json
```

Khi có thay đổi cần cập nhật, bản xem trước sẽ trả về `CONFIRMATION_REQUIRED` kèm chi tiết thời gian ngừng dịch vụ, phạm vi sao lưu và các migration đang chờ, trong khi phiên bản hiện tại vẫn tiếp tục phục vụ.

### Xác nhận phạm vi sao lưu và chạy nâng cấp

- **Tự động sao lưu**: Các tệp cơ sở dữ liệu SQLite đã cấu hình, `config.yml` và `app.env` sẽ được sao lưu sau khi dừng ứng dụng.
- **Cần sao lưu riêng**: Các tệp tải lên (`storage/`), cơ sở dữ liệu bên ngoài (PostgreSQL / MySQL) và object storage phải được sao lưu trước đó; truyền thêm `--backup-done` sau khi bạn đã hoàn tất sao lưu cơ sở dữ liệu bên ngoài.
- **Thay đổi checksum của migration**: Nếu bản xem trước trả về `CHECKSUM_REPAIR_REQUIRED`, hãy đọc kỹ ghi chú phát hành trước khi truyền `--repair-checksums <token>` từ kế hoạch—truyền mỗi `--yes` sẽ không bỏ qua bước kiểm tra này.

Sau khi đã kiểm tra kỹ, chạy nâng cấp với cờ `--yes` ở cuối lệnh (`npx --yes` chỉ xác nhận tải CLI; cờ `--yes` ở cuối mới xác nhận áp dụng nâng cấp):

```bash
npx --yes @nocobase/app-installer upgrade \
  --dir /srv/nocobase/my-app \
  --archive /tmp/my-app-new.tar.gz --yes --json
```

Chạy lại `status`, đồng thời kiểm tra dữ liệu hiện có, phân quyền và các tính năng mới trên trình duyệt. Theo mặc định, công cụ cài đặt giữ lại 3 phiên bản gần nhất (có thể điều chỉnh bằng `--keep`).

### Xử lý nâng cấp thất bại và rollback

Nếu nâng cấp thất bại, hãy chạy `status` trước và tuyệt đối không khởi tạo lại: mã thoát `3` nghĩa là công cụ cài đặt đã tự động rollback về phiên bản trước; mã thoát `4` nghĩa là rollback cũng thất bại và ứng dụng đang dừng—hãy làm theo `error.suggestions` trong kết quả JSON.

Để rollback thủ công về phiên bản trước, hãy xem trước rồi mới xác nhận thực hiện:

```bash
# 1. Xem kế hoạch rollback và tác động tới dữ liệu
npx --yes @nocobase/app-installer rollback --dir /srv/nocobase/my-app --json

# 2. Thực hiện rollback sau khi xác nhận
npx --yes @nocobase/app-installer rollback --dir /srv/nocobase/my-app --yes --json
```

> Khi rollback một phiên bản đã chạy migration, hệ thống sẽ khôi phục bản sao lưu SQLite trước nâng cấp, do đó mọi dữ liệu ghi mới sau thời điểm sao lưu sẽ bị hủy bỏ. Cơ sở dữ liệu bên ngoài và tệp tải lên cần quy trình khôi phục riêng. Chỉ dùng `--no-restore` khi bạn chắc chắn mã cũ tương thích với lược đồ cơ sở dữ liệu hiện tại.

## Quản lý hằng ngày và xử lý sự cố

Chạy dưới cùng tài khoản dịch vụ trên **máy chủ**:

```bash
pm2 status nocobase-my-app
pm2 logs nocobase-my-app --lines 100
pm2 restart nocobase-my-app
pm2 stop nocobase-my-app
```

Để đổi cổng, đường dẫn gốc hoặc `APP_PUBLIC_ORIGIN`, hãy chỉnh sửa tệp `app.env` trong thư mục cài đặt (tuyệt đối không sửa tệp bên trong `releases/` hay ghi đè thủ công symlink `current`), sau đó khởi động lại PM2 và cập nhật reverse proxy.

| Hiện tượng | Bước xử lý tiếp theo |
| --- | --- |
| `PORT_IN_USE` | Chọn một cổng còn trống rồi cập nhật `--origin` và cấu hình proxy |
| `DRIVER_MISSING` | Thêm gói driver cơ sở dữ liệu cần thiết vào `dependencies` của production rồi build lại gói lưu trữ |
| `START_FAILED` | Kiểm tra đường dẫn tệp log trả về trong JSON hoặc thư mục `logs/` bên trong thư mục cài đặt |
| `status` báo khỏe mạnh nhưng trình duyệt không tải được | Kiểm tra địa chỉ host đang bind, tường lửa, DNS, reverse proxy và đường dẫn mount (như `/main/`) |

## Tài liệu liên quan

- Tổng quan và so sánh phương thức triển khai: [Tổng quan triển khai production](overview.md)
- Tên miền, HTTPS và proxy WebSocket: [Cấu hình reverse proxy và HTTPS](reverse-proxy.md)
- Các lớp cấu hình, kho lưu trữ runtime và khóa chính: [Cấu hình ứng dụng](../configuration.md)
- Nâng cấp framework và mở rộng quy mô: [Nâng cấp phiên bản](../upgrade.md) và [Tổng quan triển khai cụm](../cluster/overview.md)
