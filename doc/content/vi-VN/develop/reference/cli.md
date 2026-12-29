---
title: Tham chiếu CLI
metaDescription: "Tài liệu tham chiếu CLI ứng dụng NocoBase 3 (pnpm nocobase), các script kiểm tra chất lượng gói, chỉnh sửa cấu hình và kho lưu trữ, thao tác cơ sở dữ liệu và sao lưu, kiểm tra OpenAPI/phân quyền/ngôn ngữ, đăng ký và eject plugin, đồng bộ skills và tự động hóa bằng JSON."
---

Trang này trình bày lệnh `nocobase` của ứng dụng (`@nocobase/app-cli`), các script trong `package.json` của bản mẫu mặc định cùng hai công cụ khởi tạo `@nocobase/create-plugin` và `@nocobase/create-portal`. Để tạo ứng dụng và triển khai production, xem [Tạo và khởi chạy ứng dụng](../../manual/start/create-and-start.md) và [Triển khai](../../manual/operations/deployment/overview.md); để thực hành phát triển, xem [Viết plugin đầu tiên](../plugins/start/first-plugin.md) và [Viết portal đầu tiên](../portal/start/first-portal.md).

## Điểm vào lệnh

Ứng dụng NocoBase 3 yêu cầu Node.js 24+ và pnpm (kiểm tra trường `packageManager` trong `package.json` của dự án). Luôn chạy `pnpm nocobase` thay vì lệnh `nocobase` trần, để pnpm gọi đúng tệp thực thi `@nocobase/app-cli` của chính ứng dụng thay vì bất kỳ bản cài đặt toàn cục không liên quan nào.

Từ thư mục gốc mã nguồn của ứng dụng:

```bash
pnpm nocobase commands --json
pnpm nocobase config check --no-connect
pnpm nocobase plugin register --help
```

Chỉ `pnpm dev`, `pnpm build`, `pnpm start` và các script kiểm tra chất lượng (`pnpm check`, `pnpm check:packages`, `pnpm lint`, `pnpm typecheck`, `pnpm test`, v.v.) là script trong `package.json`. Mọi thao tác khác đều chạy qua `pnpm nocobase <topic> <command>` (các bí danh cũ như `pnpm db:apply` hay `nocobase app db apply` không tồn tại). Các lệnh CLI thao tác trực tiếp trên tệp và cơ sở dữ liệu nên không yêu cầu `pnpm dev` đang chạy.

Bản triển khai đã build tạo ra `dist/cli/index.js`. Từ thư mục gốc ứng dụng đã triển khai (hoặc bất kỳ thư mục nào trỏ tới `dist/`):

```bash
node dist/cli/index.js commands
node dist/cli/index.js config check --no-connect
```

Bản triển khai chỉ bao gồm các nhóm lệnh runtime (`backup`, `collections`, `commands`, `config`, `db`, `info`, `locales`, `openapi`, `secrets`, các lệnh của ứng dụng và lệnh runtime của plugin). Các nhóm lệnh phát triển (`authorization`, `build`, `cli`, `dev`, `dist`, `package`, `plugin`, `screenshot`, `skills`, `start`) chỉ tồn tại trong bản mã nguồn.

## Các script trong `package.json`

Các script trong `package.json` của bản mẫu mặc định cung cấp các điểm vào chuẩn cho phát triển và kiểm chứng:

