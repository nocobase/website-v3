---
title: Mức sử dụng
metaDescription: "Theo dõi chi phí ước tính, lượng token tiêu thụ và tỷ lệ trúng cache, phân tích chi phí theo từng nhiệm vụ và theo thành viên, đồng thời cấu hình đơn giá model trên 22 công cụ coding."
---

Bảng điều khiển Mức sử dụng tổng hợp chi phí ước tính, lượng token tiêu thụ và hiệu quả prompt cache trên toàn bộ lượt chạy của các agent — giúp đội ngũ kiểm soát mức đầu tư kỹ thuật theo dự án, runtime, model và người kích hoạt, phát hiện các nhiệm vụ tốn nhiều chi phí và tối ưu hóa cách sử dụng.

![So sánh chi phí trung bình và trung vị theo nhiệm vụ được nhóm theo ngày hoàn thành](https://static-docs.nocobase.com/studio-en-usage-20261220-5fe0d0c787.webp)

## Chỉ số tổng quan

Mở **Insights › Usage** từ thanh điều hướng bên trái. Studio tổng hợp dữ liệu theo ngày dương lịch dựa trên múi giờ địa phương của bạn và cho phép kết hợp các bộ lọc **Date range**, **Project**, **Runtime**, **Agent** và **Person** (người kích hoạt lượt chạy).

Bốn thẻ tóm tắt hiển thị ngay phía trên:

- **Estimated total cost**: Tổng chi phí ước tính trong phạm vi đã chọn, đi kèm tổng số lượt chạy.
- **Avg. cost per task**: Chi phí trung bình và trung vị trên các nhiệm vụ đã hoàn thành.
- **Input + output tokens**: Tổng lượng token đầu vào và đầu ra cùng mức trung bình trên mỗi nhiệm vụ.
- **Cache reads**: Tổng lượng token đọc từ cache, mức trung bình trên mỗi nhiệm vụ và **tỷ lệ trúng cache (cache hit rate)**.

Biểu đồ xu hướng bên dưới cho phép chuyển đổi giữa **Cost per task**, **Daily cost** và **Daily tokens**.

## Phân tích chi phí theo nhiệm vụ

Trong mục **Cost and usage per task**, chuyển sang **Average / median per task** để so sánh chi phí, lượng token tiêu thụ và số lượt chạy theo **Period**, **Runtime**, **Project** hoặc **Person**.

Studio nhóm các nhiệm vụ theo **ngày hoàn thành**, chỉ tính những nhiệm vụ kết thúc trong khoảng thời gian đã chọn, hiện vẫn ở trạng thái **Done** và có ít nhất một lượt chạy agent. Toàn bộ mức sử dụng trong suốt vòng đời nhiệm vụ — từ lúc tạo đến khi hoàn thành — đều được tính vào ngày hoàn thành đó.

Ví dụ: giả sử một nhiệm vụ tiêu tốn 3 USD vào ngày 29/11 và 2 USD vào ngày 2/12, sau đó hoàn thành vào ngày 3/12. Chế độ xem theo nhiệm vụ của tháng 12 sẽ ghi nhận 5 USD vào ngày 3/12, trong khi chế độ xem **Totals** của tháng 12 chỉ tính đúng 2 USD phát sinh thực tế trong tháng 12.

- Nếu một nhiệm vụ chạy qua nhiều runtime hoặc do nhiều người kích hoạt, Studio quy về runtime hoặc người có số lượt chạy nhiều nhất (nếu bằng nhau thì tính theo lượt chạy gần nhất).
- Các lượt chạy không có báo cáo mức sử dụng vẫn được tính vào tổng số lượt chạy. Nếu toàn bộ nhiệm vụ không có dữ liệu sử dụng nào được báo cáo, Studio sẽ bỏ qua phần chi phí và loại nhiệm vụ đó khỏi phép tính trung bình token.

## Chi tiết mức sử dụng

1. Chuyển sang thẻ **Totals**, mặc định nhóm chi phí, lượng token và số lượt chạy theo **Model**.
2. Đổi tiêu chí nhóm sang **Woken by** và mở rộng từng thành viên để xem số lượt chạy, thời lượng và chi phí ước tính của từng nhiệm vụ mà người đó đã kích hoạt trong kỳ.
3. Mở thẻ **Runs** trong một nhiệm vụ để kiểm tra lượng tiêu thụ thực tế theo từng model ở mỗi lượt chạy.

![Mở rộng một thành viên trong mục Woken by để kiểm tra mức sử dụng và chi phí từng nhiệm vụ trong kỳ](https://static-docs.nocobase.com/studio-en-usage-detail-20261220-7d665c58fd.webp)

**Cache reads** và **hit rate** phản ánh mức độ tái sử dụng hiệu quả của prompt caching. Duy trì tỷ lệ trúng cache cao trong các phiên chỉnh sửa nhiều vòng hoặc nhiệm vụ có ngữ cảnh dài sẽ giảm đáng kể chi phí trên mỗi nhiệm vụ.

Các lệnh gọi model không thuộc nhiệm vụ — chẳng hạn lập chỉ mục kho tri thức — được tách riêng vào mục **Other model usage** để không làm sai lệch chỉ số của nhiệm vụ.

## Cấu hình đơn giá model

Thành viên có quyền cấu hình giá model có thể nhấp **Set prices** để thiết lập đơn giá cho các model trên toàn bộ **22 công cụ coding được hỗ trợ**:

- Nhập đơn giá đầu vào (input), đầu ra (output), đọc cache (cache-read) và ghi cache (cache-write) trên mỗi triệu token, hoặc áp dụng quy tắc hàng loạt bằng khớp mẫu (pattern matching).
- Nhấp **Save** để tính lại chi phí ước tính theo bảng giá mới.
- Với các công cụ coding tính phí trọn gói hoặc theo gói thuê bao hàng tháng, đánh dấu là **Flat-rate / subscription (non-billable)**.

Model chưa cấu hình đơn giá sẽ hiển thị `—` ở cột chi phí. Các con số trên trang này là ước tính nội bộ phục vụ việc so sánh trong đội ngũ; luôn đối chiếu hóa đơn từ nhà cung cấp model để biết chi phí thanh toán thực tế.
