---
title: Tổng quan
description: Tìm hiểu mục đích và cách vận hành của tính năng phê duyệt, sự khác biệt giữa Community và Pro, cách bắt đầu và tài liệu phù hợp cho từng vai trò.
---

NocoBase 3 tích hợp sẵn hệ thống phê duyệt cho doanh nghiệp. Mỗi quy trình phê duyệt có biểu mẫu riêng và có thể liên kết với dữ liệu nghiệp vụ. Các yêu cầu phê duyệt được điều hướng theo cơ cấu tổ chức và điều kiện nghiệp vụ, đồng thời máy chủ kiểm soát chặt quyền truy cập từng trường dữ liệu ở mỗi bước. Quy trình được quản lý theo phiên bản, nên khi phát hành phiên bản mới, các yêu cầu đang chạy vẫn không bị gián đoạn.

Việc tự cấu hình từng nút một cho các nhánh điều kiện phức tạp, phân quyền vai trò và liên kết dữ liệu vừa mất thời gian vừa dễ sai sót. NocoBase 3 kết hợp phê duyệt với khả năng điều phối bằng agent: bạn chỉ cần mô tả quy tắc nghiệp vụ bằng ngôn ngữ tự nhiên, agent sẽ tạo ra biểu mẫu, luồng xử lý, quyền trên từng trường và bộ kiểm thử tự động để quản trị viên rà soát và kích hoạt.

