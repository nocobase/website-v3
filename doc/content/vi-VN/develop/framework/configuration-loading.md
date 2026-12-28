---
title: Tải cấu hình
metaDescription: "Hiểu kiến trúc cấu hình của NocoBase 3: hợp nhất phân tầng và các chế độ vận hành, khởi động hai pha và ràng buộc đọc sớm, cập nhật trực tuyến an toàn và lưu trữ mã hóa, đồng bộ đa instance, cô lập hai kênh trên trình duyệt cùng các điểm mở rộng kho lưu trữ và bộ thông báo tùy chỉnh."
---

Hệ thống cấu hình của NocoBase 3 gồm bốn lớp phối hợp với nhau: `@nocobase/config` (hợp nhất tầng lõi, tải nguồn và trừu tượng hóa kho lưu trữ), `@nocobase/app-server/config` (quy tắc khai báo, bộ máy đối chiếu, che giấu thông tin nhạy cảm và các điểm mở rộng), `@nocobase/app-plugin-config` (kho lưu trữ cơ sở dữ liệu mặc định và đồng bộ đa instance) và `@nocobase/app-client` (cô lập hai kênh trên trình duyệt).

> [!TIP]
> Trang này dành cho lập trình viên muốn hiểu cơ chế nội bộ hoặc xây dựng kho lưu trữ cấu hình và bộ chuyển đổi thông báo tùy chỉnh. Để khai báo cấu hình trong ứng dụng hoặc plugin, hãy xem [Cấu hình Server](../app/server/configuration.md) và [Mở rộng cấu hình](../plugins/extensions/configuration.md). Để xem vận hành lúc triển khai, hãy đọc [Cấu hình ứng dụng](../../manual/operations/configuration.md). Để xem các mục tích hợp sẵn, giới hạn dung lượng và mã lỗi, hãy đọc [Tham chiếu cấu hình](../reference/configuration.md).

## Mô hình phân tầng và các chế độ vận hành

Hệ thống cấu hình tách quy tắc trong mã nguồn, mức nền triển khai, lớp phủ lúc chạy và quyền tiếp quản của biến môi trường thành các tầng riêng biệt, trong đó khai báo trong mã định nghĩa sẵn ranh giới quyền cho từng đường dẫn ngay từ đầu (đội vận hành có thể siết chặt thêm bằng biến môi trường hoặc `config.locked`, nhưng không bao giờ được nới lỏng chúng):

::figure config-layers | Các tầng cấu hình và quyền sở hữu của NocoBase 3

### Ba mức quyền đường dẫn và hai chế độ vận hành

- **Ba mức quyền đường dẫn** (các thẻ bên trái trong sơ đồ):
  - **Bootstrap (`bootstrap: true`)**: các thiết lập nền tảng bắt buộc có trước khi kết nối cơ sở dữ liệu (`config`, `database`, `secrets`, `server`, `snowflake`); **luôn ở chế độ chỉ đọc**, chỉ cung cấp qua tệp triển khai hoặc biến môi trường;
  - **Tiêu chuẩn (mặc định chỉ đọc)**: các thiết lập triển khai thông thường không bao giờ đi vào kho lưu trữ lúc chạy;
  - **Writable (`writable`)**: các thiết lập mà quản trị viên có thể chỉnh sửa trực tuyến trên giao diện quản trị hoặc qua CLI và lưu bền vững vào kho lưu trữ lúc chạy.
- **Hai chế độ vận hành** (phần dưới của sơ đồ):
  - **Chế độ tách động/tĩnh (mặc định `config.store.type: database`)**: đội vận hành quản lý mức nền và cấu hình bootstrap qua `config.yml` cùng biến môi trường, còn các mục writable do quản trị viên chỉnh trực tuyến được lưu trong cơ sở dữ liệu và đồng bộ giữa các instance; đặt lại về mặc định hoặc chạy `unset` sẽ tự động quay về các tầng thấp hơn;
  - **Chế độ thuần tĩnh (`config.store.type: none`)**: tắt kho lưu trữ lúc chạy và chuyển toàn bộ trang cài đặt quản trị sang chỉ đọc, giữ mọi giá trị cấu hình trong tệp triển khai và biến môi trường (lý tưởng cho quy trình GitOps nghiêm ngặt).

