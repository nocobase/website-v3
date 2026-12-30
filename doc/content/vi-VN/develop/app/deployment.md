---
title: Triển khai
metaDescription: "Nắm vững hợp đồng runtime production của NocoBase 3 (điểm đầu vào standalone và embedded, kiểm tra tình trạng, tắt dịch vụ an toàn, chèn HTML lúc chạy, lỗi cần tránh với PM2), cụm không trạng thái Enterprise và tầng điều khiển lưu trữ đa ứng dụng."
---

Trang này giải thích hợp đồng runtime production của NocoBase 3 dưới góc nhìn nhà phát triển và kiến trúc sư: hành vi runtime một phiên bản ở bản Community, triển khai cụm đa phiên bản không trạng thái ở bản Enterprise, cùng nền tảng lưu trữ đa ứng dụng mã nguồn mở và Enterprise. Để xem hướng dẫn thiết lập hạ tầng, reverse proxy, Docker Compose, PM2 và Kubernetes, xem [Tổng quan triển khai production](../../manual/operations/deployment/overview.md) và [Tổng quan triển khai cụm](../../manual/operations/cluster/overview.md).

## Runtime production và hợp đồng triển khai một phiên bản

Thư mục `dist/` được tạo bởi `pnpm build` hỗ trợ cả hai chế độ chạy tiến trình độc lập lẫn chạy nhúng trong host theo cùng một hợp đồng vòng đời runtime nhất quán.

### Điểm đầu vào standalone so với embedded và kiểm tra tình trạng

`dist/package.json` cung cấp ba điểm đầu vào trong mục `exports`: `.` và `./embedded` trỏ tới `dist/server/embedded.js`, còn `./standalone` trỏ tới `dist/server/standalone.js`.

| Điểm đầu vào | Export và cơ chế kích hoạt | Trường hợp sử dụng |
| --- | --- | --- |
| `dist/server/standalone.js` | Biên dịch từ `server/standalone.ts` (`defineStandaloneServer()`), chỉ tự động gọi `startServer()` khi `if (import.meta.main)` là đúng | Chạy trực tiếp `node dist/server/standalone.js`, container Docker, PM2 |
| `dist/server/embedded.js` | Export `createServer(scope)` mà không tự mở cổng lắng nghe | Được lưu trữ và định tuyến theo nhu cầu bởi `@nocobase/app-host` |

Endpoint kiểm tra tình trạng tích hợp sẵn `GET <APP_BASE_PATH>/api/healthz` tuân theo hợp đồng cố định:

- Không yêu cầu xác thực, được miễn giới hạn tần suất (rate limiting) và không ghi vào nhật ký yêu cầu mức `info` tiêu chuẩn.
- Trả về payload JSON phẳng (**không** bọc trong `{ data: ... }`):

```json
{
  "ok": true,
  "app": { "name": "my-app", "basePath": "/main" },
  "basePath": "/main"
}
```

### Tắt dịch vụ an toàn, bắt tín hiệu khi khởi động và khóa khôi phục

- **Ngân sách rút kết nối và hết thời gian chờ**: Máy chủ production mặc định dành `30_000` ms để rút hết kết nối HTTP, bộ hẹn giờ buộc thoát an toàn `35_000` ms và thời gian chờ yêu cầu `600_000` ms, chịu giới hạn bởi `APP_SHUTDOWN_TIMEOUT_MS`.
- **Bắt tín hiệu khi khởi động (`watchStartupShutdownSignals`)**: Chặn `SIGINT` và `SIGTERM` trong lúc quá trình khởi động vẫn đang diễn ra (ví dụ đang chạy migration hoặc seed) để các khóa và kết nối cơ sở dữ liệu được giải phóng sạch sẽ trước khi thoát. Đặt `NOCOBASE_STRICT_STARTUP=true` khi bộ điều phối hoặc CI cần thoát lỗi ngay khi khởi động thất bại.
- **Khóa khôi phục bản sao lưu**: Các lệnh sao lưu và khôi phục giữ một khóa dùng chung tại `storage/.nocobase-backup/application.sqlite`. Khởi chạy máy chủ trong lúc đang khôi phục sẽ thất bại với mã `RESTORE_IN_PROGRESS` thay vì phục vụ dữ liệu dang dở.

