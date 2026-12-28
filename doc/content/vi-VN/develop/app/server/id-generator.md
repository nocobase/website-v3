---
title: Bộ sinh ID
metaDescription: "Hướng dẫn từng bước sử dụng @nocobase/snowflake và idGeneratorToken trên server NocoBase 3 cho ID phân tán số nguyên 53-bit an toàn trong JavaScript: dùng ngay không cần cấu hình, tái sử dụng trong migration và phân tích thành phần ID, ranh giới tràn chuỗi và lùi đồng hồ, thiết lập thủ công nhiều instance và cấp phát worker ID tự động bản Enterprise."
---

NocoBase 3 sử dụng `@nocobase/snowflake` để sinh ID phân tán dạng số nguyên 53-bit an toàn trong JavaScript (nằm trong `Number.MAX_SAFE_INTEGER`) có xu hướng tăng dần, cân bằng giữa tính cục bộ của chỉ mục khóa chính cơ sở dữ liệu, truyền tải JSON không mất độ chính xác và khả năng sinh ID trên nhiều instance không cần bộ điều phối trung tâm.

Bản mẫu mặc định đã đăng ký sẵn `IdGeneratorProvider` trong `server/app.ts` và cấu hình sẵn `workerId: 0` trong `server/config/snowflake.ts`. **Khi phát triển trên một instance đơn lẻ, bạn không cần cấu hình gì thêm: chỉ cần resolve `idGeneratorToken` và sinh ID ngay.**

> [!TIP]
> Khi triển khai nhiều instance, mọi instance chạy đồng thời phải có `workerId` (`0..31`) không trùng nhau: hãy gán thủ công cho các bản sao tĩnh qua `SNOWFLAKE_WORKER_ID`, hoặc sử dụng plugin cấp phát tự động bản Enterprise bên dưới cho môi trường điều phối container và tự động co giãn (autoscaling). Để tìm hiểu kiến trúc đa instance, xem [Tổng quan triển khai cụm](../../../manual/operations/cluster/overview.md) và [Cụm PM2 và Docker Compose](../../../manual/operations/cluster/pm2-and-docker.md).

## Bắt đầu nhanh: sinh và phân tích ID

### Sinh ID trong dịch vụ và route

Resolve `idGeneratorToken` từ `@nocobase/app-server/id-generator`, sau đó gọi đồng bộ `generate()` (trả về số nguyên `number` 53-bit an toàn) hoặc `generateString()` (trả về chuỗi thập phân tương ứng):

```ts
// Bên trong route handler hoặc phương thức dịch vụ nghiệp vụ
import { idGeneratorToken } from '@nocobase/app-server/id-generator';

const idGenerator = app.container.resolve(idGeneratorToken);

const orderId = idGenerator.generate(); // Số nguyên 53-bit an toàn dạng number
const orderIdStr = idGenerator.generateString(); // Dạng chuỗi thập phân
```

Khi lưu ID Snowflake dạng số trong cơ sở dữ liệu, kiểu cột bắt buộc phải là `bigInt` (kiểu `integer` 32-bit sẽ tràn ngay lập tức; xem [Collections và trường dữ liệu](../database/collections.md)). Hãy dùng cột `string` khi lưu giá trị từ `generateString()`.

### Tái sử dụng bộ sinh ID trong migration và seed cơ sở dữ liệu

Đối tượng `container` truyền vào callback của migration và seed cơ sở dữ liệu là một bộ phân giải theo danh sách cho phép tự động bắc cầu tới `idGeneratorToken` ở tầng ứng dụng (xem [Database migrations](../database/migrations.md)). Ngay cả khi bật chế độ cấp phát khe tự động bản Enterprise, framework vẫn lấy sẵn một worker ID trước khi chạy các tác vụ migration, nên mã nghiệp vụ và migration luôn dùng chung một bộ sinh ID:

