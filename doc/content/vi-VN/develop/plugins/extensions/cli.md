---
title: Mở rộng CLI
metaDescription: "Xây dựng plugin CLI NocoBase 3 xoay quanh defineCliPlugin, bao gồm commands, devCommands, rootCommand, extendsTopic, các hook vòng đời build và dev, kiểm thử và đóng gói dist."
---

Một plugin cung cấp các năng lực CLI thông qua `./cli` bằng **`defineCliPlugin()`**, và ứng dụng chủ đăng ký tường minh plugin đó trong `cli/plugins.ts`. CLI là một bề mặt tổ hợp độc lập song song với `./client` và `./server` — không bắt buộc phải có mã client hay server. Đối với các lệnh `app` thuộc riêng ứng dụng, xem [Viết lệnh ứng dụng](../../app/cli/app-commands.md); trang này trình bày **toàn bộ các vị trí đóng góp của `defineCliPlugin()` và các hợp đồng liên gói đặc thù của plugin**.

## Tổng quan `defineCliPlugin` và các vị trí đóng góp

Import tĩnh các lớp lệnh trong `cli/index.ts` và truyền chúng vào `defineCliPlugin()` (không cần tệp `cli/plugin.ts` riêng):

```ts
// cli/index.ts
import { defineCliPlugin, type AppCliPlugin } from '@nocobase/app-cli';

import ArtifactBuild from './artifact-build.js';
import PreviewNotice from './preview.js';

const cliPlugin: AppCliPlugin = defineCliPlugin({
  packageName: '@nocobase/app-plugin-notice',
  description: 'Commands for the Notice plugin.',
  topics: {
    artifact: 'Manage generated notice artifacts.',
  },
  commands: {
    preview: PreviewNotice,
  },
  devCommands: {
    'artifact:build': ArtifactBuild,
  },
  buildHooks: {
    afterServerBuild: [
      {
        label: 'Verify notice artifacts',
        command: ['node', './scripts/verify-notice.mjs'],
      },
    ],
  },
});

export default cliPlugin;
```

| Trường | Trách nhiệm |
| --- | --- |
| `packageName` | Tên gói có scope bắt buộc; dùng để suy ra topic mặc định và chỉ định tên gói trong thông báo lỗi xung đột |
| `topic` / `extendsTopic` | Tùy chọn và loại trừ lẫn nhau: `topic` phải khớp với tên suy dẫn (không thể đổi tên); `extendsTopic` đóng góp lệnh con dưới topic của một plugin khác |
| `description` / `topics` | Mô tả `--help` cho topic cấp cao nhất và các subtopic lồng nhau (ví dụ `artifact` cho `artifact:build`); khóa không có lệnh đi kèm sẽ bị từ chối |
| `commands` / `devCommands` | `commands` chạy ở cả mã nguồn lẫn bản dựng `dist/`; `devCommands` chỉ chạy trong môi trường mã nguồn và bị lược bỏ khỏi `dist/`; khóa không được trùng nhau |
| `rootCommand` / `devRootCommand` | Các bộ xử lý loại trừ lẫn nhau được gọi trực tiếp qua `pnpm nocobase <topic>` (lệnh con có độ ưu tiên cao hơn, nên ưu tiên dùng cờ thay vì tham số vị trí) |
| `buildHooks` / `devHooks` | Mảng hook gắn vào `pnpm build` (4 giai đoạn) và `pnpm dev` (`beforeDev`) |

> [!NOTE]
> Lệnh `pnpm nocobase --help` sẽ import mọi tệp `cli/index.ts` và lớp lệnh đã đăng ký khi lắp ráp cây lệnh. Hãy giới hạn import cấp top-level trong `@nocobase/app-cli`, `@oclif/core` và các mô-đun tích hợp sẵn của Node, đồng thời nạp lười các phụ thuộc nặng bằng `await import()` bên trong `run()`.

## Viết lệnh và hợp đồng đầu ra

### Kế thừa `AppCommand` và chọn mức độ khởi động

Các lệnh của plugin kế thừa `AppCommand` từ `@nocobase/app-cli` (lớp này cung cấp sẵn cờ `--json` và lớp bọc JSON thống nhất; không bao giờ khai báo lại `--json` và không bao giờ gọi `this.exit()`, `this.logJson()`, `this.error()` hay `console.log()`):

