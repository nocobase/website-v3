---
title: Phiên bản và phát hành
description: Tìm hiểu phiên bản phê duyệt là gì, cách bật quy trình, kiểm chứng trước khi đưa vào vận hành, chuyển đổi, rollback và xóa phiên bản, bàn giao bằng Git qua các môi trường và đồng bộ thay đổi trực tuyến.
---

NocoBase 3 đóng gói toàn bộ trường biểu mẫu, phân quyền nút, sơ đồ luồng, quy tắc người xử lý, ghi đè thông báo và hook dữ liệu nghiệp vụ của mỗi quy trình phê duyệt thành một phiên bản độc lập.

Khi chỉnh sửa quy trình, thay đổi sẽ đi vào một phiên bản mới mà không ảnh hưởng đến phiên bản đang chạy; quản trị viên rà soát rồi chủ động kích hoạt. Các yêu cầu đã gửi vẫn chạy hết theo phiên bản ban đầu.

<span id="version-states"></span>
## Trạng thái phiên bản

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
## Bật quy trình phê duyệt

**Enable** quyết định liệu quy trình có cho phép tạo yêu cầu hay không. **Use this version** quyết định yêu cầu mới sẽ chạy theo phiên bản nào. Hai thao tác này được kiểm soát tách biệt.

- Với quy trình mới tạo, V1 mặc định đã là phiên bản hiện hành. Hãy rà soát lại rồi nhấn **Enable** trên thanh tiêu đề để mọi người có thể bắt đầu gửi yêu cầu. Trên Pro, bạn có thể làm cả hai cùng lúc bằng cách tích chọn **Also enable this approval flow** khi xác nhận dùng V1.
- Tắt quy trình chỉ ngừng nhận yêu cầu mới; các yêu cầu đang chạy vẫn tiếp tục cho đến khi kết thúc.

