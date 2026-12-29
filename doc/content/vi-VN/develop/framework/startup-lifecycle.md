---
title: Vòng đời khởi động
metaDescription: "Tìm hiểu sâu về vòng đời ServiceProvider năm pha và rào chắn pha toàn cục của NocoBase 3, trình tự khởi động trên các runtime server, client và CLI, các slot của host, cơ chế hoàn tác khi lỗi và tắt ứng dụng êm."
---

NocoBase 3 tách ứng dụng thành ba runtime theo môi trường thực thi — server, client và CLI — đồng thời tách biệt rạch ròi việc lắp ráp service, khởi động ứng dụng và lắng nghe cổng ở tầng host. Cả server và client đều dùng chung mô hình rào chắn pha của `@nocobase/service-provider`, cho phép cùng một instance `Application` chạy trong tiến trình độc lập, bên trong host được quản lý, từ các lệnh CLI hoặc trong môi trường kiểm thử không mở cổng.

> [!TIP]
> Trang này dành cho lập trình viên muốn hiểu cơ chế khởi động và dừng ở tầng nền, xử lý sự cố thứ tự khởi động hoặc tự viết `ServiceProvider` tùy chỉnh. Để xem hướng dẫn từng bước cách viết service cho ứng dụng, hãy đọc [Service và container phía Server](../app/server/services-and-container.md) và [Service và container phía Client](../app/client/services-and-container.md). Để xem máy trạng thái của container và quy tắc định danh token, hãy đọc [Container Dependency Injection](dependency-injection.md). Để tìm hiểu mô hình lưu trú đa ứng dụng trong tiến trình, hãy đọc [Kiến trúc App Host](app-host.md).

## Vòng đời `ServiceProvider` và rào chắn pha toàn cục

Một `ServiceProvider` móc nối việc đăng ký service và quản lý vòng đời tài nguyên vào ứng dụng thông qua năm phương thức chuẩn (`register`, `boot`, `start`, `ready`, `shutdown`). `ServiceProviderRegistry` áp đặt **rào chắn pha toàn cục** trên toàn bộ các provider đã đăng ký:

- **Chỉ chuyển pha sau khi mọi provider hoàn tất pha hiện tại**: registry thực thi pha hiện tại trên **tất cả** provider theo thứ tự đăng ký trước khi sang pha kế tiếp, thay vì chạy liền cả bốn phương thức khởi động trên một provider rồi mới chuyển sang provider tiếp theo;
- **Registry bị đóng băng ngay khi bắt đầu khởi động**: sau khi bước vào `registerAll()`, không thể thêm provider động nữa và tên provider trùng lặp sẽ bị từ chối;
- **Tắt và hoàn tác theo thứ tự đảo ngược**: các service nghiệp vụ đăng ký sau luôn tắt trước hạ tầng mà chúng phụ thuộc (chẳng hạn cơ sở dữ liệu hoặc kho lưu trữ cấu hình), đồng thời bỏ qua các mục vẫn đang ở trạng thái `new` hoặc đã ở trạng thái `shutdown`.

::figure service-provider-lifecycle | Vòng đời ServiceProvider và rào chắn pha toàn cục trong NocoBase 3

Trách nhiệm và ranh giới của năm hook vòng đời như sau:

| Hook | Chế độ thực thi | Thời điểm | Trách nhiệm cốt lõi | Ranh giới nghiêm ngặt |
| --- | --- | --- | --- | --- |
| `register()` | Đồng bộ | Pha đầu tiên khi khởi động | Liên kết service qua `instance()` / `singleton()`, và đăng ký các điểm mở rộng như kho cấu hình hoặc bộ thông báo | Không thực hiện I/O bất đồng bộ; tuyệt đối không đọc sớm các mục cấu hình writable ở phía server |
| `boot()` | Bất đồng bộ | Sau khi mọi lời gọi `register()` hoàn tất | Phân giải phụ thuộc, mở kết nối ngoài, đọc cấu hình hiệu lực đầy đủ, đăng ký handler hàng đợi hoặc đăng ký lắng nghe sự kiện cấu hình và nghiệp vụ | Ở phía server, `database` và việc gắn kho cấu hình hoàn tất trước khi các provider nghiệp vụ chạy |
| `start()` | Bất đồng bộ | Sau khi các slot của host (lắp ráp route hoặc đóng băng cấu hình kết xuất) hoàn tất | Khởi chạy consumer hàng đợi, tác vụ định kỳ, listener dài hạn và đồng bộ đa ngôn ngữ tài liệu phía client | Mọi service đã hoàn tất `boot()` và bảng route hoặc cấu hình kết xuất đã được chốt |
| `ready()` | Bất đồng bộ | Sau khi mọi lời gọi `start()` hoàn tất | Chạy các hook hậu khởi động và hoàn tất khởi tạo yêu cầu tất cả service đều đã hoạt động | Chỉ báo hiệu trạng thái sẵn sàng nội bộ của ứng dụng, không có nghĩa là cổng mạng bên ngoài đã bắt đầu lắng nghe |
| `shutdown()` | Bất đồng bộ theo thứ tự ngược | Tắt ứng dụng êm hoặc tự động hoàn tác khi khởi động lỗi | Dừng bộ định thời, hủy đăng ký listener và đóng các kết nối riêng do chính provider này tạo ra | Dùng `resolveIfCreated()` để tránh khởi tạo khi đang tắt, chỉ đóng tài nguyên mình sở hữu, chịu được trạng thái khởi tạo dang dở và không bao giờ nuốt lỗi |

Giữa `bootAll()` và `startAll()`, mỗi runtime chèn **slot của host** riêng: phía server lắp ráp middleware HTTP và cây route, còn phía client đóng băng cấu hình kết xuất và chạy kiểm tra lúc chạy, qua đó khóa chặt các hợp đồng ứng dụng trước khi tác vụ nền hoặc quá trình kết xuất đầu tiên bắt đầu.

## Ba runtime và trình tự khởi động

Mỗi runtime có mô hình tiến trình và chiến lược khởi động riêng nhưng vẫn giữ cô lập chặt chẽ qua ranh giới tiến trình server và trình duyệt (mỗi runtime sở hữu một container độc lập; đối tượng trong bộ nhớ không bao giờ được chia sẻ qua mạng):

| Runtime | Gói lõi và lớp đầu vào | Môi trường lưu trú | Chế độ khởi động và trách nhiệm |
| --- | --- | --- | --- |
| Server | `@nocobase/app-server` (`Application`) | Tiến trình Node.js | Chạy các bộ kiểm tra tiền khởi động, `bootAll` hai chặng (cơ sở dữ liệu và kho cấu hình trước), lắp ráp route, khởi động service nền và dựng dữ liệu mẫu có khả năng chịu lỗi |
| Client | `@nocobase/app-client` (`ClientApplication`) | Trang trình duyệt | Phân tích cấu hình khởi tạo được tiêm vào DOM, khởi động service qua máy trạng thái, đóng băng cấu hình kết xuất và bàn giao cho React gắn gốc ứng dụng |
| CLI | `@nocobase/app-cli` (`AppCommand`) | Tiến trình terminal | Xác định thư mục gốc ứng dụng, cắt gọn cây lệnh theo môi trường thực thi và chỉ khởi tạo lười `Application` phía server khi lệnh gọi tường minh `withApp()` |

::figure startup-lifecycle | Tiến trình khởi động Server và ranh giới ba runtime trong NocoBase 3

### Server: lắp ráp phân tầng, khởi động năm bước và ranh giới host

Phía server tách đường ống thực thi thành ba lớp: **lắp ráp runtime** → **khởi động nội bộ ứng dụng** → **lắng nghe cổng ở tầng host**.

