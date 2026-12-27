---
title: My Sessions
metaDescription: "Trao đổi chủ đề nghiệp vụ với Runner Agent trong Studio, tạo và theo dõi các nhiệm vụ liên kết ngay trong một luồng hội thoại, xem chi tiết bước thực thi và skills, cũng như chia sẻ bản chụp chỉ đọc."
---

**My Sessions** cho phép bạn trò chuyện trực tiếp ngay trên giao diện web của Studio với một coding agent (Runner Agent) đang chạy trên runtime đã kết nối. Ngoài việc làm rõ một yêu cầu đơn lẻ, cách dùng phổ biến nhất là **dành riêng một phiên cho cả một chủ đề nghiệp vụ và theo dõi toàn bộ nhiệm vụ liên quan ngay tại đó**: cùng agent đọc hiểu mã nguồn, chốt quy tắc nghiệp vụ hoặc dựng nguyên mẫu HTML, tách thành nhiều nhiệm vụ có cấu trúc trong một bước, rồi ở nguyên trong luồng hội thoại đó để nắm tiến độ chung, tháo gỡ vướng mắc và kiểm chứng kết quả.

Trước khi bắt đầu, đội của bạn cần có ít nhất một [runtime](../configure/runtimes.md) đang trực tuyến và một [agent](../configure/agents.md) đã được bật.

## Bắt đầu một phiên

1. Mở **My Sessions** ở thanh bên trái, nhấp nút tạo phiên mới (`+`) và chọn một agent.
2. Nếu nội dung trao đổi liên quan đến một mã nguồn cụ thể, hãy **chọn dự án đích ở phía dưới khung nhập trước khi gửi tin nhắn đầu tiên** (dự án sẽ bị khóa sau khi gửi tin nhắn đầu tiên; nếu muốn thảo luận về dự án khác, hãy mở phiên mới).
3. Nhập yêu cầu hoặc câu hỏi rồi gửi. Bạn có thể đính kèm văn bản, hình ảnh hoặc tệp; những tin nhắn gửi trong lúc agent đang trả lời sẽ tự động xếp vào hàng đợi.

