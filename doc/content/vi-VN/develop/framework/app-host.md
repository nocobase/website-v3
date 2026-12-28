---
title: Kiến trúc App Host
metaDescription: "Tìm hiểu sâu hợp đồng tách rời host của NocoBase 3 (AppInstance và AppScope), bốn mô hình hosting và phổ cô lập, nguyên tắc viết mã an toàn cho host, phân tầng lưu trữ và quản trị bộ nhớ theo nhu cầu của App Host, backend Docker container và kiến trúc node từ xa bản Enterprise."
---

NocoBase 3 tách biệt hoàn toàn instance nghiệp vụ `Application` khỏi việc lắng nghe cổng mạng và giám sát tiến trình. Không cần sửa lấy một dòng mã, cùng một đầu ra `dist/` do `pnpm build` tạo ra có thể chạy như một tiến trình đơn độc lập, nhúng vào host đa ứng dụng mã nguồn mở `@nocobase/app-host` để kích hoạt theo nhu cầu, chuyển sang backend Docker container hoặc được điều phối trên các node từ xa bản Enterprise từ một mặt phẳng điều khiển trung tâm.

> [!TIP]
> Trang này dành cho kiến trúc sư hệ thống và lập trình viên muốn hiểu cơ chế lưu trú đa ứng dụng và các ràng buộc viết mã an toàn cho host. Để xem thứ tự khởi động nội bộ ứng dụng và giải phóng scope, hãy đọc [Vòng đời khởi động](startup-lifecycle.md). Để xem hướng dẫn vận hành production đơn node và triển khai cụm, hãy đọc [Triển khai](../app/deployment.md). Để xem vận hành nền tảng đa ứng dụng và đa khách thuê bản Enterprise, hãy đọc [Multi-app](../../manual/platform/multi-app.md) và [Tổng quan đa khách thuê](../../manual/platform/multi-tenant/overview.md).

## Hợp đồng tách rời host và bốn mô hình hosting

Việc trừu tượng hóa điểm vào yêu cầu và các hook vòng đời host thành hai hợp đồng — `AppInstance` và `AppScope` — giúp mã ứng dụng tập trung thuần túy vào logic runtime nghiệp vụ mà không bị ràng buộc vào việc mở cổng hay cấu trúc liên kết hosting:

::figure app-host-architecture | Hợp đồng tách rời host, bốn mô hình hosting và phân tầng lưu trữ của NocoBase 3

### Bốn mô hình hosting và phổ cô lập

Cả bốn mô hình đều chạy đúng cùng một bản biên dịch, tạo nên thang tiến triển rõ ràng về mức độ cô lập, độ trễ khởi động nguội và mật độ ứng dụng trên mỗi máy chủ:

| Mô hình hosting | Gói lõi / điểm vào | Phiên bản | Mức độ cô lập | Khởi động nguội và mật độ | Phù hợp nhất |
| --- | --- | --- | --- | --- | --- |
| **Tiến trình đơn độc lập** | `server/standalone.ts` | Community | Tiến trình hệ điều hành riêng | Thường trực trong bộ nhớ (không khởi động nguội), một ứng dụng mỗi tiến trình | Môi trường production đơn ứng dụng tiêu chuẩn, mở rộng ngang bằng bản sao Docker / K8s |
| **App Host cùng tiến trình** | `@nocobase/app-host` | Community | Cô lập hợp tác trong cùng tiến trình (container và ổ dữ liệu riêng, dùng chung tiến trình và cache module) | Khởi động nguội tính bằng giây; mật độ cao từ hàng chục đến hàng trăm ứng dụng lưu lượng thấp trên một máy | Lưu trú nhiều hệ thống nội bộ, các ứng dụng tin cậy có tần suất truy cập thấp hoặc gián đoạn |
| **Backend Docker container** | `@nocobase/app-host-docker` | Community | Cô lập mạnh ở cấp container (tiến trình và ranh giới đặc quyền riêng biệt) | Khởi động nguội cấp container, mật độ trung bình | Ứng dụng không tin cậy, tải đa khách thuê hoặc yêu cầu cô lập tài nguyên và thông tin xác thực nghiêm ngặt |
| **Daemon node từ xa** | `@nocobase/app-daemon` | Phần mở rộng Enterprise | Cô lập vật lý / tiến trình xuyên máy chủ | Mở rộng linh hoạt đa node | Nền tảng đa ứng dụng Enterprise và điều phối đa khách thuê xuyên nhiều máy chủ |

