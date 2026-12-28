---
title: Build
metaDescription: "Hiểu rõ quy trình pnpm build của NocoBase 3, bố cục thư mục dist tự chủ, xác minh gói phụ thuộc bằng dist check, chuyển đổi đích đa nền tảng với dist retarget, gói lưu trữ --tar, chế độ Dockerfile source và prebuilt, build hook và nâng cấp bản mẫu."
---

Hướng dẫn này trình bày góc nhìn dành cho nhà phát triển về quy trình build production của NocoBase 3: chuỗi lệnh `pnpm build`, hợp đồng sản phẩm đầu ra tự chủ `dist/`, chuyển đổi đích mô-đun native đa nền tảng, xây dựng container image và nâng cấp bản mẫu. Để xem hướng dẫn chuẩn bị máy chủ và quy trình vận hành, xem [Tổng quan triển khai production](../../manual/operations/deployment/overview.md) và [Hướng dẫn nâng cấp](../../manual/operations/upgrade.md).

## Quy trình build và bố cục sản phẩm

Chạy `pnpm build` tại thư mục gốc của ứng dụng (`scripts/build.mjs` gọi lệnh `build` của `@nocobase/app-cli`) sẽ biên dịch tài nguyên client, mã server, lệnh CLI, siêu dữ liệu cơ sở dữ liệu và các gói phụ thuộc production vào một thư mục `dist/` tự chủ, hoàn toàn tách biệt khỏi cây mã nguồn.

### Toàn bộ các giai đoạn pnpm build và kiểm tra trước khi build

Một lần build hoàn chỉnh đi qua tám giai đoạn theo đúng thứ tự:

1. **Kiểm tra driver cơ sở dữ liệu (`assertDatabaseDrivers`)**: Xác nhận các driver cần cho những hệ quản trị cơ sở dữ liệu đã cấu hình đều được cài đặt trong nhóm phụ thuộc production trước khi biên dịch.
2. **Build các gói trong workspace**: Build các gói nội bộ dưới `./packages/**`. Đặt `NOCOBASE_SKIP_WORKSPACE_DEPENDENCY_BUILD=1` khi CI đã build sẵn chúng từ trước.
3. **Biên dịch kiểm tra kiểu client và công cụ phụ trợ**: Chạy `tsc` cho các đích biên dịch client và công cụ hỗ trợ.
4. **Đóng gói client bằng Vite**: Nạp `.env` và `.env.local` với `process.env` có độ ưu tiên cao nhất (**bỏ qua** `.env.production`), thiết lập `base: env.CDN_BASE_URL?.trim() || './'`, và xuất các tài nguyên client có thể di chuyển kèm `dist/client/runtime-modules/manifest.json` và `shared/*`.
5. **Biên dịch server và CLI**: Biên dịch bằng `tsconfig.server.json` và viết lại bí danh đường dẫn qua `tsc-alias`; xuất điểm đầu vào CLI production `dist/cli/index.js` và `dist/cli/plugins.json`.
6. **Siêu dữ liệu và manifest cơ sở dữ liệu**: Sao chép `database/<conn>/metadata/*.json` cùng các manifest cơ sở dữ liệu vào `dist/database/`, đồng thời tạo `dist/variables.json` và `dist/config-manifest.json`.
7. **Tạo manifest production và cài gói phụ thuộc**: Sinh `dist/package.json` chỉ từ mục `dependencies` gốc, xuất `dist/pnpm-workspace.yaml` (`nodeLinker: hoisted`, `autoInstallPeers: false`, phản chiếu `allowBuilds`, `overrides` và `patches/`) cùng tệp `dist/.npmrc` đã làm sạch (chỉ giữ `registry=`, loại bỏ token xác thực), cài đặt các gói production, hiện thực hóa các liên kết tượng trưng (symlink) và loại bỏ `.bin`.
8. **Chuyển đổi đích mô-đun native, tinh giản và xác minh**: Chuyển đổi đích các addon native `.node` (ghi nhận vào `nocobase.buildTarget`), dọn bỏ các tệp `.d.ts`, `.map` của bên thứ ba và `.md`, rồi chạy `verify-server-deps`.

### Bố cục thư mục dist và tài nguyên client có thể di chuyển

```text
dist/
├── client/
│   ├── index.html                  # URL tài nguyên tương đối, có thể di chuyển tới mọi APP_BASE_PATH
│   ├── assets/                     # Các gói đầu ra của Vite
│   └── runtime-modules/            # manifest.json và các mô-đun dùng chung cho phần mở rộng lúc chạy
├── server/
│   ├── standalone.js               # Điểm đầu vào chạy tiến trình độc lập
│   └── embedded.js                 # Điểm đầu vào chạy nhúng trong App Host
├── cli/
│   ├── index.js                    # CLI runtime production (đã lược bỏ các topic chỉ dùng khi dev)
│   └── plugins.json                # Danh sách manifest CLI runtime của plugin được đóng gói kèm
├── database/                       # Migration, seed đã biên dịch và metadata/*.json
├── runners/                        # Tùy chọn: gói CLI phổ quát được build trong afterServerBuild
├── vendor/                         # Các gói workspace nội bộ đã biên dịch được tham chiếu qua file:
├── node_modules/                   # Các gói phụ thuộc production dạng hoisted với symlink đã hiện thực hóa
├── package.json                    # Khai báo exports (. / ./embedded / ./standalone) và siêu dữ liệu nocobase
├── pnpm-workspace.yaml             # Cấu hình cài đặt cô lập, allowBuilds, overrides và patches
├── .npmrc                          # Cấu hình đã làm sạch chỉ giữ registry
├── variables.json                  # Các biến môi trường mà ứng dụng đọc vào
└── config-manifest.json            # Siêu dữ liệu schema cấu hình ứng dụng đã khai báo
```

