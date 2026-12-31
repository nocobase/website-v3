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
- **Hiển thị yêu cầu**: thiết lập tiêu đề và các trường tóm tắt. Trường mà một bước không được xem sẽ không xuất hiện trong phần tóm tắt ở bước đó.
- **In ấn**: thêm mẫu Word riêng của doanh nghiệp (`.docx`), chèn biến để tự động điền nội dung phê duyệt, đồng thời thiết lập thời điểm và đối tượng được in. Mẫu in được lưu cùng phiên bản; nếu không tải lên mẫu riêng, hệ thống dùng biểu mẫu chuẩn (Standard document) tích hợp sẵn.

![Tab Basic information với phần thiết lập điểm khởi tạo và hiển thị yêu cầu](https://static-docs.nocobase.com/v3/manual/foundation/approvals/designer-basic-20261225.webp)

### Khi nào có thể chỉnh sửa

| Trạng thái phiên bản | Có sửa được không? |
| --- | --- |
| Chưa từng phát sinh yêu cầu | Có |
| Đang dùng, nhưng chưa có yêu cầu nào | Có, áp dụng từ yêu cầu tiếp theo |
| Đã từng có yêu cầu | Không, cần sao chép trước |

Nhấn **Copy as new version** rồi chỉnh sửa trên bản sao. Các yêu cầu mới chỉ đi theo phiên bản này sau khi có người chọn [sử dụng phiên bản](config.md#kiểm-soát-phiên-bản).

<span id="basic-information"></span>

## Trường biểu mẫu

<span class="edition-badge professional" title="Có trên phiên bản Professional và Enterprise">Professional+</span>

Nhấn **Add field** để tạo từng trường một, hoặc **Import fields from a business table** để sao chép cấu trúc trường từ một bảng nghiệp vụ. Thao tác nhập chỉ sao chép cấu hình trường; dữ liệu của yêu cầu phê duyệt vẫn được lưu tách biệt.

Với nội dung có nhiều dòng như danh sách vật tư mua sắm, hãy dùng trường bảng con (subtable). Bạn có thể điền từng dòng hoặc chọn các bản ghi có sẵn từ bảng nghiệp vụ. Xem trước và điền thử biểu mẫu ngay tại khung Start form bên cạnh danh sách.

![Danh sách trường trên tab Form fields kèm khung xem trước Start form bên cạnh để kiểm tra và điền thử biểu mẫu](https://static-docs.nocobase.com/v3/manual/foundation/approvals/designer-form-fields-20261225.webp)

## Thiết kế luồng

<span class="edition-badge professional" title="Có trên phiên bản Professional và Enterprise">Professional+</span>

Trong sơ đồ luồng, nhấn **＋** giữa các bước để thêm nút mới, và nhấn vào một nút để mở bảng cấu hình của nút đó.

![Sơ đồ trên tab Flow design gồm bước quản lý duyệt và bước tài chính duyệt theo số tiền, với thiết lập nút bắt đầu ở bên phải](https://static-docs.nocobase.com/v3/manual/foundation/approvals/designer-flow-20261225.webp)

Chi tiết từng loại nút (khởi tạo, phê duyệt, xử lý, rẽ nhánh, CC, luồng con), quy tắc chọn người, phương thức duyệt, thao tác và quyền trường xem tại [Loại nút](nodes.md).

### Thay thế một người dùng

Khi có nhân sự chuyển vị trí, nhấn **Replace a person** trong góc nhìn Node list để thay tài khoản đó bằng một người khác trên mọi nút có chỉ định trực tiếp tên họ.

- Thay đổi chỉ áp dụng cho phiên bản đang mở; các phiên bản khác và quy trình khác không bị ảnh hưởng.
- Chỉ những người được chỉ định trực tiếp mới bị thay thế; quy tắc theo vai trò và phòng ban giữ nguyên.
- Các yêu cầu đang chạy vẫn ở chỗ người xử lý ban đầu; nếu cần chuyển giao, hãy dùng tính năng [bàn giao tác vụ](manage.md#bàn-giao-tác-vụ).

### Góc nhìn Events và Code

Phần thiết kế luồng có thêm hai góc nhìn để kiểm tra chi tiết quy trình. Chỉ trình thiết kế bản Pro mới có hai góc nhìn này; bản Community chỉ hiển thị sơ đồ và danh sách nút ở chế độ chỉ đọc.

Mã nguồn trong cả hai góc nhìn đều ở chế độ chỉ đọc, nên mọi chỉnh sửa với sự kiện và code logic hãy giao cho agent trực tuyến hoặc agent cục bộ. Riêng `flow.json` có thể điều chỉnh gián tiếp qua bảng thiết lập nút ở bên phải.

- **Sự kiện**: liệt kê các hành động tự động theo từng mốc và những bảng được đọc hoặc ghi. Bật **Chỉ hiển thị mục đã định nghĩa** để ẩn các mốc chưa dùng. Nhấn **Nhờ Agent chỉnh sửa** khi cần thay đổi; xem [Phát triển › Sự kiện](../../../develop/app/approvals/hooks.md).
- **Code**: hiển thị toàn bộ tệp của quy trình phê duyệt, hỗ trợ tìm kiếm và xem khác biệt so với phiên bản hiện tại; xem [Cấu trúc gói phê duyệt](../../../develop/app/approvals/definition.md) để biết vai trò của từng tệp. Khi mở `flow.json`, thiết lập của nút tương ứng sẽ hiện ở bên phải.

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

Một khi phiên bản đã có yêu cầu, phiên bản đó không thể chỉnh sửa nữa. Các yêu cầu đang chạy tiếp tục hoàn tất theo đúng quy tắc của nó, và quy tắc của các yêu cầu đã xong vẫn tra cứu lại được. Khi cần thay đổi:

- **Pro**: nhấn **Copy as new version** rồi chỉnh sửa trên bản sao.
- **Community**: yêu cầu agent cục bộ chỉnh sửa quy trình trong kho mã nguồn. Khi phát hành lại, hệ thống sẽ tạo một phiên bản ứng viên mới.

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
3. **So sánh**: trong **Version history**, nhấn **Compare with current** bên cạnh phiên bản mới để rà soát các thay đổi về luồng, người xử lý và phạm vi truy cập dữ liệu.

![So sánh V2 với V1: liệt kê thay đổi theo nút, thiết lập, nội dung văn bản và tệp](https://static-docs.nocobase.com/v3/manual/foundation/approvals/compare-versions-20261225.webp)

Khi mọi thứ đều ổn, nhấn **Use this version**.

<span id="switch-and-roll-back"></span>

### Chuyển đổi và rollback phiên bản

Thao tác chuyển sang phiên bản mới hay rollback về phiên bản cũ đều giống nhau. Cả hai đều cần quyền "Manage approval flows" và agent không thể làm thay bạn:

1. Mở **Version history** của quy trình và tìm phiên bản ứng viên hoặc phiên bản cũ bạn muốn dùng.
2. Kiểm tra lại các thay đổi, người xử lý và kết quả kiểm thử.
3. Nhấn **Use this version** và xác nhận.

Các yêu cầu khởi tạo từ thời điểm đó trở đi sẽ chạy theo phiên bản này. Nếu biểu mẫu khởi tạo đang mở sẵn trên trình duyệt, người dùng cần tải lại trang để nhận phiên bản mới.

Trước khi xác nhận, bản Pro liệt kê rõ những thay đổi so với phiên bản hiện hành, dữ liệu nghiệp vụ nào được đọc hoặc ghi cùng kết quả kiểm thử mới nhất:

![Hộp thoại xác nhận trên bản Pro sau khi nhấn Use this version, hiển thị kết quả kiểm thử và tóm tắt thay đổi so với phiên bản hiện hành](https://static-docs.nocobase.com/v3/manual/foundation/approvals/use-version-20261225.webp)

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
- **Khi bắt buộc chỉ định đích danh**: trên Pro, người có quyền "Configure approval participants" chọn trực tiếp trong trình thiết kế của môi trường đó. Trên Community (hoặc từ dòng lệnh), gán người xử lý trên các phiên bản chưa sử dụng thông qua [CLI ứng dụng](../cli-and-mcp.md).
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

Agent tự chạy `pull` ở chế độ nền để kéo phiên bản về kho mã nguồn và dùng `push` để ghi thay đổi từ kho mã nguồn ngược vào cơ sở dữ liệu phát triển cục bộ — bạn không cần tự chạy thủ công các lệnh này. Nếu cả hai bên đều có thay đổi, agent sẽ liệt kê xung đột để nhóm của bạn quyết định giữ phần nào. Về câu lệnh đồng bộ thủ công, xem [Phát triển › Đồng bộ tệp cục bộ với một phiên bản](../../../develop/app/approvals/cli.md#đồng-bộ-tệp-cục-bộ-với-một-phiên-bản).

## Thông báo

Cả Community và Pro đều dùng bộ thông báo mặc định của ứng dụng, được chỉnh sửa theo từng ngôn ngữ trong nhóm Approvals tại **System settings › Notifications › Notification templates**. Thay đổi có hiệu lực ngay với mọi lượt gửi tiếp theo, bao gồm cả các yêu cầu đang chạy; nhấn **Restore built-in text** để khôi phục nội dung gốc.

- **Kênh gửi**: mặc định gồm thông báo trong ứng dụng, email và thông báo đẩy trên web; bản sao mặc định không gửi email.
- **Ghi đè theo quy trình và theo nút (Pro)**: ghi đè mặc định [theo từng quy trình hoặc từng nút](config.md#thông-tin-cơ-bản) trong trình thiết kế, trong đó thiết lập ở cấp nút ưu tiên hơn cấp quy trình.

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

- **Siêu dữ liệu yêu cầu và bước**: `{{document.title}}`, `{{approval.name}}`, `{{node.name}}`, `{{action.comment}}`, `{{document.url}}` và `{{actor.nickname}}`.
- **Trường biểu mẫu**: `{{values.<field>}}`, giới hạn trong các trường mà người nhận được phép xem ở bước đó; trường bị ẩn đối với người nhận sẽ không xuất hiện trong thông báo.
- **Đa ngôn ngữ và khóa bản dịch**: mỗi người nhận nhận mẫu thông báo theo ngôn ngữ ưu tiên của họ (lưu tách biệt theo từng ngôn ngữ); hãy giữ nguyên các khóa bản dịch hiện có khi đổi tên hoặc di chuyển nút để bản ghi đè cấp nút vẫn gắn kết đúng chỗ.

### Ghi đè thông báo theo quy trình và theo nút

<span class="edition-badge professional" title="Có trên phiên bản Professional và Enterprise">Professional+</span>

Nếu không thiết lập riêng, quy trình phê duyệt sẽ dùng [thông báo mặc định](config.md#thông-báo) của toàn ứng dụng. Để thay đổi người nhận, kênh gửi hoặc nội dung, bạn có thể ghi đè ở một trong hai nơi:

- **Toàn quy trình**: tab Notifications của trình thiết kế.
- **Một bước cụ thể**: tab Notifications của từng nút, có độ ưu tiên cao hơn thiết lập toàn quy trình.

Dùng **Insert variable** để chèn tiêu đề yêu cầu, tên bước hoặc nhận xét. Khung xem trước bên dưới dùng dữ liệu mẫu. Hãy lưu riêng nội dung cho từng ngôn ngữ.

![Tab Notifications liệt kê người nhận, kênh gửi và nguồn nội dung theo từng sự kiện](https://static-docs.nocobase.com/v3/manual/foundation/approvals/designer-notifications-20261225.webp)
