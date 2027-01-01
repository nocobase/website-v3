---
title: Sử dụng Agent
description: "Sử dụng Coding Agent cục bộ và Agent trực tuyến để tạo, chỉnh sửa và kiểm thử phê duyệt NocoBase 3, đồng thời nắm ranh giới khi Agent hỗ trợ xử lý việc chờ duyệt."
---

Trong NocoBase 3, chúng tôi khuyến nghị dùng **agent** ngay từ đầu để thiết kế và điều phối quy trình phê duyệt. Ở bản Community, agent cục bộ làm việc trực tiếp trong kho mã nguồn ứng dụng; bản Pro bổ sung [trình thiết kế luồng](config.md) để kiểm tra trực quan và tinh chỉnh có mục tiêu.

Điều phối phê duyệt bằng agent mang lại bốn lợi ích chính:

- **Hiểu trực tiếp ngữ nghĩa nghiệp vụ**: mô tả vai trò, các nhánh đa điều kiện và quyền truy cập từng trường bằng ngôn ngữ tự nhiên để sinh ra toàn bộ luồng mà không phải cấu hình thủ công từng nút. Chi tiết nào bỏ sót sẽ được điền theo thông lệ phổ biến, còn điểm nào chưa rõ sẽ được hỏi lại trước khi áp dụng thay đổi.
- **Tự sinh và chạy kiểm thử tự động**: mỗi quy tắc nghiệp vụ được chuyển thành ca kiểm thử tự động và thực thi trước khi phát hành, đảm bảo đúng biên điều kiện và phân quyền mà không làm hỏng quy tắc sẵn có.
- **Hỗ trợ mở rộng ở mức code và giao diện tùy biến**: ngoài biểu mẫu và nút sẵn có, Agent có thể viết [sự kiện](../../../develop/app/approvals/hooks.md) (bản Community hỗ trợ sự kiện cơ bản; bản Pro bổ sung DB ngoài và đồng bộ bất đồng bộ) và [trang biểu mẫu tùy chỉnh](../../../develop/app/approvals/form-pages.md) (Pro), còn lập trình viên có thể bổ sung [thao tác phê duyệt tùy chỉnh](../../../develop/app/approvals/extensions.md#thao-tác-phê-duyệt-tùy-chỉnh).
- **Thay đổi truy vết được, con người nghiệm thu**: mọi thay đổi đều đi kèm bản diff rõ ràng, tóm tắt kiểm thử và báo cáo truy cập dữ liệu, còn thao tác bật quy trình hay chuyển phiên bản luôn cần con người xác nhận.

Cả hai lựa chọn đều dùng chung một định dạng định nghĩa phê duyệt bên dưới. Hãy chọn theo quy trình làm việc và phiên bản bạn đang sử dụng:

| Tiêu chí | Agent cục bộ | Agent trực tuyến (Pro+) |
| --- | --- | --- |
| Môi trường làm việc | Thư mục mã nguồn ứng dụng (ví dụ: Claude Code, Codex) | Giao diện quản trị trên trình duyệt |
| Đối tượng chỉnh sửa | Tệp nguồn phê duyệt trong kho Git | Phiên bản phê duyệt trên môi trường đang chạy |
| Cách thay đổi có hiệu lực | Commit, build và bàn giao qua [Bàn giao bằng Git](config.md#kiểm-soát-phiên-bản), rồi bật thủ công | Rà soát trong trình thiết kế, rồi kích hoạt qua **Use this version** |
| Khả năng mở rộng | Sự kiện cơ bản, thao tác tùy chỉnh; sự kiện DB ngoài và trang biểu mẫu (Pro) | Sự kiện, trang biểu mẫu, bổ sung trường |
| Điều kiện tiên quyết | Thư mục mã nguồn ứng dụng và một coding agent | [Cài đặt Pro](quickstart.md#cài-đặt-pro-tùy-chọn) và bật một model chat trong **System settings › AI › Model services** |
| Phiên bản | Community và Pro | Pro |

Dùng **agent cục bộ** khi quy trình phê duyệt được phát triển song song với mã ứng dụng, cần rà soát qua PR, triển khai qua nhiều môi trường hoặc cần tạo mới thao tác phê duyệt tùy chỉnh. Dùng **agent trực tuyến** khi quản trị viên muốn tạo mới, tinh chỉnh nhanh hoặc hoàn thiện nhãn trường trực tiếp trên môi trường đang vận hành.

## Cấu hình phê duyệt bằng Agent cục bộ

Agent cục bộ làm việc trong thư mục mã nguồn ứng dụng theo bốn giai đoạn:

1. **Nêu yêu cầu**: mô tả quy trình phê duyệt cần tạo hoặc sửa bằng ngôn ngữ tự nhiên ngay trong thư mục mã nguồn.
2. **Tạo và kiểm thử**: agent tạo mới hoặc cập nhật các tệp phê duyệt và tự động chạy các lệnh kỹ thuật phê duyệt ở chế độ nền để kiểm tra tĩnh và chạy kiểm thử tự động tách biệt — bạn không cần tự chạy lệnh CLI thủ công. Khi quy tắc còn mơ hồ, agent sẽ hỏi trước thay vì tự suy đoán.
3. **Xem trước và rà soát**: kiểm tra biểu mẫu và luồng chạy trên ứng dụng cục bộ, sau đó đối chiếu hai nội dung trong phản hồi của agent và PR (xem [Cấu trúc gói phê duyệt](../../../develop/app/approvals/definition.md) để kiểm tra những tệp nào đã thay đổi):
   - **Diff**: thay đổi chỉ nằm gọn trong quy trình mục tiêu, đúng trường, đúng bước, đúng điều kiện và người xử lý. Đặc biệt chú ý các thao tác đọc hoặc ghi dữ liệu nghiệp vụ mới thêm vào.
   - **Kết quả kiểm thử**: mọi quy tắc nghiệp vụ đều có ca kiểm thử tương ứng và tất cả đều vượt qua.
4. **Bàn giao và kích hoạt**: merge thay đổi và bàn giao qua [Bàn giao bằng Git](config.md#kiểm-soát-phiên-bản), sau đó thực hiện theo [Kiểm chứng trước khi đưa vào vận hành](config.md#kiểm-soát-phiên-bản) trên môi trường đích trước khi bật.

Nếu diff code khó đọc trực tiếp, bạn có thể nhờ agent tóm tắt lại:

```prompt
Liệt kê thay đổi này bằng ngôn ngữ nghiệp vụ dễ hiểu; với mỗi yêu cầu tôi đã nêu, cho biết ca kiểm thử nào bao phủ yêu cầu đó và kết quả ra sao.
```

### Mô tả yêu cầu

Dù làm việc với agent cục bộ hay trực tuyến, nêu rõ năm điểm sau ngay từ đầu sẽ tránh phải sửa đi sửa lại:

- **Ai là người khởi tạo**: mọi nhân viên hay chỉ một số vai trò cụ thể.
- **Ai là người phê duyệt**: ai xử lý từng bước, và chỉ cần một người duyệt hay tất cả phải đồng ý.
- **Điều kiện rẽ nhánh**: bước nào áp dụng theo số tiền, loại yêu cầu hoặc phòng ban, kèm ranh giới rõ ràng (ví dụ: "trên 50.000" có tính mốc 50.000 hay không).
- **Quyền xem và sửa từng trường**: trường nào mỗi bước được xem, được sửa hay bắt buộc phải ẩn.
- **Hành động sau khi hoàn tất**: ai nhận bản sao hoặc thông báo, và có cần cập nhật dữ liệu nghiệp vụ hay không.

Những chi tiết bạn chưa nêu sẽ được agent điền theo thông lệ phổ biến và liệt kê lại trong câu trả lời. Nếu vai trò không tồn tại hoặc có nhiều người trùng tên, agent sẽ hỏi lại để làm rõ trước khi làm.

### Các mẫu prompt thường dùng

Các ví dụ dưới đây xoay quanh quy trình duyệt mua sắm thiết bị. Khi dùng agent trực tuyến, hãy mở sẵn quy trình mục tiêu trong trình thiết kế trước khi gửi các prompt chỉnh sửa tiếp theo.

| Tình huống | Prompt mẫu | Kết quả kỳ vọng và lưu ý |
| --- | --- | --- |
| Tạo mới quy trình phê duyệt | Tạo quy trình duyệt mua sắm thiết bị. Người đề xuất điền tên thiết bị, số lượng, tổng tiền, ngày cần hàng, lý do và có thể đính kèm báo giá. Vai trò trưởng phòng duyệt trước, sau đó đến vai trò tài chính. Khi được duyệt xong, gửi bản sao cho bộ phận mua hàng. | Tạo trọn bộ quy trình gồm biểu mẫu, hai bước duyệt tuần tự, một bước gửi bản sao và bộ kiểm thử cơ sở. |
| Thêm bước cho khoản tiền lớn | Với đơn mua sắm có tổng tiền trên 50.000, thêm bước tổng giám đốc phê duyệt sau bước tài chính. Từ 50.000 trở xuống giữ nguyên như hiện tại. | Bổ sung nhánh điều kiện theo số tiền và bước tổng giám đốc duyệt, kèm ca kiểm thử biên dưới, bằng và trên 50.000. |
| Duyệt theo trưởng phòng | Đổi bước đầu tiên để trưởng phòng của người đề xuất phê duyệt. Nếu phòng đó chưa có trưởng phòng, tìm tiếp lên phòng cấp trên. | Xác định trưởng phòng từ phòng ban chính của người đề xuất và dò ngược lên trên nếu còn trống. Cần plugin phòng ban. |
| Thiết lập quyền trên trường | Cho phép tài chính sửa tổng tiền và thêm tệp đính kèm khi duyệt. Trưởng phòng và tổng giám đốc chỉ được xem. Không hiển thị lý do cho bộ phận mua hàng khi gửi bản sao. | Thiết lập ẩn, chỉ xem và cho phép sửa theo từng bước. Mọi người trong cùng một bước có góc nhìn giống hệt nhau; agent sẽ đề xuất tách bước nếu cần hiển thị khác nhau. |
| Cập nhật dữ liệu nghiệp vụ sau khi duyệt | Khi yêu cầu mua sắm được duyệt, trừ ngân sách của phòng ban đề xuất; không thay đổi ngân sách nếu bị từ chối hoặc hủy. | Tạo sự kiện phê duyệt để tự động trừ ngân sách khi được duyệt, hoặc liệt kê yêu cầu chuẩn bị nếu thiếu bảng ngân sách. Xem [Phát triển › Sự kiện](../../../develop/app/approvals/hooks.md). |
| Chẩn đoán lý do chưa dùng được phiên bản | Vì sao phiên bản này của quy trình mua sắm thiết bị chưa dùng được? Liệt kê các mục còn thiếu và nơi cần điền từng mục. | Agent trực tuyến kiểm tra phiên bản trên môi trường hiện tại; agent cục bộ kiểm tra tệp trong kho mã nguồn. Nếu thiếu người xử lý, xem [Người xử lý trên nhiều môi trường](config.md#kiểm-soát-phiên-bản). |

## Cấu hình phê duyệt bằng Agent trực tuyến

<span class="edition-badge professional" title="Có sẵn trên phiên bản Professional và Enterprise">Professional+</span>

Agent trực tuyến có ba điểm truy cập trong giao diện quản trị:

- **Tạo quy trình mới**: nhấn **Describe it to the Agent** trên tab Flows của trang quản lý phê duyệt.
- **Sửa quy trình hiện có**: nhấn **Ask Agent** trong trình thiết kế; agent tự động nhận diện quy trình và phiên bản đang mở.
- **Hoàn thiện trường dữ liệu**: nhấn **Complete with Agent** trong mục Form fields để tự điền nhãn đa ngôn ngữ, văn bản tùy chọn và kiểu hiển thị cho các trường sẵn có.

![Yêu cầu agent trực tuyến trong trang quản lý phê duyệt tạo quy trình mua sắm thiết bị; khung trao đổi liệt kê rõ những gì agent làm được và không làm được](https://static-docs.nocobase.com/v3/manual/foundation/approvals/agent-create-request-20261225.webp)

Sau khi hoàn thành thay đổi, agent sẽ báo cáo những mục đã cập nhật, kết quả kiểm tra và cách các bộ dữ liệu mẫu tiêu biểu đi qua luồng. Khi một lượt chỉnh sửa các tệp trong gói phê duyệt, thẻ **Changes this turn** sẽ xuất hiện ngay bên dưới phản hồi (liệt kê tệp đã sửa kèm số dòng thêm/xóa, lưu trong 30 ngày); nhấn vào bất kỳ tệp nào để mở hộp thoại **View changes** hợp nhất riêng cho lượt đó, kèm công tắc chuyển sang xem toàn bộ thay đổi so với phiên bản đang chạy:

![Phản hồi của agent gồm kết quả kiểm thử, các thiết lập mặc định có thể điều chỉnh và những bước cần con người tiếp nhận](https://static-docs.nocobase.com/v3/manual/foundation/approvals/agent-reply-20261225.webp)

Tiếp theo, rà soát kết quả trong trình thiết kế qua ba bước (lấy ví dụ bản nháp V2 của quy trình thanh toán chi phí):

1. **Kiểm tra phiên bản và luồng**: xác nhận số phiên bản khớp với phản hồi của agent (①), điều kiện và mốc số tiền đúng yêu cầu (②), đồng thời xem lại từng bước được đánh dấu `Changed` (③); nhấn vào huy hiệu thay đổi hoặc **More actions › View changes** trên thanh tiêu đề để kiểm tra đầy đủ các thay đổi có cấu trúc, diff mã nguồn và toàn bộ tệp.

   ![Bản nháp V2 trong trình thiết kế với các vị trí số phiên bản, điều kiện số tiền và bước tài chính đồng duyệt được đánh dấu](https://static-docs.nocobase.com/v3/manual/foundation/approvals/agent-review-version-20261226.webp)

2. **Kiểm tra kết quả kiểm thử**: mở **More actions › Test results**, nhấn **Run tests** và xác nhận không có ca nào lỗi (①) và mọi quy tắc đều được bao phủ (②).

   ![Hộp thoại kết quả kiểm thử đánh dấu số ca đạt và danh sách các ca kiểm thử](https://static-docs.nocobase.com/v3/manual/foundation/approvals/agent-review-tests-20261226.webp)

3. **Kiểm tra tóm tắt thay đổi và kích hoạt**: người có quyền "Publish approval flows" nhấn **Use this version** rồi rà soát các rủi ro (bao gồm tham chiếu luồng con và phạm vi truy cập dữ liệu mới thêm), trạng thái kiểm thử cùng tóm tắt thay đổi ngắn gọn trước khi xác nhận — nhấn **View all changes** bất cứ khi nào cần kiểm tra từng tệp.

   ![Hộp thoại xác nhận trước khi dùng V2, hiển thị cảnh báo tham chiếu luồng con, trạng thái kiểm thử, tóm tắt thay đổi và nút View all changes](https://static-docs.nocobase.com/v3/manual/foundation/approvals/use-version-20261231.webp)

Nếu mọi thứ đều chính xác, xác nhận để kích hoạt; nếu chưa ổn, hủy bỏ và tiếp tục yêu cầu agent tinh chỉnh.

<span id="online-agent-permissions-and-limits"></span>

### Quyền hạn và giới hạn của agent trực tuyến

<span class="edition-badge professional" title="Có sẵn trên phiên bản Professional và Enterprise">Professional+</span>

Agent trực tuyến hành động thay bạn và không bao giờ vượt quá quyền của chính bạn. Ngoài quyền trên tài khoản của bạn, quản trị viên cần chọn **Custom scope** trong mục **Action permissions** của agent và cấp các quyền tương ứng:

| Thao tác mong muốn | Quyền cần chọn |
| --- | --- |
| Xem quy trình phê duyệt và phiên bản | View approval flows |
| Xem yêu cầu của người khác | View all approvals |
| Tạo và chỉnh sửa luồng (không chứa mã) | View approval flows, Manage approval flows |
| Viết hook sự kiện và mã trang bước tùy chỉnh | View approval flows, Manage approval flows, Edit approval code |
| Chỉ điều chỉnh người xử lý cho môi trường hiện tại | View approval flows, Configure approval participants |

> [!NOTE]
> Với tùy chọn "Follow current user (business operations only)", agent hoàn toàn không có quyền quản lý phê duyệt và thậm chí không xem được các quy trình. Quyền "Edit approval code" cho phép viết hook sự kiện có quyền truy cập cơ sở dữ liệu cấp hệ thống, còn "Publish approval flows" kiểm soát việc kích hoạt phiên bản và bật quy trình — cả hai đều là quyền rủi ro cao và chỉ nên cấp cho quản trị viên hệ thống.

Agent được kiểm tra quyền giống như người dùng. Chẳng hạn, khi có "View all approvals", agent xem được yêu cầu do người khác gửi. Các lệnh cần xác nhận phải do con người hoàn tất; agent trực tuyến không chạy được dù có quyền, mà chỉ hướng dẫn tới trang tương ứng:

- Sử dụng một phiên bản, hoặc bật và tắt quy trình phê duyệt (kể cả khi đã có quyền "Publish approval flows").
- Nhập quy trình phê duyệt, hoặc xóa quy trình hay phiên bản.
- Chấm dứt yêu cầu, thực hiện bàn giao tác vụ, khắc phục sự cố luồng con hoặc thử lại đồng bộ ngoài.

Việc chỉnh sửa trực tuyến còn có các giới hạn sau:

- Khi chỉnh sửa phiên bản đang chạy, agent sẽ sao chép thành một phiên bản ứng viên mới thay vì sửa trực tiếp phiên bản đang hoạt động.
- Phiên bản đã từng phát sinh yêu cầu không thể chỉnh sửa; hãy sao chép rồi sửa trên bản sao.
- Không đọc hoặc tạo được hình ảnh và các tệp nhị phân tương tự.
- Các phiên mới mặc định tối đa 200 bước model cho mỗi lượt (cấu hình qua `approvals.agentMaxSteps`), và mỗi lệnh chạy tối đa 10 giây; hãy tách các thay đổi lớn thành nhiều lượt yêu cầu nhỏ.

## Hỗ trợ xử lý việc chờ duyệt bằng Agent

<span class="edition-badge professional" title="Có trên phiên bản Professional và Enterprise">Professional+</span>

Business Agent có thể hỗ trợ người duyệt và quản trị viên trong công việc chờ xử lý, trong khi quyết định cuối cùng luôn do con người thực hiện:

- **Rà soát trước và soạn nháp nhận xét**: trong ứng dụng nghiệp vụ có cấu hình Agent hỗ trợ phê duyệt, Agent đối chiếu yêu cầu với tiêu chí chính sách, chỉ ra rủi ro và soạn nháp ý kiến đề xuất cho người duyệt.
- **Kiểm tra chỉ đọc và xem trước bàn giao**: Agent được cấp quyền có thể xem yêu cầu, tra cứu nhân sự, kiểm tra trạng thái phiên bản ứng viên và xem trước phạm vi bàn giao công việc.
- **Quyết định cuối cùng chỉ dành cho con người**: phê duyệt, từ chối, trả về, kích hoạt phiên bản, nhập/xóa quy trình và thực thi bàn giao công việc luôn yêu cầu con người xác nhận.
