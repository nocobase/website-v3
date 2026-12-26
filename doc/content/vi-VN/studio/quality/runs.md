---
title: Chạy kiểm thử
metaDescription: "Kiểm tra điều kiện tiên quyết, khởi chạy kiểm thử chất lượng thủ công hoặc theo lịch với bốn loại kiểm thử, theo dõi thực thi song song các chiều đánh giá và xử lý điểm chặn hoặc hủy bỏ."
---

Kiểm thử chất lượng có thể tự động chạy theo lịch hoặc ngưỡng số lượng nhiệm vụ của dự án, hoặc được khởi chạy thủ công bất kỳ lúc nào — chẳng hạn trước khi phát hành hay sau khi hoàn tất một tính năng quan trọng. Sau khi bắt đầu, toàn bộ các chiều được chọn sẽ thực thi song song trên các runner khả dụng và cập nhật tiến độ trực tiếp về nhiệm vụ kiểm thử.

## Trước khi bắt đầu

Hãy bảo đảm các điều kiện tiên quyết sau đã sẵn sàng trước khi chạy kiểm thử:

- Dự án đã kết nối kho mã nguồn và đang chạy trên Studio Enterprise Edition.
- Có ít nhất một agent đang bật và một [Runtime](../configure/runtimes.md) trực tuyến khả dụng.
- Với lượt chạy thủ công, người khởi chạy cần có quyền truy cập dự án cùng quyền tạo nhiệm vụ, chạy kiểm thử chất lượng và tải lên tệp đính kèm. Các lượt chạy theo lịch và tự động kế thừa quyền của [người phụ trách được cấu hình cho loại kiểm thử đó](settings.md#settings-by-test-type).

## Khởi chạy một đợt kiểm thử

Để nắm phạm vi và chính sách kích hoạt mặc định của cả bốn loại kiểm thử, xem [Bốn loại kiểm thử](overview.md#test-types). Bảng dưới đây tóm tắt khả năng khởi chạy thủ công:

| Loại kiểm thử | Khởi chạy thủ công |
| --- | --- |
| Daily | Chỉ chạy theo lịch; nếu muốn kiểm thử ngay các nhiệm vụ cụ thể, hãy chạy loại Custom |
| Release | Khả dụng bất kỳ lúc nào khi có nhiệm vụ đang chờ phát hành |
| Project | Khả dụng bất kỳ lúc nào, bao quát toàn bộ kịch bản cốt lõi và toàn bộ mã nguồn |
| Custom | Chọn các nhiệm vụ đã hoàn thành cụ thể hoặc toàn bộ mã nguồn dự án, cho phép tùy chỉnh lại các chiều kiểm thử cho riêng lượt chạy đó |

Cách khởi chạy kiểm thử thủ công:

1. Mở thẻ **Quality** của dự án (hoặc chuyển tới dự án qua mục **Develop › Quality** trên thanh bên).
2. Nhấp **Run test** rồi chọn **Release**, **Project** hoặc **Custom**.
3. Với kiểm thử Custom, chọn các nhiệm vụ đã hoàn thành cần bao phủ (hoặc chọn toàn bộ mã nguồn dự án) và điều chỉnh các chiều kiểm thử khi cần.
4. Gửi yêu cầu và mở nhiệm vụ kiểm thử vừa tạo để theo dõi quá trình thực thi.

![Chọn phạm vi và các chiều kiểm thử khi khởi chạy đợt kiểm thử chất lượng](https://static-docs.nocobase.com/studio-en-quality-new-20261111-normal-2x.webp)

Studio chốt cứng phạm vi kiểm thử và phiên bản skill của từng chiều ngay tại thời điểm tạo đợt kiểm thử. Các thay đổi sau đó trong cài đặt chất lượng của dự án không ảnh hưởng đến những lượt kiểm thử đang chạy; hãy khởi chạy đợt kiểm thử mới để áp dụng phạm vi hoặc tiêu chuẩn mới.

## Theo dõi tiến độ kiểm thử

Ngay khi nhiệm vụ kiểm thử được tạo, Studio điều phối quá trình thực thi theo bốn giai đoạn:

1. Xác định commit cần kiểm thử và tự động bỏ qua những chiều không bị ảnh hưởng bởi các thay đổi.
2. Phân công một agent cho từng chiều đang hoạt động và chạy song song trên các runner.
3. Mỗi chiều tự dựng môi trường kiểm thử và dữ liệu kiểm thử cô lập riêng, chạy các công cụ kiểm tra rồi gửi kết quả gốc cùng bằng chứng về máy chủ.
4. Khi tất cả các chiều hoàn tất, máy chủ Studio tổng hợp kết quả thành một báo cáo bàn giao thống nhất.

Một số chi tiết thực thi quan trọng cần lưu ý:

- **Chuẩn bị dữ liệu kiểm thử**: Với các ứng dụng hỗ trợ bộ dữ liệu kiểm thử dựng sẵn, agent sẽ nạp bộ dữ liệu tương ứng thông qua `APP_TEST_DATA` trước khi khởi động ứng dụng cô lập (ví dụ `quality` cho kiểm tra phân quyền và nghiệp vụ, hoặc `perf` cho kiểm thử tải hiệu năng).
- **Phạm vi kiểm thử chức năng**: Các đợt kiểm thử Daily, Release và Custom theo phạm vi nhiệm vụ chỉ chạy các tệp kiểm thử tự động được thêm hoặc chỉnh sửa trong các PR liên quan (và ghi nhận xác minh thủ công khi không có tệp kiểm thử nào thay đổi). Kiểm thử Project và Custom toàn bộ mã nguồn chạy toàn bộ bộ kiểm thử.
- **Chỉ đọc đối với mã sản phẩm**: Các đợt kiểm thử chất lượng không bao giờ chỉnh sửa mã sản phẩm. Những kỳ vọng nghiệp vụ chưa rõ ràng được ghi nhận ở mục **Questions**, còn các hạng mục bị chặn do thiếu môi trường, tài khoản hoặc dữ liệu được đánh dấu rõ là **Unverified** kèm lý do cụ thể.

Bạn có thể theo dõi trạng thái từng chiều, số hạng mục đã kiểm tra và thời lượng từng giai đoạn theo thời gian thực tại **Quality › Testing issues** hoặc [Nhiệm vụ của tôi](../use/my-tasks.md). Trong thẻ bản ghi kiểm thử ở trang tổng quan Quality, nhấp **View all** để mở danh sách đầy đủ theo bộ lọc hiện tại.

![Danh sách nhiệm vụ kiểm thử hiển thị trạng thái thực thi thời gian thực theo từng chiều](https://static-docs.nocobase.com/studio-en-quality-runs-20261111-normal-2x.webp)

## Xử lý điểm chặn và hủy kiểm thử

- **Tháo gỡ điểm chặn**: Nếu đợt kiểm thử tạm dừng do thiếu runtime trực tuyến, thiếu quyền dự án hoặc thiếu tài khoản kiểm thử, hãy bổ sung những gì còn thiếu rồi phản hồi trực tiếp trong phần bình luận của nhiệm vụ kiểm thử để tiếp tục. Người phụ trách có thể trả lời các câu hỏi về kỳ vọng nghiệp vụ ngay tại [Nhiệm vụ của tôi](../use/my-tasks.md) hoặc [Theo dõi tiến độ](../use/follow-progress.md).
- **Hủy một đợt kiểm thử**: Nếu không còn cần lượt kiểm thử đang chạy, bạn có thể hủy trực tiếp nhiệm vụ kiểm thử đó. Kết quả do các chiều đã hoàn thành gửi về vẫn được giữ nguyên, còn những chiều chưa xong sẽ được đánh dấu là **Cancelled**.

Khi lượt kiểm thử hoàn tất, hãy mở [Báo cáo kiểm thử](reports.md) để rà soát bằng chứng và thúc đẩy xử lý các vấn đề phát hiện được.
