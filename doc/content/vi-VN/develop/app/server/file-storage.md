---
title: Lưu trữ tệp
metaDescription: "Sử dụng @nocobase/drive (ổ đĩa cục bộ, S3 và Alibaba Cloud OSS) và @nocobase/app-plugin-file (bảng tệp nghiệp vụ, tải lên theo luồng, tải xuống riêng tư, dọn dẹp khi rollback giao dịch và cấu hình production) trên server NocoBase 3."
---

NocoBase 3 chia lưu trữ tệp thành hai tầng. Tầng thấp hơn, `@nocobase/drive` (cùng `@nocobase/app-server/drive`), trừu tượng hóa sự khác biệt giữa hệ thống tệp cục bộ, lưu trữ đối tượng tương thích S3 và Alibaba Cloud OSS, cung cấp singleton `driveManagerToken` trong container. Xây dựng phía trên nó, plugin tích hợp sẵn `@nocobase/app-plugin-file` cung cấp Repository cho bảng tệp nghiệp vụ, các route tải lên theo luồng (streaming upload) và tải nội dung, giới hạn tải lên theo từng ổ đĩa và cơ chế dọn dẹp khi rollback giao dịch.

Bản mẫu mặc định đã đăng ký sẵn `DriveProvider` trong `server/app.ts`, cấu hình sẵn ổ đĩa cục bộ riêng tư `local` (trỏ tới `paths.storage()`) trong `server/config/drive.ts` và đăng ký `@nocobase/app-plugin-file/server` trong `server/plugins.ts`. **Khi phát triển cục bộ, bạn có thể đọc ghi đối tượng hoặc gắn endpoint tệp đính kèm nghiệp vụ ngay mà không cần cấu hình thêm.**

> [!TIP]
> Để thêm, chỉnh sửa và kiểm tra ổ đĩa cũng như xem thống kê sử dụng trên giao diện quản trị, hãy xem [Lưu trữ tệp](../../../manual/foundation/file-storage.md) trong tài liệu hướng dẫn sử dụng. Để lựa chọn giữa cột nhị phân nhỏ và bảng tệp chuyên dụng, hãy xem [Collections và trường dữ liệu](../database/collections.md). Về yêu cầu lưu trữ dùng chung khi triển khai nhiều instance, hãy xem [Triển khai](../deployment.md).

## Vai trò và cách chọn tầng phù hợp

| Khía cạnh | Tầng driver thấp hơn (`@nocobase/drive`) | Tầng tệp nghiệp vụ (`@nocobase/app-plugin-file`) |
| --- | --- | --- |
| Phù hợp nhất cho | Đọc ghi đối tượng thô không cần bảng tệp riêng, như xuất báo cáo tạm hoặc tạo artifact build | Tệp đính kèm nghiệp vụ, ảnh đại diện, hóa đơn, hợp đồng cần bảng siêu dữ liệu, tải lên qua HTTP và xem trước trên frontend |
| Điểm vào cốt lõi | `driveManagerToken` | `serverFileRepositoryManagerToken`, `defineFileRepositoryApiRoutes` |
| Siêu dữ liệu và route | Không ghi bản ghi cơ sở dữ liệu và không mở route HTTP | Duy trì bảng tệp độc lập theo từng miền nghiệp vụ và tự động sinh các route tải lên, truy vấn và tải nội dung |
| Giới hạn và tính nhất quán | Cung cấp `getUploadLimit(disk)` để tra cứu giới hạn; ghi trực tiếp không chạy bộ kiểm soát kích thước HTTP | Kiểm soát kích thước và số lượng multipart theo luồng, bù trừ khi tải lên thất bại và dọn dẹp qua `afterRollback` trong giao dịch |

## Bắt đầu nhanh

### Kịch bản 1: đọc và ghi đối tượng thô trực tiếp (`@nocobase/drive`)

Khi bạn chỉ cần đọc và ghi tệp thô mà không cần bảng siêu dữ liệu, hãy resolve `driveManagerToken` từ container và gọi `drive.use(diskName?)` để lấy một thực thể ổ đĩa:

