---
title: Tổng quan về chất lượng
metaDescription: "Tìm hiểu cách tính năng Quality của Studio Enterprise Edition kiểm chứng liên tục mọi dự án qua bốn loại kiểm thử và sáu chiều đánh giá, duy trì kịch bản cốt lõi và bổ trợ cho kiểm tra PR."
---

**Quality** giúp đội ngũ kiểm chứng liên tục mọi dự án theo các tiêu chuẩn rõ ràng, đo lường được. Các agent chạy những công cụ kiểm thử tiêu chuẩn trong môi trường cô lập, máy chủ Studio trực tiếp phân tích đầu ra gốc của công cụ (JUnit, SARIF, kiểm toán gói phụ thuộc, Lighthouse, v.v.) để tạo báo cáo bàn giao và báo cáo theo từng chiều, đồng thời tự động gom các vấn đề phát hiện được theo nguyên nhân gốc thành nhiệm vụ xử lý tiếp theo để các đợt kiểm thử sau xác minh lại sau khi bản sửa lỗi được merge.

Quản trị chất lượng có mặt trong Studio **Enterprise Edition**. Bạn truy cập từ mục **Develop › Quality** trên thanh bên hoặc thẻ **Quality** trong bất kỳ dự án nào, gồm sáu góc nhìn: **Overview**, **Testing issues**, **Core scenarios**, **Follow-ups**, **Metrics** và **Settings**.

