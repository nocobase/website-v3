---
title: "Nhập và xuất dữ liệu"
description: "Nhập sổ tài sản và dữ liệu danh mục hiện có vào NocoITAM từ tệp CSV, đồng thời xuất các bản ghi bạn được phép xem trong danh sách."
---

Toàn bộ danh sách tài sản, mua sắm, sửa chữa, thanh lý, kiểm kê và dữ liệu danh mục đều có thể xuất ra tệp CSV, trong đó các mục sau hỗ trợ nhập dữ liệu:

| Nhóm | Hỗ trợ nhập |
| --- | --- |
| Tài sản | Devices, Accessories, Consumables, Components, Entitlements |
| Vận hành | Đơn mua hàng |
| Dữ liệu danh mục | Danh mục, mẫu thiết bị, sản phẩm phần mềm, nhà sản xuất, nhà cung cấp, địa điểm, phòng ban, nhân sự |

Sửa chữa, thanh lý và kiểm kê chỉ hỗ trợ xuất dữ liệu, không hỗ trợ nhập.

**Nhập bản ghi**

Nút **Import / export** trên thanh công cụ danh sách chứa cả hai thao tác. Những người có quyền tạo loại bản ghi tương ứng sẽ thấy tùy chọn **Import CSV** bên trong. Các danh sách không hỗ trợ nhập sẽ chỉ có nút **Export CSV**.

1. Chọn **Import CSV**, sau đó nhấn vào vùng thả tệp để chọn tệp CSV hoặc kéo thả tệp trực tiếp vào đó. Dòng đầu tiên của tệp chứa tên các cột.
2. Trong mục **Column mapping**, từng trường dữ liệu được liệt kê ở bên trái kèm cột tương ứng đọc từ tệp ở bên phải; các trường chưa gắn cột sẽ hiển thị màu xám là **Not mapped**. Những cột có tên khớp với tên trường sẽ được tự động ghép, bao gồm cả tên cột từ tệp xuất ra bởi NocoITAM theo ngôn ngữ của bạn, nhờ vậy bạn có thể nhập lại tệp đã xuất mà không cần ghép cột lại. Đối với các bản ghi liên kết như mẫu thiết bị, địa điểm và phòng ban của thiết bị, hãy điền tên của chúng để hệ thống đối khớp theo tên.
3. Chọn **Validate**. NocoITAM sẽ liệt kê số bản ghi sẽ tạo mới, số bản ghi sẽ cập nhật và những dòng nào có lỗi; bước này chưa ghi dữ liệu vào hệ thống. Giá trị ngày tháng phải là ngày hợp lệ theo lịch ở định dạng YYYY-MM-DD. Nếu bạn chỉnh sửa phần ghép cột sau đó, hãy kiểm tra lại.
4. Chọn **Import N records**. Các dòng bị lỗi sẽ được bỏ qua và các dòng hợp lệ sẽ được ghi vào hệ thống; bạn có thể chọn **Download error rows**, sửa lỗi rồi nhập lại.

Quá trình nhập xác định tạo mới hay cập nhật dựa trên một trường duy nhất: thiết bị theo mã thiết bị hoặc số sê-ri, nhân sự theo mã nhân viên hoặc email, và các bản ghi khác theo tên. Các bản ghi đã có sẽ được cập nhật, nhưng mẫu thiết bị và mã thiết bị, loại và số lượng của bản ghi tồn kho, cũng như loại bản quyền phần mềm sẽ không bị thay đổi. Thiết bị mới nhập vào sổ tài sản sẽ ở trạng thái **In stock** và được cấp phát cho người dùng sau đó. Thiết bị đi thuê hoặc đi mượn cần có thông tin bên cho thuê/cho mượn và ngày hoàn trả trong tệp.

Đối với đơn mua hàng, mỗi dòng là một hạng mục mua, và các dòng có cùng số đơn hàng sẽ gộp thành một đơn mua hàng: dòng đầu tiên điền thông tin chung của đơn, và mọi dòng đều là hạng mục mua. Số đơn hàng trong tệp chỉ dùng để gom nhóm; NocoITAM sẽ tự cấp mã đơn riêng. Nếu tệp không có cột số đơn hàng, mỗi dòng sẽ trở thành một đơn mua hàng riêng biệt. Đơn mua hàng chỉ cho phép tạo mới chứ không cập nhật; nếu bất kỳ dòng nào của một đơn mua hàng bị lỗi, toàn bộ đơn đó sẽ không được nhập, và **Import N records** đếm theo số đơn mua hàng chứ không theo số dòng.

Các bản ghi được nhập sẽ hiển thị dấu **through a data import** trong lịch sử.

**Xuất bản ghi**

Nhấn **Import / export** và chọn chế độ xuất để xuất tối đa 5.000 bản ghi thỏa mãn bộ lọc hiện tại của danh sách. Chọn **Visible columns** để xuất các cột đang hiển thị trên danh sách, hoặc **All fields** để xuất mọi trường dữ liệu. Đơn mua hàng còn có thể xuất theo chế độ **By line**, mỗi hạng mục một dòng kèm thông tin đơn hàng lặp lại đúng theo bố cục mà tính năng nhập đơn mua hàng đọc được. Tên cột và giá trị tùy chọn trong tệp xuất ra sẽ theo ngôn ngữ giao diện của bạn. Tệp xuất chỉ chứa các trường bạn có quyền xem; ví dụ, người không có quyền xem chi phí sẽ không nhận được các cột chi phí trong tệp. Các bản ghi liên kết như mẫu thiết bị, địa điểm và nhân sự được xuất dưới dạng tên để bạn có thể chỉnh sửa trực tiếp rồi nhập lại. Khi danh sách thiết bị đang lọc theo **Sync status**, tệp xuất cũng chỉ bao gồm các thiết bị theo bộ lọc đó.

Các bảng trong [Báo cáo](workbench-and-reports.md) cũng có thể xuất ra tệp CSV.