![Bắt đầu cuộc trò chuyện mới trong My Sessions bằng cách chọn agent và dự án](https://static-docs.nocobase.com/v3/studio/sessions-start-en-20261225.webp)

```prompt
Giải thích giúp tôi cách hệ thống hiện tại đang tính điểm nhà cung cấp trong dự án này. Chỉ trình bày các quy tắc hiện có trước, chưa sửa code.
```

Khi nhấp **Ask Agent** ở góc trên bên phải của bất kỳ trang dự án hoặc nhiệm vụ nào, Studio sẽ mở sẵn một phiên đã nạp ngữ cảnh của trang đó.

## Chuyển đổi agent hoặc runtime

Bạn có thể thay đổi tài nguyên thực thi ngay giữa phiên mà vẫn giữ nguyên lịch sử hội thoại và danh sách nhiệm vụ liên kết:

- **Chọn runtime**: Nhấp vào tên runtime cạnh khung nhập, chọn một máy chủ trực tuyến khác rồi xác nhận. Nếu máy cũ còn thay đổi cục bộ chưa push, hãy yêu cầu agent push branch trước khi chuyển.
- **Chuyển agent**: Đợi lượt trả lời hiện tại và các tin nhắn đang xếp hàng xử lý xong, sau đó chuyển sang model hoặc công cụ coding khác.
- **Runtime ban đầu ngoại tuyến**: Mặc định phiên sẽ chờ máy chủ ban đầu trực tuyến trở lại, hoặc bạn có thể nhấp **Switch runtime** để chuyển ngay sang một runner khả dụng khác.
- **Không có agent khả dụng**: Kiểm tra lại xem có runtime nào đang trực tuyến không, công cụ coding đã đăng nhập chưa và agent mục tiêu đã được bật hay chưa.

## Tạo nhiệm vụ từ phiên hội thoại

Sau khi đã chốt quy tắc nghiệp vụ, tiêu chí nghiệm thu (và nguyên mẫu HTML nếu có), hãy yêu cầu Runner Agent chuyển cuộc thảo luận thành một hoặc nhiều nhiệm vụ có cấu trúc:

```prompt
Chuyển các thay đổi về cách tính điểm và quy tắc phê duyệt đơn hàng đã thống nhất thành các nhiệm vụ riêng biệt, tạm thời để ở trạng thái chưa bắt đầu.
```

![Trao đổi yêu cầu với Runner Agent trong khi khung bên phải theo dõi các nhiệm vụ liên kết và mức sử dụng](https://static-docs.nocobase.com/v3/studio/sessions-active-en-20261225.webp)

- **Rà soát và bắt đầu**: Kiểm tra tiêu đề, quy tắc và tiêu chí nghiệm thu vừa tạo, sau đó nhấp **Start** để bàn giao cho Lead Agent — hoặc giữ ở **Backlog** để khởi chạy sau.
- **Liên kết nhiệm vụ có sẵn**: Gõ `#<mã-nhiệm-vụ>` trong tin nhắn để kéo các nhiệm vụ sẵn có vào phiên (ví dụ `#PM-308 #PM-302 #PM-303`). Bạn cũng có thể quay lại phiên khởi tạo bất kỳ lúc nào từ khung thuộc tính của nhiệm vụ.
- **Phiên hội thoại so với nhiệm vụ chính thức**: Runner Agent có thể kiểm tra và thậm chí chỉnh sửa code ngay trong phiên (hãy yêu cầu rõ nếu bạn muốn push branch hoặc mở PR), nhưng các thay đổi sản phẩm chính thức nên được tạo thành nhiệm vụ để đi qua bảng quản lý của đội, review chéo model và quy trình [nghiệm thu và merge](../use/accept.md).
- **Thông tin xác thực Git trong phiên**: Khi đã chọn dự án, agent dùng theo thứ tự **ủy quyền Git cá nhân → kết nối của đội / tổ chức** và không dùng đăng nhập Git cục bộ trên máy runner. Thông tin xác thực có sẵn trên runner chỉ được dùng khi không chọn dự án hoặc truy cập kho mã nguồn chưa kết nối trong Studio. Xem [Thứ tự ưu tiên thông tin xác thực Git](../configure/git.md#git-credential-order).

## Xem chi tiết quá trình thực thi

Mở rộng phần tóm tắt thực thi ngay phía trên mỗi câu trả lời của agent (chẳng hạn "Ran 3 commands") để kiểm tra từng lệnh đã chạy, chi tiết lời gọi công cụ và những [Skills](../project/skills.md) mà agent đã nạp — giúp bạn dễ dàng đối chiếu xem agent có tuân thủ quy chuẩn của đội hay không. Thanh bên phải liên tục tổng hợp lượng token tiêu thụ và chi phí ước tính của phiên.

![Mở rộng các bước thực thi của agent để kiểm tra lệnh đã chạy và tiến độ nhiệm vụ liên kết](https://static-docs.nocobase.com/v3/studio/sessions-process-en-20261225.webp)

## Quản lý các nhiệm vụ liên kết

Khi một chủ đề nghiệp vụ trải dài trên nhiều nhiệm vụ, bạn không cần chuyển qua lại giữa các trang dự án và danh sách nhiệm vụ — mọi thứ đều theo dõi được ngay trong **My Sessions**:

- **Nắm tiến độ chủ đề rõ ràng trong nháy mắt**: Danh sách phiên bên trái hiển thị số nhiệm vụ liên kết cùng thanh trạng thái chia đoạn (mỗi đoạn biểu thị trạng thái của một nhiệm vụ). Dùng bộ lọc **Needs me** và **In progress** ở phía trên để tập trung vào các chủ đề đang chờ bạn xử lý.
- **Yêu cầu tổng hợp ngay trong khung chat**: Nhờ Runner Agent tóm tắt toàn bộ nhiệm vụ liên kết trong phiên — việc nào đã xong, việc nào đang làm và việc nào đang chờ bạn quyết định hoặc nghiệm thu — kèm gợi ý bước tiếp theo.
- **Xem nhanh và mở thẳng từ thanh bên phải**: Thanh bên phải liệt kê từng nhiệm vụ gắn với chủ đề kèm trạng thái trực tiếp (**In Review**, **In Progress**, **Done**, v.v.). Nhấp vào bất kỳ nhiệm vụ nào để xem chi tiết, hoặc nhảy thẳng sang trang nhiệm vụ đầy đủ để mở bản xem trước, merge PR hay kiểm tra lịch sử chạy.

## Chia sẻ bản chụp phiên

Mặc định phiên hội thoại ở chế độ riêng tư và chạy theo quyền cá nhân của bạn (các nhiệm vụ tạo ra từ phiên sẽ kế thừa quyền thông thường của dự án). Khi cần đồng đội xem lại một buổi trao đổi yêu cầu hay tổng kết xử lý sự cố, nhấp **More (`...`) › Share** ở góc trên bên phải, rồi chọn thành viên cụ thể hoặc sao chép liên kết chia sẻ:

![Chia sẻ bản chụp phiên chỉ đọc cho thành viên được chọn hoặc sao chép liên kết](https://static-docs.nocobase.com/v3/studio/sessions-share-en-20261225.webp)

Người nhận sẽ thấy góc nhìn chỉ đọc của cuộc hội thoại tính đến thời điểm bạn chia sẻ (không bao gồm lượt trả lời đang chạy dở). Các tin nhắn phát sinh về sau sẽ không tự động hiển thị; bất cứ lúc nào cần cập nhật bản chụp, chỉ cần chia sẻ lại.

## Lưu trữ phiên

Nhấn <kbd>E</kbd> để lưu trữ các phiên không còn dùng đến, và khôi phục lại bất kỳ lúc nào từ mục **Archived** ở góc dưới bên trái. Mặc định Studio sẽ **tự động xóa các phiên đã lưu trữ sau 30 ngày**. Với những quy tắc nghiệp vụ và quyết định cần giữ lâu dài, hãy lưu vào nhiệm vụ, [Knowledge Base](../project/knowledge-base.md) hoặc [Project Memory](../project/project-memory.md).
