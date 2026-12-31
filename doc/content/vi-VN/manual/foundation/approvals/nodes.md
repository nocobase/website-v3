---
title: Loại nút
description: "Các loại nút phê duyệt trong NocoBase 3: khởi tạo, phê duyệt, xử lý, rẽ nhánh điều kiện, CC và luồng con, bao gồm quy tắc chọn người, phương thức duyệt, thao tác và phân quyền trường."
---

Luồng phê duyệt được ghép từ các loại nút khác nhau. Trong trình thiết kế Pro, nhấn **+** giữa các bước trên sơ đồ để thêm nút, hoặc yêu cầu Agent cục bộ/trực tuyến cấu hình trong `flow.json`.

## Khởi tạo

Nút Khởi tạo xác định ai được phép gửi yêu cầu và các quy tắc chung cho toàn quy trình:

- **Người khởi tạo và bản nháp**: cho phép tất cả mọi người hoặc giới hạn theo vai trò/người dùng, và bật tắt lưu nháp.
- **Quy tắc thu hồi**: xác định khi nào người nộp có thể thu hồi yêu cầu đang chạy (mặc định chỉ trước khi có người xử lý; chuyển tiếp và thêm người ký đều tính là đã xử lý).
- **Gộp duyệt trùng (Pro+)**: tự động gộp các bước duyệt trùng người.
- **Trống người xử lý và người xử lý là người nộp**: quy định cách xử lý khi không tìm thấy người duyệt (báo lỗi, chuyển quản trị viên chỉ định hoặc tự động duyệt) và khi người xử lý chính là người nộp đơn.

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
| Người cụ thể | Leaders or members of specific departments | Trưởng phòng hoặc thành viên của các phòng ban được chọn |
| Từ biểu mẫu | User field | Người dùng do người đề xuất chọn trên biểu mẫu |

- Khi một phòng ban không có trưởng phòng, tùy chọn **When nobody leads it** quyết định sẽ tiếp tục tìm lên cấp trên (**Look further up**) hay xem như trống người xử lý (**Treat as vacant**). Nếu người đề xuất chính là trưởng phòng, yêu cầu sẽ do trưởng phòng cấp trên xử lý.
- Chọn người theo phòng ban hoặc cấp trên yêu cầu đã bật plugin phòng ban và người đề xuất có phòng ban chính. Tùy chọn **Direct superiors first** còn yêu cầu tính năng cấp trên trực tiếp của phiên bản Enterprise.
- Nhấn **Preview users** và chọn một tài khoản ở mục Preview as if started by để xem trước ai sẽ xử lý yêu cầu của người đó và hệ thống đã tìm ra họ theo quy tắc nào.

![Thiết lập nút quản lý duyệt: menu Add people đang mở với ba nhóm tùy chọn, đặt cạnh nút Preview users](https://static-docs.nocobase.com/v3/manual/foundation/approvals/designer-assignee-20261225.webp)

> [!NOTE]
> Hãy duy trì các quy trình chọn người theo phòng ban hoặc cấp trên trực tiếp trong trình thiết kế của môi trường đích. Bước kiểm tra ngoại tuyến và quá trình build kho mã nguồn không nạp plugin phòng ban, đồng thời ID phòng ban khác nhau giữa các môi trường nên các quy tắc này không thể build cùng kho mã nguồn ứng dụng; xem [Cô lập môi trường cho luồng và người xử lý](../../../develop/app/approvals/definition.md#cô-lập-môi-trường-cho-luồng-và-người-xử-lý).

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

- Biểu thức có thể tham chiếu trường biểu mẫu (`values.<trường>`), thuộc tính người nộp hoặc kết quả các bước trước.
- Luôn giữ một nhánh mặc định ở cuối để mọi yêu cầu không khớp điều kiện cụ thể vẫn có đường đi rõ ràng.

## CC

Nút CC gửi thông tin cho người liên quan nắm tiến độ mà không làm dừng luồng phê duyệt:

- Người nhận có thể là vai trò, người dùng chỉ định, người nộp đơn hoặc thành viên/trưởng phòng ban (Pro+ khi bật plugin phòng ban).
- Bước CC chỉ hỗ trợ quyền trường **ẩn** hoặc **chỉ xem**; trường bảo mật bị ẩn sẽ không hiển thị trên trang cũng như trong nội dung thông báo.
- Người nhận xem tại mục **CC cho tôi** và nhấn **Đánh dấu đã đọc**.

## Luồng con

<span class="edition-badge professional" title="Có trên phiên bản Professional và Enterprise">Professional+</span>

Khi một bước cần chờ kiểm tra tuân thủ bên ngoài, tiến trình con song song hoặc luồng lồng nhau hoàn tất trước khi tiếp tục luồng phê duyệt chính, plugin có thể đăng ký loại nút luồng tùy chỉnh với lõi phê duyệt và tiếp tục bước sau khi tiến trình con kết thúc. Xem [Phát triển › Phát triển mở rộng](../../../develop/app/approvals/extensions.md#nút-luồng-tùy-chỉnh).
