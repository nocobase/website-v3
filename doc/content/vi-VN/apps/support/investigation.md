---
title: "Điều tra ticket"
description: "Tính năng điều tra ticket của NocoSupport tự động tra cứu thông tin trước khi nhân viên hỗ trợ mở ticket và viết ghi chú nội bộ có trích dẫn nguồn gồm kết luận, việc đã kiểm tra, thông tin liên quan và bước tiếp theo. Với lỗi phần mềm, Agent còn tìm kiếm trong các kho lưu trữ GitHub bạn cho phép."
---

Khi có ticket mới và các bước phân loại cùng tìm vấn đề giống nhau đã hoàn tất, Agent sẽ tiến hành **điều tra ticket**: rà soát các tài liệu liên quan và viết một ghi chú nội bộ. Nhờ vậy, lúc nhân viên hỗ trợ mở ticket ra, quá trình điều tra thường đã hoàn tất sẵn.

## Các nguồn Agent tra cứu

| Nguồn tài liệu | Mô tả |
| --- | --- |
| Ticket hiện tại | Tiêu đề, nội dung và các tin nhắn tiếp theo của khách hàng |
| Các ticket cùng công ty | Các ticket khác của cùng công ty trong 7 ngày gần nhất |
| Ticket tương tự | Các ticket được gom nhóm bởi [Tìm vấn đề giống nhau](triage-and-grouping.md#find-the-same-problem) cùng các tác vụ liên kết với chúng |
| Kho tri thức | Các bài viết trong kho tri thức và tài liệu bên ngoài |
| Tác vụ liên kết và issue bên ngoài | Các tác vụ gắn với ticket này cùng các mục trên GitHub, Linear, Jira và NocoBase Studio mà chúng đang theo dõi |
| GitHub | Khi nhận định vấn đề là lỗi phần mềm: các issue, pull request, bản phát hành và mã nguồn trong các kho lưu trữ được phép đọc |

Với bất kỳ nguồn nào Agent không tra cứu được, ghi chú sẽ nêu rõ lý do, ví dụ như chưa kết nối GitHub.

## Ghi chú điều tra

Kết quả là một **ghi chú nội bộ** trên dòng thời gian của ticket mà khách hàng không thể nhìn thấy. Ghi chú gồm bốn phần:

- **Kết luận và tình trạng**: nhận định nguyên nhân khả dĩ của vấn đề.
- **Những gì đã thực hiện**: danh sách các nguồn tài liệu Agent đã tra cứu.
- **Thông tin liên quan**: các ticket, bài viết, issue, bản phát hành và đoạn mã nguồn tìm thấy, mỗi mục đều kèm nguồn trích dẫn để bạn mở ra đối chiếu. Những kết luận chỉ suy ra từ mã nguồn được đánh dấu riêng và không được coi là sự thật đã xác nhận.
- **Đề xuất bước tiếp theo**: việc nhân viên hỗ trợ nên làm tiếp và những điều nên tránh.

Tính năng điều tra chỉ dừng ở việc viết ghi chú, không tự thay đổi ticket hay trả lời khách hàng. Để điều tra lại, nhấp vào biểu tượng **Investigation** bên cạnh tiêu đề phần tóm tắt.

![Ghi chú điều tra do Agent viết trên dòng thời gian của ticket, hiển thị kết luận, tình trạng và các nguồn đã kiểm tra](https://static-docs.nocobase.com/v3/apps/support/tickets.webp)

<span id="github"></span>
## GitHub

Để tính năng điều tra có thể đọc dữ liệu từ GitHub, hãy thiết lập hai bước sau:

1. Kết nối GitHub tại **System settings › Connections**; xem [Theo dõi issue bên ngoài](tasks-and-approvals.md#connect-a-platform).
2. Trong mục **Agent reading** của kết nối GitHub, khai báo **Repositories the agent may read** (tối đa 10 kho lưu trữ). Token cần quyền chỉ đọc đối với Issues và Pull requests; để đọc mã nguồn và bản phát hành, token cần thêm quyền chỉ đọc đối với Contents.

Agent chỉ đọc trong đúng các kho lưu trữ này và chỉ gửi đi các từ khóa tìm kiếm mà model rút trích từ ticket. Agent không bao giờ gửi nội dung ticket lên GitHub và cũng không bao giờ ghi bất cứ dữ liệu nào lên GitHub. [Trợ lý ticket](ticket-assistant.md) cũng đọc GitHub thông qua cùng kết nối này.

## Công tắc bật/tắt và chi phí

Điều tra ticket có công tắc riêng trên [trang Agent](agents.md#capabilities). Với mỗi ticket mới, tính năng này gọi model một lần và đọc kho tri thức cùng GitHub nhiều lần trong quá trình tra cứu, nên đây là một trong những năng lực tiêu thụ nhiều tài nguyên nhất của Agent. Mức sử dụng được ghi nhận tại **System settings › AI › Usage**.
