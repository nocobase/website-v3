---
title: Mở rộng CLI
metaDescription: "Bổ sung lệnh CLI và hook theo nhu cầu cho gói portal NocoBase 3, bao gồm quy tắc suy diễn topic app-portal-*, viết AppCommand, kiểm tra trạng thái cài đặt portal, cặp export ./cli và đăng ký bằng tên gói đầy đủ."
---

Vì `isPluginPackageName` chấp nhận cả hai định dạng tên gói `app-plugin-*` và `app-portal-*`, các gói portal hỗ trợ sẵn cơ chế mở rộng CLI của NocoBase 3. Mẫu `minimal` do `@nocobase/create-portal` sinh ra mặc định không tạo sẵn `cli/`, vì vậy bạn hãy bổ sung theo nhu cầu khi portal cần lệnh kiểm tra trạng thái, tác vụ đồng bộ hoặc các hook cho quá trình build và phát triển.

Trang này tập trung vào các hợp đồng riêng của portal về đặt tên topic, an toàn lúc chạy và đăng ký với ứng dụng chủ. Để tìm hiểu `devCommands`, `rootCommand`, `extendsTopic`, `buildHooks`, `devHooks` và toàn bộ hợp đồng đầu ra của `AppCommand`, hãy xem [Mở rộng CLI](../../plugins/extensions/cli.md). Với các lệnh `app` thuộc riêng ứng dụng, xem [Viết lệnh ứng dụng](../../app/cli/app-commands.md).

## Topic mặc định và điểm vào `cli/index.ts`

`pluginTopicFor()` suy ra topic CLI mặc định của portal bằng cách lược bỏ cả scope npm lẫn tiền tố `app-portal-`:

- `@nocobase/app-portal-inventory` gắn dưới topic `inventory`, cung cấp các lệnh con theo dạng `pnpm nocobase inventory <command>`.
- Topic suy ra gắn chặt với tên gói: `topic` không thể đổi tên nó, và không được chiếm các topic dành riêng tích hợp sẵn (`build`, `config`, `db`, `plugin` và các tên tương tự).
- `commands` là một bản đồ (record) lấy tên lệnh con làm khóa (không bao giờ là mảng). Dùng dấu hai chấm cho lệnh con lồng nhau (ví dụ `'stock:sync'` trở thành `pnpm nocobase inventory stock sync`).

Tạo `cli/index.ts` trong gói portal và xuất định nghĩa `defineCliPlugin()` làm export mặc định:

```ts
// packages/app-portal-inventory/cli/index.ts
import { defineCliPlugin, type AppCliPlugin } from '@nocobase/app-cli';
import InventoryStatus from './status.js';

const cliPlugin: AppCliPlugin = defineCliPlugin({
  packageName: '@nocobase/app-portal-inventory',
  description: 'Commands for the Inventory portal.',
  commands: {
    status: InventoryStatus,
  },
});

export default cliPlugin;
```

> [!NOTE]
> `pnpm nocobase --help` sẽ import mọi `cli/index.ts` và lớp lệnh đã đăng ký khi dựng cây lệnh. Hãy giới hạn các import ở cấp cao nhất trong `@nocobase/app-cli`, `@oclif/core` và các module tích hợp sẵn của Node, đồng thời nạp lười những module server hay cơ sở dữ liệu nặng hơn bên trong `run()` bằng `await import()`.

## Viết lệnh portal và kiểm tra trạng thái cài đặt

### Lệnh kiểm tra gọn nhẹ kế thừa `AppCommand`

Các lệnh của portal kế thừa `AppCommand` từ `@nocobase/app-cli`, hưởng sẵn cờ `--json` và cấu trúc JSON thống nhất. Khai báo kiểu tường minh cho `examples`, `flags` và interface giá trị trả về trong `cli/status.ts` để `isolatedDeclarations` sinh tệp `.d.ts` sạch sẽ:

```ts
// packages/app-portal-inventory/cli/status.ts
import { AppCommand, CommandError } from '@nocobase/app-cli';
import { Flags, type Command, type Interfaces } from '@oclif/core';

export interface InventoryStatusResult {
  readonly portalId: string;
  readonly installed: boolean;
  readonly enabled: boolean;
  readonly status: string;
  readonly unavailableReason: string | null;
}

export default class InventoryStatus extends AppCommand {
  static override summary = 'Inspect installation and availability of the Inventory portal.';
  static override examples: Command.Example[] = [
    '<%= config.bin %> <%= command.id %> --json',
    '<%= config.bin %> <%= command.id %> --require-enabled',
  ];
  static override flags: { 'require-enabled': Interfaces.BooleanFlag<boolean> } = {
    'require-enabled': Flags.boolean({
      description: 'Fail when the portal is not installed or is currently disabled.',
      default: false,
    }),
  };

  public async run(): Promise<InventoryStatusResult> {
    const { flags } = await this.parse(InventoryStatus);

    return this.withApp(async ({ app }) => {
      await app.start();

      // Nạp lười các module server bên trong run() để --help luôn nhanh
      const [{ portalCenterServiceToken }, { PORTAL_ID }] = await Promise.all([
        import('@nocobase/app-plugin-multi-portal/server'),
        import('../server/access.js'),
      ]);

      const portals = app.container.resolve(portalCenterServiceToken);
      const installation = await portals.installation(PORTAL_ID);
      const unavailableReason = (await portals.unavailable(PORTAL_ID)) ?? null;
      const enabled = installation.enabled !== false;

      if (flags['require-enabled'] && (!installation.installed || !enabled || unavailableReason)) {
        throw new CommandError(
          `Portal ${PORTAL_ID} is not ready (${unavailableReason ?? 'unavailable'}).`,
          {
            code: 'PORTAL_UNAVAILABLE',
            suggestions: [
              'Install and enable the portal in System settings > Portals before running this command.',
            ],
          },
        );
      }

      const result: InventoryStatusResult = {
        portalId: PORTAL_ID,
        installed: installation.installed,
        enabled,
        status: installation.status ?? (installation.installed ? 'installed' : 'uninstalled'),
        unavailableReason,
      };

      this.log(
        `${result.portalId}: status=${result.status}, enabled=${String(result.enabled)}`,
      );
      return result;
    });
  }
}
```

