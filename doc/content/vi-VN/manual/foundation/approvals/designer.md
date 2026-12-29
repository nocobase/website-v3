---
title: Trình thiết kế luồng
minimumEdition: professional
description: Thiết lập biểu mẫu, các nút luồng, người xử lý, phân quyền trường và thông báo trong trình thiết kế phê duyệt, kiểm tra và mô phỏng trước khi đưa vào vận hành, đồng thời nắm rõ phần việc nên giao cho agent.
---

Chúng tôi khuyến nghị dùng agent trước để xây dựng quy trình phê duyệt và viết các phần logic phức tạp. Trình thiết kế luồng đóng vai trò bổ trợ để kiểm tra trực quan và tinh chỉnh nhanh từng chi tiết cụ thể:

- **Nắm toàn cảnh rõ ràng trong nháy mắt**: đối chiếu trực tiếp các nhánh điều hướng, ma trận quyền trên từng trường và hook sự kiện qua sơ đồ luồng cùng các góc nhìn có cấu trúc.
- **Tinh chỉnh cục bộ nhanh và chắc chắn hơn**: đổi tên quy trình, thay người xử lý, sửa quyền một trường duy nhất, chỉnh nội dung thông báo hay tải lên mẫu in Word thường nhanh và dễ kiểm soát trên giao diện hơn là trao đổi qua chat.
- **Xem trước và chạy thử ngay lập tức**: xem trước danh sách người xử lý cho bất kỳ người đề xuất nào, mô phỏng đường đi của yêu cầu và chạy kiểm thử tự động trước khi đưa vào vận hành.

