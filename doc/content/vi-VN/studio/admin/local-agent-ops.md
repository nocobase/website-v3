---
title: Vận hành Studio bằng agent cục bộ
metaDescription: "Kết nối coding agent cục bộ với cả NocoBase Studio lẫn toàn bộ máy chủ Runner qua SSH để xử lý khởi tạo máy, kiểm tra sức khỏe cụm máy, phân tích nhật ký, tinh chỉnh và ứng phó sự cố."
---

Khi đội nhóm thêm nhiều dự án và máy chủ Runner vào NocoBase Studio, ba vấn đề vận hành thường xuất hiện rất nhanh:

- Một nhiệm vụ bị đứng hoặc thất bại, nhưng không dễ biết nó đang nằm trong hàng đợi, chạm giới hạn tần suất (rate limit) của model, trượt bước kiểm tra code hay bị OOM kill trên máy chủ Runner.
- Kiểm tra trạng thái trực tuyến, tải chạy đồng thời, dung lượng đĩa còn trống, tình trạng đăng nhập công cụ và nhật ký lỗi trên nhiều máy chủ Runner tốn nhiều thao tác thủ công.
- Thiết lập một Runner mới, dọn dẹp workspace trên đĩa hoặc triển khai tinh chỉnh hệ điều hành buộc bạn phải chuyển qua lại liên tục giữa giao diện Studio và các cửa sổ SSH — vừa chậm vừa dễ sai sót.

Cách vận hành Studio gọn gàng nhất không phải là học thuộc tham số CLI. Thay vào đó, **hãy kết nối coding agent cục bộ của bạn (Claude Code, Codex, OpenCode và các công cụ tương tự) tới cả NocoBase Studio lẫn mọi máy chủ Runner** ngay từ máy trạm, để nó đảm nhiệm việc thiết lập máy, kiểm tra cụm máy, truy vết nhật ký, tinh chỉnh hệ thống và xử lý nhanh sự cố tại một nơi duy nhất.

Nếu bạn là thành viên đội nhóm chỉ cần xem các nhiệm vụ được giao, gửi yêu cầu và theo dõi tiến độ từ terminal cục bộ, hãy xem [Dùng Studio trong coding agent cục bộ](../join/local-agent.md).

## Thiết lập bảng điều khiển vận hành cục bộ trong ba bước

Chỉ với ba bước, coding agent cục bộ có thể đảm nhiệm phần lớn công việc quản trị thường ngày:

1. **Kết nối tới NocoBase Studio**: Bấm vào ảnh đại diện ở góc trên bên phải Studio, chọn **Use Studio in an agent**, rồi gửi lệnh thiết lập vừa sinh ra cho coding agent cục bộ. Agent sẽ cài đặt CLI `nb-studio` đúng phiên bản, hoàn tất đăng nhập trên trình duyệt và cài đặt skill chính thức `nb-studio-cli`.
2. **Kết nối tới toàn bộ máy chủ Runner**: Cung cấp cho agent cục bộ địa chỉ SSH, tên người dùng, cổng và đường dẫn khóa SSH của các máy chủ Runner (bao gồm cả máy mới). Yêu cầu agent sắp xếp tệp `~/.ssh/config` với các alias ngắn khớp tên runtime trong Studio (như `runner-1`, `runner-2`, `runner-3`) và kiểm tra kết nối SSH không mật khẩu tới từng máy.
3. **Chạy kiểm tra nền hoặc thiết lập máy chủ mới**: Chia sẻ trang này cùng tài liệu [Tinh chỉnh runtime](../configure/runtime-tuning.md) cho agent cục bộ và yêu cầu nó kiểm tra cụm máy ở chế độ chỉ đọc hoặc thiết lập máy mới:

```prompt
Tôi đã kết nối với Studio. Hãy đọc https://docs.nocobase.com/studio/admin/local-agent-ops/, thiết lập quyền truy cập SSH tới các máy chủ Runner của chúng tôi và chạy một lượt kiểm tra nền:
1. Cập nhật ~/.ssh/config với các alias khớp tên runtime trên Studio (như runner-1, runner-2, runner-3) và kiểm tra SSH không mật khẩu tới từng máy: <địa chỉ máy chủ, tên người dùng và đường dẫn khóa SSH>.
2. Nếu có máy nào chưa khởi tạo, hãy chờ lệnh cài đặt runtime và danh sách công cụ từ tôi để bạn cài công cụ, hướng dẫn đăng nhập và đăng ký runner từ xa.
3. Khi đã kết nối được toàn bộ máy chủ, hãy chạy kiểm tra cụm máy ở chế độ chỉ đọc và tổng hợp trạng thái trực tuyến, tải chạy đồng thời, tài nguyên hệ thống, tình trạng đăng nhập công cụ và các nhật ký lỗi gần đây.
Trước mắt chỉ chạy ở chế độ chỉ đọc. Trước khi cài gói, khởi động lại dịch vụ, xóa dữ liệu hay sửa cấu hình hệ thống, hãy trình bày kế hoạch và chờ tôi xác nhận.
```

