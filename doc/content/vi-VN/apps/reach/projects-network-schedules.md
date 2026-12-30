---
title: Dự án, mạng và chạy tự động
description: Quản lý các trang web khác nhau trong các dự án riêng, đặt proxy để truy cập dịch vụ bên ngoài và đổi giờ của các lần chạy tự động như phân tích hằng ngày.
---

<span id="several-projects"></span>
## Nhiều dự án

Mỗi dự án ứng với một trang web hoặc sản phẩm. Mỗi dự án có nguồn dữ liệu, quy tắc, cơ hội, tác vụ và kiến thức dự án riêng, không dùng chung với dự án khác. Nhấp vào tên dự án ở đầu trang để chuyển dự án, hoặc chọn **Thêm dự án**.

Thành viên chỉ thấy những dự án mình tham gia. Quy trình thực hiện, kỹ năng, dịch vụ mô hình và môi trường thực thi được dùng chung cho mọi dự án.

<span id="proxy-and-outbound-access"></span>
## Proxy và truy cập ra ngoài

Nếu máy chủ không truy cập trực tiếp được các dịch vụ như Google hoặc X, nhấp **Thiết lập proxy** trong **Cài đặt › Mạng**. Hỗ trợ HTTP, HTTPS và SOCKS5, có thể kèm tên người dùng và mật khẩu. Proxy áp dụng cho mọi dự án.

![Trang Mạng, với cài đặt proxy và khả năng truy cập của từng nguồn dữ liệu](https://static-docs.nocobase.com/v3/apps/reach/en/network.webp)

Sau đó, với từng nguồn dữ liệu, hãy chọn có **Sử dụng proxy** hay không, và nhấp **Kiểm tra truy cập** để xem dịch vụ có truy cập được không.

Những kết nối sau không dùng proxy này:

- model AI: thiết lập mạng trong môi trường triển khai;
- agent trong môi trường thực thi: dùng mạng của chính máy tính đó;
- bộ thu thập cho Bilibili và Xiaohongshu: dùng mạng của máy tính đang chạy chúng.

Nếu proxy dùng chứng chỉ tự ký, hãy đặt biến môi trường `NODE_EXTRA_CA_CERTS` thành tệp chứng chỉ trên máy chủ.

<span id="automatic-run-times"></span>
## Thời gian chạy tự động

**Cài đặt › Chạy tự động** liệt kê thời gian, lần chạy tiếp theo và kết quả gần nhất của từng lần chạy tự động, chẳng hạn phân tích hằng ngày.

![Trang Chạy tự động, với thời gian, lần chạy tiếp theo và trạng thái của phân tích hằng ngày](https://static-docs.nocobase.com/v3/apps/reach/en/schedules.webp)

Từ menu của mỗi mục, bạn có thể **Đổi giờ**, **Chạy ngay** hoặc **Tạm dừng**, và xem lịch sử. Hãy đặt phân tích hằng ngày sau khi dữ liệu đồng bộ xong: phần lớn nguồn dữ liệu bắt đầu đồng bộ trong ngày sau 00:00 UTC.

Máy chủ phải luôn chạy để các lần chạy tự động diễn ra đúng giờ.
