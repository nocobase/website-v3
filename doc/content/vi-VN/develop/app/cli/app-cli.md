---
title: CLI ứng dụng
metaDescription: "Cung cấp một CLI độc lập mang thương hiệu riêng cho ứng dụng NocoBase 3 bằng OpenAPI, cliRoute() và @nocobase/app-cli-client, bao gồm quản trị CLI lúc chạy, đóng gói đa nền tảng, phân phối và xử lý sự cố."
---

Mỗi ứng dụng NocoBase 3 đều có thể phát hành một CLI client độc lập mang thương hiệu riêng (ví dụ `my-app`) để người dùng và các Coding Agent bên ngoài (như Claude Code, Codex hoặc T3 Code) đăng nhập cục bộ và thực hiện các thao tác nghiệp vụ qua HTTP mà không cần quyền truy cập mã nguồn hay thông tin kết nối cơ sở dữ liệu.

Khác với các lệnh bảo trì cục bộ dưới `pnpm nocobase app ...` (xem [Viết lệnh ứng dụng](app-commands.md)), CLI ứng dụng tự động sinh các lệnh nghiệp vụ từ manifest OpenAPI của máy chủ. Toàn bộ logic nghiệp vụ, kiểm tra dữ liệu đầu vào, chính sách phân quyền cấp dòng và kiểm soát truy cập đều được thực thi trên máy chủ. Để xem hướng dẫn giao diện quản trị, xem [CLI và MCP](../../../manual/foundation/cli-and-mcp.md).

## Kiến trúc và cơ chế sinh lệnh tự động

Ở phía server, `CliService` (`cliToken` từ `@nocobase/app-server/router`) công bố danh mục lệnh; ở phía client, `@nocobase/app-cli-client` tích hợp sẵn các lệnh xác thực và tiện ích cơ bản, đồng thời gắn động các lệnh nghiệp vụ lấy từ máy chủ.

### Từ OpenAPI tới /api/cli/manifest và llms.txt

Máy chủ kiểm tra mọi route được đăng ký bằng `describeRoute()` và cung cấp hai endpoint khám phá:

- **`GET /api/cli/manifest`**: Trả về manifest lệnh phiên bản 4 (`CLI_MANIFEST_VERSION = 4`) hỗ trợ bộ nhớ đệm `ETag` / `304 Not Modified`. Payload bao gồm `identity` của người gọi, danh sách `commands` khả dụng và các mục `withheld` bị ẩn được phân nhóm theo lý do (`identity` hoặc `action`).
- **`GET /api/cli/llms.txt`**: Kết xuất tài liệu tham chiếu lệnh dạng Markdown gọn nhẹ dành riêng cho các Coding Agent bên ngoài, có thể mở rộng thêm hướng dẫn cấp ứng dụng thông qua `cli.describe()`.

`@nocobase/app-cli-client` đi kèm các lệnh con tích hợp sẵn sau bên cạnh các lệnh nghiệp vụ gắn động:

| Lệnh con tích hợp sẵn | Mục đích |
| --- | --- |
| `login` / `logout` / `whoami` | Đăng nhập qua cơ chế ủy quyền thiết bị, thu hồi phiên hoặc kiểm tra người dùng và máy chủ đang kết nối |
| `profile` | Quản lý nhiều hồ sơ máy chủ và hồ sơ mặc định |
| `docs` | Lấy hướng dẫn lệnh và tài liệu tham chiếu `llms.txt` từ máy chủ |
| `skills` | Cài đặt và cập nhật các Agent Skills đóng gói kèm CLI |
| `completion` / `logs` / `acp` | Tạo script tự hoàn thành cho shell, xem nhật ký cục bộ hoặc chạy tích hợp ACP |
| `update` | Tự cập nhật CLI và áp dụng tên tệp thực thi mới khi quản trị viên đổi tên trực tiếp |

### Tùy chỉnh tham số, readBinding và khóa lũy đẳng bằng cliRoute

Trải `...cliRoute(options)` bên trong `describeRoute()` của route để định hình cách route hiển thị trong CLI, hoặc truyền `...cliRoute(false)` để loại route khỏi manifest:

```ts
import {
  apiErrorResponses,
  apiValidator,
  cliRoute,
  dataResponse,
  describeRoute,
} from '@nocobase/app-server/router';

router.post(
  '/orders/:id/approve',
  authz.guard(ORDERS_APPROVE),
  describeRoute({
    tags: ['Orders'],
    operationId: 'approveOrder',
    summary: 'Approve or return a sales order',
    security: [{ cookieAuth: [] }, { apiKeyAuth: [] }, { runToken: [] }],
    ...cliRoute({
      command: 'orders approve',
      action: 'orders/approve',
      args: [{ name: 'id', from: 'path', param: 'id', description: 'Mã đơn hàng' }],
      flags: {
        decision: { name: 'decision', alias: 'd', description: 'approved hoặc draft' },
      },
      confirm: 'Phê duyệt đơn bán hàng này?',
      examples: ['orders approve ord_123 --decision approved'],
    }),
    responses: { 200: dataResponse(OrderSchema), ...apiErrorResponses },
  }),
  apiValidator('json', ApproveBody),
  handler,
);
```

