---
title: Dịch vụ model
metaDescription: "Kết nối 9 nhà cung cấp LLM đám mây và cục bộ có sẵn cùng các cổng tương thích OpenAI trong NocoBase 3, quản lý model chat, embedding và rerank, tự động tạo Chat Agent khi lưu và mã hóa API key bằng khóa chính của ứng dụng."
---

**Dịch vụ model** là **nền móng model** bên trong NocoBase 3, cung cấp năng lực cho [Chat Agent](business-agents.md), truy xuất ngữ nghĩa trong [Kho tri thức](knowledge.md) và các tác vụ suy luận nghiệp vụ chạy nền — song song với [Runtime](runtimes.md) dành cho Coding Agent. Bạn có thể quản lý tập trung các LLM đám mây lẫn model tự triển khai cục bộ (như Ollama hoặc vLLM) trên cùng một bảng điều khiển để các phân hệ nghiệp vụ không phải tự xoay xở từng key hay SDK riêng lẻ.

- **Quản trị hệ thống**: **System settings › AI › Model services** (`/main/settings/models`)

![Danh sách System settings › AI › Model services hiển thị OpenAI, Anthropic, Google Gemini, DeepSeek, Ollama nội bộ và vLLM tương thích OpenAI kèm số lượng model đang bật và trạng thái](https://static-docs.nocobase.com/v3/manual/foundation/ai-models.webp)

## Nhà cung cấp và loại model được hỗ trợ

Hệ thống tích hợp sẵn chín loại nhà cung cấp và bạn có thể thêm nhiều cấu hình cho cùng một nhà cung cấp (phục vụ tách môi trường hoặc tài khoản thanh toán). **Coding Agent** sử dụng thông tin đăng nhập trực tiếp của các công cụ lập trình trên [runtime](runtimes.md) của mình, không tiêu thụ dịch vụ model cấu hình tại đây.

| Loại nhà cung cấp | Endpoint mặc định | API key | Loại model hỗ trợ |
| --- | --- | --- | --- |
| **OpenAI** | `https://api.openai.com/v1` | Bắt buộc | Chat, Embedding |
| **Anthropic** | `https://api.anthropic.com/v1` | Bắt buộc | Chat |
| **Google Gemini** | `https://generativelanguage.googleapis.com/v1beta` | Bắt buộc | Chat, Embedding |
| **DeepSeek** | `https://api.deepseek.com` | Bắt buộc | Chat |
| **Alibaba Qwen** | `https://dashscope.aliyuncs.com/compatible-mode/v1` | Bắt buộc | Chat, Embedding |
| **Moonshot Kimi** | `https://api.moonshot.ai/v1` | Bắt buộc | Chat |
| **Ollama** | `http://127.0.0.1:11434/api` | Tùy chọn (đám mây) | Chat, Embedding |
| **Cohere** | `https://api.cohere.com/v2` | Bắt buộc | Chat, Embedding, Rerank |
| **OpenAI-compatible** | URL `http(s)://` nhập thủ công | Tùy chọn | Chat, Embedding, Rerank |

Mỗi loại model đảm nhiệm một vai trò riêng:

- **Chat**: Cung cấp năng lực cho [Chat Agent](business-agents.md), hỗ trợ soạn nội dung biểu mẫu bằng AI và suy luận nền theo lịch hoặc theo sự kiện.
- **Embedding**: Tạo vector ngữ nghĩa phục vụ đánh chỉ mục và tìm kiếm tương đồng trong [Kho tri thức](knowledge.md).
- **Rerank**: Chấm điểm lại các đoạn văn bản ứng viên ban đầu từ kho tri thức để tăng độ chính xác của kết quả truy xuất.

<span id="setup-and-operational-essentials"></span>
## Lưu ý khi thiết lập và vận hành

Nhấn **Add service**, chọn nhà cung cấp và điền thông tin xác thực. Năm điểm sau sẽ giúp việc cấu hình diễn ra suôn sẻ:

- **Lấy danh sách model tự động hoặc thêm theo Model ID**: Tải danh sách model khả dụng ngay sau khi nhập API key, hoặc nhập thủ công **Model ID** đối với các model thử nghiệm hay cổng nội bộ. Để trống Base URL nếu dùng endpoint chính thức, hoặc điền địa chỉ proxy của bạn.
- **Tự động tạo Chat Agent khi lưu**: Khi một dịch vụ đang bật có các model chat mới được chọn, thao tác lưu sẽ mặc định chọn sẵn "Add Chat Agents" và tự động tạo các [Chat Agent](business-agents.md) tương ứng — không cần cấu hình lặp lại trên trang Agents.
- **Kiểm tra ở cấp dịch vụ và từng model**: Chạy kiểm tra kết nối ngay trên bản cấu hình nháp chưa lưu, hoặc kiểm tra riêng từng dòng model để phát hiện sớm trường hợp phân loại nhầm loại model.
- **Giữ ổn định số chiều embedding**: Model embedding cho phép tùy chọn số chiều (`1–8192`). Khi kho tri thức đã xây dựng chỉ mục ngữ nghĩa, tránh thay đổi số chiều của model đó nếu chưa có kế hoạch lập lại chỉ mục.
- **Mã hóa khóa và tắt dịch vụ an toàn**: API key được mã hóa bằng khóa chính của ứng dụng (`secrets.keys`, xem [Cấu hình ứng dụng](../operations/configuration.md)) và không bao giờ gửi ngược về trình duyệt. Việc tắt một dịch vụ hoặc bỏ chọn model sẽ tạm dừng các Chat Agent phụ thuộc cho tới khi bật lại; xóa dịch vụ vẫn giữ nguyên lịch sử hội thoại, nhật ký sử dụng và quy tắc đơn giá để đối soát.

> [!NOTE] Tách bạch vai trò và chỉnh sửa chỉ dành cho người thật (`humanOnly`)
> **Dịch vụ model** và [Mức sử dụng và đơn giá](usage.md) tách riêng quyền xem và quyền quản lý — bộ phận tài chính có thể theo dõi chi phí mà không cần tiếp cận khóa nhà cung cấp. Các thao tác thêm, sửa hoặc xóa dịch vụ và API key được gắn nhãn `humanOnly`, bắt buộc thực hiện trong phiên trình duyệt tương tác (không thể gọi qua API key).

## Điều hướng model theo mức độ nhạy cảm với Coding Agent

```prompt
Thêm tính năng quét rủi ro tự động cho phân hệ rà soát hợp đồng: mỗi khi có hợp đồng mới được tải lên, chạy ngầm model "On-prem Ollama" đã cấu hình để trích xuất các điều khoản chính, tổng giá trị và rủi ro vi phạm vào trường tóm tắt rủi ro của hợp đồng. Tuyệt đối không gửi nội dung hợp đồng ra các model đám mây bên ngoài.
```

## Tài liệu liên quan

- Cấu hình Chat Agent chạy trên các model này: [Agent nghiệp vụ](business-agents.md)
- Kết nối máy chủ và công cụ lập trình cho Coding Agent: [Runtime](runtimes.md)
- Quản lý bảng giá model và theo dõi mức tiêu thụ của nhóm: [Mức sử dụng và đơn giá](usage.md)
- Bật tìm kiếm ngữ nghĩa với model embedding và rerank: [Kho tri thức](knowledge.md)
- Quản lý mã hóa và xoay vòng `secrets.keys`: [Cấu hình ứng dụng](../operations/configuration.md)
- Tài liệu lập trình viên về cổng model thống nhất: [Phát triển › Plugin Agents](../../core/using-plugins/agents-and-knowledge/agents.md)
