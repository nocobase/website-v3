---
title: Triển khai bằng Docker
metaDescription: Build Docker image cho NocoBase 3, chuyển image qua registry hoặc tarball và dùng Docker Compose để triển khai lần đầu, kiểm tra độ bền vững dữ liệu, cập nhật phiên bản và rollback.
---

Với phương thức triển khai bằng Docker, máy phát triển (hoặc CI) của bạn sẽ build một production image từ mã nguồn, còn máy chủ sẽ chạy image đó qua Docker Compose kèm `config.yml` và vùng lưu trữ bền vững được mount sẵn. Hướng dẫn này giả định bạn đã có thư mục ứng dụng đã qua kiểm thử (nếu chưa, xem [Tạo và khởi chạy ứng dụng](../../start/create-and-start.md)).

## Trước khi bắt đầu

> [!WARNING]
> Các ví dụ dùng IP máy chủ trực tiếp và HTTP dưới đây chỉ dành cho việc kiểm tra nội bộ trong mạng tin cậy. Trước khi mở ứng dụng ra internet công khai, hãy thiết lập tên miền, HTTPS và reverse proxy theo [Cấu hình reverse proxy và HTTPS](reverse-proxy.md).

- **Máy build**: Node.js 24+, pnpm 11, Docker, cùng các tệp gốc từ template là `Dockerfile`, `Dockerfile.dockerignore`, `config.example.yml` và `pnpm-lock.yaml` còn nguyên vẹn.
- **Máy chủ đích**: Docker và plugin Docker Compose có hỗ trợ cờ `--wait`.

Kiểm tra Docker trên cả hai máy:

```bash
docker version
docker compose version
```

Các ví dụ dưới đây sử dụng **Linux x64, một instance SQLite đơn**, tên dự án `my-app` và cổng `13000`. Với PostgreSQL, MySQL hoặc cơ sở dữ liệu bên ngoài khác, hãy cài thêm gói driver tương ứng (chẳng hạn `pnpm add @nocobase/db-postgres`) trước khi build image. Nếu chạy nhiều ứng dụng trên cùng một máy chủ, hãy đặt tên dự án, thư mục triển khai và cổng riêng cho từng ứng dụng.

## Triển khai bằng Agent

Khi dùng coding agent cục bộ, hãy bảo đảm agent có quyền SSH và quyền chạy Docker trên máy chủ (cùng đăng nhập registry nếu bạn đẩy image lên registry). Cung cấp mật khẩu qua kênh bảo mật hoặc biến môi trường—tuyệt đối không dán bí mật trực tiếp vào prompt. Tệp `AGENTS.md` và Skill triển khai trong dự án sẽ tự động hướng dẫn agent thực hiện các bước kiểm tra khớp với phiên bản hiện tại.

### Triển khai lần đầu

```prompt
Hãy triển khai ứng dụng hiện tại lên máy chủ của tôi bằng Docker cho lần triển khai đầu tiên.

Máy chủ: <SSH user và host>
Thư mục triển khai: <đường dẫn tuyệt đối trên máy chủ, ví dụ /srv/nocobase/my-app>
URL truy cập: <URL đầy đủ kèm đường dẫn gốc, ví dụ https://apps.example.com/main/>
Cơ sở dữ liệu: Cơ sở dữ liệu SQLite mới, không nhập dữ liệu phát triển hay dữ liệu mẫu
Cách chuyển image: Xuất file tarball của image và chuyển qua SSH

Khởi tạo tệp config.yml cho production, thiết lập mật khẩu quản trị ban đầu một cách an toàn, mount cấu hình và thư mục lưu trữ bền vững trên máy chủ để việc tạo lại container vẫn giữ nguyên toàn bộ dữ liệu.
Sau khi khởi chạy, hãy kiểm tra đăng nhập, một thao tác đọc/ghi nghiệp vụ cốt lõi và thử tạo lại container để xác nhận dữ liệu bền vững, sau đó báo cáo URL truy cập cùng kết quả kiểm tra.
```

