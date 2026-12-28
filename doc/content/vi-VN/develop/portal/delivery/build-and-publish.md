---
title: Build và xuất bản
metaDescription: "Build, đóng gói và nâng cấp portal cục bộ NocoBase 3 cùng với ứng dụng Enterprise chủ, xuất bản portal dùng chung lên kho npm riêng tư với hợp đồng chặt chẽ về định danh, peerDependencies và tarball, cũng như quản lý Portal Skills và tùy biến mã nguồn tùy chọn."
---

**Phần lớn portal tồn tại dưới dạng gói workspace cục bộ trong ứng dụng, được build, triển khai và nâng cấp cùng với ứng dụng Enterprise chủ — mà không bao giờ cần xuất bản lên npm.** Các portal cục bộ trong `packages/app-portal-<name>/` liên kết qua phụ thuộc `workspace:*` và đăng ký Client/Server tường minh; chạy `pnpm build` từ thư mục gốc ứng dụng sẽ biên dịch các gói workspace theo thứ tự phụ thuộc và gom các tệp runtime vào `dist/vendor/`.

Khi nhiều ứng dụng Enterprise cần tái sử dụng cùng một portal nghiệp vụ và quản lý nâng cấp phiên bản độc lập, hãy đóng gói và xuất bản nó lên kho npm riêng tư của nhóm dưới dạng một gói portal có scope (ví dụ `@my-company/app-portal-<name>`). Sau khi xuất bản, mã nguồn của portal vẫn có thể nằm trong workspace của ứng dụng phát triển trong khi các ứng dụng Enterprise khác cài đặt phiên bản đã xuất bản. Để xem bước kiểm thử trước khi bàn giao, hãy tham khảo [Kiểm thử](testing.md).

## Build cục bộ, đóng gói và nâng cấp cùng ứng dụng chủ

### Kiểm tra, build và tạo gói triển khai

Với một portal thuộc sở hữu của duy nhất một ứng dụng chủ, hãy chạy lệnh kiểm tra gói và build toàn bộ ứng dụng từ thư mục gốc của ứng dụng chủ (xem [Build](../../app/build.md) và [Triển khai](../../app/deployment.md)):

```bash
pnpm --filter @nocobase/app-portal-inventory check
pnpm build         # xuất gói tạo tác dist/ khép kín
pnpm build --tar   # đóng gói tệp lưu trữ tarball sẵn sàng triển khai
```

Kiểm tra để đảm bảo thư mục `dist/` của portal chứa đủ các export client và server công khai, tệp khai báo `.d.ts`, cùng các migration, seed và tệp checksum `.manifest.json` đã biên dịch trong `dist/database/`, sau đó triển khai ứng dụng chủ như bình thường.

### Ngữ nghĩa nâng cấp và quy tắc manifest cơ sở dữ liệu

Tuân thủ ba quy tắc đã được kiểm chứng sau mỗi khi nâng cấp hoặc triển khai ứng dụng chủ có chứa portal:

- **Migration tăng dần chỉ chạy cho các portal đã cài đặt**: khi ứng dụng khởi động lại sau khi nâng cấp, các migration và seed đang chờ chỉ thực thi đối với những portal đã ở trạng thái `installed`. Các portal mới bổ sung vẫn giữ trạng thái chưa cài đặt cho tới khi quản trị viên cài đặt hoặc cơ chế đồng bộ chính sách của ứng dụng chủ kích hoạt cài đặt (xem [Vòng đời và tích hợp ứng dụng chủ](../lifecycle-and-host.md)).
- **Giữ nguyên toàn bộ mã nguồn portal và tệp migration**: không bao giờ xóa mã nguồn gói, tệp migration hay seed của các portal đang bị tắt hoặc đã gỡ cài đặt, vì bước kiểm tra lịch sử và xác thực checksum SHA-256 nguồn lúc khởi động vẫn cần đối chiếu chúng (xem [Mở rộng cơ sở dữ liệu](../extensions/database.md)).
- **Không bao giờ xóa `nocobase-db-manifests` khỏi `scripts.build`**: lệnh được tạo sẵn `"build": "tsc -p tsconfig.json && nocobase-db-manifests"` ghi định danh tác vụ và checksum nguồn vào `.manifest.json` trong `dist/database/`. Xóa lệnh này sẽ làm hỏng quá trình xác thực checksum migration và seed ở bản build production.

