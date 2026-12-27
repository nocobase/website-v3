---
title: Vòng đời bản ghi
metaDescription: "Khai báo máy trạng thái cho bản ghi, điều kiện kiểm tra chuyển trạng thái, rẽ nhánh có điều kiện, bộ kích hoạt theo thời gian, luồng con song song và cô lập phiên bản trong NocoBase."
---

**Vòng đời bản ghi** quản lý cách các bản ghi nghiệp vụ — chẳng hạn như đơn hàng, yêu cầu mua sắm, phiếu hỗ trợ và hợp đồng — đi qua từng giai đoạn và phối hợp giữa các nhóm. Mọi trạng thái, bước chuyển trạng thái hợp lệ, điều kiện kiểm tra và bộ kích hoạt theo thời gian đều được khai báo trong code ứng dụng để giao diện, tác vụ định kỳ, agent nghiệp vụ và API cùng áp dụng một bộ quy tắc thống nhất và lưu vết đầy đủ từng bước.

## Khả năng cốt lõi

NocoBase cung cấp sẵn bộ máy vòng đời cho bản ghi đơn lẻ trong nền móng mã nguồn mở, đồng thời hỗ trợ điều phối luồng con song song từ phiên bản Professional trở lên:

![Ngăn kéo chi tiết đơn bán hàng hiển thị lịch sử chuyển trạng thái vòng đời bản ghi từ Draft qua In approval và Approved đến Shipped, kèm người thực hiện, thời điểm và ghi chú ở từng bước](https://static-docs.nocobase.com/v3/manual/foundation/lifecycle-order-detail-v2.webp)

| Khả năng | Chức năng mang lại |
| --- | --- |
| **Máy trạng thái và kiểm soát đồng thời** | Khai báo các giai đoạn, bước chuyển hợp lệ và kiểm tra điều kiện đầu vào (ai có quyền thao tác, trường nào bắt buộc nhập). Khi có nhiều thao tác đồng thời trên cùng một bản ghi, chỉ một chuyển trạng thái hợp lệ được chấp nhận |
| **Rẽ nhánh và tác vụ sau khi ghi nhận** | Điều hướng bản ghi dựa trên các trường dữ liệu như giá trị đơn hàng hoặc danh mục; chỉ gửi thông báo hoặc đồng bộ hệ thống ngoài sau khi trạng thái đã được ghi nhận, có hỗ trợ tự động thử lại |
| **Bộ kích hoạt theo thời gian** | Khai báo quy tắc quá hạn ngay trong định nghĩa vòng đời (ví dụ: nhắc nhân viên kinh doanh sau 7 ngày kể từ khi giao hàng và chuyển lên bộ phận tài chính sau 30 ngày) mà không cần viết script cron riêng |
| **Quản lý phiên bản định nghĩa và lịch sử** | Cập nhật định nghĩa vòng đời không làm gián đoạn các bản ghi đang chạy — chúng vẫn hoàn tất theo phiên bản lúc khởi tạo, và mọi bước chuyển trạng thái đều được ghi nhật ký |
| **Luồng con song song (Pro+)** | Tách các giai đoạn phức tạp thành những vòng đời con độc lập (rà soát pháp chế, kiểm tra tài chính, giao nhận), kết thúc luồng cha theo chính sách đã chọn (tất cả đạt, bất kỳ nhánh nào đạt hoặc đạt ngưỡng) và hỗ trợ hủy phối hợp cũng như khôi phục sau sự cố |

## Phân định ranh giới với phê duyệt và tác vụ định kỳ

- **Vòng đời bản ghi**: Toàn bộ máy trạng thái và các luồng con song song từ lúc tạo bản ghi cho đến khi hoàn tất.
- **Phê duyệt**: Các bước xem xét bởi con người trên một bản ghi (tuần tự, đồng thuận toàn bộ, bất kỳ ai duyệt, ủy quyền, gửi bản sao CC); một bước phê duyệt có thể đóng vai trò là một giai đoạn bên trong vòng đời.
- **Tác vụ định kỳ**: Các tác vụ bảo trì hoặc đồng bộ theo lô lặp lại định kỳ (chẳng hạn đối soát hằng ngày); xem thêm tại [Tác vụ định kỳ](schedules.md).

## Yêu cầu Coding Agent bổ sung vòng đời bản ghi

Vòng đời bản ghi không dùng màn hình quản trị cố định — coding agent của bạn sẽ khai báo chúng trong code thông qua Skills, rồi hiển thị trạng thái hiện tại, các thao tác hợp lệ và lịch sử chuyển trạng thái trực tiếp trên trang chi tiết nghiệp vụ:

```prompt
Thêm vòng đời cho Đơn bán hàng (Sales Orders):
- Các giai đoạn: Nháp, Chờ phê duyệt, Đã phê duyệt, Đã giao hàng, Đã thanh toán, Hoàn tất, cùng tùy chọn hủy trước khi giao hàng.
- Đơn hàng trên 100.000 USD phải qua phê duyệt trước. Nếu chưa thanh toán sau 7 ngày kể từ khi giao hàng, nhắc nhân viên kinh doanh lúc 9 giờ sáng các ngày làm việc; sau 30 ngày thì chuyển xử lý cho trưởng bộ phận tài chính.
- Hiển thị giai đoạn hiện tại, các thao tác được phép thực hiện và toàn bộ lịch sử chuyển trạng thái ngay trên trang chi tiết đơn hàng.
```

Với các luồng con song song liên phòng ban (Pro+), bạn chỉ cần mô tả các nhánh song song và quy tắc kết thúc:

```prompt
Khi một đơn đặt mua được gửi đi, khởi chạy đồng thời hai luồng con là Rà soát pháp chế và Rà soát tài chính; mỗi nhánh có thể yêu cầu chỉnh sửa và gửi lại độc lập.
Chuyển đơn đặt mua sang bước tiếp theo khi cả hai nhánh đều đạt; nếu một trong hai nhánh không đạt hoặc đơn bị rút lại, hủy nhánh còn lại và hiển thị sơ đồ thực thi cùng tiến độ từng nhánh trên trang chi tiết.
```

## Tài liệu liên quan

- Tác vụ nền định kỳ và hàng đợi: [Tác vụ định kỳ](schedules.md)
- Thông báo đa kênh khi chuyển trạng thái: [Thông báo](notifications.md)
- Tài liệu dành cho lập trình viên: [Phát triển › Quy trình nghiệp vụ](../../core/developing-apps/lifecycle.md) · [Điều phối vòng đời](../../core/using-plugins/collaboration/lifecycle-coordination.md)