## Kết nối đồng thời Studio và các máy chủ Runner

Coding agent cục bộ có thể truy vết sự cố từ triệu chứng đến nguyên nhân gốc rễ vì nó có quyền truy cập vào cả Studio lẫn mọi máy chủ Runner trong cùng một ngữ cảnh hội thoại:

::figure studio-local-ops-console | Coding agent cục bộ kết nối tới Studio qua CLI nb-studio và tới toàn bộ máy chủ Runner trực tiếp qua SSH

| Đối tượng | Cơ chế kết nối | Khả năng thao tác |
| --- | --- | --- |
| Máy chủ Studio | CLI `nb-studio` + skill chính thức `nb-studio-cli` | Kiểm tra tiến độ nhiệm vụ, định tuyến Lead Agent và Execution Agent, trạng thái trực tuyến của runtime, số slot chạy đồng thời, xác thực công cụ và dung lượng đĩa còn trống; xuất nhật ký chẩn đoán hợp nhất; xóa cờ hết hạn mức hoặc model không khả dụng; tạo nhiệm vụ báo lỗi và đăng bình luận. |
| Máy chủ Runner | SSH không mật khẩu với `~/.ssh/config` chuẩn hóa (qua VPN, Tailscale hoặc WireGuard trong mạng riêng) | Đọc nhật ký daemon Runner, nhật ký từng lượt chạy, mức đỉnh bộ nhớ trong `journalctl`, bản ghi OOM của nhân (kernel), cây tiến trình đang chạy và workspace; áp dụng tinh chỉnh hệ điều hành, kết thúc tiến trình treo hoặc thu hồi dung lượng đĩa sau khi được xác nhận. |

## Kết nối tới Studio

Đảm bảo máy trạm của bạn đã cài **Node.js 24+**, **npm** và ít nhất một coding agent cục bộ.

1. Đăng nhập vào Studio, bấm vào ảnh đại diện ở góc trên bên phải và chọn **Use Studio in an agent**.
2. Sao chép dòng hướng dẫn thiết lập và dán vào coding agent cục bộ của bạn.
3. Agent sẽ tải CLI `nb-studio` đúng phiên bản từ máy chủ Studio và mở màn hình ủy quyền trên trình duyệt. Xác nhận mã và phê duyệt quyền truy cập; sau đó agent chạy `whoami` để kiểm tra danh tính và cài đặt skill `nb-studio-cli`.