```ts
import { idGeneratorToken } from '@nocobase/app-server/id-generator';
import { defineMigration } from '@nocobase/db';

export default defineMigration({
  name: '202612100001_backfill_order_numbers',
  async up({ query, container }) {
    const idGenerator = container.resolve(idGeneratorToken);
    const rows = await query
      .selectFrom('orders')
      .select(['id'])
      .where('orderNumber', 'is', null)
      .execute();

    for (const row of rows) {
      await query
        .updateTable('orders')
        .set({ orderNumber: idGenerator.generateString() })
        .where('id', '=', row.id)
        .execute();
    }
  },
  irreversible: true,
});
```

### Phân tích các thành phần ID để gỡ lỗi

`IdGeneratorService` chỉ cung cấp `generate()` và `generateString()`. Để kiểm tra dấu thời gian, worker ID và số thứ tự nhúng bên trong một ID khi gỡ lỗi hoặc kiểm toán, hãy khởi tạo một thực thể `SnowflakeIdGenerator` với cùng giá trị `epoch` và gọi phương thức thực thể `parse()` (đây không phải phương thức tĩnh, và nhận cả đầu vào dạng `number` lẫn `string` thập phân):

```ts
import {
  SNOWFLAKE_EPOCH_SECONDS,
  SnowflakeIdGenerator,
} from '@nocobase/snowflake';

// Chỉ dùng để phân tích; epoch phải khớp với cấu hình lúc sinh ID (mặc định SNOWFLAKE_EPOCH_SECONDS)
const parser = new SnowflakeIdGenerator({
  workerId: 0,
  epoch: SNOWFLAKE_EPOCH_SECONDS,
});

const parts = parser.parse(orderId);
// -> { id: number, timestamp: number (giây Unix), workerId: number, sequence: number }
```

> [!IMPORTANT]
> **Thời điểm gọi theo vòng đời**: gọi `resolve(idGeneratorToken)` trong `ServiceProvider.register()` là an toàn (host trả về một lớp bọc chuyển tiếp ổn định), nhưng **tuyệt đối không gọi `generate()` hay `generateString()` trong `register()`**. Lần sinh ID đầu tiên lập tức khóa cứng cài đặt bên dưới; nếu kích hoạt trước khi plugin mở rộng kịp đăng ký, ứng dụng sẽ rơi vĩnh viễn về bộ sinh thủ công mặc định. Gọi trong `boot()` (sau `IdGeneratorProvider`), route handler, tác vụ nền và migration cơ sở dữ liệu luôn an toàn.

## Cấu trúc, trường hợp biên và cấu hình đa instance thủ công

### Bố cục số nguyên 53-bit an toàn

Khác với các Snowflake 64-bit tính theo mili giây thường thấy, `@nocobase/snowflake` sử dụng **dấu thời gian tính theo giây** được mã hóa theo công thức `timestampOffset * 32 * 65536 + workerId * 65536 + sequence`, nhờ đó mọi ID nằm gọn trong kiểu `number` chuẩn của JavaScript mà không mất độ chính xác bit thấp khi tuần tự hóa JSON:

| Phân đoạn | Độ rộng và miền giá trị | Mô tả |
| --- | --- | --- |
| `timestampOffset` | Các bit cao (tối đa 32 bit) | **Số giây Unix** trôi qua kể từ `epoch`; mặc định `SNOWFLAKE_EPOCH_SECONDS = 1_605_024_000` (`2020-11-10T16:00:00Z`). Giá trị mili giây lớn hơn `1e12` tự động được chia cho `1000` |
| `workerId` | 5 bit (`0..31`) | ID nút duy nhất cho mỗi instance chạy đồng thời, giới hạn tối đa `SNOWFLAKE_MAX_WORKER_ID = 31` (tối đa 32 worker đồng thời) |
| `sequence` | 16 bit (`0..65535`) | Bộ đếm tăng dần theo từng giây, cho phép tối đa `65,536` ID mỗi giây trên mỗi worker |

### Hành vi khi tràn chuỗi và khi đồng hồ hệ thống bị lùi

`@nocobase/snowflake` áp dụng chiến lược **fail-fast, không vòng lặp chờ (non-spinning)** trong các tình huống bất thường để không bao giờ chặn event loop của Node.js:

- **Cạn chuỗi sequence trong một giây**: sinh hơn `65,536` ID trong cùng một giây Unix trên một worker sẽ ném ngay `'Snowflake sequence exhausted for the current second.'` thay vì bận chờ sang giây tiếp theo.
- **Lùi đồng hồ hệ thống**: nếu đồng hồ hệ thống lùi lại từ 1 giây trở lên so với lần sinh gần nhất (`timestamp < lastTimestamp`), `generate()` lập tức ném lỗi để ngăn trùng ID. Cụm triển khai nhiều nút trên production bắt buộc bật đồng bộ thời gian NTP.

### Cấu hình đa instance thủ công (`workerId` `0..31`)

Tệp `server/config/snowflake.ts` của bản mẫu mặc định khai báo cấu hình chỉ đọc ở pha khởi động (`bootstrap: true`, cần khởi động lại khi thay đổi) với mặc định `workerId: 0` và `epoch: 1605024000`, có thể ghi đè qua biến môi trường **`SNOWFLAKE_WORKER_ID`**:

```yaml
# config.yml (tại thư mục gốc của ứng dụng)
snowflake:
  workerId: 1
  epoch: 1605024000
```

- **`workerId` bị giới hạn nghiêm ngặt trong số nguyên `0..31`**: bỏ qua mọi ghi chú `0 to 1023` nếu còn xuất hiện trong bản mẫu; bộ kiểm tra từ chối nghiêm ngặt mọi giá trị từ `32` trở lên, và bộ sinh mặc định sẽ khởi tạo kèm xác thực ở lần sinh ID đầu tiên.
- **Triển khai nhiều instance thủ công**: gán cho mỗi instance chạy đồng thời một `workerId` (`0..31`) không chồng chéo qua `SNOWFLAKE_WORKER_ID` hoặc `config.yml` riêng của từng instance.
- **Tuyệt đối không đổi `epoch` giữa chừng**: giữ nguyên giá trị `epoch` mặc định trên các ứng dụng đã có dữ liệu; thay đổi giữa chừng sẽ gây trùng lặp ID hoặc làm sai lệch dấu thời gian khi phân tích.

## Cấp phát worker ID tự động bản Enterprise

> [!NOTE]
> Cấp phát worker ID tự động được cung cấp bởi plugin bản Enterprise `@nocobase/app-plugin-snowflake-worker`. Bản mẫu Community và Professional không bao gồm plugin này; bản mẫu Enterprise cài sẵn nhưng chưa bật, nên bạn phải thay thế tường minh hàm tạo cấu hình, đăng ký plugin và đặt `mode: auto` trong `config.yml`.

Trong môi trường điều phối container hoặc tự động co giãn, duy trì `SNOWFLAKE_WORKER_ID` thủ công rất dễ gây trùng lặp. Khi bật `@nocobase/app-plugin-snowflake-worker`, các instance tự động xin cấp phát và trả lại khe `0..31` thông qua cơ sở dữ liệu quan hệ dùng chung mặc định của ứng dụng, trong khi mã nghiệp vụ vẫn gọi đồng bộ `idGeneratorToken` mà không cần sửa đổi gì.

### Bật cấp phát tự động trong ba bước

Bước 1: **Thay thế** `server/config/snowflake.ts` trong ứng dụng của bạn (thay hẳn tệp thay vì xếp chồng nhiều factory cấu hình; giữ nguyên vị trí `IdGeneratorProvider` đứng sau `DatabaseProvider` trong `server/app.ts`):

```ts
// server/config/snowflake.ts
import { defineSnowflakeWorkerConfig } from '@nocobase/app-plugin-snowflake-worker/config';

export default defineSnowflakeWorkerConfig();
```

Bước 2: Đăng ký tường minh các điểm vào server và CLI của plugin trong `server/plugins.ts` và `cli/plugins.ts`:

```ts
// server/plugins.ts
import snowflakeWorker from '@nocobase/app-plugin-snowflake-worker/server';
import {
  defineServerPlugins,
  type AppServerPlugins,
} from '@nocobase/app-server/plugins';

const serverPlugins: AppServerPlugins = defineServerPlugins([
  // ...các plugin khác
  snowflakeWorker,
]);

export default serverPlugins;
```

