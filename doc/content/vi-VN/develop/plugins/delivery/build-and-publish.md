---
title: Build và phát hành
metaDescription: "Build và bàn giao plugin cục bộ NocoBase 3 ngay cùng ứng dụng, tuân thủ các quy tắc đóng gói peerDependencies, tarball và nocobase.ejectable, và phát hành plugin dùng chung lên npm registry nội bộ của đội ngũ."
---

**Một plugin cục bộ có thể được build và bàn giao ngay trong ứng dụng của nó mà không bao giờ cần phát hành lên npm.** Các plugin cục bộ dưới `packages/` kết nối với ứng dụng qua phụ thuộc `workspace:*` và đăng ký tường minh lúc chạy; khi bạn chạy `pnpm build` từ thư mục gốc ứng dụng, quy trình build sẽ biên dịch các plugin trong workspace theo thứ tự phụ thuộc và gom các tệp chạy vào `dist/vendor/`.

Hãy phát hành plugin lên npm registry nội bộ của đội ngũ hoặc công khai khi nhiều ứng dụng hay nhiều nhóm cần dùng chung và quản lý độc lập phiên bản cùng lịch trình nâng cấp. Sau khi phát hành, mã nguồn vẫn có thể tiếp tục nằm trong workspace của ứng dụng ban đầu theo dạng `workspace:*` để bảo trì, trong khi các ứng dụng khác cài đặt phiên bản đã phát hành.

> Lưu ý ranh giới với mã nguồn giao diện để chỉnh sửa trực tiếp: plugin phân phối các service runtime, API và component được bảo trì liên tục; còn mã nguồn UI dự định sao chép và chỉnh sửa trực tiếp trong ứng dụng thuộc về UI Library (phân phối qua `shadcn add`), không đặt trong thư mục `registry/` riêng của plugin. Xem [Mở rộng Client](../extensions/client.md).

## Build cục bộ và bàn giao đóng gói cùng ứng dụng

Với plugin cục bộ chỉ phục vụ ứng dụng hiện tại, chạy lệnh kiểm tra plugin và build toàn bộ ứng dụng từ thư mục gốc ứng dụng:

```bash
pnpm --filter @my-company/app-plugin-announcements check
pnpm build
```

Xác nhận thư mục `dist/` của plugin chứa đầy đủ các export công khai kỳ vọng, tệp khai báo kiểu `.d.ts`, các migration và seed đã biên dịch cùng `.manifest.json`. Xác minh các luồng cốt lõi trên ứng dụng đang chạy, sau đó triển khai như bình thường (xem [Build](../../app/build.md) và [Triển khai](../../app/deployment.md)).

## Quy tắc đóng gói trước khi phát hành

Trước khi phát hành plugin lên bất kỳ npm registry nào (công khai hay nội bộ của đội ngũ), hãy đáp ứng đủ ba hợp đồng đóng gói dưới đây.

### `peerDependencies` và ranh giới phụ thuộc

- **Các gói nhạy cảm về danh tính và mọi import giá trị phía client phải nằm trong `peerDependencies`, tuyệt đối không đặt trong `dependencies`**: bao gồm `@nocobase/service-provider`, `@nocobase/db`, `@nocobase/app-server`, `@nocobase/audit`, `@nocobase/app-client`, `@nocobase/app-cli`, `@nocobase/i18n`, `@tanstack/react-query`, `@nocobase/queue`, `@nocobase/message-broker`, `@nocobase/jobs`, `@nocobase/lifecycle`, `@nocobase/concurrency`, `react`, các thư viện tiện ích phía client và các plugin ngang hàng `@nocobase/app-plugin-*`. Việc cài hai bản sao sẽ làm tách rời danh tính `ServiceToken` hoặc React Context lúc chạy.
- **Không khai báo các gói chỉ thuộc ứng dụng chủ**: không bao giờ khai báo `hono-openapi` ở bất kỳ trường phụ thuộc nào; luôn import `describeRoute`, `apiValidator` và các hàm phản hồi từ `@nocobase/app-server/router`.
- **Đảm bảo giao thức `workspace:` được phân giải sạch**: `pnpm pack` và `pnpm publish` sẽ phân giải `workspace:^` thành dải phiên bản thực tế của gói trong workspace; hãy kiểm tra tệp `package.json` trong gói nén để chắc chắn không còn giao thức `workspace:` hay `catalog:` nào sót lại và bản phát hành ổn định không vô tình phụ thuộc vào runtime `-beta.*`.

