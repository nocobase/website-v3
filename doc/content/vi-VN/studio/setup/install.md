---
title: Triển khai production
metaDescription: "Triển khai NocoBase Studio trên máy chủ của đội nhóm bằng coding agent cục bộ hoặc Docker Compose, cấu hình reverse proxy HTTPS và kiểm tra lần đăng nhập đầu tiên."
---

Khi sử dụng cho đội nhóm, hãy triển khai máy chủ Studio và các máy chủ Runner trên những máy riêng biệt, đặt sau một reverse proxy HTTPS. Bạn có thể giao việc cài đặt và kiểm tra cho coding agent cục bộ qua SSH, hoặc tự triển khai thủ công bằng Docker Compose.

Nếu bạn chỉ muốn dùng thử Studio trên máy cá nhân trước, hãy xem [Dùng thử nhanh cục bộ](quick-try.md). Các thành viên trong đội đã nhận được lời mời có thể bỏ qua bước triển khai và đi thẳng tới [Thành viên và vai trò](../admin/members-and-roles.md).

## Điều kiện tiên quyết

- **Cấu hình máy chủ**: Khởi điểm tối thiểu 4 vCPU, 16 GB RAM và 100 GB+ ổ đĩa cho máy chủ Studio; 16 vCPU, 32 GB RAM và 200 GB+ ổ đĩa cho mỗi máy chủ Runner. Xem [Phần cứng và hoạch định năng lực](hardware.md).
- **Phần mềm nền**: Máy chủ đích đã cài sẵn Docker và Docker Compose. Image hỗ trợ Linux `amd64` và `arm64`, và mô hình một thực thể (single instance) không cần Redis. Bạn có thể tận dụng lại PostgreSQL, reverse proxy, lưu trữ đối tượng hoặc dịch vụ email sẵn có.
- **Tên miền và HTTPS**: Một tên miền cho đội nhóm và một reverse proxy hỗ trợ chuyển tiếp WebSocket.
- **Image mặc định**: Bản Community Edition sử dụng `nocobase/studio-ce:latest` (trong môi trường không có internet, nạp tệp nén image trước bằng lệnh `docker load -i <archive>`).

<span id="start-the-services"></span>

## Cài đặt và khởi chạy

Chọn một trong hai cách: triển khai tự động qua coding agent cục bộ hoặc thiết lập thủ công bằng Docker Compose.

### Triển khai bằng coding agent cục bộ (khuyến nghị)

Nếu coding agent cục bộ của bạn có thể truy cập máy chủ đích qua SSH, hãy giao trực tiếp nhiệm vụ triển khai cho nó:

```prompt
Đọc https://docs.nocobase.com/studio/setup/install/ và triển khai NocoBase Studio trên máy chủ <SSH alias hoặc host> bằng Docker Compose:
1. Kiểm tra Docker và Compose, tạo thư mục triển khai và trích xuất tệp mẫu config.yml.
2. Tạo ngẫu nhiên khóa mã hóa và mật khẩu cơ sở dữ liệu, tắt PostgreSQL JIT theo hướng dẫn và thiết lập quyền sở hữu tệp cho UID 1000.
3. Cấu hình reverse proxy HTTPS có hỗ trợ WebSocket cho https://<tên-miền-của-bạn>.
4. Khởi chạy các dịch vụ, kiểm tra health check và trang đăng nhập. Trước khi thay đổi hệ thống, hãy trình bày bản tóm tắt cấu hình dự kiến để tôi xác nhận.
```

### Triển khai thủ công bằng Docker Compose

Ví dụ dưới đây triển khai Studio Community Edition đi kèm một container PostgreSQL mới.

**1. Chuẩn bị thư mục và cấu hình**

```bash
mkdir -p studio/storage
cd studio

docker run --rm --entrypoint cat nocobase/studio-ce:latest \
  /app/config.example.yml > config.yml

openssl rand -hex 32
```

