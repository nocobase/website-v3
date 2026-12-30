---
title: Tích hợp nền tảng Git
metaDescription: "Kết nối GitHub, GitLab, Gitee và Gitea với Studio, đồng thời cấu hình quyền truy cập kho mã nguồn, webhook, khóa SSH, thứ tự ưu tiên thông tin xác thực Git và ủy quyền tài khoản cá nhân."
---

Kết nối một nền tảng Git cho phép Studio tự động tạo và clone kho mã nguồn, push nhánh phát triển, mở pull request hoặc merge request và đồng bộ kết quả kiểm tra CI. Các kết nối của đội được quản lý tại **Settings › Integrations › Git**, gồm hai thẻ: **Connections** và **SSH keys**.

![Quản lý các kết nối nền tảng Git của đội](https://static-docs.nocobase.com/studio-en-git-20261111-normal-2x.webp)

## Các nền tảng được hỗ trợ

Studio tích hợp với bốn nền tảng Git. Phương thức xác thực, giao thức truyền tải và CLI yêu cầu trên runner của từng nền tảng được liệt kê dưới đây:

| Nền tảng | Phiên bản hỗ trợ | Cách kết nối của đội | Giao thức truyền tải | CLI trên runner |
| --- | --- | --- | --- | --- |
| GitHub | github.com, GitHub Enterprise Server | GitHub App | HTTPS | `gh` |
| GitLab | gitlab.com, GitLab tự triển khai từ 14.1+ | Group access token hoặc personal access token | HTTPS / SSH | `glab` |
| Gitee | gitee.com | Personal access token | HTTPS / SSH | `gitee` |
| Gitea | Gitea tự triển khai | Personal access token (tùy chọn OAuth2) | HTTPS / SSH | `gt` |

Nếu hệ thống GitHub Enterprise Server hoặc GitLab tự triển khai của bạn dùng đường dẫn REST API khác mặc định, hãy ghi đè theo từng tên miền trong mục `studio.git.apiBaseUrls` của tệp `config.yml`. Xem [Tham chiếu cấu hình](../reference/config.md). Để cài đặt và kiểm tra các công cụ coding cũng như CLI nền tảng Git trên runner, xem [Runtime](runtimes.md).

Sau khi lưu kết nối, mở **Settings › Repository** trong dự án của bạn và chọn kho mã nguồn để liên kết. Để kết nối mã nguồn hiện có, xem [Cài đặt dự án](../project/settings.md). Khi nhiều nhóm dùng chung một máy chủ Git, hãy mở rộng danh sách kho mã nguồn trên từng thẻ kết nối để kiểm tra xem dự án đang gắn với kết nối nào.

## Kết nối GitHub

GitHub và GitHub Enterprise Server kết nối thông qua GitHub App. Bạn có thể tạo mới trong một luồng liền mạch hoặc nhập thủ công thông tin của một App có sẵn.

1. Mở **Settings › Integrations › Git**, nhấp **Add connection** rồi chọn **GitHub**.
2. Chọn chủ sở hữu App: **My account** hoặc **Organization** (với tổ chức, nhập tên định danh từ `github.com/<login>`).
3. Quyết định có bật webhook hay không tùy khả năng kết nối mạng: bật nếu GitHub có thể gọi trực tiếp tới Studio qua HTTPS; tắt khi dùng thử cục bộ hoặc chạy trong mạng nội bộ để Studio chuyển sang kiểm tra định kỳ mỗi phút.
4. Nhấp **Create on GitHub**, đặt tên App trên GitHub và xác nhận tạo mới.
5. Cài đặt App vào tài khoản hoặc tổ chức mục tiêu, chọn phạm vi kho mã nguồn rồi quay lại Studio.

![Kết nối một tổ chức GitHub và bật hoặc tắt webhook tùy nhu cầu](https://static-docs.nocobase.com/studio-en-github-connection-20261111-normal-2x.webp)

| Quyền truy cập kho mã nguồn | Khi nào nên dùng |
| --- | --- |
| All repositories | Bạn muốn Studio tự động tạo kho mã nguồn mới và tự động bao gồm các kho tạo trong tương lai |
| Only select repositories | Bạn chỉ muốn kết nối một số kho mã nguồn hiện có nhất định |

Nếu đã có sẵn GitHub App, nhấp **Already have a GitHub App? Enter manually** để điền thông tin xác thực. Để kết nối thêm tài khoản hoặc tổ chức khác cùng cài đặt App đó, hãy dùng **Add installation**. Nếu một kho mã nguồn mới tạo không hiển thị trong Studio, hãy kiểm tra lại đối tượng cài đặt và phạm vi truy cập kho của App.

## Kết nối GitLab, Gitee và Gitea

### GitLab

Khuyến nghị dùng group access token (yêu cầu vai trò **Owner** trong nhóm; trên GitLab.com, group token yêu cầu gói Premium hoặc Ultimate). Từ GitLab 14.1 trở lên, bạn cũng có thể dùng personal access token của một thành viên trong nhóm có quyền truy cập vào các kho mã nguồn mục tiêu.

1. Trong nhóm GitLab mục tiêu, vào **Settings › Access tokens**, tạo token mới và chọn phạm vi `api`.
2. Chọn vai trò phù hợp: **Developer** cho phép push nhánh, mở merge request và đọc pipeline; cần vai trò **Maintainer** nếu muốn Studio tự động tạo webhook cho kho mã nguồn.
3. Thêm kết nối GitLab trong Studio với địa chỉ máy chủ, đường dẫn nhóm và token.

Ví dụ với kho mã nguồn `https://git.example.com/gitlab/inventory-team/warehouse.git`:

| Trường trong Studio | Giá trị ví dụ |
| --- | --- |
| Host | `https://git.example.com/gitlab` (giữ nguyên đường dẫn phụ nếu GitLab triển khai dưới subpath) |
| Group | `inventory-team`, là đường dẫn URL của nhóm; với nhóm con, nhập đầy đủ đường dẫn như `inventory-team/apps` |
| Connection name | Tên gọi dễ nhận biết cho đội, ví dụ `Inventory team` |

![Nhập URL máy chủ GitLab và đường dẫn đầy đủ của nhóm](https://static-docs.nocobase.com/studio-en-gitlab-20261119-49dfcbb2d9.webp)

Sau khi lưu, kiểm tra tên nhóm và ngày hết hạn token trên thẻ kết nối, rồi liên kết kho mã nguồn trong phần cài đặt dự án.

### Gitee

Trên `gitee.com`, tạo một personal access token bằng tài khoản có quyền truy cập các kho mã nguồn mục tiêu, cấp các phạm vi `user_info`, `projects`, `pull_requests` và `hook`, rồi thêm kết nối Gitee trong Studio. Hiện chỉ hỗ trợ `gitee.com`, và các pull request sử dụng cơ chế squash merge.

### Gitea

Khi thêm kết nối Gitea trong Studio, nhập URL hệ thống (bao gồm đường dẫn phụ nếu có, không kèm `/api/v1`) cùng personal access token của một tài khoản chuyên dụng.

- Token phải có đủ các phạm vi `write:user`, `write:organization`, `write:repository` và `write:issue`.
- Tài khoản cần có quyền truy cập các kho mã nguồn mục tiêu; để tự động tạo webhook, tài khoản cần thêm quyền quản trị kho mã nguồn.
- Cần bật squash merge trên các kho mã nguồn mục tiêu.

Nếu muốn thành viên ủy quyền tài khoản Gitea qua trình duyệt bằng OAuth2, hãy tạo một ứng dụng OAuth2 trong Gitea, điền callback URL hiển thị trong Studio rồi nhập client ID và client secret tương ứng.

## Cấu hình webhook

Khi nền tảng Git có thể gọi tới Studio qua HTTPS, hãy bật webhook để nhận cập nhật thời gian thực về pull/merge request, lượt push tag và kết quả kiểm tra CI. Nếu Studio chạy trong mạng nội bộ hoặc máy cục bộ mà nền tảng Git không gọi ngược lại được, hãy tắt webhook trên kết nối đó để Studio tự kiểm tra cập nhật mỗi phút.

Mỗi thẻ kết nối hiển thị trạng thái kết nối, số kho mã nguồn truy cập được và trạng thái webhook. Hãy xoay vòng access token trước khi hết hạn để tránh gián đoạn việc đồng bộ pipeline, nhận diện phiên bản hoặc checkout nhiệm vụ.

## Quản lý khóa SSH

Các kết nối GitLab, Gitee và Gitea hỗ trợ chuyển phương thức clone sang **SSH** để runner pull và push code qua SSH. Việc thao tác pull/merge request và đồng bộ trạng thái kiểm tra CI vẫn tiếp tục sử dụng thông tin xác thực API của nền tảng.

1. Tại **Settings › Integrations › Git**, tạo mới hoặc chỉnh sửa một kết nối và đặt phương thức clone là **SSH**.
2. Chọn một khóa có sẵn, hoặc chuyển sang thẻ **SSH keys**, nhấp **New key** rồi đặt tên.
3. Sao chép khóa công khai vừa tạo và gắn vào một tài khoản bot trên nền tảng Git có quyền đọc/ghi đối với các kho mã nguồn mục tiêu.
4. Khi lưu kết nối mới, hệ thống tự động kiểm tra SSH. Khi chỉnh sửa kết nối hiện có, nhấp **Test SSH connection**, chờ kiểm tra đạt rồi lưu lại. Các dự án đã liên kết vẫn giữ nguyên cấu hình kho mã nguồn của mình.

![Tạo khóa dùng chung trong thẻ SSH keys thuộc cài đặt Git](https://static-docs.nocobase.com/studio-en-ssh-20261126-1bb7b5be4e.webp)

Nếu thẻ kết nối hiển thị **SSH test pending**, hãy kiểm tra quyền truy cập kho mã nguồn của tài khoản đang gắn khóa công khai và kiểm tra lại SSH URL của kho, sau đó nhấp **Test SSH connection** lần nữa.

<span id="git-credential-order"></span>

## Thứ tự ưu tiên thông tin xác thực Git

Khi agent thực hiện thao tác Git (hoặc gọi các CLI của nền tảng như `gh`, `glab`, `gt`, `gitee`) trong nhiệm vụ hoặc **My Sessions**, Studio chọn thông tin xác thực theo thứ tự sau:

| Tình huống | Thứ tự sử dụng | Chi tiết |
| --- | --- | --- |
| Kho mã nguồn đã kết nối trong Studio (nhiệm vụ, hoặc phiên đã chọn dự án) | **1. Ủy quyền Git cá nhân → 2. Kết nối Git của đội / tổ chức** | Ưu tiên thông tin ủy quyền cá nhân của người phụ trách nhiệm vụ hoặc người khởi tạo phiên tại **Account settings › Git**; nếu chưa liên kết thì dùng kết nối của đội tại **Settings › Integrations › Git**. Không bao giờ dùng đăng nhập Git cục bộ trên máy runner. |
| Kho mã nguồn chưa kết nối trong Studio (phiên không chọn dự án, hoặc kho ngoài chưa gắn kết nối) | **Thông tin xác thực Git có sẵn trên máy runner** | Studio không truyền thông tin xác thực cho các kho này, nên Git và CLI của nền tảng dùng trực tiếp cấu hình đăng nhập đã có trên máy runner. |

Với kho mã nguồn đã kết nối trong Studio, nếu ủy quyền Git cá nhân đã liên kết bị hết hạn, thu hồi hoặc thiếu quyền ghi khi thực hiện thao tác ghi, lượt chạy sẽ báo lỗi ngay thay vì âm thầm chuyển sang kết nối của đội hay dùng thông tin xác thực cục bộ trên runner.

## Ủy quyền tài khoản cá nhân

Mặc định, khi một thành viên chưa liên kết tài khoản Git cá nhân trong cài đặt tài khoản, các nhiệm vụ agent do họ khởi tạo sẽ push code và mở PR hoặc MR dưới danh tính của kết nối đội.

Để cho phép thành viên commit và mở PR hoặc MR bằng chính tài khoản Git của mình, hãy bật quyền ủy quyền cá nhân trên kết nối đội tương ứng:

- **Allow personal tokens**: Khi bật, thành viên có thể dán personal access token tại **Account settings › Git** để Studio thao tác trên kho mã nguồn với tư cách thành viên đó. Khi tắt, hình thức ủy quyền bằng token cá nhân sẽ bị chặn.
- **Ủy quyền OAuth / mã thiết bị**: Khi GitHub App đã cấu hình Client ID và Client secret (hoặc bật Device Flow trên App), hay kết nối Gitea đã cấu hình ứng dụng OAuth2, thành viên có thể ủy quyền tài khoản cá nhân qua đăng nhập trình duyệt hoặc mã xác minh thiết bị.

Tài khoản cá nhân liên kết vẫn phải có quyền ghi trên kho mã nguồn mục tiêu. Tài khoản chỉ có quyền đọc sẽ không thể push nhánh hay tạo PR/MR.