## Đóng gói và xuất bản portal dùng chung lên kho npm riêng tư

Khi nhiều ứng dụng Enterprise dùng chung một portal, hãy xuất bản nó thành một gói có scope lên kho npm riêng tư (xem hướng dẫn thiết lập kho riêng và Verdaccio cục bộ tại [Build và xuất bản plugin](../../plugins/delivery/build-and-publish.md)). Portal dùng chung áp dụng bốn hợp đồng đóng gói đặc thù của portal.

### Hợp đồng định danh ổn định (`name` và `nocobase.portal.key`)

Một khi portal đã được xuất bản cho các ứng dụng tiêu thụ, hãy coi cả hai trường định danh sau là bất biến (xem quy tắc xác thực siêu dữ liệu tại [Cấu trúc portal](../start/portal-structure.md)):

- **`nocobase.portal.key`**: quyết định điểm vào trang `/portals/<key>`, tiền tố API `/api/portals/<key>` và tiền tố `operationId` dạng camelCase. Thay đổi `key` sau khi phát hành sẽ làm hỏng các URL đã đánh dấu và client API hiện hữu.
- **`package.json#name`**: đóng vai trò là mã định danh portal (`PORTAL_ID`), bề mặt phân quyền (`portalSurface(PORTAL_ID)`), namespace i18n phía client và khóa lưu trữ cho bảng `portalInstallations`, quyền vai trò và quyền API key. Đổi tên gói sẽ làm thay đổi định danh portal và khiến các quyền đã lưu bị mồ côi.

> [!TIP]
> Nếu một portal ban đầu được tạo cục bộ dưới tên `@nocobase/app-portal-<name>`, hãy đổi nó sang scope của tổ chức bạn (ví dụ `@my-company/app-portal-inventory`) **trước lần phát hành đầu tiên**, thiết lập tường minh `nocobase.portal.key`, và cập nhật đồng bộ `packageName`, `client/plugins.ts` và `server/plugins.ts` của ứng dụng chủ, namespace dịch thuật cùng các bài kiểm thử.

### `peerDependencies` và ranh giới phụ thuộc

Portal dùng chung chạy bên trong runtime của ứng dụng Enterprise tiêu thụ và bắt buộc phải dùng chung các singleton của ứng dụng chủ:

- **Các gói dùng chung với ứng dụng chủ và mọi import giá trị phía Client BẮT BUỘC nằm trong `peerDependencies`, tuyệt đối không đặt trong `dependencies`**: bao gồm `@nocobase/app-plugin-multi-portal`, `@nocobase/app-plugin-authorization`, `@nocobase/authorization`, `@nocobase/app-server`, `@nocobase/app-client`, `@nocobase/db`, `@nocobase/i18n`, `@nocobase/service-provider`, `react`, `react-router`, `@tanstack/react-query`, `lucide-react`, `@nocobase/app-cli` và `@oclif/core` khi có bổ sung `./cli`, cùng mọi gói `@nocobase/app-plugin-*` ngang hàng hoặc portal tiên quyết được import ở lúc chạy. Cài đặt bản sao thứ hai sẽ làm tách đôi định danh `ServiceToken` hoặc React context khi chạy.
- **Đặt các thư viện server không phải singleton trong `dependencies`**: giữ `hono`, `zod` và các thư viện server thuộc riêng portal trong `dependencies`. Không bao giờ khai báo `hono-openapi` (chỉ thuộc ứng dụng chủ) ở bất kỳ trường phụ thuộc nào; hãy import các tiện ích route từ `@nocobase/app-server/router`.
- **Không bao giờ phát hành giao thức `workspace:` hay `catalog:` chưa phân giải**: `pnpm pack` và `pnpm publish` sẽ phân giải `workspace:^` thành dải phiên bản thực. Kiểm tra `package.json` bên trong tệp đã đóng gói để đảm bảo không còn mục `workspace:` hay `catalog:` nào và dải phiên bản khớp với nhánh phát hành Enterprise mục tiêu.
- **Độc lập hoàn toàn khỏi ứng dụng phát triển**: phân giải `#components/*`, `#hooks/*` và `#lib/*` hoàn toàn thông qua `imports` và `publishConfig.imports` của chính portal thay vì import tệp riêng tư của ứng dụng chủ.

