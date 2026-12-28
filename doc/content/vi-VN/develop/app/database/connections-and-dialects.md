---
title: Kết nối cơ sở dữ liệu và dialect
metaDescription: "Cấu hình hoặc chuyển đổi cơ sở dữ liệu chính cho ứng dụng NocoBase 3: tổng quan 8 hệ quản trị cơ sở dữ liệu mã nguồn mở và thương mại, gói driver phụ thuộc, thiết lập config.yml và biến môi trường, khác biệt trường theo từng dialect, giới hạn phiên bản và xử lý sự cố kết nối."
---

Hướng dẫn này giải thích những cơ sở dữ liệu nào được NocoBase 3 hỗ trợ, cách cấu hình hoặc chuyển đổi **cơ sở dữ liệu chính** của ứng dụng (`database.connections.main`), cùng các gói driver phụ thuộc, trường cấu hình riêng theo từng dialect và giới hạn phiên bản của từng hệ quản trị.

Mẫu ứng dụng mặc định dùng SQLite cục bộ để bạn có thể phát triển mà không cần cài đặt máy chủ cơ sở dữ liệu riêng. Khi chuyển sang làm việc nhóm hoặc triển khai production, bạn có thể chuyển bất kỳ lúc nào sang PostgreSQL, MySQL, MariaDB, SQL Server, Oracle hoặc một cơ sở dữ liệu thương mại được hỗ trợ. Để kết nối đồng thời nhiều cơ sở dữ liệu hoặc đọc các bảng nghiệp vụ ngoài hiện có, hãy xem [Kết nối cơ sở dữ liệu ngoài](external-databases.md).

## Các cơ sở dữ liệu được hỗ trợ

Chỉ định loại cơ sở dữ liệu trong cấu hình kết nối bằng trường `dialect` (chẳng hạn `postgres` hoặc `mysql`). Khi gói driver tương ứng đã được cài đặt trong `dependencies` chạy production của ứng dụng, ứng dụng sẽ tự động nạp driver lúc khởi động dựa theo `dialect` mà không cần đăng ký thủ công.

### Cơ sở dữ liệu mã nguồn mở

| Cơ sở dữ liệu | `dialect` | Gói driver | Cổng mặc định | Các trường kết nối chính |
| --- | --- | --- | --- | --- |
| SQLite | `sqlite` | `@nocobase/db-sqlite` | Không có | `database` (đường dẫn tương đối được phân giải dưới `storage/`) |
| PostgreSQL | `postgres` | `@nocobase/db-postgres` | 5432 | `database`, `schema` (mặc định `public`), `ssl` |
| MySQL, MariaDB | `mysql` | `@nocobase/db-mysql` | 3306 | `database`, `charset` (mặc định `utf8mb4`), `ssl` hoặc `socketPath` |
| Microsoft SQL Server | `mssql` | `@nocobase/db-mssql` | 1433 | `database`, `encrypt`, `trustServerCertificate` |
| Oracle Database | `oracle` | `@nocobase/db-oracle` | 1521 | `serviceName` (ví dụ `FREEPDB1`; đối tượng lưu trong schema của tài khoản) |

*(MariaDB dùng chung cả gói driver và `dialect: mysql` với MySQL.)*

### Cơ sở dữ liệu thương mại

| Cơ sở dữ liệu | `dialect` | Gói driver | Cổng mặc định | Điều kiện tiên quyết và trường chính |
| --- | --- | --- | --- | --- |
| Dameng<br><span class="edition-badge professional" title="Có sẵn trong phiên bản Professional và Enterprise">Professional+</span> | `dameng` | `@nocobase/db-dameng` | 5236 | Driver thử nghiệm; cần kiểm chứng kỹ trên phiên bản đích của bạn. Dùng `schema` (cũng hỗ trợ `connectString`) |
| KingbaseES<br><span class="edition-badge professional" title="Có sẵn trong phiên bản Professional và Enterprise">Professional+</span> | `kingbase` | `@nocobase/db-kingbase` | 54321 | Yêu cầu chế độ tương thích PostgreSQL (`DB_MODE=pg`); dùng `database` và `schema` |
| OceanBase CE<br><span class="edition-badge professional" title="Có sẵn trong phiên bản Professional và Enterprise">Professional+</span> | `oceanbase` | `@nocobase/db-oceanbase` | 2881 | Yêu cầu tenant tương thích MySQL; tên đăng nhập phải kèm thông tin tenant; hỗ trợ `socketPath` |

Ba driver trên là các gói thương mại. Trước khi cài đặt, hãy đăng nhập vào **NocoBase Customer Portal** để lấy giấy phép thương mại và cấu hình quyền truy cập vào private registry.