![Quy trình kiểm thử chất lượng xuyên suốt từ đầu đến cuối](https://static-docs.nocobase.com/studio-guide-flow-en-20261127-9b41b1faf872.svg)

![Chọn khung 7, 30 hoặc 90 ngày để theo dõi khối lượng kiểm thử, số vấn đề đang mở và xu hướng tỷ lệ đạt](https://static-docs.nocobase.com/studio-guide-en-quality-20261127-974c6ade0ca0.webp)

<span id="test-types"></span>

## Bốn loại kiểm thử

Mỗi đợt kiểm thử sẽ tạo một nhiệm vụ kiểm thử. Mỗi chiều tự chuẩn bị môi trường và dữ liệu kiểm thử cô lập trên một runner, thực thi song song rồi nộp kết quả để ghép thành một báo cáo bàn giao thống nhất:

| Loại | Phạm vi | Cách kích hoạt |
| --- | --- | --- |
| Daily | Các nhiệm vụ nghiệp vụ hoàn thành gần đây nhưng chưa được kiểm thử | Chạy theo lịch hằng ngày khi số nhiệm vụ hoàn thành đạt ngưỡng cấu hình |
| Release | Các nhiệm vụ đang chờ phát hành, chưa đưa lên production | Kích hoạt thủ công, hoặc tự động khi số nhiệm vụ mới chờ phát hành đạt ngưỡng |
| Project | Toàn bộ kịch bản cốt lõi và mã nguồn của cả dự án | Kích hoạt thủ công, hoặc đặt lịch hằng tuần / hằng tháng |
| Custom | Các nhiệm vụ hoàn thành do bạn chọn thủ công, hoặc toàn bộ mã nguồn dự án | Kích hoạt thủ công, cho phép tùy chọn lại các chiều kiểm thử cho từng lượt chạy |

Để bật kích hoạt tự động, xem [Cài đặt chất lượng](settings.md#settings-by-test-type). Để tự khởi chạy và theo dõi các lượt kiểm thử, xem [Chạy kiểm thử](runs.md).

<span id="six-dimensions"></span>

## Sáu chiều kiểm thử

Studio tích hợp sẵn sáu chiều — Chức năng, Phân quyền, Bảo mật, Hiệu năng, Chất lượng code và Trải nghiệm người dùng — mỗi chiều đều có tiêu chí đạt mặc định rõ ràng và sử dụng công cụ kiểm thử thực tế. Những hạng mục không thể chạy do thiếu môi trường, tài khoản hay dữ liệu được ghi nhận minh bạch là **Unverified** và không bao giờ tính là đạt. Dự án có thể tùy chỉnh tiêu chuẩn bằng cách thay thế skill của một chiều hoặc thêm chiều tùy chỉnh trong [Cài đặt chất lượng](settings.md#customize-dimension-standards).

| Chiều | Nội dung kiểm tra | Tiêu chí đạt mặc định | Công cụ chính |
| --- | --- | --- | --- |
| Chức năng | Kịch bản của nhiệm vụ nghiệp vụ, kịch bản cốt lõi và bộ kiểm thử tự động | Kịch bản nhiệm vụ lỗi = 0; kịch bản cốt lõi lỗi = 0; lỗi kiểm thử do khiếm khuyết sản phẩm = 0 | Vitest, Playwright, trình duyệt |
| Phân quyền | Chặn truy cập chưa xác thực, truy cập đọc/ghi trái phép giữa các vai trò, kiểm chứng chiều dương và khai báo phân quyền cho endpoint | Vượt qua xác thực = 0; đọc trái phép = 0; ghi trái phép = 0; kiểm chứng chiều dương lỗi = 0; endpoint chưa khai báo quyền = 0 | Bộ máy kiểm thử phân quyền tổng quát, Vitest |
| Bảo mật | Lỗ hổng thư viện phụ thuộc, rò rỉ thông tin bí mật trong code và lịch sử Git, rà soát bảo mật mã nguồn và quét phản hồi API | Lỗ hổng phụ thuộc mức nghiêm trọng/cao = 0; rò rỉ bí mật = 0; lỗi bảo mật mã nguồn mức nghiêm trọng/cao = 0; cảnh báo quét thụ động mức cao = 0 | pnpm audit, gitleaks, Agent, OWASP ZAP |
| Hiệu năng | Dung lượng gói tải trang ban đầu, độ trễ P95 và dung lượng phản hồi API, số truy vấn SQL mỗi yêu cầu và truy vấn chậm | JS ban đầu ≤ 2 MB; API P95 ≤ 500 ms (10 mẫu mỗi endpoint); thân phản hồi API ≤ 500 KB; truy vấn SQL mỗi yêu cầu ≤ 20; SQL chậm nhất ≤ 50 ms (`EXPLAIN`) | Lighthouse, autocannon, PostgreSQL |
| Chất lượng code | Tỷ lệ trùng lặp code, hàm có độ phức tạp nhận thức cao, tệp và phụ thuộc không dùng đến, phụ thuộc vòng và đánh giá thiết kế phân hệ | Tỷ lệ trùng lặp ≤ 3%; hàm mới có độ phức tạp nhận thức > 15 = 0 (> 50 gắn cờ nghiêm trọng); tệp thừa mới = 0; phụ thuộc thừa mới = 0; phụ thuộc vòng mới = 0; phát hiện mức cao từ agent review = 0 | jscpd, eslint-plugin-sonarjs, knip, dependency-cruiser, Agent |
| Trải nghiệm người dùng | Chuẩn giao diện máy tính và di động, chất lượng tương tác và khả năng tiếp cận | Đối chiếu theo chuẩn giao diện của dự án kèm bước tái hiện và ảnh chụp màn hình; các vi phạm mức **Must** trên cùng một trang được gom thành một lỗi, còn khuyến nghị mức **Should** hiển thị trong báo cáo | Trình duyệt, axe |

Lưu ý bổ sung:

- **Cô lập kiểm thử bảo mật**: Các bước quét bảo mật chỉ chạy trên môi trường cô lập được dựng riêng cho đợt kiểm thử, tuyệt đối không chạm tới hệ thống production hay hệ thống đang vận hành của đội. Các lỗi vượt rào kiểm soát truy cập nằm trong chiều Phân quyền.
- **Mốc chuẩn chất lượng code**: Studio so sánh với commit mốc chuẩn để xác định các vấn đề mới phát sinh, đồng thời vẫn theo dõi nợ kỹ thuật tồn đọng sẵn trong báo cáo và các nhiệm vụ dọn dẹp code. Ở lần kiểm thử đầu tiên khi chưa có mốc chuẩn, mọi phát hiện đều được tính là mới. Việc lint và kiểm tra kiểu dữ liệu do CI của kho mã nguồn đảm nhận.

<span id="scenarios"></span>

## Kịch bản cốt lõi

Mỗi kịch bản cốt lõi định nghĩa một mục tiêu nghiệp vụ quan trọng cùng kết quả mong đợi — ví dụ: "Nhà cung cấp đang bị tạm ngưng không thể tạo đơn hàng mới." Mở **Quality › Core scenarios** trong dự án để duyệt toàn bộ kịch bản theo từng phân hệ nghiệp vụ kèm kết quả mong đợi và trạng thái kiểm chứng gần nhất.

![Các kịch bản cốt lõi sắp xếp theo phân hệ kèm trạng thái kiểm chứng mới nhất](https://static-docs.nocobase.com/studio-en-quality-scenarios-20261111-normal-2x.webp)

Các kịch bản cốt lõi được lưu tại `.nb-studio/scenarios/` ngay trong kho mã nguồn của dự án, nhờ đó chúng được review code và quản lý phiên bản đồng bộ cùng mã ứng dụng.

<span id="maintain-core-scenarios"></span>

## Duy trì kịch bản cốt lõi

Danh mục kịch bản trong `.nb-studio/scenarios/` luôn được cập nhật liên tục song hành cùng quá trình phát triển và kiểm thử hằng ngày:

- **Duyệt và rà soát**: Mở **Quality › Core scenarios** để xem toàn bộ kịch bản, kết quả mong đợi và kết quả kiểm chứng gần nhất phân nhóm theo phân hệ.
- **Tự động giữ đồng bộ**: Các agent tự cập nhật những kịch bản bị ảnh hưởng trong quá trình làm nhiệm vụ phát triển thường ngày, còn kiểm thử cấp dự án sẽ tự bổ sung kịch bản còn thiếu và dọn bỏ mục đã lỗi thời.
- **Bổ sung quy tắc nghiệp vụ tường minh**: Khi phát sinh yêu cầu tuân thủ quan trọng hoặc trường hợp biên đặc biệt, hãy nêu rõ trong mô tả nhiệm vụ hoặc bình luận để agent đưa vào danh mục kịch bản cốt lõi phục vụ kiểm thử hồi quy lâu dài.

Bạn có thể cấu hình ngôn ngữ cho các mô tả kịch bản mới tạo trong [Cài đặt chất lượng](settings.md).

## Quality bổ trợ cho kiểm tra PR như thế nào

- **Kiểm tra PR và CI**: Cổng kiểm soát nhanh trên từng pull request — kiểm tra kiểu dữ liệu, lint, unit test và kiểm tra build trước khi merge để giữ nhánh chính luôn ổn định. Xem [Kiểm tra](../configure/checks.md).
- **Quality**: Kiểm chứng ở cấp độ toàn hệ thống sau khi nhiều nhiệm vụ đã tích hợp hoặc trước khi phát hành — bao quát luồng nghiệp vụ đầu cuối, kiểm tra phân quyền chéo vai trò, quét bảo mật, đo tải hiệu năng thực tế và rà soát trải nghiệm người dùng, kèm theo nhiệm vụ xử lý tiếp theo và biểu đồ xu hướng.

Khi sẵn sàng bắt đầu:

1. Cấu hình lịch kích hoạt và các chiều kiểm thử trong [Cài đặt chất lượng](settings.md) (kích hoạt tự động mặc định đang tắt với dự án mới).
2. Khởi chạy đợt kiểm thử đầu tiên và theo dõi quá trình thực thi tại [Chạy kiểm thử](runs.md).
3. Rà soát bằng chứng, nghiệm thu đợt kiểm thử và đóng các vấn đề phát hiện được tại [Báo cáo kiểm thử](reports.md).
