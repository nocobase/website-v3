---
title: Viết lệnh ứng dụng
metaDescription: "Viết các lệnh AppCommand tự động phát hiện trong cli/commands/, đăng ký phần đóng góp CLI của plugin trong cli/plugins.ts, tuân thủ định dạng gói JSON cùng các cơ chế bảo vệ lúc chạy, và kiểm chứng lệnh trong bản dựng dist/cli/index.js."
---

Ứng dụng NocoBase 3 chạy các tác vụ bảo trì cục bộ, chẩn đoán, migration cơ sở dữ liệu và xuất dữ liệu thông qua `pnpm nocobase <topic> <command>`. Bạn có thể bổ sung các lệnh thuộc sở hữu ứng dụng dưới `cli/commands/`, bật phần đóng góp CLI của plugin trong `cli/plugins.ts`, và chạy các lệnh runtime production từ `node dist/cli/index.js` sau khi build.

Luôn gọi `pnpm nocobase ...` thay vì gọi trực tiếp tệp thực thi `nocobase` cài toàn cục để pnpm phân giải đúng phiên bản `@nocobase/app-cli` của chính ứng dụng. Chỉ `pnpm dev`, `pnpm build`, `pnpm start` cùng các script kiểm tra chất lượng (`pnpm test`, `pnpm lint`, `pnpm typecheck`, `pnpm check`) nằm trong mục `scripts` của `package.json` gốc; mọi lệnh vận hành hay phát triển khác đều chạy qua `pnpm nocobase`.

Trang này hướng đến các nhà phát triển và kỹ sư vận hành có quyền truy cập vào thư mục ứng dụng và cấu hình. Để phân phối một CLI độc lập mang thương hiệu riêng giao tiếp với ứng dụng đang chạy qua HTTP, xem [CLI ứng dụng](app-cli.md). Để xây dựng và phát hành điểm đầu vào `./cli` của plugin, xem [Mở rộng CLI](../../plugins/extensions/cli.md).

## Phân loại lệnh và quy tắc tự động phát hiện

Khi `pnpm nocobase` khởi chạy, CLI tập hợp các lệnh từ bốn nguồn: các topic tích hợp sẵn, các gói CLI độc lập, các CLI của plugin đăng ký trong `cli/plugins.ts` và các lệnh ứng dụng được tự động phát hiện trong `cli/commands/`.

### Tự động phát hiện và quy tắc đặt tên trong cli/commands

```text
cli/
├── commands/
│   └── statuses/
│       ├── export.ts       # pnpm nocobase app statuses export
│       └── _helpers.ts     # Dấu gạch dưới ở đầu: bỏ qua khi quét
└── plugins.ts              # Điểm đăng ký CLI của plugin
```

Mọi tệp nằm trong `cli/commands/` export mặc định một lớp con của `AppCommand` sẽ được tự động đăng ký dưới topic `app` theo đường dẫn tương đối của tệp mà không cần tệp index thủ công (ví dụ `cli/commands/sync-orders.ts` trở thành `pnpm nocobase app sync-orders`, và `cli/commands/statuses/export.ts` trở thành `pnpm nocobase app statuses export`).

Tuân thủ các quy tắc bố cục và đóng gói sau:

- **Không gộp đường dẫn `index.ts`**: `cli/commands/orders/index.ts` được đăng ký thành `pnpm nocobase app orders index`, chứ không phải `pnpm nocobase app orders`. Để cung cấp lệnh `app orders`, hãy đặt tên tệp là `cli/commands/orders.ts`.
- **Các đường dẫn hỗ trợ bị bỏ qua**: Tệp hoặc thư mục bắt đầu bằng `_` hoặc `.`, cũng như bất kỳ thư mục nào tên `lib`, đều được bộ quét bỏ qua để bạn đặt các mô-đun tiện ích ngay cạnh lệnh.
- **Tránh các tên thư mục build dành riêng**: Không đặt tên thư mục con trong `cli/commands/` là `dist`, `build`, `coverage` hay `generated`, vì quy tắc Git, định dạng mã và build sẽ bỏ qua chúng.
- **Giữ các import ở cấp cao nhất gọn nhẹ**: Các mô-đun lệnh sẽ được import ngay trong quá trình chạy `--help` và `pnpm nocobase commands --json`. Chỉ giới hạn import cấp cao nhất ở `@nocobase/app-cli`, `@oclif/core` và các mô-đun dựng sẵn của Node; nạp động các gói phụ thuộc runtime nặng bên trong `run()` bằng `await import(...)`, và không bao giờ mở kết nối cơ sở dữ liệu ngay lúc nạp mô-đun.
- **Khai báo gói phụ thuộc lúc chạy trong `dependencies`**: Mọi tệp trong `cli/commands/` đều được biên dịch vào `dist/cli/` và đóng gói cùng bản production, vì vậy mọi import lúc chạy phải được khai báo trong `dependencies` của `package.json` gốc. Các script chỉ dùng trên mã nguồn nên đặt trong `scripts/` hoặc mục `devCommands` của plugin.

### Lệnh tích hợp sẵn so với lệnh chỉ dùng khi phát triển trong dist/cli/index.js

Trong môi trường phát triển (`pnpm nocobase`), mọi topic tích hợp sẵn đều khả dụng. Trong điểm đầu vào production đã biên dịch (`node dist/cli/index.js`), chỉ các topic runtime được giữ lại còn các topic chỉ phục vụ phát triển sẽ bị loại bỏ:

| Tầng | Các topic tích hợp sẵn | Phần đóng góp của plugin |
| --- | --- | --- |
| **Có trong `dist/cli/index.js`** | `backup`, `collections`, `commands`, `config`, `db`, `info`, `locales`, `openapi`, `secrets`, cùng toàn bộ các lệnh `app` | `commands` và `rootCommand` của plugin |
| **Chỉ dùng khi phát triển (loại khỏi bản build)** | `authorization`, `build`, `cli`, `dev`, `dist`, `package`, `plugin`, `screenshot`, `skills`, `start` | `devCommands` và `devRootCommand` của plugin |

Chạy `pnpm nocobase commands --json` trong quá trình phát triển — hoặc `node dist/cli/index.js commands --json` trên bản build production — để xem chính xác danh mục lệnh, cờ tùy chọn và nguồn gốc. Xem [Tham chiếu CLI](../../reference/cli.md) cho các topic tích hợp sẵn.

## Viết lệnh ứng dụng với AppCommand

Lệnh ứng dụng kế thừa từ `AppCommand` trong `@nocobase/app-cli`, được xây dựng trên `@oclif/core` kèm cơ chế tự phân giải thư mục gốc ứng dụng, quản lý vòng đời `withApp()`, định dạng gói `--json` chuẩn hóa và lỗi có cấu trúc.

### Tham số, cờ tùy chọn, withApp và hợp đồng JSON

Lệnh dưới đây đặt tại `cli/commands/orders/summary.ts` tạo ra lệnh `pnpm nocobase app orders summary`:

```ts
// cli/commands/orders/summary.ts
import { AppCommand, CommandError, appPath } from '@nocobase/app-cli';
import { databaseManagerToken } from '@nocobase/db';
import { Flags } from '@oclif/core';

export default class OrdersSummaryCommand extends AppCommand {
  static override description = 'Xuất số lượng đơn bán hàng theo trạng thái.';

  static override flags = {
    status: Flags.string({
      description: 'Lọc đơn hàng theo trạng thái.',
      options: ['draft', 'pending', 'approved', 'shipped', 'completed'],
    }),
    output: appPath({
      description: 'Ghi bản tóm tắt JSON ra tệp theo đường dẫn tương đối so với thư mục gốc ứng dụng.',
    }),
  };

  override async run() {
    const { flags } = await this.parse(OrdersSummaryCommand);

    const summary = await this.withApp(async ({ app }) => {
      const db = app.container.resolve(databaseManagerToken);
      const repo = db.repository('orders');
      const total = await repo.count(flags.status ? { filter: { status: flags.status } } : {});
      return {
        status: flags.status ?? 'all',
        total,
      };
    });

    if (summary.total === 0) {
      this.setStatus('success-noop');
      this.warn('Không tìm thấy đơn hàng nào khớp điều kiện.');
    }

    if (flags.output) {
      const { writeFile } = await import('node:fs/promises');
      await writeFile(flags.output, `${JSON.stringify(summary, null, 2)}\n`, 'utf8');
    }

    if (!this.jsonEnabled()) {
      this.log(`Orders (${summary.status}): ${summary.total}`);
      this.log(`Chạy ${this.cliCommand(['orders', 'summary', '--json'])} để nhận đầu ra có cấu trúc.`);
    }

    return summary;
  }
}
```

Các tính năng chính của `AppCommand` minh họa ở trên:

- **`enableJsonFlag = true` theo mặc định**: Mọi lệnh đều chấp nhận cờ `--json`, hoặc có thể chuyển toàn cục qua `NOCOBASE_CONTENT_TYPE=json`. Ở chế độ JSON, `AppCommand` bọc giá trị trả về của `run()` trong gói schema phiên bản 1 (`COMMAND_JSON_SCHEMA_VERSION = 1`) ra `stdout` và gửi các cảnh báo `warn()` ra `stderr`:

```json
{
  "ok": true,
  "command": "app orders summary",
  "status": "success",
  "result": { "status": "all", "total": 42 },
  "warnings": []
}
```

- **`withApp(({ app, env }) => ...)`**: Khởi tạo ứng dụng server theo cấu hình đã phân giải và luôn tắt gọn gàng sau khi callback kết thúc hoặc ném lỗi, giải phóng toàn bộ kết nối cơ sở dữ liệu và tài nguyên hệ thống. Tránh mở runtime bên ngoài `withApp()` — nếu một lệnh để sót runtime đang mở, bộ chạy CLI sẽ cảnh báo ra `stderr` và tự động đóng trước khi thoát. Bên trong callback, chọn một trong ba mức độ khởi động khi đọc cấu hình (xem [Server > Cấu hình](../server/configuration.md)):
  - **Chỉ cấu hình tĩnh (nhanh nhất, không kết nối DB)**: gọi trực tiếp `app.config.get(...)` để lấy `defaults` + `config.yml` + `env` (không bao gồm ghi đè từ `store` trong cơ sở dữ liệu);
  - **Các service đã đăng ký nhưng chưa khởi chạy vòng đời**: gọi `app.registerProviders()` trước (`store` cơ sở dữ liệu vẫn chưa được gắn);
  - **Đầy đủ cấu hình và service runtime**: gọi `await app.start()` trước để nạp migration, ghi đè `store` lúc chạy và toàn bộ service đã khởi động.
- **Tiện ích cờ `appPath()`**: Phân giải đường dẫn tệp tương đối theo `this.rootDir` một cách nhất quán dù lệnh được gọi từ thư mục con hay từ `dist/cli/index.js`.
- **`cliCommand(args)`**: Định dạng các lệnh gợi ý bước tiếp theo có thể sao chép ngay theo đúng điểm đầu vào đang dùng (`pnpm nocobase ...` khi phát triển, `node dist/cli/index.js ...` ở bản build production).

### Trạng thái thoát, CommandError và cơ chế bảo vệ lúc chạy

Dùng `setStatus()` và `CommandError` để các script và tác vụ CI phân biệt rõ trường hợp không có gì cần xử lý (no-op), hoàn tất một phần và lỗi có hướng khắc phục:

- **`setStatus(status)`**: Chấp nhận `'success'` (mặc định), `'success-noop'` hoặc `'partial-success'`, được ghi vào trường `status` của gói JSON.
- **`CommandError`**: Mang mã lỗi ổn định cho máy đọc (`code`), thông báo cho người đọc (`message`), mã thoát tùy chọn `exitCode` (mặc định `1`), `details` và `suggestions`. Ở chế độ `--json`, lỗi được kết xuất thành `{ ok: false, command, error: { code, message, details, suggestions }, warnings }`. Đặt `NOCOBASE_CLI_DEBUG=1` để in chuỗi nguyên nhân gốc và stack trace:

```ts
throw new CommandError('ORDER_EXPORT_EMPTY', 'Không có đơn hàng nào khớp với bộ lọc trạng thái đã chọn.', {
  exitCode: 2,
  details: { status: flags.status },
  suggestions: [{ command: this.cliCommand(['app', 'orders', 'summary']), summary: 'Chạy lại không kèm bộ lọc trạng thái' }],
});
```

- **Các cơ chế bảo vệ nghiêm ngặt lúc chạy và khi lint**:
  - Gọi `this.exit()` hoặc `this.logJson()` bên trong `AppCommand` sẽ ném lỗi lúc chạy nhằm ngăn việc bỏ qua gói JSON hoặc rò rỉ kết nối đang mở. Hãy ném `CommandError` để dừng sớm và trả về một đối tượng thuần cho đầu ra có cấu trúc.
  - Bọc mọi dòng in dành cho người đọc bên trong `if (!this.jsonEnabled())` và gửi thông tin chẩn đoán qua `this.logToStderr()` hoặc `this.warn()`. Các quy tắc ESLint từ `@nocobase/dev-config` cũng cấm ghi trực tiếp ra `process.stdout` và gọi `process.exit()` trong `cli/`.

## Đăng ký CLI của plugin trong ứng dụng

Plugin có thể đóng góp các lệnh bảo trì, lệnh phát triển và hook vòng đời thông qua đường dẫn export phụ `./cli`.

### Cấu hình cli/plugins.ts và mở rộng các topic có sẵn

`cli/plugins.ts` là tệp đăng ký tường minh cho CLI của các plugin. Bản mẫu mặc định chỉ đăng ký `@nocobase/app-plugin-agents/cli` (không import `@nocobase/app-plugin-foundation/cli` vì đường dẫn này không tồn tại):

```ts
// cli/plugins.ts
import { defineCliPlugins } from '@nocobase/app-cli';
import agents from '@nocobase/app-plugin-agents/cli';
import approvals from '@nocobase/app-plugin-approvals/cli';

export default defineCliPlugins([agents, approvals]);
```

Các plugin tích hợp sẵn có export `./cli` trên cả phiên bản mã nguồn mở và thương mại gồm:

- **Community**: `@nocobase/app-plugin-agents/cli`, `@nocobase/app-plugin-approvals/cli`, `@nocobase/app-plugin-demo-mode/cli`, `@nocobase/app-plugin-scheduler/cli`.
- **Thương mại**: `@nocobase/app-plugin-approvals-pro/cli` (dùng `extendsTopic` để mở rộng topic `approvals`), `@nocobase/app-plugin-snowflake-worker/cli` (topic quản lý `snowflake-worker` của bản Enterprise).

Khi viết bằng `defineCliPlugin()`, plugin suy ra topic mặc định từ `pluginTopicFor(packageName)` (ví dụ `@nocobase/app-plugin-scheduler` trở thành `scheduler`), có thể mở rộng một topic hiện có qua `extendsTopic`, có thể định nghĩa `rootCommand` hoặc `devRootCommand` mặc định, đồng thời tách biệt `commands` production với `devCommands` chỉ dùng khi phát triển.

Để kích hoạt CLI của một plugin tùy chỉnh như `@nocobase/app-plugin-orders-cli`, hãy import default export của nó vào `cli/plugins.ts` và thêm vào `defineCliPlugins([...])`. Mục `commands` của plugin sẽ tự động được biên dịch và liệt kê trong `dist/cli/plugins.json` khi chạy `pnpm build`.

### Gói CLI độc lập và các hook vòng đời build hoặc dev

