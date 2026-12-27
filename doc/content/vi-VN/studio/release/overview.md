---
title: Phát hành
metaDescription: Theo dõi bản xem trước PR, bản triển khai kiểm thử, luồng phiên bản theo Git tag và gói build trên trang Releases, nhận hướng dẫn triển khai production, ghi nhận phiên bản đang chạy và xử lý rollback.
---

Trang **Releases** của dự án gom toàn bộ quy trình bàn giao sau khi merge vào cùng một nơi. Bạn có thể xem bản xem trước PR, phiên bản đang chạy trên các môi trường kiểm thử, luồng phiên bản theo Git tag và các gói build — sau đó ghi nhận phiên bản production đang chạy sau khi triển khai lên hạ tầng riêng của mình để cả đội nắm rõ nhiệm vụ nào đã lên hệ thống thật và nhiệm vụ nào vẫn đang chờ phát hành.

![Theo dõi bản xem trước PR, triển khai kiểm thử và bàn giao phiên bản cho một dự án](https://static-docs.nocobase.com/studio-en-project-releases-20261111-normal-2x.webp)

## Quy trình bàn giao

Mở **Releases** từ thanh bên và chọn một dự án để theo dõi quá trình bàn giao qua bốn chặng:

| Chặng | Nội dung hiển thị | Thao tác chính |
| --- | --- | --- |
| Preview | Ứng dụng xem trước cô lập và trạng thái build của từng PR | Kiểm chứng thay đổi trước khi merge; xem [Bản xem trước PR](../configure/pr-previews.md) |
| Test | Commit hoặc phiên bản hiện đang chạy trên từng ứng dụng kiểm thử | Kiểm chứng thay đổi tích hợp sau khi merge; xem [Môi trường](../admin/environments.md) |
| Release | Các phiên bản Git tag gom theo luồng phiên bản kèm gói build sẵn sàng triển khai | Tạo lệnh phát hành, tải gói build hoặc triển khai lên môi trường kiểm thử |
| Production | Phiên bản đang chạy thực tế do đội của bạn ghi nhận | Lấy hướng dẫn triển khai và [ghi nhận phiên bản production](#record-a-production-version) sau khi triển khai |

Studio lưu trữ các ứng dụng xem trước và kiểm thử, còn **môi trường production chạy trên máy chủ riêng của bạn — Studio chỉ ghi nhận phiên bản đang chạy**. Trưởng dự án nhận thông báo nhắc các thay đổi đang chờ phát hành; các lỗi triển khai hoặc yêu cầu phê duyệt môi trường được bảo vệ sẽ gửi về [Inbox](../use/my-tasks.md#inbox).

## Cấu hình luồng phiên bản

Studio tự động nhận diện phiên bản từ Git tag và tính toán danh sách nhiệm vụ nằm trong từng phiên bản. Luồng phiên bản (version track) xác định những tag nào thuộc cùng một tuyến phát hành.

![Kiểm tra các phiên bản, nhiệm vụ đi kèm và gói build sẵn sàng triển khai](https://static-docs.nocobase.com/studio-en-versions-20261111-normal-2x.webp)

1. Mở **Project Settings › Code repositories** và chỉnh sửa mục **Version tracks**.
2. Chọn tiền tố được gợi ý từ các tag hiện có trong kho mã nguồn, hoặc nhập mẫu ký tự đại diện kết thúc bằng `*` (chẳng hạn `v*` hoặc `release-beta/*`).
3. Một kho mã nguồn có thể có nhiều luồng phiên bản miễn là các mẫu không chồng lấn nhau. Bạn có thể bật chế độ ẩn tiền tố để tên phiên bản gọn gàng hơn (ví dụ hiển thị `release-beta/1.2.0` thành `1.2.0`).

Nếu kho mã nguồn chưa có tag nào, hãy push tag phiên bản đầu tiên để bắt đầu theo dõi. Khi cập nhật quy tắc luồng phiên bản về sau, Studio sẽ tự động tính toán lại nhiệm vụ nào thuộc phiên bản nào mà vẫn giữ nguyên các gói build và lịch sử triển khai đã có.

## Tạo phiên bản và liên kết gói build

### Tạo và push tag phiên bản

1. Chọn dự án trên trang **Releases** và nhấp **How to release**.
2. Chọn luồng phiên bản, branch mục tiêu và commit cần phát hành (bạn có thể chọn ngay commit đang chạy trên ứng dụng kiểm thử hoặc dán toàn bộ mã SHA của commit).
3. Rà soát danh sách nhiệm vụ có trong phiên bản này cùng với các nhiệm vụ đã hoàn thành nhưng chưa được đưa vào.
4. Xác nhận số phiên bản, sao chép các lệnh Git được sinh sẵn rồi tạo và push tag trong kho mã nguồn của bạn.

Studio phát hiện các tag mới push qua webhook và đồng bộ định kỳ. Trước khi chốt bản phát hành, bạn có thể chạy [kiểm thử phát hành](../quality/runs.md) đối với các nhiệm vụ đang chờ và xem báo cáo cùng những vấn đề còn mở trước khi đưa lên production.

### Liên kết gói build và theo dõi thay đổi chờ phát hành

Mỗi phiên bản có thể gắn với một gói nén ứng dụng (tarball) hoặc một container image:

- **Gói nén ứng dụng (tarball)**: Build bằng `pnpm build --tar` cho ứng dụng NocoBase — phù hợp để triển khai lên máy chủ ứng dụng dùng chung của Studio hoặc cài lên máy chủ production bằng trình cài đặt (installer).
- **Container image**: Do quy trình CI hoặc coding agent build và push lên registry — phù hợp cho môi trường kiểm thử Docker hoặc các nền tảng container trên production.

Mở bất kỳ phiên bản nào để kiểm tra các gói build đã liên kết, tải tarball hoặc kích hoạt triển khai lên môi trường kiểm thử. Chế độ xem **Pending release** liệt kê các nhiệm vụ đã hoàn thành nhưng chưa lên production, đồng thời cho biết từng nhiệm vụ đã được triển khai lên môi trường kiểm thử hay chưa.

## Hướng dẫn triển khai production

Chọn dự án trong **Releases** và mở **Deployment guide** từ thẻ Production. Trưởng dự án chọn một phiên bản đã có sẵn gói build để sinh lệnh cài mới hoặc nâng cấp — hoặc sao chép một prompt làm sẵn để giao cho coding agent cục bộ:

![Lấy hướng dẫn triển khai production và ghi nhận phiên bản đang chạy](https://static-docs.nocobase.com/studio-en-production-guide-20261111-normal-2x.webp)

| Phương thức | Môi trường mục tiêu | Cách hoạt động |
| --- | --- | --- |
| Docker | Docker và Compose | Build image từ gói build hoặc kéo image đã đăng ký, sau đó khởi chạy ứng dụng |
| Installer | Node.js 24 và PM2 | Cài mới hoặc nâng cấp ứng dụng bằng `@nocobase/app-installer` |

Bạn nên build image và chạy triển khai ngay trong hạ tầng riêng của mình để cấu hình production, cơ sở dữ liệu và khóa bí mật luôn nằm hoàn toàn trong tầm kiểm soát. Luôn sao lưu cơ sở dữ liệu production trước khi nâng cấp, và kiểm tra lại đăng nhập cùng các luồng nghiệp vụ trọng yếu sau khi hoàn tất.

Để tự động hóa bước thực thi, bạn có thể chuyển hướng dẫn triển khai cho một coding agent cục bộ có quyền truy cập vào máy chủ production. Bản thân Studio không bao giờ tự triển khai trực tiếp lên production.

<span id="record-a-production-version"></span>

## Ghi nhận phiên bản production

Sau khi triển khai và kiểm chứng môi trường production hoạt động ổn định, hãy ghi nhận phiên bản vừa triển khai ở cuối hướng dẫn triển khai — hoặc chọn **Record as production version** trong menu thao tác mở rộng của phiên bản đó.

Studio sẽ tính toán các nhiệm vụ đã hoàn thành nằm trong Git commit tương ứng và đánh dấu chúng đã lên production. Thao tác ghi nhận chỉ lưu lại phiên bản production đã được đội xác nhận và không bao giờ kích hoạt bất kỳ lượt triển khai nào.

## Tính toán lại khi rollback production

Nếu cần rollback môi trường production, thực hiện theo đúng thứ tự sau:

1. Khôi phục container image trước đó trên máy chủ production, hoặc rollback về phiên bản mục tiêu bằng trình cài đặt.
2. Nếu đợt nâng cấp có kèm migration cơ sở dữ liệu, hãy khôi phục luôn bản sao lưu cơ sở dữ liệu trước khi nâng cấp.
3. Khi đã kiểm chứng production vận hành bình thường, ghi nhận lại số phiên bản vừa rollback vào Studio.

Studio lập tức tính toán lại quan hệ commit so với phiên bản production mới ghi nhận: những thay đổi không còn hiện diện trong phiên bản đang chạy sẽ bị gỡ dấu đã lên production và quay lại danh sách **Pending release**, trong khi trạng thái **Done** của từng nhiệm vụ vẫn được giữ nguyên.
