---
title: "Insights"
description: "Trang Insights của NocoSupport: báo cáo lượng ticket, thời gian phản hồi và giải quyết, tỷ lệ đạt SLA, các vấn đề nổi bật từ nhiều ticket và những chủ đề được tổng hợp hằng tuần."
---

**Insights** tổng hợp hiệu quả hoạt động của đội hỗ trợ và các câu hỏi từ khách hàng. Mở **Insights** trên thanh bên; trang gồm ba tab: **Report**, **Top issues** và **Themes**. Mặc định, chỉ quản lý mới có quyền mở **Insights**.

## Báo cáo

Chọn **Period** (7, 30 hoặc 90 ngày gần nhất) và **Granularity** (theo ngày hoặc theo tuần):

| Chỉ số | Mô tả |
| --- | --- |
| **Open tickets** | Số lượng ticket chưa hoàn tất |
| **First response**, **Resolution time** | Giá trị trung vị của các ticket tạo trong kỳ; thời gian giải quyết không tính khoảng thời gian tạm dừng chờ khách hàng phản hồi |
| **SLA met** | Tỷ lệ ticket đạt SLA trong kỳ và số lượng ticket đã vượt hạn |
| **Ticket volume** | Số ticket được tạo mới, đóng và mở lại theo từng ngày hoặc từng tuần |
| **Response and resolution times** | Diễn biến giá trị trung vị của thời gian phản hồi đầu tiên và thời gian giải quyết |
| **When tickets come in** | Lượng ticket được tạo theo từng khung giờ trong tuần; màu càng đậm nghĩa là càng nhiều ticket |
| **Breakdown** | Phân bổ ticket tạo trong kỳ theo công ty, cấp độ dịch vụ, thẻ, kênh, mức độ ưu tiên hoặc người phụ trách, tối đa 10 mục |
| **Past SLA** | Danh sách các ticket chưa hoàn tất đã quá hạn SLA, sắp xếp theo hạn sớm nhất lên trước |

![Báo cáo Insights hiển thị các chỉ số chính, lượng ticket, thời gian phản hồi và giải quyết, cùng khung giờ tiếp nhận ticket](https://static-docs.nocobase.com/v3/apps/support/insights.webp)

<span id="top-issues"></span>
## Vấn đề nổi bật

Tổng hợp các sự cố nằm phía sau những ticket được tạo trong kỳ: gồm các ticket liên kết tới cùng một tác vụ và các ticket được gom nhóm nhờ tính năng [Tìm vấn đề giống nhau](triage-and-grouping.md#find-the-same-problem). Danh sách sắp xếp theo số lượng ticket mới phát sinh trong kỳ, mỗi mục hiển thị tổng số ticket, số công ty bị ảnh hưởng và số ticket chưa giải quyết xong.

Những vấn đề chỉ xuất hiện ở một ticket duy nhất sẽ không hiển thị tại đây.

<span id="themes"></span>
## Chủ đề

**Weekly insights** chạy mỗi tuần một lần để tổng kết các ticket trong tuần: so sánh lượng ticket với tuần trước, chỉ ra các chủ đề mà ticket tập trung nhiều nhất và liệt kê những khách hàng gửi nhiều gấp đôi số ticket so với thông thường. Tính năng sẽ không chạy nếu trong tuần không có ticket mới nào.

Đây là một năng lực của Agent nên cần bật cả Agent lẫn năng lực tương ứng; xem [Trang Agent](agents.md#capabilities). Nội dung tổng hợp chỉ hiển thị nội bộ trong đội của bạn.