Nếu dùng container registry, hãy thay dòng cách chuyển image thành "Đẩy lên `<registry>` rồi pull về trên máy chủ."

### Triển khai phiên bản mới

```prompt
Hãy triển khai phiên bản mới của ứng dụng hiện tại lên máy chủ đang chạy bằng Docker, thay thế phiên bản hiện tại.

Máy chủ: <SSH user và host>
Thư mục triển khai hiện có: <đường dẫn tuyệt đối trên máy chủ>
Tên dự án Compose: <tên dự án hiện có>
Tag image mới: <ví dụ my-app:2>
Thời gian ngừng dịch vụ cho phép: <khung bảo trì>

Tái sử dụng cách chuyển image, URL truy cập, config.yml, secrets.keys và dữ liệu nghiệp vụ hiện có—không khởi tạo lại.
Kiểm tra các bản migration cơ sở dữ liệu đang chờ và sao lưu sau khi dừng dịch vụ trước, sau đó chuyển sang image mới rồi kiểm tra dữ liệu cũ, phân quyền và các tính năng mới. Nếu có lỗi, hãy báo cáo mức độ an toàn khi rollback và tác động tới dữ liệu.
```

## Triển khai thủ công lần đầu

### Build và chuyển image

Chạy lệnh từ thư mục gốc của ứng dụng trên máy build (`Dockerfile` tự cài gói phụ thuộc và biên dịch ngay trong quá trình build—không cần chạy `pnpm build` trước):

```bash
docker build --platform linux/amd64 -t my-app:1 .
```

Dùng `linux/arm64` cho máy chủ ARM64. Nếu muốn đóng gói thư mục `dist/` đã biên dịch sẵn trên máy cục bộ, hãy chạy `pnpm build --target linux-x64` trước rồi truyền thêm `--build-arg DIST=prebuilt`.

> Image chỉ chứa mã production và các gói phụ thuộc; `Dockerfile.dockerignore` giữ lại cấu hình cục bộ, cơ sở dữ liệu dev và tệp tải lên không cho đưa vào image—đừng xóa tệp này.

Bỏ qua bước chuyển image nếu bạn build trực tiếp trên máy chủ; nếu không, chọn một trong hai cách sau:

**Cách A: Container registry (khuyến nghị)**

```bash
# Máy build
docker tag my-app:1 registry.example.com/team/my-app:1
docker login registry.example.com
docker push registry.example.com/team/my-app:1

# Máy chủ
docker login registry.example.com
docker pull registry.example.com/team/my-app:1
docker tag registry.example.com/team/my-app:1 my-app:1
```

**Cách B: Chuyển image tarball qua SSH**

```bash
# Máy build
docker save -o my-app-1.tar my-app:1
scp my-app-1.tar deploy@server:/tmp/my-app-1.tar

# Máy chủ
docker load -i /tmp/my-app-1.tar
```

### Chuẩn bị thư mục và khởi tạo cấu hình

Chạy trên **máy chủ**. Tạo một thư mục mới thuộc quyền sở hữu của người dùng `node` mặc định trong container (UID `1000`):

```bash
mkdir -p "$HOME/my-app-deploy/storage"
cd "$HOME/my-app-deploy"
sudo chown 1000:1000 . storage
```

Tạo tệp `config.yml` và thiết lập mật khẩu quản trị ban đầu mà không lưu mật khẩu vào lịch sử shell:

```bash
docker run --rm \
  --mount "type=bind,src=$PWD,dst=/config" \
  my-app:1 \
  node dist/cli/index.js config init \
  --dialect sqlite \
  --config /config/config.yml

read -r -s -p 'Initial admin password: ' MY_APP_ADMIN_PASSWORD
export MY_APP_ADMIN_PASSWORD

docker run --rm \
  -e MY_APP_ADMIN_PASSWORD \
  -e APP_CONFIG_FILE=/config/config.yml \
  --mount "type=bind,src=$PWD,dst=/config" \
  my-app:1 \
  node dist/cli/index.js config set \
  --from-env users.initialAdmin.password=MY_APP_ADMIN_PASSWORD

unset MY_APP_ADMIN_PASSWORD
```

