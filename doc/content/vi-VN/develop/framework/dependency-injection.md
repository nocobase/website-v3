---
title: Container Dependency Injection
metaDescription: "Tìm hiểu sâu kiến trúc của @nocobase/service-provider: máy trạng thái bốn trạng thái của ServiceContainer, định danh đối tượng ServiceToken và sự cố phân tách bản sao kép, ranh giới phối hợp của ServiceProvider, ràng buộc runtime giữa client/server và test double."
---

`@nocobase/service-provider` cung cấp mô hình container service và hợp đồng token thống nhất cho cả server (`Application.container`) lẫn client (`ClientApplication.container` / `services`) của NocoBase 3.

Khác với các framework dựa vào decorator (`@Injectable`), `reflect-metadata` hoặc quét tự động ngầm, NocoBase 3 chủ động chọn **thiết kế tường minh, gọn nhẹ và không có ma thuật lúc build**: các đối tượng `ServiceToken` định kiểu chặt chẽ đóng vai trò khóa tra cứu, mỗi instance ứng dụng sở hữu một `ServiceContainer` singleton khởi tạo lười độc lập, và các `ServiceProvider` nối việc đăng ký service vào vòng đời ứng dụng. Server và trình duyệt duy trì các container và vòng đời hoàn toàn tách biệt; đối tượng trong bộ nhớ không bao giờ được chia sẻ qua mạng.

> [!TIP]
> Trang này dành cho lập trình viên muốn hiểu cơ chế hoạt động bên dưới của container hoặc xử lý các sự cố phụ thuộc giữa nhiều gói. Để xem hướng dẫn từng bước viết service cho ứng dụng, hãy đọc [Service và container phía Server](../app/server/services-and-container.md) và [Service và container phía Client](../app/client/services-and-container.md). Để xem đầy đủ rào chắn pha và thứ tự khởi động ba runtime, hãy đọc [Vòng đời khởi động](startup-lifecycle.md). Để xem các token tích hợp sẵn, hãy đọc [Service token](../reference/service-tokens.md).

::figure di-container | Container Dependency Injection và mô hình định danh token trong NocoBase 3

## Máy trạng thái `ServiceContainer` và các đảm bảo cốt lõi

Ở cấp độ kiểu, container tách thành góc nhìn tra cứu chỉ đọc `ServiceResolver` (dành cho factory nghiệp vụ và ngữ cảnh bị giới hạn) và giao diện liên kết đầy đủ `ServiceContainer` (dành cho việc đăng ký bên trong `ServiceProvider.register()`):

| Phương thức | Giao diện | Hành vi và ranh giới |
| --- | --- | --- |
| `instance(token, value)` | `ServiceContainer` | Liên kết một đối tượng có sẵn và chuyển thẳng sang trạng thái `created`; ném lỗi nếu liên kết trùng |
| `singleton(token, factory)` | `ServiceContainer` | Đăng ký factory khởi tạo lười đồng bộ ở trạng thái `pending`; khởi tạo và lưu cache singleton trong lần `resolve()` đầu tiên |
| `has(token)` | `ServiceResolver` | Kiểm tra token đã được đăng ký hay chưa mà không gọi factory |
| `resolve(token)` | `ServiceResolver` | Trả về instance; ném lỗi ngay nếu chưa đăng ký, gặp phụ thuộc vòng tròn hoặc đã thất bại trước đó |
| `resolveIfCreated(token)` | `ServiceResolver` | Chỉ trả về instance khi liên kết đang ở trạng thái `created`, ngược lại trả về `undefined` (không bao giờ kích hoạt khởi tạo hoặc ném lại lỗi cũ) |

Mỗi liên kết đi qua bốn trạng thái như minh họa trong sơ đồ (`pending` → `creating` → `created` / `failed`), đảm bảo bốn nguyên tắc lúc chạy:

- **Từ chối liên kết trùng lặp**: gọi lại `instance()` hoặc `singleton()` cho cùng một token sẽ ném lỗi `Service "<name>" is already registered.`, ngăn việc đăng ký sau âm thầm ghi đè đăng ký trước.
- **Phát hiện phụ thuộc vòng tròn**: trong lúc factory chạy, token của nó giữ trạng thái `creating` trên ngăn xếp phân giải; nếu lời gọi phân giải lồng nhau chạm bất kỳ token nào đã nằm trên ngăn xếp, container lập tức ném lỗi kèm chuỗi vòng tròn đầy đủ (`A -> B -> A`).
- **Lưu cache lỗi vĩnh viễn**: nếu factory ném lỗi, liên kết chuyển sang `failed` và lưu cache đúng lỗi gốc đó; các lần `resolve()` sau sẽ ném lại đúng lỗi này thay vì âm thầm thử khởi tạo lại. Cơ chế kết nối lại hoặc phục hồi dự phòng phải nằm bên trong bản thân service.
- **Factory bắt buộc đồng bộ**: một factory `singleton` phải trả về instance service một cách đồng bộ và không được thực hiện I/O cơ sở dữ liệu hay mạng; hãy đặt phần khởi tạo bất đồng bộ trong `ServiceProvider.boot()` hoặc `start()`.

Luôn dùng `app.container` do host cung cấp trong mã ứng dụng và plugin; không bao giờ tạo container toàn cục riêng cho từng yêu cầu, trang hoặc plugin.

## Định danh đối tượng `ServiceToken` và phân tách bản sao kép giữa các gói

`createServiceToken<T>(name)` kiểm tra `name` không rỗng rồi trả về một đối tượng bị đóng băng `Object.freeze({ name })`. Bên trong, `ServiceContainer` lưu các liên kết trong `Map<ServiceToken<unknown>, ServiceBinding>`, đối khớp khóa bằng **so sánh tham chiếu đối tượng (`===`)** thay vì chuỗi `name`:

- Gọi `createServiceToken('orders.service')` hai lần sẽ tạo ra hai đối tượng khác biệt không bao giờ khớp nhau trong container;
- `name` chỉ phục vụ cho thông báo lỗi và chẩn đoán phụ thuộc vòng tròn.

Trong bối cảnh nhiều gói hoặc plugin, nếu việc cài đặt phụ thuộc hoặc đóng gói (bundling) sinh ra hai bản sao vật lý của cùng một module, `tokenA` do provider đăng ký và `tokenB` do bên tiêu thụ import sẽ không khớp tham chiếu và ném lỗi `Service "..." is not registered.` (đối chiếu nửa dưới sơ đồ). Framework ngăn tình trạng này bằng ba quy tắc kỹ thuật (xem [Quy ước dự án](../reference/project-conventions.md) và [Mở rộng Server](../plugins/extensions/server.md)):

1. **Xuất hợp đồng duy nhất**: gói cung cấp định nghĩa giao diện và token trong một module hợp đồng riêng rồi xuất lại từ subpath công khai; bên tiêu thụ chỉ import từ đường xuất công khai đó, không bao giờ tự tạo lại token hoặc import sâu vào tệp mã nguồn nội bộ.
2. **Đồng nhất instance bằng `peerDependencies`**: plugin phải khai báo `@nocobase/service-provider` và mọi plugin cung cấp token trong `peerDependencies` để chúng cùng phân giải về một instance module runtime dùng chung duy nhất của host.
3. **Đánh dấu external cho import runtime khi build**: cấu hình build plugin phải đánh dấu các subpath phụ thuộc runtime là external để chúng không bao giờ bị gộp nội tuyến thành một bản sao riêng.

## Ranh giới phối hợp giữa `ServiceProvider` và container

`ServiceProvider` là điểm vào thống nhất để ghi liên kết vào container và móc nối vào quá trình khởi động cũng như tắt ứng dụng. Để xem đầy đủ cơ chế điều phối rào chắn pha, ưu tiên boot và trình tự khởi động ba runtime, hãy đọc [Vòng đời khởi động](startup-lifecycle.md). Khi làm việc với container, cần tuân thủ ba quy tắc:

- **Đăng ký toàn bộ liên kết đồng bộ trong `register()`**: mọi liên kết `instance()` và `singleton()` đều phải đăng ký xong trước khi pha đồng bộ kết thúc; khi bắt đầu khởi động, registry bị đóng băng và không thể thêm provider động nữa.
- **Luôn dùng `resolveIfCreated()` trong lúc tắt**: nếu quá trình khởi động lỗi giữa chừng, runtime gọi `shutdown()` theo thứ tự ngược trên mọi provider đã đi qua. Dùng `resolveIfCreated()` đảm bảo bạn chỉ dọn dẹp những singleton thực sự đã được khởi tạo, tránh vô tình kích hoạt khởi tạo lười chỉ để đóng nó lại.
- **Chỉ giải phóng tài nguyên tự sở hữu**: không bao giờ đóng các service framework dùng chung mượn từ container (như `DatabaseManager` hay service ghi log) bên trong `shutdown()`.