1. **Lắp ráp runtime**: `server/runtime.ts` gọi `defineAppRuntime()` để khai báo cấu hình, plugin, provider ứng dụng, route và các bản ghi đè; `resolveAppRuntime()` phân giải đường dẫn, biến môi trường và nguồn triển khai thành ngữ cảnh runtime; `createApp()` khởi tạo `Application` (hàm khởi tạo tự đăng ký trước các provider framework tích hợp sẵn cho factory gửi mail, kho cấu hình và bộ thông báo, router gốc và kênh realtime mặc định) rồi gom đóng góp từ plugin và ứng dụng; cuối cùng, `startApplicationInScope(scope, app)` đăng ký một bộ giải phóng `app.shutdown()` có khử trùng lặp vào scope của host trước khi gọi `await app.start()`.
2. **Khởi động nội bộ ứng dụng (năm bước cốt lõi)**: lần gọi đầu tiên tới `app.start()` ghi nhớ `startPromise` và tiến tuần tự nghiêm ngặt qua năm bước sau:

| Giai đoạn | Tác vụ cốt lõi | Lý do và ràng buộc |
| --- | --- | --- |
| 1. Bảo vệ tiền khởi động | `validateConfig({ storeIndependent })` và `enterRunningApplication(paths)` | Khi kho cấu hình được hỗ trợ, chỉ kiểm tra quy tắc `bootstrap` trước (`error` chặn khởi động ngay lập tức; cảnh báo được hoãn lại). Kiểm tra `config.raw()` xem có mục `drive` hay `database` không mà không kích hoạt đọc sớm; nếu có, chiếm khóa lưu trữ dùng chung và ném ngay `RESTORE_IN_PROGRESS` nếu đang có quá trình khôi phục sao lưu |
| 2. Đăng ký đồng bộ | `registerProviders()` | Gọi `providerRegistry.registerAll()` để đóng băng registry; khi dùng trình xử lý WebSocket mặc định có gắn router gốc, đăng ký đồng bộ các route realtime. Khi không cấu hình kho lưu trữ cấu hình, chạy ngay `registerLocales()` sau đó |
| 3. `bootAll` hai chặng | `bootAll({ first: '@nocobase/app-server/database', afterFirst })` | Vì kho cấu hình mặc định nằm trong cơ sở dữ liệu ứng dụng, provider cơ sở dữ liệu phải chạy `boot` trước để thiết lập kết nối và chạy migration. Tiếp theo, `afterFirst` gọi `attachConfigStore()` (gắn kho cấu hình và kiểm tra toàn bộ cấu hình) rồi đến `registerLocales()` (khóa ngôn ngữ mặc định). Cuối cùng, các provider còn lại thực thi `boot()` theo thứ tự và các cảnh báo cấu hình bị hoãn được ghi ra log (xem [Tải cấu hình](configuration-loading.md) để biết chi tiết tải cấu hình hai pha) |
| 4. Slot lắp ráp route | `registerRoutes()` | Đặt sau `boot()` và trước `start()` để factory tạo route đọc an toàn các service đã boot cùng cấu hình đầy đủ, đồng thời chốt bảng định tuyến trước khi tác vụ nền hoặc lưu lượng truy cập đi vào. Bắt buộc kiểm tra trùng route và lập kế hoạch ghi đè trước khi mount, đồng thời mount `/api` (gồm `/swagger` và `/cli`) trước các route gốc để catch-all của SPA không bao giờ nuốt nhầm đường dẫn API không tồn tại. Xem [Lắp ráp plugin](plugin-assembly.md) và [Đặc tả HTTP API](../reference/http-api.md) để biết chi tiết về middleware và ghi đè |
| 5. Start, ready và dữ liệu mẫu | `startAll()` → `readyAll()` → kiểm tra đăng ký lắng nghe → `buildSampleData()` | Khởi chạy hàng đợi, bộ lập lịch tác vụ định kỳ và listener sự kiện, kiểm tra cảnh báo đối với cấu hình khai báo cập nhật trực tuyến dạng đăng ký nhưng thiếu listener, rồi tạo dữ liệu mẫu qua `sampleDataToken`. Lỗi tạo dữ liệu mẫu chỉ ghi log lỗi và không bao giờ chặn khởi động; bạn có thể chạy lại sau bằng `nocobase db sample` |