### Hợp đồng hai chiều `AppInstance` / `AppScope` và định tuyến hẹp

Mẫu ứng dụng mặc định cung cấp sẵn hai điểm vào phía server dùng chung `server/runtime.ts` và `server/app.ts`:

- **Điểm vào tiến trình độc lập (`server/standalone.ts`)**: tự tạo `AppScope`, gắn đường dẫn gốc công khai (kèm tùy chọn `proxy` ở tầng lắng nghe), khởi chạy máy chủ HTTP / WebSocket của Node và lắng nghe tín hiệu kết thúc của hệ điều hành.
- **Điểm vào nhúng trong host (`server/embedded.ts`)**: xuất factory chuẩn `createServer(scope)`, thực thi `resolveAppRuntime()` → `createApp()` → `startApplicationInScope()` (ràng buộc `app.shutdown()` vào disposer của scope host trước khi khởi động ứng dụng).

Cả hai hợp đồng cốt lõi đều được định nghĩa trong `@nocobase/app-server/runtime` (App Host chỉ import phần khai báo kiểu và không bao giờ phụ thuộc vào cài đặt runtime nghiệp vụ):

| Hợp đồng | Bên sở hữu | Thành phần cốt lõi và trách nhiệm |
| --- | --- | --- |
| `AppInstance` | Ứng dụng (triển khai bởi `Application`) | Trình xử lý Web Fetch `fetch`, bộ truy cập cấu hình `config`, trình xử lý realtime tùy chọn `websocket` (chia sẻ giữa host và ứng dụng qua `@nocobase/app-websocket`) |
| `AppScope` | Host cung cấp | `id`, `basePath`, `mode` (`'embedded' \| 'standalone'`); các hook vòng đời `signal`, `onBeforeDestroy()` và `registerDisposer()`; `paths`, `env`, `configPath`, `managedConfig`, `logging` cùng tùy chọn `restartOrchestrator` (chỉ được tiêm bởi các Host cùng tiến trình đơn node) |

Xem [Vòng đời khởi động](startup-lifecycle.md) để nắm các bước dọn dẹp ngược khi hủy scope. App Host thu hẹp quyền sở hữu route của ứng dụng lưu trú về đúng hai quy tắc:

- `/<app>/assets/*` phục vụ `dist/client/assets/*` (có thể chuyển tải trực tiếp ra Nginx, CDN hoặc lưu trữ đối tượng);
- `/<app>/*` cắt bỏ tiền tố `/<app>` và điều phối vào `dist/server/embedded.js` (yêu cầu ngoài `/demo/api/info` đi vào ứng dụng thành `/api/info`, và đường dẫn WebSocket cũng cắt tiền tố tương tự; khi cấu hình `hostname` riêng, yêu cầu dưới tên miền đó đi vào thẳng từ gốc `/`).

Hãy lưu ý: `dist/client/index.html` **không phải** tệp dự phòng tĩnh của host. HTML đầu vào SPA cần tiêm cấu hình runtime động và viết lại `publicBasePath`, đồng thời các callback xác thực và chuyển hướng cũng do `dist/server/embedded.js` xử lý.

### Nguyên tắc viết mã an toàn cho Host dành cho lập trình viên ứng dụng và plugin

Để mã nguồn vừa chạy độc lập vừa nhúng an toàn vào App Host (hỗ trợ khởi động nguội, dừng khi nhàn rỗi, cập nhật cấu hình trực tuyến và luân chuyển êm), hãy tuân theo năm nguyên tắc:

1. **Không bao giờ lưu trạng thái nghiệp vụ hoặc kết nối dùng chung ở tầng cao nhất của module**: một tiến trình có thể chạy nhiều instance ứng dụng (thậm chí nhiều phiên bản của cùng một ứng dụng); hãy cô lập mọi instance service và bể kết nối bên trong `Application.container` thay vì dựa vào biến toàn cục cấp module.
2. **Không bao giờ mặc định tiến trình sẽ thường trực mãi mãi**: instance lưu trú có thể bị dừng bất kỳ lúc nào khi nhàn rỗi và khởi động nguội lại ở yêu cầu tiếp theo; hãy lưu bền vững mọi trạng thái cần tồn tại xuyên yêu cầu vào cơ sở dữ liệu hoặc `paths.storageDir`.
3. **Không bao giờ phục vụ `dist/client/index.html` từ hosting tĩnh**: chỉ các tệp trong `assets/` có băm tên mới đưa lên CDN; điểm vào HTML phải luôn do server ứng dụng phục vụ.
4. **Không dựa vào việc đọc `.env` ngầm ở chế độ nhúng**: host không tải tệp `.env` từ thư mục làm việc; biến môi trường được tiêm tường minh qua `scope.env`.
5. **Nối mọi tài nguyên ngoài vào các hook dọn dẹp**: luôn giải phóng bộ định thời, consumer hàng đợi, đăng ký sự kiện và kết nối riêng trong `ServiceProvider.shutdown()` hoặc `scope.registerDisposer()` để thao tác dừng khi nhàn rỗi và luân chuyển host không làm rò rỉ tài nguyên.

