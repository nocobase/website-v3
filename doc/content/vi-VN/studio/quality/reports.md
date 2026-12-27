---
title: Báo cáo kiểm thử
metaDescription: "Đọc hiểu báo cáo bàn giao chất lượng và bằng chứng theo từng chiều, nghiệm thu đợt kiểm thử, quản lý nhiệm vụ xử lý tiếp theo cho đến khi kiểm thử lại và theo dõi xu hướng chất lượng."
---

Sau mỗi đợt kiểm thử chất lượng, máy chủ Studio trực tiếp tổng hợp đầu ra gốc của các công cụ thành báo cáo bàn giao tổng quan cùng báo cáo chi tiết cho từng chiều, rồi tự động gom các vấn đề phát hiện được theo nguyên nhân gốc thành nhiệm vụ xử lý tiếp theo nhằm khép kín vòng lặp từ kiểm chứng đến sửa lỗi.

## Kết luận trên báo cáo bàn giao

Mở bất kỳ lượt chạy nào đã hoàn thành trong **Quality › Testing issues** để xem báo cáo bàn giao ngay đầu trang nhiệm vụ. Kiểm tra lại phạm vi kiểm thử, commit được kiểm thử và các chiều tham gia, sau đó xem kết luận chung của từng chiều:

![Xem báo cáo bàn giao rồi nghiệm thu đợt kiểm thử hoặc yêu cầu bổ sung](https://static-docs.nocobase.com/studio-en-quality-report-20261111-normal-2x.webp)

| Kết luận của chiều | Ý nghĩa |
| --- | --- |
| Passed | Toàn bộ hạng mục kiểm tra đều đã chạy và đạt tiêu chí |
| Issues found | Có ít nhất một hạng mục không đạt tiêu chuẩn |
| Partially unverified | Không phát hiện lỗi, nhưng một số hạng mục không thể hoàn tất do thiếu môi trường, dữ liệu hoặc đầu ra công cụ |
| Unverified | Không thu được kết quả kiểm thử khả dụng nào cho chiều này |

Thiếu kết quả không bao giờ đồng nghĩa với việc không có lỗi. Cả hạng mục **Unverified** lẫn **Not applicable** đều không bao giờ được tính là đạt.

## Chi tiết từng chiều và bằng chứng

Nhấp vào bất kỳ chiều nào trong báo cáo bàn giao để xem báo cáo chi tiết và các tệp bằng chứng gốc đính kèm:

| Chiều | Nội dung có trong báo cáo chi tiết |
| --- | --- |
| Chức năng | Kết quả kiểm chứng nhiệm vụ, kết quả kịch bản cốt lõi, kết quả bộ kiểm thử tự động và phân tích nguyên nhân gốc của lỗi (phân biệt rõ phần do kiểm thử tự động phủ với phần agent tự kiểm chứng trực tiếp) |
| Phân quyền | Các phát hiện truy cập trái phép, bằng chứng yêu cầu/phản hồi, hạng mục chưa kiểm chứng kèm lý do, mức độ bao phủ vai trò/danh tính và so sánh với lượt chạy trước |
| Bảo mật | Kết quả kiểm toán thư viện phụ thuộc và khuyến cáo bảo mật, phát hiện rò rỉ thông tin bí mật, vấn đề bảo mật mã nguồn và cảnh báo quét thụ động từ OWASP ZAP |
| Hiệu năng | Chỉ số tải trang, độ trễ và dung lượng phản hồi API, số lượng cùng thời gian truy vấn cơ sở dữ liệu và danh sách các mục vượt ngưỡng cho phép |
| Chất lượng code | Tổng số phát hiện và phân loại theo nhóm, đồng thời tách rõ vấn đề mới phát sinh và vấn đề đã khắc phục so với commit mốc chuẩn |
| Trải nghiệm người dùng | Số trang đạt, lỗi và chưa kiểm chứng; mở rộng từng trang để xem quy tắc bị vi phạm, giá trị đo thực tế, ảnh chụp màn hình có chú thích và gợi ý chỉnh sửa |

Báo cáo cũng đính kèm bảng phân tích thời lượng chạy theo từng giai đoạn, các điểm nghẽn chính và khuyến nghị có căn cứ giúp rút ngắn thời gian cho những lần chạy sau. Với kiểm thử Project và kiểm thử Custom trên toàn bộ mã nguồn, thẻ **Scenarios** trong báo cáo Chức năng còn liệt kê các kịch bản cốt lõi vừa được thêm, chỉnh sửa hoặc gỡ bỏ trong đợt chạy đó (hoặc danh mục khởi tạo ở lần kiểm thử đầu tiên).

![Kiểm tra chi tiết các phát hiện theo từng chiều và bằng chứng kiểm thử gốc](https://static-docs.nocobase.com/studio-en-quality-dimension-20261111-normal-2x.webp)

Mở rộng từng kịch bản hoặc điểm kiểm tra để xem kết quả cụ thể:

- **Passed**: Bằng chứng đo đạc xác nhận hành vi khớp với kỳ vọng.
- **Failed**: Hành vi thực tế sai lệch so với kỳ vọng, đi kèm mô tả và bằng chứng tái hiện.
- **Unverified**: Thiếu môi trường, tài khoản kiểm thử hoặc dữ liệu điều kiện nên chưa thể kiểm chứng.
- **Not applicable**: Nằm ngoài phạm vi của đợt chạy này; không tính vào số đạt lẫn số lỗi.

## Nghiệm thu kết quả kiểm thử

Khi đã xác nhận phạm vi kiểm thử đầy đủ, các bằng chứng chính đều kiểm chứng được và mọi vấn đề phát hiện ra đều đã có nhiệm vụ xử lý tiếp theo, hãy nhấp **Accept** trên nhiệm vụ kiểm thử. Nếu còn thiếu kịch bản hoặc bằng chứng quan trọng, hãy yêu cầu chỉnh sửa và nêu rõ cần bổ sung những gì.

Việc nghiệm thu nhiệm vụ kiểm thử xác nhận rằng bạn chấp nhận kết quả đánh giá của đợt chạy — không có nghĩa các nhiệm vụ xử lý tiếp theo liên kết với nó đều đã được sửa xong.

<span id="follow-ups"></span>

## Nhiệm vụ xử lý tiếp theo và kiểm thử lại

Các vấn đề phát hiện được sẽ được gom theo nguyên nhân gốc và tự động tạo thành nhiệm vụ xử lý tiếp theo, liên kết ngược về đợt kiểm thử và chiều tương ứng, tập hợp đầy đủ tại **Quality › Follow-ups**. Các nhiệm vụ mới này tự động giao cho người phụ trách nhiệm vụ kiểm thử để có thể đi thẳng vào quy trình phát triển và review thông thường.

![Các nhiệm vụ xử lý tiếp theo được liên kết ngược về đợt kiểm thử và chiều phát sinh](https://static-docs.nocobase.com/studio-en-quality-follow-ups-20261111-normal-2x.webp)

| Loại nhiệm vụ xử lý tiếp theo | Nội dung theo dõi |
| --- | --- |
| Defect | Lỗi chức năng đã xác nhận, truy cập trái phép, rủi ro bảo mật hoặc vi phạm quy tắc UX bắt buộc, có kèm bằng chứng tái hiện |
| Question | Quy tắc nghiệp vụ hoặc hành vi kỳ vọng chưa rõ ràng, cần con người quyết định |
| Test data | Thiếu tài khoản, vai trò hoặc bản ghi nghiệp vụ cần bổ sung để các hạng mục chưa kiểm chứng có thể chạy ở lần sau |
| Code cleanup | Hàm có độ phức tạp cao mới hoặc tồn đọng sẵn, code trùng lặp, code không dùng đến và phụ thuộc vòng |
| Performance | Trang, endpoint hoặc câu truy vấn SQL chậm vượt ngưỡng, gom theo nguyên nhân chung |
| Dependencies | Các gói phụ thuộc có lỗ hổng được gom theo từng thư viện để nâng cấp hoặc thay thế |

Nếu đã có sẵn một nhiệm vụ xử lý tiếp theo đang mở bao phủ cùng nguyên nhân gốc, Studio sẽ tái sử dụng thay vì tạo trùng lặp. Trường hợp đội quyết định một phát hiện không cần sửa, hãy hủy nhiệm vụ xử lý tiếp theo đó kèm lý do rõ ràng — báo cáo kiểm thử sẽ liệt kê riêng mục này cùng ghi chú hủy và loại trừ khỏi số lượng lỗi.

Vòng lặp sửa lỗi và kiểm thử lại:

1. Triển khai, review và merge bản sửa lỗi ngay trên nhiệm vụ xử lý tiếp theo.
2. Chạy một đợt kiểm thử Release, Project hoặc Custom bao phủ phạm vi bị ảnh hưởng.
3. Xác nhận trong kết quả lượt chạy mới rằng kịch bản hoặc vấn đề ban đầu đã chuyển sang đạt.

Việc đóng hoặc hủy một nhiệm vụ xử lý tiếp theo không bao giờ làm thay đổi các báo cáo kiểm thử lịch sử; báo cáo cũ vẫn giữ nguyên bằng chứng đo đạc gốc, còn hiệu quả sửa lỗi sẽ thể hiện ở các đợt kiểm thử tiếp theo.

<span id="metrics"></span>

## Chỉ số và xu hướng

Mở **Quality › Metrics** và lọc theo loại kiểm thử để theo dõi xu hướng các chỉ số cốt lõi trên cả sáu chiều qua những lượt chạy gần đây. Nhấp vào bất kỳ chỉ số nào để đi sâu tới các nhiệm vụ kiểm thử, kịch bản hoặc vấn đề xử lý tiếp theo bên dưới.

![Xem chỉ số và xu hướng theo từng chiều qua mười lượt chạy gần nhất, lọc theo loại kiểm thử](https://static-docs.nocobase.com/studio-en-qualitymetrics-20261218-814c3d81ee.webp)
