---
title: Runtime
metaDescription: "Kết nối và quản lý các máy chủ Runner dùng chung hoặc cá nhân, cấu hình 22 công cụ coding, giới hạn đồng thời và hạn mức, kiểm tra Git CLI, tự động tạm dừng khi quá tải, biến môi trường và quy tắc điều phối."
---

Runtime (máy chủ Runner) là máy nơi các agent thực sự chạy công cụ coding, sử dụng phiên đăng nhập model và thực thi lập trình, build cũng như kiểm thử. Studio hỗ trợ 22 công cụ coding trên cả runtime dùng chung do đội quản lý lẫn máy cá nhân, giữ cho quá trình thực thi luôn ổn định nhờ giới hạn chạy đồng thời, ngưỡng hạn mức và cơ chế bảo vệ quá tải tài nguyên.

> [!WARNING]
> Hãy chạy mọi Runner dùng chung hoặc cá nhân bên trong máy ảo hoặc môi trường cô lập. Các agent thực thi với đầy đủ quyền trên máy chủ — một runtime không phải là hộp cát bảo mật (sandbox).

![Danh sách Runtimes hiển thị máy chủ build-01 đang tạm dừng nhận việc mới do tải CPU cao](https://static-docs.nocobase.com/studio-en-runtimes-20261220-cd700c43ab.webp)

Để xem cách dùng runner CLI (đăng ký, xem nhật ký, cập nhật và gỡ cài đặt), tham khảo [Lệnh nocobase-runner](../reference/runner.md). Để tinh chỉnh systemd, cgroup và bộ nhớ Linux cho máy chủ production, xem [Tinh chỉnh runtime](runtime-tuning.md).

## Runtime dùng chung và runtime cá nhân

Runtime có hai phạm vi là **Shared** và **Personal**:

| Phạm vi | Ai có thể thêm | Công việc được phép chạy | Biến môi trường và quyền riêng tư |
| --- | --- | --- | --- |
| Shared | Thành viên có quyền quản lý runtime | Chạy nhiệm vụ cho mọi thành viên, nạp biến và thông tin bí mật của chính người gửi yêu cầu | Nhận các biến dùng chung; phù hợp cho model và năng lực build do đội quản lý |
| Personal | Mọi thành viên đã đăng nhập | Chỉ chạy các bước nhiệm vụ và phiên Runner Agent khởi tạo thay mặt chủ sở hữu | Các biến gắn nhãn **Shared runtimes only** không bao giờ được gửi tới runtime cá nhân; nếu người khác muốn một bước trên nhiệm vụ của bạn chạy trên runtime cá nhân của bạn, bạn phải xác nhận trước |

Chỉ **chủ sở hữu** của runtime mới có quyền sửa tên, giới hạn đồng thời, danh sách công cụ đang bật, chính sách cục bộ hoặc phạm vi (người dùng khác sẽ thấy thông báo rằng chỉ chủ sở hữu mới được phép thay đổi).

Khi nhiều runtime cùng cung cấp một công cụ coding và model, trang **Agents** sẽ gộp chúng thành một mục duy nhất. Để xem máy chủ nào thực sự đã chạy một bước, hãy mở mục **Run history** của nhiệm vụ.

## Cài đặt và kết nối một runtime

### Điều kiện tiên quyết của máy chủ

| Yêu cầu | Chi tiết |
| --- | --- |
| Phần cứng | Với máy chủ Runner chuyên biệt, bắt đầu từ 16 vCPU, 32 GB RAM và đĩa từ 200 GB trở lên (khuyến nghị 300 GB SSD cho production), dự trù 4 GB RAM cho mỗi phiên đồng thời. Với thử nghiệm cục bộ, dùng mức đồng thời 2 và 8 GB RAM. Xem [Hoạch định phần cứng và năng lực](../setup/hardware.md). |
| Hệ điều hành | macOS hoặc Linux (dùng WSL trên Windows). |
| Công cụ nền tảng | Node.js 24+, Git và pnpm 11 (`npm install -g pnpm@11`) cho các ứng dụng NocoBase. |
| Công cụ coding | Cài ít nhất một công cụ coding được hỗ trợ, đăng nhập dưới đúng tài khoản hệ điều hành chạy dịch vụ nền và xác nhận công cụ phản hồi bình thường. |
| Mạng và trình duyệt | Truy cập được tới Studio, máy chủ Git, các điểm cuối model và kho gói phần mềm. Các nhiệm vụ cần xác minh giao diện cần cài thêm Chromium cùng các thư viện phụ thuộc của hệ điều hành. |

### Thêm và cài đặt

1. Mở **Agent Management › Runtimes** và nhấp **Add runtime**.
2. Chọn phạm vi **Shared** hoặc **Personal** và tích chọn các công cụ coding đã cài trên máy.
3. Đặt **Max concurrency** (mặc định là 3; hãy bắt đầu ở mức 1 trên máy chủ hoàn toàn mới rồi nâng dần sau khi xác nhận chạy ổn định).
4. Nhấp **Generate install command** và chọn hệ điều hành của máy chủ.

![Chọn phạm vi dùng chung, các công cụ coding đã cài đặt và mức đồng thời tối đa](https://static-docs.nocobase.com/studio-en-runtime-connect-20261111-normal-2x.webp)

Tiến hành cài đặt trên máy chủ mục tiêu theo một trong hai cách:

- **Giao cho agent cục bộ**: Sao chép prompt cài đặt trong hộp thoại và đưa cho một coding agent trên máy đó thực hiện.
- **Chạy thủ công**: Sao chép lệnh shell và chạy dưới đúng tài khoản hệ điều hành đã đăng nhập các công cụ coding của bạn.

Lệnh cài đặt sẽ tải `nocobase-runner` và `nb-studio` CLI từ máy chủ Studio, đăng ký máy chủ và cài dịch vụ nền. Lệnh có nhúng một token dùng một lần ngắn hạn — hãy tạo lại nếu token hết hạn, và tuyệt đối không dán nguyên câu lệnh vào tài liệu, ảnh chụp màn hình hay nhóm chat công khai.

### Xác minh kết nối

Quay lại trang **Runtimes** và chờ máy chủ chuyển sang **Online**. Mở trang chi tiết để kiểm tra trạng thái từng công cụ:

| Trạng thái công cụ | Thao tác cần làm |
| --- | --- |
| Signed in | Sẵn sàng nhận việc. |
| Sign-in required | Đăng nhập vào công cụ đó trên máy chủ dưới tài khoản dịch vụ, sau đó nhấp **Recheck**. |
| Not installed | Cài đặt công cụ và kiểm tra xem nó đã nằm trong `PATH` của dịch vụ nền chưa. |

Khi các công cụ hiển thị **Signed in**, hãy sang [Cấu hình đội agent](agents.md) để bật các agent tương ứng.

![Runtime dùng chung trực tuyến với Claude Code và Codex đã đăng nhập](https://static-docs.nocobase.com/studio-en-runtimes-20261220-cd700c43ab.webp)

## Các công cụ coding được hỗ trợ

Studio hỗ trợ kết nối và chuyển đổi linh hoạt giữa **22 công cụ coding** ngay trên cùng một runtime:

- Claude Code, Codex, OpenCode, Pi, Antigravity CLI, DeepSeek Harness
- GitHub Copilot, Cursor, Qwen Code, Kimi CLI, CodeBuddy Code, Qoder CLI
- Goose, Auggie, Factory Droid, Kilo Code, Cline, Amp
- Mistral Vibe, Command Code, Gemini CLI, TRAE CLI

Chủ sở hữu runtime có thể bật hoặc tắt từng công cụ bất cứ lúc nào từ trang chi tiết runtime. Nếu một công cụ hiển thị **Model unavailable**, hãy mở rộng lần lỗi gần nhất để xem thông báo lỗi và nhật ký chạy. Sau khi khắc phục xong sự cố tài khoản hoặc model, chủ sở hữu runtime nhấp **Restore model**.

> [!TIP] Cài chung công cụ từ hai nhà cung cấp trở lên trên cùng một runtime
> Tránh chia riêng từng máy cho từng công cụ. Cài đặt toàn bộ các công cụ coding cần cho điều phối, lập trình và review chéo độc lập trên cùng một máy chủ Runner giúp mọi giai đoạn của nhiệm vụ tái sử dụng cùng một bản checkout kho mã nguồn, gói phụ thuộc và sản phẩm build — tiết kiệm cả thời gian chờ lẫn tài nguyên tính toán. Xem [Cài chung nhiều công cụ trên một runtime](runtime-tuning.md#multi-tool-same-host).

## Giới hạn đồng thời và hạn mức

### Giới hạn chạy đồng thời

Trong trang chi tiết runtime, chủ sở hữu đặt mức **Max concurrency** chung cho cả máy chủ (mặc định 3) và có thể cấu hình thêm **Advanced: per-tool limits**. Giới hạn riêng theo công cụ giúp ngăn một gói thuê bao hoặc một công cụ cục bộ chiếm trọn toàn bộ khe chạy ngay cả khi máy chủ vẫn còn dư tài nguyên.

Trước khi tăng mức đồng thời, hãy đối chiếu dung lượng RAM khả dụng theo [Hoạch định phần cứng và năng lực](../setup/hardware.md) (4 GB mỗi phiên đồng thời), đồng thời tính đến chi phí build và hạn mức model. Để tính số khe và tinh chỉnh hệ điều hành cho máy chủ Linux production, xem [Tinh chỉnh runtime](runtime-tuning.md).

### Hạn mức công cụ và ngưỡng tạm dừng

Nhấp vào con số hạn mức ngay trên danh sách runtime — hoặc mở trang chi tiết runtime — để xem mức tiêu thụ và thời điểm đặt lại của từng công cụ coding.

Mỗi dòng công cụ đều hỗ trợ **Pause threshold (%)**: khi mức sử dụng chạm tỷ lệ phần trăm này, runner sẽ ngừng nhận việc mới cho công cụ đó mà không ngắt ngang các bước đang chạy, rồi tự hoạt động lại khi hạn mức được đặt lại.

## Kiểm tra CLI của nền tảng Git

Trang chi tiết runtime hiển thị mức độ sẵn sàng của **Git platform tools** bằng cách kiểm tra xem CLI tương ứng với từng nền tảng Git đã kết nối có được cài đặt và cập nhật trên máy chủ chưa. Nếu CLI bị thiếu hoặc đã cũ, Studio sẽ nhắc bạn cài mới hoặc nâng cấp.

Chạy lệnh kiểm tra tương ứng dưới tài khoản dịch vụ hệ điều hành của runner — nếu in ra số phiên bản nghĩa là tài khoản đó gọi được CLI:

| Nền tảng Git | Hướng dẫn cài đặt chính thức | Lệnh kiểm tra |
| --- | --- | --- |
| GitHub | [GitHub CLI](https://cli.github.com/) | `gh --version` |
| GitLab | [GitLab CLI](https://docs.gitlab.com/cli/) | `glab --version` |
| Gitea | [Gitea CLI](https://docs.gitea.com/cli/installation/) | `gt --version` |
| Gitee | [Gitee CLI](https://gitee.com/oschina/gitee-cli) | `gitee --version` |

Bạn chỉ cần cài CLI tương ứng trên runner — không cần đăng nhập Git thủ công trên máy. Studio tự động cung cấp thông tin xác thực cho các kho đã kết nối (ưu tiên ủy quyền Git cá nhân, sau đó đến kết nối của đội). Thông tin xác thực Git cục bộ trên runner chỉ được dùng cho kho chưa kết nối hoặc phiên không chọn dự án; xem [Thứ tự ưu tiên thông tin xác thực Git](git.md#git-credential-order).

<span id="resource-overload"></span>
<span id="set-resource-thresholds"></span>

## Tự động tạm dừng khi quá tải

Mở thẻ **System resources** trong trang chi tiết runtime để theo dõi mức sử dụng CPU theo thời gian thực, tải trung bình, bộ nhớ khả dụng và dung lượng trống của ổ đĩa chứa không gian làm việc (vạch màu cam trên thanh đĩa thể hiện ngưỡng dự phòng tối thiểu). Cần có quyền xem runtime để mở thẻ này; hãy nâng cấp các runner phiên bản cũ nếu chúng chưa báo cáo số liệu.

![Thẻ System resources hiển thị tải CPU cao cùng các điều kiện tự động khôi phục](https://static-docs.nocobase.com/studio-en-resources-20261220-c0677c94a7.webp)

Khi RAM xuống thấp, CPU bão hòa hoặc dung lượng đĩa giảm dưới mức dự phòng, runner tự động tạm dừng nhận nhiệm vụ và lượt build mới trong khi vẫn để các công việc đang chạy hoàn tất. Khi các chỉ số trở về vùng an toàn, runner sẽ tự động khôi phục.

Chủ sở hữu có thể bật/tắt từng hạng mục kiểm tra và chỉnh giá trị tại **System resources › Thresholds for new work**, kiểm tra điều kiện khôi phục được tính toán hiển thị ngay bên dưới rồi nhấp **Save thresholds** (nút **Restore defaults** đặt lại toàn bộ hạng mục kiểm tra và quay về dùng giá trị `min-free-disk` cục bộ của máy chủ):

| Hạng mục kiểm tra | Điều kiện tạm dừng mặc định | Điều kiện khôi phục mặc định |
| --- | --- | --- |
| Tạm dừng khi quá tải bộ nhớ (mặc định chỉ bật trên Linux) | Bộ nhớ khả dụng < 2 GiB, hoặc bộ nhớ đã dùng ≥ 90% | Bộ nhớ khả dụng ≥ 3.0 GiB và bộ nhớ đã dùng ≤ 85% |
| Tạm dừng khi quá tải CPU | Tải trung bình 1 phút trên mỗi nhân ≥ 1.5 và mức dùng CPU ≥ 85% (hoặc mức dùng CPU ≥ 90% trong hai báo cáo liên tiếp khi không có chỉ số tải) | Tải trên mỗi nhân ≤ 1.0, hoặc mức dùng CPU ≤ 75% |
| Tạm dừng khi thiếu dung lượng đĩa | Dung lượng trống của ổ đĩa không gian làm việc xuống dưới mức tối thiểu (cấu hình theo GiB hoặc %) | Dung lượng trống tăng trở lại trên mức tối thiểu |

![Đặt mức bộ nhớ khả dụng tối thiểu là 4 GiB và xác nhận điều kiện khôi phục trước khi lưu](https://static-docs.nocobase.com/studio-en-thresholds-20261220-3601cb3acd.webp)

Khi runtime ban đầu của một nhiệm vụ bị tạm dừng do quá tải, bước tiếp theo sẽ xếp hàng chờ tối đa **90 giây** trước khi Studio điều hướng sang một runtime đủ điều kiện khác.

## Biến môi trường

Tại mục **Local variables** trong trang chi tiết runtime, Studio chỉ hiển thị tên biến — giá trị luôn nằm tại máy chủ Runner và không bao giờ được tải lên Studio.

Để thêm, xóa hoặc truyền xuyên suốt biến môi trường máy chủ vào runner, dùng `nocobase-runner env set NAME` hoặc `--pass-env NAME`. Xem [Biến môi trường của nocobase-runner](../reference/runner.md#environment-variables) để biết đầy đủ cú pháp và thứ tự ưu tiên.

## Chính sách cục bộ và bảo trì

Trang chi tiết runtime hiển thị chính sách cục bộ đang áp dụng của runner (chẳng hạn `min-free-disk`) ở chế độ chỉ đọc; hãy cập nhật trực tiếp các thiết lập đó qua CLI trên máy chủ.

### Quản lý không gian làm việc

Dùng thẻ **Workspaces** để lọc các thư mục nhiệm vụ theo trạng thái. Luôn chắc chắn mọi thay đổi cần giữ lại đã được push lên kho mã nguồn từ xa trước khi xóa thủ công một không gian làm việc.

<span id="inspect-and-maintain"></span>

### Bảo trì hằng ngày và gỡ bỏ

Kiểm tra trạng thái dịch vụ, khởi động/dừng hoặc cập nhật trực tiếp trên máy chủ (lưu ý rằng `stop` sẽ ngắt các lượt chạy đang diễn ra):

```bash
nocobase-runner status
nocobase-runner stop
nocobase-runner start
nocobase-runner update
```

Nếu một công cụ coding chạy bình thường trong shell tương tác của bạn nhưng lại báo **Not installed** trong Studio, hãy cài đặt lại dịch vụ nền ngay từ shell đó để dịch vụ ghi nhận đúng môi trường và `PATH`:

```bash
nocobase-runner service install
```

Khi một runtime hiển thị **Paused**, hãy kiểm tra thẻ lý do ngay cạnh trạng thái và xem thẻ **System resources** để kiểm tra dư địa bộ nhớ, CPU và đĩa.

Để ngừng vận hành một runtime, hãy thu hồi chứng chỉ của nó trong Studio trước khi xóa mục runtime (lịch sử các lượt chạy trước đó vẫn được giữ nguyên), rồi chạy `nocobase-runner uninstall` trên máy chủ để gỡ dịch vụ và tệp nhị phân. Luôn đăng ký máy chủ thay thế bằng một chứng chỉ mới — tuyệt đối không sao chép chứng chỉ từ máy khác sang.

<span id="runtime-selection"></span>

## Quy tắc điều phối

Studio lựa chọn runtime cho từng bước theo thứ tự sau:

- **Phân công ban đầu**: Khi nhiệm vụ bắt đầu, Studio lọc các runtime khả dụng đối với người phụ trách phát triển của nhiệm vụ có hỗ trợ công cụ và model yêu cầu, đồng thời còn khe trống.
- **Tùy chọn ưu tiên cá nhân**: Tại **Account settings › Agent › Runtime preference**, chọn **Automatic**, **Personal runtimes first** hoặc **Shared runtimes first**. Khi đặt ưu tiên, loại runtime không được ưu tiên thường sẽ chờ thêm 1 giây trước khi nhận việc.
- **Cân bằng tải tự động**: Ở chế độ **Automatic**, Studio chấm điểm các runtime ứng viên dựa trên số khe trống, hạn mức công cụ còn lại, bộ nhớ khả dụng, dung lượng đĩa trống và phần CPU nhàn rỗi, ưu tiên những máy chủ nhẹ tải và còn nhiều dư địa hơn.
- **Bám dính theo bước**: Một nhiệm vụ không bao giờ chạy đồng thời trên hai runtime. Các bước kế tiếp luôn ưu tiên runtime ban đầu để tái sử dụng thư mục làm việc và bộ nhớ đệm build. Nếu runtime ban đầu kín khe, thiếu RAM hoặc quá tải CPU, Studio chờ tối đa **90 giây** trước khi chuyển sang máy chủ khác. Nếu runtime ban đầu ngoại tuyến, thiếu đĩa, hết hạn mức công cụ hoặc không có công cụ/model yêu cầu, một runtime đủ điều kiện khác sẽ tiếp quản ngay lập tức.
