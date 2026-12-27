---
title: Quản lý dự án
metaDescription: Theo dõi tiến độ bàn giao dự án và quản lý thành viên, kho mã nguồn, ghi nhận tác giả commit mặc định, biến chạy cho agent cùng quy trình xóa hoặc khôi phục dự án.
---

Dự án là đơn vị cốt lõi trong Studio để tổ chức kho mã nguồn, nhiệm vụ, quy trình, kho tri thức và thông tin xác thực khi chạy agent. Ngay từ không gian dự án, bạn có thể theo dõi tiến độ nhiệm vụ và phát hành rõ ràng trong nháy mắt, đồng thời duy trì tách biệt quyền truy cập thành viên, cách ghi nhận tác giả commit và biến môi trường cho từng dự án.

<span id="project-overview"></span>

## Tổng quan dự án

Thẻ **Overview** tổng hợp số lượng nhiệm vụ, phân bố trạng thái và tiến độ phát hành. Mọi bước thiết lập chưa hoàn tất — như kết nối kho mã nguồn hoặc cấu hình kiểm tra và bản xem trước — sẽ hiển thị trong mục **Next steps**.

![Tổng quan dự án tóm tắt nhiệm vụ và tiến độ bàn giao](https://static-docs.nocobase.com/studio-en-project-overview-20261111-normal-2x.webp)

Trưởng dự án và quản trị viên có thể mở **Settings › General** để cập nhật tên dự án, mô tả và **Default commit attribution** (chỉ ghi nhận thành viên là tác giả commit hoặc ghi thêm agent làm đồng tác giả; tùy chọn cá nhân trong hồ sơ từng thành viên sẽ được ưu tiên hơn thiết lập mặc định của dự án). Bạn cũng có thể cập nhật trạng thái, mức độ ưu tiên cùng ngày bắt đầu và kết thúc trong thuộc tính dự án.

- So sánh số nhiệm vụ hoàn thành và chu kỳ bàn giao giữa các dự án tại [Hiệu suất bàn giao](../insights/efficiency.md).
- Kiểm tra trạng thái chạy và nhật ký của từng nhiệm vụ tại [Theo dõi tiến độ](../use/follow-progress.md).
- Rà soát các thay đổi đã merge và tình trạng phát hành tại [Phát hành](../release/overview.md).
- Ở các dự án thuộc phiên bản Enterprise, nhiệm vụ kiểm thử chất lượng cũng xuất hiện trong danh sách **Tasks**; xem độ phủ kiểm thử và các phát hiện trong thẻ **Quality** của dự án (xem [Tổng quan chất lượng](../quality/overview.md)).
- Cấu hình quy trình phát triển mặc định, người phụ trách mặc định và các skill thường trực của dự án trong thẻ **Workflows** (xem [Quy trình](workflows.md)).

## Thành viên dự án

Mở thẻ **Members** của dự án để tìm và thêm các thành viên hiện có trong không gian làm việc. Người dùng mới cần tham gia không gian làm việc trước (xem [Thành viên và vai trò](../admin/members-and-roles.md)), hoặc bạn có thể gán thẳng họ vào dự án ngay lúc gửi lời mời.

![Thành viên dự án và thiết lập trưởng dự án](https://static-docs.nocobase.com/studio-en-project-members-20261111-normal-2x.webp)

- **Everyone**: Toàn bộ thành viên trong không gian làm việc đều có thể xem dự án.
- **Project members only**: Quyền truy cập chỉ giới hạn cho thành viên dự án và quản trị viên.
- **Project lead**: Chọn từ danh sách thành viên hiện tại của dự án. Trước khi gỡ trưởng dự án hiện tại, hãy chỉ định một thành viên khác thay thế.

<span id="connect-an-existing-repository"></span>

## Cài đặt kho mã nguồn

Quản lý các kho mã nguồn Git đã kết nối tại **Settings › Code repositories**. Một dự án có thể liên kết nhiều kho mã nguồn, trong đó kho đầu tiên trong danh sách là kho chính. Gỡ liên kết chỉ ngắt kết nối kho mã nguồn khỏi dự án chứ không bao giờ xóa kho trên nền tảng Git của bạn. Mỗi thẻ kho mã nguồn cấu hình độc lập nguồn kiểm tra, quy tắc branch và bản build xem trước — xem [Kiểm tra](../configure/checks.md) và [Bản xem trước PR](../configure/pr-previews.md).

![Cấu hình kiểm tra, quy tắc branch và bản xem trước trên thẻ kho mã nguồn](https://static-docs.nocobase.com/studio-guide-en-repository-20261127-ef8757adea8b.webp)

**Kết nối kho mã nguồn có sẵn**: Trong **New project**, chọn **Existing repository** và chọn kho mã nguồn mục tiêu có thể truy cập qua kết nối Git của không gian làm việc:

- Với ứng dụng đã phát triển sẵn, chọn **Do not initialize**.
- Để bổ sung bộ khung ứng dụng khởi đầu, chọn **NocoBase application** hoặc khởi tạo từ prompt. Agent sẽ giữ nguyên toàn bộ tệp hiện có và mở một branch cùng PR mới chứa các thay đổi khởi tạo để người phụ trách nghiệm thu.
- Nếu chưa chuẩn bị sẵn kho mã nguồn, chọn **Add later**. Để bắt đầu từ một ứng dụng trống, xem [Tạo dự án đầu tiên](../setup/new-project.md).

<span id="agent-run-variables"></span>

## Biến chạy của agent

Cấu hình biến môi trường và khóa bí mật phục vụ nhiệm vụ phát triển tại **Settings › Agent run variables**. Biến có thể áp dụng cho toàn bộ dự án hoặc riêng một kho mã nguồn. Khi nhiều biến trùng tên, phạm vi hẹp hơn sẽ ghi đè phạm vi rộng hơn theo thứ tự **Project → Repository → Agent**:

- Giá trị sẽ bị ẩn ngay sau khi lưu, và mỗi lần hiển thị lại khóa bí mật đều được ghi nhận người xem cùng thời điểm xem.
- Khi chọn **Read from runtime**, giá trị chỉ nằm trên máy chủ runner thay vì lưu trong cơ sở dữ liệu của Studio. Đội vận hành nạp trực tiếp biến đó trên runner bằng lệnh `nocobase-runner env set NAME` (xem [CLI nocobase-runner](../reference/runner.md#environment-variables)).
- Bật **Shared runtimes only** để đảm bảo các công việc có sử dụng biến nhạy cảm chỉ được điều phối lên các runtime dùng chung và không bao giờ chạy trên runtime cá nhân.

> [!NOTE] Phân biệt biến chạy của agent và biến ứng dụng lưu trữ
> Chuỗi kết nối cơ sở dữ liệu và cấu hình bên thứ ba mà ứng dụng xem trước hoặc ứng dụng kiểm thử cần lúc chạy thuộc về [Môi trường](../admin/environments.md) hoặc biến riêng của từng ứng dụng, không đặt trong biến chạy của agent.

## Xóa và khôi phục dự án

Quản trị viên có thể xóa các dự án không còn bảo trì từ menu mở rộng của dự án. Xóa dự án chỉ gỡ bỏ lớp nhóm dự án — các nhiệm vụ hiện có vẫn còn nguyên vẹn bên ngoài dự án và các kho mã nguồn trên nền tảng Git không bị ảnh hưởng.

Để khôi phục góc nhìn cộng tác của dự án đã xóa, hãy tạo một dự án mới, kết nối lại kho mã nguồn Git ban đầu và chuyển các nhiệm vụ còn lưu vào lại dự án đó. Bộ nhớ dự án nằm trong thư mục `.nb-studio/memory/` của kho mã nguồn sẽ tự động khả dụng trở lại ngay sau khi kết nối lại.