`dist/package.json` khai báo `main: './server/embedded.js'`, `exports` (`.`, `./embedded`, `./standalone`) và siêu dữ liệu build (`nocobase.relocatable: true`, `nocobase.buildTarget`, `builtAt`, `developmentPlugins`, `pluginSources`). Vì tài nguyên client mặc định được build bằng đường dẫn tương đối `./`, cùng một bản dựng `dist/` có thể được mount tại `/`, `/main` hay bất kỳ đường dẫn con nào mà không cần build lại; cơ chế chèn HTML lúc chạy sẽ tự viết lại URL theo ngữ cảnh (xem [Triển khai](deployment.md)).

## Xác minh gói phụ thuộc, mô-đun native và đóng gói

### Kiểm tra gói phụ thuộc server và pnpm nocobase dist check

Mã client được Vite đóng gói trọn vẹn vào `dist/client/`, trong khi `dist/server/`, `dist/database/` và `dist/cli/` giữ nguyên các câu lệnh import ESM thuần được phân giải dựa trên `dist/package.json` (tạo từ mục `dependencies` ở gốc):

- Mọi giá trị được import lúc chạy bởi `server/`, `database/` hoặc `cli/` bắt buộc phải khai báo trong `dependencies` gốc.
- Các thư viện chỉ dùng phía client, công cụ kiểm thử và công cụ build thuộc `devDependencies`.
- Các gói nội bộ trong `./packages/**` phải định nghĩa script `check` không rỗng để được xác minh bởi `pnpm check:packages`.

`pnpm build` tự động chạy `verify-server-deps`; để kiểm tra lại một thư mục `dist/` có sẵn mà không cần build lại, chạy:

```bash
pnpm nocobase dist check
```

### Chuyển đổi đích mô-đun native đa nền tảng và dist retarget

Khi máy build và máy triển khai khác nhau về hệ điều hành, kiến trúc CPU hoặc phiên bản chính của Node (ví dụ build trên macOS ARM64 và triển khai lên Linux x64), các addon native `.node` phải khớp với ABI đích.

Bạn có thể chuyển đổi đích cho một thư mục `dist/` đã build sẵn mà không cần biên dịch lại client hay TypeScript:

```bash
pnpm nocobase dist retarget --target linux-x64 --node-version 24
```

Các phiên bản chính `--node-version` được hỗ trợ gồm `20`, `22`, `24` (mặc định) và `26`. **Truyền `--node-version current` sẽ gây lỗi** — hãy dùng `--target current` để khớp với kiến trúc và Node ABI của máy cục bộ. Quá trình chuyển đổi đích sẽ cập nhật `nocobase.buildTarget` trong `dist/package.json`.

### Tinh giản gói, tệp lưu trữ --tar và cli build

- **Tinh giản sản phẩm build**: Quá trình build tự động xóa `.bin`, tệp khai báo `.d.ts`, tệp `.map` của bên thứ ba và tài liệu `.md` trong `dist/node_modules/`.
- **Gói lưu trữ triển khai (`--tar`)**: `pnpm nocobase build --tar` nén `dist/`, `config.example.yml`, cùng `Dockerfile` và `Dockerfile.dockerignore` tùy chọn (không dùng `.dockerignore`) vào `storage/exports/dist.tar.gz`, đồng thời loại bỏ `.bin`, `dist/.env*`, `dist/config.yml`, `dist/config.yaml` và `dist/storage`.
- **CLI độc lập và gói runner (`cli build`)**: `@nocobase/app-plugin-agents/cli` build gói CLI phổ quát vào `dist/runners/` trong giai đoạn `afterServerBuild` (bỏ qua bằng `NOCOBASE_SKIP_CLI_BUILD=1`); để đóng gói các tệp lưu trữ độc lập cho nhiều nền tảng, chạy `pnpm nocobase cli build --targets ...` (xem [CLI ứng dụng](cli/app-cli.md)).

## Container image và build hook của plugin

### Chế độ source và prebuilt của Dockerfile

Tệp `Dockerfile` đi kèm bản mẫu hỗ trợ hai chế độ thông qua `ARG DIST`:

| Chế độ | Đối số build | Hành vi và trường hợp sử dụng |
| --- | --- | --- |
| **Build từ mã nguồn (mặc định)** | `--build-arg DIST=source` | Biên dịch trực tiếp trên `$BUILDPLATFORM` và chuyển đổi đích mô-đun native sang `$TARGETARCH`, tránh phải giả lập QEMU chậm chạp |
| **Sao chép bản dựng sẵn** | `--build-arg DIST=prebuilt` | Sao chép trực tiếp thư mục `dist/` đã build từ máy host, kiểm tra bắt buộc `nocobase.buildTarget` khớp `linux/<arch> glibc Node <major>` và `nocobase.relocatable === true` |

