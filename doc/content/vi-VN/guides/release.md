---
title: Phát hành lên production
metaDescription: "Lấy đợt ra mắt tính năng kiểm kê thiết bị làm ví dụ: triển khai lên môi trường staging do Studio lưu trữ sau khi merge để cả đội dùng thử trước, chọn các issue của đợt phát hành từ danh sách chờ phát hành và gắn tag trong kho mã nguồn, sau đó triển khai lên máy chủ riêng theo hướng dẫn của Studio rồi ghi nhận phiên bản production đang chạy."
deprecated: true
---

Khi dự án đã nằm trong Studio, mọi chặng đưa sản phẩm lên vận hành đều hiển thị rõ trên trang **Releases** của dự án: thay đổi đang ở môi trường nào, đợt phát hành này gồm những issue nào và môi trường production đang chạy phiên bản nào.

Studio chỉ lưu trữ môi trường xem trước (preview) và môi trường staging. Môi trường production chạy trên máy chủ riêng của bạn. Studio không kết nối trực tiếp vào máy chủ đó mà chỉ cung cấp hướng dẫn triển khai và ghi nhận phiên bản production đang chạy.

| Giai đoạn | Nơi vận hành | Thời điểm cập nhật |
| --- | --- | --- |
| Preview | Do Studio lưu trữ | Mỗi PR, đã thiết lập ở bước [Đưa dự án vào Studio](bring-into-studio.md) |
| Staging | Do Studio lưu trữ | Sau mỗi lần merge, do CI tự động build và triển khai |
| Release | Kho mã nguồn | Khi bạn tạo một tag trong kho mã nguồn khớp với tuyến phát hành |
| Production | Máy chủ của bạn | Triển khai theo hướng dẫn triển khai, sau đó ghi nhận phiên bản trong Studio |