```ts
// server/services/export-report.ts
import type { Application } from '@nocobase/app-server/application';
import { driveManagerToken } from '@nocobase/app-server/drive';

export async function saveDailyReport(
  app: Application,
  reportDate: string,
  csvContent: string,
): Promise<Uint8Array> {
  const drive = app.container.resolve(driveManagerToken);
  const disk = drive.use(); // Dùng drive.default khi bỏ qua (local trong bản mẫu mặc định)
  const key = `reports/${reportDate}.csv`;

  await disk.put(key, csvContent, { contentType: 'text/csv; charset=utf-8' });
  return disk.getBytes(key);
}
```

- **Khóa đối tượng phải là đường dẫn tương đối tính từ gốc ổ đĩa**: truyền đường dẫn tương đối như `reports/2026-09-10.csv`, tuyệt đối không dùng đường dẫn tuyệt đối của hệ điều hành, URL đầy đủ hay đường dẫn đã mã hóa URL trước.
- **Tái sử dụng singleton và đi qua ngoài plugin tệp**: `drive.use(name)` tạo thực thể driver ở lần sử dụng đầu tiên và lưu cache cho đến khi cấu hình của ổ đĩa đó thay đổi. Lượt ghi trực tiếp không tạo bản ghi siêu dữ liệu tệp và cũng không áp dụng giới hạn tải lên của plugin tệp.
- **Ổ đĩa có thể thay đổi trong khi ứng dụng đang chạy**: Hãy gọi `drive.use()` cho từng thao tác, không lưu giữ thực thể ổ đĩa hay tên ổ đĩa mặc định trong trường của service. Lưu tên ổ đĩa cùng khóa đối tượng khi ghi tệp, và dùng `useRecorded()` để mở đúng ổ đĩa đã ghi nhận khi đọc. Nếu một instance khác vừa thêm ổ đĩa đó, `useRecorded()` sẽ tải lại cấu hình một lần trước. Không gọi phương thức này bên trong giao dịch cơ sở dữ liệu.

```ts
const name = app.config.get<AppDriveConfig>('drive')!.default;
await drive.use(name).put(key, content);
// Lưu { disk: name, key } cùng bản ghi nghiệp vụ của bạn

const disk = await drive.useRecorded(record.disk);
const stream = await disk.getStream(record.key);
```

### Kịch bản 2: tải lên và tải xuống tệp đính kèm nghiệp vụ (`@nocobase/app-plugin-file`)

`@nocobase/app-plugin-file` duy trì một bảng tệp chuyên dụng cho từng miền nghiệp vụ thay vì trộn lẫn toàn bộ tệp đính kèm của hệ thống vào một bảng toàn cục duy nhất. Chỉ cần hai bước để hoàn thiện trọn vẹn luồng xử lý:

#### Bước 1: tạo migration cho bảng tệp nghiệp vụ

Tạo một migration dưới `database/main/migrations/` khai báo tường minh 9 cột tiêu chuẩn và bổ sung chỉ mục khi cần:

```ts
// database/main/migrations/202609100001_create_order_attachments.ts
import { defineMigration, type MigrationDefinition } from '@nocobase/db';

const migration: MigrationDefinition = defineMigration({
  name: '202609100001_create_order_attachments',
  async up({ builder }) {
    await builder.createCollection('orderAttachments', (collection) => {
      collection.uuid('id').primary().notNull();
      collection.string('disk', { length: 255 }).notNull();
      collection.string('key', { length: 512 }).notNull();
      collection.text('filename').notNull();
      collection.string('ext', { length: 32 }).notNull();
      collection.string('mimeType', { length: 255 }).notNull();
      collection.bigInt('size').notNull();
      collection.datetime('createdAt').notNull();
      collection.datetime('updatedAt').notNull();

      collection.index(['disk']);
      collection.index(['disk', 'key']);
    });
  },
  async down({ builder }) {
    await builder.dropCollection('orderAttachments');
  },
});

export default migration;
```

- **Không import `FILE_COLUMNS` trong migration**: migration là ảnh chụp lịch sử và phải khai báo tường minh từng cột. Khi truy vấn lúc chạy cần toàn bộ tập cột tệp, hãy import `FILE_COLUMNS` từ `@nocobase/app-plugin-file/server` (chẳng hạn `select: (s) => s.fields(...FILE_COLUMNS)`). `contentUrl` được tính động khi trả về phản hồi và không bao giờ được lưu xuống cơ sở dữ liệu.
- **Các cột nghiệp vụ bổ sung phải cho phép `null` hoặc có giá trị mặc định**: các endpoint tải lên không nhận trường nghiệp vụ từ client. Trong luồng biểu mẫu, hãy tải tệp lên trước để lấy `id` tệp, sau đó liên kết với bản ghi nghiệp vụ trong yêu cầu lưu biểu mẫu.