Mở tệp `config.yml` và gộp các mục dưới đây vào đúng khối tương ứng trong tệp mẫu vừa trích xuất (không khai báo trùng khóa cấp cao nhất và giữ nguyên các giá trị mặc định còn lại):

```yaml
app:
  publicOrigin: http://localhost:13000
  sampleData: false

i18n:
  defaultLocale: en-US

users:
  initialAdmin:
    username: admin
    email: admin@example.com
    password: replace-with-admin-password

secrets:
  keys:
    - version: 1
      key: replace-with-generated-key

auth:
  passwordReset:
    enabled: false
  emailAndPassword:
    enabled: true
    autoSignIn: false
    disableSignUp: true

database:
  default: main
  connections:
    main:
      dialect: postgres
      host: postgres
      port: 5432
      database: replace-with-database-name
      username: replace-with-database-user
      password: replace-with-database-password
      schemaManagement: managed
      migrations:
        autoRun: true
      seeds:
        autoRun: true
```

- Đặt `app.publicOrigin` bằng giao thức, tên miền (hoặc host) và cổng mà trình duyệt dùng để truy cập Studio (không kèm hậu tố `/main`).
- `users.initialAdmin` chỉ có hiệu lực khi khởi chạy với một cơ sở dữ liệu trống.
- Để kết nối tới một máy chủ PostgreSQL sẵn có, hãy cập nhật `database.connections.main` và xóa dịch vụ `postgres`, mục `depends_on` cùng volume tương ứng trong tệp Compose bên dưới.

> [!NOTE] Sao lưu khóa mã hóa của bạn
> `secrets.keys` dùng để mã hóa các thông tin xác thực lưu trong Studio. Hãy giữ nguyên khóa này xuyên suốt quá trình nâng cấp, di chuyển hệ thống và sao lưu nó cùng với cơ sở dữ liệu.

