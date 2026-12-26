---
title: "Nền tảng chat"
description: "Kết nối Slack, Discord, Microsoft Teams, Lark / Feishu, WhatsApp và WeChat customer service với NocoSupport: khách hàng hỏi ngay trong các nhóm và cuộc trò chuyện quen thuộc, nhân viên hỗ trợ trả lời trên ticket, với các giới hạn phản hồi riêng của từng nền tảng."
---

Nhiều khách hàng doanh nghiệp đã quen liên hệ với bạn qua các nhóm chat chung. Sau khi bạn kết nối nền tảng chat, khách hàng vẫn tiếp tục đặt câu hỏi trong nhóm hoặc cuộc trò chuyện như bình thường, tin nhắn của họ trở thành ticket, nhân viên hỗ trợ trả lời ngay trên ticket, và câu trả lời được gửi ngược lại đúng nhóm hoặc cuộc trò chuyện gốc.

## Kết nối nền tảng

Trong nhóm **Ticket channels** của **System settings › Connections**, chọn một nền tảng, làm theo các bước hướng dẫn trên trang để tạo ứng dụng hoặc bot trên nền tảng đó, sau đó điền thông tin xác thực và lưu lại. Mỗi nền tảng yêu cầu các thông tin khác nhau:

| Nền tảng | Thông tin cần điền |
| --- | --- |
| **Slack** | Bot token và app-level token |
| **Discord** | Bot token và ID vai trò (role ID) của nhân viên đội bạn |
| **Microsoft Teams** | App ID, tenant và client secret |
| **Lark / Feishu** | App ID, App Secret và phiên bản (Feishu hoặc Lark) |
| **WhatsApp** | Phone number ID, access token, App Secret và WhatsApp Business account ID dùng để đọc mẫu tin nhắn |
| **WeChat customer service** (qua WeCom) | Corp ID, secret của ứng dụng, callback token và các thông số liên quan |

Thông tin xác thực được mã hóa khi lưu trữ bằng [khóa mã hóa](deploy-from-source.md#configure-before-going-live). Trang kết nối hiển thị trạng thái kết nối (chưa kết nối, đang kết nối, đã kết nối hoặc kết nối thất bại) cùng lịch sử chạy gần nhất. Với những nền tảng yêu cầu địa chỉ callback, trang sẽ cung cấp sẵn địa chỉ để bạn điền lên nền tảng đó.

Sau khi kết nối, nền tảng sẽ xuất hiện trong **Support › Channels** trên thanh điều hướng. Mọi nhóm hoặc khách hàng mới cần được [liên kết với một công ty](channels.md#bind-groups-and-chats) trước thì tin nhắn mới trở thành ticket.

## Cách khách hàng gửi câu hỏi

| Nền tảng | Cách tạo ticket |
| --- | --- |
| **Slack**, **Discord** | @nhắc bot trong kênh đã liên kết với một công ty |
| **Microsoft Teams** | @nhắc bot trong kênh đã liên kết với một công ty; chỉ hỗ trợ kênh (channel) |
| **Lark / Feishu** | Trong nhóm chủ đề (topic group), mỗi chủ đề mới là một ticket; trong nhóm chat thông thường, @nhắc bot |
| **WhatsApp** | Khách hàng nhắn trực tiếp vào số điện thoại của bạn; các tin nhắn tiếp theo tiếp tục trên cùng ticket đó |
| **WeChat customer service** | Khách hàng gửi tin nhắn qua WeChat customer service |

Khi có người nhắn tin trong nhóm, hệ thống tìm kiếm liên hệ có cùng tên tại công ty đó và tự tạo liên hệ mới nếu chưa có. Ticket sẽ được ghi nhận dưới tên đúng người đã đặt câu hỏi.

![Danh sách nhóm Lark / Feishu hiển thị công ty mà từng nhóm đang liên kết cùng các ticket của nhóm, trong đó có một nhóm đang chờ liên kết](https://static-docs.nocobase.com/v3/apps/support/channels-feishu.webp)

## Giới hạn phản hồi

Một số nền tảng giới hạn thời điểm doanh nghiệp được phép phản hồi. Khung trả lời sẽ cho biết bạn còn có thể trả lời hay không, còn gửi được bao nhiêu tin nhắn nữa, và giải thích rõ lý do khi phản hồi không thể chuyển đi.

<span id="whatsapp"></span>
### WhatsApp

Bạn có thể trả lời tự do trong vòng 24 giờ kể từ tin nhắn gần nhất của khách hàng. Sau 24 giờ, nút **Reply** trong khung trả lời được thay bằng **Send a template**, và bạn chỉ có thể gửi các mẫu tin nhắn nhóm UTILITY đã được duyệt trên bảng điều khiển của Meta. Các mẫu được đồng bộ mỗi giờ một lần, và bạn cũng có thể nhấp **Sync now** trong phần cài đặt WhatsApp. Meta tính phí theo từng nhóm mẫu tin nhắn.

Mỗi ứng dụng Meta chỉ có một địa chỉ callback duy nhất, vì vậy không dùng chung một ứng dụng với hệ thống khác (chẳng hạn NocoCRM).

<span id="wechat-customer-service"></span>
### WeChat customer service

Bạn không thể trả lời sau 48 giờ kể từ tin nhắn gần nhất của khách hàng, và chỉ được gửi tối đa 5 phản hồi trước khi khách hàng nhắn lại.

<span id="lark--feishu"></span>
### Lark / Feishu

Chỉ phản hồi trên Lark / Feishu mới hỗ trợ đính kèm tệp. Khi phản hồi trên nền tảng khác có tệp đính kèm không gửi đi được, hệ thống sẽ tự thêm một dòng ghi chú bên dưới phản hồi.

## Thư xác nhận

Phần cài đặt của mỗi nền tảng chat đều có mục **Preset replies**: các tin nhắn cố định mà bot gửi cho khách hàng vào những thời điểm nhất định. Mỗi mẫu có sẵn phiên bản bằng 12 ngôn ngữ và được gửi theo ngôn ngữ của khách hàng, hoặc bằng tiếng Anh khi không xác định được ngôn ngữ:

| Tin nhắn | Thời điểm gửi |
| --- | --- |
| **New ticket confirmation** | Khi bật **Send the new ticket confirmation**, gửi ngay khi ticket mới được tạo, với `{{number}}` thay bằng mã số ticket |
| **Not yet recognised** | Gửi tới người nhắn tin lần đầu nhưng chưa được liên kết với công ty nào |
| **Attachments not sent** | Thêm vào bên dưới phản hồi khi các tệp đính kèm không thể gửi đi |

## Ngắt kết nối

Thao tác ngắt kết nối sẽ xóa thông tin xác thực đã lưu; dữ liệu khách hàng và các ticket hiện có vẫn được giữ nguyên. Trong thời gian ngắt kết nối, hệ thống không nhận tin nhắn mới của khách hàng cũng như không gửi được phản hồi trên ticket, và bạn cần nhập lại thông tin xác thực để kết nối lại.

Khi một nhóm chat đã giải tán, hãy chọn **Remove** khỏi danh sách nhóm trên thanh điều hướng: các tin nhắn đang chờ và phản hồi chưa gửi sẽ bị hủy bỏ, còn các ticket cùng dòng thời gian của chúng vẫn được giữ lại.