| Script | Mục đích |
| --- | --- |
| `pnpm dev` | Khởi chạy server phát triển và client Vite |
| `pnpm build` | Build các gói phụ thuộc workspace, server, client, `dist/cli/index.js` và `dist/variables.json` |
| `pnpm start` | Khởi chạy ứng dụng đã build |
| `pnpm check` | Chạy trọn bộ chuỗi kiểm chứng: `pnpm check:packages && pnpm nocobase openapi check && pnpm lint && pnpm format:check && pnpm typecheck && pnpm test && pnpm build` |
| `pnpm check:packages` | Xác minh mọi gói nội bộ workspace trong `packages/**` đều khai báo script `check` không rỗng và chạy tất cả chúng |
| `pnpm lint` / `pnpm lint:fix` | Chạy Oxlint (nhận biết kiểu, cấm cảnh báo) và các bước kiểm tra lint giao diện |
| `pnpm format` / `pnpm format:check` | Định dạng hoặc kiểm tra định dạng mã bằng Prettier |
| `pnpm fix` | Chạy `pnpm lint:fix && pnpm format` |
| `pnpm typecheck` | Kiểm tra kiểu cho tsconfig của client, công cụ node và server (`tsc -b ... --noEmit`) |
| `pnpm test` / `pnpm test:watch` / `pnpm test:coverage` | Chạy bộ kiểm thử Vitest |
| `pnpm test:e2e` | Chạy kiểm thử end-to-end Playwright |

Đóng gói bản triển khai cho nền tảng đích cụ thể bằng lệnh:

```bash
pnpm build --target linux-x64 --node-version 24 --tar
```

`--target` chọn hệ điều hành, kiến trúc và libc của máy chủ (như `linux-x64` hoặc `linux-arm64-musl`); `--node-version` chọn phiên bản Node chính đích; `--tar` ghi tệp nén vào `storage/exports/dist.tar.gz`.

## Mục lục lệnh tích hợp sẵn

"Mã nguồn" chỉ các bản checkout phát triển; "Cả hai" áp dụng cho cả bản mã nguồn lẫn bản triển khai `dist/`. Plugin có thể đóng góp thêm các nhóm lệnh; chạy `pnpm nocobase commands --json` để xem đầy đủ cây lệnh đang có, tham số, cờ và năng lực.

