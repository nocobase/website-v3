---
title: Quy trình
metaDescription: "Thiết lập quy trình phát triển mặc định, người phụ trách mặc định và các skill thường trực cho dự án, chuyển quy trình cho từng nhiệm vụ hoặc tạo quy trình tùy chỉnh trên bản Pro và Enterprise."
---

Mục **Workflows** của dự án định nghĩa lộ trình xuyên suốt mà một nhiệm vụ đi qua — từ lúc con người khởi chạy, qua các bước agent lập kế hoạch, triển khai, review độc lập và chạy kiểm tra tự động cho tới khi nghiệm thu và merge. Bạn có thể chọn quy trình mặc định cho từng dự án, gắn các skill thường trực dùng chung cho cả đội, ghi đè quy trình cho từng nhiệm vụ riêng lẻ và tạo quy trình tùy chỉnh trên phiên bản Pro và Enterprise.

## Quy trình tích hợp sẵn

Mở thẻ **Workflows** của dự án để xem sơ đồ quy trình. Các cột mốc của con người (bắt đầu nhiệm vụ, nghiệm thu và merge) nằm ở hai bên, còn lộ trình thực thi của đội agent chạy xuyên qua phần giữa. Studio tích hợp sẵn hai quy trình đa dụng:

| Quy trình | Phù hợp nhất cho | Cách đội agent thực thi |
| --- | --- | --- |
| Standard | Thay đổi liên quan đến quy tắc nghiệp vụ, logic liên phân hệ hoặc nhiều tệp | Đánh giá kế hoạch khi cần thiết, triển khai code, gửi sang một model khác để review độc lập, xác minh các bước kiểm tra rồi bàn giao |
| Simple | Thay đổi phạm vi gọn, rủi ro thấp như chỉnh câu chữ hoặc đổi tên trường | Một agent duy nhất hoàn thành triển khai và gửi thẳng sang nghiệm thu |

Trên phiên bản Enterprise, sơ đồ còn hiển thị quy trình **Quality testing** dùng cho các nhiệm vụ kiểm thử tự động trong phân hệ Quản lý chất lượng (xem [Chạy kiểm thử](../quality/runs.md)).

