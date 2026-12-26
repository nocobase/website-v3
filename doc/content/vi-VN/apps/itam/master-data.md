---
title: "Dữ liệu tham chiếu"
description: "Quản lý danh mục, model, sản phẩm phần mềm, hãng sản xuất, nhà cung cấp, vị trí, phòng ban và nhân sự trong NocoITAM. Đây là nền móng xác định tài sản là gì, đặt ở đâu và thuộc về ai."
---

Dữ liệu tham chiếu là nền móng của sổ tài sản: mọi thiết bị, bản ghi tồn kho và bản quyền phần mềm đều tham chiếu đến dữ liệu này. Menu **Reference data** gồm các trang sau, và trang **Overview** minh họa mối liên hệ giữa chúng trên cùng một sơ đồ.

| Trang | Nội dung ghi nhận |
| --- | --- |
| **Categories** | Các loại tài sản và quy tắc áp dụng, tổ chức dạng cây theo từng nhóm loại tài sản, ví dụ "Computers › Laptops" |
| **Models** | Model cụ thể của thiết bị, phụ kiện, vật tư tiêu hao và linh kiện, ví dụ "Dell Latitude 5440" |
| **Software products** | Các phần mềm tương ứng với bản quyền phần mềm, ví dụ "Figma Professional" |
| **Manufacturers** | Hãng sản xuất của model và sản phẩm phần mềm, kèm trang web và kênh hỗ trợ |
| **Vendors** | Các đơn vị bạn mua hàng hoặc sử dụng dịch vụ sửa chữa, thuê thiết bị, tái chế; một nhà cung cấp có thể thuộc nhiều loại |
| **Locations** | Cây vị trí gồm công ty, khuôn viên, tòa nhà, tầng, phòng, tủ rack và kho |
| **Departments** | Cây phòng ban kèm quản lý, các vị trí công việc và bộ thiết bị nhận việc |
| **People** | Nhân viên và các tài sản đứng tên họ; xem [Nhân sự, nhân viên mới và người nghỉ việc](people.md) |

**Categories.** Một danh mục cấp cao nhất xác định loại tài sản — thiết bị, phụ kiện, vật tư tiêu hao, linh kiện hoặc bản quyền phần mềm — và mọi danh mục con đều kế thừa theo. Các quy tắc và giá trị mặc định trên danh mục được áp dụng cho tài sản thuộc danh mục đó:

- **Quy tắc**: xác định có bắt buộc nhập số sê-ri hay không và tài sản có thể cấp phát cho cá nhân hay không. Các thiết bị bắt buộc số sê-ri phải có số sê-ri riêng cho từng máy khi nhập kho.
- **Giá trị mặc định**: phương pháp khấu hao (không khấu hao, hoặc khấu hao đường thẳng theo thời gian sử dụng hữu ích và tỷ lệ giá trị còn lại), số tháng bảo hành, chu kỳ thay thế và chu kỳ kiểm kê. Ngày dự kiến thay thế của thiết bị bằng ngày mua cộng với chu kỳ thay thế, còn giá trị sổ sách được tính hằng tháng theo phương pháp khấu hao.
- **Trường mở rộng**: các thông tin cần ghi nhận ngoài các trường tiêu chuẩn, chẳng hạn dung lượng bộ nhớ và kích thước màn hình của laptop. Trường có thể là văn bản, số, ngày, chọn một giá trị hoặc có / không. Một trường đã có dữ liệu trên bản ghi chỉ có thể ẩn đi chứ không thể xóa.

Khi tạo danh mục mới, bạn chỉ cần nhập tên và mục đích sử dụng — ví dụ "Máy chiếu, dùng cho phòng họp" — AI sẽ tự điền danh mục cha, quy tắc, giá trị mặc định và các trường mở rộng; với danh mục đã có, chọn **Refine**.

**Models và Software products.** Một model thuộc về một danh mục và lưu thông tin hãng sản xuất, mã model, thông số kỹ thuật, số tháng bảo hành, ngày ngừng bán (end-of-life) và ngày ngừng hỗ trợ (end-of-support), đồng thời cho phép tải ảnh minh họa. Khi danh mục có định nghĩa trường mở rộng, các giá trị nhập trên model sẽ làm giá trị mặc định cho thiết bị mới. Khi tạo model hoặc sản phẩm phần mềm, chỉ cần nhập hãng và tên, AI sẽ điền nốt phần còn lại; nếu đã kết nối dịch vụ model có khả năng tìm kiếm web, AI sẽ tra cứu trực tuyến và liệt kê nguồn tham khảo để bạn kiểm tra trước khi lưu. Với bản ghi đã có, chọn **Refine** để rà soát và bổ sung. Khi AI tổ chức một bản ghi có tên trùng hoặc gần giống bản ghi đã tồn tại, hệ thống sẽ cảnh báo để tránh tạo trùng lặp. Trang của một model liệt kê các thiết bị hoặc tồn kho của nó, còn trang của sản phẩm phần mềm liệt kê các bản quyền phần mềm tương ứng.

**Manufacturers và Vendors.** Với hãng sản xuất, bạn chỉ cần nhập tên; AI sẽ tự tra cứu web để điền trang web và thông tin hỗ trợ. Nhà cung cấp gồm các loại Equipment vendor, Software reseller, Service provider, Repair provider, Lessor, Recycler và Other; trang của nhà cung cấp liệt kê các đơn mua hàng, phiếu sửa chữa và đợt thanh lý liên quan.

**Locations và Departments.** Cả hai đều được tổ chức dạng cây: cây nằm ở bên trái, chi tiết nút đang chọn ở bên phải, và bạn có thể kéo thả để đổi cấu trúc phân cấp. Trang vị trí liệt kê thiết bị, tồn kho đặt tại đó cùng nhân sự làm việc tại đó; trang phòng ban liệt kê nhân sự, thiết bị thuộc phòng ban và các phòng ban con. Tab **Onboarding kits** của phòng ban dùng để thiết lập bộ thiết bị mặc định của phòng ban và bộ riêng cho từng vị trí; xem [Bộ thiết bị nhận việc và chuẩn bị cho nhân viên mới](people.md#onboarding-kits-and-preparing-joiners).

Hệ thống mới cài đặt đã đi kèm sẵn một bộ danh mục, vị trí, phòng ban và bộ thiết bị nhận việc khởi tạo cho từng phòng ban bằng ngôn ngữ mặc định để bạn kế thừa và mở rộng. Dữ liệu sẵn có có thể nhập từ CSV; xem [Nhập và xuất dữ liệu](import-and-export.md).
