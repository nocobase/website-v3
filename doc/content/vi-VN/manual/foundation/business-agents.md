---
title: Agent nghiệp vụ
metaDescription: "Sử dụng và kết hợp các agent nghiệp vụ tích hợp sẵn trong NocoBase 3: nhúng AI vào nút bấm, biểu mẫu, tác vụ nền theo lịch/sự kiện hoặc widget trợ lý tùy biến vượt ra ngoài ngăn trò chuyện mặc định, dựa trên hai nền móng song song là Dịch vụ model và Runtime cùng rào chắn phân quyền chặt chẽ."
---

**Agent nghiệp vụ** là các khối chức năng AI có thể lắp ghép trực tiếp vào ứng dụng NocoBase 3 của bạn — không cần dựng giao diện chat riêng hay tự xây lớp xác thực bổ sung. Bạn có thể nhúng agent vào bất kỳ màn hình, nút bấm, biểu mẫu hay quy trình chạy nền nào để tra cứu dữ liệu thực tế, rà soát sơ bộ phê duyệt, soạn thư phản hồi khách hàng, dịch nội dung chỉ bằng một lần bấm hoặc xử lý sự cố nhiều bước.

Ba đặc điểm giúp agent nghiệp vụ khác hẳn các công cụ chat độc lập: agent **hiểu bối cảnh nghiệp vụ thực tế**, **không bao giờ vượt quá quyền của người dùng hiện tại** (tuân thủ đầy đủ mọi vai trò và phạm vi dữ liệu theo từng dòng), và **mọi thao tác nhạy cảm đều dừng lại chờ con người xác nhận** trước khi thực thi (trong khi các quyết định then chốt luôn giữ độc quyền cho con người).

- **Lối vào mặc định**: Nhấn biểu tượng trò chuyện ở góc trên bên phải (hoặc bấm `⌘J` / `Ctrl+J`) từ bất kỳ trang nào để mở ngăn bên; mở rộng sang `/main/chat` để vào **My chats**; quản lý tùy chọn cá nhân tại **Personal settings › Agent** (`/main/me/agent`).
- **Quản trị hệ thống**: **System settings › AI › Agents** (`/main/settings/agents`).

## Các cách nhúng agent nghiệp vụ

Ngăn trò chuyện bên phải chỉ là **lối vào mặc định có sẵn**, không phải cách duy nhất để dùng agent nghiệp vụ. Khi xây tính năng cùng coding agent, bạn có thể đưa agent vào mọi quy trình hoặc kiểu giao diện phù hợp:

| Hình thức nhúng | Có cần ngăn chat? | Ví dụ cụ thể |
| --- | --- | --- |
| **Thao tác nghiệp vụ một chạm** | **Không** | Khung **"Soạn thư phản hồi"** ngay dưới email khách hàng (tự tra cứu đơn hàng và tồn kho thực tế để viết nháp chờ nghiệm thu), nút **"Dịch"** trên trường sản phẩm hoặc ticket, nút **"Trích xuất điều khoản"** cho hợp đồng, hoặc **AI điền nháp biểu mẫu** (chỉ điền bản nháp cục bộ; con người tự nhấn gửi) |
| **Tự động hóa chạy nền (headless)** | **Không** | Bản tin tổng hợp hằng ngày chạy lúc 8 giờ sáng và đẩy qua thông báo; âm thầm rà soát sơ bộ khi đơn hàng bước vào luồng phê duyệt và ghi chú rủi ro thẳng vào bản ghi; chuyển các cuộc điều tra sâu bất đồng bộ sang runtime của Coding Agent |
| **Widget và trợ lý tùy biến** | **Tùy bạn chọn** | Một **linh vật thương hiệu** nổi ở góc màn hình, **thẻ rà soát ghim sẵn** trong trang phê duyệt, hoặc **thanh hỏi đáp một dòng cho lãnh đạo** đặt trên đầu dashboard — vì các component giao diện đều là mã nguồn dự án sửa được (xem [Thư viện component giao diện](ui-components.md)), mọi kiểu tương tác đều khả thi |
| **Ngăn bên mặc định và màn hình chat toàn trang** | **Có sẵn** | Nhấn biểu tượng góc trên bên phải (`⌘J` / `Ctrl+J`) hoặc **Ask Agent** ở bất kỳ trang nào để tự đính kèm bản ghi đang mở, hỗ trợ gửi tệp, tìm kiếm web cô lập, thẻ xác nhận ngay trong luồng chat và chia sẻ ảnh chụp chỉ đọc |