### Quy tắc an toàn runtime cho portal

Khác với plugin chuẩn vốn luôn chạy ngay khi được đăng ký, portal có vòng đời cài đặt và bật/tắt độc lập (xem [Vòng đời và tích hợp ứng dụng chủ](../lifecycle-and-host.md)). Khi viết các lệnh CLI có thao tác tới bảng hoặc dữ liệu nghiệp vụ của portal, hãy tuân thủ ba quy tắc:

- **Không bao giờ mặc định portal đã được cài đặt trên mọi cơ sở dữ liệu**: kiểm tra trạng thái portal qua `portalCenterServiceToken` trước khi truy vấn bảng của portal. Các lệnh chẩn đoán chỉ đọc có thể kiểm tra `portals.installation(PORTAL_ID)` (lưu ý `MODULE_NOT_INITIALIZED` sẽ bị ném nếu seed cài đặt chưa chạy). Các lệnh bảo trì hoặc xử lý dữ liệu phải gọi `await portals.requireInstalled(PORTAL_ID)` và kiểm tra `installation.enabled !== false` (hoặc `await portals.unavailable(PORTAL_ID)`), ném ra `CommandError` rõ ràng thay vì truy vấn các bảng có thể chưa được migrate.
- **Chọn mức khởi động nhẹ nhất**: dùng `this.rootDir` cho các tác vụ thuần tệp tin (không tốn chi phí khởi động), dùng `withApp()` không gọi `app.start()` khi chỉ kiểm tra cấu hình tĩnh, và chỉ gọi `await app.start()` khi thực sự cần trạng thái cài đặt portal, truy cập cơ sở dữ liệu hoặc kho cấu hình runtime.
- **Tuân thủ hợp đồng đầu ra của `AppCommand`**: không bao giờ khai báo lại `--json`, và không bao giờ gọi `this.exit()`, `this.logJson()`, `this.error()` hay `console.log()`. In nội dung cho người đọc bằng `this.log()` và trả về dữ liệu có cấu trúc từ `run()`.

## Export, đăng ký vào ứng dụng chủ và xác minh

### Khai báo cặp export `./cli` và `peerDependencies`

Thêm `"./cli"` vào cả `exports` và `publishConfig.exports` trong `package.json` của portal, đồng thời khai báo `@nocobase/app-cli` và `@oclif/core` trong `peerDependencies`:

```json
{
  "exports": {
    "./cli": {
      "types": "./cli/index.ts",
      "import": "./cli/index.ts"
    }
  },
  "publishConfig": {
    "exports": {
      "./cli": {
        "types": "./dist/cli/index.d.ts",
        "import": "./dist/cli/index.js"
      }
    }
  },
  "peerDependencies": {
    "@nocobase/app-cli": "workspace:^",
    "@oclif/core": "^4.0.0"
  }
}
```

Với portal nằm trong workspace cục bộ của ứng dụng, giữ dải phiên bản phụ thuộc workspace đồng bộ với ứng dụng chủ (ví dụ `workspace:*` cho các gói workspace nội bộ) và không sao chép các mục `catalog:` từ monorepo mã nguồn NocoBase.

### Đăng ký vào `cli/plugins.ts` của ứng dụng chủ bằng tên gói đầy đủ

> [!IMPORTANT]
> Luôn truyền **tên gói đầy đủ có scope** (ví dụ `@nocobase/app-portal-inventory`) khi chạy `plugin register` hoặc `plugin unregister` cho một gói portal. Tên rút gọn như `inventory` sẽ mở rộng thành `@nocobase/app-plugin-inventory` và không khớp với `app-portal-*`.

Đăng ký portal từ thư mục gốc của ứng dụng chủ để thêm `@nocobase/app-portal-inventory/cli` vào `cli/plugins.ts`, sau đó kiểm tra việc thực thi trên cả mã nguồn lẫn bản biên dịch `dist/`:

```bash
pnpm --filter @nocobase/app-portal-inventory check
pnpm nocobase plugin register @nocobase/app-portal-inventory --no-install
pnpm nocobase inventory status --json
pnpm build && node dist/cli/index.js inventory status --json
```

Để hủy đăng ký CLI khỏi ứng dụng chủ, bạn cũng cần truyền tên gói đầy đủ có scope: `pnpm nocobase plugin unregister @nocobase/app-portal-inventory`.

## Tài liệu liên quan

- Toàn bộ năng lực CLI cho plugin (`devCommands`, `rootCommand`, `extendsTopic`, `buildHooks`, `devHooks`): [Phát triển plugin › Mở rộng CLI](../../plugins/extensions/cli.md)
- Kiểm thử lệnh CLI của portal (`bindAppCommand` và `runAppCommand`) cùng xác minh: [Kiểm thử](../delivery/testing.md)
- Tham chiếu các lệnh CLI tích hợp sẵn và cấu trúc JSON: [Tham chiếu CLI](../../reference/cli.md)
- Bố cục gói portal, cặp export và ranh giới phụ thuộc: [Cấu trúc portal](../start/portal-structure.md)