#### Bước 2: khai báo và gắn các route tệp đính kèm có bảo vệ

Sử dụng `defineFileRepositoryApiRoutes()` để sinh các route siêu dữ liệu, tải lên theo luồng và tải nội dung, sau đó gắn lớp bảo vệ xác thực lên đúng các đường dẫn được mở:

```ts
// server/routes/order-attachments.ts
import type { Application } from '@nocobase/app-server/application';
import {
  defineApiRoutes,
  defineRootRoutes,
  type AppRouteContribution,
} from '@nocobase/app-server/router';
import { authenticationToken } from '@nocobase/app-plugin-authentication/server';
import {
  defineFileRepositoryApiRoutes,
  type FileRepositoryApiActions,
} from '@nocobase/app-plugin-file/server';
import { Hono } from 'hono';

const attachmentActions: FileRepositoryApiActions = {
  findMany: { maxLimit: 100 },
  findOne: {},
  deleteOne: {},
  uploadOne: {},
  uploadMany: { maxFiles: 10 },
};

const generatedRoutes = defineFileRepositoryApiRoutes({
  repositories: [
    {
      name: 'orderAttachments',
      collection: 'orderAttachments',
      disk: 'local',
      storagePrefix: 'orders/attachments',
      accessPath: '/uploads/order-attachments',
      accessMode: 'stream',
      policy: {
        read: {
          scope: true,
          fields: [
            'id',
            'filename',
            'ext',
            'mimeType',
            'size',
            'createdAt',
            'updatedAt',
          ],
        },
        // Bỏ qua fields ở create: từ chối siêu dữ liệu giả mạo từ client nhưng vẫn cho luồng tải lên ghi các cột tệp được quản lý
        create: { scope: true },
        update: false,
        delete: { scope: true },
      },
      actions: attachmentActions,
    },
  ],
});

const protectedApiRoutes = defineApiRoutes<Application>(async (app) => {
  const auth = app.container.resolve(authenticationToken);
  const router = new Hono();

  // Chỉ gắn guard trên đúng đường dẫn của các action được mở; tuyệt đối không dùng router.use('*', ...)
  for (const action of Object.keys(attachmentActions)) {
    router.use(`/orderAttachments/${action}`, auth.required());
  }
  for (const contribution of generatedRoutes) {
    if (contribution.scope === 'api') {
      router.route('/', await contribution.createRouter(app));
    }
  }
  return router;
});

// Khi tệp được chia sẻ cho các thành viên đã đăng nhập trong không gian làm việc, hãy bảo vệ tiền tố route nội dung;
// nếu cần phân quyền theo từng bản ghi, hãy bỏ qua phần này và dùng một endpoint tải xuống tùy chỉnh
const protectedContentRoutes = defineRootRoutes<Application>(async (app) => {
  const auth = app.container.resolve(authenticationToken);
  const router = new Hono();

  router.use('/uploads/order-attachments/*', auth.required());
  for (const contribution of generatedRoutes) {
    if (contribution.scope === 'root') {
      router.route('/', await contribution.createRouter(app));
    }
  }
  return router;
});

export const orderAttachmentRoutes: readonly AppRouteContribution<Application>[] =
  [protectedApiRoutes, protectedContentRoutes];
```

Sau khi trải `...orderAttachmentRoutes` vào `server/routes/index.ts`, các route đã sẵn sàng hoạt động:

- **Route tải lên và nội dung**: `POST /api/orderAttachments/uploadOne` và `uploadMany` nhận `multipart/form-data` (tên trường **bắt buộc là `file`**) và trả về HTTP `201` kèm `contentUrl` đã gắn tiền tố đường dẫn gốc. Nội dung tệp được phục vụ tại `GET /uploads/order-attachments/<uuid>.<ext>` (bỏ dấu chấm khi không có phần mở rộng; bỏ qua `accessPath` sẽ mặc định là `/uploads/<name>`, và trùng lặp tiền tố sẽ ném lỗi khi khởi động).
- **Tích hợp frontend và thành phần dựng sẵn**: ở phía client, resolve `clientFileRepositoryManagerToken` từ `@nocobase/app-plugin-file/client` để gọi `manager.repository('orderAttachments')`, và dùng `useFileUploadLimit(disk?)` để đọc giới hạn của ổ đĩa hiện hành. Bản mẫu mặc định cài sẵn các thành phần tải lên, danh sách và xem trước trong `client/extensions/nocobase-file-component-ui/` (hỗ trợ ảnh, PDF, văn bản thuần, Markdown, âm thanh/video và hiển thị DOCX / XLSX / PPTX cục bộ). Hãy giữ lại 7 trường hiển thị ở trên trong chính sách `read`; không cần để lộ `disk` và `key` ra client.

## Ba ranh giới phát triển cốt lõi

### Phân quyền tệp đính kèm riêng tư theo bản ghi nghiệp vụ

Các route sinh ra từ `defineFileRepositoryApiRoutes()` mặc định không gắn xác thực, và **`entry.policy` chỉ áp dụng cho `/api/<name>/<action>`, không áp dụng cho route nội dung `<accessPath>/:file`**.

- **Dùng chung giữa các thành viên đã đăng nhập**: gắn `auth.required()` lên `${accessPath}/*` trong đóng góp root route như ví dụ trên (tuyệt đối không dùng `router.use('*', ...)` vì sẽ chặn cả SPA và các route không liên quan).
- **Phân quyền theo bản ghi nghiệp vụ sở hữu (như hợp đồng hoặc hóa đơn)**: **không gắn các root content route sinh tự động** (chỉ xuất `protectedApiRoutes`). Thay vào đó, hãy triển khai một endpoint tải xuống tùy chỉnh: kiểm tra quyền sở hữu bản ghi theo chính sách dữ liệu nghiệp vụ trước, sau đó ưu tiên chuyển hướng `302` tới URL đám mây có chữ ký hiệu lực 5 phút qua `files.getDownloadUrl(record)`, và rơi về phát luồng (streaming) cho ổ đĩa cục bộ:

```ts
// Bên trong một API route tùy chỉnh được bảo vệ (đã gắn auth.required({ scopedKeys: true }) và authz.guard(ORDERS_VIEW))
const orderPolicy = await c.var.authz.policy(ORDERS_VIEW);
const order = await db
  .repository<{ id: string; invoiceFileId?: string | null }>('orders')
  .withPolicy(orderPolicy)
  .findOne({ filter: { id: orderId } });
if (!order || order.invoiceFileId !== fileId) {
  throw new ApiError({ status: 'NOT_FOUND', reason: 'ATTACHMENT_NOT_FOUND', domain: 'orders', message: 'Attachment not found.' });
}

const files = fileManager.repository('orderAttachments', {
  disk: 'local',
  storagePrefix: 'orders/attachments',
  accessPath: '/uploads/order-attachments',
  policy: { read: true, create: false, update: false, delete: false },
});
const record = await files.findOne({ filter: { id: fileId } });
const disk = record ? drive.use(record.disk) : undefined;
if (!record || !disk || !(await disk.exists(record.key))) {
  throw new ApiError({ status: 'NOT_FOUND', reason: 'ATTACHMENT_NOT_FOUND', domain: 'orders', message: 'Attachment not found.' });
}

c.header('Cache-Control', 'private, no-store');
const signedUrl = await files.getDownloadUrl(record);
if (signedUrl) {
  return c.redirect(signedUrl, 302);
}

const encodedName = encodeURIComponent(record.filename).replace(
  /['()*]/g,
  (ch) => `%${ch.charCodeAt(0).toString(16).toUpperCase()}`,
);
const stream = await disk.getStream(record.key);
c.header('Content-Type', record.mimeType || 'application/octet-stream');
c.header('Content-Length', String(record.size));
c.header('X-Content-Type-Options', 'nosniff');
c.header('Content-Security-Policy', "sandbox; default-src 'none'");
c.header('Content-Disposition', `attachment; filename*=UTF-8''${encodedName}`);
return c.body(Readable.toWeb(stream) as ReadableStream<Uint8Array>);
```

