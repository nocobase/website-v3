---
title: Loại nút
description: "Các loại nút phê duyệt trong NocoBase 3: khởi tạo, phê duyệt, xử lý, rẽ nhánh điều kiện, phê duyệt song song, CC và luồng con, bao gồm quy tắc chọn người, phương thức duyệt, thao tác và phân quyền trường."
---

Luồng phê duyệt được ghép từ các loại nút khác nhau. Trong trình thiết kế Pro, nhấn **+** giữa các bước trên sơ đồ để thêm nút, hoặc yêu cầu Agent cục bộ/trực tuyến cấu hình trong `flow.json`.

## Khởi tạo

Nút Khởi tạo xác định ai được phép gửi yêu cầu và các quy tắc chung cho toàn quy trình:

- **Người khởi tạo và bản nháp**: cho phép tất cả mọi người hoặc giới hạn theo vai trò/người dùng, và bật tắt lưu nháp.
- **Quy tắc thu hồi**: xác định khi nào người nộp có thể thu hồi yêu cầu đang chạy (mặc định chỉ trước khi có người xử lý; chuyển tiếp và thêm người ký đều tính là đã xử lý).
- **Gộp duyệt trùng (Pro+)**: tự động gộp các bước duyệt trùng người.
- **Trống người xử lý và người xử lý là người nộp**: quy định cách xử lý khi không tìm thấy người duyệt (báo lỗi, chuyển quản trị viên chỉ định hoặc tự động duyệt) và khi người xử lý chính là người nộp đơn. Quy trình tạo trong trình thiết kế Pro mặc định ghi `"onEmpty": "admin"`; các phiên bản cũ không khai báo `onEmpty` vẫn tiếp tục báo lỗi `NO_ASSIGNEE` ngay cả sau khi nâng cấp lên Pro chứ không tự động chuyển đổi ngầm.

## Phê duyệt

### Quy tắc chọn người xử lý

Trên nút phê duyệt hoặc nút xử lý, nhấn **Add people**. Bạn có thể kết hợp nhiều tùy chọn cùng lúc.

| Nhóm | Tùy chọn | Người xử lý |
| --- | --- | --- |
| Liên quan đến người đề xuất | Superiors | Cấp trên trực tiếp hoặc cao hơn N cấp |
| Liên quan đến người đề xuất | Department leaders | Trưởng phòng của người đề xuất hoặc cao hơn N cấp |
| Liên quan đến người đề xuất | Department members | Thành viên phòng ban của người đề xuất hoặc cao hơn N cấp |
| Người cụ thể | Users with a role | Những người đang giữ vai trò đó tại thời điểm chạy |
| Người cụ thể | Specific users | Người dùng được chỉ định riêng cho môi trường hiện tại |
| Người cụ thể | Leaders or members of specific departments | Trưởng phòng hoặc thành viên của các phòng ban được chọn, chỉ áp dụng cho môi trường hiện tại |
| Từ biểu mẫu | User field | Người dùng do người đề xuất chọn trên biểu mẫu |

