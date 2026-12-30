---
title: "WhatsApp"
description: "Kết nối các số WhatsApp Business với NocoCRM, liên kết cuộc trò chuyện với khách hàng tiềm năng và liên hệ, rồi phản hồi trực tiếp từ CRM."
---

NocoCRM tiếp nhận các tin nhắn gửi đến số WhatsApp Business của bạn, liên kết từng cuộc trò chuyện với khách hàng tiềm năng hoặc liên hệ, và cho phép đội ngũ của bạn phản hồi trong khung thời gian 24 giờ của WhatsApp. Các agent cũng đọc những cuộc trò chuyện này khi thực hiện theo dõi.

![Trang WhatsApp hiển thị các cuộc trò chuyện đang chờ phản hồi](https://static-docs.nocobase.com/v3/apps/crm/whatsapp.webp)

<span id="connect-a-number"></span>
## Kết nối số điện thoại

Quản trị viên kết nối các số điện thoại thông qua một ứng dụng Meta:

1. Mở **System settings › WhatsApp**.
2. Trên thẻ **Setup**, nhập **App secret** của ứng dụng Meta và lưu lại.
3. Trên thẻ **Numbers**, chọn **Add number**, nhập **Phone number ID**, **WhatsApp Business Account ID** và **Access token**, sau đó chọn **Connection mode**:
   - **Coexistence** (khuyên dùng): số điện thoại vẫn tiếp tục dùng được trên ứng dụng WhatsApp Business ở điện thoại. Các tin nhắn phản hồi từ ứng dụng di động được đồng bộ sang CRM, và lịch sử trò chuyện trước đó được nhập một lần.
   - **Cloud API only**: số điện thoại sẽ không còn dùng được trên ứng dụng điện thoại nữa.
4. Quay lại thẻ **Setup**, trong mục **Webhook**, sao chép **Callback URL** và **Verify token** dán vào ứng dụng Meta rồi đăng ký nhận sự kiện `messages`. Với số dùng chế độ coexistence, hãy đăng ký thêm `smb_message_echoes` và `history`.

Bạn có thể kết nối nhiều số điện thoại. Danh sách hiển thị xếp hạng chất lượng, hạn mức nhắn tin và lần chuyển phát gần nhất của từng số; nút **Check** dùng để kiểm tra kết nối. Mục **Processing** trên thẻ **Setup** cho biết các bản tin đến có đang được xử lý bình thường hay không và cho phép thử lại những bản tin bị lỗi. Không thể gỡ bỏ số điện thoại đã phát sinh cuộc trò chuyện. Nếu đó chỉ là số thử nghiệm, quản trị viên có thể chọn **Delete conversation** trong menu của từng cuộc trò chuyện trước, rồi mới gỡ bỏ số. Cuộc trò chuyện đã xóa không thể khôi phục, vì vậy tuyệt đối không thực hiện thao tác này với các cuộc trò chuyện của khách hàng thực.

![Trang WhatsApp trong System settings liệt kê các số điện thoại đã kết nối](https://static-docs.nocobase.com/v3/apps/crm/whatsapp-settings.webp)

## Liên kết cuộc trò chuyện với bản ghi

Khi số điện thoại của khách hàng khớp chính xác với duy nhất một khách hàng tiềm năng hoặc một liên hệ, cuộc trò chuyện sẽ được tự động liên kết. Các cuộc trò chuyện còn lại nằm trong mục **Unlinked**. Mở một cuộc trò chuyện để:

- **Link to record**: liên kết cuộc trò chuyện với một khách hàng tiềm năng hoặc liên hệ. Tin nhắn của một liên hệ cũng sẽ hiển thị trên trang công ty và các cơ hội của liên hệ đó.
- **New lead**: tạo mới khách hàng tiềm năng từ cuộc trò chuyện và tự động liên kết.
- **Not a customer** hoặc **Mark as spam**, và chọn **Restore** nếu muốn hoàn tác.

Khi có nhiều số điện thoại, bạn có thể lọc danh sách theo từng số qua mục **All numbers**.

## Phản hồi tin nhắn

Trong vòng 24 giờ kể từ tin nhắn gần nhất của khách hàng, bạn có thể nhập nội dung trả lời hoặc đính kèm tệp tối đa 20 MB. Ô nhập phản hồi hiển thị thời gian còn lại của khung 24 giờ, và mỗi tin nhắn cho biết trạng thái đã gửi, đã nhận và đã đọc. Để phản hồi, bạn cần quyền **Send WhatsApp messages** — quyền này được cấp sẵn cho cả hai vai trò bán hàng.

Cho đến khi có người trả lời, cuộc trò chuyện sẽ hiển thị trạng thái **Awaiting reply** cùng số lượng tin nhắn nhận được kể từ lần phản hồi cuối cùng của đội ngũ.

## WhatsApp trên bản ghi

Thẻ **WhatsApp** trên trang khách hàng tiềm năng, liên hệ, công ty hoặc cơ hội hiển thị các cuộc trò chuyện liên quan, và con số trên thẻ cho biết tổng số tin nhắn. Khi có nhiều liên hệ, bạn có thể chuyển đổi giữa họ ở phần đầu thẻ. Nhấp **Open conversation** để mở cuộc trò chuyện và trả lời. Mỗi cuộc trò chuyện thêm một dòng vào dòng thời gian và được tính là một lần liên hệ với khách hàng.

![Thẻ WhatsApp của một công ty hiển thị cuộc trò chuyện với một liên hệ](https://static-docs.nocobase.com/v3/apps/crm/company-whatsapp.webp)

Sau 30 phút kể từ tin nhắn gần nhất của khách hàng, khách hàng tiềm năng và các cơ hội đang mở của khách hàng đó sẽ được kích hoạt theo dõi; xem [Theo dõi khách hàng tiềm năng](lead-follow-up.md) và [Theo dõi cơ hội](opportunity-follow-up.md). Các lượt theo dõi đọc tối đa 30 tin nhắn trong vòng 180 ngày gần nhất.

Những người có quyền xem bản ghi đều có thể xem các cuộc trò chuyện của bản ghi đó. Các cuộc trò chuyện chưa liên kết hiển thị cho mọi người dùng có quyền mở trang WhatsApp.

## Các tính năng chưa hỗ trợ

- Gửi tin nhắn mẫu (template message) ngoài khung thời gian 24 giờ. Với số ở chế độ coexistence, hãy trả lời trực tiếp trên điện thoại.
- Nhắn tin cho khách hàng chỉ có username mà không có số điện thoại.
- Phân công cuộc trò chuyện cho một cá nhân cụ thể và thông báo khi có tin nhắn mới.
