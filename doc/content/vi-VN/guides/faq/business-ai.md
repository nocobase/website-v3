---
title: "Làm sao thêm trợ lý AI vào ứng dụng? Có tái sử dụng được AI employee không?"
deprecated: true
---

Plugin Agents bổ sung hội thoại AI, kết nối model, Skills và gọi công cụ vào một ứng dụng nghiệp vụ. Nó phục vụ người dùng cuối của ứng dụng, khác với mục đích của một Coding Agent vốn chỉnh sửa mã nguồn trong thư mục phát triển của bạn. Xem [Plugin Agents](../../core/using-plugins/agents-and-knowledge/agents.md).

Hãy đăng ký plugin, kết nối giao diện trò chuyện và quản trị, cấu hình một model khả dụng và quyết định những công cụ nghiệp vụ nào trợ lý được phép gọi. Chẳng hạn để tra cứu đơn hàng, hãy kết nối một công cụ truy vấn đơn hàng và giới hạn phạm vi dữ liệu của nó theo đúng danh tính của người gọi thực tế. Chỉ kết nối model sẽ không tự động mở quyền truy cập dữ liệu nghiệp vụ. Bổ sung thêm [plugin kho tri thức](../../core/using-plugins/agents-and-knowledge/knowledge.md) khi cần truy xuất tài liệu tri thức.

Cấu hình AI employee từ NocoBase 2 không thể đơn giản bật lên như một plugin V3. Bạn có thể tái sử dụng phần mô tả trách nhiệm và prompt của nó làm yêu cầu đầu vào, nhưng cần kết nối lại và kiểm chứng công cụ, kho tri thức cũng như phân quyền thông qua các giao diện của V3. Không nên mặc định rằng các cấu hình hay lịch sử hội thoại cũ có thể nhập trực tiếp sang.

Sau khi triển khai, AI nghiệp vụ vẫn cần quyền truy cập tới dịch vụ model cùng cấu hình tương ứng. Tài khoản của agent dùng trong quá trình phát triển sẽ không tự động cấu hình model cho ứng dụng trên môi trường production.