## Phân tầng lưu trữ và hai chế độ vận hành

`@nocobase/app-host` tách mã nguồn bất biến, ổ dữ liệu khả biến và trạng thái mặt phẳng điều khiển thành bốn thư mục có vòng đời độc lập (minh họa ở nửa dưới sơ đồ kiến trúc phía trên) và áp đặt kiểm tra an toàn chặt chẽ cho tệp nén:

- **Xác minh gói nén và giải nén an toàn (`apps/artifacts/`)**: hỗ trợ hệ thống tệp cục bộ hoặc lưu trữ đối tượng S3. Tệp nén được quét trước khi giải nén để từ chối symlink, tệp đặc biệt, đường dẫn tuyệt đối, leo thư mục `..` và các đường dẫn siêu dữ liệu dành riêng; băm kiểm tra và giải nén chạy tuần tự trong một worker có giới hạn thời gian rảnh, thời gian tổng cùng cơ chế tự thử lại khi đọc.
- **Phiên bản định địa chỉ theo nội dung và hoàn tác tức thì (`apps/revisions/`)**: gói nén được kiểm tra bằng SHA-256 và giải nén vào `<appId>/<sha256>/`, chuyển phiên bản hoạt động bằng con trỏ nguyên tử `.active-revision`. Các instance đang chạy vẫn ghim vào thư mục phiên bản lúc khởi chạy mà không bị ảnh hưởng bởi bản thay thế; 3 phiên bản gần nhất được giữ lại để hoàn tác tức thì còn các bản cũ hơn sẽ được dọn dẹp chạy nền.
- **Cô lập ổ dữ liệu và sao lưu (`apps/volumes/`)**: cô lập tệp cấu hình, `storage/` ứng dụng và nhật ký runtime theo từng `<appId>/`. Thư mục `backups/` trong tiến trình nằm ngoài `storage/` để bản sao lưu không bao giờ lồng vào chính nó, và vẫn còn nguyên vẹn ngay cả khi ứng dụng chuyển sang ngủ đông và xóa mã nguồn đã giải nén.

Host khóa cố định chế độ vận hành ngay lúc khởi động thông qua `APP_HOST_MODE` (hoặc `host.mode`) cho toàn bộ vòng đời tiến trình; **một Host ở chế độ Managed không bao giờ âm thầm hạ cấp về quét thư mục cục bộ khi mất kết nối với mặt phẳng điều khiển**:

- **Chế độ Standalone (mặc định)**: quét thư mục phiên bản cục bộ để phát hiện các mục `<appId>` và khởi động lười từng ứng dụng khi có yêu cầu đầu tiên.
- **Chế độ Managed**: thiết kế cho mặt phẳng điều khiển nền tảng. Cổng HTTP của nó chỉ giữ các đầu dò liveness và readiness tối thiểu, không mở API quản trị; mọi lệnh điều phối đi qua kênh Node IPC có xác thực do `AppHostSupervisor` thiết lập, tự động khởi động lại tiến trình con bị sập với độ trễ lũy thừa (exponential backoff) và phát lại bộ triển khai mới nhất.

Chế độ Managed cung cấp năm năng lực cốt lõi của mặt phẳng điều khiển:

| Năng lực mặt phẳng điều khiển | Cơ chế cốt lõi |
| --- | --- |
| **Cô lập theo `HostScope`** | Bộ triển khai và đặc tả gắn với một scope cô lập; thao tác xuyên scope bị từ chối thẳng, và thông tin xác thực tải gói không bao giờ bị ghi vào định nghĩa ứng dụng hay xuống đĩa |
| **`operationId` lũy đẳng và nhật ký thao tác** | Thao tác triển khai, sao lưu và khôi phục trong cùng scope chạy tối đa một lần cho mỗi `operationId`, lưu kết quả dưới `control/` để trạng thái vẫn truy vấn được sau khi khởi động lại |
| **Phục hồi gia tăng và phục hồi từng phần** | Dựng lại registry từ các phiên bản đã cài cục bộ khi khởi động mà không tải lại hay giải nén lại gói; hỗ trợ phục hồi từng phần để cô lập từng mục lỗi mà không ảnh hưởng tới các ứng dụng khỏe mạnh |
| **Xuất bản cấu hình trực tuyến có kiểm tra trước** | Chạy `config.preview()` trong hàng đợi riêng theo từng ứng dụng (hỗ trợ xuất bản chỉ live hoặc toàn phần), tự động sao lưu cấu hình cũ trước khi ghi và tự động hoàn tác nếu tải lại thất bại (xem [Tải cấu hình](configuration-loading.md) về cơ chế đối chiếu nền) |
| **Sao lưu và khôi phục do Host điều phối** | Gọi các lệnh CLI `backup` của chính ứng dụng, xác minh tính toàn vẹn gói sao lưu và tính nhất quán cấu hình trực tuyến trước khi khôi phục, đồng thời hỗ trợ `--files-only` cho ứng dụng dùng cơ sở dữ liệu độc lập bên ngoài |

## Kích hoạt theo nhu cầu, ngân sách bộ nhớ và luân chuyển êm

Để vận hành ổn định hàng chục đến hàng trăm ứng dụng tần suất thấp trong giới hạn bộ nhớ hữu hạn, App Host thống nhất các chuyển đổi vòng đời, phòng vệ bão khởi động nguội và quản trị bộ nhớ:

::figure app-host-lifecycle-budget | Vòng đời bốn trạng thái theo nhu cầu và quản trị ngân sách bộ nhớ của App Host

### Vòng đời bốn trạng thái và phòng vệ bão khởi động nguội

Một vòng lặp thu hồi chạy nền (mặc định mỗi 60 giây) điều khiển ứng dụng qua bốn trạng thái: `dormant` (chỉ ở Managed: xóa mã đã giải nén nhưng giữ nguyên ổ dữ liệu; yêu cầu tài nguyên tĩnh sẽ tự giải nén theo nhu cầu mà không khởi chạy runtime), `stopped` (dừng instance nhưng giữ mã đã giải nén), `starting` và `running`. Các yêu cầu HTTP đang xử lý, kết nối WebSocket đang mở, thiết lập `activation: 'eager'` hoặc `idleTtlMs: 0` giúp ứng dụng được miễn trừ khỏi việc dừng khi nhàn rỗi.

Ba lớp phòng vệ bảo vệ cửa sổ khởi động nguội:

- **Tách thời gian chờ giữa trình duyệt và API**: thao tác điều hướng trang trên trình duyệt chờ `activationHoldMs` (mặc định 1,5 giây) trước khi nhận trang chờ 503 tự tải lại; yêu cầu API và WebSocket chờ tối đa `activationWaitMs` (mặc định 60 giây) trước khi trả về 503 kèm `Retry-After`.
- **Ngắt mạch khi lỗi**: sau khi kích hoạt thất bại, phản hồi lỗi được trả về trực tiếp trong 10 giây nhằm ngăn các đợt thử lại dồn dập gây bão tải.
- **Chặn đánh thức bị từ chối**: yêu cầu trả về `401` hoặc `403` không làm mới mốc thời gian hoạt động gần nhất. Khi ứng dụng đã dừng do nhàn rỗi, các tác vụ thăm dò nền mang thông tin `Authorization` hoặc `X-API-Key` trùng với lần bị từ chối trước đó sẽ nhận trực tiếp 503 kèm `Retry-After` thay vì liên tục đánh thức ứng dụng. Host chỉ lưu một tập dấu vân tay SHA-256 có giới hạn dung lượng trong bộ nhớ và không bao giờ dùng nó như cache xác thực.

### Cấp phép ngân sách bộ nhớ tuần tự và quản trị năng lực hai tầng

Các lượt khởi động nguội cùng tiến trình chạy **tuần tự**, lấy mẫu bộ nhớ thực tế trước khi nạp module và **không bao giờ ép chạy GC**, được điều khiển bởi `host.memoryBudget`:

| Tham số | Mặc định | Vai trò |
| --- | --- | --- |
| `targetRatio` | `0.7` | Tỷ lệ ngân sách heap V8, yêu cầu `heapUsed + appMemoryMb <= heapLimit * targetRatio` |
| `appMemoryMb` | `320` | Khoảng đệm bộ nhớ dự trữ cho mỗi lượt khởi động nguội (MiB) |
| `reserveMb` | `0` | Phần dự phòng thêm cho hệ điều hành và tiến trình chính (kết hợp bộ nhớ khả dụng nhận biết cgroup và `MemAvailable` của Linux) |
| `rssBudgetMb` | `0` | Trần RSS tùy chọn của tiến trình (kiểm tra độc lập khi khác 0) |
| `startupTimeoutMs` | `120000` | Thời gian chờ tối đa cho một lượt khởi động nguội (ms) |
| `maxPendingStarts` | `32` | Tổng số tối đa các lượt khởi động nguội đang chạy và đang xếp hàng |
| `maxActiveApps` | không đặt | Giới hạn tùy chọn số ứng dụng hoạt động đồng thời |

Khi cạn kiệt năng lực, hai tầng quản trị lần lượt được kích hoạt:

1. **Thu hồi ứng dụng nhàn rỗi an toàn (`host.evictIdleOnCapacity`, bật mặc định)**: thu hồi ứng dụng nhàn rỗi an toàn ít được truy cập gần đây nhất trước (loại trừ các ứng dụng vừa truy cập, ứng dụng có yêu cầu đang xử lý hoặc WebSocket đang mở, ứng dụng đang khởi động và ứng dụng thường trực); nếu vẫn không đủ dung lượng, trả về 503 `APP_CAPACITY_EXCEEDED` kèm `Retry-After`.
2. **Luân chuyển Host êm (`prepareRotation`)**: Node.js không thể dỡ bỏ cache module ESM / CJS đã import, nên chỉ dừng ứng dụng không thu hồi hết được bộ nhớ. Khi mặt phẳng điều khiển liên tục ghi nhận tình trạng từ chối vì bộ nhớ song song với lượng phiên bản không hoạt động nhưng vẫn nằm trong bộ nhớ tích tụ, nó tạm dừng nạp phiên bản mới, gọi `prepareRotation` để khóa đồng bộ hợp đồng tiếp nhận lưu lượng và xả hết các phản hồi đang xử lý (trả 503 kèm `Retry-After` cho yêu cầu mới), rồi phục hồi gia tăng theo scope sau khi khởi động lại, được bảo vệ bằng giới hạn tốc độ để tránh dao động liên tục.

## Backend kích hoạt bằng Docker container

`@nocobase/app-host-docker` chuyển đổi backend kích hoạt sang các Docker container cô lập trong khi tái sử dụng trọn vẹn máy trạng thái, cơ chế bật/tắt theo nhu cầu, ngủ đông và điều phối sao lưu của App Host:

- **Đặc quyền tối thiểu và cô lập thông tin xác thực**: vì backend Docker nắm thông tin truy cập Docker Engine cục bộ, **mặc định nghiêm cấm chạy chung tiến trình Host với các ứng dụng không tin cậy cùng tiến trình** — hãy vận hành nó như một tiến trình `app-host-docker` riêng biệt trên production. Container ứng dụng không bao giờ mount Docker socket, gỡ bỏ toàn bộ Linux Capabilities, chạy với `no-new-privileges` và chỉ nhận các biến môi trường cần thiết; thông tin đăng nhập kéo image từ registry không bao giờ bị ghi xuống đĩa hay lưu vào định nghĩa ứng dụng.
- **Khả năng kết nối hai cấu trúc mạng và triển khai `start-first` không gián đoạn**: khi Host chạy trực tiếp trên hệ điều hành máy chủ, container chỉ ràng buộc vào `127.0.0.1` trên cổng tạm; khi Host chạy trong container trên cùng Docker Engine, nó tự động tham gia mạng dùng chung `nb-apps` để kết nối thẳng vào cổng `13000` của container. Quá trình triển khai kéo các image dựng sẵn từ CI nghiêm ngặt theo digest nền tảng (không bao giờ build trên máy chủ), khởi chạy container mới song song container cũ, kiểm tra `<basePath>/api/healthz` cùng khả năng kết nối, chuyển lưu lượng nguyên tử rồi mới xả tải và gỡ container cũ (giữ tối đa 3 image lịch sử cho mỗi ứng dụng).
- **Cổng tiếp nhận thống nhất, tiếp quản sau khởi động lại và sao lưu dùng một lần**: chính Host đóng vai trò reverse proxy streaming cho HTTP và WebSocket đối với cả định tuyến theo đường dẫn lẫn tên miền phụ. Khi thoát, Host thực hiện `detach` để các container tiếp tục phục vụ không gián đoạn, và Host tiếp theo trực tiếp tiếp quản các container khỏe mạnh dựa trên quy tắc đặt tên tất định. Các tác vụ sao lưu, khôi phục và xóa chạy trong container dùng một lần với đúng image phát hành tương ứng rồi tự hủy khi thoát (tác vụ xóa bản sao lưu chạy với mạng bị tắt và chỉ mount riêng ổ sao lưu).