```ts
// cli/plugins.ts
import snowflakeWorkerCli from '@nocobase/app-plugin-snowflake-worker/cli';
import { defineCliPlugins, type AppCliPlugins } from '@nocobase/app-cli';

const cliPlugins: AppCliPlugins = defineCliPlugins([
  // ...các plugin CLI khác
  snowflakeWorkerCli,
]);

export default cliPlugins;
```

Để xem **Running instances** và giải phóng an toàn các khe bị kẹt trực tuyến tại **System settings › System › Cluster readiness**, hãy import thêm `@nocobase/app-plugin-snowflake-worker/client` trong `client/plugins.ts` và thêm `snowflakeWorker()` vào `defineClientPlugins([...])` (vẫn khởi động bình thường ngay cả khi không cài plugin cluster readiness).

Bước 3: Bật tường minh `mode: auto` trong `config.yml` tại thư mục gốc của ứng dụng (khi bỏ qua hoặc đặt `mode: manual`, chế độ thủ công của host vẫn giữ nguyên hiệu lực với chi phí cơ sở dữ liệu bằng 0; chuyển đổi chế độ cần khởi động lại):

```yaml
# config.yml (tại thư mục gốc của ứng dụng)
snowflake:
  mode: auto
  # Tùy chọn: giới hạn các khe được cấp phát trong tập con 1..32 số nguyên phân biệt thuộc 0..31 (mặc định toàn bộ 32 khe;
  # hữu ích khi chuyển đổi cuốn chiếu từ chế độ manual sang auto để tránh trùng ID đang dùng trên nút thủ công)
  workerIds: [0, 1, 2, 3, 4, 5, 6, 7]
  releasePolicy:
    # Chiến lược mặc định an toàn; chuyển sang heartbeat-timeout đòi hỏi khai báo tường minh timeoutSeconds (>= 86400)
    strategy: manual
```

### Bốn ranh giới vận hành và rủi ro trên production

1. **Yêu cầu cơ sở dữ liệu và phạm vi cấu hình**: cấp phát tự động hỗ trợ cơ sở dữ liệu quan hệ dùng chung mặc định (không giới hạn ở PostgreSQL hay MySQL), tự động chuẩn bị bảng điều phối khi khởi động và xin cấp phát worker ID trước khi chạy migration cùng seed. Trên **SQLite**, ngay cả khi đặt `mode: auto`, hệ thống tự động rơi về chế độ thủ công của host và ghi cảnh báo. Chế độ tự động ngoài SQLite luôn dùng `epoch` chuẩn và bỏ qua `workerId`, `epoch` cùng `SNOWFLAKE_WORKER_ID`.
2. **Chẩn đoán heartbeat tách biệt khỏi quá trình sinh ID cục bộ**: mỗi instance gửi heartbeat mỗi `30` giây qua một pool kết nối đơn chuyên biệt (giãn cách theo hàm mũ tối đa lên `300` giây khi gặp lỗi) và chạy lượt quét thu hồi khoảng mỗi `5` phút. Sự cố cơ sở dữ liệu thoáng qua hoặc hết thời gian chờ chỉ ghi cảnh báo chẩn đoán và **không bao giờ chặn hay ngắt quãng** việc sinh ID cục bộ trên nút đã nắm giữ khe.
3. **Giải phóng êm, thời gian chờ nguội (cooldown) và rủi ro chính sách giải phóng**:
   - Khi tắt ứng dụng êm (graceful shutdown), instance trước hết vô hiệu hóa vĩnh viễn và đồng bộ việc sinh ID cục bộ, rồi mới trả khe. **Cả giải phóng êm lẫn giải phóng thủ công đều mặc định không cộng thêm cooldown (`0` giây)**, chỉ đẩy ranh giới tái sử dụng của khe lên giây lớn nhất mà tiến trình đó từng sinh để tránh tái sử dụng trong cùng một giây.
   - Chiến lược mặc định `strategy: manual` không bao giờ tự thu hồi khe từ các instance dừng đột ngột. `strategy: heartbeat-timeout` yêu cầu khai báo tường minh `timeoutSeconds` (`86400..2147483647` giây, tối thiểu 24 giờ) và gắn kèm thời gian chờ nguội cố định `60` giây khi thu hồi do hết hạn (nếu cạn khe lúc khởi động, hệ thống cũng chạy lượt quét bù trừ theo chính sách đã lưu của từng khe). Chính sách được lưu trên từng bản ghi cấp phát khe, nên **thay đổi `releasePolicy` chỉ áp dụng cho các khe mới cấp phát** và không thu hồi ngược các khe đang nắm giữ trước đó. Hơn nữa, **cả thu hồi theo hết hạn lẫn cooldown đều không phải cơ chế fencing**: nếu một tiến trình cũ mất liên lạc nhưng vẫn đang chạy và sinh ID, việc cấp lại cùng worker ID sẽ gây trùng ID. Hãy giữ chiến lược mặc định `manual` bất cứ khi nào cần độ an toàn nghiêm ngặt.