![Trang Releases của dự án: bốn giai đoạn Preview, Staging, Release và Production, kèm danh sách các issue chờ phát hành ở bên dưới](https://static-docs.nocobase.com/20261030-studio-project-releases.webp)

## 1. Triển khai lên staging sau khi merge

Staging là nơi cả đội dùng thử trước khi đưa lên vận hành chính thức. Quản trị viên thêm các môi trường lưu trữ tại **Hosted environments**. Xem thêm [Môi trường triển khai](../studio/admin/environments.md).

Mở trang **Releases** của dự án `itam-lite` và nhấp **Deployment guide** ở cột **Staging**. Nhập `itam-lite-staging` làm app ID, chọn môi trường staging, sau đó nhấp **Connect CI** tại dòng **Connect CI**. Từ lúc đó, CI của kho mã nguồn sẽ tự động build, tải gói build lên và triển khai sang staging sau mỗi lần merge.

![Triển khai staging: giao cho agent, kết nối CI hoặc tự chạy lệnh](https://static-docs.nocobase.com/20261030-studio-staging-deploy.webp)

Sau khi kết nối xong, merge thêm một PR nữa và staging sẽ tự cập nhật. Hãy mời Xu Ning (đồng nghiệp khối nghiệp vụ) chạy thử quy trình thực tế ngay trên staging: khởi tạo một đợt kiểm kê cho một vị trí, nhờ người bên hỗ trợ IT kiểm tra một vài thiết bị, kết thúc đợt kiểm kê rồi xem kết quả cùng danh sách sai lệch. Nếu có điểm nào chưa ổn, hãy tạo một issue mới trong Studio.

**Tiêu chí hoàn thành**: cột **Staging** trên trang **Releases** hiển thị phiên bản đang chạy trên staging, và Xu Ning đã chạy hoàn tất một đợt kiểm kê trên staging.

## 2. Xem danh sách issue chờ phát hành

Mục **Pending release** ở cuối trang **Releases** liệt kê các issue đã hoàn thành nhưng chưa được phát hành, còn cột **Where it is** cho biết từng issue đang ở trạng thái **In staging** hay **Not deployed yet**. Trước mỗi lần phát hành, hãy rà soát tại đây để nắm chính xác những gì sắp lên production. Lúc này danh sách hiển thị hai issue là kiểm kê thiết bị và thanh lý thiết bị.

## 3. Thiết lập tuyến phát hành

Tuyến phát hành (release line) quy định những tag nào được tính là một bản phát hành, chẳng hạn `v*`. Mở **Settings › Code repositories** của dự án, chỉnh sửa mục **Release lines** cho `itam-lite` và nhập `v*`. Nếu chưa cấu hình tuyến phát hành, cột **Release** sẽ nhắc bạn thiết lập trước.

## 4. Gắn tag và phát hành phiên bản

Tại cột **Release**, nhấp **How to publish**:

1. Chọn kho mã nguồn `itam-lite` và tuyến phát hành `v*`.
2. Ở mục **Based on staging environment**, chọn môi trường staging bạn vừa thiết lập. Commit mục tiêu chính là commit đang chạy trên staging.
3. Bạn có thể điều chỉnh **Suggested tag**, ví dụ đặt thành `v1.1.0`.
4. Kiểm tra mục **Included issues** và các issue chưa được đưa vào, xác nhận cả tính năng kiểm kê thiết bị lẫn thanh lý thiết bị đều đã nằm trong đợt này.
5. Nhấp **Copy commands** rồi chạy các lệnh đó trong kho mã nguồn `itam-lite`.

![Phát hành phiên bản: chọn tuyến phát hành và môi trường staging, kiểm tra danh sách issue đi kèm và sao chép các lệnh gắn tag](https://static-docs.nocobase.com/20261030-studio-publish-pending.webp)

Ngay khi tag được push lên, Studio sẽ tự nhận diện và cập nhật trạng thái các issue đi kèm.

**Tiêu chí hoàn thành**: kho mã nguồn đã có tag `v1.1.0`, cột **Release** hiển thị phiên bản này, và hai issue kiểm kê thiết bị cùng thanh lý thiết bị không còn nằm trong mục **Pending release**.

## 5. Triển khai lên máy chủ của bạn

Tại cột **Production**, nhấp **Deployment guide**, chọn phiên bản `v1.1.0` và chọn **Docker** hoặc **Installer** phù hợp với máy chủ của bạn. Phần 1 đã dùng Docker, nên hãy chọn Docker.

Chúng tôi khuyến nghị dùng tùy chọn **Let your agent deploy it**: sao chép prompt gửi cho coding agent của bạn. Agent cần có quyền SSH vào máy chủ. Agent sẽ tải gói build về, build image, tạo cấu hình, sao lưu cơ sở dữ liệu trước khi nâng cấp và cuối cùng kiểm tra ứng dụng đã truy cập được bình thường hay chưa.

![Hướng dẫn triển khai: chọn phiên bản và phương thức, sau đó gửi prompt cho agent](https://static-docs.nocobase.com/20261030-studio-deploy-guide.webp)

Khi triển khai xong, nhấp **I have deployed it — record as v1.1.0**. Cột **Production** sẽ hiển thị phiên bản đang chạy trên production và cho biết đang chậm hơn bản mới nhất bao nhiêu phiên bản.

> [!NOTE] Bản phát hành đầu tiên trong Studio
> Khi production chưa có phiên bản nào được ghi nhận, hướng dẫn triển khai sẽ đưa ra bộ lệnh cài đặt mới từ đầu. Vì `itam-lite` đã được triển khai từ Phần 1, khi gửi prompt cho coding agent hãy bổ sung thêm: `itam-lite` đã chạy sẵn trên máy chủ, hãy xử lý đây như một lượt nâng cấp, sao lưu cơ sở dữ liệu trước và giữ nguyên cấu hình cùng dữ liệu hiện có.

Chỉ trưởng dự án mới có quyền xem hướng dẫn triển khai và ghi nhận phiên bản đã triển khai.

**Tiêu chí hoàn thành**: môi trường production của `itam-lite` đang chạy `v1.1.0`, cột **Production** ghi nhận đúng phiên bản đó, và quản lý tài sản có thể khởi tạo đợt kiểm kê quý đầu tiên ngay trên production.
