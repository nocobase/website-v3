---
title: "Phụ kiện, vật tư tiêu hao và linh kiện"
description: "Quản lý phụ kiện, vật tư tiêu hao và linh kiện theo số lượng trong NocoITAM: ghi nhận tồn kho theo địa điểm, xuất cấp cho nhân sự hoặc địa điểm, lắp đặt vào thiết bị và nhận nhắc nhở khi tồn kho xuống dưới mức tối thiểu."
---

Các hạng mục như chuột, hộp mực in hay thanh RAM không được theo dõi từng chiếc riêng lẻ mà được quản lý theo số lượng. Ba nhóm này có cách luân chuyển khác nhau:

| Loại | Ví dụ | Khi xuất kho | Có thể thu hồi không |
| --- | --- | --- | --- |
| **Accessories** | Chuột, bàn phím, dock kết nối, tay đỡ màn hình | **Issue** cho một nhân sự hoặc địa điểm | Có, chọn **Return** để đưa lại vào kho |
| **Consumables** | Mực in, giấy in, pin | **Consume**, ghi nhận người nhận sử dụng | Không, đã dùng là hết |
| **Components** | Thanh RAM, ổ cứng, card đồ họa | **Install** vào một thiết bị | Có, chọn **Remove** để tháo trả lại kho |

Bất kỳ món đồ nào bạn cần theo dõi riêng số sê-ri, bảo hành và người sử dụng theo từng chiếc nên được quản lý dưới dạng [thiết bị](devices.md).

<span id="stock-and-locations"></span>
## Tồn kho và địa điểm

Một bản ghi tồn kho đại diện cho số lượng của một model tại một địa điểm cụ thể, chẳng hạn "Logitech MX Master 3S tại văn phòng Thượng Hải". Cùng một model đặt ở hai nơi sẽ tạo thành hai bản ghi riêng. Khi tạo bản ghi mới, bạn chọn model thì tên, danh mục và nhà sản xuất sẽ tự động điền theo; sau đó chọn địa điểm, người phụ trách rồi nhập số lượng cùng **Minimum stock**. Nếu để trống mức tối thiểu, hệ thống sẽ áp dụng **Default stock minimum** trong [ngưỡng nhắc nhở](settings.md#reminder-thresholds).

Trang chi tiết bản ghi hiển thị ba con số:

- **In stock**: số lượng hiện có thể xuất cấp, tiêu hao hoặc lắp đặt.
- **Out**: số lượng đã xuất cấp hoặc lắp đặt mà chưa thu hồi cùng danh sách người đang giữ; với vật tư tiêu hao là tổng số lượng đã sử dụng.
- **Stocked total**: tổng toàn bộ số lượng đã từng nhập kho.

Số lượng chỉ thay đổi thông qua các thao tác nghiệp vụ, và mọi biến động đều được ghi lại trong **Movements**:

- **Stock in**: nhập thêm số lượng thủ công, chẳng hạn lượng hàng sẵn có trước lần kiểm kê đầu tiên. Hàng mua qua đơn mua hàng sẽ tự động cộng vào bản ghi sẵn có hoặc tạo bản ghi mới khi [nhận hàng](purchases.md#receiving) và liên kết với đơn mua hàng; tab **Purchases** trên bản ghi liệt kê các đơn mua hàng đó cùng đơn giá.
- **Adjust quantity**: điều chỉnh số lượng khi kiểm kê thấy dư, tìm lại được, thất lạc, hư hỏng hoặc xóa sổ. Bạn cần chọn lý do; nếu lý do là Other thì bắt buộc nhập ghi chú. Số lượng giảm không được vượt quá tồn kho hiện có; hãy thu hồi phần đang xuất ra trước.

Khi tồn kho xuống dưới mức tối thiểu, mục "Accessories below minimum", "Consumables below minimum" hoặc "Components below minimum" sẽ xuất hiện trong **Needs attention** trên trang [Bảng điều khiển](workbench-and-reports.md#needs-attention). Phần đầu danh sách cũng thống kê số bản ghi dưới mức tối thiểu, số bản ghi đã hết hàng và tổng số lượng xuất ra trong tháng này.

## Xuất cấp và thu hồi

Trên trang bản ghi tồn kho, chọn **Issue** (với phụ kiện) hoặc **Consume** (với vật tư tiêu hao), chọn nhân sự hoặc địa điểm rồi nhập số lượng (không vượt quá tồn kho hiện có). Không thể xuất cấp cho nhân sự đã nghỉ việc.

Để thu hồi phụ kiện, mở **Movements**, chuyển sang **Out** rồi chọn **Return** trên dòng của người đang giữ; số lượng sẽ được cộng lại vào kho. Khi một nhân viên nghỉ việc, các phụ kiện họ đang giữ cũng được liệt kê trong mục **In their name** trên trang hồ sơ nhân sự và có thể thu hồi cùng lúc với thiết bị của họ; xem [Nghỉ việc và bàn giao](people.md#offboarding-and-handover).

## Lắp đặt vào thiết bị

Linh kiện chỉ có thể lắp đặt vào thiết bị. Trên trang bản ghi linh kiện, chọn **Install**, sau đó chọn thiết bị và số lượng; tab **Related assets** trên trang thiết bị sẽ liệt kê các linh kiện đang được lắp bên trong.

Để tháo linh kiện ra, tìm thiết bị tương ứng trong mục **Out** của **Movements** rồi chọn **Remove**; linh kiện sẽ quay trở lại kho. Khi một thiết bị được thanh lý, các linh kiện đang lắp trong đó sẽ tự động được trả về kho ngay khi đề xuất thanh lý được phê duyệt.
