---
title: "AI organise và nhận hàng từ phiếu giao hàng"
description: "Dùng AI organise để điền đơn mua hàng, model và các biểu mẫu khác từ văn bản dán vào hoặc tài liệu tải lên, và dùng tính năng nhận hàng từ phiếu giao hàng để đọc phiếu giao hàng và điền phiếu nhận; bạn kiểm tra mọi thông tin trước khi lưu."
---

AI của NocoITAM có thể điền sẵn biểu mẫu thay bạn: sắp xếp tài liệu như yêu cầu mua hàng, báo giá hay phiếu giao hàng vào đúng các trường biểu mẫu để bạn kiểm tra, chỉnh sửa và lưu lại. AI không bao giờ tự động lưu dữ liệu và không bao giờ tự tạo dữ liệu tham chiếu. Công việc này do **Form capture** đảm nhận — một trong các agent trên [trang Agents](agents.md#the-agents-page). Agent cần có một model khả dụng. Model, skill và chỉ dẫn của nó được cấu hình trên trang riêng; xem [Model, skill và chỉ dẫn](agents.md#models-skills-and-instructions).

Bạn có thể dán trực tiếp nội dung, hoặc tải lên hay kéo thả cùng lúc nhiều tệp. AI đọc được văn bản từ các tệp Excel, CSV, Word, PDF có lớp văn bản và văn bản thuần. Ảnh chụp, bản scan cùng các tệp `.xls`, `.doc` đời cũ không có lớp văn bản để AI đọc, nên bạn hãy dán nội dung của chúng vào thay thế. Các tệp tải lên sẽ được lưu làm tệp đính kèm trên bản ghi tương ứng.

<span id="where-it-is-used"></span>
## Phạm vi áp dụng

Trên trang của Form capture trong **Agents**, mục **Where it is used** liệt kê các biểu mẫu mà agent hỗ trợ theo từng nhóm. Mỗi nhóm có công tắc riêng và mặc định đều bật:

| Nhóm | Biểu mẫu |
| --- | --- |
| **Purchasing** | Đơn mua hàng và các dòng hàng |
| **Receiving** | Nhận hàng theo chứng từ giao hàng |
| **Catalog** | Model, sản phẩm phần mềm, hãng sản xuất, danh mục và các trường dữ liệu của chúng |
| **Repairs** | Ghi nhận phiếu sửa chữa, báo cáo sửa chữa và báo giá |
| **Disposals** | Ghi nhận đợt thanh lý và chứng thư thanh lý |

![Trang Form capture với các nhóm biểu mẫu ở bên phải](https://static-docs.nocobase.com/v3/apps/itam/form-capture.webp)

Khi tắt một nhóm, các biểu mẫu thuộc nhóm đó sẽ không còn hiển thị tùy chọn AI mà chuyển sang nhập tay. Tắt Form capture ngay trên thẻ của agent sẽ tắt toàn bộ các nhóm. Việc thay đổi các công tắc này đòi hỏi quyền chỉnh sửa cài đặt nghiệp vụ.

<span id="ai-organise"></span>
## AI organise

Khi có model khả dụng, các hộp thoại dưới đây mở mặc định ở tab **AI organise**; chọn **Fill in a form** bên cạnh để chuyển sang tự điền thủ công:

| Tạo mới | Bạn cung cấp | AI điền sẵn |
| --- | --- | --- |
| **Purchase order** | Yêu cầu mua hàng, email, báo giá hoặc hóa đơn | Lý do mua, nhà cung cấp, phòng ban, các mốc ngày, ghi chú cùng model hoặc sản phẩm phần mềm, số lượng và đơn giá của từng dòng |
| **Model**, **Software product** | Hãng sản xuất và tên model, ví dụ "Dell OptiPlex 7010 SFF" | Danh mục, mã model, thông số kỹ thuật, số tháng bảo hành, ngày ra mắt, ngày ngừng bán và ngày ngừng hỗ trợ cùng nhiều trường khác |
| **Manufacturer** | Tên hãng sản xuất | Trang web, địa chỉ hỗ trợ, số điện thoại và email hỗ trợ |
| **Category** | Tên danh mục, có thể kèm thêm một câu mô tả mục đích sử dụng | Danh mục cha, quy tắc, giá trị mặc định và các trường mở rộng |

![AI organise khi tạo mới một đơn mua hàng](https://static-docs.nocobase.com/v3/apps/itam/purchase-ai-organise.webp)

Sau khi AI điền xong, hãy rà soát biểu mẫu:

- Những giá trị gắn nhãn **Check** là phần AI chưa chắc chắn; nhãn này biến mất ngay khi bạn chỉnh sửa lại giá trị đó.
- Model, sản phẩm phần mềm, nhà cung cấp, phòng ban và các dữ liệu tham chiếu tương tự chỉ được đối khớp với bản ghi đã có trên sổ tài sản — theo mã model hoặc theo tên trùng khớp hoàn toàn. Các dòng chưa khớp được liệt kê ngay cạnh biểu mẫu; hãy chọn bản ghi sẵn có cho từng dòng, hoặc nhấp **New model** / **New software product** để tạo mới rồi thêm dòng đó vào. Khi nhà cung cấp trong văn bản chưa có trong danh sách, một gợi ý sẽ hiện ngay dưới trường và bạn có thể nhấp **New vendor**. AI không bao giờ gượng ép khớp một mục chưa có vào bản ghi gần giống — chẳng hạn sẽ không gán M4 vào bản ghi M3 sẵn có trên sổ tài sản.
- Nhập yêu cầu chỉnh sửa vào ô **Tell the AI what to change** rồi nhấp **Adjust** để AI tổ chức lại từ tài liệu gốc cùng biểu mẫu hiện tại.
- Không có dữ liệu nào được ghi cho đến khi bạn lưu. Sau khi lưu, các thông tin do AI điền sẽ mang nhãn **AI suggested** trong lịch sử bản ghi.

Khi bạn tạo mới model, sản phẩm phần mềm hoặc hãng sản xuất, AI ưu tiên tra cứu trên web trước và liệt kê các trang đã đọc dưới mục **Read from**; AI chỉ điền những mốc ngày có nêu rõ trên trang. Khi model đang dùng không hỗ trợ tìm kiếm web, AI không tra cứu trực tuyến mà dựa vào kiến thức sẵn có của model, vì vậy hãy kiểm tra kỹ mọi giá trị. Phía trên biểu mẫu sẽ liệt kê các bản ghi cùng mã hoặc tên có nguy cơ trùng lặp. Nếu hãng sản xuất nêu trong văn bản chưa có trong danh sách, AI không tự tạo mà hiển thị gợi ý kèm nút **New manufacturer** để bạn tạo.

Với model, sản phẩm phần mềm, hãng sản xuất hoặc danh mục đã có, nhấp **Refine** trên trang bản ghi đó: AI sẽ kiểm tra, bổ sung và hiệu chỉnh thông tin. Những giá trị khác với bản gốc được gắn nhãn **Changed**, và di chuột vào sẽ xem được giá trị ban đầu. Nhấp lưu để cập nhật bản ghi.

Trên đơn mua hàng ở trạng thái nháp hoặc bị từ chối, người phụ trách hoặc người tạo có thể nhấp **Parse a document** bên cạnh danh sách dòng và chọn tệp báo giá, hóa đơn hay tài liệu tương tự; các dòng AI đọc được sẽ được thêm vào danh sách đang chỉnh sửa.

Phương pháp của AI organise nằm trong skill `form-capture`, còn cách tra cứu model và sản phẩm phần mềm nằm trong skill `product-lookup`. Bạn có thể chỉnh sửa cả hai trong **System settings › AI › Skills**, và chọn trên trang của Form capture những skill mà agent cần tuân theo. Sửa chữa và thanh lý cũng hỗ trợ đọc tài liệu: đọc báo cáo sửa chữa hoặc hóa đơn khi hoàn tất sửa chữa, đọc báo giá khi ghi nhận báo giá, và đọc chứng thư tái chế hoặc hủy dữ liệu khi thực hiện thanh lý; xem [Sửa chữa](repairs.md) và [Thanh lý](disposals.md).

<span id="receiving-from-delivery-notes"></span>
## Nhận hàng từ phiếu giao hàng

Khi một đơn mua hàng ở trạng thái đã đặt hàng hoặc đã nhận một phần, thẻ danh sách dòng của đơn sẽ có nút **Receive from delivery note**. Chọn tệp phiếu giao hàng để mở hộp thoại **Receive** và bắt đầu phân tích. Bạn cũng có thể dán thẳng nội dung phiếu giao hàng vào hộp thoại, hoặc kéo thả hay tải tệp lên.

Đối chiếu với các dòng của đơn mua hàng, AI điền sẵn số lượng nhận đợt này, số sê-ri của từng thiết bị và ngày hết hạn bảo hành. Khi phiếu giao hàng có nêu thời hạn bảo hành (ví dụ "bảo hành 36 tháng"), ngày hết hạn được tính từ ngày giao hàng; khi không nêu, trường ngày được để trống để hệ thống tự tính theo số tháng bảo hành của model. Mọi giá trị do AI điền đều có biểu tượng ✨ bên cạnh; di chuột vào để xem thông tin đó trích từ vị trí nào trên phiếu giao hàng. Biểu tượng này biến mất khi bạn chỉnh sửa giá trị.

Trong lúc AI đọc, các quy tắc kiểm tra sẽ rà soát kết quả của AI và liệt kê các vấn đề phát hiện được dưới mục **Delivery note checks**:

- Khi mã model trên phiếu giao hàng khớp với mã model của một dòng đơn hàng, mã model sẽ là căn cứ quyết định ngay cả khi AI đánh giá khác.
- Khi mã model thuộc một dòng nhưng tên mặt hàng rõ ràng là sản phẩm khác, dòng đó sẽ được để trống để bạn tự kiểm tra.
- Các mặt hàng không khớp với bất kỳ dòng nào trên đơn mua hàng và các dòng bản quyền phần mềm chỉ được liệt kê ra, không bao giờ bị ép nhập vào.
- Hệ thống hiện gợi ý khi số đơn hàng trên phiếu giao hàng khác với đơn mua hàng hiện tại, khi số lượng giao ít hơn phần còn chờ nhận, hoặc khi số lượng số sê-ri không khớp với số lượng nhận.
- Số lượng vượt quá phần còn chờ nhận, số sê-ri bị lặp ngay trong đợt giao này và số sê-ri đã tồn tại trên sổ tài sản sẽ bị quy tắc chặn lại và không thể nhận hàng.

Sau khi đã kiểm tra kỹ mọi thông tin, nhấp **Receive N items**; chỉ đến lúc này dữ liệu mới được ghi vào sổ tài sản. Đóng hộp thoại sẽ hủy bỏ kết quả đọc này. Lần nhận hàng trong lịch sử sẽ ghi chú rõ được lập dựa trên phiếu giao hàng nào.

Cách AI đọc phiếu giao hàng được viết trong skill `delivery-matching`. Với quản trị viên, thẻ **Receiving from delivery notes** trên trang Form capture trong **Agents** trình bày ranh giới trách nhiệm và hiệu quả hoạt động của tính năng này:

| Hành động | Bên thực hiện |
| --- | --- |
| Đọc phiếu giao hàng, đối khớp với các dòng đơn hàng và điền sẵn biểu mẫu | Tự động |
| Nhận hàng (ghi vào sổ tài sản) | Con người |
| Xử lý sai lệch: giao thiếu, giao sai hoặc các dòng không khớp | Con người |

Mục **Acceptance** thống kê tổng số lần đọc, số lần đã nhận hàng, hủy bỏ hay thất bại, cũng như số giá trị AI điền được giữ nguyên theo đề xuất, đã chỉnh sửa hoặc bị xóa, cùng số giá trị do con người nhập thêm. Danh sách các lần đọc gần nhất hiển thị ngay bên dưới.
