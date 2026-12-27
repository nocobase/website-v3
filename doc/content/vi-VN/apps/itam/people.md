---
title: "Nhân sự, nhân viên mới và người nghỉ việc"
description: "Xem các thiết bị, phụ kiện và suất bản quyền đứng tên từng nhân viên trong NocoITAM, chuẩn bị thiết bị cho nhân viên mới theo bộ thiết bị nhận việc, cũng như thu hồi tài sản và bàn giao bản ghi khi nhân viên nghỉ việc."
---

Nhân sự là các nhân viên có tên trong sổ tài sản, được quản lý tại **Reference data › People**. Nhân viên không có tài khoản NocoITAM; chỉ đội CNTT mới đăng nhập vào hệ thống, và hồ sơ nhân sự của một nhân sự CNTT được kết nối với tài khoản của họ thông qua **Linked user account**.

Trường **Status** của một nhân sự tự động cập nhật theo mốc ngày: là **Joining** trước ngày nhận việc, chuyển sang **Left** khi đến ngày nghỉ việc, và là **Active** trong thời gian còn lại. Trường **Position** được chọn từ danh sách vị trí của phòng ban tương ứng, và hệ thống đối khớp bộ thiết bị nhận việc theo phòng ban và vị trí đó.

## Tài sản một nhân sự đang giữ

Tab **In their name** trên trang của một nhân sự liệt kê mọi tài sản đang đứng tên họ:

- **Devices**: các thiết bị được cấp phát hoặc cho mượn, cùng các thiết bị đã được đặt trước cho họ.
- **Accessories, consumables and components**: các phụ kiện đã cấp phát cho họ và vật tư tiêu hao họ đã nhận.
- **Entitlement seats**: các suất bản quyền đã gán cho họ.

Bạn có thể thu hồi trực tiếp từng dòng, chẳng hạn chọn **Return** với thiết bị hoặc **Reclaim** với suất bản quyền. Đánh dấu nhiều dòng để thực hiện **Take back** cùng lúc; trạng thái và vị trí tiếp nhận thiết bị trả về chỉ cần nhập một lần. Thiết bị đang sửa chữa chỉ có thể trả về sau khi quá trình sửa chữa hoàn tất.

<span id="onboarding-kits-and-preparing-joiners"></span>
## Bộ thiết bị nhận việc và chuẩn bị cho nhân viên mới

**Bộ thiết bị nhận việc** quy định những gì một nhân viên mới cần được trang bị. Bạn thiết lập mục này trong tab **Onboarding kits** tại **Reference data › Departments**:

- Mỗi phòng ban có một **Department default kit**. Phòng ban chưa thiết lập bộ riêng sẽ dùng bộ của phòng ban cấp trên.
- Từng vị trí trong phòng ban có thể dùng bộ mặc định của phòng ban hoặc bật **Own kit** — thao tác này sao chép bộ mặc định để bạn tùy chỉnh lại.
- Mỗi hạng mục trong bộ gồm loại tài sản, tiếp đến là một model cụ thể, một danh mục (bất kỳ model nào trong danh mục đó) hoặc một sản phẩm phần mềm, cùng số lượng tương ứng.