Các route nội dung dựng sẵn cũng đi kèm hai lớp gia cố bảo mật:

- **Chế độ `stream` so với `redirect`**: mặc định `accessMode: 'stream'` phát luồng tệp từ server kèm các header bảo mật. `accessMode: 'redirect'` chỉ chuyển hướng tới URL có chữ ký hiệu lực 5 phút đối với các ổ đĩa S3 / OSS có thể ép buộc `Content-Disposition: attachment`; ổ `fs` cục bộ và driver tùy chỉnh tự động rơi về chế độ phát luồng để tệp HTML / SVG tải lên không thể thực thi dưới nguồn gốc (origin) ứng dụng hoặc miền lưu trữ của bạn.
- **Kiểm tra nghiêm ngặt tiền tố và bản ghi**: `storagePrefix` mặc định là `'objects'` (truyền `''` để dùng gốc ổ đĩa) và phải là cấu hình tĩnh đáng tin cậy ở phía server; tuyệt đối không ghép từ tham số yêu cầu. Route nội dung chỉ phục vụ những bản ghi có `record.disk === entry.disk` và `record.key` khớp chính xác `<storagePrefix>/<id>.<ext>`.

### Ranh giới về dung lượng, số lượng và loại tệp tải lên

- **Giới hạn theo ổ đĩa và theo action**: khi chưa cấu hình, giới hạn mặc định cho mỗi tệp là **`20` MiB** (`drive.disks.<disk>.maxFileSizeMb`). `uploadOne.maxSize` / `uploadMany.maxSize` ở cấp action (tính bằng byte) có độ ưu tiên cao hơn, và `uploadMany.maxFiles` mặc định là `20`. Vượt quá giới hạn sẽ hủy luồng ngay lập tức và trả về `413 FILE_TOO_LARGE`, `413 BODY_TOO_LARGE` hoặc `400 TOO_MANY_FILES`. Lượt ghi trực tiếp ở phía server bỏ qua lớp bảo vệ HTTP, nên hãy gọi `assertFileUploadSize(file, drive.getUploadLimit(disk))` trước.
- **Chính sách ghi chạy trước khi đọc thân yêu cầu**: nếu `policy` là một hàm `(principal) => RepositoryPolicy` mà không xác định được chủ thể, hoặc `policy.create === false`, route sẽ trả về `403 PRINCIPAL_REQUIRED` / `403 WRITE_FORBIDDEN` trước khi đọc bất kỳ byte dữ liệu nào được tải lên. Luồng tải lên kế thừa `create.scope` và `create.defaults` (ví dụ tự động điền `ownerId`) và thay thế danh sách trường được phép ghi bằng `FILE_COLUMNS`.
- **Không tích hợp sẵn danh sách cho phép MIME hay quét virus**: plugin làm sạch tên tệp và kiểm tra cú pháp `MIME` (rơi về `application/octet-stream` nếu không hợp lệ), nhưng **không ép buộc danh sách cho phép MIME, không kiểm tra magic-byte và không quét virus**. Các endpoint giới hạn loại tệp cụ thể phải chủ động kiểm tra header tệp và phần mở rộng ngay tại đầu vào.
- **Đồng bộ giới hạn kích thước body ở reverse proxy**: sau khi tăng `maxFileSizeMb`, hãy nâng `client_max_body_size` trên Nginx / Ingress tương ứng (chừa thêm khoảng dư cho phần bao đóng multipart).

### Dọn dẹp khi rollback giao dịch tải lên và tệp mồ côi

Khi việc tải tệp lên và cập nhật bảng nghiệp vụ phải diễn ra trong cùng một giao dịch cơ sở dữ liệu, hãy truyền handle giao dịch **ngoài cùng** `tx` vào file repository:

```ts
// server/services/attach-order-invoice.ts
import type { Application } from '@nocobase/app-server/application';
import { driveManagerToken } from '@nocobase/app-server/drive';
import {
  assertFileUploadSize,
  serverFileRepositoryManagerToken,
} from '@nocobase/app-plugin-file/server';
import { databaseManagerToken } from '@nocobase/db';

export async function attachOrderInvoice(
  app: Application,
  orderId: string,
  file: File,
): Promise<string> {
  const db = app.container.resolve(databaseManagerToken);
  const drive = app.container.resolve(driveManagerToken);
  const fileManager = app.container.resolve(serverFileRepositoryManagerToken);

  assertFileUploadSize(file, drive.getUploadLimit('local'));

  return db.transaction(async (tx) => {
    const files = fileManager.repository('orderAttachments', {
      disk: 'local',
      storagePrefix: 'orders/attachments',
      accessPath: '/uploads/order-attachments',
      policy: { read: true, create: true, update: false, delete: false },
      transaction: tx,
    });

    // Nếu thao tác ghi DB sau đó kích hoạt rollback, afterRollback sẽ tự động xác minh và xóa đối tượng vừa tải lên
    const { record } = await files.uploadOne({ file });
    await tx.repository('orders').updateOne({
      filter: { id: orderId },
      values: { invoiceFileId: record.id },
    });
    return record.id;
  });
}
```

- **Rollback trong giao dịch so với bù trừ ngoài giao dịch**: luôn truyền `tx` ngoài cùng (không truyền savepoint lồng nhau, và không bắt lỗi tải lên rồi vẫn tiếp tục commit giao dịch bên ngoài). Nếu bước dọn dẹp khi rollback gặp lỗi, tầng giao dịch cơ sở dữ liệu sẽ bắt lỗi callback và ghi cảnh báo mà không che khuất lỗi rollback gốc. Ngược lại, **tải lên không nằm trong giao dịch** thực hiện xóa bù trừ đồng bộ khi thao tác ghi cơ sở dữ liệu thất bại, và ném `FileRepositoryError` (`FILE_CLEANUP_FAILED` / `FILE_COMMIT_UNCERTAIN`) nếu bước dọn dẹp hoặc xác minh commit gặp sự cố.
- **Xóa siêu dữ liệu không xóa đối tượng vật lý**: gọi `deleteOne` / `deleteMany` chỉ xóa dòng trong cơ sở dữ liệu mà vẫn giữ nguyên đối tượng vật lý bên dưới. Tương tự, người dùng tải tệp lên rồi hủy lưu biểu mẫu sẽ để lại tệp mồ côi; hãy xử lý dọn dẹp vật lý bằng một tác vụ định kỳ kèm khoảng thời gian lưu giữ.
- **Thay đổi `disk` hoặc `storagePrefix` không di chuyển các đối tượng hiện có**: cập nhật chỉ ảnh hưởng đến các tệp tải lên mới. Sau khi đổi `storagePrefix`, route nội dung mặc định sẽ không còn khớp các bản ghi mang tiền tố cũ, vì vậy hãy di chuyển đối tượng và cập nhật đồng thời giá trị `key` trên bản ghi.

## Cấu hình production và tích hợp vận hành

### Cấu hình lưu trữ tương thích S3 và Alibaba Cloud OSS

Bản mẫu mặc định sử dụng `defineDriveConfig()` trong `server/config/drive.ts` để khai báo ổ đĩa `local` được bảo vệ (đặt tại `paths.storage()`, có thể điều hướng qua `APP_STORAGE_DIR`) và tự động che ẩn các trường bí mật. Cả driver Amazon S3 (bao gồm các dịch vụ tương thích như MinIO, Cloudflare R2 và Tencent Cloud COS) lẫn driver gốc Alibaba Cloud OSS đều được tích hợp sẵn trong `@nocobase/drive`, không yêu cầu plugin lưu trữ thương mại.

> [!IMPORTANT]
> `drive.disks.*` **không có ánh xạ biến môi trường dựng sẵn dạng `DRIVE_*`, `S3_*` hay `OSS_*`, và `config.yml` tại thư mục gốc ứng dụng không tự động mở rộng `${VAR}`**. Các thay đổi trong `config.yml` hoặc `server/config/drive.ts` cần khởi động lại ứng dụng; các thay đổi lưu trong **System settings › File storage** có hiệu lực ngay lập tức. Trên production, hãy ưu tiên IAM Role hoặc ECS RAM Role; đặt khóa tĩnh trong tệp cấu hình triển khai được bảo vệ hoặc kho lưu trữ cấu hình mã hóa, tuyệt đối không commit vào hệ thống quản lý mã nguồn.

