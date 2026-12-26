---
title: "Tác vụ và issue bên ngoài"
description: "Giao các đầu việc phát sinh từ ticket cho đồng nghiệp thông qua tác vụ, đồng thời liên kết tác vụ để theo dõi issue trên GitHub, Linear, Jira và NocoBase Studio."
---

Một ticket thường đòi hỏi sự phối hợp từ những người không trực tiếp xử lý ticket đó, chẳng hạn nhờ đội kỹ thuật xác nhận một lỗi. Hãy ghi nhận đầu việc ấy dưới dạng một **tác vụ** và liên kết với ticket. Đối với các quyết định cần quản lý duyệt như hoàn tiền, hãy dùng [phê duyệt](approvals.md).

## Tác vụ

Mã tác vụ bắt đầu bằng `T-`. Mỗi tác vụ gồm tiêu đề, mô tả, người phụ trách, thời hạn, các ticket liên kết và có hai trạng thái **Not done** hoặc **Done**. Bạn có thể bình luận trong tác vụ và @nhắc đồng nghiệp.

- **Tạo mới**: tạo tác vụ ngay tại mục **Tasks** ở khung bên phải của ticket để tự động liên kết với ticket đó. Bạn cũng có thể tạo trong mục **Tasks** trên thanh bên rồi liên kết ticket vào. Một tác vụ có thể liên kết với nhiều ticket cùng lúc.
- **Liên kết tác vụ có sẵn**: chọn **Link existing task** tại mục **Tasks** của ticket.
- **Theo dõi issue bên ngoài**: chọn **From an integration** để liên kết hoặc tạo mục mới trên GitHub, Linear, Jira hoặc NocoBase Studio; xem [Theo dõi issue bên ngoài](#follow-external-issues) bên dưới.

Mục **Tasks** trên thanh bên có ba chế độ xem: **My tasks**, **Not done** và **Done**. Bạn sẽ nhận được thông báo khi được giao tác vụ hoặc khi có người @nhắc bạn trong một tác vụ.

Khi tác vụ hoàn thành, hệ thống ghi thêm một dòng vào dòng thời gian của từng ticket liên kết và gửi thông báo cho người phụ trách ticket (**Task on your ticket completed**). Trong danh sách ticket, các ticket có tác vụ liên kết chưa xong sẽ có dấu đánh dấu, và bước tiếp theo trong [tóm tắt ticket](summary-and-drafts.md#ticket-summary) cũng nhắc bạn theo dõi tiến độ.

Mặc định, nhân viên hỗ trợ có thể tạo tác vụ và xử lý các tác vụ do mình phụ trách hoặc khởi tạo; quản lý có thể thao tác và xóa mọi tác vụ.

![Danh sách tác vụ hiển thị các tác vụ của tôi kèm thời hạn và ticket liên kết](https://static-docs.nocobase.com/v3/apps/support/tasks.webp)

<span id="follow-external-issues"></span>
## Theo dõi issue bên ngoài

Lỗi khách hàng báo cáo thường cần đội kỹ thuật khắc phục trên GitHub, Linear, Jira hoặc NocoBase Studio. Một tác vụ có thể **theo dõi** trực tiếp một mục trên các nền tảng này: khi mục đó được đóng lại, tác vụ sẽ tự động hoàn tất và người phụ trách ticket được thông báo ngay để kịp thời phản hồi cho khách hàng.

<span id="connect-a-platform"></span>
### Kết nối nền tảng

Thiết lập kết nối trong nhóm **Tasks** tại **System settings › Connections**:

| Nền tảng | Đối tượng theo dõi | Thông tin cần điền |
| --- | --- | --- |
| **GitHub** | Issue và pull request | Access token |
| **Linear** | Issue | API key |
| **Jira** | Work item | Địa chỉ site, email tài khoản và API token |
| **NocoBase Studio** | Issue | Địa chỉ máy chủ (kèm đường dẫn ứng dụng) và API key |

GitHub, Linear và Jira hỗ trợ cấu hình webhook để đồng bộ ngay lập tức mọi thay đổi từ nền tảng về hệ thống. Bạn cũng có thể không dùng webhook: hệ thống sẽ tự động đọc định kỳ, tối đa năm phút một lần cho mỗi mục. NocoBase Studio chỉ sử dụng cơ chế đọc định kỳ.

Kết nối GitHub còn cho phép chỉ định **Repositories the agent may read** để tính năng [tìm hiểu ticket](investigation.md) tra cứu issue, pull request, bản phát hành và mã nguồn; xem [Tìm hiểu ticket](investigation.md#github).

### Tạo hoặc liên kết mục mới

Tại mục **Tasks** ở khung bên phải của ticket, chọn **From an integration**:

- **Link an existing item**: dán liên kết của một issue hoặc pull request. Riêng trên GitHub, tùy chọn này có tên là **Link an issue or pull request**.
- **New issue**: chọn nền tảng cùng kho lưu trữ, nhóm hoặc dự án, nhập tiêu đề và mô tả, đồng thời có thể chọn người được giao trên nền tảng và đính kèm tệp (GitHub không hỗ trợ tệp đính kèm). Bạn cần chọn kho lưu trữ hoặc dự án cho mỗi lần tạo vì không có giá trị mặc định.

Hệ thống sẽ tạo một tác vụ theo dõi mục đó và liên kết với ticket hiện tại. Mỗi mục bên ngoài chỉ có thể được theo dõi bởi một tác vụ duy nhất; khi nhiều ticket cùng báo một lỗi, hãy liên kết chung tác vụ đó với tất cả các ticket liên quan. [Trợ lý ticket](ticket-assistant.md) cũng có thể soạn sẵn nội dung issue để bạn kiểm tra trước khi bấm tạo.

### Những gì nền tảng quyết định

- **Do nền tảng quyết định**: tiêu đề, mô tả và trạng thái của tác vụ. Khi mục trên nền tảng được đóng, tác vụ tự động chuyển sang hoàn thành; khi mục được mở lại, tác vụ cũng mở lại theo. Các trường này không thể chỉnh sửa từ NocoSupport.
- **Lưu trong NocoSupport**: người phụ trách tác vụ, thời hạn và các ticket liên kết.

Tác vụ theo dõi mục bên ngoài không có trang chi tiết riêng; khi mở sẽ hiện hộp thoại xem nội dung kèm liên kết sang nền tảng gốc. Mọi trao đổi diễn ra trên nền tảng đó. Bình luận mới trên nền tảng sẽ được ghi lại thành ghi chú nội bộ trên các ticket liên kết chưa hoàn tất.

Khi tác vụ hoàn thành, hệ thống ghi thêm một dòng vào dòng thời gian của từng ticket liên kết và gửi thông báo cho người phụ trách ticket tương tự như tác vụ thông thường.

### Khi quá trình đồng bộ gặp sự cố

- **Không thể đọc mục nữa** (mục đã bị xóa hoặc token bị thu hồi quyền): dòng tác vụ sẽ hiện cảnh báo và người phụ trách tác vụ nhận được một thông báo duy nhất (**Task lost its issue**). Hệ thống vẫn tiếp tục thử đọc lại.
- **Bản thân kết nối bị lỗi** (token hết hạn, chạm giới hạn tần suất gọi API hoặc nền tảng tạm gián đoạn): lỗi hiển thị trên trang kết nối, các tác vụ giữ nguyên trạng thái hiện tại và quá trình đồng bộ tự động tiếp tục ngay khi kết nối khôi phục.

Ngắt kết nối sẽ xóa token và khóa bí mật webhook. Các tác vụ đang theo dõi vẫn giữ nguyên nội dung đọc được lần gần nhất và sẽ đồng bộ tiếp khi bạn kết nối lại bằng cùng kết nối đó.

<span id="what-is-sent-out"></span>
### Dữ liệu nào được gửi ra ngoài

Hệ thống chỉ gửi đi đúng những gì bạn chọn gửi: thao tác tạo issue chỉ gửi tiêu đề, mô tả của tác vụ và các tệp bạn đính kèm. Nội dung ticket không bị gửi sang các nền tảng này và NocoSupport cũng không đăng bình luận lên đó. Khi tính năng tìm hiểu ticket tra cứu GitHub, hệ thống chỉ gửi các từ khóa tìm kiếm mà model rút ra từ ticket, và chỉ truy vấn trong những kho lưu trữ mà bạn đã cấp quyền đọc.

## Khi một ticket đang chờ tác vụ

NocoSupport không tách riêng trạng thái "chờ nội bộ": ticket vẫn giữ trạng thái Open, còn dấu đánh dấu trong danh sách cùng bước tiếp theo trong bản tóm tắt sẽ nhắc bạn ticket đang chờ điều gì. Dòng thời gian và thông báo sẽ báo cho bạn biết ngay khi có thể tiếp tục xử lý.
