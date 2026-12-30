---
title: Mức sử dụng và đơn giá
metaDescription: "Theo dõi mức tiêu thụ AI toàn đội trên Chat Agent, Coding Agent và các lệnh gọi model nền/kho tri thức trong NocoBase 3: phân tích đa chiều, xuất CSV/JSON, định giá động đa tiền tệ và quy tắc gói thuê bao cố định."
---

**Mức sử dụng và đơn giá** là sổ cái tiêu thụ AI thống nhất của cả đội. Dù phát sinh từ **Chat Agent** chạy trên [Dịch vụ model](models.md), **Coding Agent** chạy trên [Runtime](runtimes.md), hay các lệnh lập chỉ mục và suy luận nền cho kho tri thức, mọi lượt chạy đều được tự động ghi nhận số vòng trao đổi, lượng token, tỷ lệ trúng cache, thời lượng và chi phí ước tính để phục vụ kiểm soát ngân sách và đối soát tài chính.

- **Sổ cái toàn đội**: **System settings › AI › Usage** (`/main/settings/usage`, gồm hai tab **Usage** và **Prices**)
- **Mức sử dụng cá nhân**: Thành viên thông thường không cần quyền quản trị — họ có thể xem trực tiếp mức sử dụng 30 ngày gần nhất của bản thân tại **Personal settings › Agent** (`/main/me/agent`).

![Bảng điều khiển System settings › AI › Usage hiển thị bộ lọc ngày và đa chiều, các chỉ số chi phí ước tính và tỷ lệ trúng cache, biểu đồ xu hướng theo ngày cùng bảng phân bổ theo từng agent](https://static-docs.nocobase.com/v3/manual/foundation/agents/usage-dashboard.webp)

## Phân tích đa chiều và xuất báo cáo

Trên tab **Usage**, quản trị viên có thể bóc tách mức tiêu thụ của đội dưới cả góc độ vận hành lẫn tài chính:

- **Khung thời gian linh hoạt và 8 chiều nhóm dữ liệu**: Mặc định hiển thị 30 ngày gần nhất (tùy chọn tối đa 366 ngày), lọc được theo **loại agent, từng agent cụ thể, người gọi và nhóm nghiệp vụ**, đồng thời nhóm theo **Agent, Caller, Group, Subject, Date, Model, Source hoặc Agent type**.
- **Liên kết chia sẻ được và xuất tệp**: Các bộ lọc đang áp dụng tự đồng bộ lên URL trang để đánh dấu hoặc gửi thẳng cho bộ phận tài chính, và báo cáo xuất gọn sang **CSV** hoặc **JSON**.
- **Bảng "Other model use" tách riêng**: Các lệnh gọi không thuộc agent — như tạo embedding cho kho tri thức, rerank và suy luận nghiệp vụ chạy nền — hiển thị ở khu vực riêng bên dưới bảng tổng hợp chính để chi phí lập chỉ mục không lẫn vào chi phí trò chuyện của agent.

## Định giá động và gói thuê bao

Chuyển sang tab **Prices** để quản lý đơn giá trên mỗi triệu token cho đầu vào (input), đầu ra (output) và token lưu đệm (cached):

- **Tính lại tức thì theo lịch sử**: Hỗ trợ các đồng tiền phổ biến (`USD`, `CNY`, `EUR`, `GBP`, `JPY`, `KRW`, `HKD`, `SGD`). Chi phí được tính tại thời điểm đọc thay vì đóng cứng khi ghi — cập nhật đơn giá sẽ lập tức tính lại báo cáo trên mọi khoảng thời gian.
- **Tách riêng theo nguồn và model**: Cùng một model ID được định giá độc lập theo từng nhà cung cấp hoặc công cụ lập trình, tránh chồng chéo. Khi xóa một dịch vụ model cũ, lịch sử tiêu thụ và quy tắc đơn giá của dịch vụ đó vẫn được giữ lại để đối soát.
- **Công tắc `$0` cho gói thuê bao Coding Agent và ký tự đại diện**: Với các công cụ lập trình mua theo gói thuê bao cố định (như suất Claude Code hoặc Codex), bật **Subscription (no cost)** trên công cụ đó để báo cáo chi phí `$0` trong khi vẫn giữ đầy đủ số liệu lượt chạy và token. Các công cụ lập trình cũng hỗ trợ cả model ID chính xác lẫn ký tự đại diện `*` (ví dụ `claude-sonnet-4*`).

## Phân quyền và quyền riêng tư

- **Tách biệt khỏi khóa nhà cung cấp**: **Usage** có quyền xem và quyền quản lý đơn giá riêng, giúp bộ phận tài chính hoặc trưởng bộ phận kiểm tra chi phí mà không cần quyền truy cập vào [Dịch vụ model](models.md) hay API key.
- **Tổng hợp số liệu mà không lộ hội thoại riêng tư**: Bảng điều khiển toàn đội tổng hợp mức tiêu thụ và chi phí mà không hiển thị tiêu đề cuộc trò chuyện riêng hay nội dung tin nhắn của thành viên khác.
- **Chỉnh sửa chỉ dành cho người thật (`humanOnly`)**: Mọi thao tác thay đổi quy tắc đơn giá hoặc công tắc gói thuê bao bắt buộc thực hiện trên phiên trình duyệt tương tác và không thể gọi qua API key.

## Tài liệu liên quan

- Tìm hiểu các trợ lý trực tuyến được đo lường: [Agent nghiệp vụ](business-agents.md)
- Quản lý nhà cung cấp model cho Chat Agent và Kho tri thức: [Dịch vụ model](models.md)
- Quản lý runtime cho Coding Agent và tự động tạm dừng theo hạn mức từng công cụ: [Runtime](runtimes.md)
- Tìm hiểu tác nhân kích hoạt các lệnh gọi embedding và rerank chạy nền: [Kho tri thức](knowledge.md)
