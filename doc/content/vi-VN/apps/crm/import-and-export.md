---
title: "Nhập và xuất dữ liệu"
description: "Nhập khách hàng tiềm năng, cơ hội, công ty và liên hệ vào NocoCRM từ tệp CSV, đồng thời xuất các bản ghi bạn có quyền xem."
---

Khách hàng tiềm năng, cơ hội, công ty và liên hệ đều có thể nhập và xuất dưới dạng tệp CSV ngay từ trang danh sách tương ứng. Tác vụ và phê duyệt hiện chưa được hỗ trợ.

## Nhập bản ghi

Những người có quyền tạo bản ghi sẽ thấy nút **Import CSV** trên thanh công cụ của danh sách.

1. Chọn **Import CSV**, sau đó chọn **Download template**. Tiêu đề các cột trong tệp mẫu chính là tên trường mà NocoCRM yêu cầu.
2. Điền dữ liệu vào từng dòng. Với các bản ghi liên quan, chẳng hạn công ty của cơ hội hoặc người phụ trách bản ghi, hãy nhập ID của chúng. Mỗi [trường tùy chỉnh](custom-fields.md) của công ty và liên hệ có một cột riêng; hãy phân tách nhiều lựa chọn bằng dấu phẩy hoặc dấu chấm phẩy.
3. Chọn tệp của bạn. NocoCRM sẽ kiểm tra và hiển thị số dòng hợp lệ có thể nhập.

Mỗi tệp chứa tối đa 500 dòng và dung lượng không quá 5 MB. Toàn bộ các dòng được lưu cùng lúc: nếu có dù chỉ một dòng lỗi, sẽ không có dòng nào được lưu.

Các khách hàng tiềm năng được nhập vào sẽ không được AI tự động theo dõi. Để AI rà soát, hãy chạy theo dõi trên từng khách hàng tiềm năng hoặc đợi lượt kiểm tra hằng ngày.

## Xuất bản ghi

**Export CSV** xuất toàn bộ bản ghi khớp với bộ lọc hiện tại của danh sách, kèm theo những trường bạn có quyền xem. Thao tác xuất yêu cầu quyền **Export records** — quyền này được cấp cho quản lý kinh doanh; xem [Vai trò và phân quyền](roles-and-permissions.md).
