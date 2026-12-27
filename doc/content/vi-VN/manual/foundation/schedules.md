---
title: Tác vụ định kỳ
metaDescription: "Tìm hiểu các khả năng của Tác vụ định kỳ trong NocoBase — tác vụ nghiệp vụ lặp lại, chống chạy chồng lấn, lịch sử chạy đã ẩn dữ liệu nhạy cảm, chạy lại thủ công và lập lịch đa phiên bản qua Redis — cùng cách giám sát trong System settings."
---

**Tác vụ định kỳ** vận hành ổn định các tác vụ nghiệp vụ và bảo trì lặp lại — chẳng hạn đối soát đơn hàng hằng ngày, kiểm tra quá hạn, đồng bộ ERP/tài chính theo chu kỳ và các tác vụ dọn dẹp tích hợp sẵn. Tác vụ được khai báo bằng code từ plugin hoặc do coding agent của bạn xây dựng, đi kèm sẵn cơ chế chống chạy chồng lấn, lịch sử chạy đã lọc bỏ dữ liệu nhạy cảm, khả năng chạy lại thủ công và lập lịch trên cụm nhiều phiên bản, tất cả được theo dõi từ bảng điều khiển quản trị tập trung.

- **Lối vào quản trị**: **System settings › Schedules** (`/main/settings/automation/schedules`)

## Tính năng cốt lõi và mặc định an toàn

- **Tự động đồng bộ, không gây nhiễu**: Các tác vụ nghiệp vụ và tác vụ bảo trì hệ thống cần quản trị viên theo dõi sẽ tự động đồng bộ khi ứng dụng khởi động, còn các tác vụ thăm dò nội bộ dưới mức một phút sẽ được ẩn đi.
- **Chỉ đọc theo mặc định**: Các tác vụ dọn dẹp và bảo trì tích hợp sẵn không thể bị tạm dừng hoặc kích hoạt nhầm. Nút điều khiển chỉ xuất hiện khi một tác vụ nghiệp vụ chủ động khai báo cho phép và quản trị viên có quyền **Manage**:
  - **Bật / tắt**: Trạng thái tạm dừng được lưu bền vững qua các lần khởi động lại và triển khai mà không cắt ngang lượt đang chạy;
  - **Run now**: Kích hoạt ngay một lượt chạy thủ công, ghi nhận vào [Nhật ký kiểm toán](audit-logs.md) mà không làm lệch lịch định kỳ hay tiêu tốn giới hạn số lần chạy.
- **Chống chồng lấn và cụm nhiều phiên bản**: Mặc định áp dụng **bỏ qua nếu lượt chạy trước vẫn đang thực thi**. Môi trường phát triển cục bộ dùng backend `memory`; cụm nhiều nút (cluster) chuyển sang backend Redis dùng chung để mỗi chu kỳ chỉ chạy trên duy nhất một phiên bản (với các thao tác ghi ra hệ thống ngoài hoặc tính phí, vẫn cần đảm bảo tính lũy đẳng trong code nghiệp vụ).

## Giám sát và lịch sử chạy

Theo dõi danh sách tác vụ nghiệp vụ và bảo trì hệ thống, bộ kích hoạt, thời điểm chạy kế tiếp và kết quả gần nhất trong tab **Tasks** (các tác vụ lỗi được làm nổi bật ở đầu danh sách):

