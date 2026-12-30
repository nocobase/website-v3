---
title: Phát triển ứng dụng tenant
metaDescription: "Xây dựng và đóng gói ứng dụng tenant NocoBase Enterprise cho Nền tảng đa khách thuê: bật năng lực tenant, tách mô-đun thương mại bằng Multi-portal, tuân thủ quy tắc đường dẫn và migration, cùng các bước kiểm tra trước phát hành."
minimumEdition: enterprise
---

Ứng dụng tenant thực chất là một ứng dụng NocoBase 3 Enterprise tiêu chuẩn. Bạn chỉ cần duy trì một kho mã nguồn duy nhất, build thành gói phiên bản bất biến (`dist.tar.gz`) và tải lên Nền tảng đa khách thuê để cấp phát các thực thể khách hàng cô lập.

## Bật năng lực ứng dụng tenant

Trong một thư mục trống hoặc không gian làm việc của ứng dụng Enterprise hiện có, hãy yêu cầu coding agent khởi tạo từ mẫu `tenant` bản Enterprise hoặc bật trực tiếp năng lực `tenant` — thao tác này nối sẵn Platform SSO, đồng bộ giấy phép tenant và khai báo `NOCOBASE_TENANT_ID` trong một bước duy nhất (các lệnh CLI thủ công được thu gọn ở cuối trang này).

> [!NOTE] Tránh khai báo trùng NOCOBASE_TENANT_ID
> Năng lực `tenant` tự động khai báo `NOCOBASE_TENANT_ID` — hãy xóa mọi khai báo thủ công trước đó, nếu không ứng dụng sẽ lỗi khi khởi động. Nền tảng sẽ kiểm tra khai báo này lúc tải lên và từ chối các gói lưu trữ thiếu biến này.

Mẫu `tenant` tiêu chuẩn của bản Enterprise hỗ trợ tenant **do nền tảng lưu trữ**: đồng bộ giấy phép trực tuyến, Platform SSO, cấp phép cổng ngay khi đang chạy và nâng cấp phiên bản. Các tính năng nền tảng sau còn phụ thuộc vào việc phiên bản ứng dụng có hỗ trợ giao thức tương ứng hay không. Mẫu hiện chưa có sẵn các tính năng này, vì vậy hãy tự triển khai và kiểm chứng trước khi cung cấp cho khách hàng:

- **Triển khai riêng**: nhập và xác thực giấy phép ngoại tuyến
- **Đặt lại mật khẩu quản trị viên ban đầu**: áp dụng yêu cầu đặt lại mật khẩu quản trị viên cục bộ do nền tảng gửi xuống
- **Khắc phục sự cố ở chế độ chỉ đọc**: chấp nhận truy cập chỉ đọc có ghi nhật ký kiểm tra của nhân viên nền tảng
- **Người dùng hoạt động trong 7 ngày**: báo cáo số lượng khi đồng bộ giấy phép
- **Cách ly tenant thử nghiệm với bên ngoài**: khai báo `NOCOBASE_TEST_COPY` và chặn tin nhắn gửi đi cùng lệnh gọi ra ngoài khi biến này được đặt

## Tách mô-đun bán theo hợp đồng bằng Multi-portal

Để bán từng mô-đun nghiệp vụ theo hợp đồng và bật thêm gói mở rộng ngay khi hệ thống đang chạy, hãy yêu cầu coding agent bật [Multi-portal](../multi-portal.md) **sau khi** đã bật `tenant`, rồi thêm từng mô-đun dưới dạng một portal (xem [Multi-portal](../multi-portal.md) để biết cách tạo và phát triển portal). Cần tuân thủ ba quy tắc phát hành cho Nền tảng đa khách thuê:

- **Mặc định chưa cài đặt**: Giữ `defaultInstalled: false` khi đăng ký phía server để nền tảng tự động cài đúng các portal có trong giấy phép; các portal chưa cài sẽ trả về `404` tại `/api/portals/<key>`.
- **Metadata portal, dependency runtime & key ổn định**: Khai báo `nocobase.portal` trong `package.json` của từng portal và liệt kê nó trong `dependencies` runtime ở thư mục gốc để quá trình nhập phiên bản tự động điền vào **Portal catalog**; giữ nguyên `nocobase.portal.key` sau khi đã xuất bản.
- **Khai báo rõ phụ thuộc giữa các portal**: Khai báo `dependencies` khi một portal phụ thuộc vào bảng dữ liệu hoặc dịch vụ của portal khác.

## Bốn quy tắc phát triển và migration

Vì một gói lưu trữ duy nhất sẽ chạy trên rất nhiều thực thể và cơ sở dữ liệu khách hàng cô lập:

- **Trung lập với đường dẫn và domain**: Không bao giờ gắn cứng `/main` hay domain của một khách hàng trong route, liên kết, lệnh gọi API hoặc callback. Hãy dùng `useApiClient()` (`usePortalApi()` trong portal) ở phía client và tạo URL phía server từ `app.config.get('app.publicOrigin')` cùng `app.config.get('app.publicBasePath')`. Không bao giờ đóng gói `config.yml`, `.env` hoặc `storage/`.
- **Tách biệt định danh với phân quyền & giữ kênh khôi phục cục bộ**: Platform SSO chỉ xác thực danh tính — mọi endpoint nghiệp vụ vẫn phải kiểm tra xác thực và phân quyền đầy đủ. Giữ cho `<base-path>/login?auth=local` hoạt động để khôi phục khẩn cấp và chuyển hướng thao tác đăng xuất cục bộ về `/login?signedOut=1`.
- **Migration đã phát hành là bất biến**: Không bao giờ chỉnh sửa hoặc đổi tên các tệp migration đã phát hành; mọi bản sửa lỗi phải nằm trong migration mới và áp dụng mẫu mở rộng rồi thu gọn (expand-and-contract) cho các thay đổi cột gây phá vỡ tương thích. Đặt các driver cơ sở dữ liệu được hỗ trợ (PostgreSQL / MySQL) trong `dependencies` ở thư mục gốc, và tránh tham chiếu chéo giữa các schema khi chạy cô lập theo schema trên PostgreSQL.
- **Seed lũy đẳng & tách riêng dữ liệu mẫu**: Seed thông thường chỉ chèn các bản ghi nền tảng thiết yếu mà không ghi đè chỉnh sửa của khách hàng; đánh dấu seed dữ liệu mẫu bằng `sample: true` (các tenant lưu trữ trên nền tảng/production luôn tắt `APP_SAMPLE_DATA`).

<span id="build-and-pre-release-checks"></span>
## Build và kiểm tra trước phát hành

Luôn tăng `version` trong `package.json` trước mỗi lần build (các phiên bản đã tải lên là bất biến), sau đó build `storage/exports/dist.tar.gz` đúng với hệ điều hành, kiến trúc CPU và phiên bản Node.js chính của nút đích. Xác nhận cục bộ ba bước kiểm tra trước khi tải lên:

1. Kiểm tra kiểu dữ liệu (typecheck), lint, bài kiểm thử và kiểm tra cấu hình đều vượt qua;
2. Gói lưu trữ không chứa `.env`, `config.yml` hay `storage/`, và `dist/variables.json` có khai báo `NOCOBASE_TENANT_ID` (chạy lệnh kiểm tra gói portal nếu dự án đã cấu hình; với mục tiêu PostgreSQL, xác nhận khả năng sao lưu và khôi phục theo schema đều trả về `true`);
3. Khởi chạy bản build với một `APP_BASE_PATH` khác `/main` để kiểm tra route và API, đồng thời xác minh migration cơ sở dữ liệu chạy thành công trên cả một cơ sở dữ liệu trống lẫn một bản sao từ phiên bản trước.

Tải lên thủ công hoặc đẩy qua CI tại [Phát hành & nâng cấp](releases.md), sau đó kiểm chứng SSO thực tế và cấp phép portal trên một tenant thử nghiệm.

## Chuyển đổi và đóng gói bằng coding agent

Bạn có thể yêu cầu coding agent trực tiếp ngay trong không gian làm việc của ứng dụng tenant:

```prompt
Chuyển đổi ứng dụng Enterprise này cho Nền tảng đa khách thuê:
- Bật năng lực tenant và kiểm tra không có khai báo NOCOBASE_TENANT_ID bị trùng;
- Bật Multi-portal và khởi tạo hai portal Equipment Ops và Spare Parts với defaultInstalled: false;
- Kiểm tra toàn bộ route và callback để loại bỏ đường dẫn /main gắn cứng, đồng thời đánh dấu các seed dữ liệu mẫu bằng sample: true;
- Tăng số phiên bản, build dist.tar.gz cho linux-x64 và Node.js 24, rồi chạy đầy đủ các bước kiểm tra trước phát hành.
```

<details>
<summary>Tham chiếu CLI thủ công (nhấn để mở rộng)</summary>

Khi làm việc không dùng coding agent hoặc khi tích hợp vào pipeline CI:

1. **Tạo mới hoặc bật năng lực `tenant`**:
   ```bash
   # Dự án mới
   pnpm create @nocobase/app@beta my-tenant-app --template tenant --template-tag beta
   cd my-tenant-app && pnpm nocobase config init --dialect sqlite && pnpm nocobase config check

   # Ứng dụng Enterprise hiện có
   pnpm app:enable tenant && pnpm app:enable tenant --apply
   pnpm install && pnpm nocobase config init --dialect sqlite && pnpm nocobase config check
   ```

   `--dialect` chọn cơ sở dữ liệu đích và chuyển driver tương ứng vào `dependencies` ở thư mục gốc để driver được đóng gói cùng gói lưu trữ. Ví dụ này dùng `sqlite`; hãy thay bằng `postgres`, `mysql` hoặc cơ sở dữ liệu khác khi cần. Nếu bỏ tùy chọn này, script và CI sẽ dừng với lỗi `DIALECT_REQUIRED`. Với cơ sở dữ liệu khác SQLite, hãy điền `database.connections.main` trong `config.yml` trước khi chạy `config check`. Nếu ứng dụng hiện có đã có `config.yml`, hãy truyền cơ sở dữ liệu đang dùng.

2. **Bật Multi-portal và tạo khung một portal**:
   ```bash
   pnpm app:enable multi-portal && pnpm app:enable multi-portal --apply
   pnpm install
   pnpm create @nocobase/portal@beta inventory \
     --title 'en-US=Spare Parts' --title 'zh-CN=备件库存' --icon Warehouse
   ```
3. **Build gói lưu trữ và chạy kiểm tra trước phát hành**:
   ```bash
   pnpm typecheck && pnpm lint && pnpm test && pnpm nocobase config check --no-connect
   pnpm build --target linux-x64 --node-version 24 --tar
   pnpm check:portal-archive storage/exports/dist.tar.gz   # nếu đã cấu hình trong repo của bạn
   node dist/cli/index.js backup capabilities --json      # kiểm tra schemaBackup/schemaRestore cho PostgreSQL
   ```

</details>
