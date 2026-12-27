---
title: "Cơ hội"
description: "Theo dõi các cơ hội qua từng giai đoạn trong NocoCRM với giá trị, ngày chốt dự kiến, danh sách liên hệ cùng vai trò của họ, và đánh dấu thắng, thất bại hoặc tạm dừng."
---

Cơ hội là một cơ hội bán hàng đã được xác nhận: công ty khách hàng có nhu cầu rõ ràng và đang trao đổi với bạn về một thương vụ cụ thể. Bạn sẽ đưa cơ hội qua từng giai đoạn cho đến khi thắng hoặc thất bại. Bạn có thể tạo trực tiếp một cơ hội, hoặc tạo trong quá trình [chuyển đổi khách hàng tiềm năng](leads.md#convert-a-lead).

![Bảng quản lý cơ hội với một cột cho mỗi giai đoạn](https://static-docs.nocobase.com/v3/apps/crm/opportunities.webp)

## Các giai đoạn

Mỗi giai đoạn gắn với một xác suất thắng, dùng để tính pipeline có trọng số trong [**Reports**](overview-and-reports.md#reports).

| Giai đoạn | Xác suất thắng | Cơ hội ở giai đoạn này khi |
| --- | --- | --- |
| **Initial contact** | 10% | Đã có người liên hệ và họ thể hiện sự quan tâm ban đầu. |
| **Qualification** | 25% | Khách hàng đã nêu rõ nhu cầu, quy mô cũng như hình thức triển khai hoặc phiên bản họ cần. |
| **Validation** | 45% | Đã thực hiện demo, kiểm chứng giải pháp (POC) hoặc dùng thử và đã nhận được phản hồi. |
| **Proposal** | 60% | Đã gửi báo giá chính thức. |
| **Negotiation** | 75% | Đang thương thảo về giá, điều khoản thanh toán, cấp phép hoặc điều khoản hợp đồng. |
| **Contract** | 90% | Đã thống nhất điều khoản, các điều khoản ngoài chuẩn đã được phê duyệt, và hợp đồng đang ở phía khách hàng để ký. |
| **Won** | 100% | Đã nhận lại hợp đồng có chữ ký. |
| **Lost** | 0% | Thương vụ thất bại. |
| **Paused** | 0% | Thương vụ đang tạm dừng. |

Agent [Opportunity follow-up](opportunity-follow-up.md#opportunity-card) đề xuất giai đoạn dựa theo đúng các tiêu chí này. Chừng nào vẫn còn điều khoản cần phê duyệt, agent sẽ không đề xuất chuyển sang **Contract** hay **Won**.

Khi đánh dấu một cơ hội là thất bại, bạn bắt buộc nhập lý do thất bại; khi tạm dừng, bạn cần nhập lý do tạm dừng và có thể thêm ngày dự kiến tiếp tục. Khi thắng một cơ hội, trạng thái của công ty tương ứng sẽ tự động chuyển sang **Customer**.

## Liên hệ và vai trò của họ

Các liên hệ của một cơ hội đều thuộc công ty mà cơ hội đó trực thuộc. Mỗi liên hệ được gắn vai trò trong quá trình ra quyết định: **Decision maker**, **Champion**, **Evaluator**, **Influencer**, **End user**, **Blocker** hoặc **Other**.

![Trang chi tiết cơ hội với thẻ theo dõi, các tab và thông tin chi tiết](https://static-docs.nocobase.com/v3/apps/crm/opportunity-detail.webp)

## Phê duyệt

Khi khách hàng yêu cầu chiết khấu, điều khoản thanh toán hoặc điều kiện vượt ngoài tiêu chuẩn của công ty, hãy gửi yêu cầu phê duyệt tại tab **Approvals** của cơ hội; xem [Phê duyệt](approvals.md).

## Nhắc ngày chốt dự kiến

Những cơ hội có ngày chốt dự kiến sắp đến hoặc đã quá hạn sẽ hiển thị trên [**Overview**](overview-and-reports.md#overview) và được lượt quét hằng ngày tiếp tục theo dõi. Số ngày được xem là sắp đến hạn được thiết lập trong [Giới hạn thời gian](settings.md#time-limits) (mặc định 7 ngày).