## Cấu hình hoặc chuyển đổi cơ sở dữ liệu chính

Hãy chuẩn bị sẵn một cơ sở dữ liệu hoặc schema trống riêng cho ứng dụng, đồng thời bảo đảm tài khoản có đủ quyền kết nối, đọc ghi dữ liệu, tạo và chỉnh sửa bảng cũng như chỉ mục. Chạy toàn bộ các lệnh dưới đây tại thư mục gốc của ứng dụng.

### Bước 1: Chuẩn bị driver và khởi tạo cấu hình

- **Khởi tạo lần đầu trên dự án mới (cơ sở dữ liệu mã nguồn mở)**: Mẫu mặc định đã cài sẵn năm driver mã nguồn mở trong `devDependencies`. Chạy lệnh khởi tạo để CLI tự động chuyển driver được chọn sang `dependencies` cho production, cập nhật lockfile và sinh tệp `config.yml` cùng khóa mã hóa chính ban đầu trong `secrets.keys`:

```bash
# Chọn cơ sở dữ liệu tương tác, điền thông tin kết nối và kiểm tra khả năng kết nối
pnpm nocobase config init

# Hoặc chỉ định trực tiếp dialect (sqlite / postgres / mysql / mssql / oracle)
pnpm nocobase config init --dialect postgres
```

- **Chuyển đổi cơ sở dữ liệu khi đã có `config.yml`, hoặc dùng cơ sở dữ liệu thương mại**: Trước hết cài driver đích vào `dependencies` cho production (`pnpm build` chỉ đóng gói các driver nằm trong `dependencies`), sau đó chỉnh sửa trực tiếp mục `database` trong tệp `config.yml` hiện tại và **giữ nguyên `secrets.keys` sẵn có** (đổi cấu hình kết nối không tự di chuyển dữ liệu từ cơ sở dữ liệu cũ):

```bash
# Ví dụ: cài đặt một driver thương mại hoặc bổ sung driver khác vào dependencies
pnpm add @nocobase/db-kingbase
```

### Bước 2: Điền tham số kết nối (`config.yml` hoặc biến môi trường)

Điền `database.connections.main` trong `config.yml` theo đúng định dạng ở mục tiếp theo (giữ nguyên `secrets` và các phần khác trong tệp thay vì ghi đè toàn bộ tệp).

- **Không commit `config.yml` lên Git**, và **không viết `${DB_PASSWORD}` trong YAML** (YAML không tự nội suy biến, và `config check` sẽ cảnh báo khi gặp chuỗi giữ chỗ nguyên văn).
- Khuyến nghị ghi đè tham số kết nối chính bằng biến môi trường: `DB_DIALECT`, `DB_HOST`, `DB_PORT`, `DB_DATABASE`, `DB_USERNAME`, `DB_PASSWORD`, `DB_SSL` và `DB_FILENAME` (hoặc ghi giá trị an toàn bằng CLI để mật khẩu không lưu lại trong lịch sử shell):

```bash
pnpm nocobase config set database.connections.main.host=db.example.com database.connections.main.username=app_user
pnpm nocobase config set --from-env database.connections.main.password=DB_PASSWORD
```

### Bước 3: Kiểm tra kết nối và khởi chạy

```bash
pnpm nocobase config check --connect
pnpm dev
```

Mặc định, `pnpm nocobase config check` kiểm tra kết nối thật đối với các cơ sở dữ liệu không phải SQLite; truyền `--connect` để kiểm tra cả SQLite, `--no-connect` để chỉ kiểm tra định dạng và gói phụ thuộc ngoại tuyến, hoặc `--strict` để coi mọi cảnh báo là lỗi. Khi khởi chạy ứng dụng lần đầu với cơ sở dữ liệu trống, hệ thống sẽ tự động chạy migration và khởi tạo dữ liệu.

## Ví dụ `config.yml` theo từng cơ sở dữ liệu

Thay thế host, cổng, tên cơ sở dữ liệu, tên người dùng và mật khẩu trong các ví dụ bên dưới bằng giá trị môi trường thực tế của bạn.

### SQLite

```yaml
database:
  default: main
  connections:
    main:
      dialect: sqlite
      database: database.sqlite
```

- Trong YAML, dùng `database` để chỉ đường dẫn tệp; đường dẫn tương đối được phân giải trong `storage/` (cũng hỗ trợ đường dẫn tuyệt đối và `:memory:`). Bảo đảm thư mục `storage/` tồn tại và tiến trình ứng dụng có quyền ghi trước khi khởi chạy, đồng thời lưu bền vững tệp này qua các lần triển khai lại.

### PostgreSQL