Tên đăng nhập quản trị mặc định là `nocobase` (chỉ được tạo khi bảng người dùng đang trống). Hãy giới hạn quyền truy cập tệp `config.yml` và sao lưu khóa `secrets.keys` trong đó cùng với cơ sở dữ liệu; tuyệt đối không chạy lại `config init` trong các lần cập nhật.

### Cấu hình Docker Compose và khởi chạy

Tạo tệp `docker-compose.yml` trong thư mục triển khai (thay `YOUR_SERVER_IP` bằng địa chỉ máy chủ của bạn):

```bash
sudo tee docker-compose.yml > /dev/null <<'YAML'
services:
  app:
    image: my-app:1
    init: true
    restart: unless-stopped
    ports:
      - '13000:13000'
    environment:
      APP_BASE_PATH: /main
      APP_PUBLIC_ORIGIN: http://YOUR_SERVER_IP:13000
      APP_SAMPLE_DATA: 'false'
    volumes:
      - type: bind
        source: ./config.yml
        target: /app/config.yml
        read_only: true
        bind:
          create_host_path: false
      - type: bind
        source: ./storage
        target: /app/storage
        bind:
          create_host_path: false
YAML
```

- `config.yml` được mount ở chế độ chỉ đọc trong khi `storage/` lưu bền vững cơ sở dữ liệu SQLite và các tệp tải lên; tùy chọn `create_host_path: false` giúp báo lỗi ngay nếu thiếu đường dẫn thay vì tự tạo thư mục rỗng.
- `APP_PUBLIC_ORIGIN` nhận scheme, host và cổng (không kèm `/main`). Khi đứng sau reverse proxy cục bộ, hãy bind `127.0.0.1:13000:13000` và làm theo [Cấu hình reverse proxy và HTTPS](reverse-proxy.md).

Kiểm tra cấu hình và kết nối, sau đó khởi chạy và chờ kiểm tra trạng thái sẵn sàng (health check):

```bash
docker compose -p my-app config --quiet

docker compose -p my-app run --rm --no-deps app \
  node dist/cli/index.js config check --connect

docker compose -p my-app up -d --wait --wait-timeout 180
docker compose -p my-app ps
```

### Kiểm tra truy cập và độ bền vững dữ liệu

Xác nhận `/main/api/healthz` trả về `ok: true`:

```bash
curl --fail http://YOUR_SERVER_IP:13000/main/api/healthz
```

Đăng nhập tại `http://YOUR_SERVER_IP:13000/main/` với tài khoản `nocobase`, tạo một bản ghi và tải lên một tệp, sau đó buộc tạo lại container để xác nhận không mất dữ liệu:

```bash
docker compose -p my-app up -d --force-recreate --wait --wait-timeout 180
```

Đăng nhập lại và kiểm tra xem bản ghi, tệp đã tải lên cùng phân quyền vẫn còn nguyên vẹn.

## Cập nhật phiên bản thủ công

### Build image mới và sao lưu dữ liệu

Build tag image mới (chẳng hạn `my-app:2`) và chuyển lên máy chủ. Dừng container đang chạy rồi sao lưu cấu hình cùng thư mục lưu trữ cục bộ (với cơ sở dữ liệu bên ngoài và object storage, hãy sao lưu đồng bộ tại cùng một thời điểm):

```bash
cd "$HOME/my-app-deploy"
docker compose -p my-app stop

mkdir -p "$HOME/my-app-backups"
chmod 700 "$HOME/my-app-backups"

sudo tar -czf \
  "$HOME/my-app-backups/my-app-$(date +%Y%m%d-%H%M%S).tar.gz" \
  config.yml storage docker-compose.yml
```