Ngoài `command`, `args`, `flags` (`alias`, `contentFile`, `contentFileNonEmpty`, `prompt`, `fromEnv`, `env`, `hidden`), `columns`, `confirm`, `identities`, `examples`, `action`, `requiresAll`, `requiresAny` và `hidden`, `cliRoute()` còn hỗ trợ ba năng lực nâng cao:

- **Tệp tin và tải lên**: Khai báo đầu vào tệp và luồng tải lên bằng `bodyFile`, `uploads`, `ticketUpload` và `changedFiles`.
- **`readBinding` (tự động đọc trước khi ghi)**: Với các thao tác ghi được bảo vệ bởi phiên bản kiểm soát đồng thời lạc quan hoặc header `ETag`, `readBinding` hướng dẫn CLI tự động đọc tài nguyên hiện tại và chèn phiên bản của nó trước khi gửi yêu cầu cập nhật.
- **Khóa lũy đẳng tự động (`x-idempotency: true`)**: Khi một route không phải chỉ đọc đánh dấu schema của một header bắt buộc với `x-idempotency: true`, `CliService` tự sinh cờ `--operation-key` (định dạng `timestamp.UUID` dài 50 ký tự). Đánh dấu này không được phép dùng trên `GET`, `HEAD` và `OPTIONS`, cũng như không thể kết hợp với các luồng đa yêu cầu (`readBinding`, `uploads`, `ticketUpload` hoặc `changedFiles`).

Xem [HTTP route](../server/routes.md) và [Xác thực](../server/authentication.md).

## Bật và quản trị truy cập CLI từ bên ngoài

Cơ chế quản trị lúc chạy đối với quyền truy cập CLI bên ngoài được cung cấp bởi `@nocobase/app-plugin-agents`. Cả năm cài đặt đều có hiệu lực ngay lập tức (`apply: 'live'`, `liveMode: 'read-on-use'`) mà không cần khởi động lại máy chủ.

### Công tắc bật/tắt, chế độ chỉ đọc và các phân hệ loại trừ trong System settings

> **Mặc định ở trạng thái tắt**: `agents.cli.enabled` có giá trị mặc định là `false`. Chừng nào quản trị viên chưa bật, mọi yêu cầu khám phá manifest và tải script cài đặt đều bị từ chối, còn người dùng thông thường sẽ không thấy mục CLI trong menu tài khoản của mình.

Quản trị viên cấu hình quyền truy cập CLI bên ngoài tại **System settings > AI > CLI** (`/settings/cli`, API `GET / PATCH /api/agents/cli/settings`, quyền `agents.cliAccess/read` và quyền rủi ro cao `agents.cliAccess/manage`):

| Cài đặt | Mặc định | Hành vi |
| --- | --- | --- |
| `agents.cli.enabled` | `false` | Công tắc tổng cho phép đăng nhập CLI bên ngoài, tải bộ cài đặt và gọi API |
| `agents.cli.readOnly` | `false` | Ẩn các lệnh ghi khỏi manifest và chặn mọi yêu cầu ghi lúc chạy |
| `agents.cli.bin` | `''` | Tên lệnh tùy chỉnh áp dụng trực tiếp, ghi đè tên mặc định đóng gói từ `package.json` |
| `agents.cli.displayName` | `''` | Tên hiển thị cho CLI; nếu để trống sẽ dùng `client.app.title` hiện hành, sau đó mới tới `displayName` đóng gói |
| `agents.cli.excludedModules` | `[]` | Danh sách mã phân hệ (từ đầu tiên của mã lệnh, ví dụ `users`, `orders`) bị chặn truy cập qua CLI |

### Đổi tên lệnh trực tiếp và các mã từ chối phòng thủ nhiều lớp