```ts
// cli/preview.ts
import { AppCommand, CommandError } from '@nocobase/app-cli';
import { Flags, type Command, type Interfaces } from '@oclif/core';

export interface NoticePreviewResult {
  readonly text: string;
  readonly length: number;
}

export default class PreviewNotice extends AppCommand {
  static override summary = 'Preview normalized notice text.';
  static override examples: Command.Example[] = [
    '<%= config.bin %> <%= command.id %> --text "Hello" --json',
  ];
  static override flags: { text: Interfaces.OptionFlag<string> } = {
    text: Flags.string({ description: 'Notice text to preview.', required: true }),
  };

  public async run(): Promise<NoticePreviewResult> {
    const { flags } = await this.parse(PreviewNotice);
    const text = flags.text.trim();
    if (!text || text.length > 200) {
      throw new CommandError('Text must be 1 to 200 characters.', {
        code: 'INVALID_TEXT',
        exit: 2,
      });
    }
    const result: NoticePreviewResult = { text, length: Array.from(text).length };
    this.log(`${result.text} (${result.length})`);
    return result;
  }
}
```

Chọn mức độ khởi động ứng dụng nhẹ nhất đáp ứng nhu cầu (không bao giờ khởi động toàn bộ provider chỉ để kiểm tra một tệp hay cấu hình tĩnh):

| Nhu cầu | API |
| --- | --- |
| Chỉ làm việc với tệp trong thư mục ứng dụng | `this.rootDir` (không tốn chi phí nạp ứng dụng) |
| Cấu hình tĩnh, biến môi trường hoặc service trong container | `await this.withApp(async ({ app, env }) => ...)`; gọi `app.registerProviders()` khi cần service |
| Migration, kho cấu hình hoặc đầy đủ vòng đời ứng dụng | Gọi `await app.start()` bên trong callback của `withApp()` |

### Cờ đường dẫn, ghi log và xử lý lỗi

- **Dùng `appPath()` cho cờ đường dẫn**: `appPath({ description, default })` phân giải đầu vào của người dùng tính từ thư mục làm việc hiện tại và giá trị mặc định tính từ gốc ứng dụng, truyền thẳng đường dẫn tuyệt đối cho lệnh thay vì dùng `process.cwd()`.
- **Phân tách rõ kênh đầu ra**: dùng `this.log()` cho đầu ra đọc bởi con người (tự ẩn khi dùng `--json`), `return result` cho đầu ra có cấu trúc, `this.logToStderr()` cho tiến độ, `this.warn()` cho cảnh báo và `throw new CommandError(message, { code, suggestions, details, exit })` cho lỗi (`exit: 2` cho lỗi cú pháp/tham số; dùng `this.cliCommand(['db', 'apply'])` trong gợi ý để câu lệnh tự thích ứng giữa mã nguồn và `dist/`). Gọi `this.setStatus('success-noop')` cho dry-run hoặc trường hợp không có gì thay đổi.
- **Đảm bảo tương thích `isolatedDeclarations`**: chú thích kiểu tường minh cho `args`, `flags`, `examples` và kiểu trả về để quá trình phát sinh `.d.ts` khi phát hành luôn sạch lỗi.

## Đặt tên topic, `extendsTopic` và lệnh phát triển

### Suy dẫn topic và mở rộng liên gói `extendsTopic`

Các plugin dùng chung một không gian tên topic phẳng cấp cao nhất:
- **Tự động suy dẫn**: tên gói sau khi bỏ scope và tiền tố `app-plugin-` (hoặc hậu tố `-cli` với gói không phải plugin), ví dụ `@nocobase/app-plugin-notice` → `notice`, `@nocobase/audit-cli` → `audit`. Hai gói có cùng tên ngắn dưới hai scope khác nhau sẽ xung đột và làm lỗi quá trình lắp ráp, đồng thời không được chiếm dụng các topic dành riêng tích hợp sẵn (`build`, `config`, `db`, `plugin`, v.v.).
- **Mở rộng topic của plugin khác (`extendsTopic`)**: các plugin đi kèm hoặc plugin mở rộng thương mại (như `@nocobase/app-plugin-approvals-pro` mở rộng `approvals`) khai báo `extendsTopic: 'approvals'` và bỏ `topic`. Nếu gói cũng được phát hiện thông qua `package.json#nocobase.cli.entry`, hãy khai báo `nocobase.cli.extendsTopic: "approvals"` tương ứng trong `package.json`. Nếu plugin đích vắng mặt, CLI sẽ cảnh báo và bỏ qua phần mở rộng; lệnh con bị trùng sẽ làm lỗi lắp ráp.

### `commands`, `devCommands` và `rootCommand`

