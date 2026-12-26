---
title: "Quản lý các agent"
description: "Sales Expert và sáu agent chạy nền của NocoCRM: thời điểm chúng hoạt động, cách xử lý đề xuất, và cách quản trị viên thiết lập model, skill, chỉ dẫn cũng như Business guidance."
---

NocoCRM có một agent để bạn trò chuyện trực tiếp là [Sales Expert](assistant.md), cùng sáu agent làm việc ở chế độ nền. Mỗi agent chạy nền đảm nhận một mảng công việc riêng và đưa ra kết quả dưới dạng đề xuất để con người xem xét và quyết định.

Mở **AI › Agents** trên menu. Sales Expert nằm trong mục **Ask**, còn sáu agent tác nghiệp nằm trong mục **Works in the background**. Mỗi agent có một thẻ hiển thị trạng thái bật/tắt, số lượt chạy đang diễn ra, số lượt chạy và tỷ lệ chấp nhận trong 30 ngày gần nhất, cùng thời điểm chạy gần nhất. Form capture chỉ hoạt động khi bạn tạo bản ghi mới, nên thẻ của agent này không có các chỉ số trên.

![Trang Agents với thẻ của Sales Expert và từng agent tác nghiệp](https://static-docs.nocobase.com/v3/apps/crm/agent-work.webp)

| Agent | Nhiệm vụ |
| --- | --- |
| [Lead follow-up](lead-follow-up.md) | Đánh giá khách hàng tiềm năng và đề xuất bước tiếp theo, chủ động tra cứu công ty của khách hàng tiềm năng trên web khi cần; đồng thời đề xuất phương án gộp các khách hàng tiềm năng trùng lặp. |
| [Opportunity follow-up](opportunity-follow-up.md) | Đánh giá cơ hội và đề xuất bước tiếp theo, chủ động tra cứu công ty của cơ hội trên web khi cần; kiểm tra các điều khoản và đề xuất những phê duyệt cần gửi. |
| [Approval review](approval-review.md) | Phân tích yêu cầu phê duyệt cho người phê duyệt, kèm theo khuyến nghị và bản nháp nhận xét quyết định. |
| [Task preparation](task-preparation.md) | Giúp người phụ trách chuẩn bị vào buổi sáng diễn ra tác vụ; đồng thời sắp xếp gọn gàng kết quả tác vụ khi bạn hoàn tất. |
| [Company signals](company-signals.md) | Kiểm tra web hằng ngày để tìm tin tức về các công ty khách hàng, ghi nhận trên trang công ty và thông báo cho những người liên quan. |
| [Form capture](form-capture.md) | Chuyển văn bản bạn dán vào thành biểu mẫu tạo mới khách hàng tiềm năng hoặc cơ hội; tự động điền thông tin công ty mới từ web chỉ với tên công ty. |

<span id="automatic-triggers"></span>
## Trình kích hoạt tự động

Trang của mỗi agent liệt kê các trình kích hoạt của nó dưới mục **Runs automatically**, mỗi mục đều có công tắc bật/tắt riêng. Công tắc bên phải tiêu đề trang điều khiển toàn bộ agent, và bạn cũng có thể bật/tắt ngay trên thẻ của agent. Khi tất cả trình kích hoạt đều tắt, thẻ sẽ hiển thị **Manual only**. Mặc định, chỉ quản trị viên mới có quyền thay đổi các công tắc này.

Mọi trình kích hoạt đều được bật mặc định, ngoại trừ **The daily check**. Trình kiểm tra hằng ngày chạy mỗi sáng một lần và mặc định tắt; tiêu chí kiểm tra cụ thể được ghi trên trang của từng agent. Form capture không có trình kích hoạt mà được bật/tắt theo từng biểu mẫu; xem [Form capture](form-capture.md#when-to-use-it).

Dù trạng thái công tắc ra sao, bạn vẫn có thể chạy thủ công một agent bất cứ lúc nào: trên trang bản ghi, nhấp nút **Run** kèm tên agent, chẳng hạn **Run Lead follow-up**. Với Company signals, nhấp **Check now** ngay dưới tên công ty.

<span id="handle-suggestions"></span>
## Xử lý đề xuất

Mỗi đề xuất sẽ xuất hiện dưới dạng một thẻ trên dòng thời gian của bản ghi và nằm chờ trong trang [To decide](inbox.md) của người phụ trách.

- Nút chấp nhận sẽ nêu rõ hành động sắp thực hiện, chẳng hạn **Accept and plan the contact** hoặc **Accept and advance**. Nút **Accept all** sẽ liệt kê toàn bộ hành động trước khi thực thi. Trước khi chấp nhận, bạn có thể chỉnh sửa tên, thời gian, người phụ trách và mô tả của tác vụ dự kiến.
- **Ignore** bỏ qua đề xuất đó.
- Nhập yêu cầu điều chỉnh vào ô **Tell AI what to change**, agent sẽ tạo lại thẻ theo đúng ý bạn.
- **Discuss** mở [Sales Expert](assistant.md) kèm sẵn bản ghi và thẻ đề xuất này. Thao tác này không làm thay đổi dữ liệu nào.

Thay đổi mà bạn chấp nhận sẽ được ghi nhận trên bản ghi dưới dạng đề xuất AI đã được bạn xác nhận. Một thẻ chưa có ai xử lý sẽ được thay thế khi có đề xuất mới hơn.

<span id="models-skills-and-instructions"></span>
## Model, skill và chỉ dẫn

Mặc định, quản trị viên thiết lập các mục sau trong phần **Settings** trên trang của từng agent:

- **Model**: agent sử dụng model được chọn tại đây. Nếu không chọn, agent sẽ dùng model đầu tiên trong danh sách dịch vụ model. Riêng trên trang của Sales Expert, bạn sẽ chọn những model được phép dùng trong cuộc trò chuyện và model mặc định cho cuộc trò chuyện mới; xem [Chọn model cho cuộc trò chuyện](assistant.md#choose-the-conversation-models).
- **Skills**: các skill mà agent tuân theo trong mỗi lượt chạy. Bạn có thể chọn nhiều skill từ thư viện skill. Mặc định hệ thống chọn sẵn skill riêng của agent; nếu không chọn skill nào, agent sẽ chỉ làm việc dựa trên chỉ dẫn của nó.
- **Instructions**: quy tắc mà agent ưu tiên tuân theo đầu tiên trong mỗi lượt chạy. Khi đã chỉnh sửa chỉ dẫn, bạn có thể khôi phục về nguyên bản bằng **Restore the default**.

Những người dùng khác vẫn xem được model và skill mà agent đang dùng, nhưng không thấy phần chỉ dẫn và không thể chỉnh sửa các thiết lập này.

Model phải phản hồi trong vòng 8 phút, nếu không lượt chạy sẽ bị tính là thất bại. Các model suy luận sâu thường dễ gặp tình trạng hết thời gian chờ. Nếu điều này xảy ra thường xuyên, hãy chuyển sang một model nhanh hơn.

<span id="web-search"></span>
### Tìm kiếm trên web

Có bốn agent thực hiện tìm kiếm trên web: Company signals kiểm tra tin tức công ty, Form capture điền thông tin công ty mới, còn Lead follow-up và Opportunity follow-up tra cứu công ty của bản ghi trước khi theo dõi. Mỗi agent tìm kiếm bằng chính model của mình, và mức sử dụng tìm kiếm được ghi nhận dưới tên agent đó. [Sales Expert](assistant.md#ask-and-look-things-up) cũng tìm kiếm trên web trong cuộc trò chuyện khi bạn bật **Search the web**, sử dụng model đang chọn trong cuộc trò chuyện.

Tính năng tìm kiếm trên web chỉ hoạt động khi dịch vụ model là OpenAI, Anthropic, Google, DeepSeek, Alibaba Cloud (Qwen) hoặc Ollama Cloud, kết nối qua địa chỉ chính thức của nhà cung cấp. Tìm kiếm bằng model của nhà cung cấp khác sẽ thất bại.

<span id="business-guidance"></span>
## Business guidance

Business guidance mô tả cách công ty bạn bán hàng: bạn cung cấp gì, mức giá ra sao, khi nào cần theo dõi và khi nào cần xin phê duyệt. Mọi agent — ngoại trừ Company signals — đều lấy đây làm cơ sở xuất phát.

![Trang Business guidance](https://static-docs.nocobase.com/v3/apps/crm/guidance.webp)

Mở **System settings › AI › Business guidance** rồi nhấp **Edit**; nút **Business guidance** ở góc trên bên phải trang **AI › Agents** cũng dẫn thẳng tới đây. Nội dung được viết bằng Markdown. Hướng dẫn tích hợp sẵn cung cấp mẫu gồm các phần:

- **Hồ sơ công ty**: tên công ty, sản phẩm và dịch vụ, các phiên bản và mức giá, khách hàng mục tiêu và nhóm người ra quyết định điển hình. AI không bao giờ báo cho khách hàng một mức giá không có trong tài liệu này.
- **Theo dõi và phê duyệt**: thời gian cần liên hệ khách hàng tiềm năng mới, khi nào khách hàng tiềm năng hoặc cơ hội bị xem là chững lại, khi nào cần rà soát ngày chốt dự kiến và khi nào nên đề xuất gửi yêu cầu phê duyệt. Số ngày tuân theo cấu hình [Giới hạn thời gian](settings.md#time-limits).
- **Ranh giới bản ghi**: những điều AI không được phép suy đoán hay cam kết, cùng nguyên tắc mọi thay đổi đều phải chờ con người xác nhận.

Nút **Restore the default** sẽ đưa nội dung về lại bản mẫu ban đầu và phần bạn đã viết sẽ không thể khôi phục. Mặc định, chỉ quản trị viên mới có quyền chỉnh sửa Business guidance.

<span id="ai-working-language"></span>
## Ngôn ngữ làm việc của AI

Bạn có thể chọn ngôn ngữ này trong [Cài đặt nghiệp vụ](settings.md#defaults), từ 12 ngôn ngữ mà giao diện hỗ trợ. Các agent chạy nền sẽ viết thẻ đề xuất, phân tích phê duyệt, nội dung phản hồi do AI sắp xếp và tiêu đề tác vụ bằng ngôn ngữ này, giúp bản ghi AI của cả đội ngũ nhất quán với nhau. Trước khi bạn tự viết Business guidance riêng, bản hướng dẫn mẫu tích hợp sẵn cũng hiển thị theo ngôn ngữ này. Riêng Sales Expert sẽ trả lời bằng ngôn ngữ bạn dùng để trò chuyện với nó.

<span id="skills"></span>
## Skills

Skill là phương pháp làm việc mà agent tuân theo, được viết bằng Markdown. NocoCRM tích hợp sẵn các skill sau:

| Skill | Agent sử dụng |
| --- | --- |
| `lead-follow-up` | Lead follow-up |
| `opportunity-follow-up` | Opportunity follow-up, bao gồm các giai đoạn bán hàng và bằng chứng cần có ở từng giai đoạn |
| `approval-review` | Approval review, bao gồm các tiêu chuẩn phê duyệt |
| `task-preparation` | Task preparation |
| `company-signals` | Company signals |
| `form-capture` | Form capture |

Bạn có thể xem và chỉnh sửa chúng trong **System settings › AI › Skills**, hoặc nhấp trực tiếp vào tên skill trên trang của agent để mở. Mỗi lần lưu sẽ tạo một phiên bản mới, cho phép bạn so sánh và khôi phục các phiên bản trước đó. Ngay sau khi lưu, agent sẽ áp dụng phiên bản hiện tại lập tức.

Khi bạn nâng cấp NocoCRM, các skill tích hợp sẵn chưa từng bị chỉnh sửa sẽ được cập nhật lên phiên bản mới. Nếu đã có người lưu, khôi phục, đổi tên hoặc xóa một skill tích hợp sẵn, quá trình nâng cấp sẽ giữ nguyên nó.

## Hiệu suất hoạt động

Mục **How it did** trên trang của mỗi agent thống kê theo 7 ngày gần nhất, 30 ngày gần nhất hoặc toàn bộ thời gian: **Runs**, số đề xuất đã chấp nhận, bị bỏ qua, thất bại và **Acceptance rate** (tỷ lệ đề xuất được chấp nhận trên tổng số đề xuất đã xử lý). Riêng Company signals hiển thị **Checks**, **Signals found**, **Dismissed**, **Failed checks** và **Dismiss rate**.

Phía dưới, mục **Runs** liệt kê mọi lượt chạy trên các bản ghi bạn có quyền xem, sắp xếp từ mới nhất. Bạn có thể lọc theo trạng thái — chẳng hạn **Waiting** — để tìm các đề xuất đang chờ quyết định.

Khi có lượt chạy đang diễn ra, cả mục **Agents** trên menu lẫn thẻ của agent đều hiển thị số lượng đang xử lý. Các lượt gọi model được ghi nhận theo tên từng agent tại **System settings › AI › Usage**.
