---
title: Môi trường lưu trữ
metaDescription: "Cấu hình môi trường Shared App Host và Docker, quản lý năng lực máy chủ, biến ứng dụng kiểm thử, phê duyệt triển khai cho môi trường được bảo vệ, rollback và vòng đời PR preview."
---

**Environments** lưu trữ các ứng dụng PR preview và ứng dụng kiểm thử dùng chung của đội nhóm để lập trình viên, kỹ sư QA và các bên liên quan có thể kiểm thử thay đổi mã nguồn và bản phát hành qua các URL riêng mà không cần dựng môi trường cục bộ.

![Chế độ chạy và chính sách vòng đời cho môi trường preview và kiểm thử](https://static-docs.nocobase.com/studio-en-environments-20261111-normal-2x.webp)

## Chế độ chạy

Quản trị viên tạo và quản lý các môi trường preview và kiểm thử trong mục **Environments**. Mỗi môi trường có mẫu URL, biến môi trường, chế độ chạy và chính sách giới hạn tải riêng:

- **Shared App Host (In process)**: Chế độ mặc định, thiết kế để triển khai gói nén artifact của ứng dụng. Studio vận hành nhiều ứng dụng bên trong một tiến trình con App Host dùng chung — gọn nhẹ, khởi động nhanh và rất phù hợp cho PR preview cũng như môi trường kiểm thử tiêu chuẩn.
- **Docker**: Thiết kế để triển khai artifact dạng container image, chạy mỗi ứng dụng kiểm thử trong một container tách biệt riêng.

Chế độ chạy của một môi trường không thể thay đổi sau khi đã tạo. Để chuyển từ gói nén artifact sang container image, hãy tạo một môi trường kiểm thử Docker mới. Các ứng dụng production chạy trên hạ tầng riêng của bạn chứ không chạy trên môi trường lưu trữ sẵn của Studio — xem [Phát hành](../release/overview.md).

### Thêm môi trường Shared App Host

1. Trong **Environments**, bấm **Add environment** và nhập tên cùng mã định danh (ví dụ: **Staging** và `staging`).
2. Chọn mục đích (**Previews** hoặc **Testing**) và chọn chế độ chạy **In process**.
3. Cấu hình mẫu URL công khai — chẳng hạn `https://apps.example.com/{appId}/` hoặc mẫu có tiền tố đường dẫn như `https://apps.example.com/test/{appId}/` (nếu dùng tên miền phụ, cần chuẩn bị trước DNS và chứng chỉ TLS, đồng thời cấu hình reverse proxy chuyển tiếp đúng đường dẫn).
4. Thiết lập giới hạn số lượng ứng dụng cùng các bộ hẹn giờ dừng nhàn rỗi và ngủ đông theo nhu cầu, rồi lưu lại.

### Thêm môi trường kiểm thử Docker

1. Xác nhận máy chủ Studio có thể kết nối tới Docker Engine cục bộ. Bật Docker trong mục `releases` của `config.yml`, chỉ định cổng lắng nghe (ví dụ dưới đây giả định reverse proxy và Studio chạy trên cùng máy chủ), sau đó khởi động lại Studio:

   ```yaml
   releases:
     docker:
       enabled: true
       host: 127.0.0.1
       port: 13200
   ```

2. Trong **Environments**, thêm một môi trường với mục đích **Testing** và chế độ chạy **Docker**. Nhập mẫu URL công khai (như `https://apps.example.com/{appId}/`) và cấu hình reverse proxy chuyển tiếp tên miền đó thẳng tới cổng lắng nghe của Docker (`127.0.0.1:13200` trong ví dụ này — cổng chính của Studio không làm proxy cho các request này).

   ![Chọn mục đích Testing, chế độ chạy Docker và nhập mẫu URL công khai](https://static-docs.nocobase.com/studio-en-test-host-20261218-c660b10226.webp)

3. Chọn hoặc thêm container registry gồm URL, namespace và thông tin đăng nhập để kéo image (image công khai hỗ trợ kéo ẩn danh), bấm **Test connection**, rồi lưu lại.
4. Triển khai một bản phát hành chứa artifact container image. Studio sẽ kiểm tra trạng thái (health check) của container mới trong quá trình triển khai; nếu kiểm tra thất bại, container cũ vẫn tiếp tục phục vụ lưu lượng mà không bị gián đoạn.

## Năng lực Shared App Host

Thẻ **Shared App Host capacity** trên trang **Environments** theo dõi bộ nhớ khả dụng và tải chạy đồng thời trên máy chủ. Các ứng dụng preview và kiểm thử chạy theo chế độ in-process dùng chung bộ nhớ của máy chủ Studio:

- Trước khi khởi chạy bất kỳ ứng dụng nào, Studio đều kiểm tra năng lực còn trống.
- Khi bộ nhớ cạn dần, Studio tự động dừng các ứng dụng nhàn rỗi đủ điều kiện để thu hồi bộ nhớ.
- Nếu không còn ứng dụng nhàn rỗi nào để thu hồi, giao diện sẽ báo đầy tải. Lúc này hãy thử lại sau, hạ mức trần số lượng ứng dụng hoặc rút ngắn thời gian chờ dừng nhàn rỗi, hoặc nâng cấp RAM cho máy chủ theo [Phần cứng và hoạch định năng lực](../setup/hardware.md).

## Quản lý ứng dụng kiểm thử

### Tạo mới và triển khai liên tục

Bạn có thể tạo ứng dụng kiểm thử từ **Environments**, từ trang **Releases** của dự án, hoặc để pipeline CI tự động tạo ở lần tải artifact đầu tiên. Hộp thoại triển khai cung cấp sẵn ba cách thiết lập: prompt để Agent thiết lập, sinh quy trình CI và lệnh CLI thủ công.

Để triển khai kiểm thử liên tục, hãy chọn sự kiện kích hoạt theo push lên branch hoặc theo Git tag trong bảng điều khiển triển khai, chỉ định môi trường kiểm thử đích và thư mục ứng dụng, rồi tạo quy trình CI tương ứng cho từng sự kiện. Sau khi triển khai, mở trang chi tiết ứng dụng để xem lịch sử triển khai và nhật ký khởi động, hoặc dừng, đánh thức hay xóa ứng dụng.

### Biến môi trường và dữ liệu mẫu

Biến cấp môi trường áp dụng cho mọi ứng dụng trong môi trường đó; biến cấp ứng dụng cùng tên sẽ ghi đè giá trị cấp môi trường. Nếu một lần triển khai thiếu biến bắt buộc, trang triển khai sẽ liệt kê rõ các biến còn thiếu.

Khi bật **Load sample data on deploy** trên một môi trường, cả lần triển khai đầu tiên lẫn các lần triển khai lại đều sẽ nạp phần dữ liệu mẫu chưa được ghi. Để tắt dữ liệu mẫu cho riêng một ứng dụng, đặt `APP_SAMPLE_DATA=false` trong danh sách biến của ứng dụng đó và bấm **Apply & restart**.

Ví dụ, để trỏ một ứng dụng kiểm thử quản lý kho tới một cơ sở dữ liệu PostgreSQL kiểm thử riêng:

1. Khởi tạo cơ sở dữ liệu kiểm thử cùng một tài khoản cơ sở dữ liệu có quyền đọc/ghi.
2. Mở ứng dụng kiểm thử đó trong **Releases**, chuyển sang tab **Variables**, rồi đối chiếu danh sách biến do artifact khai báo cùng các driver cơ sở dữ liệu được đóng gói trong ứng dụng.
3. Điền thông số kết nối cơ sở dữ liệu và thêm `DB_PASSWORD` ở dạng secret:

   ```dotenv
   DB_DIALECT=postgres
   DB_HOST=db.example.com
   DB_PORT=5432
   DB_DATABASE=inventory_test
   DB_USERNAME=inventory_app
   ```

4. Bấm **Apply & restart**, kiểm tra nhật ký khởi động để xác nhận cơ sở dữ liệu kết nối thành công, rồi tạo thử một bản ghi trong ứng dụng và tải lại trang để kiểm tra khả năng lưu bền vững.

![Kiểm tra biến ứng dụng và bấm Apply & restart](https://static-docs.nocobase.com/studio-en-app-vars-20261119-6810922c1e.webp)

Biến ứng dụng chỉ có tác dụng với đúng ứng dụng kiểm thử đó. Nếu cần giữ lại dữ liệu SQLite hiện có trước khi chuyển cơ sở dữ liệu, hãy di chuyển dữ liệu thủ công trước.

## Phê duyệt triển khai và rollback

### Môi trường được bảo vệ và quy trình phê duyệt

Với các môi trường kiểm thử dùng chung quan trọng, hãy bật tùy chọn **Protected** trong cài đặt môi trường và chỉ định người phê duyệt:

- Khi một thành viên có quyền triển khai gửi yêu cầu triển khai, một người phê duyệt khác sẽ xem xét ứng dụng đích và artifact trong [Inbox](../use/my-tasks.md#inbox) của mình rồi phê duyệt. Những người được chỉ định làm người phê duyệt có thể triển khai trực tiếp.
- Lệnh triển khai do Agent khởi tạo kế thừa quyền của thành viên kích hoạt, nhưng bước phê duyệt luôn bắt buộc do con người thực hiện.
- Ở môi trường không bảo vệ, Studio giữ lại thông tin đăng nhập quản trị viên khởi tạo sinh tự động cho đến khi ứng dụng bị xóa. Ở môi trường được bảo vệ, hãy sao chép thông tin này vào trình quản lý mật khẩu của đội nhóm, bấm **I've saved it** và xác nhận lần hai — Studio sẽ xóa vĩnh viễn thông tin đăng nhập đã lưu ngay lập tức.

### Rollback phiên bản

Chọn bất kỳ bản phát hành trước đó nào trong **Deployment history** của ứng dụng kiểm thử để rollback, hoặc chạy `nb-studio app rollback` từ CLI. Thao tác rollback tuân theo đúng quy tắc phê duyệt đã cấu hình trên môi trường.

> [!NOTE]
> Rollback chỉ khôi phục phiên bản ứng dụng chứ không hoàn tác các thay đổi trong cơ sở dữ liệu. Hãy sao lưu dữ liệu kiểm thử trước khi triển khai các thay đổi về lược đồ (schema). Sau khi rollback hoàn tất, các huy hiệu triển khai kiểm thử của nhiệm vụ sẽ tự động tính toán lại, còn trạng thái hoàn thành của nhiệm vụ giữ nguyên.

<span id="preview-lifecycle"></span>

## Vòng đời ứng dụng preview

Xem tất cả URL PR preview và trạng thái build trong một môi trường có mục đích **Previews**, hoặc xem riêng từng dự án tại **Releases › Previews** (xem [PR preview](../configure/pr-previews.md) để cấu hình build preview).

![Kiểm tra các bản PR preview và trạng thái build](https://static-docs.nocobase.com/studio-en-previews-20261111-normal-2x.webp)

Môi trường preview tích hợp sẵn của Studio áp dụng các quy tắc vòng đời mặc định sau (có thể điều chỉnh trong cài đặt năng lực và nhàn rỗi của môi trường):

| Điều kiện kích hoạt | Hành vi của hệ thống |
| --- | --- |
| Nhàn rỗi 10 phút | Dừng tiến trình ứng dụng để giải phóng bộ nhớ; tự động đánh thức ở lượt truy cập kế tiếp |
| Nhàn rỗi 24 giờ | Chuyển sang trạng thái ngủ đông và xóa các tệp đã giải nén nhưng vẫn giữ cấu hình và dữ liệu (lượt truy cập tiếp theo sẽ mất thêm chút thời gian để chuẩn bị lại tệp) |
| PR được merge, đóng hoặc hủy thủ công | Xóa vĩnh viễn ứng dụng preview cùng toàn bộ dữ liệu của nó |

Mặc định, hệ thống giữ tối đa 20 ứng dụng preview chạy đồng thời. Khi sử dụng trên phạm vi toàn đội, hãy cấu hình một tên miền preview riêng và một người dùng hệ thống bị giới hạn quyền — xem [Tham chiếu cấu hình](../reference/config.md#previews-and-release-artifacts).