- **Kiểm tra tên lệnh trực tiếp**: `agents.cli.bin` phải dài từ 2 đến 32 ký tự gồm chữ thường, chữ số hoặc dấu gạch nối (`/^[a-z][a-z0-9-]{1,31}$/`) và không được trùng với hơn 37 tên tệp thực thi dành riêng (như `node`, `npm`, `pnpm`, `git`, `sh`, `bash`, `sudo` hoặc `nocobase`). Tính năng đổi tên trực tiếp bị vô hiệu hóa khi dùng chế độ phân phối qua npm vì chính gói đã phát hành quyết định tên tệp thực thi.
- **Cưỡng chế phòng thủ nhiều lớp**: Các quy tắc truy cập được áp dụng cho cả endpoint khám phá (`/api/cli/manifest`, `/api/cli/llms.txt`) lẫn các lệnh gọi trực tiếp `/api/*` mang token đăng nhập thiết bị `Authorization: Bearer` hoặc header `X-Nocobase-Client: cli` thông qua `createCliAccessMiddleware`. Token của runner được lưu trữ, agent trực tuyến, cookie trình duyệt, lưu lượng MCP và các API key không gắn nhãn đều không bị ảnh hưởng.

Các yêu cầu bị chặn sẽ nhận lỗi `403` kèm một trong các mã lý do sau:

| Mã từ chối | Nguyên nhân |
| --- | --- |
| `CLI_DISABLED` | `agents.cli.enabled` đang là `false` |
| `CLI_FORBIDDEN` | Người gọi thiếu quyền nhạy cảm `agents.cli/use` |
| `CLI_MODULE_CLOSED` | Phân hệ của lệnh đích nằm trong danh sách `agents.cli.excludedModules` |
| `CLI_READ_ONLY` | `agents.cli.readOnly` đang là `true` và yêu cầu thực hiện thao tác ghi |

Xem [Phân quyền](../server/authorization.md) và [API keys](../../../manual/foundation/api-keys.md).

## Gắn thương hiệu, đóng gói và phân phối

Các giá trị thương hiệu mặc định được khai báo trong `package.json` gốc, đóng gói khi chạy `cli build` hoặc `pnpm build`, và phân phối thông qua script cài đặt của máy chủ hoặc một gói npm.

### Cấu hình thương hiệu trong nocobase.cli của package.json

Cấu hình siêu dữ liệu CLI mặc định trong `package.json` gốc dưới mục `nocobase.cli` và thêm `@nocobase/app-cli-client` vào `devDependencies`:

```json
{
  "nocobase": {
    "cli": {
      "bin": "my-app",
      "displayName": "My App",
      "description": "Command line for My App",
      "stateDir": ".my-app",
      "homeEnv": "MY_APP_HOME",
      "envPrefix": "MY_APP",
      "keychainEnv": "MY_APP_KEYCHAIN",
      "keychainService": "my-app-cli",
      "runCredentialsFile": "credentials.json",
      "exampleServer": "https://app.example.com",
      "auth": {
        "clientId": "my-app-cli",
        "basePath": "/api/auth"
      },
      "manifestPath": "/api/cli/manifest",
      "skills": "ai/skills"
    }
  }
}
```

Các trường `stateDir`, `homeEnv`, `envPrefix`, `keychainEnv`, `keychainService` và `runCredentialsFile` giúp cô lập thông tin đăng nhập khi một người dùng kết nối đồng thời nhiều ứng dụng NocoBase. Trường `skills` trỏ tới thư mục `ai/skills/` được đóng gói cùng CLI.

### Đóng gói đa nền tảng với cli build và installScript

- **Build hook tự động**: Trong quá trình `pnpm build`, hook `afterServerBuild` của `@nocobase/app-plugin-agents/cli` tự build sản phẩm CLI phổ quát vào `dist/runners/` cùng `dist/runners/runner-npm.json`. Đặt `NOCOBASE_SKIP_CLI_BUILD=1` để bỏ qua bước này khi không cần gói phân phối CLI.
- **Đóng gói thủ công và chọn đích nền tảng**: Chạy `pnpm nocobase cli build` để tạo gói phổ quát hoặc gói lưu trữ độc lập theo từng nền tảng kèm sẵn Node runtime nhúng:

```bash
# Build gói phổ quát gọn nhẹ yêu cầu máy đích có sẵn Node.js 24+
pnpm nocobase cli build --universal

# Build gói theo nền tảng (đích mặc định: darwin-arm64,darwin-x64,linux-x64,linux-arm64; không hỗ trợ Windows thuần, hãy dùng WSL)
pnpm nocobase cli build --targets darwin-arm64,linux-x64 --node-version 24
```

Các cờ bổ sung gồm `--host-node`, `--runner`, `--package <pkg>`, `--out`, `--channel`, `--version` và `--skip-build`. Lúc chạy, máy chủ ưu tiên phục vụ gói từ `storage/runners/dist/` trước rồi mới chuyển dự phòng sang `dist/runners/`.

- **Cài đặt bằng một dòng lệnh qua `installScript`**: Endpoint công khai `GET /api/agents/dist/installScript` phục vụ một shell installer đa nền tảng để giải nén CLI vào `~/.local/share/<cli>`, tạo liên kết `~/.local/bin/<bin>` và ghi `brand.json`. Script hỗ trợ các cờ `--token`, `--runner`, `--prefix`, `--bin-dir` và `--dry-run`. Khi `agents.cli.enabled` là `false`, lượt tải xuống sẽ bị chặn trừ phi cờ `--runner` được truyền tường minh cho hosted runner.

