---
title: Kết nối các nguồn dữ liệu khác
description: Kết nối nội dung trang web, kho mã GitHub, gói, diễn đàn và nền tảng xã hội, và đọc Bilibili, Xiaohongshu bằng bộ thu thập của riêng bạn.
---

Ngoài Google và DataForSEO, các nguồn dữ liệu khác cũng được kết nối trong **Cài đặt › Nguồn dữ liệu**. Bảng của từng nguồn kiểm tra thông tin bạn nhập trước và hiển thị một mẫu dữ liệu đọc được, để bạn xác nhận đúng rồi mới kết nối.

<span id="website-content"></span>
## Nội dung trang web

Nhập địa chỉ trang web, NocoReach đọc sơ đồ trang web, liệt kê mọi trang và nhận diện blog cùng tài liệu. Bạn có thể nhập tối đa 5 địa chỉ, chẳng hạn trang web chính và trang tài liệu. Các trang được đọc lại mỗi tuần một lần và dùng cho [Trang](pages-and-audit.md), kiểm tra trang web và việc xác định một chủ đề đã có nội dung hay chưa.

<span id="github-and-packages"></span>
## GitHub và gói

**Kho mã GitHub**: nhập địa chỉ một kho mã công khai để đọc số sao, fork, issue và bản phát hành. Để xem lượt truy cập, lượt clone và Discussions, hãy cung cấp thêm token fine-grained chỉ đọc, giới hạn cho kho mã đó; bảng kết nối hướng dẫn cách tạo. GitHub chỉ giữ dữ liệu lưu lượng 14 ngày, vì vậy hãy kết nối sớm.

**Gói**: nhập tên hoặc địa chỉ của gói trên npm, PyPI hoặc Docker Hub, tối đa 10 gói mỗi dự án. PyPI cung cấp 180 ngày gần nhất; Docker Hub chỉ có tổng tích lũy, nên mức tăng hằng ngày được tính từ khi bạn kết nối.

<span id="community-platforms"></span>
## Nền tảng cộng đồng

| Nền tảng | Cách kết nối | Ghi chú |
| --- | --- | --- |
| Diễn đàn | Nhập địa chỉ một diễn đàn Discourse | Chỉ đọc danh mục công khai và không lưu tên người dùng |
| Hacker News | Nhập tối đa 5 tên sản phẩm hoặc tên miền | Không cần tài khoản; bổ sung gần một năm lịch sử sau khi kết nối |
| Reddit | Nhập tối đa 5 tên sản phẩm | Tìm mỗi tuần một lần qua DataForSEO |
| YouTube | Nhập tối đa 5 cụm từ tìm kiếm | Đọc qua DataForSEO |
| Google Trends | Nhập tên sản phẩm của bạn; đối thủ lấy từ trang **Đối thủ cạnh tranh** | Tra cứu mỗi tuần một lần qua DataForSEO |
| X | Nhập Bearer Token từ bảng điều khiển nhà phát triển của X | Tính phí theo bài đăng; có thể đặt hạn mức hằng tháng |
| Discord | Tạo bot, bật Message Content Intent và mời vào máy chủ | Chỉ cần quyền View Channels và Read Message History |
| Slack | Tạo ứng dụng nội bộ và nhập Bot User OAuth Token, bắt đầu bằng `xoxb-` | Phạm vi: `channels:read`, `channels:history` và `channels:join` |

Với Discord và Slack, chọn tối đa 10 kênh cho mỗi nền tảng. Các kênh được đọc mỗi ngày một lần, và lần đọc đầu tiên bao gồm 14 ngày gần nhất. Tin nhắn được giữ 30 ngày, không kèm người gửi.

Nếu tên sản phẩm của bạn là một từ thông dụng, kết quả sẽ lẫn nội dung không liên quan. Hãy dùng tên miền hoặc thêm từ bổ nghĩa để có kết quả chính xác hơn.

<span id="your-own-collector"></span>
## Bộ thu thập của riêng bạn

Bilibili và Xiaohongshu không có API đọc công khai, nên bạn cần chạy bộ thu thập trên máy tính hoặc máy chủ do mình quản lý. Bộ thu thập chỉ đọc nội dung công khai và không bao giờ đăng bài hay bình luận.

1. Đặt thư mục `collectors/` của kho mã NocoReach lên máy tính đó và chạy theo hướng dẫn cho [Bilibili](https://github.com/nocobase/NocoReach/blob/main/docs/BILIBILI-COLLECTOR.md) hoặc [Xiaohongshu](https://github.com/nocobase/NocoReach/blob/main/docs/XIAOHONGSHU-COLLECTOR.md).
2. Bảo đảm máy chủ NocoReach truy cập được bộ thu thập. Dùng HTTPS khi truy cập từ xa.
3. Mở nền tảng trong **Nguồn dữ liệu**, nhập địa chỉ và token truy cập của bộ thu thập, rồi nhập cụm từ tìm kiếm.

Bilibili được đọc tự động mỗi ngày. Xiaohongshu cần trình duyệt đã đăng nhập và chỉ được đọc khi bạn nhấp **Đọc ngay**. Trước khi dùng, hãy bảo đảm việc này tuân thủ quy định của nền tảng và quy định tại nơi bạn hoạt động.
