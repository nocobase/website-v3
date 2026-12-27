---
title: "Các agent"
description: "Trang Agents của NocoITAM: Asset Steward và bốn agent chạy nền, thời điểm chúng hoạt động, cách xử lý đề xuất và cách thiết lập model, skill, chỉ dẫn cùng Business guidance."
---

NocoITAM có một agent để bạn trò chuyện trực tiếp là [Asset Steward](assistant.md), cùng bốn agent làm việc ở chế độ nền. Chúng chỉ đưa ra đề xuất hoặc điền sẵn biểu mẫu; người phụ trách luôn là người quyết định chấp nhận hay lưu lại.

| Agent | Nhiệm vụ | Nơi hiển thị kết quả |
| --- | --- | --- |
| [Asset Steward](assistant.md) | Trả lời câu hỏi về sổ tài sản và chuyển các thay đổi bạn cần thành một phương án để chạy sau khi bạn xác nhận. | Khung trò chuyện, ô hỏi nhanh ở cuối các trang và thanh tìm kiếm toàn cục |
| [Approval assistant](approval-review.md) | Khi có đơn mua hàng hoặc đợt thanh lý gửi phê duyệt, phân tích yêu cầu cho người phê duyệt, khuyến nghị quyết định và soạn sẵn nhận xét quyết định. | Mục **To decide** của người phê duyệt và thẻ **Waiting on you** trên trang yêu cầu |
| [MDM difference follow-up](mdm-follow-up.md) | Sau mỗi đợt đồng bộ từ MDM, chuyển các sai lệch trên trang MDM review thành phương án xử lý cụ thể. | Mục **To decide** của người phụ trách thiết bị và IT Asset Manager, cùng trang **MDM review** |
| [Onboarding suggestions](onboarding-suggestions.md) | Chọn thiết bị, phụ kiện và bản quyền phần mềm từ tồn kho cho nhân viên mới kèm lời giải thích lý do. | Thẻ **Onboarding** của nhân viên mới |
| [Form capture](form-capture.md) | Chuyển báo giá, phiếu giao hàng, hóa đơn, tài liệu sản phẩm hoặc báo cáo sửa chữa bạn dán hay tải lên thành biểu mẫu mua sắm, nhận hàng, model, sửa chữa hoặc thanh lý. | Ngay trên biểu mẫu bạn đang điền |

