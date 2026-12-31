---
title: Phát triển nguồn đồng bộ người dùng (thử nghiệm)
metaDescription: "Viết plugin nguồn cho NocoBase 3 để đưa người dùng và phòng ban từ hệ thống nhân sự và các hệ thống bên ngoài khác vào System settings › User sync: chạy ví dụ nhân sự, khai báo loại nguồn và cài đặt, trả về dữ liệu đầy đủ, xử lý lỗi và kiểm thử."
---

Plugin nguồn kết nối các hệ thống bên ngoài, như hệ thống nhân sự hay danh bạ doanh nghiệp, với [Đồng bộ người dùng](../../../manual/foundation/user-sync.md). Plugin chỉ lo việc kết nối và trả về người dùng cùng phòng ban. Trang cài đặt, đối chiếu tài khoản, kiểm tra, xem trước, ghi và lịch sử đều do `@nocobase/app-plugin-user-sync` đảm nhiệm.

> [!WARNING] Giao diện lập trình thử nghiệm
> Giao diện lập trình của nguồn có thể còn thay đổi cho đến khi có thêm nền tảng được kết nối. Hãy cố định phiên bản bạn đã kiểm thử và đọc nhật ký thay đổi của `@nocobase/app-plugin-user-sync` trước khi nâng cấp.

## Chạy ví dụ nhân sự

