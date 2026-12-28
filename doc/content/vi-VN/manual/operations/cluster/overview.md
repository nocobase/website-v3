---
title: Tổng quan triển khai cụm
metaDescription: "Vận hành NocoBase 3 Enterprise trên nhiều instance phía sau bộ cân bằng tải: rà soát các điểm còn thiếu với Cluster readiness (/settings/distributed), thiết lập hạ tầng dùng chung và backend phân tán, đồng bộ cấu hình runtime và hoàn tất kiểm thử nghiệm thu trên hai instance."
---

Khi một instance đơn lẻ không còn đủ CPU, khả năng chịu tải đồng thời hoặc sức chống chịu sự cố — hoặc khi bạn cần dịch vụ vẫn hoạt động liên tục trong lúc dừng một node — bạn có thể chạy nhiều instance của cùng một ứng dụng NocoBase 3 phía sau bộ cân bằng tải. Mọi instance dùng chung một cơ sở dữ liệu, hệ thống lưu trữ chung và một URL công khai, thể hiện ra bên ngoài như một ứng dụng thống nhất.

Chỉ bật thêm tiến trình không biến một ứng dụng thành cụm phân tán. Nếu bộ nhớ đệm xác thực, tác vụ định kỳ, khóa đồng thời, thông điệp thời gian thực, lưu trữ tệp hay bộ sinh ID vẫn nằm cục bộ trong từng tiến trình, các yêu cầu liên tiếp rơi vào những instance khác nhau sẽ gây lệch phiên đăng nhập, chạy trùng tác vụ hoặc không đọc được tệp vừa tải lên. Hãy đi đúng trình tự: **đánh giá điểm thiếu trong Cluster readiness → chuyển sang hạ tầng dùng chung và backend phân tán → triển khai nhiều instance → kiểm chứng đầu-cuối trên hai instance thật**.

| Mô hình triển khai | Phù hợp nhất với | Hướng dẫn chi tiết |
| --- | --- | --- |
| **PM2 cluster / Docker Compose replicas** | Tận dụng đa nhân CPU trên một máy chủ hoặc các máy chủ Linux truyền thống | [PM2 cluster và Docker Compose](pm2-and-docker.md) |
| **Kubernetes / Helm** | Tính sẵn sàng cao trên nhiều node, tự phục hồi, cập nhật cuốn chiếu và điều phối container | [Triển khai với Kubernetes và Helm](kubernetes.md) |

## Khi nào cần triển khai cụm

- **Giữ mô hình đơn instance**: Các đội ngũ quy mô nhỏ và vừa, còn dư dả tài nguyên phần cứng và chấp nhận được khoảng bảo trì ngắn khi nâng cấp thường phù hợp hơn với thiết lập Docker hoặc PM2 đơn instance tại [Triển khai production](../deployment/overview.md).
- **Chuyển sang mô hình cụm**: Khi bạn cần mở rộng ngang qua nhiều nhân CPU hoặc nhiều máy chủ, chịu lỗi khi từng tiến trình hoặc node gặp sự cố, điều phối tác vụ nền và lịch chạy trên nhiều node, hoặc triển khai trên Kubernetes.

## Đánh giá mức độ sẵn sàng bằng Cluster readiness

Các ứng dụng bản Enterprise được cài và bật sẵn **Cluster readiness** (`@nocobase/app-plugin-cluster-readiness`), bổ sung trang chẩn đoán chỉ đọc **System settings › Cluster readiness** (`/settings/distributed`) giúp đối chiếu cấu hình thực tế của instance đang phản hồi với các yêu cầu chạy đa instance.

### Tóm tắt mức độ sẵn sàng và các hạng mục kiểm tra theo mức độ