## Ranh giới Client/Server và test double

### Ràng buộc runtime giữa Client và Server

Cả hai runtime dùng chung đúng một bản cài đặt container, nhưng chịu ràng buộc tương ứng từ mô hình kết xuất trình duyệt của React và mô hình xử lý yêu cầu đồng thời của Node.js:

| Khía cạnh | Client (`ClientApplication`) | Server (`Application`) |
| --- | --- | --- |
| **Vai trò container** | `ServiceProvider` chạy bên ngoài cây kết xuất React để quản lý các service cấp ứng dụng xuyên trang và dọn dẹp tài nguyên; `React Provider` cung cấp ngữ cảnh UI bên trong cây thành phần, tách bạch hai trách nhiệm | `ServiceProvider` lắp ráp các service singleton dùng chung toàn tiến trình cho route HTTP, lệnh CLI và tác vụ chạy nền |
| **Ranh giới trạng thái và đồng thời** | `useService(token)` chỉ trả về tham chiếu service đồng bộ; nó không theo dõi thay đổi thuộc tính và không kích hoạt kết xuất lại. Trạng thái khả biến điều khiển UI phải bắc cầu qua `useSyncExternalStore` với các snapshot ổn định về tham chiếu | Singleton được dùng chung giữa mọi yêu cầu đồng thời; **tuyệt đối không lưu dữ liệu theo từng yêu cầu trên thuộc tính của instance** (người dùng hiện tại, giao dịch đang mở `tx`, `RepositoryPolicy`, `AbortSignal`). Luôn truyền tường minh chúng qua tham số phương thức |
| **Lan truyền danh tính và phân quyền** | Được các service frontend mang theo nhất quán cùng phiên trình duyệt | Lệnh CLI và tác vụ nền không có phiên trình duyệt; mỗi điểm vào phải khởi tạo tường minh chủ thể (actor) và chính sách dữ liệu khi gọi service nghiệp vụ (xem [Đọc và ghi dữ liệu với Repository](../app/database/repositories.md)) |

### Test double dưới ràng buộc không cho phép ghi đè

Vì `ServiceContainer` từ chối liên kết cùng một token hai lần, test double phải được tiêm vào trong giai đoạn **lắp ráp** thay vì chỉnh sửa liên kết có sẵn sau khi đã khởi động. Trên thực tế, kiểm thử chia thành ba cấp theo độ chi tiết:

1. **Kiểm thử đơn vị thuần (bỏ qua container)**: truyền trực tiếp phụ thuộc giả vào hàm khởi tạo của lớp nghiệp vụ mà không tốn chi phí container hay vòng đời.
2. **Kiểm thử container cô lập**: khởi tạo riêng `new ServiceContainer()`, liên kết sẵn các đối tượng giả lập bằng `instance()`, rồi gọi `register()` / `shutdown()` của provider cần kiểm tra để xác minh khởi tạo lười, tái sử dụng singleton và dọn dẹp.
3. **Kiểm thử tích hợp lắp ráp**: khởi chạy container thật và đường ống đăng ký plugin qua bộ công cụ kiểm thử ứng dụng để các lỗi phân tách bản sao kép token hoặc thiếu đăng ký không thể lọt qua kiểm thử đơn vị cô lập (xem [Kiểm thử](../plugins/delivery/testing.md)).

## Tài liệu liên quan

- Trình tự khởi động ba runtime, rào chắn pha toàn cục và hoàn tác khi lỗi: [Vòng đời khởi động](startup-lifecycle.md)
- Lắp ráp plugin ba runtime và thứ tự React Provider: [Lắp ráp plugin](plugin-assembly.md)
- Các service token tích hợp sẵn của framework: [Service tokens](../reference/service-tokens.md)
- Hướng dẫn thực hành ứng dụng: [Máy chủ › Dịch vụ và container](../app/server/services-and-container.md), [Client › Dịch vụ và container](../app/client/services-and-container.md)
- Hướng dẫn mở rộng plugin: [Phát triển plugin › Mở rộng Server](../plugins/extensions/server.md), [Phát triển plugin › Mở rộng Client](../plugins/extensions/client.md)