- Khi một phòng ban không có trưởng phòng, tùy chọn **When nobody leads it** quyết định sẽ tiếp tục tìm lên cấp trên (**Look further up**) hay xem như trống người xử lý (**Treat as vacant**). Nếu người đề xuất chính là trưởng phòng, yêu cầu sẽ do trưởng phòng cấp trên xử lý.
- Chọn người theo phòng ban hoặc cấp trên yêu cầu đã bật plugin phòng ban và người đề xuất có phòng ban chính. Tùy chọn **Direct superiors first** còn yêu cầu tính năng cấp trên trực tiếp của phiên bản Enterprise. Ở bản Community, [Agent cục bộ](agent.md#cấu-hình-phê-duyệt-bằng-agent-cục-bộ) thiết lập các quy tắc này trong gói phê duyệt; với bản Pro, bạn còn có thể chọn trong trình thiết kế.
- **Nhân sự theo từng môi trường**: **Specific users** và các phòng ban được chọn đích danh trong trình thiết kế chỉ lưu cho môi trường hiện tại và không có trong `flow.json` khi xuất gói. Người có quyền "Configure approval participants" có thể thay thế người xử lý mặc định của bất kỳ bước nào trong môi trường hiện tại; bước đó sẽ hiển thị nhãn **Modified in this environment** kèm tùy chọn **Restore default**.
- Nhấn **Preview users** và chọn một tài khoản ở mục Preview as if started by để xem trước ai sẽ xử lý yêu cầu của người đó và hệ thống đã tìm ra họ theo quy tắc nào.

![Thiết lập nút quản lý duyệt: menu Add people đang mở với ba nhóm tùy chọn, đặt cạnh nút Preview users](https://static-docs.nocobase.com/v3/manual/foundation/approvals/designer-assignee-20261225.webp)

> [!NOTE]
> Khi bật plugin phòng ban, các quy tắc chọn người tương đối theo phòng ban và cấp trên (chẳng hạn trưởng phòng của người đề xuất hoặc cấp trên trực tiếp) đều vượt qua bước kiểm tra ngoại tuyến và build kho mã nguồn. Các phòng ban được chọn theo ID cụ thể sẽ khác nhau giữa các môi trường và nên được cấu hình riêng theo từng môi trường; xem [Cô lập môi trường cho luồng và người xử lý](../../../develop/app/approvals/definition.md#cô-lập-môi-trường-cho-luồng-và-người-xử-lý).

<span id="replace-a-person"></span>

### Phương thức phê duyệt

Khi có nhiều người cùng duyệt ở một bước, chọn tiêu chí để bước đó được tính là đã duyệt:

| Phương thức | Điều kiện được tính là đã duyệt |
| --- | --- |
| Một người bất kỳ (Any one) | Chỉ cần một người duyệt |
| Tất cả (Everyone) | Tất cả đều phải duyệt, có thể đặt duyệt tuần tự |
| Theo tỷ lệ hoặc số lượng | Đạt đúng tỷ lệ hoặc số người duyệt bạn quy định |

### Thao tác được phép và phạm vi nhân sự

Thiết lập riêng cho từng bước xem có được phép từ chối, trả về, chuyển tiếp, ủy quyền hay thêm người ký không, và có bắt buộc nhập nhận xét không. Nếu ứng dụng có [thao tác phê duyệt tùy chỉnh](../../../develop/app/approvals/extensions.md#thao-tác-phê-duyệt-tùy-chỉnh), bạn cũng bật tại đây.

Nhấn **Set people** để giới hạn danh sách người có thể nhận chuyển tiếp, được thêm làm người ký hoặc tiếp nhận tác vụ khi quản trị viên gán lại hay bàn giao. Bạn có thể đặt phạm vi mặc định cho cả quy trình tại nút bắt đầu (bao gồm tùy chọn **Exclude the applicant**) rồi ghi đè riêng cho từng bước; danh sách "Specific users" trong phạm vi này được lưu tách biệt theo từng môi trường.

![Thao tác được phép trên nút tài chính duyệt: từ chối, trả về, thao tác tùy chỉnh, chuyển tiếp kèm phạm vi nhân sự, ủy quyền và thêm người ký](https://static-docs.nocobase.com/v3/manual/foundation/approvals/designer-actions-20261225.webp)

### Phân quyền trường

Trên tab Fields của một nút, đặt trạng thái cho từng trường là ẩn, chỉ xem, được sửa hoặc bắt buộc nhập.

- Quyền khi tạo mới và quyền khi chỉnh sửa sau khi bị trả về được thiết lập riêng biệt.
- Trường mới tạo mặc định được sửa khi khởi tạo và khi chỉnh sửa lại, còn các bước khác ở chế độ chỉ xem. Hãy đặt ẩn các trường bảo mật ở những bước không được phép thấy.
- Mọi người trong cùng một bước đều thấy giống nhau. Hãy tách thành hai bước nếu các vai trò cần xem nội dung khác nhau.

![Tab Fields của nút tài chính duyệt, nơi từng trường có thể đặt ẩn, chỉ xem, được sửa hoặc bắt buộc](https://static-docs.nocobase.com/v3/manual/foundation/approvals/designer-permissions-20261225.webp)

## Xử lý

Nút Xử lý dùng để điền bổ sung thông tin biểu mẫu hoặc thực hiện công việc nghiệp vụ thay vì biểu quyết đồng ý hay từ chối.

- Áp dụng cùng quy tắc chọn người và phân quyền trường như nút Phê duyệt.
- Người xử lý điền các trường được phép sửa rồi nhấn **Hoàn tất** (ý kiến mặc định không bắt buộc) để chuyển sang bước tiếp theo; có thể bật thao tác trả về khi cần.

## Rẽ nhánh điều kiện

Nút Rẽ nhánh điều kiện đánh giá các điều kiện từ trái sang phải và đi theo nhánh đầu tiên thỏa mãn:

- Biểu thức có thể tham chiếu trường biểu mẫu (`values.<trường>`), thuộc tính người nộp, hoặc kết quả và giá trị của các bước trước (bao gồm số lượng nhánh trong phê duyệt song song và các trường đầu ra của luồng con; giá trị chọn nhiều hỗ trợ các toán tử tập hợp `contains any` / `contains all` / `contains none of`).
- Luôn giữ một nhánh mặc định ở cuối để mọi yêu cầu không khớp điều kiện cụ thể vẫn có đường đi rõ ràng.

## Phê duyệt song song

<span class="edition-badge professional" title="Có trên phiên bản Professional và Enterprise">Professional+</span>

Nút **Phê duyệt song song** (`parallel`) gửi cùng một yêu cầu tới nhiều phòng ban hoặc vai trò để xem xét đồng thời rồi gộp các quyết định thành một kết quả duy nhất (ví dụ: Pháp chế, Tài chính và An ninh cùng thẩm định hợp đồng nhà cung cấp). Nếu chỉ cần nhiều người cùng phản hồi trên một bước duyệt duy nhất, hãy dùng một nút Phê duyệt với chế độ `Everyone` hoặc bỏ phiếu theo tỷ lệ/số lượng; nếu cần biểu mẫu riêng kèm luồng xử lý độc lập, hãy dùng [Luồng con](#luồng-con).

![Nút phê duyệt song song trong trình thiết kế luồng: các nhánh Pháp chế, Tài chính và nhánh An ninh có điều kiện trên sơ đồ, kèm thiết lập hợp nhất ở bên phải](https://static-docs.nocobase.com/v3/manual/foundation/approvals/designer-parallel-20261231.webp)

- **Các nhánh**: yêu cầu ít nhất hai nhánh, mỗi nhánh chứa một nút Phê duyệt riêng với quy tắc người xử lý, phương thức duyệt, thao tác được phép, phân quyền trường, sự kiện và thông báo riêng. Không được lồng nút xử lý, CC, rẽ nhánh điều kiện, luồng con hoặc nút phê duyệt song song khác bên trong nhánh.
- **Điều kiện tham gia**: mỗi nhánh có thể khai báo điều kiện `when` tùy chọn, được đánh giá một lần khi luồng đi vào bước này. Khác với nút Rẽ nhánh điều kiện, nếu một điều kiện không thể đánh giá (chẳng hạn so sánh một trường đang trống), nhánh đó mặc định **vẫn được đưa vào** và ghi chú trong Activity để giá trị trống không bao giờ âm thầm bỏ qua một lượt thẩm định. Nếu không có nhánh nào tham gia, bước này được bỏ qua và luồng tiếp tục.
- **Quy tắc hợp nhất và dừng sớm**:
  - **Tất cả các nhánh** (`all`, mặc định): mọi nhánh tham gia đều phải phê duyệt; nhánh đầu tiên từ chối sẽ xác định bước không được thông qua.
  - **Một nhánh bất kỳ** (`any`): nhánh đầu tiên phê duyệt sẽ cho bước đi tiếp; bước chỉ thất bại khi tất cả các nhánh tham gia đều từ chối.
  - **End once the result is certain** (`shortCircuit`, mặc định bật): đóng các tác vụ nhánh còn lại ngay khi kết quả đã ngã ngũ; tắt tùy chọn này nếu muốn đợi mọi nhánh tham gia hoàn tất.
- **Khi các nhánh không phê duyệt**: chọn **từ chối** yêu cầu, **trả về** cho người đề xuất hoặc **tiếp tục** với kết quả `rejected` để các nhánh phía sau xử lý tiếp. Mọi nhánh bị từ chối, người duyệt và nhận xét đều được tổng hợp trong Progress, Activity và thông báo.
- **Trả về và tác vụ nhiều nhánh**: thao tác trả về từ bất kỳ nhánh nào sẽ lập tức trả yêu cầu về cho người đề xuất hoặc một bước đứng trước nút phê duyệt song song (không bao giờ trả sang nhánh khác). Nếu cùng một người xuất hiện ở nhiều nhánh, mỗi nhánh tạo một tác vụ độc lập và không bao giờ bị gộp duyệt trùng.
- **Kết quả cho các bước sau**: các nhánh điều kiện và luồng con phía sau có thể đọc kết quả của bước song song (`approved`, `skipped` hoặc `rejected`), số nhánh đã duyệt/từ chối/tổng số nhánh và kết quả của từng nhánh riêng lẻ.

## CC

Nút CC gửi thông tin cho người liên quan nắm tiến độ mà không làm dừng luồng phê duyệt:

- Người nhận có thể là vai trò, người dùng chỉ định hoặc người đề xuất. Khi bật plugin phòng ban, có thể chọn thêm thành viên phòng ban, trưởng phòng và cấp trên.
- Bước CC chỉ hỗ trợ quyền trường **ẩn** hoặc **chỉ xem**; trường bảo mật bị ẩn sẽ không hiển thị trên trang cũng như trong nội dung thông báo.
- Người nhận xem tại mục **CC cho tôi** và nhấn **Đánh dấu đã đọc**.

## Luồng con

<span class="edition-badge professional" title="Có trên phiên bản Professional và Enterprise">Professional+</span>

Nút **Luồng con** (`subflow`) khởi chạy một quy trình phê duyệt khác trong cùng ứng dụng, chờ quy trình đó hoàn tất rồi tiếp tục, trả về hoặc kết thúc yêu cầu cha (ví dụ: khởi chạy phiếu tạm ứng quỹ nhỏ trong quy trình duyệt công tác nước ngoài, hoặc khởi chạy phiếu sử dụng con dấu trong luồng hợp đồng).

![Nút luồng con trong trình thiết kế luồng: cấu hình quy trình đích, người đề xuất, chế độ khởi chạy và ánh xạ trường đầu vào](https://static-docs.nocobase.com/v3/manual/foundation/approvals/designer-subflow-20261231.webp)

- **Quy trình đích**: chọn bất kỳ quy trình phê duyệt nào trong cùng ứng dụng đang có phiên bản hiện hành hợp lệ; quy trình đang tắt vẫn có thể được khởi chạy từ bước luồng con. Các quy trình đang bị tham chiếu không thể xóa, đồng thời việc tắt hoặc chuyển phiên bản của chúng sẽ cảnh báo danh sách các quy trình cha đang phụ thuộc.
- **Người đề xuất và chế độ khởi chạy**:
  - **Người đề xuất**: mặc định là người đề xuất của yêu cầu cha, hoặc phân giải từ trường người dùng, vai trò, phòng ban hay người dùng chỉ định theo môi trường; phải phân giải ra đúng một người dùng đang hoạt động, nếu không bước sẽ rơi vào hàng đợi [Sự cố luồng con](manage.md#xử-lý-sự-cố-luồng-con) của quản trị viên.
  - **Submit automatically** (`auto`, mặc định): gửi trực tiếp dữ liệu đã ánh xạ; nếu dữ liệu không đạt kiểm tra hợp lệ, hệ thống sẽ tạo bản nháp để người đề xuất của luồng con tự bổ sung.
  - **The subflow's applicant completes and submits it** (`manual`): thông báo cho người đề xuất của luồng con và tạo bản nháp gắn nhãn **To submit** trong **Started by me › Drafts** (bắt buộc khi luồng con có các trường bắt buộc không ánh xạ được như bảng con).
- **Ánh xạ trường đầu vào và đầu ra**: ánh xạ trường giữa quy trình cha và quy trình con (không hỗ trợ ánh xạ bảng con). Các trường đầu ra được chọn có thể ghi ngược vào trường của quy trình cha hoặc giữ lại làm kết quả bước cho các điều kiện và luồng con phía sau. Lưu ý rằng **mọi người có quyền xem yêu cầu cha đều thấy kết quả bước trả về**, kể cả khi họ không có quyền xem yêu cầu con — tránh đưa ra các trường bảo mật.
- **Vòng đời và chính sách xử lý sự cố**:
  - Khi yêu cầu con bị trả về chỉnh sửa, yêu cầu cha vẫn tiếp tục chờ trên cùng chứng từ con đó; khi thu hồi hoặc kết thúc yêu cầu cha, yêu cầu con đang mở cũng kết thúc theo.
  - **If rejected** (`onRejected`): từ chối yêu cầu cha, trả về cho người đề xuất của yêu cầu cha, hoặc tiếp tục với kết quả `rejected`.
  - **If canceled, terminated, or draft discarded** (`onCancelled`): hủy yêu cầu cha hoặc trả về cho người đề xuất của yêu cầu cha.
- **Mô phỏng**: khi mô phỏng luồng có bước luồng con trong trình thiết kế, bạn có thể chỉ định cách luồng con kết thúc và kết quả trả về để xem trước các nhánh phía sau.

Để đăng ký nút luồng chờ tùy chỉnh kết nối hệ thống bên ngoài thông qua plugin mở rộng, xem [Phát triển › Phát triển mở rộng](../../../develop/app/approvals/extensions.md#nút-luồng-tùy-chỉnh).
