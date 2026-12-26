---
title: "Tín hiệu công ty (Company signals)"
description: "Agent Company signals kiểm tra web hằng ngày để tìm tin tức về công ty của khách hàng, ghi nhận lên trang công ty và thông báo cho các nhân viên bán hàng liên quan."
---

Agent Company signals theo dõi các công ty khách hàng của bạn trên web, ghi nhận những biến động đáng chú ý với đội ngũ bán hàng lên trang công ty và gửi thông báo cho những người liên quan. Agent không bao giờ tra cứu cá nhân.

## Tín hiệu công ty

Agent Company signals tìm kiếm các nhóm thông tin của công ty trong 30 ngày gần nhất gồm **Funding**, **Hiring**, **Executives**, **Major news** và **Risk**, mỗi tín hiệu đều đính kèm trang web nguồn mà agent đã đọc. Các tin tức thường nhật không được tính là tín hiệu.

Thẻ **Signals** trong phần thông tin chi tiết của công ty hiển thị tín hiệu mới nhất, còn **All signals** mở danh sách đầy đủ. Nhấp **Dismiss** đối với tín hiệu không quan trọng để loại bỏ và nó sẽ không xuất hiện lại.

![Trang công ty gồm phần giới thiệu, dòng thời gian và thông tin chi tiết cùng thẻ Signals](https://static-docs.nocobase.com/v3/apps/crm/company-detail.webp)

Tín hiệu mới sẽ được ghi lên dòng thời gian của công ty và gửi thông báo đến người phụ trách công ty cũng như người phụ trách các cơ hội đang mở của công ty đó. Tín hiệu không bao giờ làm thay đổi các trường dữ liệu của công ty. Khi bật **The daily check** cho [Opportunity follow-up](opportunity-follow-up.md), bất kỳ tín hiệu mới nào ngoài tuyển dụng sẽ khiến lượt kiểm tra tiếp theo tự động theo dõi các cơ hội đang mở của công ty đó.

## Khi nào agent kiểm tra

- **The daily check**: sau khi quản trị viên bật tính năng này, vào 08:00 mỗi sáng agent sẽ kiểm tra các công ty có cơ hội đang mở và những công ty được chọn **Watch** — mỗi công ty tối đa một lần mỗi tuần và tối đa 100 công ty mỗi ngày. Công tắc bật/tắt nằm tại [Quản lý các agent](agents.md#automatic-triggers).
- **Watch**: nhấp **Watch** ngay dưới tên công ty để đưa công ty đó vào danh sách kiểm tra hằng ngày.
- **Check now**: nhấp nút này ngay dưới tên công ty để tìm kiếm thông tin trên web về công ty ngay lập tức.

Chỉ những người có quyền chỉnh sửa công ty mới có thể bật theo dõi (**Watch**) hoặc kiểm tra ngay (**Check now**).

## Model cần dùng

Agent Company signals tìm kiếm trên web bằng chính model của mình, được thiết lập trong mục **Settings** trên trang của agent; xem [Model, skill và chỉ dẫn](agents.md#models-skills-and-instructions). Về các model hỗ trợ tìm kiếm trên web, xem [Tìm kiếm trên web](agents.md#web-search).

Tiêu chí xác định thế nào là một tín hiệu được quy định trong [skill](agents.md#skills) `company-signals`.
