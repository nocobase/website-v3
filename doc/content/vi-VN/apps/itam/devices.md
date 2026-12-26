---
title: "Thiết bị"
description: "Quản lý máy tính, màn hình, điện thoại và các thiết bị khác theo từng chiếc trong NocoITAM: tạo hồ sơ thiết bị, cập nhật trạng thái qua các thao tác như cấp phát, cho mượn, trả lại, bàn giao và theo dõi các lượt mượn quá hạn."
---

Thiết bị là những tài sản được quản lý từng chiếc một với hồ sơ riêng cho mỗi chiếc, chẳng hạn như laptop, màn hình, điện thoại và máy chủ. Phụ kiện, vật tư tiêu hao và linh kiện được quản lý theo số lượng; xem [Phụ kiện, vật tư tiêu hao và linh kiện](stock.md).

## Hồ sơ thiết bị

Hồ sơ thiết bị cho biết đó là thiết bị gì, ai đang giữ và giá trị hiện tại là bao nhiêu:

| Nhóm thông tin | Nội dung |
| --- | --- |
| **Basic information** | Trạng thái và đối tượng đang được cấp phát, người phụ trách, mã thiết bị, tên, số sê-ri và model; danh mục và nhà sản xuất tự động lấy theo model |
| **Ownership & location** | Hình thức sở hữu (sở hữu, thuê, mượn hoặc thiết bị cá nhân của nhân viên), phòng ban sở hữu, địa điểm và ngày cấp phát |
| **Purchase & finance** | Đơn mua hàng, nhà cung cấp, ngày mua và giá mua, ngày hết bảo hành, ngày dự kiến thay mới, phương pháp khấu hao, giá trị sổ sách và số tiền đã khấu hao |
| **Extended fields** | Các trường bổ sung do danh mục định nghĩa, chẳng hạn dung lượng RAM và ổ cứng |

Thiết bị đi thuê hoặc đi mượn còn cần khai báo thêm bên cho thuê/cho mượn và ngày trả.

**Owner** là người phụ trách thiết bị thuộc đội CNTT, không phải nhân viên sử dụng thiết bị: khi lượt mượn thiết bị bị quá hạn, người phụ trách sẽ nhận được thông báo; và khi người dùng do MDM báo về khác với sổ tài sản, kế hoạch xử lý sẽ được gửi tới người phụ trách.

Số sê-ri phải là duy nhất; hệ thống đối chiếu không phân biệt chữ hoa, chữ thường và bỏ qua khoảng trắng thừa ở đầu, cuối. Khi bạn tạo mới thiết bị, các trường mở rộng đã điền trên model sẽ được sao chép sang làm giá trị mặc định, sau đó hai bên thay đổi độc lập với nhau. Ngày dự kiến thay mới được tính bằng ngày mua cộng với chu kỳ thay mới của danh mục, còn giá trị sổ sách sẽ tự động khấu hao vào ngày mùng 1 hằng tháng theo phương pháp khấu hao của danh mục. Để xem cấu hình danh mục, hãy xem [Dữ liệu tham chiếu](master-data.md).

