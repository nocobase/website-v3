---
title: Kết nối Google
description: Tạo ứng dụng khách OAuth của Google và cấp quyền, chọn tài sản GA4 và trang web Search Console, rồi đồng bộ dữ liệu trước đó và bật cập nhật hằng ngày.
---

Một lần cấp quyền Google bao gồm cả GA4 và Search Console, cung cấp dữ liệu cho lưu lượng, sự kiện, hiệu suất tìm kiếm và kết quả. NocoReach chỉ đọc dữ liệu và không bao giờ thay đổi cài đặt Google của bạn.

![Bảng Google, với tài khoản đã cấp quyền và các tài nguyên đã chọn](https://static-docs.nocobase.com/v3/apps/reach/en/google.webp)

## Cấp quyền

NocoReach dùng ứng dụng khách OAuth Google của riêng bạn, do quản trị viên thiết lập một lần:

1. Tạo hoặc chọn một dự án trong [Google Cloud](https://console.cloud.google.com/).
2. Bật **Google Analytics Admin API**, **Google Analytics Data API** và **Google Search Console API**.
3. Tạo ứng dụng khách OAuth loại “Ứng dụng web”, và thêm địa chỉ callback do NocoReach hiển thị vào “URI chuyển hướng được ủy quyền”.
4. Trong “Đối tượng”, xuất bản ứng dụng sang production. Khi còn ở trạng thái thử nghiệm, quyền đã cấp hết hạn sau mỗi 7 ngày.
5. Mở Google trong **Cài đặt › Nguồn dữ liệu**, nhập ID ứng dụng khách và mã bí mật rồi lưu.

Sau đó nhấp **Cấp quyền cho tài khoản Google**, đăng nhập bằng tài khoản có quyền truy cập GA4 và Search Console, và đánh dấu cả hai quyền trên trang. Mã bí mật và quyền đã cấp được lưu dưới dạng mã hóa.

## Chọn GA4 và Search Console

Chọn tài sản GA4 và trang web Search Console thuộc trang web của dự án này. Nếu thiếu mục bạn cần, hãy kiểm tra quyền truy cập của tài khoản đã cấp quyền trong Google.

Với Search Console, hãy chọn tài sản miền nếu có thể. Tài sản này bao gồm toàn bộ tên miền, với mọi tên miền phụ và giao thức.

Nếu bạn chuyển sang tài sản khác, dữ liệu trước đó được giữ lại nhưng không còn hiển thị, và xuất hiện trở lại khi bạn chuyển về. Vì vậy, những tác vụ đang được theo dõi kết quả có thể hiển thị là chưa đủ dữ liệu.

## Đồng bộ

Với lần đồng bộ đầu tiên, hãy chọn **56 ngày qua** để so sánh được 28 ngày gần nhất với 28 ngày trước đó, rồi nhấp **Đồng bộ ngay**. Lịch sử trang cũ hơn tiếp tục được đọc ở chế độ nền. Sau đó chọn **Bật cập nhật hằng ngày**, NocoReach sẽ đồng bộ mỗi ngày và đọc lại 7 ngày gần nhất để lấy dữ liệu Google cập nhật muộn.

Dữ liệu Search Console thường trễ 2–3 ngày, và hai ngày gần nhất trong GA4 vẫn có thể thay đổi.

Nếu Google từ chối truy cập hoặc quyền đã cấp hết hạn, hãy cấp quyền lại trong cùng bảng đó; dữ liệu đã đồng bộ không bị ảnh hưởng. Nếu máy chủ cần proxy để truy cập Google, hãy xem [Proxy và truy cập ra ngoài](projects-network-schedules.md#proxy-and-outbound-access).
