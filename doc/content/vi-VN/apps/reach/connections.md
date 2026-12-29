---
title: Tổng quan nguồn dữ liệu
description: Tìm hiểu những nguồn dữ liệu NocoReach có thể kết nối, chi phí và giới hạn, và kiểm tra việc đồng bộ trong Tình trạng dữ liệu.
---

Phân tích của NocoReach dựa trên dữ liệu bạn kết nối. Nguồn dữ liệu được kết nối theo từng dự án, và dữ liệu đồng bộ được lưu trong cơ sở dữ liệu của riêng bạn, nên chạy càng lâu bạn càng có nhiều lịch sử để so sánh. Menu của những nguồn chưa kết nối sẽ được ẩn.

![Trang Nguồn dữ liệu, liệt kê các nguồn đã kết nối và có thể kết nối theo danh mục](https://static-docs.nocobase.com/v3/apps/reach/en/connections.webp)

## Các nguồn dữ liệu

| Nguồn dữ liệu | Cung cấp | Cần có |
| --- | --- | --- |
| [Google (GA4, Search Console)](google.md) | Lưu lượng, sự kiện và hiệu suất tìm kiếm | Ủy quyền từ một tài khoản Google |
| [Nội dung trang web](other-sources.md#website-content) | Danh sách trang và kiểm tra trang web | Địa chỉ trang web của bạn |
| [DataForSEO](dataforseo.md) | Từ khóa, đối thủ, tìm kiếm AI và backlink, cùng Reddit, YouTube và Google Trends | Tài khoản API, trả phí theo mức sử dụng |
| [Kho mã GitHub](other-sources.md#github-and-packages) | Số sao, issue, bản phát hành, lưu lượng và thảo luận | Địa chỉ một kho mã công khai; token chỉ đọc cho lưu lượng và thảo luận |
| [npm, PyPI, Docker Hub](other-sources.md#github-and-packages) | Lượt tải xuống | Tên gói |
| [Diễn đàn, Hacker News](other-sources.md#community-platforms) | Chủ đề, bài đăng và bình luận | Địa chỉ diễn đàn hoặc tên sản phẩm của bạn |
| [X, Discord, Slack](other-sources.md#community-platforms) | Lượt nhắc đến, tin nhắn và câu hỏi | Token của riêng bạn |
| [Bilibili, Xiaohongshu](other-sources.md#your-own-collector) | Video và ghi chú | Bộ thu thập do bạn tự triển khai |
| Đối thủ | Trang mới và phiên bản mới | Địa chỉ trang web và kho mã của đối thủ |

Mã nguồn trang web và CMS blog, dùng để xuất bản thay đổi của agent, cũng được kết nối trên trang này; xem [Đích xuất bản](publishing-targets.md).

Nếu không muốn kết nối từng nguồn, NocoReach có thể tìm chúng trên trang web của bạn, hoặc bạn có thể giao việc này cho agent trên máy tính của mình; xem [Bắt đầu](get-started.md#connect-your-first-data-source).

<span id="costs-and-quotas"></span>
## Chi phí và hạn mức

Phần lớn nguồn dữ liệu miễn phí. Các nguồn sau tính phí theo mức sử dụng, và bạn trả trực tiếp cho bên thứ ba:

- **DataForSEO**: tính phí theo lần tra cứu. Bạn có thể đặt ngân sách hằng tháng, và việc tra cứu dừng khi dùng hết;
- **X API**: tính phí theo số bài đăng đã đọc, khoảng $0,005 mỗi bài. Bạn có thể đặt hạn mức hằng tháng;
- **Model AI**: tính phí theo token; xem [Mức sử dụng](agents.md#usage).

Chi phí trong tháng được hiển thị trong bảng của từng nguồn dữ liệu.

<span id="data-health"></span>
## Tình trạng dữ liệu

**Tình trạng dữ liệu** liệt kê tần suất cập nhật của từng nguồn dữ liệu, trạng thái, lần đồng bộ thành công gần nhất, ngày của dữ liệu mới nhất và lần đồng bộ tiếp theo.

![Trang Tình trạng dữ liệu, với trạng thái và lần đồng bộ gần nhất của từng nguồn dữ liệu](https://static-docs.nocobase.com/v3/apps/reach/en/data-health.webp)

Đồng bộ thất bại được tự động thử lại. Khi một nguồn dữ liệu thất bại hơn một ngày, dữ liệu của nó có thể thiếu trong các cơ hội và biến động đang theo dõi. Hãy làm theo gợi ý được hiển thị, chẳng hạn cấp quyền lại hoặc thay token, rồi thử lại.