### Chèn HTML lúc chạy, biến môi trường và lỗi thường gặp với PM2

Khi phục vụ tệp HTML của ứng dụng SPA, `runtime-html.ts` viết lại các đường dẫn tài nguyên tương đối `./` thành `publicBasePath` và chèn trực tiếp nhận diện thương hiệu `client.app` (`title`, `favicon`, `og:image` được phân giải theo `APP_PUBLIC_ORIGIN`), thẻ `<html lang>` cùng `<script id="nocobase-runtime-config">`.

Các biến môi trường production phổ biến (xem [Cấu hình server](server/configuration.md) để nắm đầy đủ mô hình phân tầng):

| Biến môi trường | Mặc định và vai trò |
| --- | --- |
| `APP_BASE_PATH` | Tiền tố đường dẫn mount công khai (ví dụ `/` hoặc `/main`) |
| `APP_CONFIG_FILE` | Đường dẫn tới tệp cấu hình YAML production (như `/app/config.yml`) |
| `APP_STORAGE_DIR` | Thư mục làm việc/lưu trữ cục bộ (dữ liệu tạm riêng từng bản sao trong cụm) |
| `APP_PUBLIC_ORIGIN` | Origin công khai bên ngoài (`https://app.example.com`) cho callback xác thực, kiểm tra origin và liên kết tuyệt đối |
| `APP_SERVER_HOST` / `APP_SERVER_PORT` | Địa chỉ host và cổng lắng nghe (runtime mặc định `127.0.0.1:13000`; Dockerfile mặc định `0.0.0.0:13000`) |
| `APP_SHUTDOWN_TIMEOUT_MS` | Ngân sách thời gian tắt dịch vụ an toàn tính bằng mili giây |
| `DB_*` / `SESSION_SECRET` / `SNOWFLAKE_WORKER_ID` | Ghi đè thông số kết nối cơ sở dữ liệu, bí mật phiên và worker ID thủ công |

> **Lưu ý khởi động quan trọng với PM2**: `dist/server/standalone.js` dựa vào `if (import.meta.main)` để bắt đầu lắng nghe cổng. Nếu `ecosystem.config.js` trỏ trực tiếp `script` tới `./dist/server/standalone.js` qua lớp bọc JS của PM2, `import.meta.main` sẽ trả về `false` và tiến trình âm thầm thoát rồi rơi vào vòng lặp khởi động lại. Luôn gọi `node` làm `script` đi kèm `interpreter: 'none'`:

```js
// ecosystem.config.js
export default {
  apps: [
    {
      name: 'my-app',
      script: 'node',
      args: './dist/server/standalone.js',
      interpreter: 'none',
      env: {
        NODE_ENV: 'production',
        APP_SERVER_HOST: '127.0.0.1',
        APP_SERVER_PORT: '13000',
      },
    },
  ],
};
```

### Chạy Docker image và các công cụ sao lưu tích hợp sẵn

Tệp `Dockerfile` mẫu được xây trên `node:24.15.0-bookworm-slim`, chạy dưới tài khoản không phải root `USER node`, chuẩn bị sẵn `/app/storage` và `/app/backups`, đồng thời định nghĩa sẵn `HEALTHCHECK` kiểm tra `<APP_BASE_PATH>/api/healthz`. Image cũng đóng gói sẵn bộ công cụ client PostgreSQL 17 (`pg_dump`, `pg_restore`, `psql`), MySQL 8.4 (`mysql`, `mysqldump`), `mariadb-dump` và `pigz` để lệnh `node dist/cli/index.js backup ...` hoạt động trực tiếp bên trong container.

## Cụm đa phiên bản không trạng thái Enterprise