![Sao chép hướng dẫn thiết lập do Studio tạo ra và gửi cho coding agent cục bộ](https://static-docs.nocobase.com/v3/studio/local-agent-connect-en-20261225.webp)

- **Lưu trữ thông tin xác thực an toàn**: Thông tin đăng nhập được lưu trong keychain của hệ điều hành thay vì tệp văn bản thuần, và CLI kế thừa nghiêm ngặt đúng phân quyền tài khoản của bạn.
- **Tự động nhận diện lệnh theo phiên bản**: Các lệnh `nb-studio` khả dụng tự điều chỉnh theo phiên bản máy chủ và quyền của bạn. Khi đã cài skill, agent sẽ kiểm tra `nb-studio --help` và `nb-studio docs <command>` trước, đồng thời dùng `--json` để lấy đầu ra có cấu trúc.
- **Quản lý nhiều môi trường và cập nhật**: Khi vận hành đồng thời cả Studio staging và production, hãy chuyển đổi profile hoặc truyền rõ tham số `--profile`, và chạy `nb-studio update` sau mỗi lần nâng cấp Studio:

```bash
nb-studio profile list
nb-studio profile use <profile-name>
nb-studio --profile <profile-name> runtime list --json
nb-studio update
```

### Các lệnh vận hành `nb-studio` hữu ích

Bạn không cần tự gõ các lệnh này — chỉ cần biết những gì công cụ hỗ trợ để giao việc chính xác cho agent (xem bộ lệnh đầy đủ tại [Tham chiếu CLI nb-studio](../reference/cli.md)):

| Mục đích | Lệnh |
| --- | --- |
| Kiểm tra danh tính hiện tại và các quyền đã cấp hoặc còn thiếu | `nb-studio whoami --json`, `nb-studio whoami --missing` |
| Liệt kê tất cả runtime kèm trạng thái, slot, xác thực công cụ và ổ đĩa | `nb-studio runtime list --json` |
| Xem các lượt chạy gần đây trên một runtime | `nb-studio runtime runs <runtime-id> --json` |
| Xem công việc đang chạy và dung lượng đĩa của workspace trên một runtime | `nb-studio runtime work <runtime-id>`, `nb-studio runtime workspaces <runtime-id>` |
| Kiểm tra định tuyến Agent và cấu hình Lead Agent | `nb-studio agent list --json`, `nb-studio project-manager get --json` |
| Xóa cờ hết hạn mức hoặc model không khả dụng sau khi đã khôi phục | `nb-studio runtime quota clear ...`, `nb-studio runtime model clear ...` |
| Xuất nhật ký chẩn đoán cho Studio và một Runner cụ thể | `nb-studio logs export --out diag.tar.gz --days 1 --runner runner-1` |
| Hợp nhất gói nhật ký chẩn đoán thành một dòng thời gian JSONL thống nhất | `nb-studio logs timeline diag.tar.gz --request-id <request-id>` |

## Cấu hình SSH trực tiếp tới các máy chủ Runner

Giao diện trạng thái của Studio không phải lúc nào cũng thể hiện được các sự cố ở cấp hệ điều hành như kernel OOM kill, lỗi `EAGAIN` do chạm trần luồng, các dev server mồ côi chiếm giữ RAM hay lỗi phân quyền thư mục. SSH không mật khẩu cho phép agent cục bộ lần theo một lượt chạy trên Studio đi thẳng vào bên trong máy chủ.

Hãy tuân thủ ba quy ước sau khi cấu hình SSH:

- **Khớp đúng tên runtime trên Studio**: Đặt alias cho từng máy chủ trong `~/.ssh/config` giống hệt tên hiển thị dưới **Agent Management › Runtimes** (như `runner-1`, `runner-2`, `runner-3`) để agent nhảy thẳng tới đúng máy được nêu trong cảnh báo.
- **Dùng khóa riêng và giữ kết nối**: Sử dụng khóa `ed25519` riêng biệt, bật `IdentitiesOnly yes` và `ServerAliveInterval 30` để tránh bị ngắt kết nối khi nhàn rỗi trong lúc kiểm tra.
- **Truy cập qua mạng riêng**: Kết nối tới các Runner đặt trong mạng nội bộ hoặc văn phòng thông qua VPN công ty, Tailscale hoặc WireGuard — tuyệt đối không mở trực tiếp cổng SSH ra internet công khai.

Ví dụ tệp `~/.ssh/config`:

```text
Host runner-1
    HostName <runner-1-host-or-ip>
    User <runner-user>
    IdentityFile ~/.ssh/id_ed25519
    IdentitiesOnly yes
    StrictHostKeyChecking accept-new
    ServerAliveInterval 30
    ServerAliveCountMax 6

Host runner-2
    HostName <runner-2-host-or-ip>
    User <runner-user>
    IdentityFile ~/.ssh/id_ed25519
    IdentitiesOnly yes
    StrictHostKeyChecking accept-new
    ServerAliveInterval 30
    ServerAliveCountMax 6

Host runner-3
    HostName <runner-3-host-or-ip>
    User <runner-user>
    IdentityFile ~/.ssh/id_ed25519
    IdentitiesOnly yes
    StrictHostKeyChecking accept-new
    ServerAliveInterval 30
    ServerAliveCountMax 6
```

## Bốn tầng nhật ký để xử lý sự cố

Chia nhật ký của Studio và Runner thành bốn tầng giúp cả con người lẫn agent lần ra nguyên nhân gốc rễ nhanh hơn nhiều:

| Tầng | Cách truy cập | Mục đích sử dụng điển hình |
| --- | --- | --- |
| L1 Dòng thời gian hợp nhất | `nb-studio logs export` + `nb-studio logs timeline` | Hợp nhất nhật ký máy chủ Studio và nhật ký Runner thành một dòng thời gian JSONL duy nhất để lần theo một request hoặc một lần bàn giao nhiệm vụ xuyên nhiều máy chủ (xem [Nhật ký chẩn đoán](logs.md)). |
| L2 Nhật ký daemon Runner | Tệp từ xa `~/.nocobase-runner/logs/runner.YYYY-MM-DD.000000.log` (hoặc `nocobase-runner logs`) | Lỗi nhịp tim (heartbeat), quá thời gian nhận việc (claim timeout), mã thoát của worker, dọn rác định kỳ và tỉa cache. |
| L3 Nhật ký từng lượt chạy | Tệp từ xa `~/.nocobase-runner/logs/runs/YYYY-MM-DD/<runId>.log` | Checkout kho mã nguồn, branch và submodule, nạp thông tin xác thực công cụ và lỗi riêng của từng tiến trình agent. |
| L4 Nhật ký hệ điều hành và kernel | Lệnh từ xa `journalctl --user -u nocobase-runner`, `dmesg` | Mức đỉnh bộ nhớ và swap của cgroup, sự kiện kernel OOM killer, mã thoát dịch vụ và số lần khởi động lại. |

<span id="common-operations"></span>

## Các tác vụ vận hành thường ngày

Khi đã kết nối cả Studio và SSH, bạn có thể giao sáu tác vụ quen thuộc dưới đây cho coding agent cục bộ bằng ngôn ngữ tự nhiên.

### Khởi tạo một runtime dùng chung mới

```prompt
Cấu hình máy chủ mới runner-3 làm runtime dùng chung cho NocoBase Studio:
1. Cài đặt các công cụ lập trình bắt buộc (<ví dụ: Claude Code, Codex, OpenCode, Antigravity CLI>) dưới tài khoản chạy dịch vụ runner và xác nhận tất cả đều có trong PATH của dịch vụ nền.
2. Thực hiện đăng nhập hoặc thiết lập thông tin xác thực cho từng công cụ — mỗi khi cần ủy quyền trên trình duyệt hoặc nhập mã dùng một lần, hãy gửi tôi liên kết và các bước thao tác.
3. Cài đặt, đăng ký và khởi chạy nocobase-runner bằng lệnh sau: <dán lệnh cài đặt lấy từ Agent Management › Runtimes › Add runtime>.
4. Áp dụng các tinh chỉnh hệ điều hành và systemd từ https://docs.nocobase.com/studio/configure/runtime-tuning/ (liệt kê toàn bộ thay đổi dự kiến để tôi duyệt trước), sau đó kiểm tra bằng nb-studio runtime list để xác nhận runner-3 đã trực tuyến và mọi công cụ đều đã đăng nhập.
```

### Kiểm tra sức khỏe toàn cụm máy

```prompt
Kiểm tra tất cả runtime dùng chung đang trực tuyến (runner-1, runner-2, runner-3) bằng cả nb-studio lẫn SSH:
1. Phía Studio: trạng thái trực tuyến, số slot đồng thời so với lượt đang chạy, các công cụ đang bật kèm trạng thái đăng nhập, dung lượng đĩa trống.
2. Phía máy chủ: tải CPU, mức sử dụng RAM và Swap/ZRAM, mức dùng ổ đĩa, mọi sự kiện OOM kill hoặc khởi động lại dịch vụ trong 24 giờ qua.
3. Độ lệch cấu hình: xác minh giới hạn bộ nhớ systemd, OOMPolicy, giới hạn luồng, TasksMax và NODE_OPTIONS có đồng nhất giữa các máy chủ hay không.
Xuất bảng tóm tắt đánh dấu rõ các bất thường hoặc độ lệch cấu hình. Chỉ chạy ở chế độ chỉ đọc — không thay đổi bất cứ thứ gì.
```

### Chẩn đoán nhiệm vụ bị đứng hoặc thất bại

```prompt
Nhiệm vụ PM-123 đã đứng yên khá lâu. Hãy điều tra ở chế độ chỉ đọc và không thay đổi trạng thái nhiệm vụ:
1. Dùng nb-studio đọc chi tiết nhiệm vụ, các bình luận và lượt chạy gần đây, đồng thời xác định runtime nào đã xử lý nó.
2. Nếu cần, xuất nhật ký chẩn đoán hôm nay cho runtime đó và lọc bằng logs timeline.
3. SSH vào máy chủ runtime để kiểm tra nhật ký lượt chạy, trạng thái workspace và cây tiến trình đang hoạt động.
Cho tôi biết nguyên nhân gốc là do bước kiểm tra code, giới hạn tần suất model hay vấn đề tài nguyên máy chủ, và đề xuất bước xử lý tiếp theo.
```

### Triển khai đồng bộ tinh chỉnh runtime trên toàn cụm

Kết hợp với [Tinh chỉnh runtime](../configure/runtime-tuning.md) để đồng bộ thiết lập hệ điều hành và systemd trên toàn cụm máy:

```prompt
So sánh runner-1, runner-2 và runner-3 với tài liệu https://docs.nocobase.com/studio/configure/runtime-tuning/ và báo cáo các thiết lập hệ điều hành hoặc systemd còn thiếu trên từng máy.
Hiển thị trước phần chênh lệch và nội dung tệp chính xác cho từng máy chủ. Sau khi tôi xác nhận, hãy áp dụng thay đổi, nạp lại dịch vụ và kiểm tra để chắc chắn mọi thiết lập đều đã có hiệu lực.
```

### Ứng phó sự cố nhanh

- **Sắp hết dung lượng đĩa**: Yêu cầu agent chạy `nb-studio runtime workspaces <id>` để tìm các workspace lớn hoặc chưa push, xem trước phần cần dọn trên máy chủ bằng `nocobase-runner gc`, rồi chạy `nocobase-runner gc --ended --apply` sau khi bạn đồng ý.
- **Tiến trình dev hoặc kiểm thử bị bỏ lại**: Giao agent kiểm tra qua SSH các tiến trình gắn với những workspace đã kết thúc (như `vite`, `tsx` hoặc test runner bị treo) và chỉ dừng đúng cây tiến trình đó mà không làm gián đoạn các lượt chạy đang hoạt động trên cùng máy.
- **Gỡ trạng thái chặn hạn mức hoặc model**: Khi xác thực công cụ hoặc hạn mức trên máy chủ đã khôi phục, yêu cầu agent chạy `nb-studio runtime quota clear` hoặc `nb-studio runtime model clear` để lập lịch chạy trở lại ngay lập tức.

### Tạo nhiệm vụ báo lỗi ngay sau khi điều tra

Nếu quá trình điều tra phát hiện lỗi trong mã nguồn dự án, script build hoặc cấu hình nền tảng, bạn có thể tạo nhiệm vụ ngay trong cùng cuộc hội thoại:

```prompt
Hãy ẩn sạch thông tin nhạy cảm trong nhật ký lỗi và các bước tái hiện chúng ta vừa tìm thấy, rồi dùng nb-studio tạo một nhiệm vụ báo lỗi trong dự án tương ứng (giữ ở trạng thái lập kế hoạch — chưa khởi chạy ngay) để đội agent của Studio xử lý.
```

## Bảo mật và kỷ luật vận hành

Tuân thủ bốn nguyên tắc sau mỗi khi dùng coding agent cục bộ để vận hành cụm máy:

1. **Đọc trước, xác nhận mọi thao tác ghi**: Các bước kiểm tra trạng thái, xuất nhật ký và phân tích nguyên nhân gốc đều an toàn để chạy ngay. Nhưng luôn yêu cầu xem trước và có xác nhận rõ ràng trước khi khởi động lại `nocobase-runner.service` (việc này sẽ ngắt các lượt đang chạy), chạy `gc --apply`, sửa `/etc/sysctl.d`, đổi giới hạn chạy đồng thời hoặc thu hồi thông tin xác thực.
2. **Ẩn thông tin nhạy cảm**: Biến môi trường và tệp cấu hình trên máy chủ có thể chứa thông tin xác thực model hoặc API key. Hãy yêu cầu rõ agent che hết token, secret, mật khẩu và địa chỉ nội bộ nhạy cảm trước khi tóm tắt đầu ra hoặc tạo nhiệm vụ trên Studio.
3. **Kiểm tra đúng profile đang hoạt động**: Nếu máy trạm kết nối với cả Studio staging lẫn production, hãy chạy `nb-studio whoami` hoặc truyền rõ `--profile` trước khi thực thi lệnh.
4. **Không đặt thông tin xác thực cá nhân trên máy chủ dùng chung**: CLI `nb-studio` cục bộ giữ thông tin quản trị viên cá nhân của bạn. Chỉ giữ nó trên máy trạm do bạn kiểm soát — tuyệt đối không sao chép sang các máy chủ Runner dùng chung.

Khi bảng điều khiển vận hành cục bộ đã sẵn sàng, hãy tiếp tục sang [Chuẩn bị dự án đầu tiên](../setup/new-project.md) để thiết lập dự án đầu tiên cho đội nhóm, hoặc tới [Tinh chỉnh runtime](../configure/runtime-tuning.md) để gia cố các máy chủ Runner production và cài đặt nhiều công cụ lập trình trên cùng một máy.