```yaml
# config.yml (tại thư mục gốc của ứng dụng)
drive:
  default: ordersS3
  disks:
    # local kế thừa từ server/config/drive.ts; chỉ ghi đè các trường cần thiết và tránh ghi đè location bằng đường dẫn tương đối
    local:
      maxFileSizeMb: 20

    # AWS S3 (bỏ qua credentials sẽ tự động dùng chuỗi xác thực mặc định của AWS SDK / IAM Role)
    ordersS3:
      driver: s3
      bucket: acme-orders-attachments
      region: us-east-1
      visibility: private
      supportsACL: false
      maxFileSizeMb: 50
      # Bổ sung khi cần cho các dịch vụ tương thích S3 như MinIO, Cloudflare R2 hoặc Tencent Cloud COS:
      # endpoint: https://s3.example.com
      # forcePathStyle: true
      # credentials:
      #   accessKeyId: your-access-key-id
      #   secretAccessKey: your-secret-access-key

    # Alibaba Cloud OSS gốc (khuyến nghị ECS RAM Role, hoặc chỉ dùng khóa tĩnh)
    ordersOss:
      driver: oss
      region: oss-cn-hangzhou
      bucket: acme-orders-cn
      internal: false
      visibility: private
      supportsACL: false
      timeout: 600000
      maxFileSizeMb: 50
      credentials:
        provider: aliyun-ecs-ram-role
        # roleName: your-ecs-ram-role
      # Chế độ khóa tĩnh (loại trừ hoàn toàn với provider; không được trộn lẫn):
      # credentials:
      #   accessKeyId: your-access-key-id
      #   accessKeySecret: your-access-key-secret
```

Các tùy chọn và lưu ý chính cho ba driver tích hợp sẵn:

| Driver | Trường bắt buộc | Thiết lập phổ biến và lưu ý |
| --- | --- | --- |
| `fs` | `location`, `visibility` | `url` chỉ dùng để dựng liên kết công khai cho `getUrl()`; nó không gắn cơ chế phục vụ tệp tĩnh và không hỗ trợ `getSignedUrl()`. Ổ `fs` thêm trên trang cài đặt luôn dùng `storage/uploads/<name>` và không được chồng lấn thư mục của ổ đĩa khác; hãy cấu hình ổ đĩa gắn ngoài trong `config.yml` hoặc cấu hình mã nguồn. |
| `s3` | `bucket`, `region`, `visibility` | Các bucket đã tắt ACL ở mức đối tượng bắt buộc khai báo tường minh `supportsACL: false`. `cdnUrl` chỉ ảnh hưởng URL công khai và không thay đổi URL có chữ ký. Bỏ qua `credentials` sẽ rơi về chuỗi xác thực mặc định của AWS SDK / IAM Role. |
| `oss` | `region`, `bucket`, `visibility`, `credentials` | `region` phải theo định dạng `oss-<region>`. `credentials` là bắt buộc và loại trừ hoàn toàn giữa `{ accessKeyId, accessKeySecret }` (chú ý tên trường) và `{ provider: 'aliyun-ecs-ram-role', roleName? }`. `domain` tùy chỉnh phải là origin `https://` không có path (được ưu tiên cao hơn `internal`). |

**Lưu ý cho cụm đa instance**: thư mục cục bộ bị cô lập giữa các container replica và các nút cụm. Cụm production cần dùng `s3`, `oss` hoặc ổ đĩa gắn chung, đồng thời rà soát xem các điểm khai báo tệp nghiệp vụ có còn gán cứng `disk: 'local'` hay không (cập nhật `drive.default` không ghi đè giá trị `disk` khai báo tường minh; hãy giữ lại khai báo ổ đĩa cũ cho đến khi hoàn tất di chuyển đối tượng lịch sử).

### Chủ đề nâng cao tùy chọn: đăng ký mục sử dụng, route quản trị và driver tùy chỉnh

- **Đăng ký bảng tệp tùy chỉnh trong System settings**: các bảng tệp được mở qua `defineFileRepositoryApiRoutes()` sẽ tự động đăng ký dưới **System settings › Data & files › File storage**. Chỉ đăng ký thủ công trong `ServiceProvider.boot()` khi một mô-đun nghiệp vụ tự quản lý bảng tệp riêng:

```ts
// Bên trong ServiceProvider.boot()
if (this.app.container.has(serverFileRepositoryManagerToken)) {
  this.app.container.resolve(serverFileRepositoryManagerToken).registerUsage({
    id: 'orders.invoices',
    title: 'Hóa đơn đơn hàng',
    collection: 'orderAttachments',
    disk: { default: true }, // Hỗ trợ { name: 'ordersS3' }, { default: true } hoặc { config: 'orders.disk' }
    download: 'authenticated', // 'authenticated' | 'public'
  });
}
```

Bảng tệp cần có trường `disk` lưu tên ổ đĩa và trường `size` tính bằng byte; nếu không, tệp của tính năng này sẽ không thể thống kê và mọi ổ đĩa được thêm trên trang cài đặt đều không thể xóa. Sau khi đăng ký, trang cài đặt sẽ không cho xóa ổ đĩa khi tính năng đó vẫn đang ghi vào ổ đĩa hoặc trên đó vẫn còn tệp. Nếu khóa đối tượng không nằm trong trường `key`, hãy khai báo bằng `objectKey: { field, prefix }`.

Nếu một cài đặt của plugin lưu tên ổ đĩa, hãy khai báo tham chiếu để ổ đĩa được chỉ định cũng không thể bị xóa. Đường dẫn trong `fields` là tương đối so với mục cấu hình: viết `disk` cho trường cấp cao nhất và `'artifacts.disk'` cho trường lồng nhau, không kèm tên mục cấu hình.

```ts
defineAppConfig({
  fields: { disk: { type: 'string', references: 'drive.disks' } },
  // ...
});
```

- **Tắt hoặc eject các route quản trị**: trang quản lý lưu trữ tích hợp sẵn (`/settings/file-storage`) cùng các endpoint xem, kiểm tra và thay đổi ổ đĩa được tự động đăng ký khi cả hai plugin xác thực và phân quyền đều đang bật (xem [Lưu trữ tệp](../../../manual/foundation/file-storage.md) trong tài liệu hướng dẫn sử dụng để biết chi tiết quyền và cách quản lý). Để tắt các endpoint này, hãy dùng `createFileServerPlugin({ storageManagementRoutes: false })` trong `server/plugins.ts`. Để tùy biến trang hoặc endpoint, chạy `pnpm nocobase plugin eject file`.
- **Lưu trữ tùy chỉnh**: Với một ổ đĩa duy nhất có cấu hình cố định trong mã nguồn, hãy truyền một hàm factory đồng bộ không tham số trả về `DriverContract` vào mục `disks` trong `server/config/drive.ts`; trang cài đặt sẽ hiển thị ổ đĩa này ở chế độ chỉ đọc. Để quản trị viên có thể thêm loại lưu trữ này ngay trên trang, hãy định nghĩa driver trong một plugin: khai báo cấu hình bằng `defineDriveDriverVariant()` và đưa vào `configVariants` của server plugin, rồi đăng ký driver trong `boot()` qua `driveDriversToken`, cả hai đều từ `@nocobase/app-server/drive`. Trang cài đặt sẽ tự dựng biểu mẫu từ `fields` của driver. Nếu cần biểu tượng hoặc biểu mẫu riêng, hãy đăng ký thêm qua `clientDriveDriversToken` từ `@nocobase/app-plugin-file/client`.

## Tài liệu liên quan

- Hướng dẫn quản trị ổ đĩa, theo dõi nơi sử dụng và kiểm tra kết nối trên giao diện: [Sổ tay › Lưu trữ tệp](../../../manual/foundation/file-storage.md)
- Bảo vệ route tải lên và tải xuống riêng tư bằng xác thực và phân quyền bản ghi: [Định tuyến](routes.md), [Phân quyền](authorization.md)
- Viết migration bảng tệp nghiệp vụ và dọn dẹp khi rollback giao dịch: [Migration cơ sở dữ liệu](../database/migrations.md), [Giao dịch](../database/transactions.md)
- Cấu hình `drive.disks.*`, ẩn thông tin mật và yêu cầu lưu trữ dùng chung đa instance: [Cấu hình](configuration.md), [Triển khai](../deployment.md)