### Ví dụ 1: Nhúng thẳng vào màn hình nghiệp vụ (không mở ngăn chat)

Trong Hộp thư nhóm (Team Mail), khi khách hàng hỏi lịch giao hàng, Sales Agent tự kiểm tra đơn hàng cùng lịch kho và soạn sẵn bản nháp trả lời ngay dưới email với nhãn **Waiting for you** — nhân viên kinh doanh không cần mở thanh chat mà chỉ cần xem lại và bấm gửi:

![Agent nghiệp vụ nhúng trực tiếp trong chuỗi email: Sales Agent soạn thư báo lịch giao hàng từ dữ liệu đơn hàng và tồn kho, gắn nhãn Waiting for you mà không cần mở ngăn chat](https://static-docs.nocobase.com/v3/manual/foundation/ai-maildraft.webp)

### Ví dụ 2: Rà soát sơ bộ ở ngăn bên kèm thẻ xác nhận trực tiếp

Với các tình huống cần trao đổi sâu hơn, nhấn **Ask Agent** trên trang phê duyệt đơn hàng để mở ngăn bên cố định. Approval Agent tự kiểm tra đơn hàng, hạn mức tín dụng của khách và lượng tồn kho, sau đó dừng ở thẻ **Waiting for your confirmation** trước khi thực hiện thao tác ghi như tạo yêu cầu nhập bổ sung hàng:

![Trang chi tiết phê duyệt đơn hàng với Approval Agent ở ngăn bên đang rà soát chiết khấu, hạn mức tín dụng khách hàng cùng tồn kho và tạm dừng tại thẻ xác nhận trực tiếp trước khi tạo yêu cầu nhập hàng](https://static-docs.nocobase.com/v3/manual/foundation/ai-panel-context.webp)

Khi mở rộng sang `/main/chat`, toàn bộ bản nháp chưa gửi, tối đa 10 tệp đính kèm và ngữ cảnh trang vẫn được giữ nguyên. Các model chính thức được hỗ trợ còn có tính năng tìm kiếm web cô lập chỉ với một lần bấm (dữ liệu nghiệp vụ không bao giờ bị đẩy ra công cụ tìm kiếm), và các lượt trao đổi đã hoàn tất có thể chia sẻ cho đồng nghiệp đã đăng nhập dưới dạng **ảnh chụp chỉ đọc** có thể thu hồi.

![Không gian làm việc My chats toàn màn hình với bộ lọc hội thoại bên trái và luồng trao đổi cùng điều khiển model bên phải](https://static-docs.nocobase.com/v3/manual/foundation/agents/chat-workspace.webp)

## Chat Agent và Coding Agent

NocoBase 3 cung cấp hai loại agent trực tuyến — **Chat Agent** và **Coding Agent** — vận hành trên hai nền móng song song là **[Dịch vụ model](models.md)** và **[Runtime](runtimes.md)**. Bạn có thể bật một trong hai hoặc chạy song song cả hai:

| Loại agent | Nền móng song song | Nơi thực thi | Phù hợp nhất cho | Vòng đời |
| --- | --- | --- | --- | --- |
| **Chat Agent** | Các chat model từ **[Dịch vụ model](models.md)** (LLM đám mây hoặc Ollama / vLLM tự triển khai) | Sandbox cô lập tích hợp sẵn trên máy chủ ứng dụng — **không cần máy chủ riêng** | Hỏi đáp nghiệp vụ, thao tác dịch/trích xuất/soạn nháp một chạm, truy vấn đúng phạm vi quyền, AI điền nháp biểu mẫu, tìm kiếm web, suy luận có cấu trúc theo lịch hoặc sự kiện | Chỉnh sửa, tắt hoặc xóa được (lịch sử vẫn giữ ở chế độ chỉ đọc) |
| **Coding Agent** | Công cụ lập trình từ **[Runtime](runtimes.md)** (Claude Code, Codex, v.v. trên máy chủ/VM/máy cá nhân) | Máy chủ runtime đã kết nối | Điều tra kỹ thuật nhiều bước, chạy CLI ứng dụng, đọc/sửa code và log, chạy kiểm thử, giao việc bất đồng bộ | Chỉnh sửa hoặc tắt được (không xóa được) |

Cả hai loại đều dùng chung hàng rào bảo mật, [Skills](skills.md), [Kho tri thức](knowledge.md) và cơ chế theo dõi [Mức sử dụng và chi phí](usage.md).

## Thiết lập và cấu hình

### 1. Kết nối nền móng

- **Bắt đầu nhanh với Chat Agent**: Thêm một nhà cung cấp trong **[Dịch vụ model](models.md)** và tích chọn một hoặc nhiều chat model. Ngay khi lưu, hệ thống tự động tạo các **Chat Agent** tương ứng, sẵn sàng dùng cho cả ngăn chat mặc định lẫn các nút nghiệp vụ và luồng chạy nền.
- **Bật Coding Agent**: Kết nối máy chủ, VM hoặc máy trạm đã đăng nhập công cụ lập trình trong **[Runtime](runtimes.md)**, sau đó nhấn **Add agent** tại trang Agents để kích hoạt công cụ và model được báo cáo về.

### 2. Cấu hình mặc định, đối tượng sử dụng và phân quyền

Quản lý toàn bộ Chat Agent và Coding Agent tại **System settings › AI › Agents**:

![Trang System settings › AI › Agents với chú thích cho agent mặc định của nhóm, bộ lọc loại và trạng thái cùng danh sách Chat Agent và Coding Agent](https://static-docs.nocobase.com/v3/manual/foundation/ai-agents.webp)

1. **Agent mặc định của nhóm**: Dùng cho cuộc trò chuyện mới khi thành viên chưa đặt agent mặc định cá nhân. Chỉ có thể chọn agent đang bật và mở cho mọi thành viên (nếu bỏ trống, hệ thống tự lấy Chat Agent khả dụng đầu tiên).
2. **Bộ lọc loại và trạng thái**: Lọc theo loại Chat / Coding và trạng thái Enabled / Disabled. Tắt một agent sẽ ẩn nó khỏi các cuộc trò chuyện mới nhưng vẫn giữ nguyên lịch sử và có thể bật lại ngay lập tức.
3. **Cài đặt agent**: Mở bất kỳ agent nào để chỉnh hai tab:
   - **Basic settings**: Tên hiển thị, mô tả chuyên môn (hiện trong bộ chọn để người dùng chọn đúng trợ lý), mức độ suy luận (reasoning effort), **Who can chat** (tất cả thành viên hoặc vai trò chỉ định), cùng **Web search** (chỉ có ở Chat Agent) hoặc **Coding tool permission mode** (`Read and plan` / `Edit code` / `Unrestricted`, chỉ có ở Coding Agent).
   - **Action permissions**: Mặc định là **Follow current user (business actions only)**, kế thừa đúng quyền nghiệp vụ của người gọi nhưng loại trừ phần cài đặt hệ thống. Chuyển sang **Custom scope** (có sẵn các bộ chỉ đọc) nếu muốn siết chặt hơn phạm vi thao tác được phép.

### 3. Kết hợp với Skills và Kho tri thức

- **Gắn quy trình chuẩn nghiệp vụ ([Skills](skills.md))**: Trang chi tiết của từng agent **không có mục chọn skill riêng cho từng agent**. Skill được gắn theo **phạm vi**: bật **Global attachment** trong **System settings › AI › Skills** để mọi phiên Chat Agent mới và lượt chạy Coding Agent tự động nhận skill đó. Nếu muốn giới hạn skill trong một phân hệ, dự án hoặc lối vào riêng (như rà soát sơ bộ phê duyệt đơn hàng hay một nút bấm cụ thể), hãy tắt gắn toàn cục và nhờ coding agent gắn skill vào đúng phạm vi nghiệp vụ đó.
- **Kết nối tài liệu nội bộ ([Kho tri thức](knowledge.md))**: Lưu chính sách, sổ tay và tệp PDF/Office trong Kho tri thức để agent tự động tra cứu và trích dẫn đoạn tài liệu chuẩn trong đúng phạm vi quyền của người gọi mà không sửa trực tiếp tài liệu gốc.
- **Tùy chọn cá nhân**: Mọi thành viên đã đăng nhập có thể mở **Personal settings › Agent** (`/main/me/agent`) để chọn agent mặc định riêng, mức suy luận, ưu tiên runtime và theo dõi mức sử dụng trong 30 ngày của bản thân.

## Ranh giới bảo mật

Dù agent chạy từ ngăn chat, nút bấm nhúng, widget trợ lý tùy biến hay quy trình nền, máy chủ luôn cưỡng chế ba ranh giới cứng trong mọi lượt chạy:

1. **Lấy giao quyền, không bao giờ leo thang**: Quyền hiệu lực luôn là phần giao giữa danh sách hành động được phép của agent và quyền thực tế của người dùng hiện tại. Mọi thứ người gọi không thể tự xem hay thực thi đều nằm ngoài tầm với của agent.
2. **Luôn áp dụng phạm vi dữ liệu theo dòng**: Truy vấn đi qua đúng bộ quy tắc dữ liệu của người gọi — quản lý khu vực chỉ thấy đơn hàng thuộc khu vực mình, nhân viên hỗ trợ chỉ thấy ticket được giao cho mình.
3. **Xác nhận từ con người và rào chắn `humanOnly`**: Các công cụ nhạy cảm (như gửi email, tạo yêu cầu nhập hàng hay sửa bản ghi quan trọng) luôn tạm dừng để chờ người yêu cầu nhấn đồng ý rõ ràng. Các thao tác rủi ro cao được đánh dấu `humanOnly` (như quyết định phê duyệt cuối cùng, đóng ticket hoặc đổi cấu hình bảo mật) bị chặn tuyệt đối với mọi agent.

## Yêu cầu coding agent nhúng agent nghiệp vụ

Hãy mô tả rõ với coding agent bạn muốn AI xuất hiện ở đâu và tương tác như thế nào — không cần gói gọn trong ngăn trò chuyện mặc định:

```prompt
Thêm hai tương tác AI gọn nhẹ không cần mở ngăn chat:
1. Trên biểu mẫu sản phẩm và phiếu hỗ trợ, thêm nút "Dịch" gọi Chat Agent chạy nền để dịch tiêu đề và mô tả sang tiếng Anh rồi điền vào bản nháp chưa lưu cho người dùng kiểm tra;
2. Ngay dưới các email khách hàng gửi đến, để Sales Agent tự động soạn thư trả lời dựa trên trạng thái đơn hàng và tồn kho thực tế, gắn nhãn "Waiting for you" để nhân viên kinh doanh xem lại và tự nhấn Gửi.
```

```prompt
Thêm nút "Ask Agent" trên trang chi tiết phê duyệt đơn hàng để Approval Agent tự nạp đơn hàng hiện tại, hạn mức tín dụng và lịch sử thanh toán của khách hàng nhằm rà soát rủi ro sơ bộ và ghi chú lại.
Nếu thiếu tồn kho, chỉ cho phép agent đề xuất yêu cầu nhập bổ sung sau khi người yêu cầu nhấn Approve trên thẻ xác nhận trực tiếp. Quyết định duyệt hay từ chối cuối cùng bắt buộc chỉ dành cho con người.
```

```prompt
Thêm một avatar trợ lý thu gọn được ("Sales Copilot") nổi ở góc dưới bên phải không gian làm việc Sales để tra cứu nhanh tiến độ chăm sóc khách hàng; đồng thời lập lịch cho Analytics Agent chạy âm thầm lúc 8:00 sáng mỗi ngày và gửi bản tin tổng hợp từng chi nhánh qua thông báo trong ứng dụng cho ban lãnh đạo.
```

## Tài liệu liên quan

- Kết nối LLM đám mây và nội bộ (nền móng cho Chat Agent): [Dịch vụ model](models.md)
- Kết nối máy chủ và công cụ lập trình (nền móng cho Coding Agent): [Runtime](runtimes.md)
- Quản lý quy trình chuẩn nghiệp vụ và phạm vi gắn skill: [Skills](skills.md)
- Cho agent tra cứu và trích dẫn tài liệu nhóm đúng phân quyền: [Kho tri thức](knowledge.md)
- Theo dõi lượng token tiêu thụ toàn đội và ước tính chi phí động: [Mức sử dụng và chi phí](usage.md)
- Tùy biến component giao diện và bố cục tương tác: [Thư viện component giao diện](ui-components.md)
- Mở API ứng dụng cho các ứng dụng AI bên ngoài: [CLI và MCP](cli-and-mcp.md)
- Hướng dẫn phát triển agent, ngữ cảnh và công cụ tùy chỉnh: [Phát triển › Plugin Agents](../../core/using-plugins/agents-and-knowledge/agents.md)