| Lệnh | Môi trường | Mục đích và các tùy chọn chính |
| --- | --- | --- |
| `commands` / `info` | Cả hai | Kiểm tra cây lệnh (`commands --json` liệt kê nguồn, tham số, cờ và năng lực) / xem thông tin ứng dụng |
| `dev` / `build` / `start` | Mã nguồn | Phát triển, build và khởi chạy bản đã build |
| `dist check` / `dist retarget` | Mã nguồn | Kiểm tra thư mục `dist/` hiện có hoặc chuyển đổi phụ thuộc native sang nền tảng đích khác |
| `screenshot` | Mã nguồn | Chụp ảnh màn hình trình duyệt của ứng dụng để kiểm chứng |
| `config init` | Cả hai | Tạo `config.yml` từ `config.example.yml` (`--dialect`, `--config`, `--force`); không cài đặt driver |
| `config get [path...]` | Cả hai | Đọc giá trị thực tế đang áp dụng và nguồn gốc (`--explain`, `--json`) |
| `config list` | Cả hai | Liệt kê các đường dẫn cấu hình (`--section`, `--path`, `--editable`, `--status customized`) |
| `config set <key=value...>` | Cả hai | Chỉnh sửa cấu hình (`--from-env`, `--literal`, `--json-value`, `--from-file`, `--stdin`, `--target auto\|file\|store`, `--dry-run`, `--if-revision`, `--fail-on-shadowed`) |
| `config unset <path...>` | Cả hai | Xóa khóa khỏi YAML hoặc đặt lại ghi đè trong kho lúc chạy (`--target auto\|file\|store`, `--entry`, `--dry-run`, `--if-revision`) |
| `config status` | Cả hai | Hiển thị phiên bản cấu hình, trạng thái trực tuyến, chờ khởi động lại và lỗi của từng instance |
| `config store export` / `import` / `clear` | Cả hai | Xuất (với bí mật đã niêm phong), nhập hoặc xóa sạch các mục trong kho lúc chạy |
| `config check` | Cả hai | Kiểm tra tính hợp lệ cấu hình và phát hiện mục plugin còn thiếu (`--no-connect`, `--connect`, `--strict`) |
| `config env` | Cả hai | Liệt kê các biến môi trường đã khai báo (`--section`, `--missing-required`) |
| `config variables` / `config manifest` | Cả hai | Xuất siêu dữ liệu biến triển khai (`dist/variables.json`) / quy tắc mục cấu hình và kiểu đường dẫn (`dist/config-manifest.json`); hỗ trợ `--out` |
| `db apply` | Cả hai | Áp dụng các migration và seed đang chờ (`--connection`, `--all`, `--dry-run`) |
| `db rollback` / `db redo` | Cả hai | Hoàn tác hoặc hoàn tác rồi áp dụng lại lô migration gần nhất (yêu cầu `--force` khi chạy không tương tác) |
| `db reset` | Cả hai | Xóa và tạo lại các bảng được quản lý (thao tác phá hủy dữ liệu; yêu cầu `--force` khi chạy không tương tác) |
| `db repair` | Cả hai | Sửa checksum migration sau các chỉnh sửa có chủ đích không đổi lược đồ (`--dry-run`, `--force`) |
| `db unlock` | Cả hai | Giải phóng khóa migration bị kẹt (chỉ dùng `--force` khi đã xác nhận không còn tiến trình nào đang giữ khóa) |
| `db sample` | Chỉ phát triển | Nạp các seed dữ liệu mẫu còn chờ và các mục đăng ký dịch vụ (bị từ chối trong bản triển khai) |
| `collections generate` / `collections doctor` | Cả hai | Tạo lại `database/<connection>/collections/` (`--check`) / chẩn đoán sai lệch lược đồ (`--fix`) |
| `openapi check` | Cả hai | Xác thực khai báo `describeRoute()` của route, lược đồ và quy tắc đọc của Agent (`--all`, `--json`, `--verbose`) |
| `openapi export` | Cả hai | Xuất tệp JSON OpenAPI 3.1 cục bộ không cần chạy server (`--output`, `--verbose`) |
| `authorization check` | Mã nguồn | Kiểm tra tĩnh các khai báo quyền trang, hành động và bản ghi mà không cần khởi động ứng dụng (`--dir`, `--json`) |
| `locales check` | Cả hai | Xác minh client và server khai báo nhất quán các tài nguyên ngôn ngữ |
| `secrets status` / `secrets rotate` | Cả hai | Kiểm tra trạng thái vòng khóa / xoay vòng các giá trị mã hóa (`--dry-run`, `--batch-size`) |
| `backup capabilities` / `create` / `verify` / `inspect` / `restore` | Cả hai | Kiểm tra khả năng sao lưu, tạo bản sao lưu `tar.gz` có kiểm chứng, kiểm tra toàn vẹn, xem manifest hoặc khôi phục khi ứng dụng đã dừng |
| `plugin inspect <name>` | Mã nguồn | Kiểm tra các điểm vào và trạng thái tích hợp của plugin mà không sửa tệp (`--json`) |
| `plugin register <name>` | Mã nguồn | Cài đặt và đăng ký các điểm vào Client, Server và CLI của plugin (`--dry-run`) |
| `plugin unregister <name>` | Mã nguồn | Hủy đăng ký plugin nhưng vẫn giữ lại trong `devDependencies` (`--dry-run`); không xóa dữ liệu nghiệp vụ |
| `plugin remove <name>` | Mã nguồn | Hủy đăng ký và gỡ cài đặt plugin cùng các Skills đã đồng bộ của nó (`--dry-run`) |
| `plugin update [name]` | Mã nguồn | Cập nhật một plugin cụ thể (hoặc tất cả plugin đã đăng ký) và đồng bộ Skills (`--dry-run`) |
| `plugin eject` | Mã nguồn | Tiếp quản các trang hoặc API route có thể eject của plugin (`--list`, `<package> <unit...>`, `--remove`, `--status`, `--merged`, `--check`, `--sync`, `--dry-run`) |
| `package remove <package>` | Mã nguồn | Gỡ bỏ một gói NocoBase trực tiếp không phải plugin cùng các Skills của nó (`--dry-run`) |
| `skills sync` | Mã nguồn | Làm mới `.agents/skills/` và `.claude/skills/` từ các gói đã cài đặt (`--dry-run`) |
| `cli link` / `cli build` | Mã nguồn | Liên kết cục bộ CLI thương hiệu riêng của ứng dụng (`nocobase.cli`) / đóng gói tarball CLI hoặc runner phân phối được (`--runner`, `--universal`) |

