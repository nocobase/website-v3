---
title: Một yêu cầu được hoàn thành như thế nào
metaDescription: "Theo dõi xuyên suốt tính năng chấm điểm và phân hạng nhà cung cấp trong Studio, từ khâu làm rõ quy tắc nghiệp vụ và nguyên mẫu HTML đến review chéo model, nghiệm thu trên bản xem trước và phát hành."
---

Để nhận được đầu ra chất lượng và ổn định từ đội agent trong Studio, mấu chốt không phải là giao hết mọi thứ rồi hy vọng AI tự đoán đúng. Điểm quyết định nằm ở việc **phân định rõ ranh giới giữa con người và AI**:

- **AI làm tốt nhất những gì**: đọc hiểu mã nguồn hiện có, soạn thiết kế kỹ thuật, viết code frontend và backend kèm kiểm thử tự động, chạy các bước kiểm tra, review độc lập chéo model và sửa nhanh dựa trên phản hồi cụ thể.
- **Con người phải nắm giữ những gì**: xác định mục tiêu và phạm vi nghiệp vụ, chốt nguyên mẫu giao diện và chi tiết tương tác, quyết định các trường hợp ngoại lệ về quy tắc, kiểm thử trực tiếp trên bản xem trước với đúng vai trò nghiệp vụ thực tế và quyết định thời điểm phát hành.

Hãy cùng theo chân Jordan — trưởng bộ phận thu mua — khi bổ sung tính năng **Chấm điểm và phân hạng nhà cung cấp** cho ứng dụng quản lý nhà cung cấp, một quy trình thực tế được thiết kế để hạn chế tối đa việc làm đi làm lại.

::figure request-lifecycle | Từ khâu làm rõ quy tắc và nguyên mẫu đến khi phát hành, mọi quyết định và bước thực thi đều gắn liền trên cùng một nhiệm vụ

## Làm rõ yêu cầu

Đây là bước tác động lớn nhất tới kết quả cuối cùng. Đưa ra một prompt mơ hồ như "làm giúp tôi chấm điểm và phê duyệt nhà cung cấp" sẽ buộc các agent phải tự bịa ra quy tắc và bố cục còn thiếu, kéo theo chi phí sửa lại rất lớn khi nghiệm thu.

Trước khi bắt đầu lập trình, hãy thống nhất ba điểm với Runner Agent trong **My Sessions** (theo cùng cách làm trong mục [Phát triển liên tục và cộng tác](../../manual/agent/workflow.md) của tài liệu hướng dẫn NocoBase):

1. **Khoanh phạm vi theo vòng nghiệp vụ và nêu rõ sự thật nghiệp vụ, không cần chỉ định chi tiết kỹ thuật**: Bạn không cần thiết kế bảng cơ sở dữ liệu hay API cho agent, nhưng cần chốt rõ ai là người sử dụng tính năng, công thức tính ra sao, trường hợp biên xử lý thế nào, dữ liệu lịch sử có bị ảnh hưởng không và điều kiện nào được tính là đạt nghiệm thu. Jordan chốt các quy tắc sau:
   - **Trọng số chấm điểm**: 40% tỷ lệ giao hàng đúng hạn, 40% tỷ lệ đạt chất lượng và 20% giá cả, quy đổi ra các hạng A, B, C.
   - **Quy tắc mặc định cho nhà cung cấp mới**: Nhà cung cấp mới chưa có lịch sử đơn hàng mặc định xếp hạng B và được phân hạng lại theo điểm sau ba tháng hợp tác.
   - **Giới hạn phạm vi**: Quy tắc phê duyệt chỉ áp dụng cho đơn hàng mới tạo của nhà cung cấp hạng C; không kích hoạt phê duyệt lại đối với các đơn hàng cũ.
2. **Dựng nguyên mẫu HTML một tệp trước đối với phần giao diện**: Các cột trong bảng, vị trí gắn nhãn phân hạng và thao tác lọc rất khó thống nhất chỉ bằng chữ. Hãy yêu cầu agent tạo một nguyên mẫu HTML một tệp rồi mở tính năng **Page preview** tương tác ngay trong phiên Studio hoặc phần đính kèm của nhiệm vụ (xem [Knowledge Base](../project/knowledge-base.md)). Chỉnh mật độ thông tin và thao tác trên giao diện thật cho đến khi ưng ý rồi mới bắt tay vào viết code chính thức.
3. **Rà soát mô tả nhiệm vụ trước khi khởi chạy**: Khi quy tắc, nguyên mẫu và kịch bản nghiệm thu đã chốt, nhờ agent tổng hợp thành nhiệm vụ **PUR-23, Supplier scoring and tiers**. Jordan đọc lại nội dung rồi nhấp **Start** để giao quyền điều phối cho Lead Agent.