Chạy `pnpm build` và `pnpm nocobase dist retarget` trên CI trước khi build với `DIST=prebuilt` giúp tránh phải cài lại các gói `devDependencies` bên trong Docker.

### CDN_BASE_URL, runtime-modules và build hook

- **`CDN_BASE_URL`**: Đặt `CDN_BASE_URL=https://cdn.example.com/my-app/` lúc build để phân phối gói tài nguyên tĩnh qua CDN; bỏ trống để giữ đường dẫn tương đối `./` có thể di chuyển linh hoạt.
- **`runtime-modules`**: Quá trình build client tạo ra `dist/client/runtime-modules/manifest.json` cùng các mô-đun dùng chung để các phần mở rộng lúc chạy dùng chung một phiên bản React và framework runtime duy nhất.
- **Build hook của plugin**: Các plugin đăng ký trong `cli/plugins.ts` có thể gắn hook vào `beforeBuild`, `afterClientBuild`, `afterServerBuild` và `afterBuild`. Xem [Mở rộng CLI](../plugins/extensions/cli.md) và [Build, đăng ký và phát hành](../plugins/delivery/build-and-publish.md).

## Nâng cấp bản mẫu và kiểm tra tương thích

Nâng cấp bản mẫu ứng dụng mà vẫn bảo toàn mã nghiệp vụ, migration, chủ đề giao diện và phân quyền dựa trên siêu dữ liệu phiên bản bản mẫu để thực hiện hợp nhất ba chiều sạch sẽ, theo sau là các bước kiểm tra đơn vị đã `eject` và chạy thử migration. Để xem quy trình nâng cấp dành cho vận hành, xem [Hướng dẫn nâng cấp](../../manual/operations/upgrade.md).

### Siêu dữ liệu phiên bản và luồng hợp nhất ba chiều

Tệp `package.json` ở gốc lưu các trường `nocobase.edition`, `templatePackage`, `upstreamTemplateVersion` và `upstreamTemplateCommit` (kèm `presets` trên bản Enterprise). Khi tải thủ công các gói bản mẫu thương mại (Pro hoặc Enterprise), luôn truyền cờ registry thương mại cho cả `npm view` lẫn `npm pack --json`:

```bash
# Liệt kê các phiên bản hiện có (bỏ --@nocobase:registry với bản Community)
npm view @nocobase/app-template-pro versions --json \
  --@nocobase:registry=https://pkg-v3.nocobase.com/

# Tải tệp tarball bản gốc và bản đích để hợp nhất ba chiều (dùng --json để lấy đúng tên tệp tarball)
npm pack @nocobase/app-template-pro@<target-version> --json \
  --@nocobase:registry=https://pkg-v3.nocobase.com/
```

Sau khi hợp nhất các thay đổi cấu trúc bản mẫu (`Dockerfile`, `vitest.config.ts`, `pnpm-workspace.yaml`, `scripts/`, `client/config/`, v.v.), hãy cập nhật `nocobase.edition`, `templatePackage` (khi chuyển đổi phiên bản), `upstreamTemplateVersion` và `upstreamTemplateCommit` — đồng thời sao chép `nocobase.presets` mới trên Enterprise — rồi chạy `pnpm install`.

### Kiểm tra đơn vị đã eject và chạy thử migration

Sau khi cài đặt các gói phụ thuộc đã nâng cấp, hãy kiểm tra tính tương thích và chạy toàn bộ cổng kiểm tra chất lượng trước khi phát hành:

```bash
pnpm nocobase plugin eject --status          # Kiểm tra các trang và API route đã eject
pnpm nocobase plugin eject --check           # Phát hiện sai lệch so với các plugin đã nâng cấp
pnpm nocobase db apply --dry-run             # Xem trước các migration cơ sở dữ liệu chờ áp dụng
pnpm nocobase db repair --dry-run            # Xem trước các thao tác sửa chữa lược đồ
pnpm check                                   # Chạy toàn bộ cổng kiểm tra tĩnh, kiểm thử và build
```

Xem [Tùy chỉnh mã nguồn](../plugins/delivery/source-customization.md) để bảo trì các đơn vị đã `eject`.

## Tài liệu liên quan

- Hợp đồng triển khai runtime, biến môi trường và mở rộng đa instance: [Triển khai](deployment.md)
- Chạy kiểm thử đơn vị, tích hợp, hợp đồng và E2E trước khi build bản phát hành: [Kiểm thử](testing.md)
- Kiểm tra và đối chiếu các đơn vị plugin đã tách mã khi nâng cấp bản mẫu: [Tùy biến mã nguồn](../plugins/delivery/source-customization.md)
- Hướng dẫn vận hành nâng cấp phiên bản và chuyển đổi ấn bản: [Sổ tay › Nâng cấp phiên bản](../../manual/operations/upgrade.md)
