---
title: Quản lý phê duyệt
description: "Cấu hình quyền quản lý phê duyệt, xem và xử lý toàn bộ yêu cầu (phân công lại, chỉ định người xử lý, thử lại đồng bộ ngoài, chấm dứt yêu cầu) và bàn giao công việc."
---

Trong **System settings › Approvals**, quản trị viên phê duyệt có thể xem toàn bộ quy trình và yêu cầu phê duyệt trong ứng dụng cũng như xử lý các trường hợp bị tắc. Nếu bạn chỉ cần xử lý các yêu cầu của riêng mình, [trung tâm phê duyệt](center.md) là đủ.

<span id="permissions"></span>

## Phân quyền

Trên tab System settings của **System settings › Roles & permissions**, cấp quyền truy cập trang Approvals cho vai trò, sau đó chọn các quyền chi tiết tương ứng. Vai trò cần ít nhất một trong hai quyền "View approval flows" hoặc "View all approvals" để mở trang quản lý phê duyệt.

![Cấu hình quyền truy cập trang và các quyền thao tác cho Approvals trên tab System settings trong Roles & permissions](https://static-docs.nocobase.com/v3/manual/foundation/approvals/admin-permissions-20261231.webp)

| Nhu cầu thao tác | Quyền cần cấp |
| --- | --- |
| Xem quy trình phê duyệt và phiên bản | View approval flows |
| Tạo/thiết kế luồng, mô phỏng, kiểm thử, nhập bản ứng viên không chứa mã | View approval flows, Manage approval flows |
| Viết hoặc nhập hook sự kiện và mã trang bước tùy chỉnh | View approval flows, Manage approval flows, Edit approval code |
| Kích hoạt hoặc chuyển đổi phiên bản, bật/tắt quy trình, sửa trực tiếp phiên bản đang bật chưa đóng băng | View approval flows, Publish approval flows |
| Chỉ định hoặc thay thế người xử lý cho môi trường hiện tại | View approval flows, Configure approval participants |
| Xóa phiên bản hoặc quy trình phê duyệt | View approval flows, Delete approval flows |
| Xem tất cả yêu cầu | View all approvals |
| Xử lý yêu cầu bị tắc (gán lại, chỉ định người xử lý, sự cố luồng con, thử đồng bộ ngoài lại), chấm dứt yêu cầu | View all approvals, Manage approvals |
| Bàn giao tác vụ (Pro) | View all approvals, Hand over tasks |

- **Edit approval code**, **Publish approval flows** và **Delete approval flows** là các quyền rủi ro cao — chỉ nên cấp cho quản trị viên hệ thống hoặc người phát hành đáng tin cậy. Việc sửa trực tiếp quy tắc luồng hoặc người xử lý trên phiên bản đang chạy chưa bị đóng băng cũng yêu cầu quyền **Publish approval flows**.

## Quản lý chứng từ

Mở tab Items để xem danh sách yêu cầu theo trạng thái. Bạn có thể lọc theo quy trình phê duyệt, hoặc tìm theo mã phiếu, tiêu đề hay người đề xuất. Sắp xếp theo Waiting longest để ưu tiên rà soát các yêu cầu bị tồn đọng lâu nhất.

Nhấn vào một dòng để mở chi tiết yêu cầu cùng nhận xét ở từng bước.

![Tab Items trong quản lý phê duyệt, liệt kê toàn bộ yêu cầu theo trạng thái kèm bước xử lý hiện tại](https://static-docs.nocobase.com/v3/manual/foundation/approvals/admin-items-20261225.webp)

### Gán lại với tư cách quản trị viên

<span class="edition-badge professional" title="Có sẵn trên phiên bản Professional và Enterprise">Professional+</span>

Khi người xử lý không thể thao tác, hãy mở yêu cầu, nhấn **Reassign** trên thanh tiêu đề, rồi chọn tác vụ và người xử lý mới.

- **Tách biệt với chuyển tiếp của người xử lý**: hộp thoại và nhật ký hoạt động ghi nhận đây là thao tác gán lại của quản trị viên; nếu chưa có ai xử lý yêu cầu, việc gán lại không chặn quyền rút yêu cầu của người đề xuất.
- **Tuân thủ phạm vi nhân sự**: chỉ chọn được những người nằm trong phạm vi nhân sự của quy trình hoặc bước đó; nếu người nhận vốn đã có một tác vụ chưa xử lý ở cùng bước, hộp thoại sẽ cảnh báo rằng mỗi tác vụ vẫn phải được xử lý riêng.

### Chỉ định người xử lý

Hai phiên bản xử lý khác nhau khi một bước bị trống người xử lý:

- **Pro**: mặc định yêu cầu sẽ dừng chờ tại bước đó và xuất hiện trong mục Needs an assignee. Hãy mở yêu cầu và nhấn **Assign**.
- **Community**: thao tác gửi hoặc xử lý sẽ báo lỗi kèm thông báo. Cần bổ sung người xử lý rồi thử lại.

Sau đó, hãy thêm thành viên vào vai trò hoặc điều chỉnh quy tắc người xử lý của bước để tình trạng này không lặp lại.

### Xử lý sự cố luồng con

<span class="edition-badge professional" title="Có sẵn trên phiên bản Professional và Enterprise">Professional+</span>

Khi một bước luồng con không thể khởi chạy, không lưu được kết quả hay không tiếp tục được — hoặc khi bản nháp con hay chứng từ con bị trả lại thuộc về tài khoản người đề xuất đã bị vô hiệu hóa — quản trị viên sẽ nhận được thông báo và bước đó xuất hiện trong hàng đợi **Subflow issues** của phần quản lý phê duyệt.

Mở yêu cầu cha và thao tác trực tiếp trên dòng luồng con trong mục Activity (chỉ con người thực hiện; Agent không thể khôi phục):

- **Retry**: thử khởi chạy lại, lưu kết quả lại hoặc tiếp tục lại sau khi đã sửa phiên bản đích, trường dữ liệu hoặc kết nối.
- **Reassign applicant**: chọn một người dùng đang hoạt động khác để khởi tạo luồng con khi quá trình khởi chạy thất bại hoặc chứng từ con vẫn ở trạng thái nháp.
- **Continue without saving**: cho yêu cầu cha đi tiếp khi yêu cầu con đã được phê duyệt nhưng việc ghi ngược kết quả gặp lỗi (ví dụ thiếu tệp đính kèm hoặc xung đột trường).

### Thử đồng bộ ngoài lại

<span class="edition-badge professional" title="Có sẵn trên phiên bản Professional và Enterprise">Professional+</span>

Khi kết quả phê duyệt gửi sang hệ thống bên ngoài vẫn thất bại sau nhiều lần thử lại, nhật ký hoạt động sẽ hiển thị "External sync failed". Kết quả phê duyệt không bị ảnh hưởng.

Hãy nhờ người phụ trách khôi phục hệ thống bên ngoài, sau đó nhấn **Retry external sync** trong yêu cầu và xác nhận nhật ký chuyển sang "External sync complete". Nếu không thấy nút này, nghĩa là thông điệp được phép bỏ qua và không cần xử lý thêm.

### Chấm dứt yêu cầu

Mở một yêu cầu đang xử lý hoặc đang chờ chỉnh sửa, nhấn **More actions › Terminate** và nhập lý do. Yêu cầu sẽ kết thúc ngay lập tức, người đề xuất nhận được thông báo và lý do được lưu lại trong nhật ký hoạt động.

<span id="task-handover"></span>

## Bàn giao tác vụ

<span class="edition-badge professional" title="Có sẵn trên phiên bản Professional và Enterprise">Professional+</span>

Khi nhân sự nghỉ việc hoặc chuyển vị trí, bạn có thể chuyển các tác vụ chưa xử lý của họ sang người khác:

1. Mở **Task handover** trên tab Tools.
2. Chọn người bàn giao và người tiếp nhận. Nếu chỉ muốn bàn giao một số quy trình nhất định, hãy tích chọn các quy trình đó.
3. Rà soát danh sách tác vụ trong khung xem trước rồi xác nhận.
4. Mỗi lượt chuyển tối đa 200 tác vụ. Nếu vẫn còn tồn đọng, tiếp tục xác nhận cho đến khi xong hết.

![Bàn giao tác vụ: sau khi chọn người bàn giao và người tiếp nhận, hệ thống xem trước các tác vụ sẽ chuyển cùng cảnh báo nếu có ủy quyền đang hiệu lực](https://static-docs.nocobase.com/v3/manual/foundation/approvals/approvals-delegate-20261225.webp)

Lưu ý:

- Chỉ các tác vụ chưa xử lý mới được chuyển. Các bản sao (Copy) vẫn giữ nguyên ở người ban đầu.
- Nếu người bàn giao đang có ủy quyền còn hiệu lực, trang sẽ hiển thị cảnh báo. Ủy quyền không tự chuyển theo tác vụ và cũng không tự kết thúc, nên cần xử lý riêng.
- Các yêu cầu phát sinh sau này vẫn tìm người theo vai trò, vì vậy hãy điều chỉnh lại vai trò của người bàn giao.
- Nếu người tiếp nhận nằm ngoài phạm vi nhân sự của bước hoặc đã có tác vụ ở cùng bước đó, khung xem trước sẽ tách riêng các tác vụ này sang mục bị bỏ qua kèm lý do, còn các tác vụ hợp lệ vẫn được bàn giao bình thường.

<span id="default-notifications"></span>
