---
title: In theo mẫu
metaDescription: "Thiết kế mẫu Word, Excel hoặc PowerPoint và xuất hợp đồng, xác nhận đơn hàng, bảng đối chiếu có kiểm tra phân quyền dưới dạng tệp Office gốc hoặc PDF trong NocoBase."
---

**In theo mẫu** cho phép bạn thiết kế hợp đồng, xác nhận đơn hàng, phiếu đóng gói và bảng đối chiếu trực tiếp bằng **Word (`.docx`)**, **Excel (`.xlsx`)** hoặc **PowerPoint (`.pptx`)**, sau đó đổ dữ liệu nghiệp vụ thực tế ngay trên máy chủ của bạn để xuất ra tệp Office có thể chỉnh sửa tiếp hoặc tệp PDF sẵn sàng gửi khách hàng.

## Khả năng cốt lõi

| Khả năng | Giá trị mang lại |
| --- | --- |
| **Mẫu Office gốc** | Bộ phận nghiệp vụ tự chỉnh bố cục, tiêu đề trang và định dạng ngay trong Word, Excel hoặc PowerPoint thay vì phải viết tay HTML để in |
| **Dòng chi tiết tự mở rộng** | Bảng tự động giãn theo đúng số dòng chi tiết của bản ghi, hỗ trợ tính tổng và hiển thị đoạn nội dung theo điều kiện |
| **Hình ảnh, con dấu và mã QR** | Chèn động ảnh sản phẩm, con dấu công ty, chữ ký và mã QR từ dữ liệu bản ghi |
| **Tệp gốc hoặc PDF** | Xuất định dạng Office để chỉnh sửa bổ sung, hoặc xuất PDF để phát hành chính thức và lưu trữ |
| **Xuất đơn lẻ hoặc hàng loạt** | Tải một chứng từ từ trang chi tiết hoặc chọn nhiều bản ghi trong danh sách để xuất hàng loạt |
| **Kiểm soát quyền và tự triển khai** | Mỗi lượt in đều kiểm tra lại quyền truy cập bản ghi và từng trường của người dùng hiện tại; toàn bộ quá trình kết xuất chạy trên máy chủ của bạn, không tải dữ liệu nhạy cảm lên dịch vụ bên thứ ba |

## Luồng thao tác trong ứng dụng và kết quả xuất

In theo mẫu không dùng một màn hình quản trị trống tách biệt — coding agent của bạn tuân theo Skills của dự án để tích hợp trực tiếp bộ chọn mẫu, kiểm tra quyền, tổng hợp dữ liệu và lịch sử in vào ngay các trang nghiệp vụ.

Ví dụ trên trang chi tiết Đơn hàng, khi nhấn **Print**, người dùng có thể chọn **Order confirmation (PDF)**, **Purchase agreement (Word)**, **Delivery note (PDF)**, **Customer statement (Excel)** hoặc **Delivery plan (PPT)**, đồng thời xem lại các bản đã xuất trong **Print history**:

![Menu in theo mẫu trên trang chi tiết Đơn hàng hiển thị các mẫu PDF, Word, Excel, PPT cùng mục Print history](https://static-docs.nocobase.com/v3/manual/foundation/template-print-order.webp)

Sau khi chọn mẫu, máy chủ tự điền thông tin đơn hàng, mở rộng đủ từng dòng sản phẩm, tính tổng đơn và chèn vùng chữ ký/con dấu — sẵn sàng xem trước, tải bản Word chỉnh sửa được hoặc xuất PDF:

![Bản xác nhận đơn hàng tạo từ mẫu Word với bảng dòng chi tiết đã mở rộng, tổng tiền đơn hàng cùng hai nút Download Word và Export PDF](https://static-docs.nocobase.com/v3/manual/foundation/template-print-pdf.webp)

Lưu ý hai yêu cầu khi triển khai:

- **Môi trường chuyển đổi PDF**: Xuất tệp Office gốc (như `.docx`) không cần cài thêm gói hệ thống. Xuất **PDF** yêu cầu môi trường triển khai có sẵn công cụ chuyển đổi cục bộ (như LibreOffice và bộ phông chữ cần thiết); luôn kiểm tra phông chữ và ngắt trang trên chính máy chủ đích.
- **Kiểm tra quyền phía máy chủ**: Các endpoint tải tệp luôn xác minh lại quyền xem bản ghi và từng trường của người dùng đang đăng nhập để dữ liệu bị giới hạn không thể bị in ra bằng cách bỏ qua giao diện.

## Yêu cầu coding agent bổ sung tính năng in theo mẫu

Đặt tệp mẫu Office vào kho mã nguồn dự án và mô tả luồng mong muốn bằng ngôn ngữ tự nhiên:

```prompt
Thêm nút "Tải xác nhận đơn hàng" trên trang chi tiết Đơn hàng sử dụng mẫu Word tại templates/order-confirmation.docx. Điền thông tin đơn hàng, thông tin khách hàng, các dòng sản phẩm và tổng tiền, đồng thời tuân thủ quyền xem đơn hàng và quyền theo trường của người dùng hiện tại.
Hỗ trợ tải cả DOCX lẫn PDF, kèm xuất hàng loạt cho các đơn hàng được chọn trên trang danh sách.
```

Hãy kiểm tra nghiệm thu bằng cách mở trực tiếp tệp đã xuất — rà soát các dòng lặp, tổng cộng, hình ảnh, phông chữ và điểm ngắt trang — đồng thời xác nhận người dùng không có quyền xem đơn hàng của nhân viên kinh doanh khác sẽ nhận lỗi bị từ chối truy cập.

## Tài liệu liên quan

- Lưu trữ tệp đã xuất hoặc tệp đính kèm: [Lưu trữ tệp](file-storage.md)
- Thiết lập quyền truy cập bản ghi và trường dữ liệu: [Vai trò và phân quyền](roles-and-permissions.md)
- Dùng mẫu Word tùy chỉnh để in phiếu phê duyệt trong Trung tâm phê duyệt: [Trung tâm phê duyệt](approvals/center.md)