## Các lệnh cấu hình và kho cấu hình lúc chạy

Kiểm tra cấu hình thực tế đang áp dụng và xác định tầng nào đang chi phối một đường dẫn trước khi ghi:

```bash
pnpm nocobase config get logging.level --explain --json
pnpm nocobase config list --status customized
pnpm nocobase config set --from-env database.connections.main.password=DB_PASSWORD
pnpm nocobase config set logging.level=debug --target store --dry-run
pnpm nocobase config unset logging.level --target store
pnpm nocobase config status --json
pnpm nocobase config check --no-connect --strict
```

- **`config get <path> --explain`:** báo cáo giá trị đang có hiệu lực, nguồn đang chi phối (`defaults`, `deployment`, `store`, `env` hoặc `runtime`), chính sách ghi, `recommendedTarget`, tên kho đang hoạt động và `revisions.file` / `revisions.store` để kiểm soát đồng thời lạc quan (`--if-revision`).
- **`config set --from-env`:** đọc bí mật từ một biến môi trường có sẵn vào `config.yml` hoặc kho lưu trữ mà không để lộ bí mật trên dòng lệnh (hoặc dùng `--from-file` / `--stdin` cho các lô JSON và `--json-value` cho mảng/đối tượng như `config.locked`). Truyền tên một biến môi trường đang tồn tại cho mục nhạy cảm mà không có `--from-env` sẽ bị từ chối trừ khi truyền `--literal`.
- **Chọn đích ghi (`--target auto | file | store`):** `auto` đưa các đường dẫn ghi được không bị khóa cứng vào kho lúc chạy (`@nocobase/app-plugin-config`) và các đường dẫn bootstrap/ngoại tuyến vào `config.yml`, báo lỗi `CONFIG_MIXED_TARGET` nếu một lô trộn lẫn cả hai. Trong script và CI, hãy chỉ định rõ `--target file` hoặc `--target store`.
- **Di chuyển kho lưu trữ:** `config store export --file settings.json` xuất các giá trị thuần dưới `entries` và niêm phong bí mật bằng `secrets.keys` dưới `sealed`; `config store import settings.json` khôi phục chúng trong một phiên bản duy nhất; `config store clear` xóa sạch các bản ghi đè trong kho (kể cả các mục không giải mã được hoặc đã lỗi thời). Xem [Tham chiếu cấu hình](configuration.md).

## Các lệnh cơ sở dữ liệu và collection

Các lệnh cơ sở dữ liệu chấp nhận `--connection <name>` hoặc `--all` (loại trừ lẫn nhau); bỏ qua cả hai sẽ chọn kết nối mặc định.

```bash
pnpm nocobase db apply --connection main --dry-run
pnpm nocobase db apply --connection main
pnpm nocobase db redo --dry-run
pnpm nocobase db sample
pnpm nocobase collections generate --check
pnpm nocobase collections doctor
```

- **Xem trước bằng `--dry-run`:** `db apply`, `db rollback`, `db redo`, `db reset` và `db repair` hỗ trợ `--dry-run`, không thay đổi gì (kể cả không tạo tệp SQLite còn thiếu) và trả về `result.plan`.
- **An toàn khi chạy không tương tác (`--force`):** `db reset`, `db rollback`, `db redo` và `db repair` từ chối chạy nếu thiếu `--force` ngoài terminal tương tác (`error.code: FORCE_REQUIRED`, mã thoát `2`), đồng thời trả về kế hoạch chi tiết trong `error.details.plan`. Tuyệt đối không gắn `--force` tùy tiện trên dữ liệu quan trọng — `db reset` sẽ xóa toàn bộ các bảng được quản lý.
- **Xử lý khóa migration:** nếu khóa migration đang bị giữ, lệnh sẽ thất bại với `DATABASE_LOCKED` và báo cáo `lockedBy`, `heartbeatAt` cùng `expired`. Chỉ chạy `db unlock --force` sau khi đã chắc chắn không có tiến trình migration nào đang hoạt động.
- **Dữ liệu mẫu:** `db sample` nạp các seed dữ liệu mẫu đang chờ (`sample: true`) và các mục đăng ký `sampleDataToken` trong môi trường phát triển; lệnh này bị từ chối trên bản triển khai production. Xem [Migration và seed](../app/database/migrations.md).

