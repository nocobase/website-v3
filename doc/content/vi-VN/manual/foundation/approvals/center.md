---
title: Trung tâm phê duyệt
description: "Khởi tạo yêu cầu phê duyệt, theo dõi tiến độ, thu hồi hoặc hủy yêu cầu, xử lý tác vụ, thiết lập ủy quyền, xem bản sao và in hay xuất phiếu trong trung tâm phê duyệt."
---

Nhấn **Approvals** trên menu chính để mở trung tâm phê duyệt. Mọi người dùng đã đăng nhập đều có thể truy cập và chỉ nhìn thấy các yêu cầu liên quan đến mình. Trung tâm phê duyệt sử dụng không gian làm việc hai cột — thanh bên, danh sách yêu cầu và chi tiết phiếu đang chọn ngay kế bên — giúp bạn duyệt qua từng mục bằng phím `J` và `K`. Các huy hiệu trên menu và thanh bên hiển thị số tác vụ chờ xử lý, yêu cầu bị trả lại và bản sao chưa đọc.

| Danh sách | Nội dung bên trong |
| --- | --- |
| Waiting for me | Các yêu cầu đang chờ bạn xử lý (bao gồm cả tác vụ được ủy quyền cho bạn, có gắn nhãn tên người ủy quyền) |
| Started by me | Các yêu cầu bạn đã gửi, bản nháp của bạn, cùng các yêu cầu bị trả lại hoặc đã thu hồi trong tab Returned |
| Handled by me | Các yêu cầu bạn đã xử lý |
| Copied to me | Các yêu cầu được gửi bản sao (CC) cho bạn |
| Delegated by me (Pro) | Các yêu cầu do người nhận ủy quyền của bạn xử lý, chia theo các tab Needs assignee, Pending và Handled |

## Khởi tạo yêu cầu phê duyệt

1. Nhấn **Start an approval** rồi tìm kiếm mẫu phê duyệt theo tên hoặc duyệt theo danh mục.
2. Điền thông tin vào biểu mẫu và kiểm tra các bước cùng người xử lý dự kiến hiển thị ở bên cạnh.
3. Nhấn **Submit**.

