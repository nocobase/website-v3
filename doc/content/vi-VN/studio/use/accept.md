---
title: Nghiệm thu và merge
metaDescription: "Rà soát báo cáo bàn giao, kết quả kiểm tra PR và review độc lập, tự kiểm thử trên bản xem trước PR trực tiếp bằng các vai trò nghiệp vụ thực tế rồi merge hoặc trả lại yêu cầu sửa đổi."
---

Khi các agent hoàn tất lập trình, tự kiểm thử và review độc lập, Studio tạo một báo cáo bàn giao có cấu trúc và gửi nhiệm vụ sang giai đoạn nghiệm thu. Hãy đối chiếu báo cáo bàn giao cùng kết quả kiểm tra tự động với tiêu chí nghiệm thu của bạn — và **luôn mở bản xem trước trực tiếp để tự kiểm thử các luồng nghiệp vụ và phân quyền thực tế** trước khi merge.

Khi phần yêu cầu và phần phát triển được tách cho hai vai trò khác nhau, Người đề xuất yêu cầu (Requester) sẽ nghiệm thu kết quả nghiệp vụ trước, sau đó Người phụ trách phát triển (Development Owner) mới merge PR hoặc hoàn tất nhiệm vụ. Xem [Quy trình đa vai trò](multi-role-workflow.md#requester).

## Rà soát báo cáo bàn giao

Mở nhiệm vụ từ **My Tasks › Waiting for you** hoặc mục **Requester decisions** trong [Inbox](my-tasks.md#inbox). Kiểm tra thẻ **Needs you** ở đầu trang, rồi đọc lần lượt báo cáo bàn giao:

![Các nút thao tác nghiệm thu nằm ở đầu trang nhiệm vụ ngay trên báo cáo bàn giao có cấu trúc](https://static-docs.nocobase.com/studio-en-req-accept-20261111-normal-2x.webp)

| Mục | Nội dung cần đối chiếu |
| --- | --- |
| Bối cảnh trước đó và phương án đã thống nhất | Khớp với yêu cầu ban đầu và mọi quy tắc nghiệp vụ đã chốt trong quá trình trao đổi |
| Thay đổi | Đúng phạm vi được bàn giao trong đợt này |
| Kiểm chứng | Bản ghi kiểm thử, môi trường kiểm tra và các phát hiện từ bước review độc lập |
| Vấn đề tồn đọng | Các hạng mục chưa hoàn tất và mức độ ảnh hưởng |
| Tiêu chí nghiệm thu | Các kết quả kiểm chứng được đi kèm bằng chứng đối chiếu |

Nhấp vào ảnh chụp màn hình đính kèm để phóng to. Nếu thiếu bằng chứng kiểm chứng quan trọng, hãy yêu cầu agent bổ sung trước khi ra quyết định.

## Kiểm thử trên bản xem trước trực tiếp

> [!IMPORTANT] Luôn kiểm thử trên bản xem trước trực tiếp — đừng merge chỉ vì các bước kiểm tra đều xanh
> Kiểm tra tự động và review chéo model giúp phát hiện lỗi build, lỗi hồi quy và sai sót code rõ ràng, nhưng không thể thay thế việc kiểm chứng sản phẩm thực tế. Luôn mở bản xem trước trực tiếp và đi qua các kịch bản nghiệm thu để xác minh bố cục giao diện, phân quyền theo vai trò thực tế và các trường hợp biên trước khi merge.

Có **hai cách nhanh để mở bản xem trước trực tiếp** (được đánh dấu bên dưới):

1. **Bên phải dòng PR ngay dưới tiêu đề nhiệm vụ**: Nhấp **Preview** để mở thẳng ứng dụng xem trước trực tiếp, và nhấp **Account** bên cạnh để xem cũng như sao chép thông tin đăng nhập quản trị viên ban đầu của bản xem trước.
2. **Thẻ Code & previews**: Nhấp **Open preview** trên thẻ PR liên kết và xác nhận ở cuối thẻ rằng trạng thái xem trước là **Accessible** và đã phản ánh commit mới nhất.

![Mở bản xem trước trực tiếp và sao chép thông tin đăng nhập từ dòng PR hoặc thẻ Code & previews](https://static-docs.nocobase.com/studio-en-preview-20261218-4281944573.webp)

Khi đã vào ứng dụng xem trước, hãy kiểm tra ba điểm sau:

- **Xác nhận đúng commit mới nhất**: Nếu có commit mới được đẩy lên sau khi bản xem trước được dựng, hãy đợi bản xem trước cập nhật xong rồi mới kiểm thử để tránh kiểm tra nhầm code cũ.
- **Đối chiếu nguyên mẫu và kịch bản nghiệm thu**: So sánh giao diện đang chạy với nguyên mẫu HTML đã duyệt và các tiêu chí nghiệm thu, kiểm thử các luồng chính — tạo mới, chỉnh sửa, lọc, phê duyệt — cũng như các trường hợp biên.
- **Chuyển sang các vai trò nghiệp vụ thực tế để kiểm tra phân quyền**: Đừng chỉ bấm thử bằng tài khoản quản trị hệ thống rồi nhấn merge. Hãy đăng nhập bằng các vai trò thông thường và vai trò bị giới hạn để xác nhận phạm vi hiển thị menu, phạm vi dữ liệu theo dòng và khả năng chặn các thao tác không có quyền.

Để xem cách cấu hình build xem trước, thử lại lượt triển khai và quy tắc bỏ qua, xem [Bản xem trước PR](../configure/pr-previews.md#pr-previews).

## Kiểm tra PR và review độc lập

Nhấp **View changes** để mở thẳng PR trên nền tảng lưu trữ mã nguồn, hoặc dùng thẻ **Code & previews** để xem tập trung các PR liên kết, trạng thái kiểm tra và đường dẫn nhật ký:

![Kết quả kiểm tra PR, thông tin bản xem trước và điểm thao tác merge ngay trong nhiệm vụ](https://static-docs.nocobase.com/studio-en-req-preview-20261111-normal-2x.webp)

- **Kiểm tra PR**: Nguồn kiểm tra được cấu hình theo từng kho mã nguồn, hỗ trợ CI của nền tảng lưu trữ mã nguồn, CI bên ngoài hoặc bước tự kiểm tra của agent (xem [Kiểm tra kho mã nguồn](../configure/checks.md)). Mọi mục kiểm tra không gắn nhãn **Reference** đều là bắt buộc; kiểm tra dạng tham khảo thất bại sẽ không chặn thao tác merge trong Studio.
- **Review code độc lập**: Trong quy trình tiêu chuẩn, Lead Agent ưu tiên chọn một agent phù hợp và đang sẵn sàng sử dụng **nhà cung cấp model khác** để review độc lập (chỉ dùng cùng nhà cung cấp khi không có model chéo nhà cung cấp khả dụng). Tiêu chí review và mức độ nghiêm trọng của lỗi tuân theo [Skills](../project/skills.md) review của dự án. Các vấn đề nghiêm trọng gây chặn sẽ được trả về cho agent triển khai xử lý; các vấn đề ngoài phạm vi hiện tại được ghi nhận kèm mức ảnh hưởng và bằng chứng để theo dõi riêng.

Nếu một PR đang chờ nghiệm thu phát sinh xung đột merge hoặc thất bại ở các bước kiểm tra bắt buộc, hãy nhấp **Resolve conflicts**, **Fix failed checks** hoặc **Resolve conflicts and fix checks** ngay trong thẻ **Needs you**. Nhiệm vụ sẽ quay về **In Progress** để agent tự động xử lý:

![Trả các bước kiểm tra PR bị lỗi về cho agent xử lý trực tiếp từ thẻ Needs you](https://static-docs.nocobase.com/studio-en-fix-20261218-fe655663f1.webp)

## Merge PR

Khi quá trình kiểm thử trên bản xem trước trực tiếp đã đạt, PR không còn ở trạng thái bản nháp (draft), không có xung đột merge và toàn bộ kiểm tra bắt buộc đều xanh:

1. Nhấp **Merge**, rà soát nhánh đích, phương thức merge và tiêu đề commit rồi xác nhận.
2. Nếu có commit mới đẩy lên PR trong lúc bạn đang xác nhận, Studio sẽ nhắc xác nhận lại để không bao giờ vô tình merge phần code chưa được kiểm chứng.
3. Khi tất cả PR liên kết đã được merge, nhiệm vụ tự động chuyển sang **Done**.

Với những nhiệm vụ không có PR (như nghiên cứu hoặc viết tài liệu), nhấp **Accept** để hoàn tất nhiệm vụ.

**Ranh giới trách nhiệm và quyền merge**:

- Cả Lead Agent lẫn các Execution Agent đều không thể thay con người nghiệm thu nhiệm vụ hay merge code.
- Thao tác merge ưu tiên dùng tài khoản Git cá nhân bạn đã kết nối, chỉ dùng kết nối Git của không gian làm việc khi chưa có tài khoản cá nhân. Phân quyền và quy tắc bảo vệ nhánh trên nền tảng lưu trữ mã nguồn của bạn luôn có hiệu lực.
- Khi kiểm tra bắt buộc thất bại hoặc chưa có kết quả báo cáo, thành viên có quyền ghi đè có thể chọn **Merge anyway** và nhập lý do; Studio ghi nhận thao tác này trên cả PR lẫn lịch sử hoạt động của nhiệm vụ (agent không được phép thực hiện ghi đè).

Nếu bạn merge PR trực tiếp trên nền tảng lưu trữ mã nguồn, Studio sẽ tự động đồng bộ trạng thái qua webhook hoặc cơ chế kiểm tra định kỳ. Chỉ dùng **Mark as merged** khi cần ghi nhận thủ công. Để theo dõi bàn giao sau khi merge, xem [Phát hành](../release/overview.md).

## Trả lại yêu cầu sửa đổi

Nếu phát hiện bất kỳ sai lệch nào khi kiểm thử bản xem trước hoặc đọc báo cáo bàn giao, đừng cố merge. Nhấp **Send back**, nêu rõ **bạn đã dùng tài khoản nào, thao tác những bước nào, thực tế thấy gì và kỳ vọng là gì** rồi gửi. Nhiệm vụ quay về trạng thái **In Progress** để Lead Agent giao sửa lỗi và gửi nghiệm thu lại:

```prompt
Khi đăng nhập bản xem trước bằng tài khoản nhân viên thu mua, tôi vẫn tạo được đơn hàng mới cho nhà cung cấp đang bị tạm ngưng. Cần chặn tạo đơn hàng mới với nhà cung cấp đang tạm ngưng, đồng thời vẫn cho xem các đơn hàng cũ và cho phép nhập kho nhận hàng.
```

<span id="reopen"></span>

## Mở lại nhiệm vụ

Các nhiệm vụ do Lead Agent quản lý vẫn có thể tiếp tục sau khi đã chuyển sang **Done** hoặc **Canceled**. Khi người phụ trách nhiệm vụ nhắc tới `@` Lead Agent trong bình luận và mô tả phần việc cần làm tiếp, nhiệm vụ sẽ tự động chuyển lại sang **In Progress**. Nếu đang có yêu cầu bàn giao quyền phụ trách chưa xử lý, hãy hoàn tất bàn giao trước.