Ngoài ra, AI còn trực tiếp hỗ trợ một số tác vụ ngay trên các trang như chẩn đoán sửa chữa; xem [AI trên các trang](assistant.md#ai-on-the-pages).

<span id="the-agents-page"></span>
## Trang Agents

Mở **Agents** trên menu. Asset Steward nằm trong mục **Ask**, còn bốn agent còn lại nằm trong mục **Works in the background**, mỗi agent một thẻ riêng.

![Trang Agents với thẻ của Asset Steward và từng agent chạy nền](https://static-docs.nocobase.com/v3/apps/itam/agents.webp)

Mỗi thẻ hiển thị công tắc bật/tắt cùng trạng thái của agent: **On**, **Manual only** khi agent đang bật nhưng mọi trình kích hoạt tự động đều tắt, hoặc **Off**. Thẻ của agent chạy nền còn hiển thị số lượt chạy trong 30 ngày gần nhất và thời điểm chạy gần nhất, kèm tỷ lệ chấp nhận đối với những agent tạo đề xuất chờ quyết định; riêng thẻ Form capture hiển thị danh sách biểu mẫu mà nó được bật thay cho các chỉ số trên. Nhấp vào thẻ để mở trang riêng của agent, nơi bạn thiết lập cấu hình và xem lịch sử các lượt chạy.

Khi chưa có model nào được thiết lập, biểu ngữ **No AI model is set up yet** sẽ hiện ở đầu trang, kèm nút **Set up model services** dành cho quản trị viên.

Việc bật/tắt agent và thay đổi cấu hình đòi hỏi quyền chỉnh sửa cài đặt nghiệp vụ — mặc định cả IT Asset Manager và IT Support đều có quyền này. Những người khác có thể xem model và skill của từng agent chạy nền nhưng không thể thay đổi.

<span id="automatic-triggers"></span>
## Trình kích hoạt tự động

Trên trang của Approval assistant hoặc MDM difference follow-up, mục **Runs automatically** liệt kê các trình kích hoạt tương ứng, mỗi trình kích hoạt có công tắc riêng và đều bật mặc định. Công tắc trên thẻ của agent dùng để bật hoặc tắt toàn bộ agent.

| Agent | Trình kích hoạt | Thời điểm chạy |
| --- | --- | --- |
| Approval assistant | **Sent for approval** | Khi một đơn mua hàng hoặc đợt thanh lý được gửi đến người phê duyệt |
| MDM difference follow-up | **After an MDM sync** | Sau đợt đồng bộ hằng đêm lúc 01:30 và sau khi có người nhấp **Sync now** trong cài đặt MDM |

Bất kể các công tắc đang đặt thế nào, bạn luôn có thể chạy thủ công hai agent này bất cứ lúc nào: người phê duyệt nhấp **Review** hoặc **Review again** trên trang yêu cầu; trên trang MDM review, nhấp **MDM difference follow-up**, hoặc nhấp **Run again** trên thẻ xử lý hiện có.

Hai agent còn lại không có trình kích hoạt tự động:

- Onboarding suggestions chỉ chạy khi người phụ trách nhận việc nhấp **Choose**; xem [Onboarding suggestions](onboarding-suggestions.md).
- Trang của Form capture liệt kê mục **Where it is used**: **Purchasing**, **Receiving**, **Catalog**, **Repairs** và **Disposals**, mỗi nhóm có công tắc bật/tắt riêng; xem [Form capture](form-capture.md#where-it-is-used).

Một lượt chạy chưa hoàn tất sau 10 phút sẽ được tính là thất bại.

<span id="handle-suggestions"></span>
## Xử lý đề xuất

Các đề xuất của Approval assistant và MDM difference follow-up chờ bạn dưới dạng thẻ. Mục [To decide](inbox.md#to-decide) trên menu liệt kê tất cả những đề xuất đang chờ bạn xử lý. Chính thẻ đó cũng xuất hiện ngay trên bản ghi: thẻ của Approval assistant nằm trong mục **Waiting on you** ngay dưới tiêu đề yêu cầu, còn thẻ của MDM difference follow-up nằm trong tab tương ứng trên trang MDM review.

| Agent | Bạn có thể |
| --- | --- |
| Approval assistant | Chỉnh sửa bản nháp nhận xét quyết định rồi chọn **Approve** hoặc **Reject**; chọn **Dismiss** để gác đề xuất này và tự quyết định; hoặc nhấp **Revise**, ghi rõ điểm muốn thay đổi để agent lập lại đề xuất. Xem [Approval assistant](approval-review.md). |
| MDM difference follow-up | Đánh dấu các bước muốn thực hiện rồi nhấp **Carry out**; chọn **Not now** để tạm gác phương án; và tự xử lý thủ công các mục còn lại mà phương án liệt kê. Xem [MDM difference follow-up](mdm-follow-up.md). |

Không có gì trong sổ tài sản thay đổi trước khi bạn quyết định. Các thay đổi bạn chấp nhận được thực thi dưới danh nghĩa và quyền hạn của chính bạn. Một đề xuất chưa có ai xử lý sẽ bị thay thế bởi đề xuất mới hơn trên cùng bản ghi. Nếu yêu cầu đã được quyết định hoặc bị thu hồi ở nơi khác, đề xuất sẽ được đánh dấu **Handled elsewhere**.

<span id="models-skills-and-instructions"></span>
## Model, skill và chỉ dẫn

### Dịch vụ model

Thêm các dịch vụ model và nhập khóa API trong **System settings › AI › Model services**, chẳng hạn DeepSeek, OpenAI, Claude, Gemini hoặc Qwen.

Bạn cũng có thể khai báo dịch vụ model dưới khóa `ai.llmServices` trong tệp `config.yml` của máy chủ. Khi ứng dụng khởi động và trang Model services chưa có dịch vụ nào trùng tên, hệ thống sẽ tạo dịch vụ từ cấu hình đó đúng một lần; sau đó mọi thiết lập trên trang Model services là nguồn áp dụng chính thức, và các chỉnh sửa về sau trong `config.yml` không còn hiệu lực. Khóa API được lưu ở dạng mã hóa, yêu cầu phải cấu hình `secrets.keys` trong `config.yml`.

### Asset Steward

Nhấp **Asset Steward** trên trang Agents, chỉnh sửa trong thẻ **Settings** rồi nhấp **Save**:

| Thiết lập | Tác dụng |
| --- | --- |
| **Available models** | Các model được phép dùng để trả lời trong cuộc trò chuyện, chọn từ các dịch vụ model đang bật. Cần chọn ít nhất một model. |
| **Default model** | Model khởi đầu cho mỗi cuộc trò chuyện mới; người dùng có thể đổi sang model khác ngay trong cuộc trò chuyện. **Automatic** sẽ dùng model khả dụng đầu tiên. |
| **Ask box at the bottom of pages** | Hiển thị ô hỏi nhanh ở cuối các trang cho tất cả mọi người. Khi tắt, người dùng mở Asset Steward qua nút trò chuyện ở góc trên bên phải. |

Mặc định, chỉ quản trị viên hệ thống mới có quyền thay đổi danh sách model khả dụng và model mặc định.

Công tắc bên cạnh tên Asset Steward sẽ tắt agent này đối với tất cả mọi người: ô hỏi nhanh, nút trò chuyện ở góc trên bên phải cùng các lối tắt AI trên trang sẽ bị ẩn và hệ thống từ chối mở cuộc trò chuyện mới.

### Các agent chạy nền

Trang của từng agent chạy nền đều có thẻ **Settings**. Thay đổi có hiệu lực sau khi bạn nhấp **Save**:

- **Model**: chọn **Default** để dùng model trò chuyện mặc định của hệ thống (hiển thị trong ngoặc đơn), hoặc chọn riêng một model khác cho agent này.
- **Skill**: các skill trong thư viện skill mà mỗi lượt chạy sẽ tuân theo sau phần chỉ dẫn. Hệ thống chọn sẵn các skill riêng của agent; nếu không chọn skill nào, agent chỉ tuân theo phần chỉ dẫn.
- **Instructions**: phần hướng dẫn mở đầu cho mỗi lượt chạy. Bạn có thể viết lại theo nhu cầu.

Nhấp **Restore the default** để khôi phục nguyên bản danh sách skill hoặc chỉ dẫn ban đầu.

![Trang cấu hình của Approval assistant](https://static-docs.nocobase.com/v3/apps/itam/approval-assistant.webp)

### Tìm kiếm web

Tính năng tìm kiếm web sử dụng khả năng tìm kiếm tích hợp sẵn của model thông qua khóa API của chính dịch vụ model đó. Tính năng hoạt động với các dịch vụ model DeepSeek, OpenAI, Claude, Gemini và Qwen sử dụng địa chỉ chính thức của nhà cung cấp; model tự triển khai không thể tìm kiếm web.

Khi có model đáp ứng điều kiện này, AI organise sẽ tra cứu web trước khi bạn tạo model, sản phẩm phần mềm hoặc hãng sản xuất, đồng thời Asset Steward có thể tìm kiếm trên web và dẫn link tới các trang đã tham khảo. Nếu không có, các tính năng này chỉ trả lời từ kiến thức sẵn có của model, và Asset Steward sẽ thông báo rõ điều đó.

### Skills

Skill là phương pháp làm việc dạng Markdown để agent tuân theo. NocoITAM tích hợp sẵn các skill sau:

| Skill | Agent sử dụng |
| --- | --- |
| `approval-review` | Approval assistant |
| `device-sync` | MDM difference follow-up; Asset Steward cũng dùng để giải thích sai lệch MDM |
| `form-capture` | Form capture: tạo mới đơn mua hàng, hãng sản xuất, danh mục và nút **Parse a document** trên đơn mua hàng nháp |
| `product-lookup` | Form capture: tạo mới hoặc tinh chỉnh model và sản phẩm phần mềm |
| `delivery-matching` | Form capture: nhận hàng từ phiếu giao hàng |
| `onboarding` | Asset Steward khi chuẩn bị thiết bị cho nhân viên mới |
| `offboarding` | Asset Steward khi thu hồi tài sản của người nghỉ việc |

Onboarding suggestions viết phương pháp làm việc ngay trong phần chỉ dẫn nên không có skill riêng. Mỗi biểu mẫu chỉ đọc đúng một skill của Form capture tương ứng với biểu mẫu đó.

Xem và chỉnh sửa các skill tại **System settings › AI › Skills**. Mỗi lần lưu sẽ tạo một phiên bản mới, và agent luôn dùng phiên bản mới nhất. Khi bạn nâng cấp NocoITAM, những skill dựng sẵn chưa bị chỉnh sửa sẽ tự động cập nhật lên bản mới; các skill bạn đã sửa vẫn giữ nguyên nội dung bạn đã lưu.

<span id="ai-working-language"></span>
### Ngôn ngữ làm việc của AI

Nội dung do các tác vụ chạy nền viết ra (chẩn đoán sửa chữa, chẩn đoán thanh lý, AI organise, đề xuất của Approval assistant và MDM difference follow-up) sử dụng **AI working language** được thiết lập trong [tab General](settings.md#general). Riêng Asset Steward sẽ trả lời bằng chính ngôn ngữ bạn dùng để hỏi.

<span id="business-guidance"></span>
## Business guidance

Business guidance mô tả quy tắc nội bộ của công ty bạn: đặc thù doanh nghiệp, trang bị tiêu chuẩn, ngân sách, chu kỳ thay thế và những hạng mục cần phê duyệt. Asset Steward đọc tài liệu này trong mọi cuộc trò chuyện và các agent chạy nền cũng làm việc dựa theo đó.

![Trang Business guidance](https://static-docs.nocobase.com/v3/apps/itam/guidance.webp)

Mở **System settings › AI › Business guidance** rồi nhấp **Edit**; nút **Business guidance** ở góc trên bên phải trang **Agents** cũng dẫn tới đây. Bạn soạn nội dung bằng Markdown. Ngay khi lưu, nội dung sẽ áp dụng từ cuộc trò chuyện và lượt chạy tiếp theo. Để trống nếu không muốn dùng.

Bản cài đặt mới có sẵn một bản mẫu bằng ngôn ngữ mặc định của hệ thống gồm các mục dưới đây để bạn sửa lại theo quy định của công ty:

- **Nhận việc**: ưu tiên dùng tồn kho trước khi mua mới, đặt trước trước ngày nhận việc và cấp phát vào ngày làm việc đầu tiên. Danh mục thiết bị tiêu chuẩn cụ thể được lưu tại **Onboarding kits** trong **Reference data › Departments**.
- **Thay thế hay sửa chữa**: tận dụng bảo hành của hãng khi còn hạn; ưu tiên thay mới laptop và máy tính để bàn sau 4 năm sử dụng hoặc khi hỏng hóc thường xuyên sau hết bảo hành; đề xuất thanh lý khi báo giá sửa chữa vượt quá nửa giá trị sổ sách.
- **Mua sắm và phê duyệt**: cả đơn mua hàng và đợt thanh lý đều cần phê duyệt; thu hồi suất bản quyền nhàn rỗi trước khi mua thêm phần mềm; nêu rõ lý do với các thiết bị và gói thuê bao giá trị cao.
- **Nghỉ việc**: thu hồi toàn bộ tài sản vào ngày làm việc cuối cùng, vô hiệu hóa tài khoản trên trang quản trị của từng phần mềm và xóa sạch dữ liệu thiết bị trước khi cấp phát lại hoặc thanh lý.
- **Đặt tên**: quy chuẩn định dạng tên thiết bị.

Nút **Restore default** khôi phục lại bản mẫu ban đầu; nội dung bạn đã viết sẽ không thể khôi phục.

Business guidance chỉ là tài liệu hướng dẫn cho AI, không phải quy tắc cưỡng chế của hệ thống. Ví dụ, nếu bạn ghi "đơn mua hàng vượt quá 50.000 cần CFO phê duyệt", Approval assistant sẽ đưa ra khuyến nghị theo đúng quy tắc đó, nhưng luồng phê duyệt của hệ thống không tự thay đổi; ai có quyền làm người phê duyệt được cấu hình trong [Cài đặt nghiệp vụ](settings.md#who-may-approve).

Mặc định, cả IT Asset Manager và IT Support đều có quyền chỉnh sửa Business guidance.

## Hiệu quả hoạt động

Trên trang của Approval assistant, MDM difference follow-up và Onboarding suggestions, mục **How it did** hiển thị số lượt chạy và lượt thất bại trong 7 hoặc 30 ngày gần nhất. Với Approval assistant và MDM difference follow-up, mục này còn hiển thị **Accepted**, **Dismissed**, **Waiting** và **Acceptance rate** (tỷ lệ đề xuất được chấp nhận trên tổng số đề xuất đã xử lý).

Phía dưới, mục **Runs** liệt kê các lượt chạy trong 90 ngày gần nhất trên những bản ghi bạn có quyền xem, sắp xếp mới nhất trước và hỗ trợ lọc theo trạng thái. Nội dung chi tiết của đề xuất chỉ hiển thị với người có trách nhiệm quyết định; người khác chỉ thấy trạng thái lượt chạy. Lượt chạy thất bại sẽ ghi rõ nguyên nhân, chẳng hạn không có model khả dụng, không đọc được phản hồi của model hoặc quá thời gian chờ.

Form capture không lưu danh sách lượt chạy; trang của agent này hiển thị tình hình nhận hàng từ phiếu giao hàng thay thế; xem [Nhận hàng từ phiếu giao hàng](form-capture.md#receiving-from-delivery-notes). Toàn bộ lượt gọi model đều được ghi nhận theo tên từng agent tại **System settings › AI › Usage**.
