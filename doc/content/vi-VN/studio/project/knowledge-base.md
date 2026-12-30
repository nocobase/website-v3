---
title: Kho tri thức
metaDescription: Tổ chức các quy tắc nghiệp vụ và tài liệu tham khảo dùng chung trong không gian hệ thống và dự án, theo dõi trạng thái xác minh, quản lý phân quyền, cộng tác cùng agent và xem trước tệp HTML.
---

**Knowledge Base** (kho tri thức) là nơi đội ngũ biên tập và lưu giữ các quy tắc nghiệp vụ dùng chung, đặc tả sản phẩm, chính sách và tài liệu tham khảo để cả thành viên lẫn agent luôn làm việc trên cùng một nguồn thông tin thống nhất trong suốt quá trình lập kế hoạch, phát triển và nghiệm thu. Khác với [Bộ nhớ dự án](project-memory.md) — vốn tự động tích lũy ngữ cảnh kỹ thuật bên trong từng kho mã nguồn — kho tri thức được thiết kế cho tài liệu do con người quản lý dài hạn, duyệt có cấu trúc và phân quyền chi tiết.

## Quản lý tài liệu trong kho tri thức

Kho tri thức được tổ chức thành hai loại không gian:

| Không gian | Mục đích | Người quản lý |
| --- | --- | --- |
| Kho tri thức hệ thống | Chính sách toàn công ty, bảng thuật ngữ và tài liệu tham khảo chung giữa nhiều dự án | Quản trị viên |
| Kho tri thức dự án | Yêu cầu, quy tắc nghiệp vụ, bản thảo gốc và tệp đính kèm dành riêng cho một dự án | Trưởng dự án và thành viên được cấp quyền |

Bạn có thể duyệt toàn bộ nội dung mình có quyền truy cập trên các không gian tại mục **Develop › Knowledge Base** ở thanh bên, hoặc mở thẻ **Knowledge** của một dự án để tập trung vào riêng dự án đó. Nhiệm vụ phát triển có thể tham chiếu đồng thời cả kho tri thức của dự án hiện tại lẫn mọi tài liệu thuộc kho tri thức hệ thống mà người khởi tạo được phép xem. Nhấn <kbd>⌘K</kbd> (<kbd>Ctrl</kbd>+<kbd>K</kbd> trên Windows và Linux) để tìm kiếm tiêu đề tài liệu và nội dung trích xuất trên tất cả không gian.