## Kiểm tra OpenAPI, phân quyền và ngôn ngữ

```bash
pnpm nocobase openapi check
pnpm nocobase openapi check --all --json
pnpm nocobase openapi export --output openapi.json
pnpm nocobase authorization check --json
pnpm nocobase locales check
```

- **`openapi check` / `openapi export`:** khởi động ứng dụng ngoại tuyến trên cơ sở dữ liệu SQLite tạm (với các backend hàng đợi, tác vụ nền và thời gian thực chạy trong tiến trình), xác thực mọi khai báo `describeRoute()` của route ứng dụng, lược đồ, phân giải `$ref` và chính sách đọc của Agent tích hợp sẵn (`runToken` hoặc `'x-agent-read-opt-out'`), hoặc ghi tài liệu OpenAPI 3.1 ra stdout/`--output`. Truyền `--all` để kiểm tra thêm route của plugin và framework, và `--verbose` để hiện log ứng dụng ra stderr. Hãy đặt khớp `APP_SERVER_PORT` và `APP_BASE_PATH` khi so sánh bản xuất ngoại tuyến với `/api/swagger` của server đang chạy.
- **`authorization check`:** phân tích tĩnh mã nguồn ứng dụng và plugin mà không cần khởi động ứng dụng nhằm phát hiện bề mặt phân quyền lẫn lộn, thiếu ràng buộc trang/tài nguyên, lỗi nhãn hiển thị và cấp quyền không nhất quán. Các kiểm tra động lúc chạy vẫn cần kiểm thử tự động.
- **`locales check`:** xác minh định nghĩa ngôn ngữ giữa client và server khớp nhau. Xem [Kiểm thử và kiểm tra](../app/testing.md).

## Plugin, `plugin eject`, gói và Skills

```bash
pnpm nocobase plugin inspect users --json
pnpm nocobase plugin register @nocobase/app-plugin-approvals --dry-run
pnpm nocobase plugin unregister approvals
pnpm nocobase plugin remove approvals
pnpm nocobase plugin update
pnpm nocobase plugin eject --list users
pnpm nocobase plugin eject users <unit...> --dry-run
pnpm nocobase plugin eject --check
pnpm nocobase skills sync --dry-run
```

- Các plugin tùy chọn cài sẵn nằm trong `devDependencies` và cung cấp Agent Skills; `plugin register` đưa chúng vào danh sách đăng ký đang hoạt động, `plugin unregister` hủy kích hoạt nhưng giữ lại tệp phát triển và Skills, còn `plugin remove` gỡ cài đặt gói và dọn sạch Skills đã đồng bộ.
- **`plugin eject`:** chấp nhận tên ngắn của plugin (như `users`) và không bao giờ thực thi mã của plugin. Các chế độ gồm `--list`, `<package> <unit...>`, `--remove`, `--status`, `--merged`, `--check` và `--sync`, tất cả đều có thể xem trước bằng `--dry-run`. Tệp đã eject nằm trong `client/overrides/` và `server/overrides/` cùng tệp đăng ký `index.ts` được sinh tự động. Xem [Quản lý plugin](../plugins/delivery/build-and-publish.md) và [Tách mã nguồn plugin](../plugins/delivery/source-customization.md).
- **`skills sync`:** tạo lại `.agents/skills/` (và `.claude/skills/`) từ các gói và plugin NocoBase đã cài đặt. Tuyệt đối không sửa trực tiếp các bản sao đã đồng bộ; hãy sửa Skills gốc trong gói rồi đồng bộ lại. Xem [Plugin Skills](../plugins/delivery/plugin-skills.md).