3. **Điểm vào yêu cầu và ranh giới lắng nghe cổng của host**: `Application` cung cấp `app.fetch` và `app.websocket` trung lập với host, cả hai đều tự động `await this.start()` trước khi điều phối yêu cầu. Vì cả hai dùng chung `startPromise` đã ghi nhớ, các yêu cầu đến sớm song song đều chờ cùng một lượt khởi động hoàn tất. Bản thân `Application` không mở cổng TCP và không đăng ký listener tín hiệu hệ điều hành — việc ràng buộc cổng, máy chủ HTTP, nâng cấp WebSocket và quản lý tiến trình hoàn toàn thuộc về host (như tiến trình độc lập `server/standalone.ts` hoặc host được quản lý `@nocobase/app-host`; xem [Kiến trúc App Host](app-host.md) và [Tổng quan triển khai production](../../manual/operations/deployment/overview.md)).

### Client: máy trạng thái, đóng băng cấu hình và ranh giới kết xuất React

Trên trình duyệt, phía client phân tích cấu hình được tiêm có kiểm soát, khởi động các service giao diện rồi đóng băng cấu hình kết xuất, chỉ bàn giao quyền cho React sau khi mọi giai đoạn đạt trạng thái `started`:

1. **Phân tích cấu hình khởi tạo được tiêm**: `resolveAppRuntime()` đọc dữ liệu shell (`config`) và danh sách công khai cho phép (`public`) từ thẻ `<script id="nocobase-runtime-config" type="application/json">` trong DOM (được cache theo từng phần tử DOM để tránh phân tích lặp lại), khởi tạo `AppClientConfig` cùng `I18nRuntime`, đồng thời hợp nhất các provider, route và tiện ích UI của ứng dụng và plugin.
2. **Máy sáu trạng thái và đóng băng cấu hình**: `ClientApplication` đăng ký sẵn provider lõi tích hợp (cung cấp `apiClientToken`, `realtimeClientToken`, đồng bộ ngôn ngữ tài liệu và đóng kết nối khi tắt) và theo dõi sáu trạng thái: `created`, `starting`, `started`, `failed`, `shutting-down` và `shutdown`. Gọi `app.start()` sẽ thực thi `registerAll()` → `bootAll()` → `Object.freeze(createRenderConfig(this))` → `runtime.validate?.(this)` → `startAll()` → `readyAll()`, rồi chuyển sang `started`. Truy cập `app.renderConfig` trước khi đạt `started` sẽ ném lỗi ngay lập tức.
3. **Ranh giới gắn React và router kiểm thử**: điểm vào frontend chờ `await app.start()` thành công trước khi gắn `<AppClientRoot app={app} />`; nếu khởi động hoặc gắn gặp lỗi, nó tắt ứng dụng và hiển thị trang lỗi. Bên trong `AppClientRoot`, cây thành phần lồng theo thứ tự `BrowserRouter` → `AppClientProviders` (chứa `ClientApplicationContext`, `NavigationGuardProvider`, các `reactProviders` đã sắp xếp thứ tự và một `QueryClient` cô lập) → cây route. Vì `AppClientRoot` đã bao gồm sẵn `BrowserRouter`, các bài kiểm thử tự cung cấp router (như `MemoryRouter`) nên gắn trực tiếp `AppClientProviders`. Xem [Trang và menu](../app/client/pages-and-menus.md) và [Kiểm thử](../plugins/delivery/testing.md) để biết cách khai báo trang và công cụ kiểm thử phía client.

### CLI: phát hiện thư mục gốc, cắt gọn cây lệnh và khởi động lười

`@nocobase/app-cli` gom các lệnh tích hợp sẵn, lệnh ứng dụng và lệnh plugin vào một cây lệnh duy nhất với mục tiêu thiết kế cốt lõi: **không bao giờ phải trả chi phí khởi động đầy đủ của server khi lệnh không cần đến**.

- **Phát hiện thư mục gốc và cắt gọn cây lệnh**: `runAppCli()` xác định thư mục đích theo thứ tự ưu tiên — `options.root` (bản build tự định vị mà không cần CLI toàn cục hay `pnpm`) > `NOCOBASE_APP_ROOT` (chỉ định tường minh thư mục ứng dụng trong khi giữ nguyên `cwd` của người gọi để các cờ đường dẫn tương đối vẫn phân giải chính xác) > duyệt ngược từ `process.cwd()` lên tới `package.json` gần nhất — rồi phân loại dựa trên trường `nocobase`:

| Điều kiện phát hiện | Loại vị trí (`AppLocationKind`) | Phạm vi lệnh được tải |
| --- | --- | --- |
| Có `nocobase.buildTarget` | `deployment` (bản build `dist/`) | Chỉ tải các lệnh runtime và `commands` runtime của plugin; tự động loại bỏ nhóm lệnh phát triển và lệnh dev của plugin |
| Có `nocobase.templateKind` | `source` (workspace mã nguồn) | Tải cả lệnh runtime, lệnh phát triển cũng như lệnh dev của plugin |
| Không có trường nào | `none` (nằm ngoài ứng dụng) | Loại bỏ các nhóm lệnh đòi hỏi ngữ cảnh ứng dụng, chỉ giữ các lệnh độc lập hoặc lệnh nhận mục tiêu tường minh |

- **Khởi tạo lười ba cấp qua `AppCommand.withApp()`**: thao tác khám phá lệnh, liệt kê lệnh, `--help` và đọc `this.rootDir` có chi phí khởi tạo bằng không, không bao giờ khởi tạo `Application` hay mở kết nối cơ sở dữ liệu (do đó các module lệnh tuyệt đối không được gây tác dụng phụ tới cơ sở dữ liệu hay mạng ở tầng cao nhất của module). Các lệnh cần ứng dụng sẽ gọi `this.withApp(async ({ app, env }) => ...)` để tạo lười một `Application` **chưa khởi động**:
  - Chỉ đọc cấu hình hoặc phân giải các service nhẹ: gọi `app.registerProviders()`, bổ sung `app.attachConfigStore()` khi cần đọc từ cơ sở dữ liệu đã chạy migration;
  - Cần vòng đời đầy đủ hoặc các service chạy nền: gọi `await app.start()`.
- **Tự động dọn dẹp và bảo vệ lỗi**: dù callback thành công hay ném lỗi, `withApp()` luôn chạy `app.shutdown()` (kể cả với các instance mới khởi tạo dang dở do lỗi giữa chừng) rồi gọi `runtime.scope.destroy()`. Lỗi phát sinh trong lúc dọn dẹp được ghi thành cảnh báo qua `onCleanupFailure`, nên không bao giờ biến một lệnh đã thành công thành thất bại hoặc che khuất lỗi nghiệp vụ gốc. Xem [Viết lệnh ứng dụng](../app/cli/app-commands.md), [Mở rộng CLI](../plugins/extensions/cli.md) và [Tham chiếu CLI](../reference/cli.md) để biết cách viết và danh sách lệnh.

## Hoàn tác khi lỗi, giải phóng scope và tắt ứng dụng êm

Khi quá trình khởi động thất bại giữa chừng hoặc host nhận tín hiệu dừng, registry, scope của host và instance ứng dụng phối hợp thu hồi các tài nguyên đã cấp phát theo thứ tự đảo ngược.

### Tự động hoàn tác trong `ServiceProviderRegistry.shutdownAfterFailure`

- **Hoàn tác pha bất đồng bộ phía server**: bên trong `ServiceProviderRegistry`, bất cứ khi nào `bootAll()` (bao gồm provider `first`, callback `afterFirst` hoặc bất kỳ provider còn lại nào), `startAll()` hay `readyAll()` ném lỗi, registry đánh dấu cả mục bị lỗi lẫn chính nó là `failed`, sau đó gọi `shutdownAfterFailure(startupError)` để chạy `shutdown()` theo thứ tự ngược, bỏ qua các mục vẫn đang ở `new` hoặc đã ở `shutdown`. Nếu chính quá trình hoàn tác cũng ném lỗi, một `AggregateError` chứa `[startupError, shutdownError]` sẽ được ném ra; nếu hoàn tác thành công trọn vẹn, `startupError` gốc sẽ được ném lại.
- **Hoàn tác toàn pha phía client**: `ClientApplication.startApplication()` bọc toàn bộ đường dẫn khởi động — bao gồm cả `registerAll()` và `createRenderConfig()` — trong một bộ xử lý lớp ngoài để chuyển sang trạng thái `failed` và chạy đúng quy tắc hoàn tác đảo ngược cùng gộp lỗi `AggregateError` tương tự.