### Nội dung tarball, `files` và `publishConfig.exports`

| Loại portal | `files` trong `package.json` | `publishConfig.exports` |
| --- | --- | --- |
| Portal biên dịch chuẩn | `dist` (thêm `skills` nếu đi kèm Skills, và `templates` nếu đi kèm `nocobase.appConfig`); **luôn loại trừ `database/` và `CHANGELOG.md`** | `./client`, `./server` (và `./cli` tùy chọn) đều trỏ cả `types` lẫn `import` vào `dist/` |
| Portal hỗ trợ tách mã nguồn (`nocobase.ejectable`) | Bao gồm `dist`, `client`, `server` (và `shared`, `skills`, `templates` khi cần), loại trừ `dist/client/**/*.js` và `.map`, và **luôn loại trừ `database/` cùng `CHANGELOG.md`** | Mỗi mục `./client*` giữ `types` ở `dist/` và trỏ `import` vào mã nguồn `.ts`; `./server*` trỏ vào `dist/` |

- **Luôn loại trừ mã nguồn `database/` khỏi tarball**, ngay cả với portal hỗ trợ `ejectable`, để ứng dụng tiêu thụ luôn nạp các tệp migration, seed và `.manifest.json` đã biên dịch từ `dist/database/`.
- Trước khi đóng gói, gỡ bỏ `private: true`, thiết lập `version` và thêm `"registry": "https://npm.example.com/"` vào bên trong đối tượng `publishConfig` **hiện có** — không bao giờ ghi đè toàn bộ `publishConfig` làm mất `publishConfig.exports` hay `publishConfig.imports`.

### Kiểm tra gói nén, xuất bản và cài đặt trên ứng dụng Enterprise khác

Sau khi cấu hình `.npmrc` và đăng nhập từ thư mục gốc của ứng dụng phát triển, hãy kiểm tra, đóng gói, soi nội dung tarball và xuất bản:

```bash
pnpm --filter @my-company/app-portal-inventory check
pnpm --filter @my-company/app-portal-inventory pack --pack-destination ./artifacts
tar -tzf artifacts/my-company-app-portal-inventory-0.1.0.tgz
tar -xOf artifacts/my-company-app-portal-inventory-0.1.0.tgz package/package.json
pnpm --filter @my-company/app-portal-inventory publish --dry-run
pnpm --filter @my-company/app-portal-inventory publish
```

Xác nhận tệp lưu trữ không chứa mã nguồn `database/`, `CHANGELOG.md`, thông tin xác thực hay giao thức `workspace:` / `catalog:` chưa phân giải, đồng thời không đưa các tệp `.tgz` sinh ra vào Git.

Tại thư mục gốc của **một ứng dụng Enterprise khác đã đăng ký sẵn `@nocobase/app-plugin-multi-portal`**, cấu hình `.npmrc` theo scope (và bổ sung `'@my-company/*'` vào `minimumReleaseAgeExclude` trong `pnpm-workspace.yaml` nếu cần), sau đó đăng ký bằng tên gói đầy đủ có scope và xác minh:

```bash
pnpm nocobase plugin register @my-company/app-portal-inventory --version 0.1.0 --dry-run
pnpm nocobase plugin register @my-company/app-portal-inventory --version 0.1.0
pnpm dev
# Ở một cửa sổ terminal khác, xác minh bản build production:
pnpm build
```

> [!IMPORTANT]
> Luôn truyền **tên gói đầy đủ có scope** (ví dụ `@my-company/app-portal-inventory`) cho `plugin register`, `plugin update`, `plugin unregister` và `plugin eject`. Tên rút gọn sẽ mở rộng thành `@nocobase/app-plugin-<name>` và không bao giờ khớp với các gói `app-portal-*`. Đảm bảo portal được đăng ký sau `@nocobase/app-plugin-multi-portal` ở cả `client/plugins.ts` lẫn `server/plugins.ts`, sau đó cài đặt trong **System settings › Portals** (hoặc qua đồng bộ từ ứng dụng chủ).