4. **Yêu cầu đồng bộ đồng hồ cục bộ của máy chủ**: cấp phát khe, kiểm tra cooldown và đánh giá quá hạn đều dựa trên **đồng hồ cục bộ của các nút ứng dụng và nút chạy CLI** (không dùng thời gian của cơ sở dữ liệu), đồng thời chủ sở hữu mới sẽ kiểm tra ở mỗi lần sinh ID xem đồng hồ cục bộ có lớn hơn hẳn ranh giới tái sử dụng kế thừa hay không. Hãy bật đồng bộ đồng hồ NTP trên mọi nút ứng dụng và máy vận hành.

### Gỡ lỗi vận hành, lệnh CLI và HTTP endpoint

Khi phát hiện một instance bị mất liên lạc, hãy dùng 4 lệnh CLI đăng ký trong `cli/plugins.ts` để kiểm tra ngoại tuyến và giải phóng an toàn (các lệnh quản trị không khởi chạy ứng dụng và không chiếm khe; `list`, `inspect` và `release` không tự tạo bảng, nên hãy chạy `prepare` trước nếu ứng dụng chưa từng khởi động ở chế độ `mode: auto`; các khe có heartbeat trong vòng 120 giây gần nhất bị từ chối và không cho phép chiếm đoạt cưỡng bức):

```sh
pnpm nocobase snowflake-worker prepare --json             # Tự tạo ở lần đầu khởi động mode: auto; chạy trước nếu thiết lập ngoại tuyến
pnpm nocobase snowflake-worker list --status suspect --json
pnpm nocobase snowflake-worker inspect 7 --json
# Sau khi xác nhận tiến trình cũ đã dừng hẳn và sẽ không tự khởi động lại, hãy xem trước rồi mới truyền --apply (tùy chọn --cooldown-seconds)
pnpm nocobase snowflake-worker release 7 --expect-owner '<owner>' --confirmed-stopped --reason 'Pod terminated' --json
pnpm nocobase snowflake-worker release 7 --expect-owner '<owner>' --confirmed-stopped --reason 'Pod terminated' --apply --json
```

`@nocobase/app-plugin-snowflake-worker/server` (và `@nocobase/app-plugin-snowflake-worker/server/tokens`) xuất `snowflakeWorkerStoreToken`, đồng thời plugin cung cấp 3 HTTP endpoint có thể eject (tất cả phản hồi đều mang `Cache-Control: no-store` và chấp nhận API key có đủ quyền yêu cầu):

| HTTP endpoint | `operationId` | Quyền và hành vi |
| --- | --- | --- |
| `GET /api/snowflakeWorker/workers` | `snowflakeWorkerListWorkers` | `resource:cluster.readiness` `read`; trả về các khe đang chiếm giữ và đang trong thời gian chờ nguội (không gồm khe trống; tổng sức chứa là `capacity: 32`); ở chế độ thủ công hoặc trên SQLite trả về `workerId` cố định cùng danh sách rỗng |
| `GET /api/snowflakeWorker/workers/:workerId` | `snowflakeWorkerGetWorker` | `resource:cluster.readiness` `read` (chỉ ở chế độ auto ngoài SQLite); kiểm tra trạng thái của một khe cùng 20 bản ghi kiểm toán giải phóng gần nhất |
| `POST /api/snowflakeWorker/workers/:workerId/release` | `snowflakeWorkerReleaseWorker` | Yêu cầu đồng thời `resource:cluster.readiness` `read` và `resource:snowflakeWorker` `release` (rủi ro cao); `apply: false` chỉ xem trước, còn `apply: true` bắt buộc có header `Idempotency-Key` (đúng định dạng `<dấu thời gian ms 13 chữ số>.<UUIDv4>`, dùng lại cùng khóa và body khi thử lại), `expectOwner`, `confirmedStopped: true` và `reason` (tùy chọn `cooldownSeconds`) |

