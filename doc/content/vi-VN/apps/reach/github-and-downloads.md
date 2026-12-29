---
title: GitHub và lượt tải xuống
description: Theo dõi số sao, lưu lượng và issue của kho mã, tìm chủ đề và dự án đang lên trên GitHub, so sánh lượt tải xuống npm, PyPI và Docker Hub theo dòng sản phẩm.
---

Với dự án mã nguồn mở và sản phẩm dành cho lập trình viên, dữ liệu từ GitHub và các kho gói phản ánh sự quan tâm và mức sử dụng thực tế. NocoReach lưu dữ liệu này mỗi ngày, nên bạn vẫn xem được lịch sử mà các nền tảng không còn cung cấp.

## Kho mã nguồn của chúng ta

**GitHub › Kho mã nguồn của chúng ta** hiển thị số sao, fork, issue, PR và bản phát hành của kho mã bạn đã kết nối, cùng biến động của chúng.

![Trang GitHub, với tăng trưởng số sao và lưu lượng của kho mã](https://static-docs.nocobase.com/v3/apps/reach/en/github.webp)

Với token chỉ đọc, bạn còn xem được lượt truy cập, lượt clone, trang giới thiệu và trang phổ biến của kho mã, cùng các câu hỏi trong Discussions. GitHub chỉ giữ lưu lượng của 14 ngày gần nhất; NocoReach lưu mỗi ngày kể từ khi bạn kết nối.

## Chủ đề nổi bật trên GitHub

**Chủ đề nổi bật trên GitHub** cho biết lập trình viên đang quan tâm điều gì, được đọc mỗi ngày một lần:

- **Chủ đề đang theo dõi**: số kho mã trong mỗi chủ đề, và bao nhiêu kho được tạo trong 7 ngày qua;
- **Bảng xếp hạng tăng sao**: các kho mã liên quan, đối thủ và kho mã phổ biến tăng sao nhanh nhất;
- **Trending**: danh sách Trending của chính GitHub;
- **Mới và nổi bật**: các kho mã mới tạo có nhiều sao nhất.

![Tab Chủ đề nổi bật trên GitHub, liệt kê chủ đề sôi động và kho mã tăng sao nhanh](https://static-docs.nocobase.com/v3/apps/reach/en/github-trending.webp)

Đánh dấu chủ đề hoặc kho mã rồi giao cho agent; agent tìm hiểu vì sao các dự án này được chú ý và bạn có thể làm tích hợp, bài so sánh hoặc nội dung nào.

Số sao tăng thêm được tính từ số liệu NocoReach ghi nhận mỗi ngày, nên chỉ xuất hiện sau khi đã ghi đủ số ngày.

## Lượt tải xuống và nhóm

**Lượt tải xuống** tổng hợp lượt tải từ npm, PyPI, Docker Hub và tệp trong GitHub Releases, so sánh với khoảng thời gian trước.

![Trang Lượt tải xuống, với lượt tải của từng nền tảng và xu hướng hằng ngày](https://static-docs.nocobase.com/v3/apps/reach/en/downloads.webp)

Một sản phẩm thường phát hành nhiều gói, và cộng chúng lại sẽ tính trùng người dùng. Nhấp **Group by product line** để đưa các gói của một dòng sản phẩm hoặc phiên bản vào một nhóm và chọn gói chính đại diện, sau đó bạn có thể so sánh giữa các dòng sản phẩm. Nếu quy mô chênh lệch nhiều, hãy chuyển sang **Chỉ số tăng trưởng** để so sánh tốc độ tăng.

Mỗi nền tảng tính khác nhau: npm và PyPI cung cấp lượt tải hằng ngày, còn Docker Hub và GitHub Releases chỉ cung cấp tổng tích lũy, từ đó NocoReach tính mức tăng hằng ngày. Lượt tải bao gồm cả build tự động và đồng bộ mirror, nên không bằng số người dùng.
