---
title: Quy trình đa vai trò
metaDescription: "Tách riêng vai trò Người đề xuất yêu cầu (Requester) và Người phụ trách phát triển (Development Owner) trên phiên bản Professional và Enterprise để phân tách khâu xác nhận yêu cầu, nghiệm thu nghiệp vụ và merge code."
---

Nhiều đội ngũ phân tách trách nhiệm để phía nghiệp vụ định nghĩa yêu cầu và kiểm chứng kết quả, còn kỹ sư phụ trách khởi chạy phát triển và merge code. Trên Studio phiên bản Professional và Enterprise, bạn có thể chỉ định riêng **Requester** (Người đề xuất yêu cầu) và **Development Owner** (Người phụ trách phát triển) cho từng nhiệm vụ để các khâu xác nhận yêu cầu, giải đáp nghiệp vụ, nghiệm thu và merge đều giao đúng người.

::figure multi-role-workflow | Người đề xuất yêu cầu xác nhận yêu cầu và nghiệm thu kết quả bàn giao, trong khi người phụ trách phát triển khởi chạy thực thi và hoàn tất merge.

<span id="requester"></span>

## Trách nhiệm của từng vai trò

Ở phiên bản Community, một người phụ trách nhiệm vụ duy nhất đảm nhận toàn bộ các bước tiếp nhận, khởi chạy phát triển, nghiệm thu và merge. Phiên bản Professional và Enterprise bổ sung hai giai đoạn **Confirm requirements** và **Accept delivery** ở hai đầu sơ đồ quy trình, tách bạch phần nghiệm thu nghiệp vụ khỏi phần bàn giao code:

![Sơ đồ quy trình Enterprise tách riêng các giai đoạn xác nhận yêu cầu, khởi chạy, nghiệm thu bàn giao và merge](https://static-docs.nocobase.com/studio-guide-en-roles-20261127-9cb2501adb88.webp)

Xét một yêu cầu về thu mua — chặn tạo đơn hàng mới cho nhà cung cấp đang tạm ngưng nhưng vẫn cho phép nhập kho nhận hàng với các đơn hàng cũ — trong đó trưởng bộ phận thu mua là **Requester** còn một kỹ sư là **Development Owner**:

- **Requester** (mặc định là người tạo nhiệm vụ): Rà soát mô tả và tiêu chí nghiệm thu, trả lời các câu hỏi nghiệp vụ trong quá trình phát triển và nghiệm thu hoặc trả lại kết quả nghiệp vụ sau khi bàn giao.
- **Development Owner**: Tiếp nhận nhiệm vụ, khởi chạy đội agent sau khi yêu cầu đã được xác nhận, đồng thời rà soát kết quả kiểm tra PR và review code trước khi merge code sau bước nghiệm thu nghiệp vụ. Nếu không chọn Development Owner lúc tạo nhiệm vụ, Studio tự động áp dụng [người phụ trách phát triển mặc định](../project/workflows.md) của dự án.

Khi một người kiêm cả hai vai trò, người đó có thể khởi chạy phát triển và merge trực tiếp mà không cần thêm bước chuyển giao trung gian.

Khi hai người đảm nhận hai vai trò riêng biệt, Studio áp dụng ranh giới phân quyền rõ ràng:

- Requester không thể gán lại Development Owner hoặc đổi quy trình phát triển của nhiệm vụ.
- Development Owner không thể gán lại Requester hoặc bỏ qua bước nghiệm thu nghiệp vụ để merge hay hoàn tất nhiệm vụ.
- Trưởng dự án hoặc thành viên có quyền quản lý dự án có thể gán lại bất kỳ vai trò nào khi cần.

## Xác nhận yêu cầu và bắt đầu phát triển

Cả hai vai trò cùng theo dõi một thanh giai đoạn theo thời gian thực ở đầu trang nhiệm vụ, cho biết ai cần tiếp nhận hoặc khởi chạy, khi nào đội agent đang thực thi và ai đảm nhận bước nghiệm thu, merge tiếp theo:

1. **Development Owner tiếp nhận nhiệm vụ**: Mở nhiệm vụ được giao trong **My Tasks** và nhấp **Take over** để nhận trách nhiệm.
2. **Requester xác nhận yêu cầu**: Mở nhiệm vụ từ mục **Requester decisions** trong [Inbox](my-tasks.md#inbox), kiểm tra mô tả cùng tiêu chí nghiệm thu rồi nhấp **Confirm requirements**. Nếu chỉnh sửa mô tả nhiệm vụ khi đang ở trạng thái **Backlog**, yêu cầu cần được xác nhận lại.

   ![Requester rà soát tiêu chí nghiệm thu và nhấp Confirm requirements](https://static-docs.nocobase.com/studio-guide-en-confirm-20261127-348234208ba1.webp)

3. **Development Owner bắt đầu phát triển**: Khi yêu cầu hiển thị trạng thái đã xác nhận, nhấp **Start** để Lead Agent bắt đầu thực thi theo [quy trình](../project/workflows.md) của dự án.

   ![Khi yêu cầu đã được xác nhận, Development Owner có thể khởi chạy thực thi](https://static-docs.nocobase.com/studio-guide-en-start-20261127-05c759dfe470.webp)

## Trả lời câu hỏi và nghiệm thu bàn giao

**Trả lời câu hỏi nghiệp vụ trong lúc phát triển**: Nếu agent gặp câu hỏi về quy tắc nghiệp vụ giữa chừng (ví dụ: các đơn hàng đặt trước khi nhà cung cấp bị tạm ngưng có còn được nhập kho nhận hàng không), nhiệm vụ vẫn giữ ở trạng thái **In Progress**. Requester có thể trả lời ngay từ mục **Requester decisions** để đăng quyết định vào bình luận nhiệm vụ cho agent tiếp tục. Development Owner nếu nắm rõ quy tắc cũng có thể trả lời thay mặt Requester ngay trong nhiệm vụ.

**Nghiệm thu nghiệp vụ hoặc trả lại**: Khi nhiệm vụ chuyển sang **In Review**, Requester mở báo cáo bàn giao và bản xem trước PR trực tiếp từ **Requester decisions** để kiểm chứng cả hai kịch bản trên cùng một nhà cung cấp đang tạm ngưng — đơn hàng mới bị chặn, còn đơn hàng đặt trước thời điểm tạm ngưng vẫn nhập kho nhận hàng được. Nhấp **Accept** nếu mọi thứ đều đúng; nhấp **Send back** và ghi rõ bước nào chưa đạt (kèm ảnh chụp màn hình nếu cần) để đưa nhiệm vụ về **In Progress** sửa lại.

![Requester chọn Accept hoặc Send back trong khi Development Owner chờ để merge](https://static-docs.nocobase.com/studio-guide-en-accept-20261127-a2c5dc91ed1b.webp)

**Merge và hoàn tất**: Chừng nào Requester chưa nhấp **Accept**, thanh giai đoạn vẫn hiển thị nhiệm vụ đang chờ nghiệm thu nghiệp vụ và các nút merge/hoàn tất sẽ bị vô hiệu hóa đối với Development Owner. Sau khi được nghiệm thu, Development Owner kiểm tra kết quả kiểm tra PR cùng review code rồi hoàn tất bước [Nghiệm thu và merge](accept.md).

Nếu có một PR mới được liên kết sau khi đã nghiệm thu nghiệp vụ, Requester phải nghiệm thu lại. Khi Development Owner trả nhiệm vụ về để chỉnh sửa có ảnh hưởng đến hành vi nghiệp vụ, hãy chọn **Require the requester to accept again**.

## Khả dụng theo phiên bản

| Phiên bản | Mô hình vai trò |
| --- | --- |
| Community | Một người phụ trách nhiệm vụ duy nhất đảm nhận khởi chạy, giải đáp, nghiệm thu và merge |
| Professional / Enterprise | Hỗ trợ tách riêng vai trò Requester và Development Owner kèm bước chuyển giao ràng buộc theo từng giai đoạn |

Để cấu hình quy trình mặc định, người phụ trách phát triển mặc định và quy trình tùy chỉnh, xem [Quy trình](../project/workflows.md).