```yaml
database:
  default: main
  connections:
    main:
      dialect: postgres
      host: db.example.com
      port: 5432
      database: my_app
      schema: public
      username: app_user
      password: "replace-with-your-password"
      ssl: true
```

- `schema` mặc định là `public`, hoặc có thể đặt sang một schema riêng đã được cấp quyền. Đặt `ssl: false` khi không dùng TLS. Khi dùng chứng chỉ CA tùy chỉnh, chuyển `ssl` thành object và đặt **nội dung chứng chỉ PEM** (không phải đường dẫn tệp) vào `ssl.ca`.

### MySQL và MariaDB

```yaml
database:
  default: main
  connections:
    main:
      dialect: mysql
      host: db.example.com
      port: 3306
      database: my_app
      username: app_user
      password: "replace-with-your-password"
      charset: utf8mb4
      ssl: true
```

- MariaDB cũng dùng `dialect: mysql` (không viết `mariadb`). Đặt `ssl: false` khi không dùng TLS, hoặc truyền nội dung chứng chỉ PEM vào `ssl.ca` nếu dùng CA tùy chỉnh. Với kết nối Unix socket, dùng `socketPath` thay cho `host` và `port`.

### Microsoft SQL Server

```yaml
database:
  default: main
  connections:
    main:
      dialect: mssql
      host: db.example.com
      port: 1433
      database: my_app
      username: app_user
      password: "replace-with-your-password"
      encrypt: true
      trustServerCertificate: false
```

- Các named instance cũng yêu cầu host và cổng TCP có thể truy cập trực tiếp. Ở môi trường kiểm thử cục bộ dùng chứng chỉ tự ký, bạn có thể tạm đặt `trustServerCertificate` thành `true`, nhưng môi trường production nên giữ `false` kèm chứng chỉ tin cậy.

### Oracle Database

```yaml
database:
  default: main
  connections:
    main:
      dialect: oracle
      host: db.example.com
      port: 1521
      serviceName: FREEPDB1
      username: app_user
      password: "replace-with-your-password"
```

- Oracle dùng `serviceName` (tên dịch vụ PDB đích, không phải SID); **không** đặt trường `database`. Xác nhận rằng tài khoản đã được cấp hạn mức tablespace (tablespace quota).

### Dameng (Professional+)

```yaml
database:
  default: main
  connections:
    main:
      dialect: dameng
      host: db.example.com
      port: 5236
      schema: APP_USER
      username: APP_USER
      password: "replace-with-your-password"
```

- Giữ nguyên chính xác chữ hoa, chữ thường của tên schema được cấp trong `schema` (bạn cũng có thể dùng `connectString` thay cho `host` và `port`); **không** đặt trường `database`. Driver này ở trạng thái thử nghiệm, nên hãy kiểm thử kỹ trên phiên bản Dameng mục tiêu trước khi vận hành chính thức.

### KingbaseES (Professional+)

```yaml
database:
  default: main
  connections:
    main:
      dialect: kingbase
      host: db.example.com
      port: 54321
      database: my_app
      schema: public
      username: app_user
      password: "replace-with-your-password"
      ssl: true
```

- Yêu cầu chế độ tương thích PostgreSQL (`DB_MODE=pg`), tuy nhiên bạn vẫn phải cài đặt `@nocobase/db-kingbase` và thiết lập `dialect: kingbase`. Cấu hình TLS tương tự PostgreSQL.

### OceanBase (Professional+)

```yaml
database:
  default: main
  connections:
    main:
      dialect: oceanbase
      host: db.example.com
      port: 2881
      database: my_app
      username: app_user@tenant_name
      password: "replace-with-your-password"
      charset: utf8mb4
      ssl: true
```

- Sử dụng tenant tương thích MySQL. Khi kết nối qua proxy (OBProxy), hãy dùng địa chỉ endpoint thực tế của proxy và cung cấp đầy đủ tên đăng nhập kèm thông tin tenant; `socketPath` cũng được hỗ trợ.

## Giới hạn phiên bản, gói phụ thuộc native và đóng gói đa nền tảng

