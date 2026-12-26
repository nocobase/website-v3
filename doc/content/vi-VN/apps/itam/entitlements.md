---
title: "Phần mềm và bản quyền phần mềm"
description: "Quản lý sản phẩm phần mềm và bản quyền phần mềm trong NocoITAM: bản quyền vĩnh viễn và gói đăng ký, gán suất bản quyền cho nhân sự hoặc thiết bị, theo dõi ngày gia hạn và hết hạn bảo trì, đồng thời kiểm tra tình trạng cấp vượt số suất hoặc suất bản quyền nhàn rỗi."
---

Bản quyền phần mềm là quyền sử dụng một sản phẩm phần mềm mà tổ chức đã mua. Có hai loại:

- **Perpetual**: mua đứt một lần. Bản thân giấy phép không bao giờ hết hạn; chỉ có gói bảo trì hết hạn.
- **Subscription**: trả phí theo tháng, quý hoặc năm, tự động gia hạn hoặc kết thúc vào ngày gia hạn. Các giấy phép có thời hạn cố định cũng được ghi nhận dưới dạng gói đăng ký.

Cả hai loại đều được quản lý chung trong danh sách **Entitlements**; giấy phép vĩnh viễn và gói đăng ký không tách thành hai bộ bản ghi riêng biệt.

## Sản phẩm phần mềm

Sản phẩm phần mềm ghi nhận loại phần mềm bạn đã mua. Danh sách sản phẩm nằm trong **Reference data › Software products**, gồm tên, danh mục, nhà sản xuất và hình thức triển khai (tại chỗ, SaaS hoặc cả hai). Khi tạo mới, bạn chỉ cần nhập tên nhà cung cấp và tên sản phẩm, chẳng hạn "Figma Professional", AI sẽ điền sẵn các thông tin còn lại để bạn kiểm tra và lưu; xem [Dữ liệu tham chiếu](master-data.md).

Một sản phẩm phần mềm có thể có nhiều bản quyền phần mềm khác nhau, chẳng hạn hai đợt mua ở hai năm khác nhau, hoặc các gói đăng ký riêng cho hai phòng ban. Danh mục và nhà sản xuất của bản quyền tự động lấy theo sản phẩm phần mềm mà không cần nhập lại. Tab **Entitlements** trên trang sản phẩm phần mềm liệt kê toàn bộ bản quyền thuộc sản phẩm đó.

## Bản quyền phần mềm và suất bản quyền

Khi tạo mới một bản quyền phần mềm, hãy chọn sản phẩm phần mềm và loại bản quyền, sau đó chọn **Licensing model**:

| Mô hình cấp phép | Đối tượng nhận suất bản quyền | Có đếm số suất không |
| --- | --- | --- |
| **Per user** | Nhân sự | Có |
| **Per device** | Thiết bị | Có |
| **Site license** | Không gán riêng | Không |
| **Free** | Không gán riêng | Không |

**Total seats** được nhập khi tạo bản quyền và sau đó không thể chỉnh sửa trực tiếp. Giá trị này chỉ thay đổi theo hai cách:

- Khi một đơn mua hàng được [nhận hàng](purchases.md#receiving), các suất bản quyền mới mua sẽ được cộng vào bản quyền sẵn có hoặc tạo bản quyền mới.
- Với các thay đổi ngoài quy trình mua sắm, dùng **Adjust seats**: nhập số suất tăng hoặc giảm cùng lý do, và thay đổi sẽ được lưu vào lịch sử. Số suất đang được gán là giới hạn dưới; hãy thu hồi suất bản quyền trước khi giảm xuống thấp hơn mức này.

Trên tab **Seats** của bản quyền, chọn **Assign seat** rồi chọn nhân sự hoặc thiết bị tùy theo mô hình cấp phép. Suất của gói đăng ký còn có thể ghi nhận thêm tài khoản; bạn có thể điền nhân sự, tài khoản hoặc cả hai. Mỗi suất có thể có khóa bản quyền riêng; nếu để trống, suất sẽ dùng **Shared key** của bản quyền. Khóa bản quyền mặc định được ẩn; chọn **Show key** khi cần xem. Khi không còn dùng đến một suất bản quyền, chọn **Reclaim** để thu hồi.

Khi người giữ suất bản quyền nghỉ việc, suất của họ sẽ được đánh dấu "Left" trên tab **Seats**, và trang bản quyền sẽ gợi ý bạn thu hồi toàn bộ các suất đó. Bạn cũng có thể thu hồi cùng lúc với các tài sản khác của họ trong mục **In their name** trên trang hồ sơ nhân sự; xem [Nghỉ việc và bàn giao](people.md#offboarding-and-handover).

## Gói đăng ký và gia hạn

Chi phí của gói đăng ký được xác định từ **Billing**, **Billing cycle** và **Unit price**:

- **Per seat**: đơn giá là giá của một suất bản quyền trong một chu kỳ.
- **Flat fee**: đơn giá là tổng chi phí cho toàn bộ chu kỳ. Các gói đăng ký dạng Site license và Free đều tính theo phí cố định (flat fee).

Từ các thông số này, hệ thống tính ra **Annualised cost**, dựa trên tổng số suất đã mua chứ không phải số suất đang gán.

**Renewal date** là ngày kết thúc chu kỳ hiện tại, và tùy chọn **Auto-renews** quyết định điều gì sẽ xảy ra vào ngày đó:

- Khi bật, nhà cung cấp sẽ tự động trừ phí vào ngày gia hạn, và sau khi qua ngày đó hệ thống sẽ tự đẩy lịch gia hạn sang chu kỳ kế tiếp.
- Khi tắt, gói đăng ký kết thúc vào ngày gia hạn. Nếu sau ngày kết thúc vẫn còn người giữ suất bản quyền, hệ thống sẽ hiển thị cảnh báo "Subscriptions ended but still holding seats".

Mục **Needs attention** trên [Bảng điều khiển](workbench-and-reports.md#needs-attention) cảnh báo trước ba loại hết hạn khác nhau, mỗi loại cần một cách xử lý riêng:

| Lời nhắc | Việc cần làm |
| --- | --- |
| **Subscriptions auto-renewing within N days** | Hệ thống nhà cung cấp sẽ tự động tính phí. Nếu không muốn gia hạn, hãy hủy ngay. Các gói gia hạn hằng tháng không nằm trong cảnh báo này |
| **Subscriptions ending within N days** | Tự động gia hạn đang tắt nên gói sẽ dừng vào ngày đó. Nếu muốn tiếp tục sử dụng, hãy gia hạn ngay |
| **Perpetual maintenance ending within N days** | Bản thân giấy phép không hết hạn; phần dừng lại là dịch vụ hỗ trợ và cập nhật |

Trước mỗi kỳ gia hạn, thẻ nhắc nhở còn hiển thị số suất đang sử dụng và số suất vẫn đang đứng tên người nghỉ việc để bạn quyết định cần gia hạn bao nhiêu suất. Số ngày cảnh báo trước được cấu hình trong [ngưỡng nhắc nhở](settings.md#reminder-thresholds).

## Kiểm tra tuân thủ

Mỗi lần một suất bản quyền được gán hoặc thu hồi, hệ thống sẽ tính lại trạng thái **Compliance** của bản quyền đó:

| Trạng thái | Ý nghĩa |
| --- | --- |
| **Compliant** | Số suất đã gán không vượt quá số suất sở hữu và số suất trống không quá cao |
| **Over-allocated** | Số suất đã gán vượt quá số suất sở hữu |
| **Idle** | Tỷ lệ suất chưa gán trên tổng số suất vượt quá ngưỡng (**Idle seat ratio**) |

Những bản quyền không đếm suất (Site license, Free) luôn ở trạng thái tuân thủ. Các bản quyền bị cấp vượt số suất và các gói đăng ký có quá nhiều suất nhàn rỗi sẽ xuất hiện trong **Needs attention**; báo cáo **Software compliance** trong [Báo cáo](workbench-and-reports.md#reports) liệt kê tổng số suất và số suất đã gán của từng bản quyền, kèm danh sách các bản quyền bị cấp vượt hoặc nhàn rỗi.

Kiểm tra tuân thủ chỉ đối chiếu giữa số suất đã mua và số suất đã gán. NocoITAM không quét phần mềm cài trên thiết bị và không đo lường mức độ sử dụng thực tế của từng suất bản quyền.