Lưu trữ tệp cục bộ hoạt động ngay sau khi cài với giới hạn mặc định 20 MiB mỗi tệp tải lên. Để chuyển sang Amazon S3 hoặc lưu trữ đối tượng tương thích S3, xem [Lưu trữ tệp và artifact](../reference/storage.md). Để cấu hình email mời thành viên và đặt lại mật khẩu, xem [Thông báo và đẩy tin](../admin/notifications.md#invitation-email). Xem đầy đủ các tùy chọn tại [Tham chiếu cấu hình](../reference/config.md).

**2. Tạo tệp Compose và khởi chạy Studio**

Tạo tệp `docker-compose.yml` trong thư mục `studio/` với thông tin cơ sở dữ liệu khớp với `config.yml`:

```yaml
services:
  studio:
    image: nocobase/studio-ce:latest
    init: true
    restart: unless-stopped
    depends_on:
      postgres:
        condition: service_healthy
    ports:
      - "127.0.0.1:13000:13000"
    volumes:
      - ./config.yml:/app/config.yml:ro
      - ./storage:/app/storage

  postgres:
    image: postgres:16
    command: ["postgres", "-c", "jit=off"]
    restart: unless-stopped
    environment:
      POSTGRES_DB: replace-with-database-name
      POSTGRES_USER: replace-with-database-user
      POSTGRES_PASSWORD: replace-with-database-password
    volumes:
      - postgres-data:/var/lib/postgresql/data
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U $$POSTGRES_USER -d $$POSTGRES_DB"]
      interval: 5s
      timeout: 5s
      retries: 10

volumes:
  postgres-data:
```

> [!TIP] Tắt PostgreSQL JIT
> Studio thực thi nhiều truy vấn ngắn với tần suất cao; khi bật biên dịch JIT của PostgreSQL, độ trễ thường tăng thay vì giảm. Dòng `command` ở trên tắt sẵn JIT cho container đi kèm. Nếu bạn dùng cơ sở dữ liệu PostgreSQL bên ngoài, hãy chạy `ALTER DATABASE "your_studio_database" SET jit = off;`, kết nối lại và xác nhận `SHOW jit;` trả về `off`.

Container Studio chạy dưới quyền **UID 1000**. Thiết lập chủ sở hữu và quyền truy cập tệp trước khi khởi chạy, rồi kiểm tra endpoint trạng thái:

```bash
sudo chown 1000:1000 config.yml storage
sudo chmod 600 config.yml

docker compose config --quiet
docker compose up -d
docker compose ps
curl -fsS http://localhost:13000/main/api/healthz
```

Chờ cho đến khi container báo `healthy` và endpoint kiểm tra trạng thái trả về `"ok": true`.

## Reverse proxy và HTTPS

Cấu hình ánh xạ cổng ở trên chỉ gắn cổng `13000` vào localhost. Để đội nhóm truy cập được, hãy đặt Studio sau một reverse proxy HTTPS hỗ trợ chuyển tiếp **WebSocket** (và tăng giới hạn kích thước request body trên proxy nếu bạn tăng giới hạn tệp đính kèm của Studio). Ví dụ với Caddy chạy trên cùng máy chủ:

```text
studio.example.com {
    reverse_proxy 127.0.0.1:13000
}
```

Sau khi cấu hình tên miền xong, cập nhật `app.publicOrigin` trong `config.yml` thành `https://studio.example.com` và tạo lại container:

```bash
docker compose up -d --force-recreate studio
```

## Kiểm tra lần đăng nhập đầu tiên

Mở `https://<tên-miền-của-bạn>/main/` và đăng nhập bằng tài khoản `users.initialAdmin`.

![Đăng nhập Studio bằng tài khoản quản trị khởi tạo](https://static-docs.nocobase.com/studio-en-login-20261111-normal-2x.webp)

Bạn sẽ thấy danh sách dự án đang trống, và trang đăng nhập không hiển thị liên kết đăng ký công khai. Về sau, khi kết nối runner và CLI `nb-studio`, hãy luôn dùng URL đầy đủ có kèm `/main`.

![Danh sách dự án trống sau lần đăng nhập đầu tiên](https://static-docs.nocobase.com/studio-en-ce-empty-projects-20261119-7bcc68297d.webp)

Trước khi mời các thành viên khác vào hệ thống, hãy kiểm tra nhanh vài thao tác cơ bản:

- Tải một tệp đính kèm lên một nhiệm vụ hoặc bình luận, tải lại trang và tải tệp xuống.
- Nếu đã cấu hình email, gửi thử một email mời và mở liên kết trong email.
- Nếu đã bật chức năng đặt lại mật khẩu, kiểm tra luồng **Forgot password**.

Tiếp theo, hãy thiết lập [Vận hành Studio bằng agent cục bộ](../admin/local-agent-ops.md), rồi chuyển sang [Chuẩn bị dự án đầu tiên](new-project.md) để kết nối nền tảng Git, đưa một runtime dùng chung vào hoạt động và khởi tạo dự án đầu tiên (hoặc kết nối trực tiếp GitHub, GitLab, Gitea hay Gitee tại [Tích hợp nền tảng Git](../configure/git.md)). Để vận hành lâu dài, xem [Nâng cấp và sao lưu](../admin/upgrade-and-backup.md).

## Xử lý sự cố

| Hiện tượng | Nội dung cần kiểm tra |
| --- | --- |
| Tải image bị quá thời gian hoặc báo không có quyền | Kiểm tra cấu hình proxy Docker, khả năng kết nối mạng ra ngoài và thông tin đăng nhập registry. |
| Container khởi động lại liên tục | Chạy `docker compose logs --tail=100 studio` để kiểm tra kết nối cơ sở dữ liệu và cú pháp YAML. |
| Không đọc được tệp cấu hình hoặc không ghi được vào storage | Xác nhận `./config.yml` là một tệp (không phải thư mục bị tự động tạo ra) và chạy `sudo chown 1000:1000 config.yml storage`. |
| Không tải được trang hoặc lỗi callback đăng nhập | Kiểm tra URL đã có `/main/` chưa, `app.publicOrigin` có khớp địa chỉ trình duyệt không và reverse proxy đã chuyển tiếp WebSocket chưa. |
