---
title: Thực hiện và duyệt
description: Chọn quy trình thực hiện và khởi động agent, duyệt kết quả, yêu cầu chỉnh sửa và tiếp tục sau khi thực hiện hoặc xuất bản thất bại.
---

Agent làm theo các bước được đặt trong quy trình thực hiện và dừng ở mọi bước cần duyệt. Thay đổi trên trang web và bài viết chỉ được xuất bản sau khi bạn duyệt.

## Chọn quy trình thực hiện

Mở một tác vụ chưa bắt đầu, kiểm tra phần mô tả mà agent sẽ nhận và xác nhận:

- **Quy trình thực hiện**: NocoReach đề xuất dựa trên nội dung tác vụ, và bạn có thể chọn quy trình khác trong danh sách. Nhấp **Xem các bước** để biết agent sẽ làm gì và bạn duyệt ở đâu; xem [Quy trình thực hiện](playbooks.md).
- **Các trang cần thay đổi**: chọn từ nội dung trang web của bạn. Một tác vụ có thể gồm nhiều trang.
- **Thay đổi vào**: kho mã nguồn của trang web, hoặc một [đích xuất bản](publishing-targets.md) như CMS blog của bạn.
- **Agent**: agent mặc định của dự án, trừ khi bạn chọn agent khác cho tác vụ này trong **Thuộc tính**.

![Tác vụ trước khi bắt đầu, với mô tả, quy trình thực hiện và các trang cần thay đổi](https://static-docs.nocobase.com/v3/apps/reach/en/task-start.webp)

Để bổ sung yêu cầu, hãy để lại lời nhắn cho agent trong **Hoạt động**, ví dụ “Chỉ thay đổi bản tiếng Anh.”

## Bắt đầu và dừng

Nhấp **Bắt đầu**, tác vụ chuyển sang **Đang thực hiện**. Nếu không có [môi trường thực thi](agents.md#runtimes) nào trực tuyến, tác vụ chờ trong hàng đợi và bắt đầu khi có môi trường sẵn sàng.

Trong khi chạy, bạn có thể theo dõi tiến độ của agent và dừng bất cứ lúc nào. Sau khi dừng, hãy bắt đầu lại bước đó, hoặc **Đổi quy trình thực hiện** và chạy lại từ đầu. Không thể đổi quy trình thực hiện khi tác vụ đã xuất bản.

Các bước là trình tự được đề xuất. Nếu có bước agent không làm được, bạn có thể tự làm, điền kết quả rồi tiếp tục.

## Duyệt kết quả

Khi tác vụ chuyển sang **Cần bạn xác nhận**, người phụ trách nhận được thông báo. Mở tác vụ và duyệt theo loại kết quả:

- **Tài liệu**: báo cáo nghiên cứu, dàn ý, bản nháp phản hồi cộng đồng, v.v. Nhấp **Chỉnh sửa trực tiếp** để tự sửa, rồi **Chấp nhận**.
- **Thay đổi trên trang web**: nội dung trước và sau của từng trang, kèm liên kết đến bản xem trước và PR. Sau khi bạn duyệt, NocoReach hợp nhất PR và kiểm tra thay đổi đã xuất hiện trên trang web đang hoạt động hay chưa.
- **Bài viết**: chỉnh sửa trực tiếp trong thẻ duyệt; xem [Bài viết](articles.md).

![Duyệt thay đổi trên trang web, với nội dung trước, sau và kết quả kiểm tra tự động](https://static-docs.nocobase.com/v3/apps/reach/en/review-page.webp)

![Duyệt tài liệu, có thể chấp nhận, trả lại kèm yêu cầu hoặc chỉnh sửa trực tiếp](https://static-docs.nocobase.com/v3/apps/reach/en/review-document.webp)

Bản nháp phản hồi cộng đồng được hiển thị riêng cho từng bài đăng. Hãy sao chép bản nháp và phản hồi trong chủ đề gốc.

## Yêu cầu chỉnh sửa

Nhấp **Yêu cầu chỉnh sửa** và mô tả điểm chưa đúng cùng điều bạn muốn, agent sẽ nộp phiên bản mới. Các phiên bản và yêu cầu trước đó được giữ lại, nên bạn có thể so sánh hoặc khôi phục.

Nếu phát hiện vấn đề sau khi thay đổi trên trang web đã lên trang, bạn có thể hoàn tác trên trang tác vụ, và NocoReach sẽ mở một PR để khôi phục nội dung cũ.

<span id="retry-after-a-failure"></span>
## Thử lại sau khi thất bại

Khi thực hiện hoặc xuất bản thất bại, trang tác vụ hiển thị lý do và cách xử lý. Các trường hợp thường gặp:

| Lý do | Cách xử lý |
| --- | --- |
| Môi trường thực thi ngoại tuyến | Khởi động Runner trên máy tính đó |
| Công cụ lập trình chưa đăng nhập hoặc đã hết hạn mức | Đăng nhập, chờ hạn mức được khôi phục hoặc dùng agent khác |
| Không có quyền với kho mã | Đăng nhập GitHub trên máy tính đó bằng tài khoản có quyền truy cập |
| Không thể hợp nhất PR | Xử lý xung đột hoặc mục kiểm tra thất bại rồi thử lại, hoặc nhờ agent cập nhật thay đổi |
| Có người khác đã sửa bài viết trong CMS | So sánh khác biệt, chọn phiên bản giữ lại và duyệt lại |

![Tác vụ xuất bản thất bại, với lý do và tùy chọn thử lại hoặc đánh dấu đã xuất bản thủ công](https://static-docs.nocobase.com/v3/apps/reach/en/task-failure.webp)

Sau đó nhấp **Thử lại**. Tác vụ tiếp tục từ bước thất bại, các bước đã xong không lặp lại. Bạn cũng có thể để lại lời nhắn cho agent về sự việc, hoặc tự làm bước đó và đánh dấu hoàn thành thủ công.
