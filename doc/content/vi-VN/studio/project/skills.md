---
title: Skills
metaDescription: "Quản lý quy trình thực thi, kỹ năng thông thường của đội nhóm và kỹ năng do plugin quản lý — bao gồm tạo mới, quản lý phiên bản và gắn kỹ năng vào dự án hoặc chiều đánh giá chất lượng."
---

Skills đóng gói các quy ước thiết kế, tiêu chuẩn lập trình, quy trình nhiều bước và danh sách kiểm tra chất lượng của đội ngũ thành tài sản dùng lại được, giúp các agent tuân thủ cùng một tiêu chuẩn trong mọi lượt chạy mà không cần nhắc lại bằng prompt mỗi lần.

![Các kỹ năng thông thường trong thư viện skill](https://static-docs.nocobase.com/studio-en-skills-20261126-bbe0105444.webp)

## Các loại skill

Trong mục **Agent Management › Skills**, skill được chia thành ba nhóm theo mục đích sử dụng và cơ chế bảo trì:

| Nhóm | Mục đích | Cơ chế bảo trì và phiên bản hỗ trợ |
| --- | --- | --- |
| Quy trình (Workflows) | Định nghĩa toàn bộ vòng đời từng bước từ phát triển, review đến bàn giao | Hai quy trình tích hợp sẵn **Standard** và **Lightweight** ở chế độ chỉ đọc; phiên bản Professional và Enterprise hỗ trợ tạo quy trình tùy chỉnh |
| Kỹ năng thông thường (Ordinary skills) | Hướng dẫn các giai đoạn cụ thể (như thiết kế, triển khai, review hoặc phong cách bình luận) và tự động nạp vào mọi lượt chạy | Đội nhóm có thể tạo mới, nhập, lưu phiên bản và xuất tệp; kỹ năng thông thường tích hợp sẵn sau khi chỉnh sửa sẽ giữ nguyên bản tùy chỉnh của đội bạn |
| Do plugin quản lý (Plugin-managed) | Các kỹ năng chuyên biệt đi kèm plugin, chẳng hạn các chiều kiểm thử chất lượng và quy trình kiểm thử tích hợp sẵn | Chỉ đọc; tự động cập nhật cùng plugin |

Các skill tích hợp sẵn tuân theo hai quy tắc bảo vệ tùy theo nguồn gốc:

- **Quy trình tích hợp sẵn và skill do plugin quản lý**: Luôn ở chế độ chỉ đọc để bảo vệ quy trình bàn giao cốt lõi và bộ máy kiểm thử chất lượng. Để tùy chỉnh các bước thực hiện hoặc tiêu chí kiểm tra, hãy tạo một quy trình tùy chỉnh hoặc kỹ năng thông thường mới rồi gắn vào cài đặt dự án hoặc cài đặt chất lượng.
- **Kỹ năng thông thường tích hợp sẵn**: Có thể chỉnh sửa cho khớp với quy ước của đội bạn. Khi đã sửa đổi, bản tùy chỉnh của bạn sẽ được giữ nguyên và không bị ghi đè khi nâng cấp Studio về sau.

## Tạo mới và nhập skill

1. Mở **Agent Management › Skills** và nhấp **New skill**.
2. Nhập `name`, `description` và nội dung hướng dẫn của skill, đồng thời đính kèm các tệp tham chiếu hoặc script cần thiết (tổ chức xoay quanh tệp `SKILL.md` và các tệp đi kèm).
3. Bạn cũng có thể nhập gói ZIP theo định dạng Agent Skills.

Khi một agent truy vấn hoặc cập nhật skill của đội nhóm thay mặt một thành viên, agent tuân thủ nghiêm ngặt quyền quản lý skill của thành viên đó. Skill ở chế độ chỉ đọc không thể bị chỉnh sửa qua giao diện hay bởi agent.

## Xuất bản phiên bản

Sau khi chỉnh sửa skill của đội nhóm, nhấp **Save new version** để xuất bản phiên bản mới. Bạn có thể mở lịch sử phiên bản bất cứ lúc nào để đối chiếu các bản trước đó hoặc xuất gói ZIP nhằm sao lưu hay chuyển sang hệ thống khác.

Để đưa một kỹ năng thông thường tích hợp sẵn đã chỉnh sửa quay về chế độ tự động cập nhật theo hệ thống:

1. Mở chi tiết skill và xem phần so sánh khác biệt giữa bản của đội bạn với bản tích hợp sẵn mới nhất.
2. Xuất bản sao lưu ZIP trước nếu bạn muốn giữ lại các chỉnh sửa riêng.
3. Nhấp **Sync to latest built-in**. Khi nội dung đã khớp với bản tích hợp sẵn, các bản nâng cấp Studio về sau sẽ tự động cập nhật lại skill này.

## Gắn skill

Gắn skill ở đúng phạm vi mà bạn muốn áp dụng:

- **Dự án hiện có**: Thiết lập quy trình mặc định của dự án và các skill thường trực trong mục [Quy trình](workflows.md).
- **Toàn bộ dự án (toàn cục)**: Với các tiêu chuẩn bắt buộc áp dụng cho mọi dự án, hãy bật tùy chọn gắn toàn cục trong trang chi tiết của kỹ năng thông thường.
- **Mặc định cho dự án mới**: Trong chi tiết quy trình, nhấp **Set as default for new projects** (tại một thời điểm chỉ có một quy trình mặc định được kích hoạt). Trong chi tiết kỹ năng thông thường, bật tùy chọn **Auto-attach to new projects** cho từng skill.
- **Chiều đánh giá chất lượng**: Trên phiên bản Enterprise, gắn skill tùy chỉnh vào từng chiều đánh giá chất lượng trong [Cài đặt chất lượng](../quality/settings.md). Mỗi lượt chạy kiểm thử sẽ chốt đúng phiên bản skill đang hiệu lực tại thời điểm bắt đầu, nên các chỉnh sửa về sau chỉ áp dụng cho những lượt chạy tiếp theo.