![Runner Agent chuyển các quy tắc và nguyên mẫu đã chốt thành nhiệm vụ để rà soát trước khi bắt đầu](https://static-docs.nocobase.com/v3/studio/sessions-active-en-20261225.webp)

Với những yêu cầu nhỏ, đã rõ ràng từ đầu, bạn cũng có thể tạo thẳng nhiệm vụ từ biểu mẫu. Xem thêm tại [Đề xuất yêu cầu](../use/raise-a-request.md).

## Thiết kế và xác nhận quy tắc

Khi thay đổi có tác động tới mô hình dữ liệu, hành vi liên phân hệ hoặc phân quyền, Lead Agent trước tiên sẽ giao cho một agent có thế mạnh về suy luận kiến trúc lập kế hoạch triển khai. Agent đó đọc chính sách thu mua và bảng tiêu chí chấm điểm trong kho tri thức để xác định cần sửa phân hệ nào và tận dụng năng lực phê duyệt có sẵn của NocoBase ra sao, thay vì lao vào viết code mù quáng.

![Lead Agent giao bước thiết kế cho agent mạnh về suy luận kèm tài liệu nghiệp vụ và tiêu chí kiểm chứng](https://static-docs.nocobase.com/studio-en-req-dispatch-20261111-normal-2x.webp)

**AI sẽ dừng lại hỏi khi gặp khoảng trống trong quy tắc nghiệp vụ**: Trong lúc thiết kế, agent nhận ra chính sách thu mua hiện tại chỉ quy định "đơn hàng trên 50.000 USD phải có trưởng bộ phận thu mua phê duyệt", hoàn toàn chưa nhắc đến trường hợp đơn hàng dưới 50.000 USD của nhà cung cấp hạng C. Thay vì tự đoán, Lead Agent chuyển nhiệm vụ sang **Blocked** và hiển thị thẻ **Needs you** ngay đầu mục **My Tasks**.

Jordan trả lời bằng một quyết định nghiệp vụ rõ ràng (nếu chưa chắc nên chọn phương án nào, bạn có thể yêu cầu agent liệt kê các lựa chọn kèm ưu nhược điểm trước khi quyết định):

> Tất cả đơn hàng của nhà cung cấp hạng C đều bắt buộc phải phê duyệt, không phân biệt giá trị. Các nhà cung cấp khác tiếp tục áp dụng theo ngưỡng giá trị đơn hàng.

![Thẻ Needs you liệt kê quy tắc nghiệp vụ đang chờ người phụ trách xác nhận](https://static-docs.nocobase.com/studio-en-req-blocked-20261111-normal-2x.webp)

Ngay khi Jordan phản hồi, Lead Agent lập tức tiếp tục nhiệm vụ và phân công bước lập trình cho Execution Agent.

## Phát triển

Execution Agent làm việc trong một thư mục làm việc và branch riêng biệt trên runtime. Agent dựa trên các năng lực dữ liệu, phân quyền và phê duyệt có sẵn của NocoBase để triển khai phần tính điểm, cập nhật danh sách nhà cung cấp và kiểm tra phê duyệt đơn hàng, đồng thời bổ sung kiểm thử tự động rồi mở PR.

![Trang chi tiết nhiệm vụ hiển thị trạng thái thực thi, ghi chú bàn giao và toàn bộ luồng cộng tác](https://static-docs.nocobase.com/v3/studio/task-detail-en-20261225.webp)

Ngay khi PR được mở, các bước kiểm tra tự động cấu hình sẵn trên kho mã nguồn sẽ chạy. Nếu lượt chạy đầu tiên phát hiện "nhà cung cấp mới đang bị trống hạng thay vì mặc định là hạng B", Lead Agent chuyển thẳng nhật ký lỗi về cho Execution Agent sửa cho tới khi mọi bài kiểm tra đều đạt — con người không cần ngồi canh terminal.

## Review và nghiệm thu

Khi các bài kiểm tra tự động đã đạt, Lead Agent chỉ định một model từ **nhà cung cấp khác** thực hiện review độc lập chéo model cho PR, tập trung rà soát công thức tính điểm, rủi ro leo thang phân quyền, các trường hợp biên và độ phủ kiểm thử để khắc phục điểm mù của một model đơn lẻ.

![Execution Agent sửa lỗi theo kết quả kiểm tra và một model từ nhà cung cấp khác hoàn tất bước review độc lập](https://static-docs.nocobase.com/studio-en-review-thread-20261111-normal-2x.webp)

Sau khi cả kiểm tra tự động và review đều đạt, nhiệm vụ chuyển sang **In Review** kèm báo cáo bàn giao tóm tắt các thay đổi nghiệp vụ, kết quả kiểm chứng và những mục chưa được kiểm chứng (nếu có).

![Báo cáo bàn giao tóm tắt thay đổi nghiệp vụ và kết quả kiểm chứng để người phụ trách quyết định merge hoặc trả lại](https://static-docs.nocobase.com/studio-en-req-accept-20261111-normal-2x.webp)

**Vượt qua kiểm thử tự động không đồng nghĩa hành vi nghiệp vụ đã đúng — hãy luôn tự kiểm tra trên bản xem trước**:

1. **Kiểm thử luồng chính trên bản xem trước PR**: Mở bản xem trước trực tiếp của PR ngay trên trang nhiệm vụ và đối chiếu xem giao diện có khớp với nguyên mẫu HTML đã duyệt không (xem [Bản xem trước PR](../configure/pr-previews.md)).
2. **Chuyển sang các vai trò nghiệp vụ thực tế để kiểm tra phân quyền**: Đừng chỉ bấm thử bằng tài khoản quản trị rồi nhấn merge. Jordan đăng nhập bằng tài khoản nhân viên thu mua thông thường để tạo thử một đơn hàng 10.000 USD cho nhà cung cấp hạng C (xác nhận đơn được chuyển sang trưởng bộ phận thu mua phê duyệt) và một đơn 10.000 USD cho nhà cung cấp hạng A (xác nhận đơn đi thẳng không cần duyệt), sau đó kiểm tra xem các vai trò bị giới hạn có xem hay sửa được trường điểm hay không.
3. **Trả lại kèm dữ kiện cụ thể**: Nếu thấy bất kỳ điểm nào chạy sai kỳ vọng, nhấp **Send back** và nêu rõ bốn thông tin — **dùng tài khoản nào, thao tác những bước nào, thực tế thấy gì và kỳ vọng là gì**. Tránh nhận xét chung chung kiểu "chỗ này sai rồi"; phản hồi dựa trên dữ kiện cụ thể thường giúp agent sửa dứt điểm chỉ trong một lượt.

![Thẻ xem trước PR hiển thị trạng thái build, đường dẫn xem trước và tài khoản đăng nhập](https://static-docs.nocobase.com/studio-en-req-preview-20261111-normal-2x.webp)

Sau khi mọi thứ đều ổn, Jordan nhấp **Merge**. PR được merge vào nhánh chính và nhiệm vụ tự động chuyển sang **Done**. Xem chi tiết tại [Nghiệm thu và merge](../use/accept.md) và [Theo dõi tiến độ](../use/follow-progress.md).

## Phát hành và tích lũy tri thức

Sau khi merge, CI của kho mã nguồn triển khai thay đổi mới nhất lên môi trường kiểm thử. Trong mục **Releases**, trưởng dự án rà soát các nhiệm vụ đang chờ và đưa công việc này vào bản phát hành **v1.4.0**. Khi đội triển khai **v1.4.0** lên máy chủ production riêng rồi ghi nhận lại phiên bản production trên Studio, yêu cầu được đánh dấu rõ ràng là đã chạy chính thức. Xem thêm tại [Phát hành](../release/overview.md).

![Mục Releases kết nối môi trường kiểm thử, bản phát hành v1.4.0 và bản ghi phiên bản production](https://static-docs.nocobase.com/studio-en-supplier-releases-20261111-normal-2x.webp)

Song song đó, quy tắc đã xác nhận ("mọi đơn hàng của nhà cung cấp hạng C đều phải phê duyệt không phân biệt giá trị") cùng nguồn gốc trọng số chấm điểm được lưu vào [Project Memory](../project/project-memory.md) và merge theo PR, còn các chính sách và tài liệu tham chiếu dài hạn nằm trong [Knowledge Base](../project/knowledge-base.md). Lần tới khi có người yêu cầu "điều chỉnh điều khoản thanh toán theo hạng nhà cung cấp", đội agent sẽ tự động áp dụng lại các quy tắc này — kể cả khi người phụ trách nhiệm vụ hay model bên dưới đã thay đổi.

![Project Memory lưu giữ quy tắc phê duyệt hạng C và nguồn gốc trọng số chấm điểm](https://static-docs.nocobase.com/studio-en-supplier-memory-20261111-normal-2x.webp)