Vận hành nhiều bản sao phía sau bộ cân bằng tải đòi hỏi loại bỏ trạng thái lưu trong bộ nhớ tiến trình và gắn mọi phân hệ chạy xuyên phiên bản vào hạ tầng dùng chung.

### Đánh giá các phụ thuộc cục bộ với Cluster readiness

Bản mẫu Enterprise cài đặt và bật sẵn `@nocobase/app-plugin-cluster-readiness` (`preinstall-and-enable`). Quản trị viên có thể kiểm tra mức độ sẵn sàng tại **System settings > System > Cluster readiness** (`/settings/distributed`, `pageAccess('settings.distributed')`, các đơn vị có thể `eject` gồm `distributedStatus` và `distributedGetStatus`) hoặc gọi `GET /api/distributed/status` (yêu cầu `actionAccess('cluster.readiness', 'read')`, `scopedKeys: true`, `Cache-Control: no-store`).

Báo cáo sẵn sàng phân loại mọi service đã đăng ký thành `sharing: 'local' | 'shared' | 'unknown'`, gắn cờ các backend chỉ chạy cục bộ cũng như các service chưa khai báo (`sharing: 'unknown'` báo `service.undeclared`). Không có khối `distributed:` cấp cao nhất trong `config.yml`; cơ chế kiểm tra sẽ quét trực tiếp các đăng ký service đang hoạt động.

### Kích hoạt các plugin backend phân tán và lưu trữ dùng chung

Trước khi mở rộng vượt quá một bản sao, hãy đáp ứng bốn điều kiện tiên quyết về hạ tầng dùng chung:

1. **Cơ sở dữ liệu máy chủ dùng chung và tắt tự động chạy migration**: Trỏ tất cả các bản sao về cùng một cơ sở dữ liệu PostgreSQL, MySQL hoặc MariaDB (xem [Kết nối và dialect](database/connections-and-dialects.md)), đồng thời đặt `database.connections.main.migrations.autoRun: false` và `seeds.autoRun: false` trong cấu hình production, chỉ chạy `node dist/cli/index.js db apply` một lần cho mỗi bản phát hành.
2. **Lưu trữ tệp dùng chung**: Cấu hình object storage hoặc hệ thống tệp dùng chung cho mọi collection lưu tệp, kiểm tra kỹ các bảng có gắn cứng tên ổ đĩa lưu trữ (xem [Lưu trữ tệp](server/file-storage.md)).
3. **Đồng nhất khóa bí mật, kho cấu hình và kho phiên**: Dùng chung cùng một `secrets.keys`, khóa bí mật xác thực, `APP_PUBLIC_ORIGIN` và `APP_BASE_PATH` trên mọi bản sao. Lưu kho cấu hình runtime trên cơ sở dữ liệu máy chủ dùng chung (đồng bộ cấu hình giữa các bản sao hiện dựa vào cơ chế thăm dò DB khoảng 30 giây một lần; chưa có bộ chuyển đổi thông báo dùng chung). Nếu ứng dụng dùng trực tiếp `@nocobase/session`, `session.stores.redis` đã được **tích hợp sẵn trong bản Community mã nguồn mở** (độc lập với plugin Caching) và không cần plugin thương mại.
4. **Đăng ký các plugin backend phân tán Enterprise**: Bảy plugin backend phân tán đi kèm trong bản mẫu Enterprise dưới dạng `preinstall-only` (đã có trong `devDependencies`). Bật các plugin bạn cần bằng lệnh `pnpm nocobase plugin register <package>`:

| Plugin Enterprise | Thay thế backend cục bộ | Tài liệu tham chiếu |
| --- | --- | --- |
| `@nocobase/app-plugin-caching-redis` | Bộ nhớ đệm trong tiến trình (trạng thái xác thực, bộ nhớ đệm ứng dụng) | [Cache](server/cache.md) |
| `@nocobase/app-plugin-concurrency-redis` | Khóa và loại trừ tương hỗ trong tiến trình | [Đồng thời](server/concurrency.md) |
| `@nocobase/app-plugin-jobs-redis` | Tác vụ nền và tác vụ định kỳ trong tiến trình (BullMQ) | [Jobs](server/jobs.md) |
| `@nocobase/app-plugin-queue-redis` | Backend hàng đợi tổng quát (BullMQ) | [Hàng đợi](server/queues.md) |
| `@nocobase/app-plugin-realtime-redis` | Phòng WebSocket và phát tán trên một nút đơn | [Thời gian thực](server/realtime.md) |
| `@nocobase/app-plugin-message-broker-rabbitmq` | Bus sự kiện trong tiến trình và truyền tin liên nút | [Message broker](server/message-broker.md) |
| `@nocobase/app-plugin-snowflake-worker` | Gán `SNOWFLAKE_WORKER_ID` thủ công | [Trình sinh ID](server/id-generator.md) |

### Quy tắc kiến trúc liên kết và cấu hình cho bộ chuyển đổi Redis và RabbitMQ

Mỗi bộ chuyển đổi phân tán đều kiểm tra cấu hình nghiêm ngặt ngay lúc khởi động:

- **`realtime-redis`**: **Chỉ hỗ trợ Redis độc lập (standalone)** — từ chối `sentinels` và `cluster`, từ chối các khóa cũ `realtime.adapter` / `realtime.redis`, cấm `realtime.broker.namespace` và từ chối ghi đè năm cờ an toàn nội bộ.
- **`caching-redis`**: Danh sách khóa cho phép nghiêm ngặt chỉ gồm `host`, `port`, `db`, `username` và `password` (**không hỗ trợ `url` hay `tls`**); bắt buộc phải có `keyPrefix`.
- **`concurrency-redis`**: Chỉ hỗ trợ Redis độc lập (`host`, `port`, `db`, `username`, `password`, `tls`, `connectTimeout`, `commandTimeout` — không hỗ trợ `url`, Cluster hay Sentinel); bắt buộc phải có `namespace`.
- **`jobs-redis` và `queue-redis`**: Kết nối Redis của BullMQ; rà soát các mục ghi đè riêng theo mô-đun (`scheduler.jobs`, `notification.jobs`, `mail.jobs`, `knowledge.jobs`) để đảm bảo không có mô-đun nào bị ghim lại bộ thực thi cục bộ.
- **`message-broker-rabbitmq`**: Hợp nhất phân biệt nghiêm ngặt — chỉ cấu hình `{ url, tls? }` HOẶC `{ host, port, username, password, vhost, ... }`, tuyệt đối không dùng đồng thời cả hai. Khi `maxAttempts > 1`, **bắt buộc có định tuyến `retry`**. `queue`, `retry.queue` và `deadLetter.queue` phải có tên khác nhau. Bộ chuyển đổi không bao giờ tự tạo exchange và queue. Sử dụng `rabbitmqPasswordEnvironment()` để ánh xạ mật khẩu qua biến môi trường.

### Tự động cấp Snowflake worker ID, tạo trước bảng và quyền giải phóng

Trong các cụm tự động mở rộng (autoscaling), `@nocobase/app-plugin-snowflake-worker` tự động thuê các Snowflake worker ID duy nhất từ cơ sở dữ liệu dùng chung thay vì phải quản lý thủ công `SNOWFLAKE_WORKER_ID` cho từng bản sao:

- **Tạo trước bảng thuê ID trước khi khởi động**: Vì cụm production đặt `migrations.autoRun: false`, hãy chạy bước chuẩn bị qua CLI trước khi khởi chạy các bản sao để bảng thuê worker tồn tại sẵn:

```bash
node dist/cli/index.js snowflake-worker prepare   # Tạo bảng thuê worker trước khi khởi động
node dist/cli/index.js snowflake-worker list      # Liệt kê các suất thuê đang hoạt động
node dist/cli/index.js snowflake-worker inspect <workerId>
node dist/cli/index.js snowflake-worker release <workerId>
```