![Biểu mẫu khởi tạo yêu cầu với luồng phê duyệt dự kiến được đánh số hiển thị ở bên phải](https://static-docs.nocobase.com/v3/manual/foundation/approvals/start-form-20261225.webp)

Chưa điền xong? Nhấn **Save draft** để lưu nháp, sau đó mở lại trong **Started by me › Drafts** để làm tiếp hoặc xóa đi. Khi một luồng (chẳng hạn bước [Luồng con](nodes.md#luồng-con) chế độ thủ công) tạo bản nháp cần bạn hoàn thiện, bản nháp đó sẽ xuất hiện trong **Started by me › Drafts** với nhãn **To submit**, số đếm màu đỏ trên tab cùng liên kết tới yêu cầu cha.

## Theo dõi tiến độ

Mở yêu cầu trong **Started by me**. Thanh tiến độ cho biết phiếu đang ở bước nào và chờ ai xử lý, còn mục Activity hiển thị ý kiến và thời điểm thao tác của từng người.

- **Nhắc người xử lý** (Pro): Nhấn **Remind**, tối đa một lần mỗi giờ cho từng yêu cầu.
- **Chỉnh sửa yêu cầu bị trả lại**: Mở phiếu tại tab **Returned** trong **Started by me**, cập nhật thông tin rồi nhấn **Resubmit**. Luồng phê duyệt sẽ chạy lại từ đầu.
- **Tiến độ phê duyệt song song và luồng con** (Pro): với [Phê duyệt song song](nodes.md#phê-duyệt-song-song), mục Progress và Activity nhóm từng nhánh kèm trạng thái, nhận xét và trạng thái đóng sớm; với [Luồng con](nodes.md#luồng-con), mục Activity hiển thị trạng thái quy trình phê duyệt con, kết quả trả về và đường dẫn mở trực tiếp nếu bạn có quyền truy cập. Khi hủy, chấm dứt hoặc bỏ bản nháp của một yêu cầu con gắn với luồng con, hệ thống sẽ giải thích trước tác động tới yêu cầu cha.

Hệ thống sẽ gửi thông báo cho bạn khi yêu cầu được phê duyệt, bị từ chối hoặc bị trả lại.

![Mục Activity của yêu cầu cha trong trung tâm phê duyệt hai cột: đang chờ bước luồng con Advance petty cash và hiển thị trạng thái của yêu cầu Petty cash được liên kết](https://static-docs.nocobase.com/v3/manual/foundation/approvals/center-subflow-activity-20261231.webp)

![Yêu cầu bị trả lại trong không gian làm việc hai cột: được chọn trong Started by me › Returned, hiển thị người trả lại và lý do ở phía trên](https://static-docs.nocobase.com/v3/manual/foundation/approvals/document-returned-20261225.webp)

<span id="withdraw-or-cancel"></span>
### Thu hồi hoặc hủy yêu cầu

**Withdraw** giúp lấy lại yêu cầu đang chạy để bạn sửa đổi. **Cancel request** chấm dứt hoàn toàn yêu cầu đó. Muốn hủy bỏ một yêu cầu đang trong tiến trình, hãy thu hồi trước rồi mới hủy.

| | Withdraw | Cancel request |
| --- | --- | --- |
| Thời điểm dùng được | Khi yêu cầu đang xử lý | Sau khi đã thu hồi hoặc bị trả lại |
| Sau khi thực hiện | Sửa lại và gửi lại | Kết thúc, không thể gửi lại |
| Hạn mức nghiệp vụ đang giữ | Vẫn giữ nguyên | Được giải phóng |

- Mặc định, bạn chỉ có thể thu hồi trước khi có bất kỳ ai xử lý yêu cầu (chuyển giao và thêm người ký cũng tính là đã xử lý). Nếu không thu hồi được, di chuột vào nút để xem lý do.
- Hàng cuối áp dụng cho các loại phê duyệt giữ hạn mức ngay khi gửi, chẳng hạn ngân sách hoặc số ngày phép; chi tiết phụ thuộc vào cấu hình của mẫu phê duyệt. Nếu không định gửi lại nữa, hãy hủy yêu cầu để hạn mức được giải phóng.

![Yêu cầu do người gửi tự thu hồi trong Started by me › Returned: có thể chỉnh sửa để gửi lại hoặc hủy bỏ](https://static-docs.nocobase.com/v3/manual/foundation/approvals/document-withdrawn-20261225.webp)

## Xử lý tác vụ

1. Chọn một yêu cầu trong **Waiting for me** và xem nội dung ở cột bên phải.
2. Nhập ý kiến vào ô **Approval comment**.
3. Chọn hành động và xác nhận; danh sách sẽ tự động chuyển sang tác vụ kế tiếp, hoặc bạn có thể dùng phím `J` và `K` để chuyển qua lại.

![Yêu cầu được quản lý mở trong trung tâm phê duyệt hai cột: danh sách Waiting for me bên trái, khung nhập nhận xét cùng các nút Approve, Reject và Return bên phải](https://static-docs.nocobase.com/v3/manual/foundation/approvals/document-handler-20261225.webp)

Khi bạn giữ tác vụ ở nhiều nhánh song song — hoặc giữ đồng thời cả vai trò của chính mình lẫn tác vụ được ủy quyền hay thêm người ký — các tab sẽ xuất hiện ở đầu thẻ tác vụ để bạn chuyển đổi qua lại và gửi quyết định độc lập cho từng tác vụ.

![Tác vụ song song nhiều nhánh trong trung tâm phê duyệt hai cột: cùng một người duyệt giữ cả tác vụ Legal review và Finance review và chuyển đổi giữa chúng qua các tab trên thẻ tác vụ](https://static-docs.nocobase.com/v3/manual/foundation/approvals/center-parallel-tasks-20261231.webp)

Các hành động khả dụng phụ thuộc vào loại bước và cấu hình luồng:

**Hành động ở bước phê duyệt**

| Hành động | Kết quả | Yêu cầu nhận xét |
| --- | --- | --- |
| Approve | Chuyển sang bước tiếp theo, hoặc chờ các người duyệt còn lại | Tùy chọn theo mặc định (có thể cấu hình) |
| Reject | Kết thúc yêu cầu | Bắt buộc theo mặc định (có thể cấu hình hoặc tắt) |
| Return | Trả yêu cầu về cho người đề xuất, bước trước hoặc một bước đã đi qua trước đó | Luôn bắt buộc |

Khi bỏ phiếu theo tỷ lệ hoặc số lượng, một phiếu từ chối chỉ tính là một phiếu không đồng ý chứ không lập tức kết thúc yêu cầu. Ứng dụng cũng có thể cung cấp các [hành động tùy chỉnh](../../../develop/app/approvals/extensions.md#thao-tác-phê-duyệt-tùy-chỉnh), ví dụ nút **Ask for feedback** trong ảnh dưới đây để đặt câu hỏi ngược lại cho người rà soát ở bước trước.

**Hành động ở bước xử lý**

Bước xử lý dùng để điền bổ sung thông tin hoặc hoàn thành một đầu việc thay vì bỏ phiếu duyệt hay từ chối. Sau khi điền đủ các trường bắt buộc, nhấn **Complete** (nhận xét tùy chọn theo mặc định) để đẩy yêu cầu sang bước tiếp theo.

**Hành động chung**

**Comment** có thể dùng ở bất kỳ giai đoạn nào để để lại trao đổi (bắt buộc nhập nhận xét) mà không ảnh hưởng đến luồng đi của phiếu.

### Chuyển giao và thêm người ký

<span class="edition-badge professional" title="Khả dụng trên phiên bản Professional và Enterprise">Professional+</span>

Cả hai thao tác đều nằm trong menu **More** trên thẻ tác vụ (nhận xét tùy chọn):

- **Transfer**: Chuyển bước này cho người khác xử lý thay. Chọn người tiếp nhận và ghi rõ lý do.
- **Add signer**: Hoạt động theo một trong hai chế độ được cấu hình trên nút — **đi tiếp về phía trước** (người ký được thêm có thể duyệt, từ chối, trả về hoặc hoàn thành bước giống hệt người xử lý gốc) hoặc **gửi về để quyết định** (người ký được thêm chọn **Agree** hoặc **Disagree** — bắt buộc nhập nhận xét khi chọn không đồng ý — mà không từ chối yêu cầu, còn người xử lý gốc đưa ra quyết định cuối cùng).

Khi mẫu phê duyệt hoặc bước đó có cấu hình phạm vi nhân sự, danh sách chọn chỉ hiển thị những người thuộc phạm vi cho phép.

![Thẻ tác vụ phiên bản Pro: menu More cung cấp Transfer cùng các thao tác phối hợp khác, kèm hành động tùy chỉnh Ask for feedback trên thanh thao tác](https://static-docs.nocobase.com/v3/manual/foundation/approvals/task-more-menu-20261225.webp)

## Bản sao (CC)

Các yêu cầu gửi bản sao chỉ nhằm thông tin, không yêu cầu thao tác phê duyệt. Chọn phiếu trong **Copied to me** để xem nội dung hoặc bình luận. Nhấn **Mark as read** sau khi đọc xong; chỉ mở xem phiếu sẽ không tự động đánh dấu là đã đọc.

![Danh sách Copied to me hai cột với các yêu cầu chia theo tab All, Unread và Read](https://static-docs.nocobase.com/v3/manual/foundation/approvals/center-cc-20261225.webp)

## Ủy quyền phê duyệt

<span class="edition-badge professional" title="Khả dụng trên phiên bản Professional và Enterprise">Professional+</span>

Trước khi đi công tác hoặc nghỉ phép, bạn có thể ủy quyền cho người khác xử lý các yêu cầu phê duyệt gửi đến trong thời gian vắng mặt. Tính năng ủy quyền gồm hai lối vào trong trung tâm phê duyệt: **Delegation rules** ở cuối thanh bên để quản lý quy tắc, và **Delegated by me** liệt kê các phiếu đã ủy quyền kèm chi tiết từng phiếu ngay bên cạnh.

### Quy tắc ủy quyền

Mở **Delegation rules** ở cuối thanh bên, gồm hai tab:

- **My delegations**: Nhấn **New delegation**, chọn người nhận ủy quyền cùng ngày bắt đầu và ngày kết thúc (tính gộp cả hai ngày), rồi lưu lại.
  - Chỉ những yêu cầu gửi đến trong thời gian hiệu lực mới chuyển sang người nhận ủy quyền; các yêu cầu đã giao trước đó vẫn ở lại với người xử lý ban đầu.
  - Những bước không cho phép ủy quyền vẫn yêu cầu người xử lý gốc thực hiện, và người nhận ủy quyền không bao giờ tự duyệt yêu cầu của chính mình.
  - Ủy quyền chỉ áp dụng một cấp: yêu cầu do người khác ủy quyền cho bạn sẽ không tiếp tục chuyển sang người nhận ủy quyền của bạn.
  - Bạn có thể sửa hoặc hủy quy tắc chưa bắt đầu hiệu lực. Với quy tắc đang chạy, hãy dùng **Change end date** hoặc **End now**.
- **Delegated to me**: Liệt kê các ủy quyền mà người khác giao cho bạn. Các yêu cầu được ủy quyền xuất hiện thẳng trong **Waiting for me** kèm nhãn ghi rõ bạn đang xử lý thay ai, và nhật ký hoạt động cũng ghi nhận thao tác được thực hiện thay mặt ai.

![Ngăn kéo New delegation: chọn người nhận ủy quyền, khoảng ngày và múi giờ cùng phần xem trước khung thời gian bên dưới](https://static-docs.nocobase.com/v3/manual/foundation/approvals/delegation-new-20261225.webp)

### Phiếu đã ủy quyền và thu hồi

Mở **Delegated by me** trên thanh bên trung tâm phê duyệt để theo dõi các yêu cầu đã ủy quyền cùng chi tiết phiếu qua các tab **All**, **Needs assignee**, **Pending** và **Handled**. Khi hết thời hạn ủy quyền, những phiếu mà người nhận ủy quyền chưa xử lý sẽ không tự động quay về:

- **Bạn tự thu hồi**: Chọn yêu cầu trong **Delegated by me** rồi nhấn **Recall** trên thanh tiêu đề để tự xử lý.
- **Người nhận ủy quyền trả lại**: Người nhận ủy quyền nhấn **Give back** trong menu **More** trên thẻ tác vụ.

Nếu tài khoản người nhận ủy quyền bị vô hiệu hóa hoặc người đó chính là người gửi yêu cầu, quy tắc ủy quyền không có hiệu lực và yêu cầu sẽ nằm trong mục **Needs assignee** kèm huy hiệu đỏ. Hãy mở phiếu và nhấn **Choose an assignee** để giao lại cho chính bạn hoặc một người khác.

![Danh sách Delegated by me hai cột với các tab All, Needs assignee, Pending, Handled và nút Choose an assignee ở bên phải](https://static-docs.nocobase.com/v3/manual/foundation/approvals/delegated-list-20261225.webp)

## In và xuất dữ liệu

<span class="edition-badge professional" title="Khả dụng trên phiên bản Professional và Enterprise">Professional+</span>

Mở một yêu cầu đã gửi, nhấn **Print** trên thanh tiêu đề và chọn mẫu:

- **Standard document**: Chọn các phần cần in, xem trước rồi nhấn **Print**. Để lưu thành PDF, chọn "Save as PDF" trong cửa sổ in của trình duyệt.
- **Word template**: Xem trước rồi nhấn **Download Word** để tải tệp `.docx` đã điền sẵn dữ liệu, sau đó in từ Word.

Mẫu **Standard document** hỗ trợ hai kiểu hiển thị kết quả phê duyệt: **Results of each step** chỉ liệt kê lần gửi gần nhất, còn **Full process** liệt kê toàn bộ các lần gửi, bao gồm cả lượt trả lại và chuyển giao.

![Bản xem trước in của Standard document với danh sách mẫu và tùy chọn nội dung ở bên trái cùng khung xem trước ở bên phải](https://static-docs.nocobase.com/v3/manual/foundation/approvals/print-dialog-20261225.webp)

Để xử lý lịch sử phê duyệt trong bảng tính, nhấn **More actions › Export approval record (CSV)**.
