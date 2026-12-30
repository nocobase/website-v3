---
title: "Câu hỏi thường gặp"
description: "Giải đáp các câu hỏi phổ biến về AI, kênh tiếp nhận, tài khoản khách hàng, dữ liệu và thiết lập của NocoSupport."
---

## Agent có tự động trả lời khách hàng không?

Mặc định là không. Các năng lực phân loại, gom nhóm cùng vấn đề, tìm hiểu và tóm tắt chỉ chuẩn bị sẵn ticket cho đội của bạn, còn bản nháp phản hồi chỉ được gửi đi khi có người bấm gửi. Agent chỉ trả lời trực tiếp cho khách hàng khi [tự động trả lời](auto-reply.md) được đặt sang **Send directly**, và trước đó cần vượt qua tiêu chuẩn ở giai đoạn chạy thử. Ngay cả khi đó, Agent cũng chỉ trả lời các câu hỏi có nguồn từ tài liệu công khai, các câu chào hỏi xã giao và một lượt hỏi thêm thông tin duy nhất; phần còn lại đều được chuyển cho nhân viên hỗ trợ.

## Tôi có thể dùng những model AI nào?

Bất kỳ model nào quản trị viên thêm vào tại **System settings › AI › Models**, chẳng hạn DeepSeek, OpenAI, Claude, Gemini hoặc Qwen, và bạn cũng có thể dùng model tự triển khai. Chọn model mà Agent sử dụng trên [trang Agent](agents.md#basics).

## Không có model AI thì những tính năng nào vẫn hoạt động?

Mọi tính năng trừ phần AI: ticket, kênh tiếp nhận, SLA, tự động phân công, tác vụ, phê duyệt, kho tri thức, trung tâm trợ giúp và báo cáo đều hoạt động bình thường. Mặc định Agent đang bật nhưng sẽ không làm gì cho tới khi bạn chọn một model hoạt động được, và sẽ không có nội dung AI nào xuất hiện trên ticket trước thời điểm đó.

## Vì sao ticket mới không được phân loại?

Trước tiên, hãy mở mục **Agent** trên thanh bên và kiểm tra xem **Turn on the agent** đã bật chưa, đã chọn model chưa, phía trên trang có hiển thị cảnh báo **The chosen model is not available** không (khi dịch vụ của model đã bị tắt hoặc xóa), cùng công tắc của **Ticket triage**. Sau đó, mở danh sách các lượt chạy của phân loại ticket để xem lượt chạy có bị lỗi hay không và vì sao, chẳng hạn dịch vụ model từ chối key hoặc đã hết hạn mức sử dụng.

## Vì sao tin nhắn trong nhóm chat không trở thành ticket?

Nhóm chat hoặc khách hàng mới cần được liên kết với một công ty trước. Tại **Support › Channels › <platform>** trên thanh bên, tìm nhóm có trạng thái **Not bound** và nhấn **Bind**; xem [Liên kết nhóm và cuộc trò chuyện](channels.md#bind-groups-and-chats). Trên Slack, Discord và Teams, khách hàng cũng cần @nhắc tên bot để tạo ticket mới.

## Vì sao email của khách hàng không trở thành ticket?

Khi hệ thống không nhận diện được người gửi, liên hệ đã nghỉ việc, công ty đang ngừng hoạt động hoặc ticket gốc đã quá thời hạn mở lại, email sẽ nằm lại trong **Support › Channels › Mail** trên thanh bên để nhân viên hỗ trợ chuyển thành ticket hoặc bỏ qua. Xem [Email chờ xử lý](mail.md#waiting-mail).

## Khách hàng có thể tự đăng ký tài khoản cổng khách hàng không?

Không. Đội của bạn sẽ mở tài khoản cổng khách hàng trên bản ghi liên hệ; hệ thống sẽ tạo một mật khẩu ban đầu để bạn gửi cho khách hàng. Khách hàng không muốn dùng tài khoản có thể gửi câu hỏi thông qua [biểu mẫu web](web-form.md). Xem [Cổng khách hàng](customer-portal.md).

## Thời hạn của ticket được tính như thế nào?

Được tính dựa trên dịch vụ mà ticket sử dụng: các mốc mục tiêu cho phản hồi đầu tiên, phản hồi tiếp theo và giải quyết tương ứng với mức độ ưu tiên của ticket, được tính trong khung giờ làm việc của dịch vụ đó. Khi công ty không có dịch vụ đang hoạt động, hệ thống sẽ áp dụng dịch vụ mặc định. Xem [Dịch vụ và SLA](services-and-sla.md).

## Vì sao tôi không thể xóa một ticket?

Chỉ những ticket do nhân viên nhập và không có yêu cầu phê duyệt nào mới có thể xóa, và theo mặc định chỉ Supervisor mới có quyền xóa. Ticket đến từ khách hàng là hồ sơ lưu lại nội dung đã trao đổi; khi không còn cần xử lý nữa, hãy chuyển chúng sang trạng thái **Closed**.

## Vì sao các liên kết trung tâm trợ giúp trong phản hồi không mở được?

Các liên kết này sử dụng [địa chỉ công khai](deploy-from-source.md#configure-before-going-live) `app.publicOrigin`. Khi vận hành thực tế, hệ thống bắt buộc phải cấu hình địa chỉ này thành một đường dẫn mà khách hàng có thể truy cập được.

## Vì sao các model key hoặc kết nối kênh đã lưu đột nhiên ngừng hoạt động?

Tệp `config.yml` đã bị mất hoặc bị tạo mới lại, khiến khóa mã hóa `secrets.keys` bên trong bị thay đổi. Hãy khôi phục `config.yml` từ bản sao lưu, hoặc nhập lại model key, mật khẩu hộp thư và thông tin xác thực của các nền tảng.

## Làm sao để đặt tiếng Trung giản thể làm ngôn ngữ mặc định?

Trước lần khởi chạy đầu tiên, hãy chạy:

```bash
pnpm nocobase config set i18n.defaultLocale=zh-CN
```

Ngôn ngữ mặc định của hệ thống quyết định ngôn ngữ giao diện đầu tiên mà thành viên mới nhìn thấy, đồng thời là ngôn ngữ của dữ liệu mẫu. Mỗi người cũng có thể tự đổi ngôn ngữ giao diện của riêng mình trong menu tài khoản ở góc trên bên phải. Nội dung Agent viết cho đội của bạn tuân theo thiết lập **Agent working language** trên trang Agent.

## Sau khi khởi chạy mà trang web không mở được thì phải làm gì?

Hãy mở đúng địa chỉ trên dòng bắt đầu bằng `Local:` trong đầu ra của lệnh `pnpm dev`, bao gồm cả phần đường dẫn như `/main/`. Khi cổng 13000 đã bị chiếm dụng, hệ thống sẽ dùng một cổng khác. Mỗi thư mục chỉ chạy được một tiến trình `pnpm dev`, vì vậy hãy dừng tiến trình kia trước.

## Làm sao để xóa sạch dữ liệu và bắt đầu lại từ đầu?

Dừng NocoSupport và xóa thư mục `storage/` — nơi chứa cơ sở dữ liệu SQLite `storage/database.sqlite` cùng các tệp đã tải lên; nhớ giữ lại `config.yml`. Lần khởi chạy tiếp theo sẽ tạo một cơ sở dữ liệu trống và ghi lại dữ liệu khởi tạo ban đầu. Thao tác này sẽ xóa toàn bộ dữ liệu cục bộ. Nếu bạn dùng PostgreSQL hoặc MySQL, hãy làm trống cơ sở dữ liệu đó nữa.

## Làm sao để cung cấp thông tin về sản phẩm và chính sách cho Agent?

Hãy viết thông tin về công ty, các sản phẩm, phiên bản và chính sách dịch vụ vào mục [thông tin nền](agents.md#basics) trên trang Agent, đưa các câu trả lời có thể công khai vào trung tâm trợ giúp và thêm tài liệu sản phẩm của bạn dưới dạng [tài liệu ngoài](knowledge.md#external-documents). Cách Agent làm việc được mô tả trong các [kỹ năng](agents.md#skills), bạn có thể chỉnh sửa tại **System settings › AI › Skills**.

## Tôi có thể tùy chỉnh bản thân NocoSupport không?

Có. NocoSupport là một ứng dụng NocoBase mã nguồn mở, và bạn có thể thêm trường, trang, kênh cũng như quy tắc trong [Studio](../../studio/index.md) hoặc nhờ sự hỗ trợ của một coding agent. Xem [Tổng quan phát triển](development.md) và [Tùy chỉnh](customization.md).
