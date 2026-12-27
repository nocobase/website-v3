---
title: "Email"
description: "Kết nối hộp thư của bạn với NocoCRM, xem toàn bộ email trao đổi với từng khách hàng ngay trên bản ghi tương ứng và gửi email — bao gồm cả bản nháp do AI soạn."
---

Mỗi người dùng tự kết nối hộp thư cá nhân của mình. Sau khi kết nối, NocoCRM hiển thị các email bạn trao đổi với khách hàng ngay trên trang khách hàng tiềm năng, liên hệ, công ty hoặc cơ hội tương ứng, đồng thời các agent cũng đọc những email này khi thực hiện theo dõi.

## Kết nối hộp thư của bạn

Trước khi người dùng có thể kết nối hộp thư, quản trị viên cần chọn **Add Provider** trên thẻ **Providers** tại **System settings › Mailboxes**, sau đó nhập thông số máy chủ IMAP/SMTP của dịch vụ email hoặc thiết lập đăng nhập bằng tài khoản Google hay Microsoft. Với đăng nhập qua Google hoặc Microsoft, cần đăng ký trước một OAuth client với Google hoặc Microsoft, trong đó redirect URL là địa chỉ ứng dụng nối thêm `/mail/oauth/callback`, ví dụ `https://crm.example.com/main/mail/oauth/callback`.

Các bước kết nối:

1. Mở **Communication › Mailboxes** và chọn **Mail settings** ở bên trái.
2. Chọn **Connect account**, chọn mốc thời gian bắt đầu nhập email, sau đó chọn **Account type**.
3. Đăng nhập bằng tài khoản Google hoặc Microsoft của bạn; nếu dùng IMAP/SMTP, nhập địa chỉ email và mật khẩu. Nhiều nhà cung cấp dịch vụ email yêu cầu dùng mật khẩu ứng dụng (app password) ở bước này.
4. Sau khi kết nối, chọn các thư mục cần đồng bộ.

Thông tin đăng nhập của bạn chỉ được lưu trên máy chủ. Hộp thư tự động đồng bộ mỗi phút một lần.

## Trang hộp thư

**Communication › Mailboxes** là một hộp thư hoàn chỉnh với đầy đủ thư mục, tìm kiếm, bản nháp, chữ ký, mẫu email và nhãn phân loại. Con số hiển thị bên cạnh mục này trên menu là số lượng email chưa đọc của bạn.

![Trang hộp thư hiển thị hộp thư đến của một tài khoản đã kết nối](https://static-docs.nocobase.com/v3/apps/crm/mail.webp)

## Email trên bản ghi

Thẻ **Mail** trên trang khách hàng tiềm năng, liên hệ, công ty hoặc cơ hội liệt kê các email bạn đã trao đổi với những người liên quan:

- khách hàng tiềm năng hoặc liên hệ: email trao đổi với địa chỉ email của người đó;
- công ty: email trao đổi với các liên hệ của công ty, cùng email với các địa chỉ thuộc tên miền website của công ty (ngoại trừ tên miền của các dịch vụ email công cộng);
- cơ hội: email trao đổi với các liên hệ thuộc cơ hội; nếu cơ hội chưa có liên hệ nào thì hiển thị email với các liên hệ của công ty tương ứng.

![Thẻ Mail của một cơ hội hiển thị các email trao đổi với các liên hệ của cơ hội đó](https://static-docs.nocobase.com/v3/apps/crm/deal-mail.webp)

Bên dưới danh sách email của bạn, thẻ này còn liệt kê tóm tắt các email liên quan đến bản ghi nằm trong hộp thư của đồng nghiệp: chỉ chủ sở hữu hộp thư đó mới có thể mở xem toàn văn. Các cuộc trao đổi cũng hiển thị trên dòng thời gian của bản ghi, và mỗi lượt trao đổi email đều được tính là một lần liên hệ với khách hàng.

Mở một thư để đọc toàn bộ chuỗi hội thoại và phản hồi; chuỗi hội thoại khi đó sẽ được đánh dấu là đã đọc. Bạn cũng có thể đánh dấu chưa đọc, gắn sao hoặc xóa thư. Nút **Write email** mở trình soạn thư mới gửi tới những người thuộc bản ghi. Email gửi trực tiếp từ trang bản ghi sẽ được ghi nhận trên bản ghi đó dưới dạng một tác vụ email đã hoàn thành.

## Gửi email do AI soạn

Khi [Lead follow-up](lead-follow-up.md) hoặc [Opportunity follow-up](opportunity-follow-up.md) đề xuất gửi email, thẻ đề xuất sẽ kèm sẵn bản nháp với các trường **From**, **To**, **Cc**, **Subject** và **Message**. Bạn có thể chỉnh sửa ngay trên thẻ hoặc trong trình soạn email, sau đó gửi từ hộp thư của mình. Nếu chưa kết nối hộp thư, bạn có thể sao chép bản nháp để tự gửi.

[Sales Expert](assistant.md) cũng có thể đưa thao tác gửi email vào một kế hoạch cần bạn xác nhận. Không có email nào được gửi đi nếu chưa có thao tác gửi từ con người.

## Những email nào agent được đọc

Khi thực hiện theo dõi, agent đọc email của người phụ trách bản ghi và của các đồng nghiệp có trao đổi với khách hàng được liên kết với bản ghi đó: tối đa 10 thư gần nhất với các liên hệ của bản ghi trong vòng 180 ngày qua, không bao gồm bản nháp hay phần trích dẫn lại. Phản hồi của khách hàng sẽ xuất hiện trên bản ghi trong vòng một đến hai phút và kích hoạt một lượt theo dõi mới.