### Kiểm tra migration và chuyển phiên bản

Cập nhật `image: my-app:1` thành `image: my-app:2` trong `docker-compose.yml` (giữ nguyên các điểm mount và `config.yml` hiện có), chạy thử các bước kiểm tra và migration, sau đó khởi chạy:

```bash
docker compose -p my-app config --quiet

docker compose -p my-app run --rm --no-deps app \
  node dist/cli/index.js config check --connect

docker compose -p my-app run --rm --no-deps app \
  node dist/cli/index.js db apply --dry-run --json

docker compose -p my-app run --rm --no-deps app \
  node dist/cli/index.js db repair --dry-run --json
```

Khi kế hoạch migration đã khớp kỳ vọng (luôn đọc kỹ ghi chú phát hành trước khi chạy lệnh repair mà không có `--dry-run`), hãy khởi chạy phiên bản mới và kiểm tra log:

```bash
docker compose -p my-app up -d --wait --wait-timeout 180
docker compose -p my-app ps
docker compose -p my-app logs --tail=100 app
```

### Rollback và khôi phục dữ liệu

Đổi `image` về lại `my-app:1` chỉ khôi phục mã nguồn—không hoàn tác các migration cơ sở dữ liệu. Nếu phiên bản mới đã thay đổi lược đồ (schema) hoặc ghi dữ liệu không tương thích ngược, hãy dừng container và khôi phục đồng thời cơ sở dữ liệu, tệp tin, cấu hình trước khi phát hành cùng với image cũ (các dữ liệu ghi mới sau thời điểm sao lưu sẽ bị mất).

## Vận hành hằng ngày và xử lý sự cố

```bash
# Dừng và xóa container nhưng vẫn giữ nguyên config.yml và storage/ trên máy chủ
docker compose -p my-app down

# Khởi chạy lại
docker compose -p my-app up -d --wait --wait-timeout 180

# Áp dụng thay đổi trong config.yml hoặc biến môi trường Compose bằng cách tạo lại container
docker compose -p my-app up -d --force-recreate --wait --wait-timeout 180
```

> Lệnh `docker restart` thông thường không áp dụng các biến môi trường mới trong Compose và có thể vẫn giữ inode cũ của tệp được bind-mount sau khi thay thế—hãy luôn dùng `up -d --force-recreate` sau khi sửa cấu hình.

| Hiện tượng | Điểm cần kiểm tra |
| --- | --- |
| `permission denied` / `EACCES` | Đảm bảo thư mục triển khai và `storage/` trên máy chủ cho phép UID `1000` đọc/ghi |
| Thiếu tệp cấu hình hoặc đường dẫn lưu trữ | Xác nhận `config.yml` đã được khởi tạo và `storage/` tồn tại trong thư mục triển khai |
| Container không đạt health check hoặc quá thời gian chờ | Xem `docker compose -p my-app logs --tail=100 app` để kiểm tra lỗi kết nối cơ sở dữ liệu, thiếu driver hoặc lỗi migration |
| Chuyển hướng sai hoặc lỗi origin khi đăng nhập | Đảm bảo `APP_PUBLIC_ORIGIN` và `APP_BASE_PATH` khớp với URL trên trình duyệt rồi tạo lại container |
| Cổng trên máy chủ đã bị chiếm dụng | Đổi cổng bên trái trong mục `ports` và cập nhật `APP_PUBLIC_ORIGIN` nếu truy cập trực tiếp |

## Tài liệu liên quan

- Tổng quan và so sánh phương thức triển khai: [Tổng quan triển khai production](overview.md)
- Tên miền, HTTPS và proxy WebSocket: [Cấu hình reverse proxy và HTTPS](reverse-proxy.md)
- Các lớp cấu hình, kho lưu trữ runtime và khóa chính: [Cấu hình ứng dụng](../configuration.md)
- Mở rộng đa instance và Kubernetes: [Tổng quan triển khai cụm](../cluster/overview.md)
