---
title: Cơ cấu tổ chức
metaDescription: "Quản lý cây phòng ban, phòng ban chính và kiêm nhiệm, trưởng phòng ban và chức danh trong System settings › Departments, cùng sơ đồ tổ chức bản Enterprise, tuyến báo cáo, nhập hàng loạt bằng Excel, nhật ký thay đổi và nhập cơ cấu tổ chức bằng ngôn ngữ tự nhiên với coding agent."
---

**Cơ cấu tổ chức** duy trì một danh mục thống nhất cho phòng ban, thành viên, chức danh và tuyến báo cáo. Khi được cập nhật tại đây, các trường phòng ban sở hữu trên biểu mẫu, phạm vi dữ liệu **My departments / My departments and subdepartments** trong [Vai trò và phân quyền](roles-and-permissions.md) và quy tắc định tuyến "Trưởng phòng ban / Cấp trên" trong phê duyệt đều tự động đồng bộ.

- **Lối vào quản trị**: **System settings › Departments** (`/main/settings/department/members`)
- **Phiên bản**: Cây phòng ban, thành viên, trưởng phòng và chức danh có sẵn từ bản Community trở lên; **Sơ đồ tổ chức, tuyến báo cáo quản lý trực tiếp, nhập hàng loạt bằng Excel và nhật ký thay đổi** yêu cầu bản Enterprise.

## Phòng ban, thành viên và chức danh

Danh sách thành viên lấy từ [Người dùng](users.md) (tài khoản dịch vụ và system API key không thể tham gia phòng ban):