### `AppScopeLifecycle` và giải phóng scope của host

Tín hiệu hủy ở tầng host và dọn dẹp tài nguyên ngoài trên server được quản lý bởi `AppScopeLifecycle`. `scope.destroy()` được khử trùng lặp bằng `onceAsync` để các lời gọi lặp lại dùng chung một lượt dọn dẹp, hội tụ qua bốn bước (không cho phép đăng ký thêm hook một khi quá trình hủy đã bắt đầu):

1. Gọi `abortController.abort(abortReason)` để thông báo cho mọi tác vụ bất đồng bộ đang theo dõi `scope.signal` dừng lại;
2. Chạy các handler `onBeforeDestroy` theo thứ tự đăng ký **thuận**, thu gom mọi lỗi mà không dừng sớm khi gặp một lỗi đơn lẻ;
3. Chạy các mục `registerDisposer` theo thứ tự đăng ký **đảo ngược** (mỗi mục được khử trùng lặp qua `onceAsync` và gắn kèm tên tài nguyên khi phát sinh lỗi);
4. Tổng hợp lỗi: ném trực tiếp lỗi đơn lẻ nếu chỉ có một lỗi, hoặc gộp nhiều lỗi vào `AggregateError`.

Vì `startApplicationInScope(scope, app)` đăng ký `app.shutdown()` làm disposer của scope trước khi gọi `app.start()`, ngay cả khi server lỗi trong lúc chạy đồng bộ `registerAll()` hoặc `registerRoutes()`, việc hủy scope của host vẫn kích hoạt đầy đủ chuỗi dọn dẹp.

### Hội tụ lũy đẳng và quy tắc dọn dẹp của `Application.shutdown()`

Phương thức `Application.shutdown()` phía server sử dụng `shutdownPromise` để đảm bảo tính lũy đẳng và hội tụ an toàn qua ba bước:

1. `await this.startPromise?.catch(() => undefined)`: chờ mọi lượt khởi động đang chạy lắng xuống để quá trình tắt không bao giờ tranh chấp với quá trình khởi động;
2. `await this.providerRegistry.shutdown()`: tắt tất cả provider đã khởi tạo theo thứ tự ngược lúc đăng ký, gộp nhiều lỗi thành `AggregateError`;
3. Giải phóng vô điều kiện `this.releaseStorage` (khóa lưu trữ dùng chung) trong khối `finally` để tay cầm khóa không bao giờ bị rò rỉ ngay cả khi việc tắt provider gặp lỗi.

Khi triển khai `ServiceProvider.shutdown()`, ngoài việc tuân thủ các quy tắc trong [Container Dependency Injection](dependency-injection.md) — dùng `resolveIfCreated()` để không khởi tạo mới trong lúc tắt và chỉ giải phóng tài nguyên do chính provider sở hữu — bạn cũng phải **chịu được trạng thái khởi tạo dang dở và không bao giờ im lặng nuốt lỗi**, để các lỗi dọn dẹp thực sự lan truyền lên trên giúp registry và host quyết định đúng mã thoát.

## Tài liệu liên quan

- Máy trạng thái container, định danh token và test double: [Container Dependency Injection](dependency-injection.md)
- Lắp ráp plugin cho ba runtime, xung đột route và ghi đè: [Lắp ráp plugin](plugin-assembly.md)
- Hợp nhất cấu hình năm tầng, tải hai pha và cập nhật trực tuyến: [Tải cấu hình](configuration-loading.md)
- Cô lập đa ứng dụng, scope được quản lý và quản lý tiến trình: [Kiến trúc App Host](app-host.md)
- Trách nhiệm các gói lõi và danh mục plugin mẫu mặc định: [Các gói lõi và plugin](../reference/packages-and-plugins.md)
- Các service token tích hợp sẵn của framework: [Service tokens](../reference/service-tokens.md)
- Các tùy chọn cấu hình server mặc định và biến môi trường: [Tham chiếu cấu hình](../reference/configuration.md)