Trình thiết kế luồng đi kèm bản Pro; xem [Cài đặt Pro](quickstart.md#cài-đặt-pro-tùy-chọn).

Trên tab Flows của **System settings › Approvals**, nhấn vào một quy trình phê duyệt để mở trình thiết kế, hoặc nhấn **New approval** để tạo mới từ đầu. Mọi thay đổi được lưu tự động vào phiên bản hiển thị trên thanh tiêu đề. Việc chỉnh sửa yêu cầu trình duyệt trên máy tính; trình duyệt di động chỉ hỗ trợ xem.

## Khi nào có thể chỉnh sửa

| Trạng thái phiên bản | Có sửa được không? |
| --- | --- |
| Chưa từng phát sinh yêu cầu | Có |
| Đang dùng, nhưng chưa có yêu cầu nào | Có, áp dụng từ yêu cầu tiếp theo |
| Đã từng có yêu cầu | Không, cần sao chép trước |

Nhấn **Copy as new version** rồi chỉnh sửa trên bản sao. Các yêu cầu mới chỉ đi theo phiên bản này sau khi có người chọn [sử dụng phiên bản](versions.md#chuyển-đổi-và-rollback-phiên-bản).

<span id="basic-information"></span>
## Thông tin cơ bản

- **Tên, biểu tượng và danh mục**: sửa trực tiếp ở đầu trang.
- **Điểm khởi tạo**: viết mô tả khởi tạo và chọn đối tượng được phép gửi yêu cầu.
- **Hiển thị yêu cầu**: thiết lập tiêu đề và các trường tóm tắt. Trường mà một bước không được xem sẽ không xuất hiện trong phần tóm tắt ở bước đó.
- **In ấn**: thêm mẫu Word riêng của doanh nghiệp (`.docx`), chèn biến để tự động điền nội dung phê duyệt, đồng thời thiết lập thời điểm và đối tượng được in. Mẫu in được lưu cùng phiên bản; nếu không tải lên mẫu riêng, hệ thống dùng biểu mẫu chuẩn (Standard document) tích hợp sẵn.

![Tab Basic information với phần thiết lập điểm khởi tạo và hiển thị yêu cầu](https://static-docs.nocobase.com/v3/manual/foundation/approvals/designer-basic-20261225.webp)

## Trường biểu mẫu

Nhấn **Add field** để tạo từng trường một, hoặc **Import fields from a business table** để sao chép cấu trúc trường từ một bảng nghiệp vụ. Thao tác nhập chỉ sao chép cấu hình trường; dữ liệu của yêu cầu phê duyệt vẫn được lưu tách biệt.

Với nội dung có nhiều dòng như danh sách vật tư mua sắm, hãy dùng trường bảng con (subtable). Bạn có thể điền từng dòng hoặc chọn các bản ghi có sẵn từ bảng nghiệp vụ. Xem trước và điền thử biểu mẫu ngay tại khung Start form bên cạnh danh sách.

![Danh sách trường trên tab Form fields kèm khung xem trước Start form bên cạnh để kiểm tra và điền thử biểu mẫu](https://static-docs.nocobase.com/v3/manual/foundation/approvals/designer-form-fields-20261225.webp)

## Sơ đồ luồng

Trong sơ đồ luồng, nhấn **＋** giữa các bước để thêm nút mới, và nhấn vào một nút để mở bảng cấu hình của nút đó.

![Sơ đồ trên tab Flow design gồm bước quản lý duyệt và bước tài chính duyệt theo số tiền, với thiết lập nút bắt đầu ở bên phải](https://static-docs.nocobase.com/v3/manual/foundation/approvals/designer-flow-20261225.webp)

### Các loại nút

| Nút | Mục đích |
| --- | --- |
| Bắt đầu (Start) | Gửi yêu cầu phê duyệt |
| Phê duyệt (Approval) | Duyệt, từ chối hoặc trả về |
| Xử lý (Handling) | Điền bổ sung thông tin và chuyển tiếp bước sau |
| Nhánh điều kiện (Condition branch) | Rẽ sang các bước khác nhau theo điều kiện |
| Gửi bản sao (Copy) | Thông báo để người liên quan nắm thông tin |

- Các nhánh điều kiện được xét từ trái sang phải và đi theo nhánh đầu tiên khớp điều kiện. Nếu không nhánh nào khớp, luồng đi theo nhánh mặc định.
- Nút bắt đầu cũng cấu hình lưu nháp, rút lại yêu cầu, gộp các bước duyệt trùng lặp, cũng như cách xử lý khi thiếu người xử lý (**When no assignee is found** trên giao diện) hoặc khi người xử lý trùng với người đề xuất.

<span id="handler-rules"></span>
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
> Hãy duy trì các quy trình chọn người theo phòng ban hoặc cấp trên trực tiếp trong trình thiết kế của môi trường đích. Bước kiểm tra ngoại tuyến và quá trình build kho mã nguồn không nạp plugin phòng ban, đồng thời ID phòng ban khác nhau giữa các môi trường nên các quy tắc này không thể build cùng kho mã nguồn ứng dụng; xem [Cô lập môi trường cho luồng và người xử lý](reference/files.md#cô-lập-môi-trường-cho-luồng-và-người-xử-lý).

<span id="replace-a-person"></span>
### Thay thế một người dùng

Khi có nhân sự chuyển vị trí, nhấn **Replace a person** trong góc nhìn Node list để thay tài khoản đó bằng một người khác trên mọi nút có chỉ định trực tiếp tên họ.

- Thay đổi chỉ áp dụng cho phiên bản đang mở; các phiên bản khác và quy trình khác không bị ảnh hưởng.
- Chỉ những người được chỉ định trực tiếp mới bị thay thế; quy tắc theo vai trò và phòng ban giữ nguyên.
- Các yêu cầu đang chạy vẫn ở chỗ người xử lý ban đầu; nếu cần chuyển giao, hãy dùng tính năng [bàn giao tác vụ](manage.md#bàn-giao-tác-vụ).

### Phương thức phê duyệt

Khi có nhiều người cùng duyệt ở một bước, chọn tiêu chí để bước đó được tính là đã duyệt:

| Phương thức | Điều kiện được tính là đã duyệt |
| --- | --- |
| Một người bất kỳ (Any one) | Chỉ cần một người duyệt |
| Tất cả (Everyone) | Tất cả đều phải duyệt, có thể đặt duyệt tuần tự |
| Theo tỷ lệ hoặc số lượng | Đạt đúng tỷ lệ hoặc số người duyệt bạn quy định |

### Thao tác được phép và phạm vi nhân sự

Thiết lập riêng cho từng bước xem có được phép từ chối, trả về, chuyển tiếp, ủy quyền hay thêm người ký không, và có bắt buộc nhập nhận xét không. Nếu ứng dụng có [thao tác phê duyệt tùy chỉnh](reference/extensions.md#thao-tác-phê-duyệt-tùy-chỉnh), bạn cũng bật tại đây.

Nhấn **Set people** để giới hạn danh sách người có thể nhận chuyển tiếp, được thêm làm người ký hoặc tiếp nhận tác vụ khi quản trị viên gán lại hay bàn giao. Bạn có thể đặt phạm vi mặc định cho cả quy trình tại nút bắt đầu (bao gồm tùy chọn **Exclude the applicant**) rồi ghi đè riêng cho từng bước; danh sách "Specific users" trong phạm vi này được lưu tách biệt theo từng môi trường.

![Thao tác được phép trên nút tài chính duyệt: từ chối, trả về, thao tác tùy chỉnh, chuyển tiếp kèm phạm vi nhân sự, ủy quyền và thêm người ký](https://static-docs.nocobase.com/v3/manual/foundation/approvals/designer-actions-20261225.webp)

### Phân quyền trường

Trên tab Fields của một nút, đặt trạng thái cho từng trường là ẩn, chỉ xem, được sửa hoặc bắt buộc nhập.

- Quyền khi tạo mới và quyền khi chỉnh sửa sau khi bị trả về được thiết lập riêng biệt.
- Trường mới tạo mặc định được sửa khi khởi tạo và khi chỉnh sửa lại, còn các bước khác ở chế độ chỉ xem. Hãy đặt ẩn các trường bảo mật ở những bước không được phép thấy.
- Mọi người trong cùng một bước đều thấy giống nhau. Hãy tách thành hai bước nếu các vai trò cần xem nội dung khác nhau.

![Tab Fields của nút tài chính duyệt, nơi từng trường có thể đặt ẩn, chỉ xem, được sửa hoặc bắt buộc](https://static-docs.nocobase.com/v3/manual/foundation/approvals/designer-permissions-20261225.webp)

### Trang biểu mẫu tùy chỉnh cho nút

Khi cần bố cục nhiều cột, gom nhóm trường hoặc gợi ý nhập liệu trực tiếp, nhấn **Customize the interface with the Agent** trên tab Interface của nút, hoặc yêu cầu agent cục bộ duy trì. Về phân quyền, xem trước và các giới hạn, xem [Ranh giới và cơ chế dự phòng của trang biểu mẫu tùy chỉnh](reference/form-pages.md) (về thiết lập host và API cho lập trình viên, xem [Phát triển trang biểu mẫu tùy chỉnh](reference/form-pages.md)).

Nếu trang tùy chỉnh tải lỗi, hệ thống tự động quay về biểu mẫu chuẩn để người xử lý vẫn hoàn tất phê duyệt được bình thường.

<span id="notification-overrides"></span>
## Ghi đè thông báo

Nếu không thiết lập riêng, quy trình phê duyệt sẽ dùng [thông báo mặc định](manage.md#thông-báo-mặc-định) của toàn ứng dụng. Để thay đổi người nhận, kênh gửi hoặc nội dung, bạn có thể ghi đè ở một trong hai nơi:

- **Toàn quy trình**: tab Notifications của trình thiết kế.
- **Một bước cụ thể**: tab Notifications của từng nút, có độ ưu tiên cao hơn thiết lập toàn quy trình.

Dùng **Insert variable** để chèn tiêu đề yêu cầu, tên bước hoặc nhận xét. Khung xem trước bên dưới dùng dữ liệu mẫu. Hãy lưu riêng nội dung cho từng ngôn ngữ.

![Tab Notifications liệt kê người nhận, kênh gửi và nguồn nội dung theo từng sự kiện](https://static-docs.nocobase.com/v3/manual/foundation/approvals/designer-notifications-20261225.webp)

## Góc nhìn Events và Code

Phần thiết kế luồng có thêm hai góc nhìn để kiểm tra chi tiết quy trình. Chỉ trình thiết kế bản Pro mới có hai góc nhìn này; bản Community chỉ hiển thị sơ đồ và danh sách nút ở chế độ chỉ đọc.

Mã nguồn trong cả hai góc nhìn đều ở chế độ chỉ đọc, nên mọi chỉnh sửa với hook sự kiện và code logic hãy giao cho agent trực tuyến hoặc agent cục bộ. Riêng `flow.json` có thể điều chỉnh gián tiếp qua bảng thiết lập nút ở bên phải.

- **Events**: liệt kê các hành động tự động mà quy trình thực hiện tại từng thời điểm cùng danh sách bảng dữ liệu được đọc hoặc ghi. Bật **Defined only** để ẩn các mốc chưa sử dụng. Khi cần thay đổi, nhấn **Ask the Agent to change it**; xem [Cơ chế và ranh giới của hook dữ liệu nghiệp vụ](reference/hooks.md) để biết các mốc kích hoạt và điểm cần rà soát.
- **Code**: hiển thị toàn bộ tệp của quy trình phê duyệt, hỗ trợ tìm kiếm và xem khác biệt so với phiên bản hiện tại; xem [Cấu trúc gói phê duyệt](reference/files.md) để biết vai trò của từng tệp. Khi mở `flow.json`, thiết lập của nút tương ứng sẽ hiện ở bên phải.

![Góc nhìn Events liệt kê các hành động tự động theo từng thời điểm, kèm sự kiện kích hoạt và các bảng dữ liệu được đọc hoặc ghi](https://static-docs.nocobase.com/v3/manual/foundation/approvals/approvals-events-20261225.webp)

## Trước khi đưa vào vận hành

1. **Xử lý hết các mục kiểm tra**: thanh tiêu đề hiển thị số mục còn cần chú ý. Mở danh sách này để đi tới từng mục và khắc phục. Với các mục cần sửa code, nhấn **Fix with Agent**.
2. **Mô phỏng**: nhập một vài bộ dữ liệu mẫu tiêu biểu để xem yêu cầu đi qua bước nào và ai xử lý. Thao tác này không tạo yêu cầu thật.
3. **Chạy kiểm thử**: mở **More actions › Test results** và nhấn **Run tests** để xác nhận các quy tắc sẵn có vẫn chạy đúng.

Khi mọi mục đều đạt, nhấn **Use this version**; để xem đầy đủ các bước so sánh, chuyển đổi và rollback, xem [Kiểm chứng trước khi đưa vào vận hành](versions.md#kiểm-chứng-trước-khi-đưa-vào-vận-hành).

![Mô phỏng gửi yêu cầu: sau khi nhập dữ liệu, hệ thống hiển thị các bước và người xử lý mà yêu cầu sẽ đi qua](https://static-docs.nocobase.com/v3/manual/foundation/approvals/approvals-sim-20261225.webp)

## Việc nào làm trong trình thiết kế, việc nào giao cho agent

| Làm trong trình thiết kế | Giao cho agent |
| --- | --- |
| Tên, mô tả, mẫu in | Tạo quy trình mới và thay đổi quy mô lớn |
| Thêm và xóa trường, nút | Điều kiện kết hợp nhiều trường |
| Người xử lý và phân quyền trường | Kiểm tra hợp lệ phức tạp, tính toán tự động |
| Kênh và nội dung thông báo | Cập nhật dữ liệu nghiệp vụ |
| Xem trước, mô phỏng và kiểm thử | Trang biểu mẫu tùy chỉnh và thao tác tùy chỉnh |

Để biết cách mô tả yêu cầu hiệu quả, xem [Thiết kế cùng Agent](design-with-agent.md).