![System settings › Departments: 1 các tab bao gồm chế độ xem Enterprise, 2 cây phòng ban đa cấp, 3 danh sách thành viên và chức danh, 4 nhập Excel và thêm thành viên](https://static-docs.nocobase.com/v3/manual/foundation/departments-members-v2.webp)

1. **Các tab**: Bản Community gồm **Departments & members** và **Job titles**; bản Enterprise bổ sung thêm **Org chart**, **Reporting** và **Change log**.
2. **Cây phòng ban**: Hỗ trợ phân cấp không giới hạn và nhiều phòng ban cấp cao nhất (tên không được chứa ký tự `/`). Mỗi nút hiển thị tổng quân số đã loại trùng bao gồm cả các phòng ban trực thuộc, kèm bộ lọc nhanh cho người dùng chưa thuộc phòng ban nào. Khi xóa phòng ban, hệ thống hướng dẫn chuyển lại thành viên và bản ghi lịch sử sang phòng ban khác.
3. **Thành viên và chức danh**:
   - **Phòng ban chính và kiêm nhiệm**: Một thành viên có thể thuộc nhiều phòng ban, nhưng có đúng một **phòng ban chính** (dùng làm điểm xuất phát khi tra cứu cấp trên).
   - **Trưởng phòng ban**: Mỗi phòng ban có thể có từ không đến nhiều trưởng phòng phục vụ định tuyến phê duyệt — việc gắn vai trò trưởng phòng **không tự động cấp thêm quyền dữ liệu**.
   - **Chức danh**: Danh mục chức danh dùng chung; một thành viên có thể giữ các chức danh khác nhau ở từng phòng ban, và các chức danh đang được sử dụng sẽ được vô hiệu hóa thay vì xóa bỏ.
4. **Thêm thành viên và nhập hàng loạt**: Thêm thành viên trực tiếp trên giao diện, nhập từ tệp Excel ở bản Enterprise, hoặc yêu cầu coding agent bằng ngôn ngữ tự nhiên để nhập danh sách nhân sự hiện có hay đồng bộ từ hệ thống HR / Feishu / DingTalk.

### Phạm vi dữ liệu theo phòng ban và định tuyến phê duyệt

- **Phạm vi dữ liệu**: Bất kỳ bảng nghiệp vụ nào có cột phòng ban sở hữu (`departmentId`) đều tự động mở khóa tùy chọn **My departments** và **My departments and subdepartments** trong [Vai trò và phân quyền](roles-and-permissions.md).
- **Tìm trưởng phòng và cấp trên**: Bộ định tuyến phê duyệt và quy trình sẽ tìm trưởng phòng của phòng ban chính mà người tạo thuộc về; nếu phòng ban đó chưa gán trưởng phòng, hệ thống tự động đi ngược lên phòng ban cha gần nhất có trưởng phòng.

## Tính năng bản Enterprise

Khi bật plugin cơ cấu tổ chức bản Enterprise, toàn bộ phòng ban và phân quyền hiện có vẫn giữ nguyên, đồng thời bổ sung bốn năng lực mới:

- **Sơ đồ tổ chức (Org chart)**: Sơ đồ tương tác từ trên xuống, đánh dấu rõ những phòng ban đang **No head**, hỗ trợ tập trung vào một nhánh cụ thể và xuất ảnh PNG/SVG nền sáng gọn gàng.

![Sơ đồ tổ chức bản Enterprise trực quan hóa phòng ban, trưởng phòng và quân số đang hoạt động kèm chế độ tập trung nhánh và xuất PNG/SVG](https://static-docs.nocobase.com/v3/manual/foundation/departments-org-chart-v2.webp)

- **Tuyến báo cáo và cấp trên trực tiếp**: Bên cạnh **cấp trên theo phòng ban (nét liền)** được suy ra tự động, bạn có thể gán tối đa 10 **cấp trên trực tiếp (nét đứt)** cho mô hình quản lý ma trận hoặc liên phòng ban. Mọi thao tác chỉnh sửa đều **chặn vòng lặp báo cáo** và hiển thị đầy đủ chuỗi xung đột; bạn có thể tra cứu toàn bộ chuỗi báo cáo hướng lên của bất kỳ ai trong tab **Reporting**.

![Sơ đồ tuyến báo cáo thể hiện nét liền cho cấp trên theo phòng ban và nét đứt cho cấp trên trực tiếp liên phòng ban](https://static-docs.nocobase.com/v3/manual/foundation/departments-reporting-v2.webp)

- **Nhập hàng loạt bằng Excel**: Kiểm tra hợp lệ toàn bộ bảng tính trước khi áp dụng nguyên tử — nếu có lỗi sẽ không ghi dở dang và trả về tệp đánh dấu chi tiết các dòng lỗi.
- **Nhật ký thay đổi và xuất dữ liệu**: Tự động ghi lại mọi thay đổi về phòng ban, thành viên, trưởng phòng, chức danh, tuyến báo cáo và các lượt nhập liệu; hỗ trợ tìm kiếm theo người thao tác, ngày, loại thay đổi và xuất tệp.

## Quyền quản trị

Trong [Vai trò và phân quyền](roles-and-permissions.md), `department.read` cấp quyền xem chỉ đọc phòng ban, chức danh và chuỗi báo cáo; `department.manage` cấp quyền chỉnh sửa cơ cấu, gán cấp trên trực tiếp, nhập hàng loạt và xem/xuất nhật ký thay đổi.

## Yêu cầu Coding Agent nhập hoặc kết nối phòng ban

Ngoài việc chỉnh trên giao diện hay tải tệp Excel, bạn có thể giao thẳng sơ đồ tổ chức, danh sách CSV/Excel hoặc thư mục HR hiện có cho coding agent để nhập trực tiếp hoặc nối vào quy trình phê duyệt và phân quyền:

```prompt
Nhập tệp org-roster.csv trong thư mục dự án vào cơ cấu phòng ban và người dùng của ứng dụng này:
Tạo cây phòng ban đa cấp, tạo tài khoản thành viên và gán phòng ban chính/kiêm nhiệm, chức danh cùng trưởng phòng ban. Cho tôi xem trước bản tóm tắt trước khi áp dụng.
```

```prompt
Thêm trường phòng ban sở hữu cho Đơn bán hàng, mặc định lấy phòng ban chính của người tạo.
Quản lý kinh doanh được xem đơn hàng thuộc phòng ban của mình và các phòng ban trực thuộc; đơn hàng trên 500.000 USD sẽ gửi trưởng phòng ban duyệt trước, sau đó mới chuyển lên quản lý trực tiếp.
```

## Tài liệu liên quan

- Quản lý tài khoản thành viên và vai trò: [Người dùng](users.md)
- Cấu hình phạm vi bản ghi theo phòng ban: [Vai trò và phân quyền](roles-and-permissions.md)
- Tài liệu dành cho lập trình viên: [Phát triển › Phòng ban và thành viên](../../core/using-plugins/departments/members.md) · [Sơ đồ tổ chức và tuyến báo cáo](../../core/using-plugins/departments/org-chart-and-reporting.md)
