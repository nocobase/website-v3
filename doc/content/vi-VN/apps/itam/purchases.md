---
title: "Mua sắm"
description: "Tạo đơn mua hàng trong NocoITAM và gửi phê duyệt, sau đó xác nhận nhận hàng theo thực tế khi hàng về. Thiết bị, tồn kho và bản quyền phần mềm sẽ tự động được ghi nhận vào sổ tài sản khi nhận hàng."
---

Đơn mua hàng ghi nhận cần mua gì, lý do mua và cho phòng ban nào, đồng thời theo dõi xuyên suốt từ khâu phê duyệt cho đến khi nhận đủ hàng. Danh sách **Purchases** mặc định hiển thị ở dạng board với mỗi trạng thái là một cột, và bạn có thể chuyển sang dạng bảng.

![Giao diện dạng board của danh sách Purchases](https://static-docs.nocobase.com/v3/apps/itam/purchases.webp)

## Đơn mua hàng

Trong danh sách **Purchases**, chọn **New purchase order**. Bạn có thể tự điền trong tab **Fill in a form**, hoặc chuyển sang **AI organise** rồi dán yêu cầu mua hàng, email, báo giá hoặc tải tệp tài liệu lên: AI sẽ sắp xếp thành một đơn mua hàng và khớp từng dòng hàng với model hoặc sản phẩm phần mềm có sẵn trong sổ tài sản để bạn kiểm tra trước khi lưu; xem [AI organise](form-capture.md).

| Phần | Nội dung |
| --- | --- |
| **Basic information** | Người phụ trách, lý do (New hire, Batch replacement, Stock replenishment, Project, Fault replacement hoặc Other), mô tả, phòng ban, ngày cần hàng, nhà cung cấp và đơn vị tiền tệ |
| **Purchase lines** | Mỗi dòng là một model hoặc sản phẩm phần mềm kèm số lượng và đơn giá. Loại hạng mục tự động theo danh mục của model: thiết bị, phụ kiện, vật tư tiêu hao, linh kiện hoặc bản quyền phần mềm (vĩnh viễn hoặc gói đăng ký) |

Nếu model hoặc sản phẩm phần mềm chưa có trong sổ tài sản, bạn cần tạo nó trong [Dữ liệu tham chiếu](master-data.md) trước khi thêm vào dòng mua hàng. Trên bản nháp, nút **Parse a document** cho phép trích xuất thêm các dòng hàng từ báo giá, hóa đơn hoặc phiếu giao hàng.

**Owner** là nhân sự CNTT theo dõi đơn mua hàng, mặc định là người tạo đơn. Chỉ người phụ trách mới có thể chỉnh sửa, gửi phê duyệt và rút lại đơn. Khi người phụ trách nghỉ phép hoặc nghỉ việc, bất kỳ ai có quyền sửa đơn mua hàng đều có thể bàn giao đơn cho người khác khi đơn vẫn đang mở.

<span id="approval"></span>
## Phê duyệt

Khi đơn mua hàng đã sẵn sàng, chọn **Submit for approval** và chọn một người phê duyệt trong danh sách những người có quyền phê duyệt; nếu chỉ lưu nháp thì chưa cần chọn người phê duyệt. Nếu có người khác cùng có quyền phê duyệt, bạn không thể tự chọn chính mình. Danh sách người có quyền phê duyệt được cấu hình trong [Cài đặt nghiệp vụ](settings.md#who-may-approve), mặc định là IT Asset Manager.

Sau khi gửi đi:

- Người phê duyệt nhận thông báo trong [**Inbox**](inbox.md#inbox), đơn mua hàng xuất hiện trong cột **To approve** trên [Bảng điều khiển](workbench-and-reports.md#workbench) của họ và nằm trong mục **Waiting for me** của danh sách **Purchases**.
- [**Approval assistant**](approval-review.md) bắt đầu rà soát đơn: kiểm tra xem tồn kho hoặc thiết bị nhàn rỗi có đáp ứng được không, so sánh giá mua trước đây cùng các yêu cầu tương tự, rồi đưa ra khuyến nghị kèm nhận xét soạn sẵn. Đề xuất này hiển thị trong [**To decide**](inbox.md#to-decide) của người phê duyệt và ngay trên trang đơn mua hàng; người phê duyệt có thể tham khảo hoặc tự quyết định.
- Người phê duyệt chọn **Approve** hoặc **Reject** trên trang đơn mua hàng. Khi từ chối bắt buộc phải nhập nhận xét. Người phụ trách đơn sẽ nhận được thông báo về kết quả.

Đơn mua hàng đang chờ phê duyệt không thể chỉnh sửa; để thay đổi, hãy chọn **Withdraw** để rút đơn về lại trạng thái nháp. Đơn bị từ chối có thể chỉnh sửa và gửi lại bằng **Resubmit for approval**.

Sau khi đã được phê duyệt, lý do, mô tả, phòng ban, ngày cần hàng, nhà cung cấp, đơn vị tiền tệ và các dòng hàng không thể chỉnh sửa nữa, vì quyết định phê duyệt gắn với đúng nội dung tại thời điểm đó. Nếu có sai sót, hãy hủy đơn và tạo yêu cầu mới. Đơn mua hàng ở trạng thái chờ phê duyệt, đã phê duyệt hoặc đã đặt hàng có thể hủy bằng **Cancel order** (do người gửi hoặc người phê duyệt thực hiện); bản nháp thì chỉ cần xóa trực tiếp.

<span id="manage-approvals"></span>
### Quản lý phê duyệt

Quy trình phê duyệt đơn mua hàng và thanh lý vận hành trên plugin Approvals. Trong **System settings › Approvals**, quản trị viên hệ thống có thể:

- bật hoặc tắt quy trình phê duyệt mua sắm hay thanh lý trong mục **Flows**. Khi một luồng đang tắt, người dùng không thể gửi yêu cầu mới, còn các quy trình đang chạy vẫn hoàn tất bình thường; bật lại để tiếp tục.
- xem toàn bộ yêu cầu phê duyệt trong mục **Items** và chấm dứt các quy trình bị kẹt. Khi đó, đơn mua hàng hoặc đề xuất thanh lý sẽ quay về trạng thái nháp.

Các thao tác phê duyệt, từ chối và rút lại chỉ thực hiện trên chính trang của đơn mua hàng hoặc đề xuất thanh lý.

<span id="receiving"></span>
## Nhận hàng

Sau khi đặt hàng với nhà cung cấp, chọn **Mark as ordered** rồi nhập ngày đặt hàng và ngày dự kiến giao. Nếu quá ngày dự kiến giao mà hàng vẫn chưa về đủ, thẻ đơn mua hàng sẽ hiển thị "Delivery N days overdue" và được đẩy lên đầu cột **Purchasing** trên Bảng điều khiển.

Khi hàng về tới nơi, chọn **Receive** trên **Purchase lines** và nhập chính xác những gì thực sự nhận được trong đợt này trên một biểu mẫu duy nhất, bỏ trống phần chưa về:

| Loại hạng mục | Thông tin cần nhập |
| --- | --- |
| **Devices** | Mỗi thiết bị một dòng kèm số sê-ri. Bạn có thể dán cả một cột số sê-ri từ bảng tính, hoặc quét lần lượt bằng máy quét mã vạch. Địa điểm, phòng ban sở hữu, ngày hết bảo hành và người phụ trách chỉ cần nhập một lần cho cả dòng hàng |
| **Accessories, consumables, components** | Số lượng thực nhận, và chọn nhập vào **An existing record** (bản ghi tồn kho cùng model) hoặc **A new record** (nhập tên, địa điểm và người phụ trách) |
| **Entitlements** | Số suất bản quyền nhận được, và chọn cộng vào **An existing entitlement** hoặc tạo **A new entitlement**. Bản quyền sẵn có giữ nguyên điều khoản cũ; với bản quyền mới, nhập mô hình cấp phép, hình thức tính phí, ngày gia hạn và các thông tin liên quan |

Khi xác nhận nhận hàng, hệ thống kiểm tra toàn bộ biểu mẫu: nếu số lượng vượt quá phần còn thiếu, có số sê-ri bị trùng lặp hoặc đã tồn tại trong sổ tài sản, hay thiếu số sê-ri ở danh mục bắt buộc phải có số sê-ri, toàn bộ đợt nhận hàng sẽ chưa được ghi nhận và các lỗi sẽ được đánh dấu rõ ràng. Khi kiểm tra đạt, các thiết bị được ghi nhận ở trạng thái "In stock", số lượng tồn kho và số suất bản quyền tự động tăng lên, và tất cả đều được liên kết với đơn mua hàng. Đơn hàng giao từng phần có thể nhận hàng nhiều lần và tự chuyển sang trạng thái "Completed" khi đợt giao cuối cùng hoàn tất.

Khi nhà cung cấp gửi phiếu giao hàng, bạn có thể chọn **Receive from delivery note**: dán nội dung phiếu giao hàng hoặc tải lên tệp Excel, CSV, Word hay PDF dạng văn bản. AI sẽ đối chiếu hàng hóa với các dòng mua hàng, điền sẵn biểu mẫu, đồng thời chỉ ra các mục giao thiếu, số sê-ri không khớp số lượng và mã đơn hàng không trùng khớp; bạn kiểm tra lại rồi mới xác nhận nhận hàng. AI không bao giờ tự động lưu. Thống kê mức sử dụng tính năng này hiển thị trên trang form capture trong **Agents**; xem [Nhận hàng từ phiếu giao hàng](form-capture.md#receiving-from-delivery-notes).

Tab **Received records** trên trang đơn mua hàng liệt kê toàn bộ thiết bị, bản ghi tồn kho và bản quyền phần mềm đã nhận từ đơn đó.