## Công cụ khởi tạo plugin (`@nocobase/create-plugin`)

Chạy từ thư mục gốc của một ứng dụng hiện có để khởi tạo một plugin cục bộ trong `packages/app-plugin-<name>/` và nối vào workspace pnpm (truyền ít nhất một `--with` hoặc `--empty`; không dùng đồng thời cả hai):

```bash
pnpm create @nocobase/plugin@beta <name> (--with <capability>... | --empty) [options]
```

| Tùy chọn | Mục đích |
| --- | --- |
| `--with <capability>` | Bộ chọn năng lực lặp lại được (`all` chọn cả 12): `database`, `server.service-providers`, `server.routes`, `server.jobs`, `server.locales`, `client.routes`, `client.components`, `client.service-providers`, `client.react-providers`, `client.locales`, `cli`, `skills` |
| `--empty` | Chỉ tạo khung gói nền tảng không có điểm vào runtime nào |
| `--dir <directory>` | Chỉ định tường minh thư mục ứng dụng đích (mặc định thư mục làm việc hiện tại) |
| `--display-name <name>` / `--description <text>` | Đặt tên hiển thị dễ đọc và mô tả cho gói |
| `--no-install` | Ghi tệp plugin và chỉnh sửa workspace gốc mà không chạy `pnpm install` |
| `--dry-run` / `--json` | Xác thực và xem trước mà không ghi tệp, hoặc xuất vỏ JSON chuẩn (rẽ nhánh theo `error.code`) |

Tên ngắn (như `audit-log`) mặc định thành `@nocobase/app-plugin-audit-log`; truyền tên đầy đủ kèm scope (như `@my-company/app-plugin-audit-log`) để giữ nguyên scope của tổ chức. Xem [Cấu trúc plugin](../plugins/start/plugin-structure.md) để biết ánh xạ thư mục và điểm vào của từng năng lực.

## Công cụ khởi tạo portal (`@nocobase/create-portal`)

Chạy từ thư mục gốc một ứng dụng Enterprise đã cài đặt và đăng ký `@nocobase/app-plugin-multi-portal` ở cả Client và Server để khởi tạo một portal cục bộ trong `packages/app-portal-<name>/`, cài phụ thuộc và đăng ký các điểm vào Client và Server của nó:

```bash
pnpm create @nocobase/portal@beta <name> [options]
```

| Tùy chọn | Mục đích |
| --- | --- |
| `--dir <directory>` | Chỉ định tường minh thư mục ứng dụng đích (mặc định thư mục làm việc hiện tại) |
| `--template minimal` | Bản mẫu portal (hiện chỉ hỗ trợ `minimal`) |
| `--title <locale=text>` | Tiêu đề portal đa ngôn ngữ, lặp lại được (văn bản trần mặc định là `en-US`; dùng `en-US=A=B` khi chuỗi tiếng Anh chứa dấu `=`) |
| `--description <locale=text>` | Mô tả portal đa ngôn ngữ, lặp lại được (có thể rỗng) |
| `--key <key>` | Phân đoạn URL tùy chỉnh cho `/portals/<key>` và `/api/portals/<key>` (mặc định là tên gói ngắn bỏ `app-portal-`; giữ ổn định sau khi xuất bản) |
| `--icon <name>` | Tên biểu tượng tích hợp sẵn được hỗ trợ (12 biểu tượng; mặc định `LayoutGrid`) |
| `--tone <n>` | Số nguyên tông màu biểu đồ từ `1` đến `5` (mặc định `1`) |
| `--no-install` | Chỉ ghi tệp và in các lệnh `pnpm install` cùng `plugin register` tiếp theo |
| `--dry-run` / `--json` | Xác thực và xem trước kế hoạch cùng `result.nocobase` mà không ghi tệp, hoặc xuất JSON cho máy đọc |

