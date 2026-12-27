---
title: Nhật ký kiểm toán
metaDescription: "So sánh ghi nhật ký kiểm toán ra tệp ở bản mã nguồn mở với bảng điều khiển Nhật ký kiểm toán bản Enterprise, tìm kiếm và lọc sự kiện, xem ảnh chụp đã che dữ liệu nhạy cảm, xuất báo cáo Excel và quản lý thời gian lưu trữ."
minimumEdition: enterprise
---

**Nhật ký kiểm toán** lưu giữ dấu vết bất biến của mọi thao tác quan trọng trong ứng dụng — ghi rõ ai đã làm gì, vào lúc nào, từ đâu, trên bản ghi nào và kết quả ra sao. Các bản ghi nhật ký không thể bị chỉnh sửa hay xóa qua giao diện hay API.

- **Lối vào quản trị**: **System settings › Audit logs** (`/main/settings/system/audit-logs`)

## Nhật ký tệp mã nguồn mở và bảng điều khiển Enterprise

Cơ chế ghi nhật ký tệp ở bản mã nguồn mở và bảng điều khiển kiểm toán Enterprise dùng chung một bộ thu thập và ẩn thông tin nhạy cảm, có thể cấu hình chạy riêng hoặc song song trong `audit.transports` của `config.yml`:

| Khả năng | Bản mẫu mã nguồn mở | Plugin Enterprise |
| --- | --- | --- |
| **Nơi lưu trữ** | Các tệp `.jsonl` xoay vòng cục bộ (`driver: file`) | Cơ sở dữ liệu ứng dụng (`driver: database`, kết hợp được với tệp) |
| **Giao diện và xuất dữ liệu** | Không có — đẩy tệp sang các công cụ thu thập log bên ngoài | Bảng điều khiển tìm kiếm/lọc, ngăn xem chi tiết, xuất Excel chạy nền, cấu hình thời gian lưu trữ trực tuyến |

> [!NOTE]
> Hệ thống chưa ghi nhận sự kiện kiểm toán nào cho đến khi `audit.transports` được cấu hình. Bảng điều khiển Enterprise yêu cầu bật plugin Audit Logs, chạy migration của plugin và cấu hình một transport `driver: database`.

Các thao tác xác thực, quản lý người dùng, phân quyền, API keys, thay đổi cấu hình, tác vụ định kỳ, thông báo, thư tín, phê duyệt, tệp tin, lượt chạy agent, xuất nhật ký kiểm toán và các thay đổi dữ liệu thông thường đều được ghi lại tự động (truy vấn đọc thuần túy được bỏ qua). Sự kiện phân biệt bốn loại chủ thể (**User, API key, Agent run, Anonymous**) và ba kết quả (**Succeeded, Failed, Denied**) theo cơ chế gửi không chặn (non-blocking), đảm bảo lỗi ghi nhật ký không bao giờ làm nghẽn lưu lượng nghiệp vụ.

## Tìm kiếm, ảnh chụp đã ẩn dữ liệu nhạy cảm và xuất Excel

![System settings › Audit logs lọc thao tác theo khoảng thời gian, hành động, tài nguyên, loại chủ thể và kết quả](https://static-docs.nocobase.com/v3/manual/foundation/audit-logs-list.webp)

- **Lọc, so sánh trước/sau và truy vết theo yêu cầu**: Lọc theo khung thời gian, hành động, tài nguyên, kết quả, loại chủ thể (ghi đủ cả **người thực hiện lẫn người được ủy quyền** khi agent hoặc API key thao tác thay ai đó), ID người dùng, địa chỉ IP hoặc request ID (danh sách hỗ trợ duyệt tối đa `10,000` dòng; hãy thu hẹp bộ lọc hoặc xuất tệp để xem lịch sử cũ hơn). Mở từng dòng để xem bảng, khóa bị ảnh hưởng, **so sánh thay đổi trước/sau ở mức từng trường**, và chuyển nhanh đến mọi sự kiện dùng chung một `requestId`.
- **Tự động che dữ liệu nhạy cảm**: Nội dung request/response mặc định tắt; khi bật, mật khẩu, token, secret, JWT và thông tin xác thực webhook đều được thay bằng `******` trước khi lưu (và cắt gọn nếu vượt quá `16 KB`).
- **Xuất Excel chạy nền**: Người dùng có quyền **Export logs** có thể xuất toàn bộ các dòng khớp bộ lọc sang `.xlsx` (không giới hạn 10.000 dòng, không kèm nội dung body, an toàn trước tấn công chèn công thức Excel). Liên kết tải về có hiệu lực 24 giờ sẽ được gửi vào [Inbox](notifications.md), chỉ người yêu cầu mới tải được và lưu trên ổ đĩa riêng tư của [Lưu trữ tệp](file-storage.md).

## Thời gian lưu trữ, phân quyền và triển khai cụm

- **Thời gian lưu trữ**: Điều chỉnh thời hạn lưu trong cơ sở dữ liệu trực tuyến tại **Settings** (từ `7` đến `3,650` ngày, mặc định `180` ngày); một [tác vụ định kỳ](schedules.md) có sẵn sẽ tự động dọn các bản ghi và tệp xuất hết hạn lúc `03:00 UTC` mỗi ngày.
- **Tách biệt trách nhiệm**: [Vai trò và phân quyền](roles-and-permissions.md) tách riêng quyền vào trang với các quyền **View logs**, **Export logs** (nhạy cảm) và **Configure audit logs** (rủi ro cao, chỉ cho phép qua phiên trình duyệt của người dùng thật).
- **Triển khai cụm (cluster)**: Sử dụng `driver: database` (hoặc công cụ thu gom log bên ngoài), dùng chung bucket S3/OSS riêng tư cho tệp xuất và dùng chung hàng đợi Redis cho các tác vụ xuất tệp và dọn dẹp hằng ngày.

## Yêu cầu coding agent ghi kiểm toán cho thao tác nghiệp vụ riêng

```prompt
Bổ sung ghi nhật ký kiểm toán cho bảng Khách hàng và Đơn hàng: ghi nhận các thao tác cập nhật hạn mức tín dụng, hủy đơn hàng và hoàn tiền kèm thông tin người thực hiện, mã bản ghi và kết quả để lọc được trong Audit logs. Bỏ qua các truy vấn xem danh sách thông thường và tuyệt đối không ghi số điện thoại, số căn cước hay khóa thanh toán của khách hàng vào log.
```

## Tài liệu liên quan

- Cấp quyền xem, xuất và cấu hình nhật ký: [Vai trò và phân quyền](roles-and-permissions.md)
- Ổ đĩa riêng tư cho tệp xuất nhật ký: [Lưu trữ tệp](file-storage.md)
- Thiết lập cụm và hàng đợi: [Cấu hình ứng dụng](../operations/configuration.md) · [Triển khai cụm](../operations/cluster/overview.md)
- Tài liệu dành cho nhà phát triển: [Phát triển › Nhật ký kiểm toán](../../core/using-plugins/application-support/audit-logs.md)
