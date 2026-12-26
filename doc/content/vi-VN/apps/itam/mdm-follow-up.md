---
title: "MDM difference follow-up"
description: "Sau mỗi đợt đồng bộ từ MDM, MDM difference follow-up chuyển các điểm sai lệch giữa sổ tài sản và MDM thành phương án xử lý để người phụ trách xác nhận và thực thi."
---

Trang [MDM review](device-sync.md#mdm-review) liệt kê những thiết bị có dữ liệu sai lệch giữa sổ tài sản và MDM, còn MDM difference follow-up phân tích từng thiết bị để đề xuất cách xử lý cho bạn. Các thiết bị có người dùng trên MDM khác với sổ tài sản sẽ được gửi tới người phụ trách thiết bị đó; những bản ghi chỉ có trên MDM mà chưa có trong sổ tài sản và các thiết bị chưa có người phụ trách sẽ được gửi tới các IT Asset Manager. Mỗi hạng mục đều kèm lý do cụ thể, còn trường hợp agent chưa chắc chắn sẽ để lại cho con người tự đánh giá. Agent sử dụng skill `device-sync` và tuân theo [Business guidance](agents.md#business-guidance). Model, skill và chỉ dẫn của agent được cấu hình trên trang của nó trong **Agents**; xem [Model, skill và chỉ dẫn](agents.md#models-skills-and-instructions).

**Thời điểm chạy**: sau mỗi đợt đồng bộ hoàn chỉnh từ MDM (trình kích hoạt **After an MDM sync**, bao gồm đợt đồng bộ hằng đêm lúc 01:30 và khi có người nhấp **Sync now**); xem cách bật/tắt tại [Trình kích hoạt tự động](agents.md#automatic-triggers). Agent sẽ không chạy nếu đợt đồng bộ bị dừng giữa chừng. Bạn cũng có thể chạy thủ công bất cứ lúc nào: khi một tab của trang MDM review chưa có thẻ xử lý, nhấp **MDM difference follow-up** cạnh mô tả của tab; khi đã có thẻ, nhấp **Run again** ngay trên thẻ đó. Lượt chạy thủ công chỉ tổng hợp riêng cho bạn; nếu bạn là IT Asset Manager, lượt chạy đó cũng tổng hợp lại phần việc chung của tất cả IT Asset Manager.

**Nơi hiển thị kết quả**: cả ba tab trên trang MDM review (Mismatched, Only in MDM, Only on the register) đều được tổng hợp tách biệt và chia theo từng người phụ trách:

- **Your devices**: các sai lệch trên những thiết bị do bạn phụ trách.
- **For the asset managers**: các bản ghi chỉ có trên MDM và các thiết bị chưa có người phụ trách. Mỗi IT Asset Manager nhận một bản sao riêng.

![Một phương án xử lý sai lệch trên trang MDM review](https://static-docs.nocobase.com/v3/apps/itam/mdm-review-plan.webp)

Mỗi phương án là một mục trong [To decide](inbox.md#to-decide); khi mở mục đó, tab tương ứng của MDM review sẽ hiện ngay bên cạnh. Trong danh sách MDM review, các dòng thuộc phương án đều có biểu tượng ✨. Di chuột vào biểu tượng này để xem "Asset Steward suggests: …" kèm lý do, và thao tác được gợi ý sẽ hiện thành một nút bấm ngay trên dòng đó.

Các bước trong phương án có thể thực thi trực tiếp:

| Loại sai lệch | Các bước thực thi |
| --- | --- |
| Only in MDM | Đăng ký thiết bị mới và cấp phát cho người dùng ghi trên MDM tại văn phòng làm việc của họ; liên kết với một thiết bị đã có; giữ thiết bị ngoài sổ tài sản |
| Khác người dùng | Chuyển giao hoặc cấp phát cho người dùng ghi trên MDM |
| Khác trạng thái | Hiệu chỉnh lại trạng thái (không bao giờ chuyển sang trạng thái thất lạc) |
| Only on the register | Đánh dấu không cần quản lý qua MDM |
| Mọi sai lệch | Giữ nguyên dữ liệu trên sổ tài sản và bỏ qua sai lệch này |

Bất kỳ mục nào cần kiểm tra thêm, phải thao tác trực tiếp trên MDM (chẳng hạn ghi danh thiết bị vào nền tảng MDM), hoặc không thể gán nơi lưu trữ vì người dùng chưa có văn phòng làm việc sẽ được đưa vào mục **For a person to handle**, kèm lý do cho từng mục.

**Cách xử lý một phương án**:

1. Kiểm tra từng bước; nhấp **Show details** để xem tham số chi tiết và bỏ chọn các bước bạn không muốn thực thi.
2. Nhấp **Carry out N steps** để chạy các bước đã chọn dưới danh nghĩa và quyền hạn của bạn. Hoặc nhấp **Not now** để tạm gác phương án sang một bên.
3. Tự xử lý các mục còn lại theo mô tả trong phần **For a person to handle**.

Bạn cũng có thể bỏ qua thẻ phương án và thao tác trực tiếp trên từng dòng của danh sách MDM review. Ngay khi một mục biến mất khỏi danh sách, bước tương ứng trong phương án sẽ tự chuyển sang **Settled** và không chạy nữa; khi tất cả các mục đều đã xong, phương án tự động đóng với trạng thái **All settled**. Một bước bạn từng bỏ chọn vẫn có thể được chọn lại và thực thi trên chính thẻ đó, miễn là thiết bị vẫn còn trong danh sách.

Mỗi phương án có hiệu lực trong một ngày, và đợt đồng bộ tiếp theo sẽ thay thế mọi phương án chưa xử lý bằng phương án mới. Hệ thống không lưu dấu những sai lệch nào "đã xem qua": mỗi lượt chạy đều rà soát lại toàn bộ các sai lệch hiện có trên MDM review. Những mục đã thực thi sẽ rời khỏi danh sách, còn những mục bạn tạm gác sẽ xuất hiện trở lại.

Các IT Asset Manager còn có thể xem phần xử lý của những người phụ trách khác trong mục thu gọn **Other owners’ follow-ups**. Họ chỉ có quyền xem; mỗi người phụ trách tự xử lý phần việc của mình.

MDM difference follow-up không bao giờ đánh dấu một thiết bị là bị mất và không bao giờ thay đổi bất kỳ dữ liệu nào trên nền tảng MDM.
