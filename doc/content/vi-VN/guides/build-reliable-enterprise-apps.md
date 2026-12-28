---
title: Xây dựng ứng dụng doanh nghiệp đáng tin cậy với NocoBase 3
metaDescription: "NocoBase Core là nền móng mã nguồn mở để phát triển và vận hành các hệ thống nghiệp vụ cùng AI, còn NocoBase Studio là nền tảng quản trị nơi con người và các agent cùng nhau phát triển phần mềm."
deprecated: true
---

## Giới thiệu

Khi bạn để một agent vibe-code một hệ thống nghiệp vụ, phiên bản đầu tiên thường ra mắt rất nhanh, nhưng sau đó các vấn đề sau sẽ sớm xuất hiện:

1. Phân quyền, quy trình, phê duyệt và nhiều năng lực nền tảng khác phải xây lại từ đầu, dễ thiếu tin cậy hoặc hỏng hóc khi mở rộng.
2. Mỗi model mới, thành viên mới hay phiên làm việc mới lại mang theo một cách viết code khác nhau, khiến kiến trúc dần mất kiểm soát.
3. Khi nhiều issue chạy song song, con người không kịp theo dõi để xác nhận các tin nhắn và thay đổi từ đội agent.
4. Ngữ cảnh yêu cầu, quy tắc nghiệp vụ và kinh nghiệm tích lũy nằm rải rác qua nhiều phiên làm việc, dễ thất lạc khi thay người hoặc đổi agent.

