---
title: Cấu hình phê duyệt
description: "Cấu hình phê duyệt NocoBase 3: thông tin cơ bản, trường biểu mẫu, thiết kế luồng, tùy biến nâng cao, kiểm soát phiên bản với giao hàng qua Git và thông báo."
---

Chúng tôi khuyến nghị dùng agent trước để xây dựng quy trình phê duyệt và viết các phần logic phức tạp. Trình thiết kế luồng đóng vai trò bổ trợ để kiểm tra trực quan và tinh chỉnh nhanh từng chi tiết cụ thể:

- **Nắm toàn cảnh rõ ràng trong nháy mắt**: đối chiếu trực tiếp các nhánh điều hướng, ma trận quyền trên từng trường và sự kiện qua sơ đồ luồng cùng các góc nhìn có cấu trúc.
- **Tinh chỉnh cục bộ nhanh và chắc chắn hơn**: đổi tên quy trình, thay người xử lý, sửa quyền một trường duy nhất, chỉnh nội dung thông báo hay tải lên mẫu in Word thường nhanh và dễ kiểm soát trên giao diện hơn là trao đổi qua chat.
- **Xem trước và chạy thử ngay lập tức**: xem trước danh sách người xử lý cho bất kỳ người đề xuất nào, mô phỏng đường đi của yêu cầu và chạy kiểm thử tự động trước khi đưa vào vận hành.