### Nội dung tarball và quy tắc đóng gói `nocobase.ejectable`

| Loại plugin | Trường `files` trong `package.json` | `publishConfig.exports` |
| --- | --- | --- |
| Plugin biên dịch chuẩn | `dist` (thêm `skills` nếu có cung cấp Skills); loại trừ `server/`, `database/` và `CHANGELOG.md` | Cả `types` và `import` cho `./client`, `./server` và `./cli` đều trỏ vào `dist/` |
| Plugin có thể eject (`nocobase.ejectable`) | Bao gồm `dist`, `client`, `server` (thêm `shared` và `skills` nếu cần), loại trừ `dist/client/**/*.js` và `.map`, đồng thời **luôn loại trừ `database/` và `CHANGELOG.md`** | Mỗi mục `./client*` giữ `types` trong `dist/` và trỏ `import` tới mã nguồn `.ts`; `./server*` tiếp tục trỏ tới tệp biên dịch trong `dist/` |

- Chỉ đưa mã nguồn `server/` vào gói khi có khai báo `nocobase.ejectable` để `nocobase plugin eject` có thể sao chép; runtime không tự quét thư mục `server/`, nên nó không che khuất `dist/server/`.
- **Mã nguồn `database/` luôn bắt buộc loại trừ khỏi tarball**, đảm bảo ứng dụng sử dụng chỉ nạp migration, seed đã biên dịch và `.manifest.json` từ `dist/database/`. Xem [Tùy biến mã nguồn](source-customization.md).

## Phát hành lên npm registry nội bộ của đội ngũ

Lấy ví dụ plugin announcements từ [Viết plugin đầu tiên của bạn](../start/first-plugin.md), các bước dưới đây phát hành plugin dưới tên `@my-company/app-plugin-announcements@0.1.0` lên registry nội bộ của đội ngũ (như Verdaccio, GitHub Packages hoặc Nexus) và kiểm chứng việc cài đặt trên một ứng dụng khác.

### 1. Cấu hình registry và đăng nhập

