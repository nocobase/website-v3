---
title: Hiệu suất tìm kiếm
description: Phân tích truy vấn, trang và thứ hạng của trang web trên Google Tìm kiếm, tìm truy vấn sắp lên trang đầu, kiểm tra lập chỉ mục và sơ đồ trang web.
---

Hiệu suất tìm kiếm cho thấy lượt nhấp, lượt hiển thị, tỷ lệ nhấp và vị trí của trang web trong kết quả Google, cùng những trang chưa được lập chỉ mục. Dữ liệu lấy từ Search Console, vì vậy hãy [kết nối Google](google.md) trước.

![Trang Hiệu suất tìm kiếm, với xu hướng lượt nhấp và phân bố theo quốc gia/khu vực và thiết bị](https://static-docs.nocobase.com/v3/apps/reach/en/search-performance.webp)

## Truy vấn và trang

Tab **Hiệu suất** hiển thị dữ liệu theo truy vấn, trang, quốc gia/khu vực, thiết bị và kiểu hiển thị trong tìm kiếm, so với khoảng thời gian trước đó có cùng độ dài. **Đang tăng** và **Giảm** liệt kê các truy vấn và trang biến động nhiều nhất.

Lọc theo truy vấn, địa chỉ hoặc quốc gia/khu vực, chẳng hạn chỉ các trang có địa chỉ chứa `/docs/`. Nhấp vào truy vấn để xem nó dẫn đến những trang nào, hoặc nhấp vào trang để xem truy vấn nào mang lại lượt nhấp.

Dữ liệu của Google thường trễ 2–3 ngày. Số liệu chưa chốt được đánh dấu là tạm thời và không tính vào tổng số hay so sánh. Google cũng không cung cấp các truy vấn rất hiếm, nên tổng của các truy vấn có thể nhỏ hơn tổng chung.

## Gần trang đầu

**Gần trang đầu** liệt kê các truy vấn ở vị trí 5–20, sắp xếp theo lượt hiển thị. Những truy vấn này đã có thứ hạng, nên cải thiện trang tương ứng là cách dễ đạt vị trí hàng đầu nhất.

Đánh dấu truy vấn để giao cho agent; agent kiểm tra trang và cải thiện tiêu đề, mô tả hoặc nội dung. Bạn cũng có thể lưu truy vấn vào [Từ khóa](keywords.md#saved-keywords-and-tags).

## Lập chỉ mục và sơ đồ trang web

Tab **Lập chỉ mục** cho biết trang nào đã được Google lập chỉ mục. Các trang còn lại được nhóm theo lý do do Search Console đưa ra, chẳng hạn “Đã thu thập dữ liệu – hiện chưa lập chỉ mục”. NocoReach kiểm tra một nhóm trang mỗi 10 phút, bắt đầu từ những trang lâu chưa kiểm tra nhất, nên trang web lớn cần vài ngày.

![Tab Lập chỉ mục, với các trang đã và chưa được lập chỉ mục cùng lý do](https://static-docs.nocobase.com/v3/apps/reach/en/indexing.webp)

Tab **Sơ đồ trang web** liệt kê các sơ đồ trang web bạn đã gửi, lần gần nhất Google đọc, số địa chỉ bên trong, và lỗi hoặc cảnh báo khi đọc. Sơ đồ có trên trang web nhưng chưa gửi cho Search Console được đánh dấu là chưa gửi.

![Tab Sơ đồ trang web, với số địa chỉ và trạng thái đọc của từng sơ đồ](https://static-docs.nocobase.com/v3/apps/reach/en/sitemaps.webp)