![Hộp thoại xác nhận trên bản Pro khi dùng V1 lần đầu, với tùy chọn Also enable this approval flow được chọn](https://static-docs.nocobase.com/v3/manual/foundation/approvals/enable-version-20261225.webp)

## Kiểm chứng trước khi đưa vào vận hành

Trước khi kích hoạt phiên bản mới, hãy xác nhận phiên bản đó hoạt động đúng yêu cầu:

- **Community**: yêu cầu agent cục bộ kiểm tra quy trình và chạy kiểm thử tự động, sau đó rà soát bản diff và kết quả kiểm thử mà agent báo cáo.
- **Pro**: thực hiện ba bước sau ngay trong trình thiết kế.

1. **Mô phỏng**: nhập các bộ dữ liệu tiêu biểu để kiểm tra yêu cầu đi qua bước nào và ai xử lý. Thao tác này không tạo yêu cầu thật.
2. **Chạy kiểm thử**: mở **More actions › Test results**, nhấn **Run tests** và đảm bảo không có ca nào lỗi.
3. **So sánh**: trong **Version history**, nhấn **Compare with current** bên cạnh phiên bản mới để rà soát các thay đổi về luồng, người xử lý và phạm vi truy cập dữ liệu.

![So sánh V2 với V1: liệt kê thay đổi theo nút, thiết lập, nội dung văn bản và tệp](https://static-docs.nocobase.com/v3/manual/foundation/approvals/compare-versions-20261225.webp)

Khi mọi thứ đều ổn, nhấn **Use this version**.

<span id="switch-and-roll-back"></span>
## Chuyển đổi và rollback phiên bản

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

## Xóa phiên bản

- Bạn có thể xóa các phiên bản ứng viên chưa từng được dùng, nhưng không thể xóa phiên bản hiện hành hoặc phiên bản đã phát sinh yêu cầu.
- Xóa một phiên bản ứng viên được đưa lên qua triển khai đồng nghĩa với việc hủy bỏ bản bàn giao đó; khởi động lại ứng dụng cũng không làm nó xuất hiện lại. Muốn lấy lại, hãy nhờ agent thực hiện thay đổi và phát hành lại.
- Bạn cũng có thể xóa toàn bộ quy trình phê duyệt nếu chưa có yêu cầu nào. Nếu tệp quy trình vẫn còn trong kho mã nguồn, lần khởi động kế tiếp hệ thống sẽ nhập lại, vì vậy hãy yêu cầu agent xóa cả trong kho mã nguồn.

<span id="git-delivery"></span>
## Bàn giao bằng Git

Các quy trình phê duyệt nằm chung kho mã nguồn với phần còn lại của ứng dụng và được phát hành cùng ứng dụng. Cả hai phiên bản đều vận hành theo chu trình sau:

1. **Chỉnh sửa**: agent cục bộ cập nhật quy trình, sau đó chạy kiểm tra và kiểm thử.
2. **Merge**: rà soát bản diff và kết quả kiểm thử, rồi commit và merge.
3. **Triển khai**: khi ứng dụng khởi động, quy trình có thay đổi sẽ trở thành một phiên bản ứng viên, còn quy trình hoàn toàn mới sẽ trở thành V1.
4. **Kích hoạt**: con người rà soát trên môi trường đích rồi kích hoạt phiên bản ứng viên hoặc bật quy trình mới.

Quá trình bàn giao tuân theo ba nguyên tắc:

- **Mọi bản đưa lên đều ở dạng ứng viên**: triển khai chỉ tạo phiên bản ứng viên và không bao giờ tự đổi phiên bản đang chạy. Quy trình không thay đổi sẽ không tạo phiên bản mới.
- **Người xử lý tách riêng theo từng môi trường**: luồng được phát hành kèm code, còn người xử lý được thiết lập riêng tại từng môi trường.
- **Đồng bộ thay đổi trực tuyến về trước**: nếu quy trình từng được sửa trực tiếp trong trình thiết kế, hãy đồng bộ về kho mã nguồn trước đợt phát hành kế tiếp.

Về câu lệnh và quy tắc nhập dữ liệu, xem [Build và nhập cùng ứng dụng](../../../core/using-plugins/approvals/cli.md).

### Xem lịch sử bàn giao

<span class="edition-badge professional" title="Có sẵn trên phiên bản Professional và Enterprise">Professional+</span>

Mở rộng mục **Git deliveries** trong **Version history** để xem thời gian, commit và phiên bản sinh ra ở mỗi lần triển khai. Nếu một đợt triển khai không tạo phiên bản mới, hệ thống sẽ ghi rõ lý do.

![Lịch sử phiên bản với mục Git deliveries đang mở: các phiên bản ứng viên được nhập ở trên, V3 đang chờ sử dụng và V2 đang hoạt động ở dưới](https://static-docs.nocobase.com/v3/manual/foundation/approvals/git-deliveries-20261225.webp)

<span id="handlers-in-several-environments"></span>
### Người xử lý trên nhiều môi trường

Luồng xử lý đi theo mã nguồn ứng dụng, còn người xử lý được chọn riêng ở từng môi trường. Ví dụ: môi trường kiểm thử dùng tài khoản thử nghiệm để duyệt, còn production dùng đúng quản lý thật.

- **Ưu tiên dùng vai trò**: khi nhân sự gia nhập hoặc chuyển vị trí, bạn chỉ cần cập nhật thành viên của vai trò mà không phải đụng vào luồng.
- **Khi bắt buộc chỉ định đích danh**: trên Pro, người có quyền "Configure approval participants" chọn trực tiếp trong trình thiết kế của môi trường đó. Trên Community, xem [Người xử lý trên nhiều môi trường](../../../core/using-plugins/approvals/files.md).
- **Không đưa người thật vào kho mã nguồn**: chỉ lưu tài khoản kiểm thử trong kho mã nguồn.

Phiên bản bị thiếu người xử lý sẽ không thể kích hoạt. Sau khi triển khai, hãy nhờ agent trực tuyến (Pro) hoặc agent cục bộ [kết nối với CLI ứng dụng](../cli-and-mcp.md) kiểm tra trên môi trường đích:

```prompt
Kiểm tra phiên bản ứng viên của quy trình duyệt mua sắm thiết bị. Có bước nào bị thiếu người xử lý, gán nhầm người hay trỏ vào tài khoản đã bị vô hiệu hóa không? Chỉ kiểm tra, đừng chỉnh sửa gì và liệt kê những mục tôi cần xử lý.
```

Những người đã được chọn trực tuyến sẽ được giữ nguyên; bản phát hành mới chỉ điền vào các bước còn trống. Về định dạng tệp, xem [Tệp cấu hình người xử lý](../../../core/using-plugins/approvals/files.md).

### Đồng bộ thay đổi trực tuyến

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

Agent sẽ dùng lệnh `pull` để kéo phiên bản về kho mã nguồn. Ở chiều ngược lại, lệnh `push` ghi thay đổi từ kho mã nguồn vào cơ sở dữ liệu phát triển cục bộ. Nếu cả hai bên đều có thay đổi, agent sẽ liệt kê xung đột để lập trình viên quyết định giữ phần nào. Về chi tiết lệnh, xem [Đồng bộ tệp cục bộ với một phiên bản](../../../core/using-plugins/approvals/cli.md).

## Tài liệu liên quan

- Chỉnh sửa bản nháp, mô phỏng gửi đơn và cập nhật người xử lý trong trình thiết kế: [Trình thiết kế luồng](designer.md)
- Quản lý quyền phê duyệt, theo dõi đơn đang chạy và bàn giao việc chờ duyệt: [Quản lý phê duyệt](manage.md)
- Giải đáp thắc mắc thường gặp về phiên bản ứng viên, thiếu người xử lý và quy tắc kích hoạt: [Câu hỏi thường gặp](faq.md)
