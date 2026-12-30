---
title: Cài đặt chất lượng
metaDescription: "Cấu hình kích hoạt kiểm thử tự động và người phụ trách, ngôn ngữ kịch bản cốt lõi, các chiều chất lượng đang bật và tiêu chuẩn riêng cho từng chiều trong dự án."
---

Quản lý dự án sử dụng **Quality › Settings** để kiểm soát thời điểm tự động kích hoạt kiểm thử, những chiều nào được chạy, ngôn ngữ dùng cho các kịch bản cốt lõi mới và những tiêu chuẩn tùy chỉnh nào áp dụng cho dự án.

![Chọn người phụ trách sau khi bật kiểm thử tự động hằng ngày](https://static-docs.nocobase.com/studio-en-quality-20261126-038f8c97d6.webp)

<span id="settings-by-test-type"></span>

## Kích hoạt kiểm thử tự động

Mở thẻ **Quality › Settings** của dự án để cấu hình quy tắc kích hoạt và các chiều mặc định cho từng loại kiểm thử (xem [Bốn loại kiểm thử](overview.md#test-types) để biết chi tiết phạm vi):

| Loại kiểm thử | Tùy chọn cấu hình |
| --- | --- |
| Daily | Công tắc bật/tắt, giờ chạy hằng ngày, số nhiệm vụ hoàn thành tối thiểu để kích hoạt, các chiều kiểm thử đi kèm |
| Release | Công tắc bật/tắt kích hoạt tự động, số nhiệm vụ mới chờ phát hành cần đạt để kích hoạt, các chiều kiểm thử đi kèm |
| Project | Chu kỳ lịch chạy (Off / Weekly / Monthly), ngày trong tuần hoặc trong tháng, giờ chạy, các chiều kiểm thử đi kèm |
| Custom | Các chiều được chọn sẵn mặc định (vẫn có thể điều chỉnh lại cho từng lượt chạy thủ công) |

Kiểm thử tự động mặc định đang tắt trên các dự án mới. Khi bạn bật một lịch kích hoạt tự động, hãy chọn **Owner** ngay trên cùng dòng đó rồi lưu lại. Mặc định vị trí này là trưởng dự án, hoặc bạn có thể chỉ định bất kỳ thành viên nào có quyền truy cập dự án, quyền tạo nhiệm vụ và quyền chạy kiểm thử chất lượng. Các lượt kiểm thử Custom luôn thuộc quyền phụ trách của thành viên khởi chạy chúng.

Nếu tài khoản của người phụ trách bị vô hiệu hóa hoặc mất quyền truy cập dự án, các lượt chạy tự động của loại kiểm thử đó sẽ tạm dừng và trang tổng quan Quality sẽ hiển thị cảnh báo giải thích nguyên nhân kèm nút thao tác **Change owner**.

<span id="scenario-language"></span>

## Ngôn ngữ kịch bản

Cấu hình mục **Scenario language** trong **Quality › Settings** để chỉ định ngôn ngữ dùng cho các mô tả kịch bản cốt lõi mới tạo. Để trống nếu bạn muốn kế thừa ngôn ngữ mặc định của hệ thống Studio.

Để biết nơi lưu trữ kịch bản cốt lõi và cách chúng luôn được cập nhật, xem [Duy trì kịch bản cốt lõi](overview.md#maintain-core-scenarios).

## Quản lý các chiều kiểm thử

Tiêu chí mặc định của cả sáu chiều tích hợp sẵn được trình bày tại [Sáu chiều kiểm thử](overview.md#six-dimensions). Trong **Quality › Settings**, bạn có thể tinh chỉnh các chiều theo nhu cầu dự án:

- **Bật và cấu hình các chiều tích hợp sẵn**: Chiều Chức năng luôn được bật. Với các chiều còn lại (Phân quyền, Bảo mật, Hiệu năng, Chất lượng code và Trải nghiệm người dùng), hãy chọn loại kiểm thử nào sẽ bao gồm chúng, đồng thời xem hoặc thay thế [Skill](../project/skills.md) gắn kèm.
- **Thêm chiều tùy chỉnh**: Nhấp để thêm chiều mới, đặt tên, chọn một skill từ thư viện và chọn các loại kiểm thử áp dụng — rất phù hợp cho các hạng mục kiểm tra đặc thù của dự án như danh sách kiểm tra tuân thủ hay tiêu chuẩn ngành.

<span id="customize-dimension-standards"></span>

## Tùy chỉnh tiêu chuẩn cho từng chiều

Các skill tích hợp sẵn do plugin Quality cung cấp đều ở chế độ chỉ đọc. Để điều chỉnh ngưỡng đạt hoặc danh sách kiểm tra cho một chiều:

1. Tạo một skill chuẩn chứa quy tắc của đội bạn tại **Agent management › Skills** (xem [Skills](../project/skills.md) để biết cách soạn thảo và quản lý phiên bản).
2. Mở **Quality › Settings** của dự án, gắn skill tùy chỉnh của bạn vào chiều mục tiêu rồi lưu lại.

Ví dụ, ngưỡng mặc định của chiều Hiệu năng nằm trong tệp `budgets.json` của skill tương ứng (trong đó độ trễ API P95 mặc định là ≤ 500 ms). Hãy nhân bản skill đó, chỉnh ngưỡng lên 800 ms rồi gắn vào chiều Hiệu năng của dự án — toàn bộ các lượt kiểm thử về sau sẽ đánh giá theo mức 800 ms.

Việc thay đổi skill của một chiều chỉ áp dụng cho các lượt kiểm thử khởi chạy về sau. Những lượt kiểm thử đã tạo trước đó vẫn giữ nguyên phiên bản skill tại thời điểm tạo, và kết quả lịch sử không bao giờ bị ghi đè. Xem [Sáu chiều kiểm thử](overview.md#six-dimensions) để tham khảo các giá trị mặc định.
