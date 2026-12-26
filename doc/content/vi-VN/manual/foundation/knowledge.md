---
title: Kho tri thức
metaDescription: "Lưu trữ chính sách, sổ tay và tài liệu nhóm trong Kho tri thức của NocoBase 3: tổ chức đa không gian có kế thừa, Markdown có phiên bản, tự động trích xuất văn bản từ tệp, đề xuất và duyệt thay đổi, tìm kiếm toàn văn kèm tùy chọn chỉ mục ngữ nghĩa cùng phân quyền ba lớp."
---

NocoBase 3 tích hợp sẵn phân hệ **Kho tri thức** độc lập để cả đội ngũ lẫn các agent nghiệp vụ cùng đọc chung một nguồn chính sách, quy trình chuẩn và sổ tay sản phẩm luôn được cập nhật. Phân hệ này **không phụ thuộc vào AI hay Agent** — bạn có thể dùng thuần túy như một trung tâm tài liệu nội bộ. Khi kết hợp cùng [Agent nghiệp vụ](business-agents.md), agent tự động tra cứu và trích dẫn tài liệu trong đúng phạm vi quyền của người dùng hiện tại, đồng thời gửi đề xuất thay đổi để con người xem xét thay vì tự ý chỉnh sửa.

- **Khả dụng**: Được cài sẵn trong bản mẫu mặc định và Enterprise (mặc định tắt); bật thông qua [Plugin](plugins.md) hoặc nhờ coding agent kích hoạt.
- **Lối vào mặc định**: Mục **Knowledge** trên menu chính (`/main/knowledge`), hoặc nhúng trực tiếp trong các trang dự án và nghiệp vụ.

## Bố cục không gian làm việc và các không gian tri thức

