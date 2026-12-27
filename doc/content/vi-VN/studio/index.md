---
title: Studio là gì
metaDescription: "NocoBase Studio là nền tảng quản trị phát triển AI cho đội nhóm, điều phối các coding agent như Claude Code, Codex và OpenCode xuyên suốt các khâu thiết kế, lập trình, kiểm thử, review và phát hành."
---

NocoBase Studio là nền tảng quản trị phát triển AI dành cho đội nhóm. Studio gom các coding agent, quản lý dự án, review code, kiểm thử chất lượng và phát hành vào chung một quy trình, giúp đội sản phẩm và kỹ thuật xây dựng, vận hành các ứng dụng nghiệp vụ theo cùng một tiêu chuẩn nhất quán.

![Studio điều phối các agent xuyên suốt nhiều ứng dụng khi yêu cầu mới và phản hồi đi vào quy trình nhiệm vụ](https://static-docs.nocobase.com/studio-en-architecture-20261119-61e212f336.svg)

## Các năng lực cốt lõi

Các coding agent chạy cục bộ giúp cá nhân làm việc nhanh hơn, nhưng khi cả đội phải duy trì nhiều ứng dụng trong thời gian dài, những phiên làm việc rời rạc dễ dẫn đến yêu cầu thiếu rõ ràng, bàn giao lặp đi lặp lại, tiêu chuẩn dần lệch nhau và thất lạc ngữ cảnh. Studio biến việc lập trình cùng AI ở cấp cá nhân thành quy trình bàn giao có tổ chức cho cả đội thông qua bốn năng lực:

- **Bàn giao bằng đa agent**: Kết nối các công cụ coding như Claude Code, Codex, OpenCode và Pi cùng model từ nhiều nhà cung cấp. Lead Agent (agent điều phối) phân công thiết kế, triển khai, kiểm thử và review độc lập chéo model theo đúng thế mạnh của từng agent.
- **Theo dõi xuyên suốt từ đầu đến cuối**: Thành viên gửi yêu cầu ngay từ **My Sessions** hoặc danh sách nhiệm vụ. Mọi trao đổi, bước bàn giao giữa các agent, nhật ký chạy, kết quả kiểm tra PR, bản xem trước ứng dụng và báo cáo bàn giao đều gắn liền trong cùng một nhiệm vụ.
- **Quản trị chất lượng liên tục**: Chạy kiểm thử tự động trên môi trường thật đối với các kịch bản nghiệp vụ cốt lõi theo sáu chiều — chức năng, phân quyền, bảo mật, hiệu năng, chất lượng code và trải nghiệm người dùng — rồi tự động tạo nhiệm vụ xử lý tiếp theo cho từng vấn đề phát hiện được.
- **Tiêu chuẩn chung và góc nhìn hiệu quả bàn giao**: Đóng gói quy chuẩn kỹ thuật và tiêu chí review trong **Skills**, lưu giữ quy tắc nghiệp vụ trong **Knowledge Base** và **Project Memory**, đồng thời theo dõi năng suất bàn giao và chi phí model qua bảng phân tích hiệu suất và mức sử dụng.

<figure class="map concept-map" aria-label="Dự án tổ chức nhiệm vụ và kho mã nguồn; Agent và runtime thực thi công việc; Skills, Knowledge Base và Project Memory cung cấp ngữ cảnh dùng chung">
<div class="row"><div class="box brand"><b>Dự án</b><span>Tổ chức nhiệm vụ, kho mã nguồn và tài nguyên của đội</span></div></div>
<div class="down">Nhiệm vụ và kho mã nguồn thuộc cùng một dự án</div>
<div class="row c2"><div class="box human"><b>Nhiệm vụ</b><span>Yêu cầu, người phụ trách, tiến độ và kết quả bàn giao</span></div><div class="box"><b>Kho mã nguồn</b><span>Code, PR và bản phát hành</span></div></div>
<div class="down">Đội agent thực thi nhiệm vụ và gửi thay đổi code</div>
<div class="row c2"><div class="box agent"><b>Agent</b><span>Lead Agent phân công; Execution Agent hoàn thành từng bước</span></div><div class="box agent"><b>Runtime</b><span>Cung cấp công cụ coding, model và năng lực tính toán</span></div></div>
<div class="row"><div class="box knowledge"><b>Skills · Knowledge Base · Project Memory</b><span>Cung cấp tiêu chuẩn, tài liệu nghiệp vụ và ngữ cảnh dự án</span></div></div>
</figure>

## Phân công giữa con người và agent

Trong Studio, con người định hướng sản phẩm, xác nhận quy tắc trọng yếu, nghiệm thu kết quả bàn giao và quyết định thời điểm phát hành. Đội agent đảm nhận đề xuất thiết kế, viết code, kiểm chứng tự động, sửa lỗi và review code độc lập.

::figure roles | Con người nắm quyền quyết định và nghiệm thu; Lead Agent điều phối các Execution Agent hoàn thành nhiệm vụ

Bất cứ khi nào gặp quy tắc nghiệp vụ hoặc phương án cần con người quyết định, Lead Agent sẽ tạm dừng bước đó và hỏi thẳng người phụ trách. Sau khi các bài kiểm tra tự động và bước review độc lập đều đạt, Lead Agent tổng hợp báo cáo bàn giao để nghiệm thu. Xem thêm quy trình chi tiết tại [Một yêu cầu được hoàn thành như thế nào](intro/how-a-request-gets-done.md).

## Mối quan hệ với NocoBase

Studio điều phối đội agent xây dựng và phát hành ứng dụng, còn bản thân ứng dụng chạy trên [NocoBase](../manual/index.md). NocoBase cung cấp sẵn nền móng dùng chung cho ứng dụng — người dùng, phân quyền, cơ cấu tổ chức, phê duyệt và lưu trữ tệp — để các agent tập trung hoàn toàn vào logic nghiệp vụ và giao diện của bạn.

<figure class="map studio-architecture" aria-label="Đội ngũ của bạn dùng Studio để điều phối các agent xây dựng ứng dụng nghiệp vụ trên NocoBase">
<div class="row"><div class="box team"><b>Đội ngũ của bạn</b><span>Đề xuất yêu cầu · Xác nhận quy tắc · Nghiệm thu &amp; phát hành</span></div></div>
<div class="down">Điều hành nhiệm vụ qua Studio</div>
<div class="delivery"><div class="delivery-title"><b>NocoBase Studio</b><span>Quản lý phát triển &amp; bàn giao</span></div><div class="row c2"><div class="box"><b>Lead Agent</b><span>Phân công bước · Theo dõi kết quả · Chuyển quyết định cho người phụ trách</span></div><div class="box"><b>Execution Agent</b><span>Thiết kế · Phát triển · Kiểm thử · Review</span></div></div><div class="delivery-tools">Dự án &amp; nhiệm vụ · Git &amp; CI/CD · Skills &amp; Project Memory</div></div>
<div class="down">Xây dựng, kiểm chứng và phát hành</div>
<div class="application"><div class="app-title"><b>Ứng dụng nghiệp vụ của bạn</b><span>Tính năng nghiệp vụ &amp; giao diện</span></div><div class="core-base"><b>NocoBase</b><span>Dữ liệu · Phân quyền · Phê duyệt · Tệp tin</span></div></div>
</figure>

## Các phiên bản

Cả Studio lẫn các ứng dụng do Studio xây dựng đều có thể tự triển khai trên hạ tầng riêng của bạn. Tổ chức của bạn giữ toàn quyền kiểm soát mã nguồn, thông tin xác thực và dữ liệu, đồng thời tự do sử dụng bất kỳ công cụ coding và model nào được hỗ trợ.

| Phiên bản | Phù hợp cho |
| --- | --- |
| Community Edition (CE) | Miễn phí sử dụng. Bao gồm quy trình Standard và Lightweight cùng bộ tính năng bàn giao đội nhóm cốt lõi, người phụ trách nhiệm vụ trực tiếp nghiệm thu. |
| Professional | Bổ sung [cộng tác đa vai trò](use/multi-role-workflow.md) và quy trình tùy chỉnh, cho phép tách riêng người đề xuất yêu cầu và người phụ trách nhiệm vụ. |
| Enterprise (EE) | Bao gồm toàn bộ tính năng của Professional cùng [quản trị chất lượng](quality/overview.md) liên tục: quản lý kịch bản cốt lõi, kiểm thử thực tế theo sáu chiều và theo dõi xu hướng chất lượng. |

## Bước tiếp theo

- [Dùng thử nhanh cục bộ](setup/quick-try.md): Khởi chạy môi trường Studio Community Edition ngay trên máy tính cá nhân chỉ trong vài phút.
- [Triển khai production](setup/install.md): Triển khai Studio trên máy chủ riêng và thiết lập vận hành bằng agent cục bộ.
- [Một yêu cầu được hoàn thành như thế nào](intro/how-a-request-gets-done.md): Theo dõi một ví dụ xuyên suốt từ lúc nêu yêu cầu đến khi phát hành.
- [My Sessions](join/runner-agent.md): Trao đổi yêu cầu với Runner Agent ngay trên trình duyệt và chuyển thành nhiệm vụ chỉ bằng một cú nhấp chuột.
