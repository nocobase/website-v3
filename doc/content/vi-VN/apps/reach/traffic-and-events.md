---
title: Lưu lượng và sự kiện
description: Phân biệt khách truy cập thật với bot, xem lượt truy cập đến từ đâu và vào trang nào, phân nhóm sự kiện GA4 theo cấp, đọc phễu chuyển đổi và phân bổ sự kiện.
---

Trang Lưu lượng truy cập và Sự kiện xử lý dữ liệu GA4 để trả lời hai câu hỏi: khách truy cập thật đến từ đâu và đã xem gì, và họ đã thực hiện những hành động có giá trị nào. Cả hai trang đều cần [kết nối Google](google.md) trước.

## Tính lưu lượng nào

Lượt truy cập trang web thường lẫn bot và phiên bất thường. NocoReach nhận diện chúng dựa trên nguồn, thời gian ở lại, thiết bị và các đặc điểm khác. Chuyển chế độ xem ở đầu trang:

- **Real visitors** (khách truy cập thật): không gồm bot và phiên bất thường đã nhận diện; dùng để đánh giá tình hình kinh doanh;
- **Bots & anomalies** (bot và bất thường): chỉ phần đã loại ra, để xem chúng đến từ đâu;
- **All traffic** (toàn bộ lưu lượng): số liệu gốc của GA4, để đối chiếu với GA4.

Việc nhận diện mang tính ước tính và không thể đúng với mọi phiên. GA4 vẫn đang xử lý hai ngày gần nhất nên số liệu của hai ngày này có thể thay đổi.

## Nguồn và trang đích

**Lưu lượng truy cập** chia lượt truy cập theo kênh, nguồn, quốc gia/khu vực và thiết bị, đồng thời liệt kê trang đầu tiên khách truy cập vào. Mỗi số liệu được so sánh với khoảng thời gian trước đó có cùng độ dài, và bạn có thể đổi khoảng thời gian ở đầu trang.

Lượt truy cập từ các trợ lý AI như ChatGPT và Perplexity được phân tích riêng trong [Tìm kiếm AI](ai-search.md#ai-traffic).

## Cấp sự kiện

GA4 ghi nhận nhiều sự kiện, và phần lớn không cho biết nhiều về mức độ quan tâm. NocoReach phân nhóm sự kiện theo tên thành bốn cấp, và liệt kê riêng các vấn đề:

| Cấp | Ý nghĩa | Ví dụ |
| --- | --- | --- |
| **L1 Deep attention** (chú ý sâu) | Đọc hoặc xem nội dung kỹ | Đọc hết bài viết, tìm kiếm trên trang web |
| **L2 Active evaluation** (chủ động đánh giá) | Đánh giá sản phẩm có phù hợp không | Xem bảng giá, mở bản demo |
| **L3 Hands-on adoption** (bắt đầu sử dụng) | Bắt đầu dùng sản phẩm | Sao chép lệnh cài đặt, tải xuống |
| **L4 Commercial conversion** (chuyển đổi thương mại) | Để lại thông tin liên hệ hoặc đăng ký | Gửi biểu mẫu, bắt đầu dùng thử |
| **Friction & errors** (trở ngại và lỗi) | Gặp vấn đề | Lỗi, không tìm thấy trang |

Nếu cách phân nhóm tự động không phù hợp với hoạt động kinh doanh của bạn, nhấp **Configure events** để đổi tên hiển thị của sự kiện, cấp và các bước trong phễu. **GA4 setup** cho biết những điểm cần lưu ý trong GA4, chẳng hạn sự kiện tự động bị đánh dấu nhầm là sự kiện chính.

## Phễu chuyển đổi

Phễu cho biết có bao nhiêu phiên lần lượt đạt đến từng cấp và tỷ lệ của chúng. Mỗi phiên được tính một lần. Có hai cách tính:

- **Tier coverage** (theo cấp): một phiên được tính cho một cấp nếu có sự kiện bất kỳ của cấp đó;
- **Sequential** (theo trình tự): một phiên chỉ được tính nếu hoàn thành các bước của phễu theo đúng thứ tự.

## Phân bổ sự kiện

Nhấp vào một sự kiện để xem lượt truy cập nào đã tạo ra nó:

- **Channels** và **Sources & AI**: khách truy cập đến từ đâu;
- **Landing pages**: trang họ vào trang web lần đầu;
- **Pages**: trang diễn ra sự kiện;
- **Parameters**: chia theo tham số của sự kiện, chẳng hạn tệp nào được tải xuống. Trước đó, bạn cần tạo thứ nguyên tùy chỉnh cho tham số trong GA4.
