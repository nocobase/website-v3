---
title: Bắt đầu nhanh
description: Xây dựng quy trình duyệt thanh toán chi phí bằng Community. Mô tả cho agent, bật quy trình, rồi gửi và duyệt thử một yêu cầu. Cài thêm Pro khi cần.
---

Hướng dẫn này giúp bạn dựng một quy trình duyệt thanh toán chi phí hoàn chỉnh bằng Community, từ lúc tạo và kích hoạt cho đến khi duyệt xong một yêu cầu. Trước khi bắt đầu, hãy chuẩn bị:

- Một ứng dụng NocoBase 3 cùng thư mục mã nguồn, kèm một agent làm việc được trong thư mục đó (chẳng hạn Claude Code hoặc Codex).
- Các tài khoản trong ứng dụng: quản trị viên, nhân viên, quản lý, kế toán duyệt chi và nhân viên công nợ phải trả.

Kết quả sẽ khớp với ứng dụng mẫu [approvals-expense-claim](https://github.com/nocobase/docs-examples-v3/tree/3123e46257239b0e93dac66ae5ea7091bddb4d24/apps/approvals-expense-claim) để bạn đối chiếu trong quá trình thực hiện.

## Mô tả nhu cầu cho agent

Tại thư mục mã nguồn của ứng dụng, gửi yêu cầu sau cho agent (thay tên đăng nhập bằng các tài khoản có sẵn trong ứng dụng của bạn):

```prompt
Tạo một quy trình duyệt thanh toán chi phí. Nhân viên điền tiêu đề, loại chi phí (công tác, ăn uống hoặc văn phòng phẩm), số tiền bằng USD, ngày phát sinh và mô tả. Quản lý phê duyệt trước. Nếu số tiền trên 1.000 USD thì chuyển tiếp cho bộ phận tài chính phê duyệt. Sau khi được duyệt, gửi bản sao cho kế toán công nợ. Quản lý là mike, tài chính là fiona và kế toán công nợ là carol.
```

Agent sẽ bật plugin Approvals, tạo quy trình phê duyệt, chạy kiểm tra và kiểm thử, rồi trả về:

- tên quy trình phê duyệt cùng kết quả kiểm tra và kiểm thử;
- các chi tiết chưa nêu trong prompt đã được điền theo thông lệ phổ biến;
- các quyết định vẫn cần con người xác nhận, chẳng hạn người xử lý cho từng bước.

Cuối cùng, yêu cầu agent khởi động lại ứng dụng để quy trình phê duyệt mới xuất hiện trong phần quản lý phê duyệt.

Nếu chỉ muốn bật riêng plugin, bạn có thể nhắn "Bật giúp tôi plugin Approvals". Nếu muốn tự chạy lệnh thủ công, xem [Cài đặt và đăng ký thủ công](../../../core/using-plugins/approvals/index.md).

## Bật quy trình phê duyệt

Phiên bản V1 của một quy trình mới đã tự động là phiên bản hiện tại, nhưng quy trình chưa được bật nên người khác chưa thể tạo yêu cầu:

1. Đăng nhập bằng tài khoản quản trị viên, mở **System settings › Approvals**; trên tab Flows, mở quy trình phê duyệt vừa tạo (trong ví dụ là Expense claim).
2. Kiểm tra lại các trường dữ liệu, luồng xử lý và người xử lý.
3. Nhấn **Enable** trên thanh tiêu đề.

![Tab Flows trong phần quản lý phê duyệt, liệt kê danh mục, phiên bản hiện tại và trạng thái của từng quy trình](https://static-docs.nocobase.com/v3/manual/foundation/approvals/admin-flows-20261225.webp)

## Hoàn tất một yêu cầu

1. Đăng nhập bằng tài khoản nhân viên, mở **Approvals** trên menu chính, nhấn **Start an approval** và chọn quy trình duyệt thanh toán chi phí.
2. Điền biểu mẫu, kiểm tra các bước và người xử lý hiển thị bên phải, rồi nhấn **Submit**.

   ![Biểu mẫu tạo yêu cầu thanh toán chi phí, hiển thị các bước được đánh số tương ứng với số tiền hiện tại ở bên phải](https://static-docs.nocobase.com/v3/manual/foundation/approvals/start-form-20261225.webp)

3. Đăng nhập bằng tài khoản quản lý, mở yêu cầu trong **Waiting for me**, nhập nhận xét và nhấn **Approve**.
4. Nếu số tiền trên 1.000 USD, đăng nhập tài khoản tài chính và phê duyệt thêm một bước nữa.
5. Quay lại tài khoản nhân viên, mục **Started by me** sẽ hiển thị yêu cầu đã được phê duyệt. Kế toán công nợ có thể xem yêu cầu này trong **Copied to me**.

Tiếp theo, bạn có thể [thiết kế luồng cùng agent](design-with-agent.md) cho các tình huống nghiệp vụ thực tế, hoặc tìm hiểu cách [bàn giao phê duyệt sang các môi trường khác bằng Git](versions.md#git-delivery).

<span id="install-pro-optional"></span>
## Cài đặt Pro (tùy chọn)

<span class="edition-badge professional" title="Có sẵn trên phiên bản Professional và Enterprise">Professional+</span>

Cài thêm Pro khi bạn cần trình thiết kế trực quan, agent trực tuyến, chuyển tiếp, ủy quyền hoặc in ấn. Hãy chuẩn bị:

- giấy phép thương mại của NocoBase;
- [cấu hình registry gói thương mại](../../operations/upgrade.md#chuyển-sang-bản-professional-hoặc-enterprise) trên máy nơi agent hoạt động. Quản trị viên nên tự cấu hình token trực tiếp và không bao giờ gửi token cho agent.

Sau đó, nhắn cho agent:

```prompt
Cài đặt giúp tôi plugin Pro Approvals.
```

Sau khi ứng dụng khởi động lại, khi nút **New approval** xuất hiện trong **System settings › Approvals** nghĩa là Pro đã hoạt động. Các quy trình phê duyệt và yêu cầu hiện có đều được giữ nguyên.

### Mô phỏng gửi yêu cầu trong trình thiết kế

Tiếp tục với quy trình thanh toán chi phí vừa tạo để thử trình thiết kế trực quan và chế độ chạy mô phỏng của Pro:

1. Mở quy trình thanh toán chi phí trong **System settings › Approvals** để vào trình thiết kế luồng, kiểm tra bước quản lý duyệt và nhánh tài chính theo số tiền.

   ![Sơ đồ trên tab Flow design: bước quản lý duyệt và bước tài chính duyệt theo số tiền, kèm thiết lập nút bắt đầu ở bên phải](https://static-docs.nocobase.com/v3/manual/foundation/approvals/designer-flow-20261225.webp)

2. Nhấn **Simulate** trên thanh tiêu đề, chọn tài khoản nhân viên làm người gửi và nhập số tiền `1500`. Xác nhận đường đi bên phải đi qua cả bước quản lý lẫn tài chính. Đổi số tiền thành `800` và xác nhận yêu cầu chỉ đi qua quản lý. Chạy mô phỏng không tạo ra yêu cầu thật.

   ![Mô phỏng gửi yêu cầu: sau khi nhập dữ liệu, hệ thống hiển thị các bước và người xử lý mà yêu cầu sẽ đi qua](https://static-docs.nocobase.com/v3/manual/foundation/approvals/approvals-sim-20261225.webp)

### Bổ sung tính năng Pro bằng agent trực tuyến

Agent trực tuyến cần một model chat. Trước tiên, hãy [thêm dịch vụ và bật một model chat](../models.md#setup-and-operational-essentials) trong **System settings › AI › Model services**. Mặc định, một agent mới chưa có quyền quản lý phê duyệt, nên quản trị viên cần mở agent đó trong **System settings › AI › Agents**, chọn **Custom scope** ở mục **Action permissions**, rồi tick "View approval flows" và "Manage approval flows"; xem thêm [Quyền hạn và giới hạn của agent trực tuyến](design-with-agent.md#online-agent-permissions-and-limits). Sau đó, bạn có thể dùng agent trực tuyến ngay trên trình duyệt để bổ sung tính năng Pro cho quy trình hiện có:

1. Trong trình thiết kế quy trình thanh toán chi phí, nhấn **Ask Agent** và gửi:

   ```prompt
   Đổi ngưỡng tài chính phê duyệt lên 1.500 USD và cho phép bộ phận tài chính thêm người ký trong lúc duyệt.
   ```

2. Vì V1 đã có yêu cầu, agent trực tuyến sẽ sao chép thành bản nháp V2 và chạy kiểm thử. Trong trình thiết kế, kiểm tra lại số phiên bản, điều kiện số tiền mới và bước tài chính có nhãn `Changed`.

   ![Bản nháp V2 trong trình thiết kế với số phiên bản, điều kiện số tiền và bước tài chính duyệt được đánh dấu](https://static-docs.nocobase.com/v3/manual/foundation/approvals/agent-review-version-20261226.webp)

3. Xem kết quả kiểm thử và nhấn **Use this version** để kích hoạt V2. Khi bộ phận tài chính mở một tác vụ chờ xử lý trong trung tâm phê duyệt, các thao tác của Pro như **Transfer** và **Add signer** sẽ có sẵn trong menu **More** trên thẻ tác vụ.

   ![Thẻ tác vụ bản Pro trong trung tâm phê duyệt hai khung: menu More cung cấp Transfer, còn thao tác tùy chỉnh hoặc Add signer sẽ hiển thị khi được bật cho bước đó](https://static-docs.nocobase.com/v3/manual/foundation/approvals/task-more-menu-20261225.webp)

## Bước tiếp theo

- Thiết kế và điều chỉnh quy trình phê duyệt bằng Agent cục bộ hoặc trực tuyến: [Thiết kế cùng Agent](design-with-agent.md)
- Cấu hình biểu mẫu, điều kiện, người xử lý và thông báo từng nút một cách trực quan: [Trình thiết kế luồng](designer.md)
- Gửi yêu cầu, xử lý việc cần duyệt và in biểu mẫu trong vận hành hằng ngày: [Trung tâm phê duyệt](center.md)