Thiết bị mua qua đơn mua hàng sẽ được ghi nhận tự động khi [nhận hàng](purchases.md#receiving) và liên kết sẵn với đơn mua hàng đó. Với các thiết bị khác, hãy đăng ký trong danh sách **Devices** bằng nút **New device**; khi tạo, bạn có thể đặt ngay trạng thái trong kho, đang sử dụng hoặc đang cho mượn. Tùy chọn xóa thiết bị nằm trong menu **More** trên trang chi tiết thiết bị và chỉ quản trị viên hệ thống mới thực hiện được.

Trang chi tiết thiết bị gồm các tab sau:

- **History**: mọi thao tác trên thiết bị và từng thay đổi trường dữ liệu. Bạn cũng có thể bình luận và @nhắc đồng nghiệp tại đây.
- **Related assets**: các thiết bị khác được gắn vào thiết bị này, các linh kiện đang lắp bên trong và các suất bản quyền phần mềm đang gán cho thiết bị.
- **Attachments**: hóa đơn, hình ảnh và các tệp đính kèm khác.
- **Related work**: các đơn mua hàng, phiếu sửa chữa và đề xuất thanh lý liên quan đến thiết bị.

Khi đã kết nối Intune hoặc Jamf, trang thiết bị còn hiển thị thông tin do nền tảng MDM báo về; xem [Kết nối Intune và Jamf](device-sync.md).

## Danh sách thiết bị

![Danh sách thiết bị](https://static-docs.nocobase.com/v3/apps/itam/devices.webp)

Trên thanh công cụ của danh sách, bạn có thể chuyển đổi giữa dạng board và dạng bảng, sử dụng **Filters**, cũng như nhập và xuất dữ liệu; xem [Nhập và xuất dữ liệu](import-and-export.md). Nhấp vào tiêu đề cột để sắp xếp.

<span id="table-settings"></span>
### Cài đặt bảng

Nhấp vào **Table settings** để sắp xếp bảng theo cách bạn muốn. Thay đổi có hiệu lực ngay lập tức, được lưu tự động và chỉ áp dụng cho riêng bạn:

| Tab | Nội dung có thể tùy chỉnh |
| --- | --- |
| **Columns** | Những cột hiển thị, thứ tự, tên hiển thị và số cột đầu tiên được ghim cố định. Kéo mép cột ở hàng tiêu đề để thay đổi độ rộng |
| **Sort** | Các trường dùng để sắp xếp mặc định khi mở bảng |
| **Default filter** | Các dòng hiển thị mặc định khi mở bảng; bộ lọc trên bảng sẽ tiếp tục thu hẹp từ tập kết quả này |
| **Display** | Chiều cao dòng và số dòng trên mỗi trang |

**Restore defaults** sẽ xóa các thiết lập cá nhân của bạn. IT Asset Manager còn có thể chọn **Set as default for everyone** để áp dụng làm giao diện mặc định cho những người chưa tự tùy chỉnh. Tồn kho, bản quyền phần mềm, mua sắm, sửa chữa, thanh lý, kiểm kê và các danh sách chính khác đều có chung bộ cài đặt bảng này.

## Trạng thái và cách chuyển đổi

Trạng thái của thiết bị thay đổi tự động theo từng thao tác nghiệp vụ và không thể chỉnh sửa trực tiếp:

| Trạng thái | Khi nào thiết bị chuyển sang trạng thái này |
| --- | --- |
| **In stock** | Mới ghi nhận hoặc mới nhận hàng, đã trả lại, đã hủy đặt giữ, tìm lại được hoặc kích hoạt lại |
| **In use** | Đã cấp phát cho một nhân sự, địa điểm hoặc thiết bị khác |
| **On loan** | Đang cho một nhân sự mượn với ngày hẹn trả cụ thể |
| **In repair** | Đã tạo một phiếu [sửa chữa](repairs.md) |
| **Retired** | Thiết bị trong kho hiện không dùng và không cấp phát, nhưng vẫn nằm trong sổ tài sản và phạm vi kiểm kê |
| **Pending disposal** | Đề xuất [thanh lý](disposals.md) đã được phê duyệt, hoặc phiếu sửa chữa kết thúc bằng quyết định chuyển sang chờ thanh lý |
| **Disposed** | Đã thực hiện thanh lý. Từ lúc này hồ sơ thiết bị chuyển sang chỉ đọc |
| **Lost** | Được đánh dấu thất lạc. Nếu tìm thấy lại, chọn **Restore to stock** để đưa về kho |

Danh sách hiển thị ở dạng bảng theo mặc định; khi chuyển sang dạng board, mỗi trạng thái là một cột và mỗi thẻ cho biết ai đang giữ thiết bị, thiết bị đang ở đâu và lượt mượn có quá hạn hay không.

Nếu bản ghi bị sai lệch, hãy chọn **Correct status** trong menu **More** trên trang thiết bị, nhập lý do và chỉnh lại. Tính năng này chỉ dùng để sửa sai sót; với các thay đổi hằng ngày, hãy dùng đúng thao tác nghiệp vụ tương ứng.

## Cấp phát, trả lại và chuyển giao

| Thao tác | Từ trạng thái | Tác dụng |
| --- | --- | --- |
| **Assign** | In stock | Cấp phát thiết bị cho một nhân sự, địa điểm hoặc thiết bị khác. Địa điểm mặc định cập nhật theo địa điểm của người nhận và bạn có thể chỉnh lại |
| **Transfer** | In use | Chuyển thiết bị sang nhân sự hoặc địa điểm khác; lịch sử sẽ ghi lại chuyển từ ai sang ai |
| **Return** | In use, on loan | Thu hồi thiết bị. Ghi nhận tình trạng thiết bị và chọn trạng thái sau khi trả: trong kho, đang sửa chữa, chờ thanh lý hoặc ngưng dùng |
| **Reserve** | In stock | Đặt giữ thiết bị cho một người đến một thời hạn nhất định; khi đang đặt giữ, thiết bị không được tính là khả dụng |
| **Release reservation** | In stock (reserved) | Hủy đặt giữ để thiết bị khả dụng trở lại |

Thiết bị đang được đặt giữ chỉ có thể cấp phát cho đúng người được đặt giữ và không thể đem cho mượn; muốn giao cho người khác, hãy hủy đặt giữ trước. Các lượt đặt giữ quá hạn sẽ tự động được giải phóng mỗi đêm. Thiết bị cho nhân viên mới thường được đặt giữ trước ngày nhận việc và cấp phát vào ngày đầu đi làm; xem [Nhân sự, nhân viên mới và người nghỉ việc](people.md#onboarding-kits-and-preparing-joiners).

Khi một nhân viên nghỉ việc, các thiết bị đứng tên họ sẽ được thu hồi cùng lúc trong mục **In their name** trên trang hồ sơ nhân sự; xem [Nghỉ việc và bàn giao](people.md#offboarding-and-handover).

## Cho mượn và nhắc quá hạn

Với thiết bị nhân viên chỉ sử dụng tạm thời, hãy chọn **Loan**. Bạn bắt buộc phải nhập người mượn và ngày dự kiến trả. Khi thiết bị được mang trả, chọn **Return**.

Khi một thiết bị quá ngày dự kiến trả mà vẫn chưa được hoàn trả:

- Thiết bị xuất hiện trong cột **Loans overdue** trên [Bảng điều khiển](workbench-and-reports.md#workbench), với thẻ hiển thị ai đang mượn và đã quá hạn bao nhiêu ngày. Cả đội đều thấy cột này, không chỉ riêng người phụ trách.
- Đêm hôm đó, hệ thống gửi thông báo đến người phụ trách thiết bị trong [**Inbox**](inbox.md#inbox). Mỗi lượt mượn chỉ gửi thông báo một lần.

Người mượn là nhân viên trong danh bạ và thường không có tài khoản trên hệ thống, nên người phụ trách thiết bị sẽ là người đôn đốc thu hồi.