- **`commands`**: khả dụng ở cả môi trường mã nguồn (`pnpm nocobase <topic> <cmd>`) lẫn bản dựng `dist/` (`node dist/cli/index.js <topic> <cmd>`); dùng dấu hai chấm cho lệnh lồng nhau (`'artifact:build'` → `nocobase notice artifact build`).
- **`devCommands` / `devRootCommand`**: chỉ khả dụng trong môi trường mã nguồn (sinh mã, kiểm tra mã nguồn) và được loại bỏ khỏi `dist/` để gói production không mang theo công cụ phát triển.
- Các plugin chỉ có hook mà không có lệnh vẫn được hỗ trợ; nếu không khai báo cả lệnh lẫn hook, hệ thống sẽ ghi cảnh báo.

## Hook vòng đời build và dev

Gắn câu lệnh vào `pnpm build` thông qua `buildHooks` và vào `pnpm dev` thông qua `devHooks`:

| Nhóm hook | Giai đoạn | Thời điểm thực thi |
| --- | --- | --- |
| `buildHooks` | `beforeBuild` | Ngay **sau khi** `dist/` được dọn sạch (tệp ghi ở bước này sẽ được giữ lại sau build) |
| `buildHooks` | `afterClientBuild` | Sau khi build xong `dist/client` |
| `buildHooks` | `afterServerBuild` | Sau khi build xong `dist/server` |
| `buildHooks` | `afterBuild` | Ngay trước khi `pnpm build` hoàn tất |
| `devHooks` | `beforeDev` | Trước khi `pnpm dev` khởi chạy đồng thời các watcher client và server (không có giai đoạn `after*` vì `dev` chạy liên tục) |

Mỗi hook có cấu trúc `{ command: readonly string[], label?: string }`. Lệnh được khởi chạy trực tiếp dưới dạng mảng tham số **không thông qua shell** — không bao giờ dùng `&&`, pipe, chuyển hướng luồng hay tiền tố `FOO=1`; hãy khai báo nhiều hook riêng cho các bước tuần tự. Bất kỳ mã thoát khác 0 nào đều dừng tiến trình build hoặc dev.

## Export, kiểm thử và đăng ký

Khai báo song song điểm vào `./cli` cho mã nguồn và mã biên dịch trong `package.json`, đặt `@nocobase/app-cli` và `@oclif/core` trong `peerDependencies` (và `@nocobase/app-testing` trong `devDependencies`).

Trong `tests/cli/`, sử dụng `bindAppCommand()` và `runAppCommand()` từ `@nocobase/app-testing/cli` (hoặc `createTestAppConfig()` cùng `bindTestAppCommand()` khi kiểm thử với ứng dụng mẫu thực tế; giữ các bài kiểm thử lệnh chạy tuần tự vì luồng stdio được bắt lại):

```ts
import { bindAppCommand, runAppCommand } from '@nocobase/app-testing/cli';
import { describe, expect, it } from 'vitest';

import cliPlugin from '../../cli/index.js';
import PreviewNotice from '../../cli/preview.js';

const Bound = bindAppCommand(PreviewNotice, {
  id: `${cliPlugin.topic}:preview`,
  rootDir: import.meta.dirname,
});

describe('notice preview', () => {
  it('returns structured JSON on success and exit 2 on invalid input', async () => {
    const ok = await runAppCommand(Bound, ['--text', ' Hello ', '--json']);
    expect(ok.exitCode ?? 0).toBe(0);
    expect(ok.json()).toMatchObject({
      ok: true,
      command: 'notice preview',
      result: { text: 'Hello', length: 5 },
    });

    const bad = await runAppCommand(Bound, ['--text', ' ', '--json']);
    expect(bad.exitCode).toBe(2);
    expect(bad.json()).toMatchObject({ ok: false, error: { code: 'INVALID_TEXT' } });
  });
});
```

Đăng ký ở thư mục gốc ứng dụng và xác minh việc thực thi ở cả mã nguồn lẫn bản dựng `dist/`:

```bash
pnpm --filter @nocobase/app-plugin-notice check
pnpm nocobase plugin register @nocobase/app-plugin-notice --no-install
pnpm nocobase notice preview --text "Hello" --json
pnpm build && node dist/cli/index.js notice preview --text "Hello" --json
```

## Tài liệu liên quan

- Lệnh `app` thuộc ứng dụng: [Viết lệnh ứng dụng](../../app/cli/app-commands.md)
- Tài liệu tham khảo CLI tích hợp sẵn và lớp bọc JSON: [Tài liệu tham khảo CLI](../../reference/cli.md)
- Cấu trúc và kiểm thử: [Cấu trúc plugin](../start/plugin-structure.md), [Kiểm thử](../delivery/testing.md)