![Tổ chức tài liệu nghiệp vụ và tệp tham khảo trong kho tri thức dự án](https://static-docs.nocobase.com/studio-en-knowledge-20261111-normal-2x.webp)

Để thêm bài viết hoặc tải tài liệu lên:

1. Chọn không gian hoặc thư mục đích (thư mục hỗ trợ lồng nhau tối đa bốn cấp).
2. Tạo bài viết Markdown mới hoặc tải lên tệp hiện có.
3. Lưu lại, kiểm tra nội dung hiển thị cùng văn bản đã trích xuất và cập nhật trạng thái xác minh sau khi rà soát xong.

Studio tự động trích xuất văn bản từ các tệp PDF, Word, Excel, PowerPoint, CSV, văn bản thuần, Markdown và JSON để phục vụ tìm kiếm toàn văn và cho agent đọc. Hình ảnh không qua bước nhận dạng chữ (OCR), nhưng tệp gốc vẫn có thể tải xuống bình thường. Khi đọc bài viết Markdown, bạn có thể chuyển sang **Preview** để xem toàn màn hình. Khi mở tệp từ liên kết trích dẫn của agent, chế độ xem **Extracted text** sẽ tô sáng đúng các dòng được trích dẫn để bạn kiểm chứng nguồn ngay lập tức.

## Trạng thái xác minh

Mỗi bài viết và tệp tải lên đều có trạng thái xác minh để thành viên và agent phân biệt đâu là quy tắc đã được duyệt và đâu là bản nháp chưa kiểm tra:

- **Verified**: Đã được đội ngũ rà soát và xác nhận là tài liệu chuẩn để tham chiếu khi phát triển và nghiệm thu.
- **Unverified**: Tài liệu mới tải lên hoặc vừa chỉnh sửa, chưa qua rà soát — cần kiểm tra độ chính xác trước khi áp dụng.

Mỗi lần lưu đều tạo một phiên bản mới trong lịch sử tài liệu để bạn dễ dàng đối chiếu quá trình thay đổi. Các tài liệu đã lỗi thời có thể chuyển sang **Archived** để loại khỏi kết quả tìm kiếm và quá trình truy xuất của agent, đồng thời có thể khôi phục bất cứ lúc nào.

## Kiểm soát truy cập

Phân quyền có thể thiết lập độc lập ở cấp không gian, thư mục, bài viết và tệp (mặc định kế thừa từ cấp cha) và cấp cho từng thành viên, vai trò hoặc thành viên dự án:

- **View**: Đọc và tải xuống tài liệu. Studio không áp dụng hàng đợi phê duyệt đề xuất chỉnh sửa — nếu thành viên chỉ có quyền xem phát hiện thông tin đã cũ, họ có thể yêu cầu cập nhật trong bình luận của nhiệm vụ.
- **Edit**: Tạo mới, chỉnh sửa và cập nhật trực tiếp tài liệu.
- **Manage**: Thay đổi phân quyền truy cập, lưu trữ hoặc khôi phục mục tài liệu.

## Quyền đọc và ghi của agent

Agent luôn hoạt động chặt chẽ trong phạm vi quyền của người đã khởi tạo nhiệm vụ hoặc phiên làm việc. Khi người khởi tạo có quyền xem, sửa hoặc quản lý một không gian, agent có thể thay mặt họ tìm kiếm, đọc, soạn thảo, cập nhật và sắp xếp các mục trong kho tri thức — tuy nhiên agent không bao giờ được tự lưu trữ (archive) mục tài liệu thay con người.

```prompt
Chuyển "Quy tắc phê duyệt đơn hàng nhà cung cấp hạng C" mà chúng ta vừa chốt trong nhiệm vụ này thành một tài liệu và lưu vào thư mục "Quy tắc mua hàng" trong kho tri thức dự án.
```

## Lưu tệp đính kèm nhiệm vụ vào kho tri thức

Khi có người tải lên tài liệu tham khảo dùng lại được nhiều lần trong một nhiệm vụ hoặc phiên làm việc — chẳng hạn bảng chấm điểm, tài liệu đặc tả API hoặc sơ đồ quy trình — agent có thể dùng `nb-studio kb offer` để hiển thị thẻ gợi ý **Save to Knowledge Base**. Nếu người tải lên hoặc người phụ trách nhiệm vụ có quyền chỉnh sửa tại không gian đích, họ có thể chọn không gian và thư mục ngay trên thẻ để lưu chỉ bằng một cú nhấp chuột. Những tệp chỉ phục vụ riêng một nhiệm vụ có thể giữ nguyên ngay trên nhiệm vụ đó.

## Xem trước tệp HTML

Các tệp `.html` và `.htm` tải lên kho tri thức, nhiệm vụ hoặc phiên làm việc hỗ trợ chuyển đổi giữa hai chế độ xem **Rendered page** và **Source**. Sao chép liên kết xem trước giúp bạn chia sẻ nhanh với đồng đội, và chỉ những thành viên có quyền đọc tệp gốc mới mở được liên kết này.

Để đảm bảo an toàn, chế độ xem trước HTML mặc định hiển thị trang tĩnh và không thực thi script. Nếu cần cho phép chạy script trong bản xem trước (ví dụ các bản mẫu giao diện HTML có tương tác), hãy nhờ quản trị viên cấu hình `studio.htmlPreview.origin` trên một tên miền riêng tách biệt khỏi tên miền chính của Studio — xem [Tài liệu tham khảo cấu hình](../reference/config.md#html-file-previews).