Bổ sung URL registry theo scope của tổ chức vào tệp `.npmrc` tại thư mục gốc của ứng dụng đang duy trì plugin (giữ nguyên các thiết lập `@nocobase` hiện có; nếu đội ngũ chưa có registry nội bộ, bạn có thể khởi chạy nhanh một registry cục bộ tạm bằng [Verdaccio](https://www.verdaccio.org/docs/docker/)):

```ini
@my-company:registry=https://npm.example.com/
```

Đăng nhập bằng tài khoản có quyền phát hành (trên CI, truyền thông tin xác thực qua secret được bảo vệ; không bao giờ commit token vào mã nguồn kho lưu trữ hay `.npmrc`):

```bash
npm login --registry https://npm.example.com/
npm whoami --registry https://npm.example.com/
```

### 2. Chuẩn bị manifest plugin và tên gói

Giữ nguyên thư mục `packages/app-plugin-announcements/` và đảm bảo manifest trước phát hành nhất quán:

| Vị trí | Điều chỉnh |
| --- | --- |
| `package.json` của plugin | Xác nhận `name` là `@my-company/app-plugin-announcements`, đặt `version` phát hành và xóa `private: true` |
| `publishConfig` | Thêm `"registry": "https://npm.example.com/"` bên trong đối tượng `publishConfig` **hiện có**; tuyệt đối không ghi đè `publishConfig.exports` hay `publishConfig.imports` |
| Khai báo Client / Server | Cập nhật `packageName`, namespace dịch thuật, kiểm thử và các tham chiếu tên gói trong `skills/` |
| Tệp của ứng dụng chủ | Nếu bạn đổi tên gói, hãy cập nhật `package.json` ở gốc (giữ `workspace:*`) và đường dẫn import trong `plugins.ts` của từng bề mặt, sau đó chạy `pnpm install` |

> Khi tạo plugin mới có dự định chia sẻ, hãy truyền trực tiếp đầy đủ tên gói cho lệnh `pnpm create @nocobase/plugin@beta @my-company/app-plugin-announcements ...` để tránh phải đổi tên về sau. Nếu plugin phụ thuộc vào các gói workspace khác, hãy phát hành các gói phụ thuộc đó trước.

### 3. Kiểm tra và rà soát tệp tarball

Chạy toàn bộ bộ kiểm tra từ thư mục gốc ứng dụng và đóng gói để xem nội dung thực tế:

```bash
pnpm --filter @my-company/app-plugin-announcements check
pnpm --filter @my-company/app-plugin-announcements pack --pack-destination ./artifacts
tar -tzf artifacts/my-company-app-plugin-announcements-0.1.0.tgz
tar -xOf artifacts/my-company-app-plugin-announcements-0.1.0.tgz package/package.json
```

Danh sách kiểm tra xác minh:

- Các điểm vào công khai như `./client`, `./server` và `./cli` trỏ tới các tệp thực sự tồn tại trong tệp nén.
- Tệp nén không chứa mã nguồn `database/` (chỉ có bản biên dịch `dist/database/` và `.manifest.json`), và không chứa cấu hình ứng dụng, secret hay `CHANGELOG.md`.
- Tệp `package.json` sau đóng gói không còn giao thức `workspace:` hay `catalog:` chưa phân giải; không bao giờ commit tệp nén `.tgz` vào Git.

### 4. Phát hành và xác minh cài đặt trên ứng dụng khác

Xem trước bằng dry-run trước khi phát hành thật:

```bash
pnpm --filter @my-company/app-plugin-announcements publish --dry-run
pnpm --filter @my-company/app-plugin-announcements publish
npm view @my-company/app-plugin-announcements@0.1.0 version --registry https://npm.example.com/
```

Xác minh quá trình cài đặt và hành vi lúc chạy từ **thư mục gốc của một ứng dụng đích khác được tạo bằng `create-app`**:

1. Cấu hình `@my-company:registry=https://npm.example.com/` trong `.npmrc` của ứng dụng đích và đăng nhập bằng tài khoản chỉ đọc.
2. Nếu cơ chế độ trễ tuổi phát hành của pnpm chặn gói vừa mới đăng, hãy thêm scope của bạn vào tệp `pnpm-workspace.yaml` của ứng dụng đích:

```yaml
minimumReleaseAgeExclude:
  - '@my-company/*'
```

3. Xem trước, cài đặt kèm đăng ký, và xác minh cả chế độ dev lẫn bản build production:

```bash
pnpm nocobase plugin register @my-company/app-plugin-announcements --version 0.1.0 --dry-run
pnpm nocobase plugin register @my-company/app-plugin-announcements --version 0.1.0
pnpm dev
# Xác minh bản build production ở một terminal khác
pnpm build
```

Với các bản phát hành tiếp theo, hãy tăng `version` và phát hành phiên bản mới thay vì ghi đè lên phiên bản đã phát hành. Các ứng dụng sử dụng sẽ nâng cấp bằng `pnpm nocobase plugin update`, sau đó build lại và triển khai lại (xem [Tài liệu tham khảo CLI](../../reference/cli.md)).

## Tài liệu liên quan

- Chạy kiểm thử plugin và danh sách rà soát trước khi phát hành: [Kiểm thử](testing.md)
- Siêu dữ liệu gói, `publishConfig.exports` và quy tắc danh sách `files`: [Cấu trúc plugin](../start/plugin-structure.md)
- Đóng gói và phân phối AI Skills kèm theo gói plugin phát hành: [Plugin Skills](plugin-skills.md)
- Các lệnh phía ứng dụng sử dụng (`plugin register`, `plugin update`, `plugin inspect`): [Tham chiếu CLI](../../reference/cli.md)