![Tổng quan Cluster readiness chú thích kết luận và tiến độ sẵn sàng, các thẻ trạng thái dịch vụ dùng chung/đồng bộ/sinh ID và danh sách kiểm tra lọc theo mức độ kèm đoạn cấu hình sửa lỗi](https://static-docs.nocobase.com/v3/manual/operations/cluster-readiness-overview-annotated.webp)

1. **Kết luận và tiến độ sẵn sàng**: Tóm tắt ứng dụng đã sẵn sàng, gần sẵn sàng (còn mục cần xác nhận) hay đang bị chặn, đi kèm số lượng từng nhóm **Must fix**, **To confirm** và **Passed**.
2. **Các thẻ tổng quan môi trường**: Hiển thị trạng thái dịch vụ dùng chung, đồng bộ cấu hình và sinh ID rõ ràng trong nháy mắt, bấm một lần để mở ngăn kéo chi tiết.
3. **Danh sách kiểm tra lọc theo mức độ và đoạn cấu hình gợi ý**: Rà soát kết nối SQLite, ổ đĩa cục bộ, dịch vụ dùng chung đang chạy cục bộ, `workerId` Snowflake thủ công, thiếu `secrets.keys` hoặc `app.publicOrigin` và độ lệch đồng bộ runtime. Các plugin Enterprise khác (như [Nhật ký kiểm toán](../../foundation/audit-logs.md)) cũng tự đăng ký quy tắc kiểm tra tại đây, và khi mở rộng từng mục bạn có thể sao chép ngay đoạn cấu hình `config.yml` mẫu.

### Ngăn kéo dịch vụ dùng chung, đồng bộ cấu hình và sinh ID

Ba thẻ **Environment snapshot** ngay bên dưới phần tóm tắt làm nổi bật trạng thái runtime cốt lõi và mở ra các ngăn kéo chi tiết:

![Ngăn kéo chi tiết dịch vụ dùng chung mở rộng mục Caching, hiển thị adapter đang chạy, nơi sử dụng, plugin Redis Enterprise cần thiết và đoạn cấu hình config.yml có thể sao chép](https://static-docs.nocobase.com/v3/manual/operations/cluster-readiness-services.webp)

- **Chi tiết dịch vụ dùng chung**: Mở ngăn kéo liệt kê Caching, Concurrency locks, Background jobs, Queue, Realtime messages (và Message broker nếu được kích hoạt) cùng adapter hiện hành, nguồn cấu hình, phạm vi sử dụng, gói Enterprise tương ứng và đoạn cấu hình `config.yml` để chuyển đổi.
- **Chi tiết đồng bộ cấu hình**: Hiển thị `config.store.type`, `config.notifier.adapter`, phiên bản cấu hình hiện tại và tình trạng các node đang trực tuyến (độ trễ phiên bản, số lỗi hoặc độ lệch ở lớp triển khai/môi trường).
- **Sinh ID và các instance đang chạy**: Nhảy thẳng tới mục kiểm tra `workerId` khi dùng chế độ thủ công; khi `@nocobase/app-plugin-snowflake-worker` (gồm cả phần client) được đăng ký với `mode: auto`, trang sẽ hiển thị thêm bảng **Running instances** liệt kê host, PID, heartbeat và trạng thái. Với các slot ở trạng thái **Possibly lost** (mất heartbeat quá 2 phút), người vận hành có quyền rủi ro cao dành riêng cho con người `snowflakeWorker` có thể xem trước và giải phóng ID an toàn sau khi xác nhận tiến trình đó đã dừng hẳn.

### Phân quyền và giới hạn của công cụ chẩn đoán

- **Kiểm soát truy cập**: Trong mục **System settings** của [Vai trò và phân quyền](../../foundation/roles-and-permissions.md), trang này được bảo vệ bởi quyền `settings.distributed`, còn `GET /api/distributed/status` được bảo vệ bởi quyền `cluster.readiness` (**View cluster status**; khóa API có quyền này có thể gọi để giám sát từ bên ngoài). Phản hồi tuân theo lược đồ đóng, không bao giờ để lộ địa chỉ máy chủ, tên đăng nhập, mật khẩu hay token, và luôn trả kèm `Cache-Control: no-store`.
- **Chẩn đoán chỉ đọc không thay thế kiểm thử thực tế**: Bật Cluster readiness không tự cài plugin Redis và cũng không tự biến ứng dụng thành phân tán. Nó chỉ phản ánh **riêng instance vừa trả lời yêu cầu** và không thể thay cho bước kiểm thử hai instance. Khi mọi mục **Must fix** đã được xử lý xong, danh sách **Before going live** ở cuối trang sẽ mở ra để hướng dẫn kiểm chứng thủ công trên ít nhất hai instance.

## Chuẩn bị hạ tầng dùng chung và các plugin phân tán

### Cơ sở dữ liệu, lưu trữ tệp, bí mật và điểm truy cập dùng chung

Hãy chuẩn bị xong nền móng dùng chung trước khi khởi chạy instance thứ hai:

- **Cơ sở dữ liệu máy chủ dùng chung**: Kết nối mọi instance vào cùng một PostgreSQL, MySQL hoặc cơ sở dữ liệu máy chủ được hỗ trợ khác (tuyệt đối không sao chép tệp SQLite vào nhiều container). Di trú khỏi SQLite trước và cài driver cơ sở dữ liệu đích vào phần phụ thuộc của ứng dụng trước khi build.
- **Lưu trữ tệp dùng chung**: Tệp tải lên qua instance A phải đọc được từ instance B và từ các worker chạy nền. Hãy dùng lưu trữ đối tượng (như S3 hoặc Alibaba Cloud OSS, xem [Lưu trữ tệp](../../foundation/file-storage.md)) hoặc hệ thống tệp dùng chung đa node, đồng thời kiểm tra lại gắn kết ổ đĩa tường minh của từng tập hợp tệp — đổi `drive.default` không tự di chuyển tệp cũ và không ghi đè các ổ đĩa đã chỉ định riêng. Xem `APP_STORAGE_DIR` của từng instance thuần túy là thư mục tạm cục bộ.
- **Redis dùng chung (và RabbitMQ nếu sử dụng)**: Cấp phát Redis dùng chung cho Caching, Concurrency, Jobs, Queue và Realtime giữa các instance. Bật lưu bền vững và đặt `maxmemory-policy noeviction` trên Redis phục vụ Jobs và Queue để công việc trong hàng đợi không bao giờ bị đẩy ra ngoài. Nếu ứng dụng dùng Message Broker cho sự kiện miền hoặc tích hợp bên ngoài, hãy chuẩn bị thêm RabbitMQ dùng chung với một vhost riêng (các exchange, queue, binding và định tuyến dead-letter phải được quản trị viên RabbitMQ tạo trước).
- **Nhất quán khóa bí mật, URL công khai và namespace**: Mọi instance phải dùng chính xác cùng `secrets.keys`, khóa xác thực/phiên, `APP_PUBLIC_ORIGIN` và `APP_BASE_PATH`. Các replica trong cùng một môi trường phải dùng chung namespace Redis, `keyPrefix` của cache và vhost RabbitMQ, đồng thời tách biệt staging với production bằng các namespace và vhost riêng. Cấu hình reverse proxy hoặc bộ cân bằng tải giữ nguyên header giao thức, cookie và nâng cấp WebSocket (xem [Reverse proxy và HTTPS](../deployment/reverse-proxy.md)); sticky session không thể thay thế cho backend dùng chung.

### Cài đặt các plugin backend phân tán Enterprise theo nhu cầu

Cài đặt và đăng ký plugin ngay trong **kho mã nguồn ứng dụng** rồi build lại — không bao giờ cài gói trực tiếp bên trong container đang chạy hay thư mục phát hành. Chỉ bổ sung những backend mà ứng dụng thực sự cần theo báo cáo của Cluster readiness (cài và đăng ký plugin không tự động đổi mặc định từ `memory`; bạn vẫn phải chọn backend dùng chung trong `config.yml` của production):

| Năng lực | Thành phần sử dụng điển hình | Plugin Enterprise | Lưu ý quan trọng |
| --- | --- | --- | --- |
| **Caching** | Cache truy vấn, trạng thái tạm của xác thực, bộ đếm giới hạn tần suất | `@nocobase/app-plugin-caching-redis` | Dùng `providers` + `driver: redis`; nếu dùng trực tiếp `@nocobase/session`, cần chuyển thêm `session.default` |
| **Concurrency** | Khóa tài nguyên dùng chung, khóa chuyển tiếp transactional outbox của Message Broker | `@nocobase/app-plugin-concurrency-redis` | Giữ nguyên gói mã nguồn mở `@nocobase/app-plugin-concurrency`; bắt buộc khi dùng Message Broker có giao dịch |
| **Jobs** | [Tác vụ định kỳ](../../foundation/schedules.md), thông báo, đồng bộ hộp thư, lập chỉ mục kho tri thức | `@nocobase/app-plugin-jobs-redis` | Kiểm tra `scheduler.jobs`, `notification.jobs`, `mail.jobs` và `knowledge.jobs` xem có mục nào đang chỉ định cứng `memory` không |
| **Queue** | Tác vụ trễ, độ ưu tiên, giới hạn tần suất toàn cụm | `@nocobase/app-plugin-queue-redis` | Độc lập với Jobs; xử lý hết tác vụ tồn đọng cục bộ trước khi chuyển đổi |
| **Realtime** | Thông báo trong ứng dụng, cập nhật tiến độ, làm mới danh sách trực tiếp | `@nocobase/app-plugin-realtime-redis` | Redis Pub/Sub không cô lập theo chỉ số `db`; đặt `realtime.namespace` riêng cho từng môi trường |
| **Message Broker** | Sự kiện miền có giao dịch, truyền tin ra hệ thống ngoài | `@nocobase/app-plugin-message-broker-rabbitmq` | Giữ nguyên gói mã nguồn mở `@nocobase/app-plugin-message-broker`; tự kiểm tra exchange và queue đã tạo trước lúc khởi động |
| **Cấp phát Snowflake worker ID tự động** | Khóa chính dạng số trên nhiều replica | `@nocobase/app-plugin-snowflake-worker` | Cấp phát 32 slot `workerId` (`0`–`31`) qua cơ sở dữ liệu máy chủ mặc định; đảm bảo đồng bộ đồng hồ NTP |

Xem thứ tự đăng ký plugin và lược đồ `config.yml` đầy đủ tại [Phát triển › Lắp ráp plugin](../../../develop/framework/plugin-assembly.md), [Tham chiếu cấu hình](../../../develop/reference/configuration.md).

### Đồng bộ cấu hình runtime và tính nhất quán giữa các node

Dựa trên mô hình cấu hình phân lớp trong [Cấu hình ứng dụng](../configuration.md), giữ các node đồng nhất theo nguyên tắc:

- **Lớp cấu hình tĩnh giống hệt nhau**: Mount cùng một `config.yml` và cùng bộ biến môi trường cấu hình cho mọi replica, chỉ khác nhau ở các định danh riêng của từng instance (`APP_CONFIG_NODE_ID`, và `SNOWFLAKE_WORKER_ID` nếu cấp phát thủ công).
- **Lớp cấu hình động dùng chung**: Với mặc định `config.store.type: database`, cấu hình runtime lưu từ bất kỳ instance nào đều ghi vào cơ sở dữ liệu dùng chung và được các instance khác thăm dò mặc định mỗi 30 giây (`config.sync.pollIntervalMs`), hoặc phát tán ngay lập tức nếu đăng ký bộ thông báo dùng chung (`config.notifier.adapter`). Các đội GitOps nghiêm ngặt có thể đặt `config.store.type: none` để chạy hoàn toàn ở chế độ tĩnh.
- **Chẩn đoán đồng bộ**: Kiểm tra phiên bản cấu hình trên từng node đang chạy, cờ chờ khởi động lại và độ lệch lớp triển khai/môi trường bất cứ lúc nào tại ngăn kéo **Configuration sync** trong `/settings/distributed` hoặc qua lệnh `pnpm nocobase config status`.

## Quy trình triển khai thống nhất và kiểm thử hai instance

### Tách bước migration cơ sở dữ liệu khỏi lúc khởi động instance

Dù bạn chạy bằng PM2, Docker Compose hay Kubernetes, tuyệt đối không để nhiều replica đua nhau chạy migration hoặc seed lúc khởi động. Hãy tắt tường minh chế độ tự chạy trong `config.yml` trên production cho mọi kết nối được quản lý:

```yaml
database:
  connections:
    main:
      migrations:
        autoRun: false
      seeds:
        autoRun: false
```

Thực hiện đúng bốn bước tuần tự cho mọi lần triển khai đầu tiên hoặc nâng cấp:

1. **Kiểm tra và sao lưu**: Chuẩn bị một bản build hoặc image thống nhất, cấu hình production và các dịch vụ dùng chung, sau đó sao lưu cơ sở dữ liệu và tệp. Khi chuyển lần đầu từ đơn instance sang cụm, ngừng nhận yêu cầu mới và đợi xử lý hết tác vụ tồn đọng cục bộ.
2. **Chạy migration cơ sở dữ liệu đúng một lần**: Chạy `node dist/cli/index.js db apply --connection main --json` (hoặc `--all`) từ một lệnh riêng hoặc một Job chạy một lần. Nếu thất bại, dừng lại ngay và không khởi chạy các replica mới.
3. **Khởi chạy hoặc rollout các replica**: Sau khi migration thành công, khởi chạy toàn bộ replica và chờ `/main/api/healthz` báo khỏe mạnh.
4. **Hoàn tất kiểm thử trên hai instance**: Xác minh thực tế các tương tác liên instance trước khi định tuyến lưu lượng production.

<span id="two-instance-acceptance-checklist"></span>
### Danh sách kiểm tra nghiệm thu trên hai instance

Vượt qua `config check`, `/api/healthz` và `/settings/distributed` vẫn chưa chứng minh được các instance phối hợp đúng với nhau. Trước khi chuyển lưu lượng production, hãy kiểm tra toàn bộ các hạng mục áp dụng trên hai instance thật (Instance A và Instance B) cùng kết nối vào một bộ dịch vụ dùng chung:

| Hạng mục | Kết quả quan sát kỳ vọng |
| --- | --- |
| **Xác thực, phân quyền và khóa bí mật** | Đăng nhập trên Instance A vẫn hợp lệ khi yêu cầu được điều hướng sang Instance B với cùng phân quyền; đăng xuất sẽ hủy phiên trên cả hai |
| **Lưu trữ tệp** | Tệp tải lên qua A tải xuống được qua B với cùng kiểm tra phân quyền, và các tác vụ nền đọc tệp đính kèm bình thường |
| **Caching và khóa đồng thời** | Thao tác ghi/xóa cache dùng chung trên A phản ánh ngay trên B; các yêu cầu đồng thời vào A và B trên cùng tài nguyên có khóa vẫn loại trừ lẫn nhau đúng chuẩn |
| **Jobs và Queue** | Tác vụ gửi vào A được B xử lý bình thường; tác vụ định kỳ chỉ chạy một lần mỗi chu kỳ chứ không chạy lặp theo số replica |
| **Realtime và WebSocket** | Trình duyệt kết nối vào B nhận được thông báo trong ứng dụng hoặc sự kiện tiến độ phát từ A và tự khôi phục trạng thái sau khi kết nối lại |
| **Sinh ID và đồng bộ cấu hình** | Thao tác chèn bản ghi đồng thời trên A và B không trùng ID; thiết lập trực tuyến lưu trên A có hiệu lực trên B trong đúng chu kỳ đồng bộ |
| **Chuyển đổi dự phòng (Failover)** | Dừng một instance nhưng yêu cầu và phiên đăng nhập vẫn tiếp tục hoạt động trơn tru trên instance còn lại |

## Triển khai bằng coding agent

Trước khi sửa code hoặc mở rộng quy mô, hãy yêu cầu coding agent cục bộ thực hiện rà soát chỉ đọc bằng Cluster readiness Skill đi kèm:

```prompt
Tôi dự định chạy ứng dụng này dưới dạng hai instance phía sau bộ cân bằng tải với cùng một URL công khai.
Hãy kiểm tra cấu hình hiện tại, các plugin đã đăng ký, lưu trữ tệp và các phân hệ nghiệp vụ, sau đó liệt kê toàn bộ thành phần trạng thái cục bộ (cơ sở dữ liệu, caching, khóa đồng thời, jobs, queue, realtime, message broker, lưu trữ tệp, sinh ID và cấu hình runtime) cần chuyển sang backend dùng chung, kèm danh sách plugin Enterprise tương ứng. Gửi danh sách kiểm tra trước mà không chỉnh sửa tệp hay triển khai.
```

Khi kế hoạch đã được xác nhận và cơ sở dữ liệu dùng chung, Redis, lưu trữ đối tượng cùng quyền truy cập máy chủ đã sẵn sàng, hãy giao phần triển khai và kiểm chứng cho agent (giữ các thông tin bí mật trong tệp cục bộ hoặc biến môi trường thay vì đưa vào prompt):

```prompt
Hãy thực hiện kế hoạch chuẩn hóa cụm đã xác nhận và kiểm chứng trên hai instance tại môi trường staging của chúng ta.
Thông tin kết nối cơ sở dữ liệu dùng chung, Redis, lưu trữ đối tượng và máy chủ đích nằm trong thư mục triển khai cục bộ.
Cài đặt và đăng ký các plugin phân tán Enterprise cần thiết, tắt tự động chạy migration khi khởi động, chạy migration cơ sở dữ liệu một lần, khởi chạy hai replica và kiểm tra đầy đủ mọi hạng mục trong danh sách nghiệm thu hai instance — bao gồm đăng nhập liên instance, truy cập tệp, lịch chạy không bị lặp, truyền tin thời gian thực và thử dừng một replica. Báo cáo kết quả thực tế cho từng hạng mục.
```

## Tài liệu liên quan

- Chạy nhiều tiến trình hoặc container trên máy chủ Linux: [PM2 cluster và Docker Compose](pm2-and-docker.md)
- Triển khai, rollout và đóng gói Helm chart trên Kubernetes: [Triển khai với Kubernetes và Helm](kubernetes.md)
- Cấu hình phân lớp, kho runtime và xoay vòng `secrets.keys`: [Cấu hình ứng dụng](../configuration.md)
- Triển khai đơn instance cơ bản và reverse proxy HTTPS: [Tổng quan triển khai production](../deployment/overview.md), [Cấu hình reverse proxy và HTTPS](../deployment/reverse-proxy.md)
- Tài liệu đa instance và plugin phân tán ở tầng code: [Phát triển › Lắp ráp plugin](../../../develop/framework/plugin-assembly.md), [Tham chiếu cấu hình](../../../develop/reference/configuration.md)
