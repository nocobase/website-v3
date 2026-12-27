---
title: "Công ty và liên hệ"
description: "Quản lý công ty khách hàng và các liên hệ trong NocoCRM, đồng thời theo dõi tin tức mà đội agent thu thập về họ từ web."
---

Công ty là một tổ chức mà bạn làm việc cùng, chẳng hạn khách hàng, khách hàng tiềm năng hoặc đối tác; còn liên hệ là từng cá nhân mà bạn trực tiếp trao đổi tại công ty đó. Mỗi cơ hội thuộc về một công ty, và toàn bộ liên hệ trong cơ hội đều là người thuộc công ty ấy.

Nếu các trường có sẵn chưa đủ đáp ứng, quản trị viên có thể bổ sung [trường tùy chỉnh](custom-fields.md) cho cả công ty lẫn liên hệ.

## Công ty

| Trạng thái | Ý nghĩa |
| --- | --- |
| **Prospect** | Chưa xác nhận nhu cầu. Đây là trạng thái mặc định của công ty mới tạo. |
| **Qualified** | Đáng để theo đuổi. Công ty tạo ra từ thao tác chuyển đổi khách hàng tiềm năng sẽ bắt đầu ở trạng thái này. |
| **Customer** | Đã mua hàng. Tự động cập nhật khi một cơ hội của công ty đó thắng. |
| **Inactive** | Hiện không có giao dịch nào. |
| **Churned** | Khách hàng đã rời đi, kèm theo **Churn reason**. |

Khi tạo một công ty, bạn chỉ cần nhập tên công ty để Form capture Agent tự bổ sung các thông tin còn lại từ web; xem [Form capture](form-capture.md#new-company). Các tab **Mail** và **WhatsApp** của công ty cũng tổng hợp luôn các cuộc hội thoại của từng liên hệ thuộc công ty đó.

![Trang chi tiết công ty với phần giới thiệu, dòng thời gian và thông tin chi tiết, bao gồm cả thẻ Signals](https://static-docs.nocobase.com/v3/apps/crm/company-detail.webp)

### Tín hiệu công ty

Thẻ **Signals** trên trang công ty hiển thị các thông tin gần đây như gọi vốn, tuyển dụng, thay đổi nhân sự cấp cao, tin tức lớn và rủi ro mà agent [Company signals](company-signals.md) tìm thấy trên web. Bạn có thể bỏ qua những tin không liên quan. Ngay dưới tên công ty, nhấp **Check now** để kiểm tra lập tức, hoặc **Watch** để đưa công ty vào lượt quét hằng ngày.

## Liên hệ

Liên hệ không có trạng thái riêng mà được phân biệt bằng hai cờ đánh dấu: **Employed** và **Primary contact**. Thẻ **Company** trên trang liên hệ cho phép bạn chỉnh sửa trực tiếp thông tin của công ty đó.

![Danh sách liên hệ](https://static-docs.nocobase.com/v3/apps/crm/contacts.webp)

Khi một liên hệ vẫn đang gắn với các cơ hội của công ty hiện tại, bạn không thể đổi công ty của họ; hãy gỡ liên hệ khỏi những cơ hội đó trước.