![Không gian làm việc Kho tri thức với chú thích cho tìm kiếm và hàng đợi chờ duyệt, cây đa không gian có biểu tượng khóa hạn chế và tài liệu Markdown có phiên bản kèm trạng thái đã xác minh](https://static-docs.nocobase.com/v3/manual/foundation/knowledge-workspace-annotated.webp)

1. **Tìm kiếm và hàng đợi chờ duyệt**: Nhấn `⌘K` / `Ctrl+K` để tìm kiếm tức thì xuyên suốt các không gian; biên tập viên rà soát các đề xuất do thành viên và agent gửi lên tại **Pending review**.
2. **Cây đa không gian và cơ chế kế thừa**: Tổ chức nội dung thành các không gian theo công ty, phòng ban, dự án hoặc khách hàng với thư mục, bài viết Markdown và tệp tải lên (tối đa 4 cấp lồng nhau). Một không gian nghiệp vụ có thể **kế thừa** không gian dùng chung của công ty để các chính sách xuất hiện ở chế độ chỉ đọc ngay trong cây thư mục và kết quả tìm kiếm mà không cần sao chép trùng lặp; các nút bị giới hạn quyền sẽ hiện biểu tượng ổ khóa.
3. **Markdown có phiên bản và trạng thái xác minh**: Mỗi lần lưu đều tạo một phiên bản bất biến có cơ chế chống ghi đè xung đột và hỗ trợ xem khác biệt dạng nối tiếp hoặc song song. Biên tập viên có thể đánh dấu tài liệu là **Verified** (ghi nhận người rà soát và ngày xác minh mà không tăng số phiên bản) để dễ nhận ra tài liệu lỗi thời, hoặc lưu trữ và khôi phục các mục cũ bất cứ lúc nào.

## Tải lên tệp và duyệt đề xuất thay đổi

- **Tải lên có quản lý kèm tự động trích xuất văn bản**: Kéo thả tệp vào không gian (lưu qua [Lưu trữ tệp](file-storage.md), giới hạn mặc định `100 MiB`) và tiến trình chạy nền sẽ tự động trích xuất văn bản có thể tìm kiếm từ **PDF, DOCX/DOC, XLSX/XLS/XLSM, CSV, PPTX, TXT, MD và JSON**. Ảnh và PDF dạng scan được lưu nguyên bản (không chạy OCR) để xem trước và tải xuống theo đúng quyền.
- **Đề xuất trước, xuất bản sau khi duyệt**: Người đọc có quyền đề xuất — hoặc agent hành động thay họ — có thể gửi đề xuất **tạo tài liệu mới**, **chỉnh sửa/thay thế** hoặc **xác nhận còn hiệu lực** kèm lý do cụ thể. Biên tập viên xem phần khác biệt theo từng dòng (dạng nối tiếp hoặc chia đôi) rồi chọn **Accept** (tạo phiên bản mới) hoặc **Reject**; nếu tài liệu đã bị sửa trong thời gian chờ duyệt, hệ thống sẽ cảnh báo lệch phiên bản để tránh ghi đè mất các thay đổi mới hơn.

![Màn hình duyệt đề xuất của Kho tri thức hiển thị nổi bật khác biệt theo từng dòng, nút chuyển chế độ xem nối tiếp/chia đôi và các nút từ chối hoặc chấp nhận](https://static-docs.nocobase.com/v3/manual/foundation/knowledge-proposal.webp)

## Tìm kiếm toàn văn và tùy chọn lập chỉ mục ngữ nghĩa

- **Tìm kiếm toàn văn sẵn dùng ngay**: Không cần cơ sở dữ liệu vector hay LLM để bắt đầu. Bài viết và văn bản trích xuất từ tệp được tách đoạn tự động theo cấu trúc tiêu đề (không cắt ngang khối code hay bảng biểu); quản trị viên không gian có thể tùy chỉnh cách tách đoạn và kiểm tra thứ hạng truy hồi qua **Search test**.
- **Chỉ mục ngữ nghĩa toàn cục (tùy chọn)**: Khi kho tài liệu lớn dần, hãy cấu hình `knowledge.indexing` trong `config.yml` và chọn một embedding model từ [Dịch vụ model](models.md):
  - **`sqlite-vec`**: Lưu vector trong một tệp SQLite cục bộ mà không cần cài thêm dịch vụ nào — lý tưởng cho mô hình triển khai đơn bản sao.
  - **`pgvector`**: Dùng chung vector qua tiện ích `vector` của PostgreSQL — lý tưởng cho cụm triển khai nhiều bản sao.
- **Tái lập chỉ mục không gián đoạn**: Khi bật lập chỉ mục hoặc đổi model, hệ thống tái dựng chỉ mục ở chế độ nền (hỗ trợ thử lại từng mục) trong khi chỉ mục cũ vẫn tiếp tục phục vụ; nếu chỉ mục ngữ nghĩa tắt hoặc tạm gián đoạn, tìm kiếm toàn văn vẫn vận hành bình thường.

## Tích hợp agent và phân quyền ba lớp

Khi bật [Agent nghiệp vụ](business-agents.md), agent sẽ tự động tra cứu các đoạn tài liệu liên quan mỗi khi câu hỏi chạm đến chính sách hay quy trình (và có thể cấu hình buộc tra cứu ở mọi lượt với các vai trò hỗ trợ chuyên trách). Quy tắc truy cập được cưỡng chế nhất quán trên duyệt tài liệu, tìm kiếm, tải xuống và lời gọi từ agent:

| Lớp quyền | Nơi cấu hình | Phạm vi kiểm soát |
| --- | --- | --- |
| **Quyền theo vai trò** | [System settings › Roles and permissions](roles-and-permissions.md) | Quyền mở menu và các hành động **Read, Propose, Edit, Manage** áp dụng cho các không gian liên quan hoặc toàn bộ không gian |
| **Quyền theo nút tài liệu** | Hộp thoại **Permissions** trên từng thư mục, bài viết hoặc tệp | Mặc định kế thừa từ nút cha; chuyển sang **Only people in this list** để thu hẹp đối tượng truy cập (hiện biểu tượng khóa; quản trị viên không gian vẫn giữ quyền quản lý) |
| **Quyền chỉ mục toàn cục** | [Vai trò và phân quyền](roles-and-permissions.md) (tab System settings) | Tách riêng quyền **View**, **Configure** và **Rebuild** cho chỉ mục ngữ nghĩa toàn ứng dụng |

**Hàng rào cho agent**: Agent kế thừa chính xác quyền không gian và quyền nút của người gọi, không bao giờ thấy tài liệu bị hạn chế hay đã lưu trữ, không được tải xuống tệp nhị phân gốc, và chỉ được phép đọc cùng gửi đề xuất thay đổi (mặc định tối đa 3 đề xuất mỗi lượt chạy) — tuyệt đối không được tự sửa, lưu trữ, đổi phân quyền hay phê duyệt đề xuất.

## Yêu cầu coding agent thiết lập các không gian tri thức

```prompt
Bật phân hệ Kho tri thức và thêm vào thanh điều hướng chính.
Tạo một không gian "Chính sách công ty" cho phép mọi thành viên đọc và chỉ quản trị viên được sửa, đồng thời tự động tạo một không gian tri thức riêng cho từng dự án mà thành viên dự án có quyền chỉnh sửa và kế thừa không gian "Chính sách công ty".
```

```prompt
Cấu hình để trợ lý hỗ trợ trực tuyến luôn tra cứu không gian tri thức "Tài liệu sản phẩm" trước khi trả lời câu hỏi của khách hàng và trích dẫn rõ các đoạn tương ứng. Nếu phát hiện quy trình đã lỗi thời, chỉ cho phép trợ lý gửi đề xuất thay đổi kèm lý do để product owner rà soát.
```

## Tài liệu liên quan

- Cho agent tra cứu và trích dẫn tri thức trong phạm vi quyền của người dùng: [Agent nghiệp vụ](business-agents.md)
- Kết nối model embedding và rerank: [Dịch vụ model](models.md)
- Cấu hình hành động trên không gian và quyền chỉ mục toàn cục: [Vai trò và phân quyền](roles-and-permissions.md)
- Cấu hình ổ đĩa lưu trữ tệp và giới hạn tải lên: [Lưu trữ tệp](file-storage.md)
- Kiểm tra trạng thái các plugin cài sẵn: [Plugin](plugins.md)
- Hướng dẫn tùy biến không gian và embedding cho nhà phát triển: [Phát triển › Plugin Knowledge](../../core/using-plugins/agents-and-knowledge/knowledge.md)