Portal mới tạo bắt đầu ở trạng thái chưa cài đặt; hãy cài đặt và bật nó tại **System settings › Portals** sau khi khởi tạo cơ sở dữ liệu. Xem [Viết portal đầu tiên](../portal/start/first-portal.md) và [Cấu trúc portal](../portal/start/portal-structure.md).

## Lệnh ứng dụng và CLI nghiệp vụ mang thương hiệu riêng

- **Lệnh ứng dụng (nhóm `app`):** các tệp trong `cli/commands/` ánh xạ trực tiếp sang `pnpm nocobase app ...` (ví dụ `cli/commands/orders/sync.ts` → `pnpm nocobase app orders sync`). Plugin đăng ký lệnh dưới nhóm lệnh riêng của mình (tên gói bỏ scope và tiền tố `app-plugin-`). Xem [Các lệnh ứng dụng](../app/cli/app-commands.md) và [Mở rộng CLI](../plugins/extensions/cli.md).
- **CLI ứng dụng mang thương hiệu riêng (`nocobase.cli`):** cấu hình trong `package.json` dưới mục `nocobase.cli` và chạy trên `@nocobase/app-cli-client`; CLI độc lập này cho phép người dùng và các coding agent bên ngoài đăng nhập qua xác thực thiết bị trên trình duyệt và gọi các endpoint công bố bởi `GET /api/cli/manifest`. Dùng `pnpm nocobase cli link` để kiểm thử cục bộ bằng `pnpm exec <bin>` và `pnpm nocobase cli build --universal` (hoặc `--runner`) để đóng gói tarball phân phối. Xem [Trình khách CLI ứng dụng](../app/cli/app-cli.md).

## Đầu ra JSON, mã thoát và tự động hóa

Truyền `--json` cho bất kỳ lệnh được hỗ trợ nào (hoặc đặt `NOCOBASE_CONTENT_TYPE=json` cho cả phiên) để nhận một tài liệu JSON duy nhất trên stdout trong khi log và tiến trình đi ra stderr:

```json
{
  "schemaVersion": 1,
  "ok": true,
  "command": "config check",
  "status": "success",
  "result": {},
  "warnings": []
}
```

- **Các giá trị `status`:** `success`, `success-noop` (xem trước hoặc không có gì thay đổi), `partial-success` (kiểm tra `warnings` và các mục còn lại) hoặc `failure` (kiểm tra `error.code`, `error.suggestions` và `error.details`).
- **Mã thoát (exit codes):** `0` khi thành công, `1` khi lỗi lúc chạy, `2` khi sai cú pháp sử dụng (như `INVALID_USAGE`, `FORCE_REQUIRED` hoặc `CONFIG_SHADOWED`).
- **Chẩn đoán:** đặt `NOCOBASE_CLI_DEBUG=1` để in chi tiết lỗi tầng dưới đã che ẩn bí mật ra stderr khi gỡ lỗi. Kiểm tra `pnpm nocobase commands --json` để xác định những lệnh nào hỗ trợ `--json`, `--dry-run` và `--force` (các lệnh chuyển tiếp như `dev`, `build` và `start` không xuất vỏ JSON).

## Tài liệu liên quan

- Viết các lệnh bảo trì tùy chỉnh của ứng dụng trong `cli/commands/`: [Viết lệnh ứng dụng](../app/cli/app-commands.md)
- Mở rộng API nghiệp vụ thành CLI mang thương hiệu riêng cho người dùng: [CLI ứng dụng](../app/cli/app-cli.md)
- Bổ sung lệnh CLI, build hook và dev hook từ plugin: [Phát triển plugin › Mở rộng CLI](../plugins/extensions/cli.md)
- Các mục cấu hình tích hợp sẵn, biến môi trường và mã lỗi `CONFIG_*`: [Tham chiếu cấu hình](configuration.md)