## Cài đặt tùy chỉnh và kiểm thử đơn vị

Để thay thế thuật toán Snowflake mặc định hoặc tích hợp dịch vụ cấp phát dải ID bên ngoài, hãy đăng ký một cài đặt duy nhất cho `idGeneratorImplementationToken` (từ `@nocobase/app-server/id-generator`, triển khai `IdGeneratorImplementation`, mở rộng `IdGeneratorService` với `initialize(): Promise<void>`) trong `ServiceProvider.register()` của plugin tùy chỉnh:

- `IdGeneratorProvider.boot()` tự động `await` hàm `initialize()` của cài đặt; đăng ký nhiều cài đặt sẽ ném lỗi trực tiếp theo quy tắc container.
- Host không cung cấp hook dọn dẹp cho phần mở rộng, nên plugin phải **vô hiệu hóa đồng bộ quá trình sinh ID trước khi giải phóng tài nguyên bất đồng bộ** trong `shutdown()` của riêng mình. Cả lỗi khởi tạo lẫn khi tắt đều không bao giờ âm thầm rơi về bộ sinh thủ công mặc định.

Kiểm thử đơn vị có thể khởi tạo trực tiếp `SnowflakeIdGenerator` kèm hàm `clock` tiêm vào để xác minh số nguyên an toàn, khứ hồi phân tích `parse()`, từ chối `workerId` không hợp lệ và bảo vệ khi đồng hồ bị lùi:

```ts
import { describe, expect, it } from 'vitest';
import {
  SNOWFLAKE_EPOCH_SECONDS,
  SnowflakeIdGenerator,
} from '@nocobase/snowflake';

describe('snowflake id generator', () => {
  it('generates JS-safe IDs, parses parts, and rejects invalid inputs', () => {
    let now = (SNOWFLAKE_EPOCH_SECONDS + 100) * 1_000;
    const gen = new SnowflakeIdGenerator({
      workerId: 7,
      clock: () => now,
    });

    const id = gen.generate();
    expect(Number.isSafeInteger(id)).toBe(true);
    expect(gen.parse(id)).toEqual({
      id,
      timestamp: SNOWFLAKE_EPOCH_SECONDS + 100,
      workerId: 7,
      sequence: 0,
    });

    // Từ chối workerId ngoài phạm vi và tình huống lùi đồng hồ
    expect(() => new SnowflakeIdGenerator({ workerId: 32 })).toThrow();
    now -= 1_000;
    expect(() => gen.generate()).toThrow('clock moved backwards');
  });
});
```

## Tài liệu liên quan

- [Database migrations](../database/migrations.md): tái sử dụng `idGeneratorToken` qua container giới hạn trong migration và cập nhật bù dữ liệu
- [Cấu hình](configuration.md): cấu hình chỉ đọc pha khởi động (`bootstrap: true`), `config.yml` và ánh xạ biến môi trường
- [Dịch vụ và container](services-and-container.md): các giai đoạn vòng đời `ServiceProvider`, đăng ký và resolve token trong container
- [Service tokens](../../reference/service-tokens.md): tra cứu nhanh đường dẫn import cho các service token cốt lõi và plugin
- [Tổng quan triển khai cụm](../../../manual/operations/cluster/overview.md): trang kiểm tra sẵn sàng cụm bản Enterprise và chẩn đoán các instance đang chạy
- [Cụm PM2 và Docker Compose](../../../manual/operations/cluster/pm2-and-docker.md): gán `workerId` cho nhiều bản sao và thực hành triển khai cuốn chiếu
