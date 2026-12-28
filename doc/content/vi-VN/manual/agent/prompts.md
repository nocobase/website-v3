---
title: Các prompt thường dùng
metaDescription: "Các mẫu prompt bằng ngôn ngữ tự nhiên để tạo ứng dụng, thiết kế tính năng, dựng prototype HTML, review thay đổi, bàn giao phiên làm việc, nâng cấp và triển khai."
---

Hãy thay các phần trong dấu ngoặc nhọn bằng thông tin nghiệp vụ thực tế của bạn. Bạn không cần đưa tên bảng nội bộ hay chi tiết triển khai kỹ thuật vào prompt.

## Tạo ứng dụng mới

```prompt
Đọc hướng dẫn tại https://docs.nocobase.com/manual/start/create-and-start/ và tạo một ứng dụng NocoBase 3 cục bộ ngay trong thư mục này bằng template mặc định và SQLite. Khởi chạy ứng dụng rồi gửi cho tôi URL truy cập cục bộ cùng thông tin đăng nhập ban đầu.
```

## Thảo luận thiết kế và tạo tài liệu thiết kế (tùy chọn)

Thống nhất quy tắc nghiệp vụ trước khi viết code:

```prompt
Tôi muốn xây dựng một <tên hệ thống>. Khoan viết code — hãy cùng tôi trao đổi và hoàn thiện phần thiết kế trước.
<2-3 câu mô tả các vai trò và quy trình chính>
Nếu cần tôi quyết định thêm điểm nào, hãy gom câu hỏi theo nhóm và kèm theo đề xuất của bạn cho từng mục.
```

Với các dự án lớn hơn, bạn có thể lưu lại thiết kế đã thống nhất để dùng về sau:

```prompt
Tổng hợp thiết kế vừa thống nhất vào tệp docs/design.md gồm: các vai trò, dữ liệu cốt lõi, quy trình, các trang giao diện, phân quyền, kế hoạch bàn giao theo giai đoạn và tiêu chí nghiệm thu.
Ghi đường dẫn tệp này vào AGENTS.md để các phiên làm việc sau luôn tham khảo trước khi chỉnh sửa.
```

## Dựng prototype HTML trước (khuyên dùng)

Trước khi viết code thật, hãy yêu cầu coding agent tạo một tệp HTML tương tác duy nhất để bạn mở thẳng trên trình duyệt nhằm chốt bố cục và thao tác từ sớm:

```prompt
Khoan chỉnh sửa code ứng dụng. Dựa trên thiết kế phân hệ <tên phân hệ> vừa thống nhất, hãy tạo một tệp prototype HTML tương tác duy nhất (ví dụ prototypes/<module>.html) với dữ liệu mẫu sát thực tế, bao gồm màn hình danh sách, bộ lọc, ngăn kéo xem chi tiết và biểu mẫu tạo mới.
Tôi sẽ mở trên trình duyệt để xem bố cục và luồng thao tác trước khi bắt đầu lập trình.
```

Chỉnh sửa trực tiếp các chi tiết trực quan:

```prompt
Hướng thể hiện của prototype đã ổn. Hãy chỉnh 3 điểm sau trước khi chốt:
1. <Các cột hoặc bộ lọc cần thêm/bớt trong danh sách>
2. <Các trường cần gom nhóm trên màn hình chi tiết và vị trí đặt nút thao tác>
3. <Gợi ý kiểm tra dữ liệu biểu mẫu hoặc hành vi phụ thuộc giữa các trường>
```

Sau khi duyệt xong, chuyển sang triển khai thật:

```prompt
Prototype HTML đã được duyệt. Hãy triển khai đầy đủ backend, frontend, phân quyền và kiểm thử trong ứng dụng NocoBase này sao cho khớp với bố cục, các trường dữ liệu và thao tác của prototype.
```

## Yêu cầu tính năng mới và duyệt kế hoạch trước

```prompt
<Ai là người sử dụng và mục tiêu nghiệp vụ cần đạt>
<Các quy tắc chính: ai xem được bản ghi nào, thao tác nào là nhạy cảm, và có cảnh báo hay quy trình nào đi kèm>
Khoan sửa code — hãy liệt kê những phần bạn dự định thay đổi, các điểm còn cần chốt và cách bạn sẽ kiểm chứng kết quả.
```

## Đặt câu hỏi và chẩn đoán sự cố

