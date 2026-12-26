---
title: "Chuẩn bị tác vụ (Task preparation)"
description: "Agent Task preparation hỗ trợ nhân viên bán hàng chuẩn bị cho cuộc gọi, cuộc họp hay buổi gặp mặt, và sắp xếp gọn gàng kết quả tác vụ sau khi hoàn thành."
---

Agent Task preparation hỗ trợ nhân viên bán hàng chuẩn bị cho các tác vụ như cuộc gọi, cuộc họp hay buổi gặp mặt khách hàng. Agent đọc toàn bộ dữ liệu của khách hàng tiềm năng, cơ hội hoặc công ty được liên kết với tác vụ: danh sách tác vụ, bình luận, các liên hệ, email và tin nhắn WhatsApp. Agent không tìm kiếm trên web.

![Một tác vụ kèm thẻ chuẩn bị từ agent Task preparation](https://static-docs.nocobase.com/v3/apps/crm/task-preparation.webp)

## Khi nào agent chạy

Khi bật **The daily check**, vào mỗi buổi sáng agent sẽ tự động chuẩn bị cho các tác vụ diễn ra trong ngày hôm đó đáp ứng điều kiện: chưa bắt đầu, có thời gian cụ thể và có liên kết với một khách hàng tiềm năng, cơ hội hoặc công ty (mỗi tác vụ chuẩn bị một lần). Người phụ trách hoặc người tham gia tác vụ cũng có thể nhấp **Run Task preparation** ngay trên tác vụ bất cứ lúc nào. Về công tắc bật/tắt, xem [Quản lý các agent](agents.md#automatic-triggers).

## Thẻ chuẩn bị

Thẻ chuẩn bị gồm các mục **Points to cover**, **To ask**, **People**, **To bring**, **Risks** và tin tức gần đây của công ty. Chỉ người phụ trách và người tham gia tác vụ mới xem được thẻ này. Thẻ cũng nằm chờ trong trang [To decide](inbox.md) của người phụ trách.

Agent không thay đổi bất cứ nội dung nào cho đến khi bạn nhấp **Write into the task**. Khi đó, các nội dung cần trao đổi và những thứ cần mang theo sẽ được ghi vào mục “To prepare” trong mô tả tác vụ, còn các câu hỏi được ghi vào mục “To ask”. Phần bạn đã tự viết trước đó vẫn được giữ nguyên.

## Sắp xếp kết quả tác vụ

Khi bạn hoàn tất một tác vụ, nút **AI organise** trong ô kết quả sẽ chuyển các ghi chú sơ bộ của bạn thành bản tổng kết có cấu trúc rõ ràng; xem [Tác vụ](tasks.md#complete-a-task).

Phương pháp thực hiện nằm trong [skill](agents.md#skills) `task-preparation`.
