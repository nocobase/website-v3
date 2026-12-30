---
title: Tác vụ
description: Tạo tác vụ hoặc tạo từ cơ hội, theo dõi trong danh sách hoặc bảng, chỉ định người phụ trách và cộng tác viên, tạm ẩn, đóng hoặc mở lại tác vụ.
---

Tác vụ là một việc do agent hoàn thành. Tác vụ có thể bắt nguồn từ cơ hội, từ một trang dữ liệu hoặc từ ý tưởng của bạn. Mỗi tác vụ có mô tả, căn cứ, quy trình thực hiện và người phụ trách, và dừng ở mọi bước cần bạn xác nhận.

![Danh sách tác vụ, hiển thị các tác vụ chờ tôi xử lý, bước hiện tại và người phụ trách](https://static-docs.nocobase.com/v3/apps/reach/en/tasks.webp)

## Tạo tác vụ

Nhấp **Tác vụ mới** và viết ngắn gọn điều bạn muốn, ví dụ “Lượt truy cập trang bảng giá gần đây giảm; hãy cải thiện tiêu đề và phần mở đầu.” Nhấp **Sắp xếp bằng AI**, AI sẽ chuyển thành mô tả tác vụ gồm bối cảnh, việc cần làm và khi nào được coi là hoàn thành, đồng thời đề xuất quy trình thực hiện. Bạn có thể chỉnh sửa kết quả hoặc quay lại văn bản của mình. Bạn cũng có thể nhấp **Điền thủ công** để tự viết tiêu đề và mô tả.

![Hộp thoại tác vụ mới, có thể để AI sắp xếp hoặc tự điền](https://static-docs.nocobase.com/v3/apps/reach/en/new-task.webp)

Bạn có thể đính kèm tệp tham khảo như tài liệu, bảng tính và hình ảnh, mỗi tệp tối đa 20 MB.

Tác vụ cũng có thể được tạo từ những nơi khác:

- nhấp **Giao cho tác nhân AI** trên một [cơ hội](opportunities.md#hand-off-to-an-agent);
- đánh dấu các mục trên trang dữ liệu, chẳng hạn từ khóa, trang, vấn đề kiểm tra hoặc thảo luận cộng đồng, rồi giao cho agent;
- nhờ agent tạo trong [cuộc trò chuyện](assistant.md#create-and-start-tasks).

## Danh sách và bảng

Chuyển phạm vi bằng các tab ở đầu trang: **Chờ tôi xử lý**, **Hiện tại**, **Đã tạm ẩn**, **Đã hoàn tất** và **Đã đóng**. Số bên cạnh **Tác vụ** trong menu cho biết có bao nhiêu tác vụ đang chờ bạn. Bạn có thể tìm theo tiêu đề hoặc số, và lọc theo quy trình thực hiện và agent cục bộ.

Một tác vụ có một trong bốn trạng thái:

- **Cần xử lý**: đã tạo, chưa bắt đầu;
- **Đang thực hiện**: agent đang làm việc, hoặc đang xác minh nội dung đã lên trang;
- **Cần bạn xác nhận**: đang chờ người duyệt hoặc xử lý;
- **Đã hoàn tất**: đã bàn giao hoặc đã lên trang.

Ở góc trên bên phải, bạn có thể chuyển giữa danh sách, bảng và chế độ xem theo agent. NocoReach ghi nhớ lựa chọn của bạn.

## Người phụ trách và cộng tác viên

Người phụ trách quyết định khi nào tác vụ bắt đầu và duyệt kết quả. Chỉ người phụ trách và quản trị viên mới có thể chuyển tác vụ sang bước tiếp theo. Đổi người phụ trách trong **Thuộc tính** trên trang tác vụ, người mới sẽ nhận được thông báo. Không thể đổi người phụ trách khi agent đang làm việc.

Những người khác có thể tham gia với tư cách cộng tác viên, tối đa 20 người mỗi tác vụ. Mọi thành viên dự án đều có thể để lại lời nhắn trong **Hoạt động** của tác vụ, và agent đọc các lời nhắn này khi bắt đầu làm việc.

## Tạm ẩn, đóng và mở lại

- **Tạm ẩn**: chọn ngày và viết lý do. Tác vụ chuyển sang **Đã tạm ẩn**, tự quay lại lúc 9 giờ sáng ngày đó và người phụ trách nhận được thông báo.
- **Đóng**: dành cho việc bạn sẽ không tiếp tục. Agent dừng lại, PR chưa hợp nhất được đóng, còn nhánh của PR được giữ lại.
- **Mở lại**: mọi tác vụ đã đóng đều có thể mở lại. Tác vụ quay về bước khi bị đóng, mọi nội dung đã nộp vẫn còn nguyên.

Các thao tác này nằm trong menu ở góc trên bên phải trang tác vụ.