Khi bạn tạo một nhân sự mới trong **Reference data › People** kèm phòng ban, vị trí và ngày nhận việc trong tương lai, họ sẽ trở thành nhân viên mới. Họ xuất hiện trong cột **Staff changes** trên [Workbench](workbench-and-reports.md#workbench) cho đến khi được trang bị đầy đủ. Trường **Onboarding owner** của nhân viên mới là nhân sự CNTT phụ trách chuẩn bị thiết bị, mặc định là người đã nhập hồ sơ đó. Những người có ngày nhận việc cách thời điểm nhập quá 30 ngày về trước được ghi nhận là nhân viên hiện hữu và không chuẩn bị theo bộ thiết bị nhận việc.

Ở đầu tab **In their name** của nhân viên mới là thẻ **Onboarding**, liệt kê từng hạng mục trong bộ thiết bị nhận việc kèm tiến độ "N of M prepared":

- **Chọn từ tồn kho**: với thiết bị, hệ thống ưu tiên các máy ở văn phòng làm việc của nhân viên mới có thời hạn bảo hành dài nhất; với phụ kiện và vật tư tiêu hao, chọn lô tồn kho đủ số lượng; với bản quyền phần mềm, chọn bản quyền còn suất trống. Suất bản quyền cấp theo thiết bị sẽ được gán cho máy tính của nhân viên mới. Nếu chưa ưng thiết bị hệ thống chọn, hãy nhấp **Change**.
- **Xử lý từng hạng mục**: trước khi nhân viên mới bắt đầu làm việc, chọn **Reserve** để giữ trước thiết bị cho đến ngày đầu tiên; sau khi họ đã nhận việc, chọn **Assign**. Với phụ kiện, chọn **Issue**, và với bản quyền phần mềm, chọn **Assign a seat**. Nút **Do all** thực hiện lần lượt mọi đề xuất; nếu một bước thất bại, hệ thống vẫn tiếp tục các bước còn lại và báo rõ lý do.
- **Hạng mục không cần thiết**: khi nhân viên mới tự mang màn hình riêng hoặc không cần thêm máy tính thứ hai, hãy chọn **Mark as not needed** ở hạng mục đó để nó không còn được tính vào tiến độ.

Khi tồn kho không đủ, thẻ sẽ tìm các nguồn khác trước: các đơn mua hàng đã đặt có thể về kịp trước ngày nhận việc và các thiết bị do đồng nghiệp sắp nghỉ việc trả lại trước thời điểm đó, kèm ngày dự kiến sẵn sàng của từng món. Phần vẫn còn thiếu sẽ hiển thị "N missing" cùng hạn chót đặt hàng — được tính bằng ngày nhận việc trừ đi số ngày chuẩn bị thiết bị cho nhân viên mới và thời gian giao hàng mua sắm (mặc định lần lượt là 3 và 7 ngày, cấu hình tại [ngưỡng nhắc nhở](settings.md#reminder-thresholds)). Các hạng mục thiếu được mua qua một [đơn mua hàng](purchases.md) thông thường với lý do New hire kèm phòng ban và ngày nhận việc của nhân viên mới; nếu quá hạn chót đặt hàng mà vẫn chưa đặt, cảnh báo "Joiner items past their last order day" sẽ xuất hiện trong **Needs attention**.

Các hạng mục trên thẻ được chọn theo quy tắc thuần túy chỉ xét tồn kho, vị trí và bảo hành. Người phụ trách chuẩn bị nhận việc có thể chọn **Choose** để AI cân nhắc thêm số lần sửa chữa, kế hoạch thay thế cùng nhiều yếu tố khác và giải thích từng lựa chọn; xem [Onboarding suggestions](onboarding-suggestions.md).

<span id="offboarding-and-handover"></span>
## Nghỉ việc và bàn giao

Trên trang của một nhân sự, chọn **Mark as left** để ghi nhận ngày nghỉ việc là hôm nay; bạn cũng có thể nhập trước ngày nghỉ việc để hệ thống tự chuyển trạng thái sang Left vào đêm hôm đó. Khi một nhân viên chuyển sang Left:

- Hệ thống ghi lại toàn bộ tài sản đang đứng tên họ tại thời điểm đó cùng các bản ghi họ phụ trách để lập danh sách thu hồi.
- Nếu họ có tài khoản NocoITAM, tài khoản sẽ tự động bị vô hiệu hóa và mọi phiên đăng nhập kết thúc ngay. Nếu không thể tự động vô hiệu hóa (ví dụ họ là quản trị viên cuối cùng, hoặc đó là tài khoản của chính bạn), tab **In their name** sẽ nhắc bạn tự vô hiệu hóa trong **System settings › Users**. Nếu hủy trạng thái nghỉ việc, tài khoản bị vô hiệu hóa do sự kiện này sẽ được khôi phục lại.
- Đêm hôm đó, hệ thống gửi thông báo cho người phụ trách của từng tài sản đứng tên người nghỉ việc để mỗi người tự xử lý phần mình phụ trách.

Người nghỉ việc xuất hiện trong cột **Staff changes** trên Workbench, kèm thẻ hiển thị tiến độ "N of M settled". Trong tab **In their name** của họ:

- **Thu hồi tài sản**: thu hồi từng thiết bị, phụ kiện và suất bản quyền một, hoặc đánh dấu nhiều mục rồi chọn **Take back**. Các mục đã được trả về, chuyển giao, thanh lý hoặc báo mất sẽ hiển thị "Settled".
- **Bàn giao bản ghi**: nếu người nghỉ việc là nhân sự CNTT, toàn bộ thiết bị, bản ghi tồn kho và bản quyền phần mềm họ phụ trách, các đơn mua hàng, đợt thanh lý, phiếu sửa chữa và tác vụ kiểm kê đang mở, cùng các nhân viên mới mà họ làm người phụ trách nhận việc đều phải được chuyển giao cho một đồng nghiệp đang làm việc. Chọn **Hand over** để chỉ định người phụ trách mới, hoặc đánh dấu nhiều mục và chọn **Hand over** cùng lúc.

Khi mọi hạng mục đã hoàn tất, người nghỉ việc sẽ biến mất khỏi Workbench. Người đã nghỉ việc không thể được cấp phát thêm tài sản và không xuất hiện trong danh sách lựa chọn người phụ trách.