### Thứ tự hợp nhất năm tầng và các quy tắc

Bên cạnh bốn tầng triển khai tiêu chuẩn thể hiện trên sơ đồ, framework còn cung cấp tầng thứ năm `runtime` trong tiến trình (`overrideRuntimeValues()`) dành riêng cho host nhúng và kiểm thử. Cả năm tầng hợp nhất theo độ ưu tiên từ thấp đến cao, tầng cao hơn ghi đè tầng thấp hơn:

| Tầng | Nguồn | Phạm vi |
| --- | --- | --- |
| **1. `defaults`** | `defineServerPlugin({ config })` của plugin và `server/config/*.ts` của host | Giá trị mặc định và quy tắc từ factory trong mã |
| **2. `deployment`** | `config.{yml,yaml,toml,json}`, `APP_CONFIG_FILE` và các nguồn `loadDeployment` tùy chỉnh | Mức nền triển khai tĩnh |
| **3. `store`** | Kho lưu trữ cấu hình lúc chạy (mặc định `database`, thay thế được bằng trung tâm cấu hình ngoài) | Các ghi đè writable được lưu trực tuyến |
| **4. `env`** | Biến môi trường được ánh xạ tường minh trong tùy chọn `env` của từng mục | Độ ưu tiên bền vững cao nhất; giao diện chuyển sang chỉ đọc khi bị tiếp quản |
| **5. `runtime`** | Giá trị trong bộ nhớ được tiêm qua `app.config.overrideRuntimeValues()` trước lúc khởi động | Chỉ có hiệu lực trong tiến trình hiện tại; không bao giờ ghi xuống đĩa |

Quá trình hợp nhất tuân theo ba quy tắc cốt lõi:

- **Đối tượng phẳng hợp nhất đệ quy; giá trị vô hướng và mảng thay thế toàn bộ**: ghi đè các khóa lồng nhau trong một đối tượng vẫn giữ nguyên các giá trị mặc định đồng cấp, trong khi ghi đè một mảng sẽ thay thế toàn bộ mảng đó.
- **Biến môi trường chỉ áp dụng khi được ánh xạ tường minh**: chỉ những biến khai báo trong bản đồ `env` của một mục mới được đọc; `${VAR}` bên trong tệp YAML, TOML hoặc JSON luôn được xử lý như chuỗi nguyên văn mà không tự nội suy (`config check` sẽ phát cảnh báo).
- **Tự động dò tệp cấu hình và `.env`**: ở chế độ độc lập, biến môi trường tự động tải theo thứ tự `.env < .env.local < process.env` (có mở rộng `${VAR}` nội bộ trong `.env`), và tệp cấu hình được dò theo thứ tự `APP_CONFIG_FILE` hoặc `config.yml`, `config.yaml`, `config.toml`, `config.json`; host nhúng chỉ sử dụng `env` và các nguồn triển khai do host truyền vào tường minh.

## Khởi động hai pha và ranh giới đọc sớm

Vì kho cấu hình mặc định nằm trong cơ sở dữ liệu ứng dụng, việc tải cấu hình phối hợp với các rào chắn pha trong [Vòng đời khởi động](startup-lifecycle.md) qua hai pha:

1. **Pha 1 (trước cơ sở dữ liệu, sẵn sàng cấu hình bootstrap)**: tải tầng `deployment` và tự động đăng ký mục `bootstrap` là `config` → phân giải `config` của plugin (kể cả `replaces`), bản ghi đè `server/config` của host và `configVariants` → phân giải tầng `env` từ các ánh xạ tường minh → chạy kiểm tra bootstrap (chỉ lỗi thuộc mục `bootstrap` mới chặn khởi động) → chạy tất cả hook `ServiceProvider.register()`.
2. **Pha 2 (sau migration, gắn kho lưu trữ và đối chiếu đầy đủ)**: provider cơ sở dữ liệu chạy `boot()` trước và hoàn tất migration (đảm bảo các bảng `configEntries` / `configMeta` / `configNodes` tồn tại) → slot `afterFirst` gắn kho cấu hình lúc chạy, tải ảnh chụp (snapshot) đầy đủ và kiểm tra toàn diện → phát cảnh báo đọc sớm nếu `register()` đã đọc mục writable → boot toàn bộ các provider còn lại, lắp ráp route và hoàn tất kiểm tra đăng ký lắng nghe.

