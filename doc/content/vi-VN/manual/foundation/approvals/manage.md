---
title: Quản lý phê duyệt
description: Thiết lập phân quyền quản lý phê duyệt, xem tất cả yêu cầu, xử lý yêu cầu bị tắc, chấm dứt yêu cầu, bàn giao tác vụ và cấu hình thông báo phê duyệt mặc định cho ứng dụng.
---

Trong **System settings › Approvals**, quản trị viên phê duyệt có thể xem toàn bộ quy trình và yêu cầu phê duyệt trong ứng dụng cũng như xử lý các trường hợp bị tắc. Nếu bạn chỉ cần xử lý các yêu cầu của riêng mình, [trung tâm phê duyệt](center.md) là đủ.

<span id="permissions"></span>
## Phân quyền

Trên tab System settings của **System settings › Roles & permissions**, cấp quyền truy cập trang Approvals cho vai trò, sau đó chọn các quyền chi tiết tương ứng. Vai trò cần ít nhất một trong hai quyền "View approval flows" hoặc "View all approvals" để mở trang quản lý phê duyệt.

| Nhu cầu thao tác | Quyền cần cấp |
| --- | --- |
| Xem quy trình phê duyệt và phiên bản | View approval flows |
| Sửa luồng, kích hoạt phiên bản, bật quy trình | View approval flows, Manage approval flows |
| Chỉ định người xử lý cho môi trường hiện tại | View approval flows, Configure approval participants |
| Xóa phiên bản hoặc quy trình phê duyệt | View approval flows, Delete approval flows |
| Xem tất cả yêu cầu | View all approvals |
| Xử lý yêu cầu bị tắc, chấm dứt yêu cầu | View all approvals, Manage approvals |
| Bàn giao tác vụ (Pro) | View all approvals, Hand over tasks |

- Thay đổi người xử lý của phiên bản đang chạy cũng cần quyền "Manage approval flows".
- Quyền "Manage approval flows" tương đương quyền quản trị viên hệ thống, chỉ nên cấp cho quản trị viên hệ thống.

## Xem tất cả yêu cầu

Mở tab Items để xem danh sách yêu cầu theo trạng thái. Bạn có thể lọc theo quy trình phê duyệt, hoặc tìm theo mã phiếu, tiêu đề hay người đề xuất. Sắp xếp theo Waiting longest để ưu tiên rà soát các yêu cầu bị tồn đọng lâu nhất.

Nhấn vào một dòng để mở chi tiết yêu cầu cùng nhận xét ở từng bước.

![Tab Items trong quản lý phê duyệt, liệt kê toàn bộ yêu cầu theo trạng thái kèm bước xử lý hiện tại](https://static-docs.nocobase.com/v3/manual/foundation/approvals/admin-items-20261225.webp)

## Xử lý yêu cầu bị tắc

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

### Thử đồng bộ ngoài lại

<span class="edition-badge professional" title="Có sẵn trên phiên bản Professional và Enterprise">Professional+</span>

Khi kết quả phê duyệt gửi sang hệ thống bên ngoài vẫn thất bại sau nhiều lần thử lại, nhật ký hoạt động sẽ hiển thị "External sync failed". Kết quả phê duyệt không bị ảnh hưởng.

Hãy nhờ người phụ trách khôi phục hệ thống bên ngoài, sau đó nhấn **Retry external sync** trong yêu cầu và xác nhận nhật ký chuyển sang "External sync complete". Nếu không thấy nút này, nghĩa là thông điệp được phép bỏ qua và không cần xử lý thêm.

## Chấm dứt yêu cầu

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
## Thông báo mặc định

Cả Community và Pro đều dùng bộ thông báo mặc định của ứng dụng, được chỉnh sửa theo từng ngôn ngữ trong nhóm Approvals tại **System settings › Notifications › Notification templates**. Thay đổi có hiệu lực ngay với mọi lượt gửi tiếp theo, bao gồm cả các yêu cầu đang chạy; nhấn **Restore built-in text** để khôi phục nội dung gốc.

- **Kênh gửi**: mặc định gồm thông báo trong ứng dụng, email và thông báo đẩy trên web; bản sao mặc định không gửi email.
- **Ghi đè theo quy trình và theo nút (Pro)**: ghi đè mặc định [theo từng quy trình hoặc từng nút](designer.md#ghi-đè-thông-báo) trong trình thiết kế, trong đó thiết lập ở cấp nút ưu tiên hơn cấp quy trình.

### Sự kiện thông báo tích hợp sẵn

| Thông báo (khóa sự kiện) | Thời điểm gửi | Người nhận | Ghi đè theo nút (Pro) |
| --- | --- | --- | --- |
| Tác vụ mới (`todo`) | Một tác vụ sẵn sàng xử lý, bao gồm người duyệt tuần tự kế tiếp, chuyển tiếp hoặc chỉ định | Người xử lý tác vụ | Phê duyệt, Xử lý |
| Nhắc duyệt (`urge`, Pro) | Khi ghi nhận lượt nhắc duyệt | Người xử lý được nhắc | Phê duyệt, Xử lý |
| Thiếu người xử lý (`unassigned`, Pro) | Không tìm thấy người xử lý và luồng chuyển sang quản trị viên | Quản trị viên phê duyệt | Phê duyệt, Xử lý |
| Bản sao (`cc`) | Nút gửi bản sao phát gửi bản sao | Người nhận bản sao | Gửi bản sao |
| Đã phê duyệt (`approved`) | Yêu cầu được phê duyệt | Người đề xuất | — |
| Bị từ chối (`rejected`) | Yêu cầu bị từ chối | Người đề xuất | — |
| Trả về chỉnh sửa (`returned`) | Yêu cầu bị trả về để người đề xuất chỉnh sửa | Người đề xuất | — |
| Đã chấm dứt (`terminated`) | Yêu cầu bị quản trị viên chấm dứt | Người đề xuất | — |

- Các thao tác thu hồi hoặc hủy do người đề xuất tự thực hiện sẽ không gửi thông báo kết quả.
- Để thêm sự kiện thông báo tùy chỉnh (như nhắc quá hạn hoặc thông báo cho thao tác tùy chỉnh), xem [Tài liệu tham khảo lập trình › Đăng ký sự kiện thông báo tùy chỉnh](reference/extensions.md#sự-kiện-thông-báo-tùy-chỉnh).

### Biến mẫu và quyền hiển thị trường

Tiêu đề và nội dung thông báo hỗ trợ các biến giữ chỗ động:

- **Siêu dữ liệu yêu cầu và bước**: `{{document.title}}`, `{{approval.name}}`, `{{node.name}}`, `{{action.comment}}`, `{{document.url}}` và `{{actor.nickname}}`.
- **Trường biểu mẫu**: `{{values.<field>}}`, giới hạn trong các trường mà người nhận được phép xem ở bước đó; trường bị ẩn đối với người nhận sẽ không xuất hiện trong thông báo.
- **Đa ngôn ngữ và khóa bản dịch**: mỗi người nhận nhận mẫu thông báo theo ngôn ngữ ưu tiên của họ (lưu tách biệt theo từng ngôn ngữ); hãy giữ nguyên các khóa bản dịch hiện có khi đổi tên hoặc di chuyển nút để bản ghi đè cấp nút vẫn gắn kết đúng chỗ.