- **MySQL và MariaDB**: Lọc dữ liệu JSON dựa vào `JSON_OVERLAPS` (yêu cầu **MySQL >= 8.0.17** hoặc **MariaDB >= 10.9**); biểu thức giá trị mặc định cho `TEXT` yêu cầu **MySQL >= 8.0.13** hoặc **MariaDB >= 10.2.1**.
- **OceanBase**: Không hỗ trợ giá trị mặc định trên cột `TEXT` hoặc `JSON` (driver tự động bỏ qua mặc định JSON kèm cảnh báo khi tạo và sửa bảng, nên thao tác chèn phải truyền giá trị tường minh). Khi thêm cột `NOT NULL` vào bảng đã có dữ liệu, hãy thêm ở trạng thái cho phép null trước, backfill các dòng hiện có rồi mới siết lại thành `NOT NULL`.
- **Driver native và triển khai đa nền tảng**:
  - `better-sqlite3` (SQLite) mặc định dùng tệp nhị phân biên dịch sẵn trên các nền tảng phổ biến Linux (glibc / musl), macOS và Windows kiến trúc x64 và arm64 (`allowBuilds` trong `pnpm-workspace.yaml` mặc định là `better-sqlite3: false`); trên các nền tảng khác, hãy chuẩn bị bộ công cụ biên dịch C++, đổi thiết lập đó thành `true` và cài đặt lại.
  - Nếu `oracledb` bị thiếu tệp nhị phân, hãy kiểm tra `allowBuilds` và chạy `pnpm rebuild oracledb`.
  - Khi triển khai sang hệ điều hành hoặc kiến trúc CPU khác, hãy build lại cho nền tảng đích từ thư mục mã nguồn (chẳng hạn `pnpm build --target linux-x64`) thay vì sao chép `node_modules` từ máy cục bộ (xem [Build](../build.md)).
- **Phiên bản tham chiếu trong bộ kiểm thử tích hợp chính thức** (chỉ mang tính tham khảo, không phải danh sách giới hạn phiên bản tối thiểu đầy đủ): PostgreSQL 16, MySQL 8.4, MariaDB 10.11, SQL Server 2022, Oracle Free 23, Dameng DM8, KingbaseES V9R1C1B30 và OceanBase CE 4.4.2-lts.

## Xử lý sự cố kết nối thường gặp

| Triệu chứng | Mục cần kiểm tra |
| --- | --- |
| Thiếu driver cơ sở dữ liệu | Xác nhận gói `@nocobase/db-*` tương ứng đã nằm trong `dependencies` production (driver thương mại yêu cầu xác thực private registry trước), và chạy lại `pnpm build` sau khi thêm driver |
| Kết nối quá thời gian chờ hoặc bị từ chối | Từ máy chủ chạy ứng dụng, kiểm tra hostname, cổng, địa chỉ lắng nghe của cơ sở dữ liệu, quy tắc tường lửa và danh sách IP được phép trên hạ tầng cloud |
| Sai tên người dùng hoặc mật khẩu | Kiểm tra thông tin đăng nhập và danh sách host nguồn được phép truy cập; với OceanBase, kiểm tra tên người dùng đầy đủ gồm cả thông tin tenant |
| Cơ sở dữ liệu, schema hoặc service không tồn tại | Xác nhận cơ sở dữ liệu đích đã được tạo và đã cấp quyền schema; với Oracle, kiểm tra lại `serviceName` |
| Lỗi TLS hoặc chứng chỉ | Kiểm tra yêu cầu mã hóa của máy chủ, hostname chứng chỉ và độ tin cậy của CA; `ssl.ca` phải chứa văn bản PEM, không phải đường dẫn tệp |
| `config check` thành công nhưng migration lúc khởi động bị lỗi | Xem lỗi migration đầu tiên và kiểm tra quyền tạo hoặc sửa bảng và chỉ mục; với Oracle, kiểm tra thêm hạn mức tablespace |
| Đã sửa `config.yml` nhưng vẫn kết nối tới cơ sở dữ liệu cũ | Kiểm tra xem `DB_DIALECT`, `DB_HOST`, `DB_PORT`, `DB_DATABASE` hay biến môi trường khác có đang ghi đè tệp cấu hình không (kiểm tra bằng `pnpm nocobase config get database --explain`) |
| SQLite không thể mở tệp | Kiểm tra thư mục cha `storage/` đã tồn tại chưa và người dùng chạy ứng dụng có quyền ghi hay không |

## Tài liệu liên quan

- Kết nối nhiều cơ sở dữ liệu và đọc cơ sở dữ liệu ngoài sẵn có: [Kết nối cơ sở dữ liệu ngoài](external-databases.md)
- Mô hình hóa, migration và dữ liệu khởi tạo: [Collection và trường dữ liệu](collections.md), [Migration cơ sở dữ liệu](migrations.md), [Seed và dữ liệu mẫu](seeds.md)
- Thứ tự ưu tiên cấu hình đầy đủ, biến môi trường và xoay vòng khóa: [Hướng dẫn sử dụng > Cấu hình](../../../manual/operations/configuration.md), [Tham chiếu cấu hình](../../reference/configuration.md)
- Build đa nền tảng và triển khai production: [Build](../build.md), [Hướng dẫn sử dụng > Tổng quan triển khai production](../../../manual/operations/deployment/overview.md)
