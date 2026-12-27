---
title: "Kho tri thức"
description: "Kho tri thức của NocoSupport: trung tâm trợ giúp cho khách hàng, tài liệu sản phẩm bên ngoài được đồng bộ vào và bài viết nội bộ chỉ đội của bạn thấy, cùng cách Agent sử dụng và trích dẫn chúng."
---

Kho tri thức là nguồn tài liệu dùng chung giữa đội của bạn và Agent: nhân viên hỗ trợ tra cứu câu trả lời tại đây, Agent trích dẫn nguồn khi soạn bản nháp phản hồi và gửi phản hồi tự động, còn khách hàng có thể tự tìm giải đáp tại trung tâm trợ giúp. Mở mục **Knowledge** trên thanh bên; trang gồm ba tab ở phía trên: **Help center**, **External documents** và **Internal**.

![Tab Help center của kho tri thức, hiển thị các bài viết mới cập nhật và các bài viết lâu chưa được kiểm tra](https://static-docs.nocobase.com/v3/apps/support/knowledge.webp)

| Tab | Nội dung lưu trữ | Ai có thể xem | Cách Agent sử dụng |
| --- | --- | --- | --- |
| **Help center** | Bài viết dành cho khách hàng | Khi trung tâm trợ giúp đang mở, bất kỳ ai cũng xem được mà không cần đăng nhập | Được trích dẫn trong cả [bản nháp phản hồi](summary-and-drafts.md#draft-a-reply) và [phản hồi tự động](auto-reply.md), kèm đường dẫn tới bài viết |
| **External documents** | Các trang được đọc vào từ trang tài liệu sản phẩm của bạn | Chỉ Agent; không hiển thị trên trung tâm trợ giúp | Được trích dẫn trong cả bản nháp phản hồi và phản hồi tự động, kèm đường dẫn tới trang gốc |
| **Internal** | Bài viết chỉ đội của bạn nhìn thấy, như quy trình nội bộ và hướng dẫn xử lý sự cố | Chỉ đội của bạn | Bản nháp phản hồi có thể tham khảo nhưng không bao giờ đưa nguyên văn nội dung ra cho khách hàng; phản hồi tự động không đọc nguồn này |

Bài viết trong trung tâm trợ giúp và bài viết nội bộ đều được soạn bằng Markdown, sắp xếp theo thư mục và mỗi lần lưu sẽ tạo ra một phiên bản mới. Mặc định, nhân viên hỗ trợ có quyền đọc bài viết và đề xuất chỉnh sửa, còn quản lý có quyền chỉnh sửa và quản trị kho tri thức.

<span id="help-center"></span>
## Trung tâm trợ giúp

Trung tâm trợ giúp là một trang web công khai tại `<địa chỉ ứng dụng>/help`, không yêu cầu đăng nhập. Khách hàng có thể tìm kiếm bài viết, duyệt các thư mục ở bên trái và chuyển tiếp lần lượt giữa các bài viết.

Nội dung của trung tâm trợ giúp chính là các bài viết trong không gian **Help center**. Trong thanh thao tác bên cạnh tiêu đề tab **Help center** của kho tri thức, bạn có thể tắt **Open the help center** (mặc định đang bật). Khi tắt, trung tâm trợ giúp sẽ không còn công khai và phản hồi tự động cũng ngừng đọc nguồn này.

Khi phản hồi hoặc phản hồi tự động trích dẫn một bài viết trợ giúp, cuối phản hồi sẽ có dòng "Reference:" kèm đường dẫn tới bài viết. Đường dẫn này sử dụng [địa chỉ công khai](deploy-from-source.md#configure-before-going-live) `app.publicOrigin`, vì vậy hãy cấu hình đúng trước khi đưa vào vận hành thực tế.

![Trang trung tâm trợ giúp công khai với danh sách thư mục bài viết bên trái và ô tìm kiếm ở giữa](https://static-docs.nocobase.com/v3/apps/support/help-center.webp)

<span id="external-documents"></span>
## Tài liệu bên ngoài

Nếu đã có sẵn trang web tài liệu sản phẩm, bạn không cần sao chép lại vào kho tri thức. Chỉ cần thêm trang đó làm một nguồn trong **External documents**, hệ thống sẽ định kỳ đọc nội dung vào.

1. Nhấp **Add source** và chọn loại nguồn: **Sitemap** (địa chỉ sitemap hoặc địa chỉ trang web có khai báo sitemap trong `robots.txt`) hoặc **Single page**.
2. Thiết lập **Path prefix** (chỉ đọc các trang nằm dưới các đường dẫn thư mục này) và **Exclude paths** nếu cần.
3. Chọn tần suất đồng bộ: **Daily**, **Weekly** hoặc **Manual only**.

Mỗi nguồn đọc tối đa 500 trang và tuân thủ `robots.txt` của trang web. Khi quá trình đồng bộ đang chạy, tiến độ sẽ hiển thị và bạn có thể bấm **Stop sync**; bạn cũng có thể bấm **Sync now** bất cứ lúc nào. Nhấp vào số lượng trang để xem từng trang đã đọc và nội dung văn bản tương ứng.

Nội dung đọc vào được lưu tách biệt: chúng không biến thành bài viết trung tâm trợ giúp hay bài viết nội bộ và chỉ Agent mới sử dụng. Khi Agent trích dẫn, đường dẫn sẽ trỏ thẳng về trang gốc. Nếu đồng bộ thất bại, hệ thống sẽ gửi thông báo cho người lưu nguồn gần nhất (**Document sync failed**). Khi bạn xóa một nguồn, Agent sẽ ngừng sử dụng nội dung đó ngay lập tức.

Việc thêm, chỉnh sửa và đồng bộ nguồn yêu cầu quyền chỉnh sửa kho tri thức; mặc định quản lý có quyền này.

## Nội bộ

Các bài viết trên tab **Internal** chỉ dành riêng cho đội của bạn. Hãy dùng không gian này để lưu những thông tin không thể gửi trực tiếp cho khách hàng: quy trình nội bộ, các bước chẩn đoán sự cố, giải pháp tạm thời cho lỗi đã biết, cách phối hợp với đội kỹ thuật, v.v. Cách tổ chức hoàn toàn tương tự trung tâm trợ giúp: phân loại theo thư mục, viết bằng Markdown và mỗi lần lưu tạo một phiên bản mới.

Bài viết nội bộ không bao giờ xuất hiện trên trung tâm trợ giúp. Khi Agent [soạn bản nháp phản hồi](summary-and-drafts.md#rules-for-writing-to-customers), Agent có thể tham khảo chúng nhưng không bao giờ đưa nguyên văn nội dung ra cho khách hàng. Phản hồi tự động và tính năng tìm kiếm phía khách hàng đều không đọc bài viết nội bộ.

Khi một bài viết nội bộ đã đủ hoàn thiện để công bố, hãy biên tập lại nội dung đưa sang trung tâm trợ giúp. Phần gợi ý cho [khoảng trống tri thức](knowledge-gaps.md) cũng có thể đề xuất bước này hoặc gợi ý tạo thêm một bài viết nội bộ mới.

## Liên tục bồi đắp kho tri thức

- **[Khoảng trống tri thức](knowledge-gaps.md)**: các câu hỏi mà Agent không trả lời được khi soạn bản nháp phản hồi sẽ được ghi nhận thành khoảng trống tri thức, và Agent có thể gợi ý nên bổ sung vào bài viết nào cùng nội dung cần viết.
- **[Insights](insights.md)**: tổng hợp hằng tuần chỉ ra những chủ đề khách hàng hỏi nhiều nhất trong tuần đó.