Để giải quyết những vấn đề này, NocoBase 3 giới thiệu [NocoBase Core](https://www.nocobase.com/core/) và [NocoBase Studio](https://www.nocobase.com/studio/). Hai mảnh ghép này giúp doanh nghiệp tự phát triển nhanh các ứng dụng nội bộ trong kỷ nguyên AI agent mà vẫn khắc phục triệt để các hạn chế nêu trên. Lấy hệ thống quản lý tài sản IT làm ví dụ xuyên suốt, hướng dẫn này đi trọn quy trình từ thiết lập môi trường, xây dựng và triển khai bằng Core cho đến cộng tác đội nhóm trong Studio. Nếu bạn chỉ muốn khởi chạy ứng dụng đầu tiên trong 15 phút, hãy bắt đầu từ [Phát triển ứng dụng đầu tiên của bạn](../getting-started/develop-your-first-app.md).

## Core: nền móng mã nguồn mở để phát triển và vận hành hệ thống nghiệp vụ cùng AI

**Không cần xây dựng và kiểm chứng lại các năng lực dùng chung từ đầu.** Hơn 30 năng lực phổ biến — bao gồm người dùng và phân quyền, dữ liệu và tệp tin, quy trình và phê duyệt, nhắn tin thông báo, cùng AI và agent — đều sẵn sàng dùng ngay và được NocoBase tiếp tục bảo trì, nâng cấp. Để xem danh sách đầy đủ các năng lực, hãy tham khảo [NocoBase Core](../core/using-plugins/overview.md).

**Một kiến trúc thống nhất và một bộ quy ước chung.** Mỗi ứng dụng mới đều có cấu trúc thư mục cố định, nơi các trang giao diện, API, migration và kiểm thử đều có vị trí rõ ràng. `AGENTS.md` cùng các skill đi kèm gói phụ thuộc chỉ rõ mã nghiệp vụ đặt ở đâu và năng lực nào nên tái sử dụng trực tiếp. Dù là ai, dùng model nào hay mở phiên mới, agent vẫn phát triển theo cùng một chuẩn mực. Xem thêm [Cấu trúc dự án](../core/developing-apps/project-structure.md).

Bạn có thể xem những năng lực Core mà ứng dụng đang sử dụng tại **System settings › App foundation**. Xem thêm [App foundation](../core/using-plugins/application-support/foundation.md).

![App foundation: các năng lực Core mà ứng dụng đang sử dụng](https://static-docs.nocobase.com/20261030-itam-lite-ego-preview-foundation-2x.webp)

## Studio: nền tảng quản trị nơi con người và agent cùng phát triển

**Đội agent tự chủ thúc đẩy công việc tiến lên.** Claude Code, Codex và các công cụ coding khác tham gia Studio như một đội agent. Lead Agent phân công thiết kế, phát triển, kiểm thử và review dựa trên thế mạnh của từng agent, đồng thời đẩy nhiều issue tiến song song, mỗi issue trên một nhánh riêng. Với từng issue, bạn nắm được ngay tiến độ hiện tại, ai đang thực thi và bước tiếp theo là gì.

**Con người đưa ra các quyết định then chốt.** Công việc chỉ chuyển đến con người sau khi đã vượt qua bước kiểm thử và review. Con người đọc báo cáo bàn giao, xem ảnh chụp màn hình và bản xem trước, sau đó nghiệm thu hoặc trả lại yêu cầu chỉnh sửa. Các chuyên gia nghiệp vụ không viết code cũng có thể trực tiếp gửi yêu cầu, ra quyết định và nghiệm thu kết quả.

**Phương pháp và kinh nghiệm được giữ lại cho cả đội.** Skills lưu giữ cách thực hiện công việc, kho tri thức lưu giữ tài liệu nghiệp vụ, còn bộ nhớ dự án lưu giữ những gì agent rút kinh nghiệm được, để người hoặc agent tiếp theo có thể tiếp nối công việc liền mạch. Xem thêm [Studio là gì](../studio/index.md).

Chỉ riêng Core đã đủ để phát triển và bàn giao một ứng dụng hoàn chỉnh. Hãy đưa Studio vào sử dụng khi đội ngũ của bạn vận hành nhiều dự án cùng lúc, hoặc khi các đồng nghiệp khối nghiệp vụ muốn trực tiếp tham gia.

> [!NOTE] Các phiên bản Studio
> Studio Community Edition hoàn toàn miễn phí, vì vậy bạn không cần phiên bản thương mại để hoàn thành phần thực hành cộng tác đội nhóm và bàn giao ở Phần 2. Các năng lực nâng cao như quy trình đa vai trò và quy trình tùy chỉnh, phê duyệt triển khai và quản lý chất lượng có trong các phiên bản Professional và Enterprise. Xem [Bảng giá](https://www.nocobase.com/pricing/).

## Ví dụ xuyên suốt hướng dẫn: quản lý tài sản IT

Gọi tắt là ITAM ở phần dưới. Công ty cấp phát laptop và màn hình cho nhân viên, cần nắm rõ từng thiết bị đang ở đâu, ai đang giữ và ở trạng thái nào, đồng thời yêu cầu cấp thiết bị phải qua phê duyệt. Hệ thống có ba vai trò:

| Vai trò | Công việc thực hiện trong hệ thống |
| --- | --- |
| Nhân viên | Xem các thiết bị được cấp cho mình và gửi yêu cầu cấp thiết bị |
| Hỗ trợ IT | Xử lý yêu cầu cấp thiết bị, cấp phát và thu hồi thiết bị, đồng thời cập nhật trạng thái thiết bị |
| Quản lý tài sản | Quản lý danh mục thiết bị, phê duyệt yêu cầu và tổ chức kiểm kê |

Phần 1 xây dựng danh mục thiết bị, yêu cầu cấp thiết bị và phê duyệt, cùng phân quyền cho cả ba vai trò. Phần 2 giao cho đội agent xây dựng tính năng kiểm kê thiết bị và mời quản lý tài sản tham gia trực tiếp.

Mã nguồn của hướng dẫn này nằm tại [nocobase/docs-examples-v3](https://github.com/nocobase/docs-examples-v3/tree/main/apps/itam-lite). Để xem một hệ thống quản lý tài sản IT đầy đủ hơn, hãy tham khảo [bản demo trực tuyến NocoITAM](https://solutions.nocobase.com/itam/).

## Lộ trình hướng dẫn

### Bắt đầu

1. [Xây dựng ứng dụng doanh nghiệp đáng tin cậy với NocoBase 3](build-reliable-enterprise-apps.md): trang này.
2. [Chuẩn bị môi trường phát triển](../manual/start/create-and-start.md): cài đặt Node.js, pnpm và Git.
3. [Chọn agent và model](../manual/start/create-and-start.md): lựa chọn công cụ coding và model phù hợp.

### Phần 1: Xây dựng ứng dụng với Core

4. [Tạo ứng dụng](create-app.md): yêu cầu agent tạo ứng dụng, khởi chạy, đăng nhập và thực hiện commit đầu tiên.
5. [Viết tài liệu thiết kế hệ thống trước](write-a-design-doc.md): trao đổi cùng agent về những gì ITAM cần làm và ghi thành tài liệu thiết kế.
6. [Tính năng đầu tiên: danh mục thiết bị](first-feature-devices.md): nhập liệu, tìm kiếm và theo dõi trạng thái thiết bị.
7. [Yêu cầu cấp thiết bị và phê duyệt](requests-and-approval.md): nhân viên gửi yêu cầu cấp thiết bị, thiết bị được cấp phát sau khi phê duyệt.
8. [Vai trò và phân quyền](roles-and-permissions.md): quy định rõ từng vai trò trong ba vai trò được xem và thực hiện những gì.
9. [Nghiệm thu kết quả của agent](accept-agent-work.md): kiểm tra phần việc agent bàn giao và yêu cầu chỉnh sửa khi cần.
10. [Triển khai ứng dụng](deploy.md): triển khai ứng dụng lên máy chủ.

### Phần 2: Sử dụng Studio theo nhóm

11. [Đưa dự án vào Studio](bring-into-studio.md): kết nối kho mã nguồn ITAM với một dự án trong Studio.
12. [Giao một yêu cầu cho đội agent](agent-team-request.md): giao đội agent xây dựng tính năng kiểm kê thiết bị.
13. [Mời đồng nghiệp khối nghiệp vụ tham gia](business-colleagues.md): mời quản lý tài sản gửi yêu cầu, trả lời câu hỏi và nghiệm thu kết quả.
14. [Lưu giữ phương pháp và kinh nghiệm](capture-knowledge.md): lưu quy trình làm việc và tri thức nghiệp vụ vào skills, kho tri thức và bộ nhớ dự án.
15. [Phát hành lên production](release.md): triển khai lên môi trường kiểm thử, gắn tag phát hành và triển khai lên máy chủ của bạn.

### Thực hành tốt nhất

- [Trau chuốt yêu cầu và làm việc hằng ngày trong Studio](best-practices.md): các thói quen thực tế giúp làm rõ yêu cầu, đặt câu hỏi về dự án và thu thập yêu cầu rõ ràng từ các phòng ban khác.
- [Vận hành Studio bằng agent cục bộ](../studio/admin/local-agent-ops.md): kết nối máy trạm của bạn với Studio và từng máy chủ runtime để coding agent cục bộ có thể tiếp nhận máy mới, kiểm tra log và xử lý sự cố.
- [Tinh chỉnh runtime Studio cho công việc đa agent](../studio/configure/runtime-tuning.md): tinh chỉnh hệ điều hành và systemd cùng mô hình đồng đặt nhiều agent trên một máy chủ để đạt thông lượng cao, giảm tiêu hao tài nguyên và tiết kiệm token.

### Phụ lục

- [Các prompt thường dùng](../manual/agent/prompts.md): tổng hợp đầy đủ các mẫu prompt dùng trong hướng dẫn này tại một nơi.
- [Nâng cấp NocoBase Core](../core/developing-apps/upgrade-nocobase-core.md): nâng cấp Core lên phiên bản mới nhất bằng upgrade skill.
