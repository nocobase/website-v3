---
title: "Mô hình dữ liệu"
description: "Các bảng dữ liệu chính của NocoSupport: khách hàng và dịch vụ, ticket và dòng thời gian, tác vụ và phê duyệt, kênh tiếp nhận, Agent và kho tri thức, cùng mối liên hệ giữa chúng."
---

Toàn bộ các bảng dữ liệu của NocoSupport đều nằm trong cơ sở dữ liệu chính của ứng dụng và được tạo bởi các tệp migration trong `database/main/migrations/`. Dưới đây là danh sách các bảng chính theo từng nhóm nghiệp vụ. Bạn có thể duyệt chỉ đọc tất cả các trường tại **System settings › Database**, hoặc xem các định nghĩa được sinh ra trong `database/main/collections/`.

## Khách hàng và dịch vụ

| Bảng | Nội dung |
| --- | --- |
| `companies` | Các công ty khách hàng |
| `contacts` | Các liên hệ, mỗi liên hệ thuộc một công ty; liên hệ có quyền truy cập cổng khách hàng sẽ được liên kết với một tài khoản đăng nhập |
| `services` | Danh mục dịch vụ: giờ làm việc, mốc mục tiêu cho từng mức độ ưu tiên và ngưỡng cảnh báo có nguy cơ quá hạn |
| `companyServices` | Các dịch vụ mà từng công ty đã mua kèm ngày bắt đầu và ngày kết thúc |

## Ticket

| Bảng | Nội dung |
| --- | --- |
| `tickets` | Ticket: mã số, tiêu đề, công ty, liên hệ, kênh, mức độ ưu tiên, người phụ trách, dịch vụ, cùng các mốc mục tiêu và thời hạn SLA đã lưu |
| `ticketEntries` | Dòng thời gian của ticket: tin nhắn khách hàng, phản hồi, ghi chú nội bộ và hoạt động |
| `ticketSubstatuses` | Năm trạng thái của ticket |
| `tags`, `ticketTags` | Các thẻ và mối liên kết cho biết ticket nào gắn thẻ nào |
| `ticketParticipants` | Những người tham gia vào ticket |
| `ticketNextResponses` | Mục tiêu và kết quả của từng lượt phản hồi tiếp theo |
| `assignmentRules` | Các quy tắc phân công |

Ticket và dòng thời gian luôn được ghi thông qua các dịch vụ của ứng dụng, và mỗi mục trên dòng thời gian đều ghi lại người tạo ra nó; không chỉnh sửa trực tiếp các bảng này mà bỏ qua tầng dịch vụ.

## Tác vụ và phê duyệt

| Bảng | Nội dung |
| --- | --- |
| `tasks`, `taskEntries` | Tác vụ, cùng bình luận và hoạt động của chúng |
| `ticketTaskLinks` | Liên kết giữa tác vụ và ticket |
| `issueLinks` | Các issue bên ngoài mà tác vụ đang theo dõi và nội dung đọc được gần nhất |
| `approvalFlowDocuments`, `approvalFlowTasks`, `approvalFlowEvents` | Các yêu cầu phê duyệt, người phải quyết định và diễn biến của từng yêu cầu. Các bảng này thuộc về plugin approvals |

## Kênh tiếp nhận

| Bảng | Nội dung |
| --- | --- |
| `supportMailboxes`, `supportMailThreads`, `supportMailMessages` | Hộp thư hỗ trợ, luồng email và từng thư email |
| `supportFormRequests` | Các yêu cầu gửi qua biểu mẫu web |
| `supportApiClients`, `supportWebhookDeliveries` | Các kết nối truy cập API và nhật ký gửi webhook |
| `support<Platform>Connections` | Cài đặt riêng của NocoSupport trên từng kết nối nền tảng, ví dụ `supportGithubConnections` |
| `messaging*` | Các nhóm chat, cuộc trò chuyện, tin nhắn và phản hồi đang chờ gửi trên các nền tảng chat |
| `supportImPeople`, `supportImChatContacts` | Ánh xạ giữa người dùng trong các cuộc trò chuyện và bản ghi liên hệ |
| `channelNotificationRules` | Các quy tắc Ticket push |

## Agent và kho tri thức

| Bảng | Nội dung |
| --- | --- |
| `supportAgentRuns` | Từng lượt chạy của Agent: năng lực, cách thức kích hoạt, trạng thái, phiên bản kỹ năng được dùng và người đã bật thiết lập |
| `supportAgentSuggestions` | Nội dung Agent tạo ra và quyết định của con người như đã dùng, đã sửa hoặc từ chối |
| `supportAgentGroups` | Các nhóm ticket tương tự |
| `supportKnowledgeGaps` | Các khoảng trống tri thức |
| `supportKnowledgeSources`, `supportKnowledgePages` | Nguồn tài liệu ngoài và các trang đã đọc |
| `supportInsights` | Insights hằng tuần |
| `supportTranslations`, `supportTextTranslations` | Bản dịch của tin nhắn và nội dung |
| `supportEvalRuns`, `supportEvalJobs` | Các bản ghi đánh giá và những lượt đánh giá được khởi chạy trên giao diện |
| `supportSettings` | Các cài đặt của NocoSupport, như các công tắc và mức độ của Agent |

Bản thân các bài viết trong kho tri thức được lưu trong bảng của plugin knowledge, còn dịch vụ model và kỹ năng nằm trong bảng của plugin Agents.

## Dữ liệu mẫu

`supportDemoRecords` và `supportDemoState` ghi lại những bản ghi nào do bộ dữ liệu mẫu tạo ra, để chế độ demo có thể xóa chính xác các bản ghi đó mỗi khi đặt lại.
