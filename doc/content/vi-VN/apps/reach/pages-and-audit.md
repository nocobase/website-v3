---
title: Trang và kiểm tra trang web
description: Xem dữ liệu lưu lượng và tìm kiếm của từng trang ở một nơi, tìm vấn đề kỹ thuật trên trang web và kiểm tra hiệu suất của một trang.
---

Các trang này trả lời hai câu hỏi: trang nào mang lại lượt truy cập, và trang nào có vấn đề cần sửa. Đánh dấu trang hoặc vấn đề để giao trực tiếp cho agent.

## Danh sách trang

**Trang** kết hợp dữ liệu GA4 và Search Console theo địa chỉ và so sánh với khoảng thời gian trước, nên dễ nhận ra những trang đang mất lượt truy cập. Tìm theo địa chỉ, hoặc lọc theo trang web hay thư mục.

![Danh sách trang, với lượt truy cập, lượt nhấp tìm kiếm và biến động của từng trang](https://static-docs.nocobase.com/v3/apps/reach/en/pages.webp)

Nhấp vào một trang để xem xu hướng, nguồn, các truy vấn mang lại lượt nhấp và những tác vụ đã thay đổi trang đó.

## Vấn đề kiểm tra

**Kiểm tra trang web** kiểm tra các trang được liệt kê bởi [Nội dung trang web](other-sources.md#website-content) và chia vấn đề thành nghiêm trọng, cảnh báo và lưu ý. Nội dung kiểm tra gồm:

- trang không mở được hoặc chuyển hướng sang tên miền khác;
- tiêu đề, mô tả hoặc tiêu đề chính bị thiếu, trùng lặp hoặc có độ dài không phù hợp;
- trang bị đặt nhầm noindex, hoặc có canonical trỏ đến trang khác;
- nội dung quá ngắn, hình ảnh thiếu văn bản thay thế và trang không có trang nào liên kết đến.

![Trang Kiểm tra trang web, liệt kê vấn đề theo mức độ nghiêm trọng và số trang bị ảnh hưởng](https://static-docs.nocobase.com/v3/apps/reach/en/site-audit.webp)

Việc kiểm tra dùng các trang đã đọc nên không tốn phí. Trang được đọc lại hằng tuần, và bạn có thể nhấp **Đọc lại tất cả các trang** bất cứ lúc nào.

Đánh dấu các vấn đề và nhấp **Giao cho tác nhân AI**, chúng sẽ trở thành một tác vụ trong đó agent thay đổi mã nguồn trang web và mở PR. Sau khi bản sửa lên trang, lần đọc tiếp theo sẽ kiểm tra vấn đề đã hết hay chưa.

## Kiểm tra hiệu suất

Tab **Hiệu suất** chạy Lighthouse trên một trang và chấm điểm riêng cho điện thoại và máy tính về hiệu suất, khả năng truy cập, các phương pháp hay nhất và SEO, kèm những điểm có thể cải thiện. Từ 90 điểm trở lên là tốt, 50–89 cần cải thiện, dưới 50 là kém.

![Trang Kiểm tra hiệu suất, với điểm Lighthouse của từng trang](https://static-docs.nocobase.com/v3/apps/reach/en/performance.webp)

Việc kiểm tra chạy qua [DataForSEO](dataforseo.md) và tính phí theo từng lần. Đánh dấu kết quả để giao việc cải thiện cho agent.