Ngoài `cli/plugins.ts`, `@nocobase/app-cli` còn hỗ trợ hai điểm mở rộng khác:

- **Gói CLI độc lập tự động phát hiện**: Các gói `@nocobase/*-cli` chuyên biệt có trong `dependencies` của ứng dụng có thể được tự động phát hiện từ siêu dữ liệu gói mà không cần đăng ký thủ công.
- **Hook vòng đời build và dev**: Định nghĩa CLI của plugin có thể khai báo `buildHooks` (`beforeBuild`, `afterClientBuild`, `afterServerBuild`, `afterBuild`) và `devHooks` (`beforeDev`). Ví dụ, `@nocobase/app-plugin-agents/cli` gắn vào `afterServerBuild` để biên dịch gói CLI phổ quát có thể phân phối trong quá trình `pnpm build`. Xem [Build](../build.md) và [Mở rộng CLI](../../plugins/extensions/cli.md).

## Kiểm thử đơn vị và xác minh lệnh

Đặt các bài kiểm thử đơn vị cho lệnh trong `tests/cli/` và dùng `createTestAppConfig()`, `bindTestAppCommand()` cùng `runAppCommand()` từ `@nocobase/app-testing/cli`. Các hàm hỗ trợ này tự động thiết lập tệp cấu hình cô lập, thư mục lưu trữ và luồng ghi nhật ký ra `stderr`:

```ts
// tests/cli/orders-summary.test.ts
import {
  bindTestAppCommand,
  createTestAppConfig,
  runAppCommand,
} from '@nocobase/app-testing/cli';
import { afterEach, describe, expect, it } from 'vitest';
import OrdersSummaryCommand from '../../cli/commands/orders/summary.js';

describe('app orders summary', () => {
  const cleanups: Array<() => Promise<void>> = [];

  afterEach(async () => {
    while (cleanups.length > 0) {
      await cleanups.pop()?.();
    }
  });

  it('trả về bản tóm tắt JSON có cấu trúc trên cơ sở dữ liệu cô lập', async () => {
    const config = await createTestAppConfig({ rootDir: process.cwd() });
    cleanups.push(config.cleanup);

    const Command = bindTestAppCommand(OrdersSummaryCommand, { config });
    const result = await runAppCommand(Command, ['--json']);

    expect(result.exitCode).toBe(0);
    const envelope = JSON.parse(result.stdout);
    expect(envelope.ok).toBe(true);
    expect(envelope.status).toBe('success-noop');
    expect(envelope.result).toEqual({ status: 'all', total: 0 });
  });
});
```

Xác minh cả việc chạy trong môi trường phát triển lẫn bản dựng production đã biên dịch trước khi commit:

```bash
pnpm nocobase commands --json                  # Xác nhận lệnh được phát hiện dưới topic app
pnpm nocobase app orders summary --json        # Kiểm tra chạy dev và gói JSON đầu ra
pnpm test tests/cli/orders-summary.test.ts     # Chạy bài kiểm thử đơn vị
pnpm build && node dist/cli/index.js app orders summary --json  # Xác minh sản phẩm CLI sau khi build
```

Xem [Kiểm thử](../testing.md) để tham khảo thêm các hàm hỗ trợ kiểm thử khác.

## Tài liệu liên quan

- Tạo CLI riêng cho người dùng cuối từ các endpoint OpenAPI của ứng dụng: [CLI ứng dụng](app-cli.md)
- Danh sách đầy đủ lệnh `pnpm nocobase` và quy chuẩn đầu ra `--json`: [Tham chiếu CLI](../../reference/cli.md)
- Mở rộng nhóm lệnh CLI, lệnh phát triển và build hook từ plugin tái sử dụng: [Phát triển plugin › Mở rộng CLI](../../plugins/extensions/cli.md)
- Thiết lập môi trường kiểm thử cô lập cho CLI, server và cơ sở dữ liệu: [Kiểm thử](../testing.md)
