---
title: PM2 cluster và Docker Compose
metaDescription: "Chạy nhiều instance của ứng dụng NocoBase 3 Enterprise đã chuẩn hóa cụm bằng chế độ PM2 cluster hoặc các replica Docker Compose, chạy migration một lần duy nhất, mở rộng hoặc thu gọn quy mô và cấu hình reverse proxy cân bằng tải."
---

Sau khi hoàn tất cơ sở dữ liệu dùng chung, Redis (và RabbitMQ nếu cần), lưu trữ đối tượng, đăng ký các plugin phân tán Enterprise và tắt `migrations.autoRun` cùng `seeds.autoRun` trong `config.yml` trên production (xem [Tổng quan triển khai cụm](overview.md)), bạn có thể vận hành nhiều replica ứng dụng bằng **chế độ PM2 cluster** hoặc **Docker Compose**.

> [!NOTE]
> Chạy worker PM2 cluster hoặc replica Docker Compose trên cùng một máy chủ giúp tận dụng nhiều nhân CPU và chịu được việc từng tiến trình khởi động lại, nhưng không bảo vệ được khi cả máy chủ gặp sự cố. Để có khả năng chống chịu lỗi đa máy chủ, hãy triển khai trên nhiều máy chủ độc lập phía sau bộ cân bằng tải có tính sẵn sàng cao hoặc sử dụng [Triển khai với Kubernetes và Helm](kubernetes.md).

## Hạng mục dùng chung và hạng mục riêng từng instance

Hai công cụ quản lý tiến trình khác nhau nhưng chia sẻ chính xác cùng ranh giới runtime (các ví dụ bên dưới dùng hai instance chạy tại `https://apps.example.com/main/`):

| Hạng mục | Quan hệ giữa các instance |
| --- | --- |
| **Bản build / image ứng dụng** | Chạy chính xác cùng một phiên bản build, plugin và code nghiệp vụ |
| **Cơ sở dữ liệu, Redis và RabbitMQ** | Kết nối tới cùng các dịch vụ dùng chung với cùng namespace, `keyPrefix` và vhost |
| **Tệp nghiệp vụ** | Lưu trên hệ thống lưu trữ đối tượng dùng chung (S3, OSS) hoặc hệ thống tệp dùng chung; thư mục `storage/` của từng instance không phải nơi lưu tệp tải lên chung |
| **Cấu hình production và khóa bí mật** | Dùng chung một `config.yml` (`secrets.keys`, `app.publicOrigin`, `APP_BASE_PATH`) |
| **Thiết lập cục bộ của từng instance** | Thư mục làm việc cục bộ (`APP_STORAGE_DIR`) và định danh node riêng; cấp phát Snowflake tự động (`mode: auto`) hoặc `SNOWFLAKE_WORKER_ID` duy nhất cho từng instance |

## Triển khai bằng chế độ PM2 cluster

Cài đặt Node.js 24+ và PM2 toàn cục (`npm install -g pm2`) trên máy chủ Linux và chạy toàn bộ lệnh dưới cùng một tài khoản dịch vụ. Chế độ `cluster` của PM2 chia sẻ chung một cổng cục bộ (`127.0.0.1:13000`) cho tất cả các worker nên địa chỉ đích trên reverse proxy không cần thay đổi khi bạn tăng hoặc giảm số worker.

### Thư mục, tệp khởi chạy và cấu hình ecosystem

Build và tải gói nén khớp kiến trúc đích từ máy phát triển lên máy chủ (xem [Triển khai với PM2](../deployment/pm2.md)), sau đó giải nén trên máy chủ:

```bash
mkdir -p /srv/my-app
cd /srv/my-app
tar -xzf /tmp/my-app.tar.gz
mkdir -p storage/cli logs
```

Đặt tệp `config.yml` bản production (đã cấu hình các backend dùng chung và tắt tự động migration) tại `/srv/my-app/config.yml` rồi giới hạn quyền truy cập (`chmod 600 config.yml`).

Tạo tệp `pm2-entry.cjs` để tách riêng `APP_STORAGE_DIR` và `APP_CONFIG_NODE_ID` cho từng worker dựa trên biến `NODE_APP_INSTANCE` của PM2:

```js title="pm2-entry.cjs"
const { mkdirSync } = require('node:fs');
const path = require('node:path');

const worker = process.env.NODE_APP_INSTANCE ?? '0';
process.env.APP_STORAGE_DIR = path.join(__dirname, 'storage', `worker-${worker}`);
process.env.APP_CONFIG_NODE_ID = process.env.APP_CONFIG_NODE_ID || `worker-${worker}`;
mkdirSync(process.env.APP_STORAGE_DIR, { recursive: true });

import('./dist/server/standalone.js')
  .then(({ startServer }) => startServer())
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
```

Tạo `ecosystem.config.cjs` với tên miền và đường dẫn mount thực tế của bạn:

```js title="ecosystem.config.cjs"
module.exports = {
  apps: [
    {
      name: 'my-app',
      cwd: __dirname,
      script: './pm2-entry.cjs',
      exec_mode: 'cluster',
      instances: 2,
      autorestart: true,
      kill_timeout: 60000,
      time: true,
      out_file: './logs/app.out.log',
      error_file: './logs/app.err.log',
      env: {
        NODE_ENV: 'production',
        NOCOBASE_STRICT_STARTUP: 'true',
        APP_CONFIG_FILE: `${__dirname}/config.yml`,
        APP_SERVER_HOST: '127.0.0.1',
        APP_SERVER_PORT: '13000',
        APP_PUBLIC_ORIGIN: 'https://apps.example.com',
        APP_BASE_PATH: '/main',
        APP_SAMPLE_DATA: 'false',
      },
    },
  ],
};
```

> [!TIP]
> Biến `NODE_APP_INSTANCE` của PM2 chỉ tách thư mục tạm cục bộ và nhãn node — nó **không** tự gán `workerId` của Snowflake. Hãy bật `@nocobase/app-plugin-snowflake-worker` (`mode: auto`) để mỗi worker tự động nhận một ID duy nhất.

### Kiểm tra cấu hình, chạy migration một lần và khởi chạy

Trong thư mục triển khai, xuất các biến môi trường runtime tương ứng, kiểm tra kết nối và chạy migration cơ sở dữ liệu đúng một lần:

```bash
export NODE_ENV=production
export APP_CONFIG_FILE="$PWD/config.yml"
export APP_STORAGE_DIR="$PWD/storage/cli"
export APP_PUBLIC_ORIGIN=https://apps.example.com
export APP_BASE_PATH=/main
export APP_SAMPLE_DATA=false

node dist/cli/index.js config check --connect
node dist/cli/index.js db apply --connection main --json
```

Khởi chạy cụm PM2 rồi kiểm tra trạng thái và sức khỏe dịch vụ:

```bash
pm2 start ecosystem.config.cjs
pm2 status
curl --fail http://127.0.0.1:13000/main/api/healthz
```

Xác nhận cả hai worker `my-app` đều đang `online` và `/api/healthz` trả về `ok: true`, sau đó kết nối với reverse proxy của bạn.

### Mở rộng quy mô và tự khởi chạy cùng hệ thống

Thay đổi số lượng worker trực tiếp bằng `pm2 scale`:

```bash
pm2 scale my-app 4
pm2 status
```

Cập nhật lại giá trị `instances` trong `ecosystem.config.cjs` cho khớp rồi chạy `pm2 save`. Để tự khôi phục sau khi máy chủ khởi động lại, chạy `pm2 startup` một lần, thực thi câu lệnh hệ thống được in ra và chạy `pm2 save`. Khi giảm số worker, các kết nối WebSocket trên worker bị dừng sẽ ngắt; trình duyệt khách cần tự kết nối lại và đồng bộ lại trạng thái.

## Chạy nhiều replica bằng Docker Compose

Đảm bảo máy chủ đã cài Docker và Docker Compose (phiên bản có hỗ trợ `--wait`). Tất cả các replica đều khởi chạy từ cùng một image và mount chung tệp `config.yml` ở chế độ chỉ đọc.

### Image, cấu hình production và lưu trữ dùng chung

Sau khi đăng ký các plugin phân tán Enterprise, hãy build và chuyển image production lên máy chủ (xem [Triển khai với Docker](../deployment/docker.md)):

```bash
pnpm build --target linux-x64 --node-version 24
docker build --platform linux/amd64 --build-arg DIST=prebuilt -t my-app:cluster .
```

