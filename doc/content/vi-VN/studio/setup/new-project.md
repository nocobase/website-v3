---
title: Chuẩn bị dự án đầu tiên
metaDescription: "Kết nối nền tảng Git, thêm runtime dùng chung, cấu hình Lead Agent và khởi tạo dự án đầu tiên sau khi triển khai Studio."
---

Sau khi hoàn tất [Triển khai production](install.md) và thiết lập [Vận hành Studio bằng agent cục bộ](../admin/local-agent-ops.md), hãy thực hiện bốn bước dưới đây để kết nối nền tảng Git, đưa một runtime dùng chung vào hoạt động, kiểm tra Lead Agent và khởi tạo dự án đầu tiên.

![Quản lý ứng dụng nghiệp vụ, theo dõi tiến độ nhiệm vụ và tạo dự án mới từ danh sách dự án](https://static-docs.nocobase.com/v3/studio/projects-list-en-20261225.webp)

## Thiết lập bằng coding agent cục bộ (khuyến nghị)

Coding agent cục bộ có thể thực hiện trọn vẹn cả bốn bước thông qua `nb-studio` và SSH — từ kết nối Git (GitHub, GitLab, Gitea hoặc Gitee), cài đặt và tinh chỉnh Runner dùng chung, kiểm tra cấu hình Lead Agent, đến tạo và theo dõi dự án đầu tiên. Bạn chỉ cần tham gia ở các bước ủy quyền như bấm cài đặt GitHub App (hoặc cung cấp token) và đăng nhập lần đầu vào các công cụ lập trình trên máy chủ Runner.

```prompt
Đọc https://docs.nocobase.com/studio/setup/new-project/ và giúp tôi chuẩn bị dự án Studio đầu tiên:
1. Kiểm tra hoặc tạo kết nối Git bằng nb-studio (<GitHub / GitLab / Gitea / Gitee, tài khoản hoặc URL>) và xác nhận quyền truy cập kho lưu trữ.
2. Kiểm tra và kết nối máy chủ runtime dùng chung <runner-1> qua SSH, xác nhận các công cụ lập trình cần thiết đã đăng nhập và runtime ở trạng thái trực tuyến.
3. Kiểm tra cấu hình model ưu tiên và model dự phòng của Lead Agent.
4. Tạo dự án đầu tiên <tên-dự-án>, theo dõi nhiệm vụ Initialize project đến khi hoàn tất và kiểm tra hai công tắc kiểm tra (checks) và PR preview.
```

Các mục dưới đây mô tả từng bước trên giao diện để bạn có thể tự thao tác thủ công hoặc đối chiếu kết quả do agent thực hiện.

## Tích hợp nền tảng Git

Với các nền tảng xác thực bằng token (GitLab, Gitea, Gitee hoặc GitHub token), coding agent cục bộ có thể tạo và kiểm tra kết nối trực tiếp bằng lệnh `nb-studio git connection create`. Để cấu hình trên giao diện, vào **Settings › Integrations › Git**, bấm **Add connection** và chọn **GitHub** (với GitLab, Gitee hoặc Gitea, xem [Tích hợp nền tảng Git](../configure/git.md)):

1. Chọn **My account** hoặc **Organization** đích. Nếu Studio chạy trong mạng nội bộ hoặc localhost nơi webhook công khai không thể gọi tới, hãy tắt webhook và dùng cơ chế kiểm tra định kỳ (polling).
2. Bấm **Create on GitHub**, làm theo hướng dẫn để tạo và cài đặt GitHub App, đồng thời chọn **All repositories** ở mục **Repository access** để Studio có thể tự động tạo và truy cập các kho lưu trữ mới.
3. Quay lại Studio và xác nhận thẻ kết nối hiển thị **Connected** kèm số lượng kho lưu trữ truy cập được.

## Kết nối runtime dùng chung

Chuẩn bị một máy chủ Linux hoặc macOS chuyên dụng (khuyến nghị 16 vCPU, 32 GB RAM và 200 GB+ ổ đĩa — xem [Phần cứng và hoạch định năng lực](hardware.md); trên Windows thì dùng WSL). Dưới tài khoản người dùng không phải root sẽ chạy dịch vụ nền, hãy cài đặt **Node.js 24+**, **pnpm 11.11+**, **Git**, CLI tương ứng của nền tảng Git (như `gh`) và ít nhất một công cụ lập trình (Claude Code, Codex, OpenCode hoặc Pi).

Trong Studio, mở **Agent Management › Runtimes**:

1. Bấm **Add runtime** và đặt **Scope** là **Shared**.
2. Chọn các công cụ lập trình đã cài trên máy chủ đó, đặt mức **Max concurrency** thận trọng để kiểm thử ban đầu, rồi bấm **Generate install command**.
3. Đưa lệnh vừa tạo cho [coding agent cục bộ](../admin/local-agent-ops.md#common-operations) chạy qua SSH (hoặc tự chạy trực tiếp trên máy chủ), sau đó chờ đến khi runtime báo **Online** và từng công cụ báo **Signed in**.

> [!TIP] Cài đặt công cụ từ hai nhà cung cấp trở lên trên cùng một runtime
> Hãy đặt các công cụ lập trình dùng cho điều phối, triển khai code và review chéo độc lập trên cùng một máy chủ Runner. Khi một nhiệm vụ chuyển đổi model giữa các giai đoạn, mọi bước đều tái sử dụng chung bản checkout kho lưu trữ, thư viện phụ thuộc và artifact build thay vì phải khởi tạo lại môi trường từ đầu trên một máy khác.

Khi runtime dùng chung trên production đã trực tuyến, hãy áp dụng các tinh chỉnh cấp hệ điều hành trong [Tinh chỉnh runtime](../configure/runtime-tuning.md). Để xem đầy đủ tùy chọn runtime, xem [Runtimes](../configure/runtimes.md).

## Cấu hình Lead Agent

Ngay khi runtime trực tuyến, các tổ hợp **Coding tool · Model** phổ biến sẽ được đăng ký tự động. Mở **Agent Management › Agents**:

1. Xác nhận mục **Where it runs** đã liệt kê runtime dùng chung mới tạo. Các mô tả vai trò mặc định là đủ dùng để bắt đầu.
2. Trong thẻ **Lead Agent** ở đầu trang, bấm **Settings**, chọn một model mạnh về suy luận và lập kế hoạch làm **First choice**, thêm một model **Fallback** nếu bạn có model khác, rồi lưu lại.

![Cấu hình model ưu tiên và model dự phòng cho Lead Agent](https://static-docs.nocobase.com/studio-en-coordinator-20261111-normal-2x.webp)

Để tùy chỉnh trách nhiệm từng model và giới hạn lượt chạy, xem [Cấu hình đội agent](../configure/agents.md).

## Tạo dự án đầu tiên

Vào **Development › Projects** và bấm **New project** (người tạo mặc định sẽ là trưởng dự án):

1. Nhập tên và mô tả dự án (ví dụ: **Supplier Management**).
2. Trong mục **Code location**, chọn **New repository**, chọn tài khoản hoặc tổ chức Git đã kết nối, nhập tên kho lưu trữ chưa được sử dụng và giữ nguyên tùy chọn **Private repository**.
3. Chọn **NocoBase app** để khởi tạo, giữ nguyên **Default template**, rồi bấm **Create**.

![Tạo kho lưu trữ riêng tư được khởi tạo bằng mẫu ứng dụng NocoBase mặc định](https://static-docs.nocobase.com/studio-en-new-project-20261111-normal-2x.webp)

Studio tự động tạo một nhiệm vụ **Initialize project**. Lead Agent sẽ giao cho một Execution Agent khởi tạo khung ứng dụng NocoBase, cài đặt thư viện phụ thuộc và push commit đầu tiên lên branch mặc định. Dự án sẵn sàng khi:

- Trạng thái của nhiệm vụ **Initialize project** là **Done**.
- Branch mặc định của kho lưu trữ đã có đầy đủ mã nguồn ứng dụng NocoBase.
- Trang tổng quan dự án không còn hiển thị biểu ngữ **Complete project initialization**.

![Trang tổng quan dự án hiển thị tiến độ nhiệm vụ và lối tắt cài đặt](https://static-docs.nocobase.com/studio-en-supplier-overview-20261111-normal-2x.webp)

Nếu muốn gắn một kho lưu trữ có sẵn thay vì tạo mới, hãy chọn kho đó trong lúc tạo dự án và bỏ chọn phần khởi tạo — xem [Cài đặt dự án](../project/settings.md).

Sau khi khởi tạo xong, hãy kiểm tra hai công tắc độc lập trong **Project settings › Repository**:

- **Checks**: Mặc định là **Agent self-check** để nhiệm vụ tự chạy kiểm tra trước khi bàn giao mà không cần CI bên ngoài. Nếu bạn đã dùng GitHub Actions hoặc hệ thống CI khác, hãy chuyển sang CI ngoài — xem [Kiểm tra kho lưu trữ](../configure/checks.md).
- **Preview environment**: Giữ nguyên **Agent build** nếu người review cần kiểm thử giao diện trước khi merge, hoặc chọn **Do not build** cho các kho lưu trữ không cần preview — xem [PR preview](../configure/pr-previews.md).

Khi quá trình khởi tạo hoàn tất, bạn có thể bắt đầu triển khai yêu cầu qua [My Sessions](../join/runner-agent.md) hoặc [Gửi yêu cầu](../use/raise-a-request.md). Khi sẵn sàng mời đồng đội tham gia, hãy tới [Thành viên và vai trò](../admin/members-and-roles.md).