Khi chưa chắc về một tính năng, thiết lập cấu hình hay lỗi phát sinh, hãy hỏi ở chế độ chỉ đọc trước (xem [Hỏi Coding Agent trước](ask-coding-agent.md)):

```prompt
Tôi có câu hỏi về <tính năng hoặc cấu hình>. Dựa trên mã nguồn dự án hiện tại, cho tôi biết hệ thống có hỗ trợ không và cần thay đổi những gì. Chỉ trả lời — không chỉnh sửa bất kỳ tệp nào.
```

```prompt
Khi đăng nhập bằng tài khoản <tài khoản> và thực hiện <các bước>, hệ thống báo lỗi: <dán log hoặc mô tả hiện tượng>. Hãy chẩn đoán nguyên nhân gốc rễ và đề xuất cách xử lý trước khi sửa code.
```

## Báo lỗi và review chéo bằng model khác

Khi có sai sót, hãy mô tả bằng thông tin cụ thể:

```prompt
Tính năng <tên tính năng> đang bị lỗi: đăng nhập bằng tài khoản <tài khoản>, sau khi thực hiện <các bước>, kết quả thực tế là <kết quả thực tế>, trong khi kết quả mong đợi là <kết quả mong đợi>. Hãy sửa lỗi và kiểm thử lại bằng đúng tài khoản đó.
```

Trước khi commit các thay đổi lớn, hãy mở một phiên riêng dùng model từ nhà cung cấp khác để kiểm tra:

```prompt
Review toàn bộ các thay đổi chưa commit hiện tại dựa trên AGENTS.md. Kiểm tra ranh giới phân quyền, tính toàn vẹn dữ liệu và các lỗi tiềm ẩn. Liệt kê các phát hiện theo mức độ nghiêm trọng mà không chỉnh sửa code.
```

## Bàn giao phiên làm việc và lưu quy tắc dự án

Tiếp nối công việc mượt mà trong một phiên mới:

```prompt
Đọc AGENTS.md, các tài liệu thiết kế hiện có và các commit gần đây, sau đó tóm tắt những phần đã hoàn thành và những việc còn lại. Tiếp theo, hãy triển khai: <yêu cầu tiếp theo>.
```

Lưu lại các quy ước lặp đi lặp lại thành quy tắc dự án:

```prompt
Lưu quy tắc sau vào .agents/rules/<chủ-đề>.md và đăng ký trong AGENTS.md kèm phạm vi áp dụng:
<quy ước nghiệp vụ hoặc kỹ thuật>
```

## Nâng cấp và triển khai

Nâng cấp NocoBase:

```prompt
Nâng cấp ứng dụng này lên phiên bản NocoBase mới nhất. Hãy lập kế hoạch nâng cấp trước — bao gồm các tệp template, plugin và những phần đã eject — rồi chờ tôi xác nhận. Sau khi nâng cấp, chạy toàn bộ bộ kiểm thử và xác minh dữ liệu hiện có vẫn nguyên vẹn.
```

Triển khai lên máy chủ bằng Docker:

```prompt
Triển khai lần đầu ứng dụng này bằng Docker lên máy chủ <user>@<server>, thư mục <đường-dẫn>, URL công khai https://<tên-miền>/main/.
Lưu cấu hình và dữ liệu ngay trong thư mục triển khai để việc tạo lại container không làm mất dữ liệu. Tôi sẽ cung cấp mật khẩu quản trị riêng — tuyệt đối không ghi mật khẩu vào code hay báo cáo.
Sau khi triển khai, hãy kiểm tra đăng nhập, thao tác đọc/ghi nghiệp vụ và khả năng giữ nguyên dữ liệu sau khi tạo lại container, sau đó liệt kê những việc còn cần làm (chẳng hạn cấu hình HTTPS).
```

## Tài liệu liên quan

- Quy trình phát triển lặp, bản mẫu HTML và rà soát chéo giữa các model: [Phát triển liên tục và cộng tác](workflow.md)
- Kiểm tra việc tái sử dụng năng lực tích hợp sẵn và ranh giới tùy chỉnh cục bộ: [Tái sử dụng và tùy chỉnh các tính năng dựng sẵn](built-in-capabilities.md)
- Phương án triển khai production và quy trình nâng cấp phiên bản: [Tổng quan triển khai production](../operations/deployment/overview.md), [Nâng cấp phiên bản](../operations/upgrade.md)