[Ví dụ nhân sự](https://github.com/nocobase/nocobase/tree/914da4ef1a5e417119059f67aee44e7455bd9e41/packages/plugins/app-plugin-user-sync/examples/hr) là một nguồn đồng bộ tối giản nhưng hoàn chỉnh, có sẵn API nhân sự mô phỏng. Ví dụ này nằm trong mã nguồn của plugin đồng bộ người dùng, không có trong gói npm được phát hành, nên cần chạy trong kho mã nguồn NocoBase.

1. Cài đặt các gói phụ thuộc ở thư mục gốc của kho mã, vào mẫu mặc định và tạo cấu hình. Ở đây dùng SQLite làm ví dụ:

   ```bash
   pnpm install
   cd packages/templates/app-template-default
   pnpm nocobase config init --dialect sqlite
   ```

2. Đăng ký plugin đồng bộ người dùng và sao chép ví dụ vào ứng dụng:

   ```bash
   pnpm nocobase plugin register user-sync --workspace-root ../../.. --app app-template-default
   cp -R ../../plugins/app-plugin-user-sync/examples/hr server/hr-example
   ```

3. Thêm ví dụ vào `server/app.ts`, rồi khởi động ứng dụng bằng `pnpm dev`:

   ```ts
   import { addHrExample } from './hr-example/index.js';

   // Trong createApp():
   app.addRuntimeContributions(runtime);
   addHrExample(app);
   ```

4. Đăng nhập bằng tài khoản quản trị viên, mở **System settings › User sync**, nhấp **Add source** và chọn loại nguồn **HR system**.
5. Ở **API URL**, nhập địa chỉ `Local:` hiển thị khi khởi động kèm theo `/api/userSyncExample`, ví dụ `http://127.0.0.1:13000/main/api/userSyncExample`. Ở **API key**, nhập `demo-hr-key`.
6. Nhấp **Test connection**, sau đó nhấp **Save and start sync**, rồi nhấp **Confirm and write** trong phần xem trước.

![Thêm nguồn hệ thống nhân sự: nhập URL và khóa API, kiểm tra kết nối thành công (ảnh chụp màn hình dùng giao diện tiếng Trung)](/assets/develop/plugins/user-sync-hr-source-zh.webp)

**Hoàn tất khi**: trong ứng dụng trống, phần xem trước cho thấy sẽ tạo 4 phòng ban và 7 người dùng. Sau khi ghi, đồng bộ lại sẽ hiển thị "Everything is up to date".

Dữ liệu ví dụ gồm nhân viên không có email, dùng chung email, có tên đăng nhập không đúng quy tắc và đã nghỉ việc. Bạn có thể đối chiếu với ghi chú trong phần xem trước để biết từng trường hợp được xử lý thế nào. Các bước trên thay đổi `package.json` của mẫu, các tệp đăng ký plugin, `server/app.ts` và tệp khóa. Hãy khôi phục chúng và xóa `server/hr-example` trước khi commit mã.

## Tạo plugin nguồn

Trước tiên, tạo plugin theo [Viết plugin đầu tiên của bạn](../start/first-plugin.md). Thêm `@nocobase/app-plugin-user-sync` vào `peerDependencies`, rồi đăng ký cả plugin đồng bộ người dùng và plugin của bạn trong ứng dụng.

Plugin nguồn thường chỉ cần hai tệp phía máy chủ: loại nguồn và Provider đăng ký loại nguồn đó.

### Khai báo loại nguồn

Đoạn mã sau chuyển dữ liệu của API nhân sự sang định dạng mà tính năng đồng bộ người dùng cần:

```ts
// server/hr-source.ts
import {
  UserSyncSourceError,
  type UserSyncSettings,
  type UserSyncSourceType,
  type UserSyncText,
} from '@nocobase/app-plugin-user-sync/server';

const text = (key: string, defaultValue: string): UserSyncText => ({
  ns: '@acme/app-plugin-hr-sync', // tên gói của plugin
  key,
  defaultValue,
});

interface HrData {
  departments: { id: string; name: string; parentId: string | null }[];
  employees: {
    id: string;
    account: string;
    name: string;
    email?: string;
    departmentId?: string;
    active?: boolean;
  }[];
}

async function request(
  { baseUrl, apiKey }: UserSyncSettings,
  signal: AbortSignal,
): Promise<HrData> {
  const response = await fetch(
    `${String(baseUrl).replace(/\/+$/u, '')}/organization`,
    { headers: { authorization: `Bearer ${String(apiKey)}` }, signal },
  ).catch(() => {
    throw new UserSyncSourceError(
      'UNREACHABLE',
      text('unreachable', 'The HR system cannot be reached.'),
    );
  });
  if (response.status === 401 || response.status === 403)
    throw new UserSyncSourceError(
      'ACCESS_DENIED',
      text('denied', 'The HR system refused the API key.'),
    );
  if (!response.ok) throw new UserSyncSourceError('UNREACHABLE');
  const data = (await response.json().catch(() => undefined)) as
    Partial<HrData> | undefined;
  if (!Array.isArray(data?.departments) || !Array.isArray(data.employees))
    throw new UserSyncSourceError('INVALID_DATA');
  return data as HrData;
}

export const hrSource: UserSyncSourceType = {
  type: 'hr',
  label: text('title', 'HR system'),
  connectionFields: [
    {
      path: 'baseUrl',
      type: 'string',
      label: text('baseUrl', 'API URL'),
      required: true,
      validate: (value) =>
        URL.canParse(String(value)) && /^https?:/iu.test(String(value))
          ? null
          : text('invalidUrl', 'Enter a full http or https address.'),
    },
    {
      path: 'apiKey',
      type: 'string',
      label: text('apiKey', 'API key'),
      required: true,
      secret: true,
    },
  ],
  optionFields: [],
  async test(connection, signal) {
    await request(connection, signal);
  },
  async read(connection, { includeUsers, includeDepartments, signal }) {
    const { departments, employees } = await request(connection, signal);
    return {
      ...(includeDepartments ? { departments } : {}),
      ...(includeUsers
        ? {
            users: employees.map((employee) => ({
              id: employee.id,
              username: employee.account,
              name: employee.name,
              email: employee.email,
              disabled: employee.active === false,
              ...(includeDepartments
                ? {
                    departments: employee.departmentId
                      ? [{ id: employee.departmentId }]
                      : [],
                    primaryDepartmentId: employee.departmentId,
                  }
                : {}),
            })),
          }
        : {}),
      issues: [],
    };
  },
};
```

- `type` chỉ được chứa chữ thường, chữ số và dấu gạch nối, bắt đầu bằng chữ cái và dài tối đa 64 ký tự. Khi đã có nguồn sử dụng thì đừng đổi nữa, nếu không các nguồn đó sẽ hiển thị "The sync source plugin is not enabled".
- Bản dịch cho `text()` đặt trong các tệp ngôn ngữ **phía máy chủ** của plugin. Xem [Mở rộng đa ngôn ngữ](i18n.md).
- `test()` được dùng cho **Test connection**. Khi thất bại, hãy ném `UserSyncSourceError`.

### Đăng ký nguồn

Đăng ký trong `boot()` của Provider phía máy chủ và gỡ bỏ trong `shutdown()`:

```ts
// server/provider.ts
import { userSyncSourceTypesToken } from '@nocobase/app-plugin-user-sync/server';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { ServiceProvider } from '@nocobase/service-provider';

import { hrSource } from './hr-source.js';

export class HrSyncProvider extends ServiceProvider<AppPluginApplication> {
  public readonly name: string = '@acme/app-plugin-hr-sync';
  private release?: () => void;

  public override boot(): Promise<void> {
    this.release = this.app.container
      .resolve(userSyncSourceTypesToken)
      .register(hrSource);
    return Promise.resolve();
  }

  public override shutdown(): Promise<void> {
    this.release?.();
    return Promise.resolve();
  }
}
```

Thêm `HrSyncProvider` vào `serviceProviders` của `defineServerPlugin()`. Xem [Mở rộng Server](server.md). Sau khi khởi động lại ứng dụng, "HR system" sẽ xuất hiện trong danh sách loại nguồn của **Add source**.

## Cài đặt

Biểu mẫu cài đặt được tạo tự động từ khai báo trường. `connectionFields` mô tả cách kết nối, còn `optionFields` mô tả nội dung cần đồng bộ. Phải cung cấp ít nhất một trong hai: `connectionFields` hoặc `authenticator`.

Tính năng đồng bộ lưu nguồn trong `userSyncSources` và mã hóa chung `connection` và `options`. Thiết lập vẫn được giữ khi tắt plugin. Bạn không cần đăng ký các trường này trong cấu hình ứng dụng.

### Cài đặt kết nối và thông tin bí mật

- Mọi mật khẩu, token và khóa đều phải đánh dấu `secret: true`. Giá trị được mã hóa khi lưu và không bao giờ trả về trang. `test()` và `read()` nhận giá trị đã giải mã.
- Lưu địa chỉ máy chủ dưới dạng một URL đầy đủ có giao thức, ví dụ `https://hr.example.com/api`. Đừng tách thành máy chủ và cổng, và hãy kiểm tra trong `validate`. Tính năng đồng bộ dựa vào URL để biết máy chủ có thay đổi không, và nếu có sẽ yêu cầu nhập lại mọi thông tin bí mật. Với địa chỉ không nhận diện được, thông tin bí mật đã lưu có thể bị gửi đến máy chủ khác.
- Liệt kê trong `identityFields` các trường kết nối quyết định giá trị ID bên ngoài. Sau khi đã ghi dữ liệu, các trường này không đổi được nữa.

### Tùy chọn đồng bộ

`optionFields` phù hợp với các cài đặt như phạm vi và bộ lọc. Đọc chúng từ `context.options` trong `read()`:

```ts
optionFields: [
  {
    path: 'employeeType',
    type: 'string',
    label: text('employeeType', 'Employee type'),
    onlyFor: 'users',
  },
],
```

`onlyFor` có thể là `'users'` hoặc `'departments'`. Khi không đồng bộ nội dung tương ứng, trường này không hiển thị và cũng không được kiểm tra. Giá trị mặc định do `defaultOptions()` cung cấp. Hàm này chạy khi đang điền biểu mẫu nên không được kết nối đến hệ thống bên ngoài.

Nếu dữ liệu của hệ thống bên ngoài có thể vượt giới hạn 10.000 người dùng và 2.500 phòng ban mỗi lần, hãy cung cấp tùy chọn thu hẹp phạm vi để quản trị viên có thể chia thành nhiều nguồn.

### Liên kết phương thức đăng nhập

Chỉ cung cấp `authenticator` khi người dùng cũng đăng nhập qua hệ thống này:

- `type`: loại phương thức đăng nhập, ví dụ `ldap`.
- `toConnection(entry)`: chuyển cài đặt của phương thức đăng nhập thành cài đặt kết nối. Ném `CONFIG_INVALID` khi thiếu cài đặt cần thiết. Hàm này chạy khi đang điền biểu mẫu nên không được kết nối đến hệ thống bên ngoài.
- `accountPolicy(entry)`: tùy chọn. Trả về việc có cập nhật họ tên và email hay không, cùng bộ quyền của tài khoản mới.

`id` người dùng do lần đồng bộ trả về phải trùng khớp hoàn toàn với ID tài khoản bên ngoài được lưu khi đăng nhập. Hãy tạo cả hai bằng cùng một đoạn mã, nếu không người dùng đã đồng bộ sẽ nhận một tài khoản khác khi đăng nhập. Xem cách triển khai đầy đủ trong [nguồn LDAP](https://github.com/nocobase/nocobase/tree/9fe0d7d5a8ae8569c3a360ef163f09f36e359456/packages/plugins/app-plugin-auth-ldap/server/user-sync).

### Biểu mẫu kết nối tùy chỉnh

Khi biểu mẫu tự động không đủ dùng, hãy đăng ký biểu mẫu riêng trong `boot()` của Provider phía client và gỡ bỏ trong `shutdown()`:

```ts
import { clientUserSyncSourceTypesToken } from '@nocobase/app-plugin-user-sync/client';

this.release = this.app.container
  .resolve(clientUserSyncSourceTypesToken)
  .register({
    type: 'hr',
    connectionForm: () => import('./connection-form.js'),
  });
```

Component được xuất mặc định và nhận `UserSyncConnectionFormProps`:

| Thuộc tính | Công dụng |
| --- | --- |
| `value`, `onChange`, `disabled` | Giá trị hiện tại, hàm gọi lại khi thay đổi và trạng thái vô hiệu |
| `fields` | `connectionFields` đã được dịch |
| `savedSecrets` | Các trường đã lưu thông tin bí mật. Giá trị của chúng là rỗng, để trống nghĩa là không thay đổi |
| `problems` | Lỗi của từng trường. Biểu mẫu phải hiển thị lỗi cạnh trường và đặt `aria-invalid` |
| `lockedFields` | Các trường không sửa được nữa và lý do |

## Trả về dữ liệu

`read()` phải trả về toàn bộ dữ liệu hoặc ném lỗi. Nếu API có phân trang, hãy đọc hết các trang rồi mới trả về và truyền `signal` cho mọi yêu cầu. Nếu chỉ trả về một phần, những người còn lại sẽ bị báo nhầm là "Not found in the source".

Chỉ trả về `users` khi `includeUsers` là true, và chỉ trả về `departments` khi `includeDepartments` là true. Nếu dữ liệu không tuân theo các quy tắc dưới đây, toàn bộ lần đồng bộ sẽ dừng với `INVALID_DATA`.

### Người dùng

| Trường | Yêu cầu |
| --- | --- |
| `id` | Bắt buộc. Mã duy nhất không thay đổi trong hệ thống bên ngoài, tối đa 320 ký tự. Đừng dùng họ tên, email hay tên tài khoản |
| `username`, `email`, `name` | Không có thì không trả về. Khi họ tên trống, đừng thay bằng tên đăng nhập, vì họ tên ảnh hưởng đến việc tự động liên kết với tài khoản có sẵn |
| `disabled` | Trả về `true` khi người đó đã nghỉ việc hoặc bị vô hiệu hóa. Đừng chỉ đơn giản bỏ qua người này |
| `departments` | Bắt buộc khi đồng bộ phòng ban. Không có phòng ban thì trả về mảng rỗng. Mỗi `id` phải có trong các phòng ban của lần này |
| `primaryDepartmentId` | Bắt buộc khi có phòng ban, và phải là một trong `departments` |
| `path` | Tùy chọn, chỉ dùng để tìm nguyên nhân sự cố |

`isLeader` trong `departments` hiện chưa được sử dụng. Trưởng phòng ban vẫn được thiết lập trong phần quản lý phòng ban của ứng dụng.

### Phòng ban

| Trường | Yêu cầu |
| --- | --- |
| `id` | Bắt buộc, quy tắc giống như người dùng |
| `name` | Trả về tên gốc. `/` được tự động chuyển thành `／`. Phòng ban có tên dài quá 100 ký tự hoặc trùng tên cùng cấp sẽ bị liệt kê là lỗi; phòng ban đó và các cấp dưới không được ghi |
| `parentId` | `null` với phòng ban cấp cao nhất. Các phòng ban khác trỏ đến phòng ban được trả về trong lần này và không được tạo thành vòng lặp |
| `path` | Tùy chọn, chỉ dùng để tìm nguyên nhân sự cố |

### Mục không đọc được

Khi có vài mục không đọc được, hãy đưa chúng vào `issues` và trả về dữ liệu còn lại như bình thường:

```ts
issues: [{ item: 'Nghiên cứu và phát triển / Wang Fang', code: 'UNREADABLE' }];
```

Dùng `MISSING_ID` khi thiếu ID bên ngoài và `UNREADABLE` cho các trường hợp khác. Phần xem trước liệt kê các mục này, và lần đồng bộ đó không báo người dùng hay phòng ban nào là "Not found in the source".

## Xử lý lỗi

Ném `UserSyncSourceError(code, text)` khi kết nối hoặc đọc thất bại. `text` được hiển thị nguyên văn cho quản trị viên, tối đa 500 ký tự. Hãy nêu rõ cần kiểm tra gì và đừng đưa vào thông tin bí mật hay phản hồi thô. Nếu bỏ qua, mô tả mặc định của mã lỗi sẽ được hiển thị.

| Mã lỗi | Khi nào dùng |
| --- | --- |
| `CONFIG_INVALID` | Cài đặt chưa đầy đủ hoặc không dùng được |
| `UNREACHABLE` | Không kết nối được, hoặc hệ thống bên ngoài trả về lỗi |
| `ACCESS_DENIED` | Sai thông tin xác thực hoặc không đủ quyền |
| `INCOMPLETE` | Việc đọc bị gián đoạn, hết thời gian chờ hoặc chạm giới hạn |
| `INVALID_DATA` | Sai định dạng, hoặc dữ liệu không đúng quy tắc |

Các ngoại lệ khác được ghi vào nhật ký máy chủ, còn quản trị viên chỉ thấy "The connection failed. See the service log."

## Kiểm thử và xác minh

Kiểm thử tự động có thể khởi động một máy chủ HTTP cục bộ thay cho hệ thống bên ngoài. Tham khảo [kiểm thử của ví dụ nhân sự](https://github.com/nocobase/nocobase/blob/914da4ef1a5e417119059f67aee44e7455bd9e41/packages/plugins/app-plugin-user-sync/tests/server/hr-example.test.ts). Tối thiểu cần bao quát:

- khóa đúng và khóa sai, không kết nối được, định dạng trả về sai;
- chỉ đồng bộ người dùng, chỉ đồng bộ phòng ban;
- đọc hết dữ liệu nhiều trang, ném lỗi khi thất bại giữa chừng;
- dừng các yêu cầu sau khi `signal` bị hủy.

Sau đó kiểm tra trong ứng dụng:

1. Khóa sai hiển thị thông báo của bạn, khóa đúng hiển thị "Connection succeeded".
2. Khi mở lại nguồn đã lưu, thông tin bí mật trống và được ghi là đã đặt. Khi đổi địa chỉ sang máy chủ khác, cả lưu và kiểm tra đều yêu cầu nhập lại thông tin bí mật.
3. Người dùng, phòng ban và phòng ban chính trong phần xem trước khớp với hệ thống bên ngoài, và chưa có dữ liệu nào được ghi trước khi xác nhận.
4. Đồng bộ lại ngay sau khi ghi sẽ hiển thị "Everything is up to date".
5. Sau khi đổi họ tên hoặc chuyển phòng ban trong hệ thống bên ngoài, lần đồng bộ sau sẽ cập nhật đúng tài khoản và phòng ban cũ, không tạo trùng.