Trình thiết kế luồng đi kèm bản Pro; xem [Cài đặt Pro](quickstart.md#cài-đặt-pro-tùy-chọn).

Trên tab Flows của **System settings › Approvals**, nhấn vào một quy trình phê duyệt để mở trình thiết kế, hoặc nhấn **New approval** để tạo mới từ đầu. Mọi thay đổi được lưu tự động vào phiên bản hiển thị trên thanh tiêu đề. Việc chỉnh sửa yêu cầu trình duyệt trên máy tính; trình duyệt di động chỉ hỗ trợ xem.

## Thông tin cơ bản

<span class="edition-badge professional" title="Có trên phiên bản Professional và Enterprise">Professional+</span>

- **Tên, biểu tượng và danh mục**: sửa trực tiếp ở đầu trang.
- **Điểm khởi tạo**: viết mô tả khởi tạo và chọn đối tượng được phép gửi yêu cầu.
- **Hiển thị yêu cầu**: thiết lập mẫu tiêu đề, định dạng **Document number** (số chứng từ) và các trường tóm tắt. Số chứng từ có thể kết hợp tự do các thành phần ngày (`{{YYYY}}`, `{{YY}}`, `{{MM}}`, `{{DD}}` với bất kỳ ký tự phân cách nào) và một biến số thứ tự (chẳng hạn `{{0000}}`), tự động đặt lại theo đơn vị ngày nhỏ nhất và hiển thị bản xem trước trực tiếp; số được cấp khi gửi lần đầu và xuất hiện xuyên suốt danh sách, chi tiết, bản in, tệp xuất, thông báo và tìm kiếm (để trống nếu muốn hiển thị ID chứng từ). Trường mà một bước không được xem sẽ không xuất hiện trong phần tóm tắt ở bước đó.
- **In ấn**: thêm mẫu Word riêng của doanh nghiệp (`.docx`), chèn biến để tự động điền nội dung phê duyệt, đồng thời thiết lập thời điểm và đối tượng được in. Mẫu in được lưu cùng phiên bản; nếu không tải lên mẫu riêng, hệ thống dùng biểu mẫu chuẩn (Standard document) tích hợp sẵn. Tính năng in biểu mẫu chuẩn vẫn hoạt động bình thường ngay cả khi chưa cài đặt hoặc đăng ký plugin Template print.

![Tab Basic information hiển thị đối tượng được khởi tạo, mẫu tiêu đề, định dạng số chứng từ và bản xem trước danh sách tác vụ chờ duyệt](https://static-docs.nocobase.com/v3/manual/foundation/approvals/designer-basic-20261231.webp)

### Khi nào có thể chỉnh sửa

| Trạng thái phiên bản | Có sửa được không? |
| --- | --- |
| Phiên bản ứng viên chưa từng phát sinh yêu cầu | Có |
| Đang dùng, nhưng chưa có yêu cầu nào | Sửa trực tiếp nếu có quyền "Publish approval flows"; nếu không cần sao chép trước |
| Đã từng có yêu cầu | Không (kể cả người xử lý); nhấn **Copy as new version** trên thanh tiêu đề trước |

Nhấn **Copy as new version** sẽ mở bản sao ngay tại đúng bước đang xem để bạn tiếp tục chỉnh sửa. Các yêu cầu mới chỉ đi theo phiên bản này sau khi người có quyền phát hành chọn [sử dụng phiên bản](config.md#kiểm-soát-phiên-bản).

<span id="basic-information"></span>

## Trường biểu mẫu

<span class="edition-badge professional" title="Có trên phiên bản Professional và Enterprise">Professional+</span>

Nhấn **Add field** để tạo từng trường một, hoặc **Import fields from a business table** để sao chép cấu trúc trường từ một bảng nghiệp vụ. Thao tác nhập chỉ sao chép cấu hình trường; dữ liệu của yêu cầu phê duyệt vẫn được lưu tách biệt.

Với nội dung có nhiều dòng như danh sách vật tư mua sắm, hãy dùng trường bảng con (subtable). Bạn có thể điền từng dòng hoặc chọn các bản ghi có sẵn từ bảng nghiệp vụ. Xem trước và điền thử biểu mẫu ngay tại khung Start form bên cạnh danh sách.

![Danh sách trường trên tab Form fields kèm khung xem trước Start form bên cạnh để kiểm tra và điền thử biểu mẫu](https://static-docs.nocobase.com/v3/manual/foundation/approvals/designer-form-fields-20261225.webp)

## Thiết kế luồng

<span class="edition-badge professional" title="Có trên phiên bản Professional và Enterprise">Professional+</span>

Trong sơ đồ luồng, nhấn **＋** giữa các bước để thêm nút mới, và nhấn vào một nút để mở bảng cấu hình của nút đó.

![Sơ đồ trên tab Flow design: các góc nhìn Diagram, Node list và Events ở phía trên cùng bảng thiết lập nút ở bên phải](https://static-docs.nocobase.com/v3/manual/foundation/approvals/designer-flow-20261231.webp)

Chi tiết từng loại nút (khởi tạo, phê duyệt, xử lý, rẽ nhánh, phê duyệt song song, CC và luồng con), quy tắc chọn người, phương thức duyệt, thao tác và quyền trường xem tại [Loại nút](nodes.md).

### Thay thế một người dùng

Khi có nhân sự chuyển vị trí, cả bản Community lẫn Pro đều cho phép nhấn **Replace a person** trong góc nhìn Node list để thay tài khoản đó bằng một người khác trên mọi nút có chỉ định trực tiếp tên họ.

- Thay đổi chỉ áp dụng cho phiên bản đang mở; các phiên bản khác và quy trình khác không bị ảnh hưởng; hãy sao chép phiên bản đã sử dụng trước khi sửa.
- Chỉ những người được chỉ định trực tiếp mới bị thay thế; quy tắc theo vai trò và phòng ban giữ nguyên.
- Các yêu cầu đang chạy vẫn ở chỗ người xử lý ban đầu; nếu cần chuyển giao, hãy dùng tính năng [bàn giao tác vụ](manage.md#bàn-giao-tác-vụ).

### Góc nhìn Events và View changes

Phần thiết kế luồng cung cấp ba góc nhìn — **Diagram**, **Node list** và **Events** — trong đó bản Community cũng có sẵn góc nhìn **Events** chỉ đọc:

- **Events**: liệt kê các hành động tự động theo từng mốc và những bảng được đọc hoặc ghi. Bật **Defined only** để ẩn các mốc chưa dùng. Trên Pro, nhấn **Ask the Agent to change it** để cập nhật mã sự kiện; xem [Phát triển › Sự kiện](../../../develop/app/approvals/hooks.md) để biết các mốc và điểm cần kiểm tra.
- **View changes**: thay thế góc nhìn Code riêng lẻ trước đây bằng cách gom toàn bộ thay đổi giữa các phiên bản, diff mã nguồn và toàn bộ tệp gói vào một hộp thoại **View changes** duy nhất (mở từ **More actions** trên thanh tiêu đề, Version history, huy hiệu nút thay đổi trên sơ đồ hoặc hộp thoại kích hoạt). Hộp thoại gồm các tab **Changes**, **Code changes** và **All files** (hoặc **View source** mở thẳng All files khi chưa có phiên bản gốc để đối chiếu). Tệp nguồn ở chế độ chỉ đọc; hãy nhờ agent trực tuyến hoặc agent cục bộ chỉnh sửa. Xem [Cấu trúc gói phê duyệt](../../../develop/app/approvals/definition.md) để biết vai trò của từng tệp.

![Góc nhìn Events liệt kê các hành động tự động theo từng thời điểm, kèm sự kiện kích hoạt và các bảng dữ liệu được đọc hoặc ghi](https://static-docs.nocobase.com/v3/manual/foundation/approvals/approvals-events-20261225.webp)

## Tùy biến nâng cao

### Trang biểu mẫu tùy chỉnh cho nút

Khi cần bố cục nhiều cột, gom nhóm trường hoặc gợi ý nhập liệu trực tiếp, nhấn **Customize the interface with the Agent** trên tab Interface của nút, hoặc yêu cầu agent cục bộ duy trì. Về phân quyền, xem trước và các giới hạn, xem [Ranh giới và cơ chế dự phòng của trang biểu mẫu tùy chỉnh](../../../develop/app/approvals/form-pages.md) (về thiết lập host và API cho lập trình viên, xem [Phát triển trang biểu mẫu tùy chỉnh](../../../develop/app/approvals/form-pages.md)).

Nếu trang tùy chỉnh tải lỗi, hệ thống tự động quay về biểu mẫu chuẩn để người xử lý vẫn hoàn tất phê duyệt được bình thường.

<span id="notification-overrides"></span>

### Sự kiện và mở rộng mã nguồn

Khi biểu mẫu mặc định, thao tác tích hợp sẵn hoặc thông báo mặc định chưa đủ đáp ứng, ứng dụng và plugin có thể mở rộng ở mức mã nguồn:

- **Sự kiện**: kiểm tra quy tắc nghiệp vụ, đọc ghi bảng dữ liệu hoặc đồng bộ hệ thống ngoài; xem [Phát triển › Sự kiện](../../../develop/app/approvals/hooks.md).
- **Trang biểu mẫu tùy chỉnh (Pro+)**: tùy biến giao diện bước bằng React và `@nocobase/approval-ui`; xem [Phát triển › Trang biểu mẫu tùy chỉnh](../../../develop/app/approvals/form-pages.md).
- **Thao tác, thông báo, nút tùy chỉnh và điều khiển bằng mã nguồn**: xem [Phát triển › Phát triển mở rộng](../../../develop/app/approvals/extensions.md).

## Kiểm soát phiên bản

NocoBase 3 đóng gói toàn bộ trường biểu mẫu, phân quyền nút, sơ đồ luồng, quy tắc người xử lý, ghi đè thông báo và sự kiện của mỗi quy trình phê duyệt thành một phiên bản độc lập.

Khi chỉnh sửa quy trình, thay đổi sẽ đi vào một phiên bản mới mà không ảnh hưởng đến phiên bản đang chạy; quản trị viên rà soát rồi chủ động kích hoạt. Các yêu cầu đã gửi vẫn chạy hết theo phiên bản ban đầu.

<span id="version-states"></span>

### Trạng thái phiên bản

Một quy trình phê duyệt có thể có nhiều phiên bản cùng lúc:

| Trạng thái | Ý nghĩa |
| --- | --- |
| Hiện hành (Current) | Các yêu cầu mới chạy theo phiên bản này; tại một thời điểm chỉ có một phiên bản hiện hành |
| Ứng viên (Candidate) | Đã sẵn sàng nhưng chưa được kích hoạt làm phiên bản hiện hành |
| Đã sử dụng (Used) | Đã từng phát sinh yêu cầu; không thể chỉnh sửa nhưng vẫn có thể chuyển về dùng lại |

Một khi phiên bản đã có yêu cầu, phiên bản đó chuyển sang chỉ đọc, bao gồm cả người xử lý. Các yêu cầu đang chạy tiếp tục hoàn tất theo đúng quy tắc của nó, và quy tắc của các yêu cầu đã xong vẫn tra cứu lại được. Khi cần thay đổi:

- **Pro**: nhấn **Copy as new version** trên thanh tiêu đề rồi chỉnh sửa luồng hoặc người xử lý trên bản sao.
- **Community**: yêu cầu agent cục bộ chỉnh sửa quy tắc luồng trong kho mã nguồn và phát hành lại; nếu chỉ cần thay đổi người xử lý cho môi trường hiện tại, nhấn **Copy as new version** trên trang phiên bản (hoặc chạy `approvals versions copy`) rồi cập nhật người xử lý trên bản sao.

![Lịch sử phiên bản: V2 là bản nháp đang chờ sử dụng với các thao tác so sánh, sao chép, xuất, sử dụng hoặc xóa, còn V1 là phiên bản đang hoạt động](https://static-docs.nocobase.com/v3/manual/foundation/approvals/version-history-20261225.webp)

<span id="enable-an-approval"></span>

### Bật quy trình phê duyệt

**Enable** quyết định liệu quy trình có cho phép tạo yêu cầu hay không. **Use this version** quyết định yêu cầu mới sẽ chạy theo phiên bản nào. Hai thao tác này được kiểm soát tách biệt.

- Với quy trình mới tạo, V1 mặc định đã là phiên bản hiện hành. Hãy rà soát lại rồi nhấn **Enable** trên thanh tiêu đề để mọi người có thể bắt đầu gửi yêu cầu. Trên Pro, bạn có thể làm cả hai cùng lúc bằng cách tích chọn **Also enable this approval flow** khi xác nhận dùng V1.
- Tắt quy trình chỉ ngừng nhận yêu cầu mới; các yêu cầu đang chạy vẫn tiếp tục cho đến khi kết thúc.

![Hộp thoại xác nhận trên bản Pro khi dùng V1 lần đầu, với tùy chọn Also enable this approval flow được chọn](https://static-docs.nocobase.com/v3/manual/foundation/approvals/enable-version-20261225.webp)

### Kiểm chứng trước khi đưa vào vận hành

Trước khi kích hoạt phiên bản mới, hãy xác nhận phiên bản đó hoạt động đúng yêu cầu:

- **Community**: yêu cầu agent cục bộ kiểm tra quy trình và chạy kiểm thử tự động, sau đó rà soát bản diff và kết quả kiểm thử mà agent báo cáo.
- **Pro**: thực hiện ba bước sau ngay trong trình thiết kế.

1. **Mô phỏng**: nhập các bộ dữ liệu tiêu biểu để kiểm tra yêu cầu đi qua bước nào và ai xử lý. Thao tác này không tạo yêu cầu thật.
2. **Chạy kiểm thử**: mở **More actions › Test results**, nhấn **Run tests** và đảm bảo không có ca nào lỗi.
3. **Xem thay đổi**: mở **View changes** từ **More actions** trên thanh tiêu đề hoặc **Version history** để rà soát **Changes**, **Code changes** và **All files** đối với quy tắc luồng, phân quyền trường, người xử lý, phạm vi truy cập dữ liệu và thông báo.

![Hộp thoại View changes: xem lại Changes, Code changes và All files giữa V2 và phiên bản hiện hành V1 tại một nơi](https://static-docs.nocobase.com/v3/manual/foundation/approvals/compare-versions-20261231.webp)

Khi mọi thứ đều ổn, nhấn **Use this version**.

<span id="switch-and-roll-back"></span>

### Chuyển đổi và rollback phiên bản

Thao tác chuyển sang phiên bản mới hay rollback về phiên bản cũ đều giống nhau. Cả hai đều cần quyền "Publish approval flows" và agent không thể làm thay bạn:

1. Mở **Version history** của quy trình và tìm phiên bản ứng viên hoặc phiên bản cũ bạn muốn dùng.
2. Kiểm tra lại các thay đổi, người xử lý và kết quả kiểm thử.
3. Nhấn **Use this version** và xác nhận.

Các yêu cầu khởi tạo từ thời điểm đó trở đi sẽ chạy theo phiên bản này. Nếu biểu mẫu khởi tạo đang mở sẵn trên trình duyệt, người dùng cần tải lại trang để nhận phiên bản mới.

Trước khi xác nhận, bản Pro hiển thị hộp thoại gọn nhẹ liệt kê các rủi ro (bao gồm các quy trình cha đang khởi chạy quy trình này dưới dạng luồng con và các thao tác ghi dữ liệu mới thêm), kết quả kiểm thử mới nhất cùng tóm tắt ngắn gọn thay đổi, kèm nút **View all changes** để mở hộp thoại diff đầy đủ:

![Hộp thoại xác nhận trên bản Pro sau khi nhấn Use this version, hiển thị cảnh báo tham chiếu luồng con, trạng thái kiểm thử, tóm tắt thay đổi và nút View all changes](https://static-docs.nocobase.com/v3/manual/foundation/approvals/use-version-20261231.webp)

Trên Community, một phiên bản cũ có đọc hoặc ghi dữ liệu nghiệp vụ có thể báo cần build lại. Khi đó, hãy nhắn cho agent cục bộ:

```prompt
Khôi phục quy trình duyệt thanh toán chi phí về nội dung của V1, kiểm tra và build lại. Tôi muốn dùng lại phiên bản đó.
```

Sau khi phát hành lại, chọn dùng phiên bản mới tạo trong lịch sử phiên bản.

### Xóa phiên bản

- Bạn có thể xóa các phiên bản ứng viên chưa từng được dùng, nhưng không thể xóa phiên bản hiện hành hoặc phiên bản đã phát sinh yêu cầu.
- Xóa một phiên bản ứng viên được đưa lên qua triển khai đồng nghĩa với việc hủy bỏ bản bàn giao đó; khởi động lại ứng dụng cũng không làm nó xuất hiện lại. Muốn lấy lại, hãy nhờ agent thực hiện thay đổi và phát hành lại.
- Bạn cũng có thể xóa toàn bộ quy trình phê duyệt nếu chưa có yêu cầu nào. Nếu tệp quy trình vẫn còn trong kho mã nguồn, lần khởi động kế tiếp hệ thống sẽ nhập lại, vì vậy hãy yêu cầu agent xóa cả trong kho mã nguồn.

<span id="git-delivery"></span>

### Bàn giao bằng Git

Các quy trình phê duyệt nằm chung kho mã nguồn với phần còn lại của ứng dụng và được phát hành cùng ứng dụng. Cả hai phiên bản đều vận hành theo chu trình sau:

1. **Chỉnh sửa**: agent cục bộ cập nhật quy trình, sau đó chạy kiểm tra và kiểm thử.
2. **Merge**: rà soát bản diff và kết quả kiểm thử, rồi commit và merge.
3. **Triển khai**: khi ứng dụng khởi động, quy trình có thay đổi sẽ trở thành một phiên bản ứng viên, còn quy trình hoàn toàn mới sẽ trở thành V1.
4. **Kích hoạt**: con người rà soát trên môi trường đích rồi kích hoạt phiên bản ứng viên hoặc bật quy trình mới.

Quá trình bàn giao tuân theo ba nguyên tắc:

- **Mọi bản đưa lên đều ở dạng ứng viên**: triển khai chỉ tạo phiên bản ứng viên và không bao giờ tự đổi phiên bản đang chạy. Quy trình không thay đổi sẽ không tạo phiên bản mới.
- **Người xử lý tách riêng theo từng môi trường**: luồng được phát hành kèm code, còn người xử lý được thiết lập riêng tại từng môi trường.
- **Đồng bộ thay đổi trực tuyến về trước**: nếu quy trình từng được sửa trực tiếp trong trình thiết kế, hãy đồng bộ về kho mã nguồn trước đợt phát hành kế tiếp.

**Quy tắc nhập khi khởi động**

Chạy `pnpm build` sẽ tự động kiểm tra lại và đóng gói toàn bộ quy trình phê duyệt — bạn không cần chạy thủ công các lệnh kỹ thuật (về câu lệnh build và kiểm chứng, xem [Phát triển › Lệnh cục bộ và kiểm chứng bản dựng](../../../develop/app/approvals/cli.md#lệnh-kỹ-thuật-cục-bộ-và-kiểm-chứng-bản-dựng)). Mỗi khi ứng dụng khởi động, hệ thống sẽ tự động kiểm tra mọi quy trình phê duyệt trong thư mục triển khai:

- **Quy trình mới**: được nhập làm V1 và đặt làm phiên bản hiện hành, nhưng vẫn ở trạng thái tắt.
- **Bản bàn giao có thay đổi**: tạo một phiên bản ứng viên mới (hoặc tái sử dụng phiên bản ứng viên trùng khớp) mà không làm đổi phiên bản hiện hành.
- **Bản bàn giao không đổi**: được bỏ qua; chỉ thay đổi commit hoặc chỉ sửa tệp kiểm thử sẽ không tạo phiên bản mới.
- **Quy trình bị lỗi**: ghi vào nhật ký khởi động, giữ nguyên phiên bản hiện hành và tiếp tục nhập các quy trình khác.

Xóa một phiên bản ứng viên được bàn giao sẽ hủy bỏ bản bàn giao đó để các lần khởi động lại sau không tạo lại nữa. Bản Pro hiển thị kết quả nhập trong mục **Git deliveries**; bản Community kiểm tra qua nhật ký khởi động hoặc chạy `nocobase-app approvals versions list <key> --json`.

**Xem lịch sử bàn giao**

<span class="edition-badge professional" title="Có sẵn trên phiên bản Professional và Enterprise">Professional+</span>

Mở rộng mục **Git deliveries** trong **Version history** để xem thời gian, commit và phiên bản sinh ra ở mỗi lần triển khai. Nếu một đợt triển khai không tạo phiên bản mới, hệ thống sẽ ghi rõ lý do.

![Lịch sử phiên bản với mục Git deliveries đang mở: các phiên bản ứng viên được nhập ở trên, V3 đang chờ sử dụng và V2 đang hoạt động ở dưới](https://static-docs.nocobase.com/v3/manual/foundation/approvals/git-deliveries-20261225.webp)

<span id="handlers-in-several-environments"></span>
**Người xử lý trên nhiều môi trường**

Luồng xử lý đi theo mã nguồn ứng dụng, còn người xử lý được chọn riêng ở từng môi trường. Ví dụ: môi trường kiểm thử dùng tài khoản thử nghiệm để duyệt, còn production dùng đúng quản lý thật.

- **Ưu tiên dùng vai trò**: khi nhân sự gia nhập hoặc chuyển vị trí, bạn chỉ cần cập nhật thành viên của vai trò mà không phải đụng vào luồng.
- **Ghi đè người xử lý theo môi trường ở bất kỳ bước nào**: mục **Specific users** và các phòng ban được chọn đích danh trong trình thiết kế đều lưu tách biệt theo từng môi trường và không đưa vào tệp xuất. Ở cả Community và Pro, người có quyền "Configure approval participants" có thể thay thế người xử lý mặc định của bất kỳ bước nào (khởi tạo, phê duyệt, xử lý hoặc CC) cho môi trường hiện tại; bước đó sẽ hiển thị nhãn **Modified in this environment** cùng tùy chọn **Restore default**. Bạn cũng có thể cập nhật các phiên bản chưa sử dụng từ dòng lệnh qua [CLI ứng dụng](../cli-and-mcp.md).
- **Không đưa người thật vào kho mã nguồn**: chỉ lưu tài khoản kiểm thử trong `env.json` (dùng tên đăng nhập kiểm thử khác biệt rõ ràng với tài khoản thật trên production để không bao giờ khớp nhầm).

Những người đã được chọn trực tuyến sẽ được giữ nguyên; bản phát hành mới chỉ điền vào các bước còn trống. Phiên bản bị thiếu người xử lý sẽ không thể kích hoạt. Trước khi kích hoạt một phiên bản đã bàn giao, hãy kiểm tra danh sách người xử lý của nó:

- **Pro (hoặc Agent kết nối với CLI ứng dụng)**: yêu cầu agent chạy kiểm tra chỉ đọc để phát hiện bước thiếu người hoặc tài khoản bị vô hiệu hóa:

  ```prompt
  Kiểm tra phiên bản ứng viên của quy trình duyệt mua sắm thiết bị. Có bước nào bị thiếu người xử lý, gán nhầm người hay trỏ vào tài khoản đã bị vô hiệu hóa không? Chỉ kiểm tra, đừng chỉnh sửa gì và liệt kê những mục tôi cần xử lý.
  ```

- **Community qua CLI ứng dụng**: đăng nhập `nocobase-app` vào môi trường đích, tra cứu ID người dùng, kiểm tra `revision` và các bước còn thiếu của phiên bản (đồng thời kiểm tra `unknownUsers` trong nhật ký khởi động), rồi gán người xử lý:

  ```bash
  nocobase-app approvals people list --q mike
  nocobase-app approvals versions get expense-claim 2 --json
  nocobase-app approvals versions env set expense-claim 2 --revision 0 --nodes '{"mgr":{"users":["<user ID>"]}}'
  ```

**Đồng bộ thay đổi trực tuyến**

<span class="edition-badge professional" title="Có sẵn trên phiên bản Professional và Enterprise">Professional+</span>

Thay đổi thực hiện trong trình thiết kế không tự động ghi ngược về kho mã nguồn. Nếu kích hoạt thẳng phiên bản ứng viên của đợt phát hành kế tiếp, các chỉnh sửa trực tuyến có thể bị ghi đè — vì vậy cần đưa chúng về kho mã nguồn trước.

**Từ môi trường production**

1. Trên production, mở phiên bản hiện hành và nhấn **More actions › Export package** để tải tệp ZIP về.
2. Đặt tệp vào thư mục mã nguồn ứng dụng và nhắn cho agent cục bộ:

   ```prompt
   Đây là gói quy trình duyệt thanh toán chi phí xuất từ production. Hãy so sánh với phiên bản trong kho mã nguồn và gộp các thay đổi trực tuyến vào, tuyệt đối không đưa tài khoản người thật vào kho. Sau đó kiểm tra và chạy kiểm thử, đồng thời báo lại hai bên khác nhau ở đâu và bạn đã xử lý xung đột như thế nào.
   ```

3. Rà soát diff, merge và phát hành, sau đó kích hoạt phiên bản ứng viên mới trên production.

Không khuyến nghị kết nối trực tiếp môi trường phát triển vào cơ sở dữ liệu production chỉ để gộp thay đổi.

**Từ cơ sở dữ liệu phát triển cục bộ**

Khi luồng được chỉnh sửa ngay trong trình thiết kế của ứng dụng cục bộ, hãy nhắn cho agent cục bộ:

```prompt
Tôi đã sửa quy trình duyệt thanh toán chi phí trong trình thiết kế trên ứng dụng cục bộ. Hãy đồng bộ phiên bản hiện hành ngược về kho mã nguồn mà không làm mất các thay đổi đã có trong kho.
```

Agent tự chạy `sync pull` ở chế độ nền để kéo phiên bản về kho mã nguồn và dùng `sync push` để ghi thay đổi từ kho mã nguồn ngược vào cơ sở dữ liệu phát triển cục bộ — bạn không cần tự chạy thủ công các lệnh này. Nếu cả hai bên đều có thay đổi, agent sẽ liệt kê xung đột để nhóm của bạn quyết định giữ phần nào. Về câu lệnh đồng bộ thủ công, xem [Phát triển › Đồng bộ tệp cục bộ với một phiên bản](../../../develop/app/approvals/cli.md#đồng-bộ-tệp-cục-bộ-với-một-phiên-bản).

## Thông báo

Cả Community và Pro đều dùng bộ thông báo mặc định của ứng dụng, được chỉnh sửa theo từng ngôn ngữ trong nhóm Approvals tại **System settings › Notifications › Notification templates** (sử dụng mẫu mặc định dùng chung cho mọi kênh kèm tùy chọn ghi đè riêng theo từng kênh). Thay đổi có hiệu lực ngay với mọi lượt gửi tiếp theo, bao gồm cả các yêu cầu đang chạy; nhấn **Restore built-in text** để khôi phục nội dung gốc.

- **Kênh gửi**: mặc định tự động áp dụng tất cả các kênh thông báo đang bật trong ứng dụng có thể gửi tới từng người dùng (không gồm các bot chỉ gửi vào nhóm), đồng nhất trên mọi sự kiện phê duyệt kể cả bản sao.
- **Ghi đè theo quy trình và theo nút (Pro)**: quản lý cả ghi đè kênh gửi lẫn nội dung ở cấp quy trình và cấp nút tại tab **Notifications** của trình thiết kế, trong đó quy tắc ở cấp nút ưu tiên hơn cấp quy trình. Bản Community hiển thị các kênh mặc định của ứng dụng và các sự kiện đang hoạt động ở dạng chỉ đọc trên tab **Notifications** của phiên bản.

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
- Để thêm sự kiện thông báo tùy chỉnh (như nhắc quá hạn hoặc thông báo cho thao tác tùy chỉnh), xem [Phát triển › Đăng ký sự kiện thông báo tùy chỉnh](../../../develop/app/approvals/extensions.md#sự-kiện-thông-báo-tùy-chỉnh).

### Biến mẫu và quyền hiển thị trường

Tiêu đề và nội dung thông báo hỗ trợ các biến giữ chỗ động:

- **Siêu dữ liệu yêu cầu và bước**: `{{document.title}}`, `{{document.documentNo}}` (hiển thị `#<ID>` khi không cấu hình định dạng số chứng từ), `{{approval.name}}`, `{{node.name}}`, `{{action.comment}}`, `{{document.url}}` và `{{actor.nickname}}`.
- **Trường biểu mẫu**: `{{values.<field>}}`, giới hạn trong các trường mà người nhận được phép xem ở bước đó; trường bị ẩn đối với người nhận sẽ không xuất hiện trong thông báo.
- **Đa ngôn ngữ và khóa bản dịch**: mỗi người nhận nhận mẫu thông báo theo ngôn ngữ ưu tiên của họ (lưu tách biệt theo từng ngôn ngữ); hãy giữ nguyên các khóa bản dịch hiện có khi đổi tên hoặc di chuyển nút để bản ghi đè cấp nút vẫn gắn kết đúng chỗ.

### Ghi đè thông báo theo quy trình và theo nút

<span class="edition-badge professional" title="Có trên phiên bản Professional và Enterprise">Professional+</span>

Mọi bản ghi đè thông báo ở cấp quy trình và cấp nút đều được quản lý tại tab **Notifications** ở cấp trên cùng của trình thiết kế (bảng cấu hình nút không còn tab Notifications riêng; thay vào đó, cuối tab **Settings** của nút hiển thị phần tóm tắt **Notification settings** gọn nhẹ giúp mở thẳng ngăn kéo quy tắc tương ứng):

- **Kênh gửi thông báo**: thẻ chính sách ba lựa chọn cho phép **Use application defaults**, **Specify channels for this approval** hoặc **Turn off all notifications** (giữ nguyên các quy tắc đã lưu để bật lại sau). Bên dưới, các thẻ sự kiện đang hoạt động giúp xem trước nội dung mặc định toàn ứng dụng hoặc tạo quy tắc tùy chỉnh chỉ với một lần nhấn.
- **Quy tắc tùy chỉnh**: một bảng gọn liệt kê tập trung mọi bản ghi đè ở cấp quy trình và cấp nút. Khi chỉnh sửa một quy tắc, ngăn kéo bên phải mở ra để cấu hình độc lập kênh gửi (theo quy trình / chỉ định kênh / không gửi) và nội dung thông báo — mặc định dùng nội dung **Shared (all channels)** kèm các tab tùy chỉnh theo từng kênh (như **Email**) và khung xem trước trực tiếp theo kênh bên dưới (email tự động nối thêm đường dẫn chứng từ khi kế thừa nội dung dùng chung mà chưa chèn `{{document.url}}`). Hãy lưu riêng từng ngôn ngữ.

![Tab Notifications: thẻ chính sách kênh gửi và các thẻ sự kiện đang hoạt động ở phía trên, bên dưới là bảng Custom rules hợp nhất cho ghi đè cấp quy trình và cấp nút](https://static-docs.nocobase.com/v3/manual/foundation/approvals/designer-notifications-20261231.webp)

![Ngăn kéo quy tắc thông báo tùy chỉnh: cấu hình kênh gửi, nội dung dùng chung hoặc theo từng kênh và khung xem trước trực tiếp theo kênh](https://static-docs.nocobase.com/v3/manual/foundation/approvals/designer-notification-drawer-20261231.webp)