Lập trình viên sử dụng cấu hình cần nhớ hai giới hạn đỏ:

1. **Không bao giờ đọc các mục writable bên trong `ServiceProvider.register()`**: lúc này kho cơ sở dữ liệu chưa được gắn, nên đọc sớm sẽ lấy phải giá trị cũ thiếu các ghi đè trực tuyến và kích hoạt cảnh báo `CONFIG_READ_BEFORE_STORE` khi gắn kho; luôn đọc cấu hình writable trong `boot()` hoặc trong lúc xử lý yêu cầu.
2. **`liveMode` mặc định là `'read-on-use'`**: khi mã nghiệp vụ gọi `app.config.get()` theo nhu cầu, cập nhật trực tuyến tự động có hiệu lực mà không cần viết mã đăng ký lắng nghe. Chỉ khai báo `liveMode: 'subscribe'` — đăng ký trong `boot()` và hủy đăng ký trong `shutdown()` — khi một service giữ cache kết nối dài hạn, instance client hoặc bộ định thời trong bộ nhớ; bước kiểm tra lúc khởi động chỉ cảnh báo với các mục khai báo tường minh `'subscribe'` nhưng thiếu listener đăng ký.

## Cập nhật trực tuyến, bảo mật kho lưu trữ và đồng bộ đa instance

### Quy trình đối chiếu ba bước và bảo vệ chống sập

Mọi lượt ghi lúc chạy và tải lại từ xa đều đi qua hàng đợi tuần tự theo đường ống nguyên tử **Compose → Diff → Reconcile**:

1. **Compose (dựng góc nhìn ứng viên)**: hợp nhất cả năm tầng thành một góc nhìn ứng viên. Nếu kho lưu trữ chứa đường dẫn cũ đã bỏ hoặc mục không thể giải mã do thay đổi khóa, bộ máy không bao giờ chặn khởi động; nó ghi log `CONFIG_STORE_ORPHAN` / `CONFIG_STORE_UNSEALABLE` và tự hạ cấp an toàn về tầng dưới.
2. **Diff (phân nhóm theo chính sách áp dụng)**: phân loại thay đổi dựa theo quy tắc `apply` của từng đường dẫn thành `applied` có hiệu lực ngay, `pendingRestart` chờ khởi động lại node và `pendingRestartAll` chờ khởi động lại toàn cụm (đường dẫn `bootstrap`, biến môi trường lệch sau khi khởi động hoặc chuyển đổi cấu trúc giữa đối tượng và giá trị vô hướng luôn bị ép vào diện chờ khởi động lại).
3. **Reconcile (hoán đổi nguyên tử và thông báo)**: hoán đổi nguyên tử ảnh chụp đang hoạt động và chỉ kích hoạt listener `subscribe()` cho các namespace có thay đổi (listener bị cấm gọi lại `update()` hoặc `reload()` theo kiểu tái nhập để tránh bế tắc).

Hai cơ chế bảo vệ giữ cho instance đang chạy an toàn trước các chỉnh sửa trực tuyến bị lỗi:

- **Kiểm tra kép trạng thái chuyển tiếp**: trước khi xác nhận ghi, bộ máy không chỉ kiểm tra góc nhìn đích cuối cùng mà còn kiểm tra trạng thái chuyển tiếp kết hợp các sửa đổi `live` áp dụng ngay với các giá trị `restart` cũ chưa khởi động lại, ngăn chặn các trạng thái áp dụng nửa vời không hợp lệ.
- **Cô lập các mục động bị hỏng**: khi một nhóm mục có tên bật `dynamicEntries.isolated: true` (như nhiều bộ xác thực hoặc bộ gửi mail), lỗi kiểm tra trên một bản ghi vốn đã hỏng sẽ hạ mức xuống cảnh báo để không chặn việc khởi động hay sửa các mục khỏe mạnh khác, trong khi mọi lượt ghi mới không hợp lệ vẫn bị từ chối nghiêm ngặt.

### Tự động che giấu dữ liệu nhạy cảm và lưu trữ mã hóa