![Trang System settings › Schedules hiển thị các tác vụ nghiệp vụ và bảo trì, bộ kích hoạt, thời điểm chạy tiếp theo và trạng thái](https://static-docs.nocobase.com/v3/manual/foundation/schedules-tasks-v2.webp)

Chuyển sang tab **Run history** để lọc lịch sử thực thi của mọi tác vụ theo trạng thái (**Succeeded / Failed / Skipped / Interrupted / Queued / Running**), nguồn kích hoạt và khoảng thời gian; xem bản tóm tắt JSON đã lọc dữ liệu nhạy cảm (tự động che các khóa như `password`, `token`, `secret`, `key`); đồng thời nhấn **Rerun** cho các lượt chạy lỗi hoặc bị gián đoạn được phép chạy lại mà vẫn giữ nguyên bản ghi lỗi ban đầu để đối soát kiểm toán:

![Tab Run history của Schedules liệt kê thời gian theo lịch, tác vụ, nguồn kích hoạt, trạng thái, thời lượng và chi tiết](https://static-docs.nocobase.com/v3/manual/foundation/schedules-runs-v2.webp)

Trong tab **Runtime configuration**, bạn có thể kiểm tra backend lập lịch, tình trạng các hàng đợi nghiệp vụ đang hoạt động (số tác vụ chờ, đang chạy, trễ hạn, thất bại của phê duyệt, thông báo, email và kiểm toán) và điều chỉnh thời gian lưu trữ lịch sử ngay trên giao diện (mặc định **90 ngày** và **1.000 lượt chạy mỗi tác vụ**, ưu tiên giữ lại các bản ghi lỗi và bị gián đoạn).

## Hàng đợi, message broker và khóa đồng thời

Bên cạnh các tác vụ định kỳ, NocoBase cung cấp thêm ba khối thực thi nền bổ trợ trên cùng một nền móng (coding agent của bạn sẽ tích hợp vào code khi cần):

- **Hàng đợi tác vụ bền vững (`Queue`)**: Xử lý các tác vụ bất đồng bộ theo yêu cầu (nhập/xuất dữ liệu hàng loạt, tạo báo cáo) có hỗ trợ độ trễ, mức ưu tiên, tự động thử lại và không mất dữ liệu khi khởi động lại; cụm nhiều phiên bản dùng chung backend hàng đợi Redis.
- **Message broker giao dịch (`Message Broker` / RabbitMQ)**: Truyền sự kiện liên phân hệ và tích hợp hệ thống ngoài tin cậy với cơ chế Outbox / Inbox tích hợp sẵn (chỉ phát sự kiện sau khi cơ sở dữ liệu commit thành công và tự khử trùng lặp khi tiếp nhận). Phiên bản Enterprise tích hợp thêm RabbitMQ với publisher confirms, tự động kết nối lại và dead-letter queue.
- **Khóa đồng thời và giới hạn tần suất (`Concurrency`)**: Khóa phân tán theo tên có tự động gia hạn (ngăn trừ tiền hai lần hoặc tranh chấp đồng thời) và bộ giới hạn tần suất toàn cụm dựa trên Redis dùng chung.

## Phân quyền quản trị

Trong [Vai trò và phân quyền](roles-and-permissions.md), phân hệ Schedules tách riêng quyền truy cập trang với quyền **View** và **Manage** của `scheduler.schedules` (tạm dừng, chạy ngay, chạy lại, chỉnh thời gian lưu trữ — nhóm quyền nhạy cảm), và mọi thao tác quản lý đều được lưu vết trong [Nhật ký kiểm toán](audit-logs.md).

## Yêu cầu coding agent thêm tác vụ định kỳ

```prompt
Thêm tác vụ định kỳ đối soát đơn hàng hằng ngày chạy lúc 2:00 sáng theo múi giờ Asia/Ho_Chi_Minh:
So sánh các đơn hàng đã thanh toán của ngày hôm trước với chứng từ thu tiền, gắn cờ các khoản chênh lệch và trả về bảng tóm tắt số lượng.
Hiển thị dưới dạng tác vụ nghiệp vụ trong Schedules, cho phép quản trị viên tạm dừng và chạy thủ công, bỏ qua nếu lượt trước chưa xong, đảm bảo chạy lại trong cùng một ngày không tạo bản ghi chênh lệch trùng lặp, và gửi thông báo trong ứng dụng cho quản trị viên tài chính khi xảy ra lỗi.
```

## Tài liệu liên quan

- Cấp quyền quản lý tác vụ định kỳ: [Vai trò và phân quyền](roles-and-permissions.md)
- Tra cứu vết thao tác trên tác vụ định kỳ: [Nhật ký kiểm toán](audit-logs.md)
- Thiết lập Redis đa phiên bản và triển khai cụm: [Triển khai cụm](../operations/cluster/overview.md) · [Cấu hình ứng dụng](../operations/configuration.md)
- Tài liệu lập trình viên: [Phát triển › Bộ lập lịch](../../core/using-plugins/automation/scheduler.md) · [Tác vụ nền](../../core/developing-apps/background-tasks.md)
