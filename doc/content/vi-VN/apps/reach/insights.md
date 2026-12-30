---
title: Nhận định
description: Mỗi ngày xem những biến động, cơ hội và việc cần theo dõi mà AI tìm thấy trong các nguồn dữ liệu, kiểm tra căn cứ và đặt câu hỏi tiếp về bản phân tích.
---

Nhận định là trang nên mở đầu tiên mỗi ngày. Trang này tóm tắt biến động của ngày hôm trước ở mọi nguồn dữ liệu thành vài phát hiện, đồng thời liệt kê các cơ hội cần quyết định và tác vụ đang chờ bạn, nên bạn không phải mở từng báo cáo.

![Trang Nhận định, với phân tích và cơ hội hôm nay ở bên trái và tình hình hiện tại ở bên phải](https://static-docs.nocobase.com/v3/apps/reach/en/insights.webp)

## Tổng quan hôm nay

Ở đầu trang là các số liệu chính của 7 ngày qua so với 7 ngày trước đó: lượt nhấp tìm kiếm, lượt hiển thị tìm kiếm, lượt truy cập, sự kiện chính và số sao mới. Chỉ số liệu của các nguồn dữ liệu đã kết nối mới hiển thị. Nhấp vào một số liệu để mở báo cáo tương ứng.

Bên dưới là phân tích hôm nay:

- phát hiện **Đáng xem nhất hôm nay**, tiếp theo là các điểm khác;
- các cơ hội hôm nay, mỗi cơ hội được gắn nhãn một trong [bốn loại](opportunities.md#four-types-of-opportunity), bạn có thể trực tiếp **Giao cho tác nhân AI** hoặc **Bỏ qua**;
- các tác vụ đang chờ bạn, chẳng hạn bài viết cần duyệt và thay đổi sắp xuất bản.

Bạn cũng có thể xem lại phát hiện của từng ngày trước đó. Để hỏi thêm về phân tích hôm nay, hãy dùng ô nhập ở cuối trang; xem [Agent trò chuyện](assistant.md).

**Tình hình hiện tại** ở bên phải liệt kê những vấn đề đã tồn tại một thời gian và mức số liệu hiện nay của bạn, chẳng hạn trang có tỷ lệ nhấp thấp, chủ đề diễn đàn chưa được trả lời và biến động thứ hạng tuần này. Phần này đọc trực tiếp dữ liệu đã đồng bộ mà không dùng AI, và mỗi vấn đề tiếp tục hiển thị cho đến khi được giải quyết.

## Biến động và căn cứ

Mỗi phát hiện đều kèm nguồn, khoảng thời gian so sánh và số liệu. Nhấp vào một cơ hội để xem toàn bộ căn cứ trên trang [Cơ hội](opportunities.md#check-the-evidence), gồm các trang, từ khóa, thảo luận hoặc đối thủ liên quan.

AI đưa ra một trong ba nhận xét cho mỗi biến động:

- **Nên xử lý**: được ghi thành cơ hội trong **Cơ hội cải thiện › Cần xử lý**;
- **Theo dõi**: chưa đủ dữ liệu để đánh giá nên tiếp tục được theo dõi;
- **Không cần xử lý**: được thu gọn kèm lý do. Nếu không đồng ý, bạn vẫn có thể giao cho agent.

Căn cứ lấy từ dữ liệu đã đồng bộ. Nếu một nguồn dữ liệu đồng bộ thất bại, biến động của nguồn đó sẽ không xuất hiện; hãy kiểm tra trong [Tình trạng dữ liệu](connections.md#data-health).

## Biến động đang theo dõi

**Cơ hội cải thiện › Đang theo dõi** liệt kê những biến động mà AI đề xuất theo dõi, cùng điều kiện để mỗi biến động trở thành cơ hội hoặc ngừng theo dõi. Phân tích mỗi ngày kiểm tra lại: biến động nào đạt điều kiện sẽ trở thành cơ hội, biến động nào đã lắng xuống sẽ được đóng. Khi hết thời hạn, AI phải quyết định nên xử lý hay không cần xử lý. Mặc định, một biến động được theo dõi tối đa 14 ngày; bạn có thể đổi số ngày này trong [quy tắc phân tích](daily-analysis.md#adjust-the-rules).

Nếu không muốn chờ, bạn có thể giao trực tiếp biến động đang theo dõi cho agent.

<span id="run-the-analysis-again"></span>
## Chạy lại phân tích

Nhấp nút làm mới ở góc trên bên phải để chạy lại phân tích ngay. Thao tác này hữu ích sau khi bạn kết nối nguồn dữ liệu, bổ sung dữ liệu còn thiếu hoặc thay đổi quy tắc phân tích. Các cơ hội và tác vụ hiện có được giữ nguyên.

Mỗi lần chạy lại đều gọi model AI và phát sinh chi phí. Để biết khi nào phân tích hằng ngày chạy và hệ thống xử lý thế nào khi thất bại, hãy xem [Khi nào phân tích chạy](daily-analysis.md#when-it-runs).