- **Che giấu theo chiều sâu (defense-in-depth redaction)**: xuyên suốt phản hồi API, đầu ra CLI và thông báo lỗi kiểm tra, hệ thống tự động che giấu ba nhóm dữ liệu nhạy cảm — trường được đánh dấu tường minh `secret: true`, đường dẫn khớp tên nhạy cảm (như `password`, `secret`, `token`, `apiKey`, có miễn trừ tự động cho `publicKey`, `*Tokens` và đường dẫn đánh dấu tường minh `secret: false`), cùng thông tin xác thực trong chuỗi kết nối cơ sở dữ liệu / URL — đồng thời lọc sạch giá trị nhạy cảm khỏi thông báo lỗi của bộ kiểm tra.
- **Mã hóa cơ sở dữ liệu và khóa lạc quan**: `@nocobase/app-plugin-config` lưu bền vững cấu hình lúc chạy trên ba bảng nội bộ:

| Bảng | Vai trò |
| --- | --- |
| `configEntries` | Lưu các ghi đè lá theo đường dẫn phân tách bằng dấu chấm (văn bản thuần trong `value`, bản mã hóa trong `sealedValue`) kèm người cập nhật |
| `configMeta` | Một dòng duy nhất duy trì số phiên bản `revision` tăng đơn điệu toàn cục, được khóa dòng trong giao dịch để tuần tự hóa thao tác ghi |
| `configNodes` | Theo dõi nhịp tim đa instance, `storeRevision` đã áp dụng, mã băm cấu hình tĩnh và các mục đang chờ khởi động lại |

Trước khi đi vào cơ sở dữ liệu, các đường dẫn nhạy cảm được mã hóa bằng khóa chính ứng dụng (`secrets.keys`) với thuật toán **AES-256-GCM gắn chặt vào toàn bộ đường dẫn cấu hình**, ngăn việc cấy ghép bản mã giữa các đường dẫn khác nhau. Mọi thao tác ghi đều đòi hỏi khóa lạc quan `expectedRevision`, trả về `CONFIG_REVISION_CONFLICT` khi có xung đột ghi đồng thời. Xem [Tham chiếu cấu hình](../reference/configuration.md) để biết giới hạn dung lượng cứng và danh sách mã lỗi đầy đủ.

### Đồng bộ đa instance và điều phối khởi động lại

- **Phát sóng gọn nhẹ kèm thăm dò dự phòng**: sau khi ghi xong, một node chỉ phát sự kiện gọn nhẹ `{ revision, nodeId }` qua bộ thông báo (**không đính kèm giá trị cấu hình**), nhắc các node đồng đẳng gọi `reload()` để lấy ảnh chụp mới nhất. Mặc định, bộ thông báo cục bộ tích hợp `inProcess` đi kèm cơ chế thăm dò dự phòng mỗi 30 giây (`config.sync.pollIntervalMs`); môi trường cụm có thể cắm thêm bộ chuyển đổi thông báo dùng chung để lan truyền trong vài giây.
- **Phát hiện độ lệch và điều phối khởi động lại**: các node định kỳ gửi nhịp tim cùng mã băm `deployment` / `env` (loại trừ định danh riêng của node) để đội vận hành phát hiện ngay sự sai lệch tệp tĩnh hoặc biến môi trường qua `pnpm nocobase config status`. Khi có gắn bộ điều phối khởi động lại, `app.config.requestRestart({ scope: 'auto' })` tự động chọn giữa khởi động lại cuốn chiếu và khởi động lại toàn bộ dựa trên trạng thái các node trực tuyến.

## Cô lập trình duyệt và các điểm mở rộng tùy chỉnh

### Tiêm cấu hình runtime vào trình duyệt và cô lập hai kênh

Khi phục vụ HTML đầu vào SPA, server ghi cấu hình runtime đã thoát ký tự chống XSS vào thẻ `<script id="nocobase-runtime-config" type="application/json">` (không bao giờ gắn đối tượng toàn cục lên `window`), được cô lập nghiêm ngặt thành hai kênh:

- **Kênh `config` (cấu hình shell)**: chứa các ghi đè bố cục và giao diện từ `server/config/client.ts` cùng `app.basePath` và `api.baseURL` dẫn xuất lúc chạy — cho phép **đúng một bản build `dist/` triển khai dưới bất kỳ `APP_BASE_PATH` nào mà không cần build lại**. Trên trình duyệt, `app.config.get()` hợp nhất `cấu hình client của plugin < client/config/ của host < client.* từ server` (có an toàn kiểu `ClientAppConfig`).
- **Kênh `public` (danh sách công khai cho phép từ server)**: chỉ chứa các đường dẫn an toàn được cho phép tường minh bằng `public: true` trên trường phía server (hoặc danh sách `public` cấp cao nhất), cùng `i18n.defaultLocale`, `app.displayName` và `app.version`; loại trừ lẫn nhau với `secret: true` cả lúc biên dịch lẫn lúc chạy. Trình duyệt chỉ có thể đọc các giá trị này qua `app.config.public.get(path, defaultValue?)`; truy vấn nhầm đường dẫn công khai qua `app.config.get()` sẽ ném lỗi ngay ở chế độ phát triển.

Xem [Cấu hình Client](../app/client/configuration.md) để biết định dạng JSON được tiêm đầy đủ và cách dùng trên frontend.

### Kho lưu trữ, bộ thông báo và bộ điều phối khởi động lại tùy chỉnh

Khi tích hợp trung tâm cấu hình bên ngoài (như Nacos hoặc Consul) hoặc bộ điều phối khởi động lại của nền tảng hạ tầng, các quy tắc tầng trên, cơ chế che giấu và bộ máy đối chiếu không cần thay đổi — bạn chỉ cần đăng ký phần cài đặt của mình trong `ServiceProvider.register()` của plugin server thông qua các container token sau:

| Container token | Vai trò mở rộng | Khóa cấu hình tương ứng |
| --- | --- | --- |
| `configStoreRegistryToken` | Đăng ký factory backend `ConfigStore` tùy chỉnh (`read` / `write` / `supportsSecrets` / `shutdown`) | `config.store.type` |
| `configNotifierRegistryToken` | Đăng ký bộ chuyển đổi thông báo thay đổi xuyên instance (khai báo `{ sharing: 'shared' }`) | `config.notifier.adapter` |
| `restartOrchestratorToken` | Tích hợp trình quản lý tiến trình hoặc điều phối khởi động lại Kubernetes | Được gọi bởi `app.config.requestRestart()` |
| `configNodeStatusReaderToken` | Tự động liên kết song hành với kho lưu trữ đang hoạt động cho truy vấn `config status` ngoại tuyến | Đi theo `config.store.type` |

Khung mã tối thiểu để đăng ký kho lưu trữ tùy chỉnh và bộ thông báo dùng chung:

```ts
import {
  configNotifierRegistryToken,
  configStoreRegistryToken,
} from '@nocobase/app-server/config';
import { ServiceProvider } from '@nocobase/service-provider';

export class ExternalConfigProvider extends ServiceProvider {
  override register(): void {
    this.app.container.resolve(configStoreRegistryToken).register(
      'nacos',
      ({ settings }) => createNacosStore(settings.store), // Triển khai ConfigStore
      { requiresDatabase: false },
    );

    this.app.container.resolve(configNotifierRegistryToken).register(
      'nacos',
      ({ namespace, config }) => createNacosNotifier(namespace, config),
      { sharing: 'shared' },
    );
  }
}
```

Sau đó đặt `config.store.type` và `config.notifier.adapter` thành `'nacos'` trong `config.yml` để chuyển sang dùng.

## Tài liệu liên quan

- Khai báo và đọc cấu hình trong ứng dụng: [Máy chủ › Cấu hình](../app/server/configuration.md), [Client › Cấu hình](../app/client/configuration.md)
- Cấu hình plugin không cần tệp mẫu, biến thể động và migration: [Phát triển plugin › Mở rộng cấu hình](../plugins/extensions/configuration.md)
- Thiết lập `config.yml` production và xoay vòng khóa chính: [Sổ tay › Cấu hình ứng dụng](../../manual/operations/configuration.md)
- Toàn bộ 29 mục mặc định của mẫu, giới hạn dung lượng và mã lỗi: [Tham chiếu cấu hình](../reference/configuration.md)
- Khởi động hai chặng phía server và rào chắn pha: [Vòng đời khởi động](startup-lifecycle.md)
- Cấu hình plugin ba runtime và lắp ráp đóng góp: [Lắp ráp plugin](plugin-assembly.md)
- Xuất bản cấu hình trực tuyến có kiểm tra trước trong hosting được quản lý: [Kiến trúc App Host](app-host.md)