Xem đầy đủ các bước thiết lập kho riêng tư (bao gồm Verdaccio) tại [Build và xuất bản plugin](../../plugins/delivery/build-and-publish.md); về nâng cấp gói đã cài đặt bằng `pnpm nocobase plugin update`, xem [Tham chiếu CLI](../../reference/cli.md).

## Portal Skills và tùy biến mã nguồn tùy chọn

### Đồng bộ Multi-portal development Skill chính thức

`@nocobase/app-plugin-multi-portal` đi kèm bộ Skill phát triển Multi-portal chính thức (`nocobase-app-plugin-multi-portal-development`). Chạy lệnh sau từ thư mục gốc của bất kỳ ứng dụng Enterprise nào để đồng bộ Skill vào `.agents/skills/` và `.claude/skills/`:

```bash
pnpm nocobase skills sync --package @nocobase/app-plugin-multi-portal
```

- Hãy đọc Skill này cùng với `nocobase-app-plugin-development` như phần bổ sung chuyên biệt cho portal thay vì bản thay thế độc lập.
- Các tệp trong `.agents/skills/` và `.claude/skills/` là đầu ra đồng bộ — **không bao giờ sửa tay các bản sao đã đồng bộ**; hãy chạy lại lệnh đồng bộ sau mỗi lần nâng cấp `@nocobase/app-plugin-multi-portal`.

### Skills thuộc riêng portal và tách mã nguồn cho portal dùng chung (tùy chọn)

Các portal dùng chung cho nhiều ứng dụng Enterprise có thể tùy chọn cung cấp thêm hai năng lực bàn giao của plugin:

- **Skills thuộc riêng portal**: `skills sync` hỗ trợ sẵn các gói `app-portal-*`. Đặt tên thư mục skill theo tiền tố `<scope>-app-portal-<name>`, chẳng hạn `skills/my-company-app-portal-inventory/SKILL.md` (hoặc `skills/my-company-app-portal-inventory-<suffix>/SKILL.md`), thêm `"skills"` vào `package.json#files`, và cho phép ứng dụng tiêu thụ đồng bộ qua `pnpm nocobase skills sync` (xem [Plugin Skills](../../plugins/delivery/plugin-skills.md)).
- **Tùy biến mã nguồn tùy chọn với `nocobase.ejectable`**: khi một portal dùng chung cho phép các ứng dụng tiêu thụ tiếp quản từng trang hoặc endpoint API riêng lẻ của portal, hãy khai báo `nocobase.ejectable` trong `package.json` và đóng gói mã nguồn `client/` cùng `server/` như bảng ở trên (vẫn loại trừ `database/`). Ứng dụng tiêu thụ thực hiện tách mã nguồn bằng tên gói đầy đủ có scope và kiểm tra lại các tệp ghi đè ngay sau đó:

```bash
pnpm nocobase plugin eject @my-company/app-portal-inventory --list
pnpm nocobase plugin eject @my-company/app-portal-inventory <unit>
pnpm nocobase plugin eject --check
```

Phân biệt rõ việc tách các đơn vị **của chính portal nghiệp vụ** (`@my-company/app-portal-<name>`) với việc tách các trang Portal Center và endpoint quản lý **của plugin chủ** `@nocobase/app-plugin-multi-portal` (`pnpm nocobase plugin eject multi-portal --list`, xem tại [Vòng đời và tích hợp ứng dụng chủ](../lifecycle-and-host.md)). Để xem hợp đồng tách mã nguồn tổng quát, tham khảo [Tùy biến mã nguồn](../../plugins/delivery/source-customization.md).

## Tài liệu liên quan

- Chạy kiểm thử tự động và danh sách nghiệm thu vòng đời trước khi phát hành: [Kiểm thử](testing.md)
- Bố cục thư mục portal, siêu dữ liệu `nocobase` và quy tắc phụ thuộc: [Cấu trúc portal](../start/portal-structure.md)
- Viết Skills đóng gói kèm theo và hợp đồng tùy biến mã nguồn `nocobase.ejectable`: [Plugin Skills](../../plugins/delivery/plugin-skills.md), [Tùy biến mã nguồn](../../plugins/delivery/source-customization.md)
- Đóng gói các portal thành phiên bản ứng dụng đa khách thuê để bàn giao: [Sổ tay › Phát triển ứng dụng tenant](../../../manual/platform/multi-tenant/tenant-app.md)