![Trình thiết kế phê duyệt hiển thị phiên bản hiện tại, luồng rẽ nhánh theo số tiền cùng phần cấu hình người phê duyệt và phương thức phê duyệt](https://static-docs.nocobase.com/v3/manual/foundation/approvals/approvals-designer-20261225.webp)

## Khi nào nên dùng phê duyệt

Nghỉ phép, thanh toán chi phí, mua sắm, hợp đồng hay sử dụng con dấu đều có thể chạy qua phê duyệt. Đây là lựa chọn phù hợp khi đáp ứng một trong các tiêu chí sau:

- Cần một hoặc nhiều người xác nhận theo từng bước, đồng thời lưu lại đầy đủ nhận xét và thời điểm xử lý.
- Quy tắc xử lý phụ thuộc vào điều kiện, chẳng hạn bổ sung bước tài chính phê duyệt khi vượt một ngưỡng số tiền nhất định.
- Mỗi bước được xem hoặc chỉnh sửa những thông tin khác nhau, chẳng hạn chỉ bộ phận tài chính mới được sửa số tiền.
- Kết quả phê duyệt cần cập nhật ngược vào dữ liệu nghiệp vụ, chẳng hạn tự động trừ ngân sách sau khi đơn mua sắm được duyệt.

Nếu chỉ cần một người đánh dấu xác nhận cho bản ghi, một trường trạng thái trên bảng nghiệp vụ là đủ.

## Cách phê duyệt vận hành

- **Một lõi, hai quy trình làm việc**: Community và Pro dùng chung lõi phê duyệt và định dạng gói phê duyệt. Community sử dụng agent cục bộ trong kho mã nguồn ứng dụng cùng bàn giao bằng Git; Pro bổ sung trình thiết kế luồng trên trình duyệt, agent trực tuyến và các tính năng cộng tác doanh nghiệp ngay trên cùng một lõi đó.
- **Điều phối bằng agent**: bạn mô tả yêu cầu nghiệp vụ bằng ngôn ngữ tự nhiên; agent cục bộ hoặc agent trực tuyến sẽ thiết kế biểu mẫu, luồng xử lý, người xử lý và phân quyền trường, sau đó chạy kiểm tra và kiểm thử trước khi bàn giao để bạn rà soát.
- **Phiên bản đã dùng sẽ không bị sửa đổi**: một khi phiên bản đã phát sinh yêu cầu, phiên bản đó không thể chỉnh sửa nữa mà mọi thay đổi sẽ đi vào phiên bản mới. Các yêu cầu đã gửi vẫn chạy hết theo quy tắc ban đầu.
- **Có thể liên kết dữ liệu nghiệp vụ**: dữ liệu yêu cầu được lưu tách biệt nên bạn không cần tạo sẵn bảng nghiệp vụ trước. Khi cần, các hook sẽ đọc hoặc ghi dữ liệu nghiệp vụ tại thời điểm gửi, phê duyệt, hủy hoặc các mốc sự kiện khác. Lõi bản Community chạy được các hook bàn giao cùng kho mã nguồn thao tác trên bảng nghiệp vụ cục bộ; góc nhìn Events trực tuyến, viết hook bằng agent và đồng bộ với hệ thống bên ngoài yêu cầu Pro.
- **Con người luôn giữ quyền quyết định**: agent có thể tạo, chỉnh sửa và kiểm thử quy trình phê duyệt. Tuy nhiên, việc bật phê duyệt, chuyển sang phiên bản mới cũng như duyệt hay từ chối yêu cầu luôn do con người trực tiếp thực hiện.

Về cấu trúc gói phê duyệt, các đảm bảo về dữ liệu và phân quyền, cũng như ranh giới CLI, xem [Tài liệu tham khảo lập trình › Tệp gói phê duyệt](reference/files.md).

## Community và Pro

Mẫu ứng dụng mặc định đi kèm tính năng phê duyệt của bản Community. Bản Pro mở rộng thêm trình thiết kế trực quan, agent trực tuyến và các tính năng cộng tác nâng cao. Cả hai phiên bản dùng chung lõi phê duyệt và định dạng dữ liệu, nên khi nâng cấp bạn vẫn giữ nguyên toàn bộ quy trình và yêu cầu hiện có.

| Khả năng | Community | Bổ sung trên Pro |
| --- | --- | --- |
| Xây dựng | Agent cục bộ | Trình thiết kế, agent trực tuyến |
| Kiểm thử | Kiểm tra và kiểm thử cục bộ | Mô phỏng, chạy kiểm thử trực tuyến |
| Người xử lý | Vai trò, người cụ thể, người đề xuất | Phòng ban, cấp trên, trường trên biểu mẫu |
| Nhiều người phê duyệt | Một người bất kỳ, tất cả, theo thứ tự | Theo tỷ lệ hoặc số lượng, gộp bước duyệt trùng |
| Khi trống người xử lý | Thao tác báo lỗi | Chuyển quản trị viên xử lý, tự động duyệt |
| Xử lý yêu cầu | Duyệt, từ chối, trả về, nhận xét | Chuyển tiếp, thêm người ký, nhắc duyệt, ủy quyền |
| Dữ liệu nghiệp vụ | Chạy hook bảng cục bộ đã bàn giao | Góc nhìn Events trực tuyến, skill viết hook, đồng bộ hệ thống bên ngoài |
| Xuất dữ liệu | Xem trực tuyến | In ấn, mẫu Word, xuất CSV |
| Phiên bản | Lịch sử, chuyển đổi, xóa | Sao chép, so sánh, nhập, xuất |
| Quản trị | Xem tất cả, chấm dứt yêu cầu | Gán lại, chỉ định người xử lý, bàn giao tác vụ |
| Thông báo | Mặc định toàn ứng dụng | Ghi đè theo từng quy trình và từng nút |

## Bắt đầu nhanh

1. **Mô tả nhu cầu**: cho agent biết ai là người tạo yêu cầu, ai phê duyệt và theo điều kiện nào, để agent [tạo quy trình phê duyệt](quickstart.md).
2. **Điều chỉnh luồng**: tiếp tục [yêu cầu agent chỉnh sửa](design-with-agent.md), hoặc sửa trực tiếp trong [trình thiết kế](designer.md) của bản Pro.
3. **Rà soát và kích hoạt**: kiểm tra lại luồng, người xử lý và kết quả kiểm thử, sau đó [bật quy trình phê duyệt](versions.md#bật-quy-trình-phê-duyệt).
4. **Gửi và xử lý yêu cầu**: người đề xuất và người xử lý làm việc trong [trung tâm phê duyệt](center.md).

## Tài liệu theo vai trò

| Vai trò | Nên đọc |
| --- | --- |
| Mới làm quen với phê duyệt | [Bắt đầu nhanh](quickstart.md) |
| Người thiết kế luồng | [Thiết kế cùng Agent](design-with-agent.md), [Trình thiết kế luồng](designer.md), [Phiên bản và phát hành](versions.md) |
| Quản trị viên phê duyệt | [Quản lý phê duyệt](manage.md), [Trung tâm phê duyệt](center.md), [Câu hỏi thường gặp](faq.md) |
| Cơ chế bên trong và khắc phục sự cố | [Tài liệu tham khảo lập trình › Tệp gói phê duyệt](reference/files.md), [Câu hỏi thường gặp](faq.md) |
| Lập trình viên ứng dụng và plugin | [Tài liệu tham khảo lập trình › Phát triển mở rộng](reference/extensions.md) |