### Mục cài đặt trong menu tài khoản và chế độ phân phối qua npm

- **Hiển thị trên menu tài khoản**: Hàm trợ giúp phía client `offersCli()` chỉ hiển thị mục cài đặt CLI khi người dùng đang đăng nhập có quyền `agents.cli/use` VÀ thỏa một trong hai điều kiện: (1) `enabled` là `true` đồng thời đã có sẵn gói build (hoặc người dùng có quyền quản trị cài đặt CLI), hoặc (2) `enabled` là `false` và người dùng có quyền `agents.cliAccess/manage` để quản trị viên đi thẳng tới trang cấu hình.
- **Chế độ phân phối qua npm**: Thay vì lưu trữ trực tiếp các tệp tarball trên máy chủ, bạn có thể ghim một phiên bản gói npm cố định thông qua `agents.dist.npm` (được thương lượng với `accept=npm`). Ở chế độ npm, hộp thoại cài đặt hiển thị các lệnh cài đặt bằng npm và tính năng đổi tên trực tiếp `agents.cli.bin` bị tắt.

## Kiểm chứng cục bộ, tự cập nhật và xử lý sự cố

Để kiểm chứng các route vừa thêm thông qua CLI mang thương hiệu trên máy cục bộ:

1. Khởi chạy máy chủ dev (`pnpm dev`), đăng nhập bằng tài khoản quản trị viên và bật quyền truy cập CLI bên ngoài tại **System settings > AI > CLI** (`agents.cli.enabled = true`).
2. Chạy `pnpm nocobase openapi check` để đảm bảo mọi route có `{ runToken: [] }` đều đã khai báo `cliRoute({ action: '...' })`.
3. Đảm bảo gói CLI đã được build (`pnpm nocobase cli build --universal` hoặc `pnpm build`), cài đặt bằng đoạn lệnh trong menu tài khoản và kiểm thử các lệnh:

```bash
my-app login --server http://127.0.0.1:13000/main
my-app whoami
my-app docs --json
my-app orders approve ord_123 --decision approved --json
```

Khi quản trị viên đổi tên `agents.cli.bin` (ví dụ từ `my-app` sang `sales-cli`) hoặc phát hành bản build mới hơn, người dùng hiện tại chỉ cần chạy:

```bash
my-app update
```

Lệnh `update` đọc tệp `brand.json` cục bộ, cài đặt gói mới nhất, liên kết lại tệp thực thi sang tên lệnh mới và giữ nguyên thông tin đăng nhập cùng hồ sơ đã lưu.

Các bước xử lý sự cố thường gặp:

| Hiện tượng | Nguyên nhân và cách khắc phục |
| --- | --- |
| Lỗi `403 CLI_DISABLED` trên `/api/cli/manifest` hoặc lời gọi API | `agents.cli.enabled` mặc định là `false`; hãy bật tại **System settings > AI > CLI** |
| Thiếu mục cài đặt CLI trong menu tài khoản | Kiểm tra người dùng đã có quyền `agents.cli/use`, quyền truy cập CLI đã được bật, và `dist/runners` hoặc `storage/runners/dist` đã có gói build |
| Route mới không xuất hiện trong `my-app --help` | Kiểm tra `describeRoute()` để đảm bảo không đặt `cliRoute(false)`, xác nhận quyền của người dùng, và kiểm tra `excludedModules` cùng `readOnly` |
| `pnpm nocobase openapi check` báo thiếu CLI action | Thêm `...cliRoute({ action: '<resource>/<action>' })` vào mọi route có khai báo `{ runToken: [] }` |
| Script build hoặc cài đặt lỗi trên Windows thuần | Các nền tảng được hỗ trợ là macOS và Linux (`darwin-*`, `linux-*`); trên Windows hãy chạy bên trong WSL |

## Tài liệu liên quan

- Viết lệnh vận hành và bảo trì cục bộ trong thư mục `cli/commands/`: [Viết lệnh ứng dụng](app-commands.md)
- Khai báo `describeRoute`, `cliRoute` và `credentialRouteSecurity` trên route API: [Định tuyến](../server/routes.md), [Xác thực](../server/authentication.md)
- Đóng gói sản phẩm CLI độc lập trong quá trình `pnpm build`: [Build](../build.md)
- Hướng dẫn quản trị bật App CLI, truy cập MCP và thiết lập máy khách: [Sổ tay › CLI và MCP](../../../manual/foundation/cli-and-mcp.md)