- **Tập con ID và chính sách giải phóng**: Giới hạn tập ID được phép cấp bằng `workerIds`; `releasePolicy` hỗ trợ `manual` (mặc định) hoặc `heartbeat-timeout` (yêu cầu thời gian chờ tối thiểu `86400` giây để phòng sai lệch đồng hồ và khoảng tạm dừng kéo dài).
- **Quyền gọi API giải phóng**: `POST /api/snowflakeWorker/workers/:workerId/release` được đánh dấu `risk: 'high'` (**không** gắn `humanOnly`; chấp nhận API key có `{ scopedKeys: true }` và run token) và yêu cầu **cả hai** quyền `cluster.readiness/read` lẫn `snowflakeWorker/release`. Truyền `apply: false` để xem trước thao tác giải phóng; `Idempotency-Key` chỉ bắt buộc khi `apply: true`.

## Tổng quan lưu trữ đa ứng dụng và tầng điều khiển nền tảng

Ngoài việc mở rộng ngang một ứng dụng đơn lẻ, NocoBase 3 cung cấp cả các thành phần lưu trữ mã nguồn mở lẫn các plugin nền tảng Enterprise để vận hành cùng lúc nhiều ứng dụng độc lập.

### App Host mã nguồn mở và backend lưu trữ Docker

- **`@nocobase/app-host`**: Host đa ứng dụng mã nguồn mở hỗ trợ `APP_HOST_MODE=standalone` và `managed`. Host nạp ứng dụng thông qua hợp đồng `dist/server/embedded.js`, cung cấp các probe `/__health`, `/__live` và `/__ready`, quản lý kích hoạt nguội (cold activation) cùng thu hồi phiên bản nhàn rỗi, và hỗ trợ lời gọi `trustedApps`. Xem [App Host](../framework/app-host.md).
- **`@nocobase/app-host-docker`**: Backend lưu trữ container Docker sử dụng tiền tố container `nb-`, cổng nội bộ `13000`, và các điểm mount chuẩn tại `/app/storage`, `/app/config.yml` và `/app/backups`.

### Plugin triển khai Enterprise, multi-app và các preset năng lực

Bản Enterprise bổ sung các plugin tầng điều khiển đầy đủ lên trên host và kích hoạt chúng qua `pnpm run app:enable <preset>` (`multi-app`, `sub-app`, `multi-portal`, `tenant` và các tổ hợp):

- **`@nocobase/app-plugin-deployment`**: Danh mục gói ứng dụng, bản build phiên bản bất biến, các nút Daemon cục bộ/từ xa, điều khiển vòng đời phiên bản, sao lưu và di chuyển trực tuyến.
- **`@nocobase/app-plugin-multi-app`**: Không gian làm việc **My apps** cho người dùng (`/multiApp/myApps`) và SSO tích hợp sẵn xuyên suốt ứng dụng chính và các ứng dụng con triển khai độc lập.

Xem [Quản lý đa ứng dụng](../../manual/platform/multi-app.md) để tìm hiểu kiến trúc và vận hành nền tảng.

## Tài liệu liên quan

- Build sản phẩm `dist/` linh hoạt, chuyển nền tảng mô-đun native và đóng gói Docker: [Build](build.md)
- Nền tảng lưu trữ đa ứng dụng, kích hoạt lạnh và hợp đồng runtime nhúng: [Kiến trúc App Host](../framework/app-host.md)
- Hướng dẫn vận hành chi tiết cho triển khai đơn instance và cụm Enterprise: [Sổ tay › Tổng quan triển khai production](../../manual/operations/deployment/overview.md), [Sổ tay › Tổng quan triển khai cụm](../../manual/operations/cluster/overview.md)
- Vận hành nền tảng Multi-app Enterprise và quản lý SSO tập trung: [Sổ tay › Multi-app](../../manual/platform/multi-app.md)