## Daemon node từ xa bản Enterprise (App Daemon)

> [!NOTE] Phần mở rộng Enterprise
> `@nocobase/app-daemon` là thành phần hosting xuyên node dành cho nền tảng đa ứng dụng và đa khách thuê bản Enterprise. Nó chạy trên máy chủ Linux hoặc macOS từ xa (yêu cầu Node.js 24+), giám sát một App Host cùng tiến trình ở chế độ Managed trên từng máy chủ và cho phép ứng dụng Main điều phối các ứng dụng con cùng instance khách thuê trên nhiều máy.

Các đảm bảo kiến trúc cốt lõi của nó bao phủ bốn khía cạnh:

- **Ghi danh bằng token dùng một lần và tách biệt ba địa chỉ**: trình cài đặt xác minh tệp nén và ghi danh node bằng token dùng một lần (không bao giờ ghi xuống đĩa). Cấu hình tách rạch ròi địa chỉ lắng nghe cục bộ của Host, địa chỉ điều khiển nội bộ để Main gọi tới và địa chỉ công khai phục vụ người dùng, với lưu lượng quản trị đi qua kênh HTTPS / WSS có xác thực.
- **Khóa ổ dữ liệu độc quyền chống xung đột split-brain khi khởi động lại**: tiến trình con Host ở chế độ Managed giữ khóa độc quyền trên ổ lưu trữ trong suốt vòng đời. Sau khi Daemon gặp sự cố và khởi động lại, nó chờ khóa và nhật ký thao tác được giải phóng — từ chối khởi động nếu quá hạn để hai tiến trình không bao giờ cùng lúc làm hỏng chung một thư mục dữ liệu.
- **Điều phối tài nguyên, dung lượng và sao lưu**: định kỳ báo cáo CPU máy chủ, bộ nhớ nhận biết cgroup, dung lượng đĩa và mức sử dụng lưu trữ theo từng instance về Main, tự động phát hiện công cụ client cơ sở dữ liệu cục bộ (PostgreSQL, MySQL, MariaDB), đồng thời hỗ trợ truyền tệp sao lưu từ xa cũng như cập nhật trực tuyến chính sách thu hồi theo năng lực của node.
- **Luân chuyển có kiểm soát và tự động cập nhật an toàn**: hỗ trợ mặt phẳng điều khiển điều phối luân chuyển Host khi không có thao tác ghi nào đang diễn ra, và **chỉ riêng việc ngắt kết nối ngắn trên kênh quản trị không bao giờ làm gián đoạn lưu lượng hiện có của khách thuê**; hỗ trợ tự động cập nhật phiên bản theo lịch có độ trễ ngẫu nhiên (jitter) trong khi giữ lại bản cũ, tự động hoàn tác về bản phát hành trước và bỏ qua phiên bản lỗi nếu Host mới khởi động thất bại.

## Tài liệu liên quan

- Các giai đoạn khởi động nội bộ ứng dụng và thứ tự giải phóng scope: [Vòng đời khởi động](startup-lifecycle.md)
- Hợp nhất cấu hình năm tầng, `config.preview()` và cập nhật trực tuyến: [Tải cấu hình](configuration-loading.md)
- Hợp đồng production đơn node, biến môi trường và triển khai cụm: [Triển khai](../app/deployment.md)
- Các gói lõi và danh mục plugin thương mại: [Các gói lõi và plugin](../reference/packages-and-plugins.md)
- Hướng dẫn nền tảng đa ứng dụng Enterprise: [Sổ tay › Multi-app](../../manual/platform/multi-app.md)
- Cô lập đa khách thuê và vận hành node từ xa bản Enterprise: [Sổ tay › Đa khách thuê](../../manual/platform/multi-tenant/overview.md)