![Sơ đồ quy trình Community Edition cho thấy người phụ trách khởi chạy nhiệm vụ, agent chạy quy trình Standard và người phụ trách thực hiện merge](https://static-docs.nocobase.com/studio-guide-en-ce-20261127-89ea19f5c5bb.webp)

<span id="project-default-workflow"></span>

## Quy trình mặc định của dự án

**Thiết lập quy trình mặc định của dự án**: Chọn một quy trình trên sơ đồ **Workflows** và nhấp **Set as project default**. Mọi nhiệm vụ đang để chế độ **Follow project default** sẽ áp dụng quy trình mới ngay từ lượt chạy tiếp theo.

![Thiết lập quy trình Standard làm mặc định của dự án trên sơ đồ Workflows](https://static-docs.nocobase.com/studio-guide-en-project-default-20261127-a99ce048f522.webp)

<span id="default-owner"></span>

**Thiết lập người phụ trách mặc định**: Người quản lý dự án có thể nhấp **Change** cạnh nút bắt đầu của người phụ trách trên sơ đồ, chọn người tạo nhiệm vụ, trưởng dự án hoặc một thành viên cụ thể rồi lưu lại. Nhiệm vụ mới không chỉ định sẵn người phụ trách sẽ kế thừa thiết lập mặc định này, tuy nhiên bất kỳ ai khi tạo nhiệm vụ vẫn có thể thay đổi trực tiếp. Để xem cách người đề xuất yêu cầu và người phụ trách phối hợp trên bản Pro và Enterprise, xem [Cộng tác đa vai trò](../use/multi-role-workflow.md#requester).

![Cấu hình người phụ trách mặc định cho nhiệm vụ mới trên sơ đồ quy trình](https://static-docs.nocobase.com/studio-guide-en-owner-20261127-fc6c92c9ec8e.webp)

## Skill thường trực của dự án

Khi đội bạn muốn các quy ước viết code, hướng dẫn API hoặc quy tắc review cụ thể được tự động nạp vào mọi lượt chạy của agent, hãy gắn các kỹ năng thông thường trong mục **Resident skills** bên dưới sơ đồ quy trình:

1. Chọn phạm vi áp dụng: toàn bộ dự án hoặc một kho mã nguồn cụ thể trong dự án.
2. Nhấp **Add skills**, chọn các kỹ năng thông thường cần dùng rồi lưu lại.

Thay đổi có hiệu lực từ lượt chạy agent tiếp theo. Để tạo mới, nhập skill của đội nhóm hoặc tự động gắn skill cho các dự án mới, xem [Skills](skills.md).

## Chuyển quy trình cho từng nhiệm vụ

Các nhiệm vụ trong cùng một dự án có mức độ phức tạp rất khác nhau. Mở trang chi tiết nhiệm vụ và dùng mục chọn **Workflow** ở thanh bên phải để giữ **Follow project default** hoặc chọn riêng một quy trình khác cho nhiệm vụ đó — ví dụ chuyển một nhiệm vụ đổi tên trường đơn giản sang **Simple** trong khi dự án vẫn mặc định dùng **Standard**.

![Chọn quy trình Simple trên một nhiệm vụ đổi tên trường](https://static-docs.nocobase.com/studio-guide-en-task-switch-20261127-69c705cd8150.webp)

Việc đổi quy trình có hiệu lực từ lượt chạy tiếp theo; lượt chạy đang diễn ra sẽ hoàn tất theo quy trình ban đầu. Thanh giai đoạn ở đầu trang nhiệm vụ hiển thị bước đang thực thi theo thời gian thực.

<span id="create-a-bug-fix-workflow"></span>

## Tạo quy trình tùy chỉnh

Phiên bản Community đi kèm hai quy trình tích hợp sẵn là Standard và Simple cùng tính năng skill thường trực cho dự án. Phiên bản Pro và Enterprise bổ sung quy tắc cộng tác đa vai trò và cho phép thành viên có quyền quản lý skill tạo quy trình phát triển tùy chỉnh thông qua cuộc hội thoại với agent.

Bạn có thể bắt đầu từ sơ đồ trống hoặc nhân bản một quy trình có sẵn làm nền tảng. Ví dụ, nếu đội bạn muốn mọi lượt sửa lỗi đều bắt đầu bằng một bài kiểm thử tái hiện lỗi đang thất bại trước khi vá lỗi và chạy lại kiểm thử, hãy tạo một quy trình **Bug fix**:

1. Trong thẻ **Workflows** của dự án, nhấp **New workflow** và chọn **Blank workflow** (hoặc nhân bản một quy trình có sẵn).
2. Mô tả các bước và quy tắc mong muốn trong cuộc hội thoại với agent:

   ```prompt
   Hãy tạo quy trình "Bug fix". Trước tiên viết một bài kiểm thử tái hiện lỗi và xác nhận nó đang thất bại, sau đó tìm nguyên nhân gốc và sửa lỗi. Chạy lại đúng bài kiểm thử đó sau khi sửa; khi kiểm thử đạt, chuyển sang một agent khác để review. Đưa kết quả kiểm thử vào báo cáo bàn giao.
   ```

3. Rà soát bản nháp quy trình do agent đề xuất và xác nhận tạo mới. Quay lại thẻ **Workflows** của dự án, chọn **Bug fix** để xem trọn vẹn năm bước chạy qua giữa sơ đồ — tái hiện lỗi, chẩn đoán và sửa lỗi, kiểm chứng hồi quy, review độc lập và bàn giao. Nhấp **View rules** để xem hướng dẫn chi tiết cho từng bước (chẳng hạn tiếp tục gỡ lỗi nếu kiểm chứng hồi quy chưa đạt và chỉ gửi review độc lập sau khi đã đạt).

![Quy trình tùy chỉnh Bug fix trên sơ đồ quy trình dự án hiển thị năm bước phát triển](https://static-docs.nocobase.com/studio-guide-en-bug-fix-canvas-20261127-3f753bb7b5c0.webp)

Sau khi tạo xong, bạn có thể đặt quy trình tùy chỉnh làm mặc định của dự án hoặc chọn riêng cho từng nhiệm vụ từ danh sách thả xuống **Workflow**.