Chuẩn bị thư mục `/srv/my-app` trên máy chủ và cấp quyền sở hữu tệp `config.yml` cho người dùng trong container (UID `1000`):

```bash
mkdir -p /srv/my-app
cd /srv/my-app
sudo chown 1000:1000 config.yml
sudo chmod 600 config.yml
```

Thư mục `/app/storage` bên trong mỗi container chỉ là vùng nhớ tạm cục bộ không lưu bền vững. Tệp tải lên, bản xuất nhật ký kiểm toán và tệp đính kèm tác vụ bắt buộc phải dùng lưu trữ đối tượng dùng chung (hoặc một volume chia sẻ đa node được mount tường minh).

### Định nghĩa Compose hỗ trợ mở rộng quy mô

Tạo tệp `compose.yml` trong `/srv/my-app`:

```yaml title="compose.yml"
services:
  app:
    image: my-app:cluster
    init: true
    restart: unless-stopped
    stop_grace_period: 60s
    environment:
      APP_CONFIG_FILE: /app/config.yml
      APP_STORAGE_DIR: /app/storage
      APP_SERVER_HOST: 0.0.0.0
      APP_SERVER_PORT: '13000'
      APP_PUBLIC_ORIGIN: https://apps.example.com
      APP_BASE_PATH: /main
      APP_SAMPLE_DATA: 'false'
      NOCOBASE_STRICT_STARTUP: 'true'
    ports:
      - target: 13000
        host_ip: 127.0.0.1
    volumes:
      - ./config.yml:/app/config.yml:ro
```

Không gắn cố định cổng máy chủ (host port) giúp Docker tự cấp cho mỗi replica một cổng loopback riêng trên `127.0.0.1` để reverse proxy cục bộ cân bằng tải. Kiểm tra cú pháp tệp cấu hình:

```bash
docker compose -p my-app config --quiet
```

### Chạy migration một lần, khởi chạy replica và mở rộng quy mô

Chạy kiểm tra cấu hình và migration cơ sở dữ liệu một lần duy nhất trong container tạm:

```bash
docker compose -p my-app run --rm --no-deps app \
  node dist/cli/index.js config check --connect
docker compose -p my-app run --rm --no-deps app \
  node dist/cli/index.js db apply --connection main --json
```

Khởi chạy hai replica và chờ cả hai vượt qua kiểm tra sức khỏe:

```bash
docker compose -p my-app up -d --scale app=2 --wait --wait-timeout 180
docker compose -p my-app ps
```

Xem cột `PORTS` trong kết quả `docker compose ps` để lấy cổng loopback đã cấp cho từng replica. Bạn có thể mở rộng lên bốn replica hoặc thu gọn về hai bằng cách chạy lại `up -d` với `--scale app=<số-lượng>`.

## Kết nối reverse proxy và kiểm chứng

- **Cấu hình upstream cân bằng tải**: Trỏ Nginx hoặc reverse proxy về `127.0.0.1:13000` với chế độ PM2 cluster, hoặc liệt kê cổng loopback của mọi replica trong khối `upstream` với Docker Compose (hoặc đặt proxy chung mạng Docker). Sau mỗi lần mở rộng quy mô hay tạo lại container Compose, hãy cập nhật danh sách cổng upstream và tải lại proxy. Giữ nguyên tiền tố đường dẫn `/main` và bật nâng cấp WebSocket (xem [Reverse proxy và HTTPS](../deployment/reverse-proxy.md)).
- **Kiểm chứng trên hai instance**: Mở `https://apps.example.com/main/settings/distributed` để xác nhận không còn mục **Must fix** nào, sau đó hoàn tất toàn bộ các bước trong [danh sách kiểm tra nghiệm thu trên hai instance](overview.md#two-instance-acceptance-checklist).

## Tài liệu liên quan

- Kiểm tra mức độ sẵn sàng cụm, lựa chọn backend phân tán và nghiệm thu hai instance: [Tổng quan triển khai cụm](overview.md)
- Điều phối container đa node và Helm chart: [Triển khai với Kubernetes và Helm](kubernetes.md)
- Thiết lập đơn instance cơ bản và cấu hình reverse proxy: [Triển khai bằng PM2 (app-installer)](../deployment/pm2.md), [Triển khai bằng Docker](../deployment/docker.md), [Cấu hình reverse proxy và HTTPS](../deployment/reverse-proxy.md)
