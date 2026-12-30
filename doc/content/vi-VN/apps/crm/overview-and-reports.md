---
title: "Tổng quan và báo cáo"
description: "Xem những việc cần chú ý ngay trên trang Overview của NocoCRM, cũng như pipeline, hiệu suất và dự báo trong Reports."
---

<span id="overview"></span>
## Overview

**Overview** là trang đầu tiên bạn nhìn thấy khi mở hệ thống. Trang này có ô đặt câu hỏi cho [Sales Expert](assistant.md) kèm tối đa ba câu hỏi gợi ý rút ra từ chính dữ liệu của bạn, cùng danh sách **Recent conversations** với agent này.

![Trang Overview với ô đặt câu hỏi, Recent conversations và mục Needs attention](https://static-docs.nocobase.com/v3/apps/crm/overview.webp)

Mục **Needs attention** thống kê những bản ghi đang bị chậm trễ trong phạm vi dữ liệu bạn có quyền xem:

| Thẻ | Nội dung thống kê |
| --- | --- |
| **New leads** | Khách hàng tiềm năng mới chưa có ai theo dõi |
| **Lead pool** | Khách hàng tiềm năng chưa có người phụ trách, bất kỳ ai cũng có thể [nhận phụ trách](leads.md#the-lead-pool) |
| **Stalled leads** | Khách hàng tiềm năng không có liên hệ nào quá ngưỡng chững và không có kế hoạch tiếp theo |
| **Quiet companies** | Công ty không có liên hệ nào quá ngưỡng không hoạt động |
| **Stalled opportunities** | Cơ hội không có liên hệ nào quá ngưỡng chững và không có kế hoạch tiếp theo |
| **Closing soon** / **Past close date** | Cơ hội có ngày chốt dự kiến sắp đến hoặc đã quá hạn |
| **No contacts** | Công ty chưa có bất kỳ liên hệ nào |
| **No contact details** | Liên hệ chưa có cả số điện thoại lẫn địa chỉ email |
| **To submit** | Các bản nháp yêu cầu phê duyệt và yêu cầu đã rút lại của bạn |

Nhấp vào từng thẻ để mở thẳng danh sách bản ghi tương ứng. Bạn có thể thay đổi các ngưỡng số ngày trong [Giới hạn thời gian](settings.md#time-limits).

<span id="reports"></span>
## Reports

**Reports** tổng hợp toàn bộ số liệu cho riêng dữ liệu của bạn (**Mine**) hoặc của cả đội (**All**).

![Trang Reports hiển thị các chỉ số chính, hiệu suất bán hàng và phễu cơ hội](https://static-docs.nocobase.com/v3/apps/crm/reports.webp)

| Mục | Nội dung |
| --- | --- |
| **Key figures** | **Open pipeline**, **Weighted pipeline** (giá trị cơ hội nhân với xác suất thắng của từng giai đoạn), **Won this month**, **New leads this month** |
| **Sales performance** | **Lead conversion rate**, **Win rate**, **Customers**, **Opportunity funnel** |
| **Revenue and forecast** | Các cơ hội thắng trong 6 tháng gần nhất; dự báo cho tháng hoặc quý hiện tại (**Won**, **Commit**, **Weighted**, **Best case**); xu hướng thắng và thất bại |
| **This month** | Số lượng chuyển đổi, hoàn thành, khách hàng rời đi, phê duyệt và từ chối trong tháng này |
| **Losses and pace** | Các cơ hội thất bại trong 90 ngày qua, cơ hội tạm dừng, chu kỳ bán hàng và thời gian cơ hội dừng lại ở mỗi giai đoạn |
| **Lead sources** | Hiệu quả của từng nguồn khách hàng tiềm năng |
| **Team** | Giá trị pipeline, cơ hội thắng, khách hàng tiềm năng mới, bản ghi bị chững và tác vụ quá hạn của từng nhân viên bán hàng, cùng hoạt động của cả đội trong 4 tuần gần nhất |

Mọi con số đều cho phép nhấp vào để mở danh sách bản ghi phía sau. Nút **Analyze sales and make a report** khởi tạo một cuộc hội thoại mới yêu cầu **Sales Expert** viết bài phân tích chi tiết dựa trên chính các số liệu này.
