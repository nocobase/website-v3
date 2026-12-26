---
title: "Trường tùy chỉnh"
description: "Tự thêm trường riêng cho công ty và liên hệ trong NocoCRM mà không cần viết code, đồng thời sử dụng chúng trong biểu mẫu, bộ lọc, nhập/xuất dữ liệu và AI."
---

Khi các trường tích hợp sẵn của công ty và liên hệ chưa đáp ứng đủ nhu cầu, quản trị viên có thể thêm trường mới mà không cần sửa bất kỳ dòng code nào: chẳng hạn hạng khách hàng, liên kết đến thông báo mời thầu hay ngày liên hệ đầu tiên.

![Trang Custom fields hiển thị danh sách các trường tùy chỉnh của công ty](https://static-docs.nocobase.com/v3/apps/crm/custom-fields.webp)

## Thêm một trường

1. Mở **System settings › Custom fields** rồi chọn **Companies** hoặc **Contacts**.
2. Chọn **Add field**, nhập **Field name** và chọn **Field type**. Trường chọn một hoặc chọn nhiều cần nhập thêm danh sách **Choices**, mỗi dòng một lựa chọn, tối đa 100 lựa chọn.
3. Bật **Required** nếu biểu mẫu bắt buộc phải điền trường này.

Các kiểu dữ liệu được hỗ trợ gồm **Text**, **Long text**, **Number**, **Date**, **Single choice**, **Multiple choice** và **Link**. Không thể thay đổi kiểu dữ liệu sau khi đã tạo trường. Công ty và liên hệ mỗi loại có thể chứa tối đa 30 trường tùy chỉnh.

Kéo thả để sắp xếp lại thứ tự trường, hoặc chọn **Move up** và **Move down** trong menu thao tác của trường. Các trường văn bản dài luôn nằm ở cuối.

Thuộc tính **Required** chỉ áp dụng cho biểu mẫu và thao tác chỉnh sửa: khi chuyển đổi khách hàng tiềm năng, thu thập bằng AI hoặc nhập dữ liệu, trường này vẫn có thể để trống.

## Nơi các trường này xuất hiện

| Vị trí | Bạn có thể làm gì |
| --- | --- |
| Công ty và liên hệ | Điền trực tiếp trên biểu mẫu và trang chi tiết bản ghi; mọi thay đổi đều được ghi lại trên dòng thời gian |
| Khách hàng tiềm năng | Khách hàng tiềm năng mang theo trường tùy chỉnh của cả công ty lẫn liên hệ, và tự động chuyển từng nhóm trường tương ứng sang khi chuyển đổi |
| Danh sách | Lọc theo các trường chọn một; trường tùy chỉnh không hiển thị dưới dạng cột |
| Tìm kiếm | Tìm bản ghi theo nội dung lưu trong các trường này |
| [Nhập và xuất dữ liệu](import-and-export.md) | Mỗi trường là một cột riêng; phân tách nhiều lựa chọn bằng dấu phẩy hoặc dấu chấm phẩy |
| AI | Lead follow-up, Opportunity follow-up, Approval review và Task preparation đều đọc các trường này, và [Sales Expert](assistant.md) có thể đề xuất điền chúng dựa trên thông tin bạn cung cấp |

Quyền xem và chỉnh sửa trường tùy chỉnh tuân theo bản ghi chứa trường đó; các trường này không có cấu hình phân quyền riêng.

## Tắt hoặc xóa một trường

- **Tắt**: trường sẽ bị ẩn ở mọi nơi. Giá trị đã nhập vẫn được giữ nguyên và sẽ hiện lại khi bạn bật trường lên.
- **Xóa**: trường cùng toàn bộ giá trị của nó trên mọi bản ghi sẽ bị xóa vĩnh viễn. Hộp thoại xác nhận sẽ cho bạn biết có bao nhiêu bản ghi đang chứa giá trị.

Trường tùy chỉnh chỉ có thể thêm cho công ty và liên hệ, còn khách hàng tiềm năng sẽ tự động thừa hưởng chúng. Để thêm trường cho cơ hội, tác vụ hoặc các loại bản ghi khác, hoặc sử dụng các kiểu trường như công thức và quan hệ, bạn cần sửa mã nguồn; xem [Mô hình dữ liệu](data-model.md#changing-the-data-model).
