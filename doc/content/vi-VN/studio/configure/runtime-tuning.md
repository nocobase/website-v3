---
title: Tinh chỉnh runtime
metaDescription: "Chọn cấu hình phần cứng và khe chạy đồng thời cho các Linux Runner chạy production, thiết lập systemd, rào chắn bộ nhớ cgroup, ZRAM, giới hạn luồng và cài chung nhiều công cụ coding trên một máy chủ."
---

Trên môi trường production, cách bạn tinh chỉnh các máy chủ Runner quyết định trực tiếp đến thông lượng chạy song song, độ ổn định và hiệu suất phần cứng. Việc tinh chỉnh tập trung vào hai trọng tâm:

1. **Tinh chỉnh hệ điều hành và dịch vụ Runner**: Nâng giới hạn số luồng, file descriptor và vùng nhớ heap của Node.js, đồng thời kết hợp rào chắn bộ nhớ cgroup với `OOMPolicy=continue` để một nhiệm vụ ngốn bộ nhớ đột biến không bao giờ kéo sập các lượt chạy khác trên cùng máy chủ.
2. **Cài chung nhiều công cụ trên một runtime**: Cài đặt toàn bộ công cụ coding và model dùng cho điều phối, phát triển và review chéo độc lập trên cùng một máy chủ để mỗi nhiệm vụ tái sử dụng một bản checkout, một cây phụ thuộc và một bộ nhớ đệm build xuyên suốt từ đầu đến cuối, thay vì phải khởi động lạnh lặp đi lặp lại trên nhiều máy.

Hướng dẫn này dành cho các Runner dùng chung chạy trên máy ảo hoặc máy chủ Linux chuyên biệt. Để xem cài đặt cơ bản và thao tác giao diện, tham khảo [Runtime](runtimes.md); để xem các lệnh CLI, tham khảo [Lệnh nocobase-runner](../reference/runner.md).

## Tự động tinh chỉnh bằng coding agent cục bộ

Bạn không cần SSH vào từng máy chủ để chỉnh sửa từng tệp thủ công. Hãy thiết lập [Vận hành Studio bằng agent cục bộ](../admin/local-agent-ops.md) trước (đã kết nối với Studio và sẵn sàng SSH vào các máy chủ Runner), rồi giao hướng dẫn này cho coding agent cục bộ để nó kiểm tra ở chế độ chỉ đọc trên từng máy, trình bày diff cho bạn duyệt, sau đó mới áp dụng và kiểm chứng:

```prompt
Đọc https://docs.nocobase.com/studio/configure/runtime-tuning/ rồi kiểm tra và tinh chỉnh các runtime sau (<runner-1, runner-2>):
1. Kiểm tra ở chế độ chỉ đọc trên từng máy chủ: CPU, RAM, đĩa, Swap/ZRAM, các thông số sysctl (vm.swappiness, vm.page-cluster, kernel.threads-max), các drop-in của systemd (MemoryHigh, MemoryMax, MemorySwapMax, OOMPolicy, LimitNPROC, TasksMax, NODE_OPTIONS), trạng thái linger, min-free-disk, cùng trạng thái cài đặt và đăng nhập của các công cụ coding (<liệt kê công cụ>), CLI nền tảng Git và nocobase-runner.
2. Nếu có công cụ coding nào chưa cài hoặc chưa đăng nhập, hoặc máy chủ chưa được đăng ký, hãy hướng dẫn tôi cài đặt, đăng nhập và đăng ký trước.
3. Lập kế hoạch tinh chỉnh riêng cho từng máy chủ kèm nội dung tệp chính xác dựa theo quy tắc cấu hình trong tài liệu. Chờ tôi xác nhận rồi mới áp dụng thay đổi, tải lại dịch vụ và kiểm chứng bằng systemctl --user show, swapon --show và nb-studio runtime list.
```

Các mục dưới đây trình bày chi tiết nguyên lý và tham số tham chiếu phục vụ kiểm tra thủ công hoặc để agent đối chiếu.

## Hoạch định phần cứng và khe chạy đồng thời

### Cô lập máy chủ và cấu hình nền

- **Tách riêng Runner khỏi Studio**: Triển khai Runner trên các máy ảo Linux chuyên biệt (khuyến nghị Ubuntu 24.04 LTS) hoặc máy chủ riêng để các lượt build và kiểm thử song song không bao giờ làm chậm giao diện web của Studio.
- **Tránh chia nhỏ máy chủ quá mức**: Mỗi Runner dùng chung phải gánh nhiều phiên chạy đồng thời cùng các bước build cục bộ, kiểm tra kiểu dữ liệu và kiểm thử E2E. Với Runner production, hãy bắt đầu từ **16 vCPU, 32 GB RAM và đĩa từ 200 GB trở lên** (xem [Hoạch định phần cứng và năng lực](../setup/hardware.md)). Trên máy chủ vật lý có từ 64 GB RAM trở lên, mỗi máy ảo nên tối thiểu 16 vCPU / 32 GB RAM và chừa lại 6–8 GB cho hypervisor.
- **Dung lượng đĩa**: Một ổ **300 GB SSD** đáp ứng thoải mái tải production liên tục nhờ bộ nhớ đệm bare Git dùng chung, tái sử dụng `.pnpm-store` qua hard link và cơ chế dọn rác tự động tích hợp sẵn. Thử nghiệm cục bộ trên laptop vẫn nhắm mức đồng thời 2 và 8 GB RAM.

### Tính toán số khe chạy đồng thời

Thông số **Max concurrency** tại **Agent Management › Runtimes** (gọi nội bộ và trong CLI là `slots`) giới hạn số phiên thực thi agent chạy cùng lúc trên một máy chủ. Mỗi bước — điều phối, lập trình, review hay một lượt trao đổi phiên — chiếm 1 khe và giải phóng ngay khi xong. Khi toàn bộ khe đều bận, các bước mới sẽ chờ trong hàng đợi hoặc chuyển sang máy chủ khác đang rảnh.

Do các lượt chạy kỹ thuật luân phiên giữa thời gian chờ phản hồi từ model và chạy build/test cục bộ, hãy dự trù khoảng 4 GB RAM cho mỗi phiên đồng thời và tham khảo mức chuẩn dưới đây cho `slots` cùng giới hạn cgroup:

| Cấu hình máy chủ | Đĩa khuyến nghị | `slots` khuyến nghị | `MemoryHigh` | `MemoryMax` | `MemorySwapMax` | Mục đích sử dụng |
| --- | --- | --- | --- | --- | --- | --- |
| 16 vCPU / 32 GB RAM | 200–300 GB SSD | 6–8 (có thể nâng lên 10–12 sau khi theo dõi tải) | `24G` | `26G` | `10G` | Runner dùng chung production tiêu chuẩn |
| 16–32 vCPU / 64 GB RAM | 300 GB SSD | 12–14 | `50G` | `56G` | `16G` | Runner dùng chung đồng thời cao (hoặc tách thành hai VM 32 GB) |

Nguyên tắc chọn ngưỡng:

- Luôn chừa lại ít nhất **4–6 GB RAM vật lý** cho hệ điều hành, SSH và các tiến trình nền cốt lõi — không bao giờ đặt `MemoryMax` sát tổng RAM của máy chủ. Đồng thời bảo đảm hiệu số `tổng RAM khả dụng − MemoryMax` lớn hơn thoải mái so với sàn tạm dừng bộ nhớ của Studio (mặc định 2 GiB), và chừa thêm dư địa nếu máy chủ còn chạy cơ sở dữ liệu cục bộ (như PostgreSQL) hay dịch vụ thường trực khác.
- Với máy chủ mới, hãy bắt đầu bằng mức đồng thời thận trọng, theo dõi đỉnh bộ nhớ trong `journalctl` và tải CPU dưới lưu lượng thực tế, rồi mới tăng dần.

## Tinh chỉnh hệ điều hành và systemd

Chạy `nocobase-runner.service` dưới một tài khoản non-root chuyên biệt thông qua `systemd --user`, và đặt toàn bộ cấu hình ghi đè vào các tệp drop-in trong `~/.config/systemd/user/nocobase-runner.service.d/*.conf`. Các tệp drop-in được giữ nguyên qua các đợt runner tự cập nhật cũng như khi chạy lại `nocobase-runner service install`.

### Bật linger và tự khởi động lại khi gặp lỗi

Bảo đảm dịch vụ của người dùng tự khởi chạy khi máy chủ khởi động và duy trì hoạt động kể cả khi không có phiên đăng nhập tương tác:

```bash
sudo loginctl enable-linger "$USER"
loginctl show-user "$USER" | grep -E 'State|Linger'
# Kết quả mong đợi: State=active / Linger=yes
```

Giữ các chỉ thị khởi động lại cốt lõi sau trong tệp unit chính:

```ini
[Unit]
Description=NocoBase runner
After=network-online.target
StartLimitIntervalSec=0

[Service]
Restart=always
RestartSec=60
StandardOutput=null
StandardError=journal
KillMode=mixed
```

- Kết hợp `StartLimitIntervalSec=0` với `Restart=always` giúp các sự cố nhất thời không chạm ngưỡng giới hạn khởi động lại liên tiếp của systemd khiến dịch vụ chết hẳn.
- `KillMode=mixed` dừng tiến trình chính một cách nhẹ nhàng trước, sau đó mới dọn sạch cây tiến trình con còn sót lại.
- Trong `~/.nocobase-runner/settings.json`, giữ `"autoUpdate": true` và `"agentTools": "runner"` để mọi máy chủ dùng thống nhất bộ công cụ Node và pnpm do runner quản lý.

### Rào chắn bộ nhớ cgroup và cô lập OOM

Khi nhiều nhiệm vụ đồng thời chạy biên dịch TypeScript (`tsc`), đóng gói Vite hoặc kiểm thử trình duyệt Playwright, chỉ một tiến trình tăng vọt bộ nhớ cũng có thể gây sự cố:

- **Không có giới hạn cgroup**: Một lượt build rò rỉ bộ nhớ có thể nuốt hết RAM máy chủ, khóa cứng SSH và đánh sập toàn bộ VM.
- **Chỉ có `MemoryMax` (không có `OOMPolicy=continue`)**: systemd mặc định dùng `OOMPolicy=stop`, dẫn đến việc giết toàn bộ `nocobase-runner.service` — cùng mọi nhiệm vụ song song đang chạy bình thường trên máy đó — ngay khi cgroup OOM kích hoạt.

Với máy chủ Runner 32 GB, tạo hai tệp drop-in sau (quy đổi theo tỷ lệ tương ứng với bảng trên cho các cỡ máy khác):

`~/.config/systemd/user/nocobase-runner.service.d/memory.conf`:

```ini
[Service]
MemoryHigh=24G
MemoryMax=26G
MemorySwapMax=10G
```

`~/.config/systemd/user/nocobase-runner.service.d/oom.conf`:

```ini
# Khi xảy ra OOM, chỉ dừng tiến trình vi phạm thay vì dừng toàn bộ dịch vụ runner
[Service]
OOMPolicy=continue
```

- `MemoryHigh` là ngưỡng mềm giúp hệ thống chủ động thu hồi bộ nhớ và điều tiết tốc độ sớm.
- `MemoryMax` là trần cứng giữ cho hệ điều hành luôn phản hồi và truy cập được qua SSH.
- `OOMPolicy=continue` bảo đảm nhân Linux chỉ kết thúc đúng tiến trình con vượt ngưỡng, trong khi tiến trình Runner chính và các nhiệm vụ anh em vẫn chạy bình thường.

### Bộ đệm ZRAM và swap trên đĩa

Để hấp thụ êm ái các đợt tăng vọt bộ nhớ ngắn hạn từ TypeScript, Node.js và Vite, hãy kết hợp ZRAM ưu tiên cao với một tệp swap trên đĩa có mức ưu tiên thấp hơn:

1. **Bật `zram-tools`** (`/etc/default/zramswap`):

   ```ini
   ALGO=zstd
   PERCENT=50
   PRIORITY=100
   ```

   Cấp 50% RAM làm swap nén `zstd` ở mức ưu tiên `100` giúp nén các trang nhớ JS/build cực hiệu quả với độ trễ tối thiểu và không gây nghẽn I/O đĩa.

2. **Bổ sung một tệp `/swapfile` dung lượng 4–8 GB trên đĩa** ở mức ưu tiên thấp hơn (như `10` hoặc `-2`) làm lưới an toàn cho các đợt tăng đột biến lớn trước khi chạm OOM cứng.
3. **Tinh chỉnh swappiness và readahead** (`/etc/sysctl.d/99-swappiness.conf`):

   ```ini
   vm.swappiness = 20
   vm.page-cluster = 0
   ```

   `vm.swappiness = 20` giữ tập dữ liệu đang hoạt động trong RAM cho tới khi áp lực bộ nhớ tăng cao; `vm.page-cluster = 0` tắt đọc trước nhiều trang, tránh giải nén thừa khi đọc ngẫu nhiên trên ZRAM.

> [!NOTE]
> Nhiều ảnh cloud và mẫu VM tối giản mặc định không có swap (`SWAP: 0B`), khiến `MemorySwapMax` mất tác dụng. Sau khi cấp phát máy chủ, hãy chạy `swapon --show` để xác nhận cả `zram0` lẫn `/swapfile` đều đang hoạt động.

### Giới hạn luồng, tiến trình và theo dõi tệp

Mỗi khe đang chạy sẽ sinh ra cả một cây tiến trình và luồng (`nb-r-worker`, coding agent, `pnpm`, `tsx`, `vite`, nhiều worker `esbuild`, `tsc` đa luồng và các tiến trình kiểm thử). Trên một số ảnh VM 28–32 GB, Linux đặt mặc định `kernel.threads-max` chỉ quanh `6800`, khiến mức `TasksMax` mặc định 15% của systemd bị kẹt ở khoảng `1022` — gây lỗi `EAGAIN` ở `fork` hoặc `pthread_create` khi chạy song song.

Hãy nâng cả trần của nhân Linux lẫn drop-in của dịch vụ (tránh dùng `systemctl --user set-property` cho `TasksMax` vì rất dễ bỏ sót khi nhân bản VM hoặc đồng bộ thư mục drop-in):

1. Nâng giới hạn luồng toàn hệ thống trong `/etc/sysctl.d/99-nocobase-runner-threads.conf` rồi áp dụng bằng `sudo sysctl --system`:

   ```ini
   kernel.threads-max = 65536
   ```

2. Nâng đồng thời giới hạn tiến trình và tác vụ cgroup trong `~/.config/systemd/user/nocobase-runner.service.d/tasks.conf`:

   ```ini
   [Service]
   LimitNPROC=8192
   TasksMax=4096
   ```

Đồng thời kiểm tra các mốc nền tiêu chuẩn sau:

- `LimitNOFILE=1048576` phục vụ thao tác I/O tệp song song trên các kho mã nguồn lớn.
- `vm.max_map_count=1048576` cho các vùng ánh xạ bộ nhớ lớn của cơ sở dữ liệu và runtime.
- Nếu máy chủ thường xuyên chạy đồng thời nhiều phiên `vite` hoặc `tsx watch`, hãy bổ sung `fs.inotify.max_user_instances = 1024` và `fs.inotify.max_user_watches = 524288` trong `/etc/sysctl.d/`.

### Giới hạn vùng nhớ heap của Node.js

Các monorepo TypeScript lớn thường chạm trần heap mặc định khoảng 4 GB của Node.js khi build toàn phần hoặc kiểm tra kiểu dữ liệu. Hãy nâng giới hạn qua drop-in:

`~/.config/systemd/user/nocobase-runner.service.d/node-heap.conf`:

```ini
[Service]
Environment="NODE_OPTIONS=--max-old-space-size=8192"
```

Khi đã có rào chắn `MemoryMax` của cgroup và `OOMPolicy=continue` bên ngoài, các bước build nặng sẽ có đủ không gian để hoàn tất mà không đe dọa đến sự ổn định của máy chủ.

### Tải lại cấu hình và kiểm chứng

Sau khi ghi xong toàn bộ tệp drop-in, tải lại systemd, khởi động lại runner và xác minh các giá trị đang có hiệu lực:

```bash
systemctl --user daemon-reload
systemctl --user restart nocobase-runner.service
systemctl --user show nocobase-runner.service \
  -p OOMPolicy -p MemoryHigh -p MemoryMax -p MemorySwapMax \
  -p TasksMax -p LimitNPROC -p LimitNOFILE -p KillMode
```

## Bộ nhớ đệm phụ thuộc và dọn dẹp đĩa

`nocobase-runner` tích hợp sẵn cơ chế tái sử dụng bộ nhớ đệm và thu gom rác giúp mức chiếm dụng đĩa luôn ổn định theo thời gian:

- **Kho phụ thuộc dùng chung (`.pnpm-store`)**: Nằm tại `~/.nocobase-runner-work/.pnpm-store`, dùng hard link cho các gói trên mọi nhiệm vụ của máy chủ để giảm mạnh cả dung lượng đĩa lẫn thời gian cài đặt.
- **Bộ nhớ đệm bare repository dùng chung (`repos`)**: Nằm tại `~/.nocobase-runner/repos`, phục vụ các đối tượng Git cục bộ cho thao tác checkout và khởi tạo submodule mà không phải tải lại toàn bộ lịch sử nhiều lần.
- **Tự động dọn rác theo lịch**:
  - Tự xóa các thư mục `.task` và `.manager.task` sau khi nhiệm vụ kết thúc và cắt tỉa kho `.pnpm-store` dùng chung.
  - Dọn bỏ các thư mục có thể tái tạo (`node_modules`, `.next`, `.turbo`, v.v.) khỏi những không gian làm việc nhàn rỗi lâu hơn `artifact-ttl` (mặc định 24 giờ) nhưng vẫn giữ nguyên mã nguồn.
  - Bỏ qua mọi không gian làm việc có commit chưa push hoặc thay đổi chưa lưu để không bao giờ làm mất công việc.
  - Đặt mức dung lượng đĩa dự phòng phù hợp với kích thước SSD — ví dụ `nocobase-runner config set min-free-disk 15G` — để phối hợp nhịp nhàng với cơ chế [tự động tạm dừng khi quá tải](runtimes.md#resource-overload) của Studio.

<span id="multi-tool-same-host"></span>

## Cài chung nhiều công cụ trên một runtime

Tinh chỉnh hệ điều hành giúp từng máy chủ vận hành vững vàng; **cài chung hai công cụ coding và model trở lên trên mọi máy chủ Runner** giúp tốc độ thực thi hằng ngày tăng rõ rệt. Khi điều phối, thiết kế, lập trình và review chéo độc lập đều chạy trên cùng một máy, mọi giai đoạn đều tái sử dụng bản checkout kho mã nguồn, gói phụ thuộc đã cài và sản phẩm build sẵn có — xóa bỏ các lần khởi động lạnh lặp lại, rút ngắn độ trễ và tránh lãng phí tài nguyên.

### Vì sao không nên tách máy chủ theo từng agent

Tách máy chủ theo công cụ hoặc model (ví dụ máy A chỉ chạy công cụ review, máy B chỉ chạy công cụ lập trình) buộc mỗi nhiệm vụ phải nhảy qua lại giữa nhiều máy theo quy trình chuẩn (điều phối → thiết kế → lập trình → review chéo độc lập → sửa lỗi → kiểm thử nghiệm thu):

::figure studio-runtime-co-location | So sánh tách máy chủ theo agent (chuyển giao qua nhiều máy) với cài chung nhiều công cụ trong cùng một thư mục làm việc trên một máy chủ runtime

| Khía cạnh | Tách máy chủ theo agent (chuyển tiếp liên máy) | Cài chung nhiều công cụ trên một máy (vòng lặp một không gian làm việc) |
| --- | --- | --- |
| Tốc độ | Mỗi lần đổi máy là một lần khởi động lạnh: checkout mới, khởi tạo submodule, `pnpm install` và build lại — tốn thêm nhiều phút cho mỗi vòng. | Môi trường chỉ khởi tạo một lần; review, sửa lỗi và kiểm thử tái sử dụng ngay gói phụ thuộc và kết quả build sẵn có. |
| Đĩa và bộ nhớ đệm | Một nhiệm vụ nhân bản thư mục làm việc và `node_modules` trên nhiều máy, làm phân mảnh tỷ lệ trúng cache. | Một thư mục làm việc duy nhất cho mỗi nhiệm vụ, tỷ lệ tái sử dụng `.pnpm-store` cao và dọn rác gọn gàng trên một máy sau khi xong. |
| Mức tiêu thụ token | Nhảy máy và ngữ cảnh lạnh buộc agent phải khám phá lại cấu trúc kho mã nguồn và các script build. | Điều phối đúng công cụ cho từng giai đoạn kết hợp tái sử dụng phiên ấm giúp giảm tối đa việc đọc lặp lại mã nguồn. |
| Tính sẵn sàng | Một máy chuyên biệt gặp sự cố hoặc quá tải sẽ làm tắc nghẽn toàn bộ khâu review hoặc lập trình của cả đội. | Mọi máy chủ Runner đều thay thế được cho nhau và có thể chạy trọn vẹn nhiệm vụ từ đầu đến cuối, kể cả review chéo model. |

### Nguyên tắc điều phối theo giai đoạn và review chéo

Bạn có thể kết hợp linh hoạt các công cụ thương mại hoặc mã nguồn mở tùy ngân sách và chính sách tuân thủ. Điều cốt lõi là phân định rõ vai trò trong [Cấu hình đội agent](agents.md) và cài đầy đủ bộ công cụ trên mọi máy chủ:

| Giai đoạn | Yếu tố quan trọng nhất | Nguyên tắc điều phối |
| --- | --- | --- |
| Điều phối | Tuân thủ quy trình chắc chắn, đọc chính xác phản hồi review và trạng thái CI | Chỉ định một Lead Agent chính tin cậy kèm một công cụ/model thứ hai làm dự phòng. |
| Thiết kế và gỡ lỗi chuyên sâu | Khả năng suy luận mạnh và bao quát tốt các trường hợp biên | Điều hướng sang model có mức suy luận cao để chốt phương án trước khi viết code. |
| Lập trình thường ngày và tái cấu trúc | Thực thi kỹ thuật ổn định, xử lý ngữ cảnh dài tốt, cân bằng chi phí và tốc độ | Giao cho agent lập trình chủ lực; các nhiệm vụ nặng về giao diện giao cho model mạnh về chi tiết frontend. |
| Review chéo độc lập và nghiệm thu | Góc nhìn khách quan, không mang thiên kiến của người viết code | Không bao giờ để một model tự review code của chính nó — dùng một nhà cung cấp hoặc model khác review tại chỗ trong cùng không gian làm việc. |

Ví dụ các cặp phối hợp công cụ:

- **Tổ hợp đa công cụ thương mại**: Cài Claude Code, Codex và Antigravity CLI trên mọi máy chủ — chẳng hạn Codex lo triển khai quy mô lớn và điều phối, Claude Code lo phần frontend và các đợt review trọng yếu, còn Antigravity CLI đảm nhận thiết kế kiến trúc, gỡ lỗi khó và review chéo độc lập.
- **Tổ hợp mã nguồn mở hoặc lai**: Kết hợp OpenCode hoặc DeepSeek Harness (chạy các model mở trọng số) cùng một công cụ suy luận mạnh trên mọi máy chủ — dùng model mở cho triển khai thường ngày và kiểm thử, trong khi model thứ hai lo thiết kế và review chéo tại chỗ.

Áp dụng các thói quen tái sử dụng phiên dưới đây để tiết kiệm token:

- **Các lượt sửa liên tiếp bởi cùng người lập trình**: Tái sử dụng phiên ấm trong cùng không gian làm việc khi xử lý bình luận review hoặc lỗi CI trên cùng PR/nhánh.
- **Lượt review độc lập đầu tiên hoặc yêu cầu mới**: Bắt đầu sạch sẽ với `--fresh-session` để tránh phình ngữ cảnh và thiên kiến xác nhận.
- **Review lại các điểm chặn trong cùng một vòng review**: Chỉ tái sử dụng phiên review ban đầu cho phần diff tăng thêm (`old_sha..new_sha`), và giới hạn tái sử dụng tối đa 2 vòng.

### Kiểm tra thiết lập đa công cụ trên từng máy chủ

- **Dùng chung tài khoản OS và `PATH`**: Cài tất cả công cụ coding (như `claude`, `codex`, `agy`, `opencode`, `dsh`) dưới đúng tài khoản hệ điều hành chạy `nocobase-runner` và bảo đảm chúng nằm trong `PATH` của dịch vụ (ví dụ `~/.local/bin`).
- **Xác thực không tương tác**: Đăng nhập từng công cụ — hoặc nạp thông tin xác thực qua `nocobase-runner env set` hay biến môi trường được quản lý của máy chủ — dưới tài khoản dịch vụ đó. Tuyệt đối không commit thông tin xác thực vào kho mã nguồn.
- **Xác minh đồng nhất trong Studio**: Mở **Agent Management › Runtimes** và kiểm tra mọi máy chủ dùng chung đều bật đủ các công cụ trong quy trình và hiển thị **Signed in**.

## Danh sách kiểm tra khi đưa runtime mới vào vận hành

Trao danh sách kiểm tra này cho coding agent cục bộ hoặc kỹ sư vận hành mỗi khi cấp phát một máy chủ Runner mới:

- [ ] **Cô lập và phần cứng**: Máy ảo Linux chuyên biệt (khuyến nghị Ubuntu 24.04 LTS), tách khỏi Studio, tối thiểu 16 vCPU, 32 GB RAM và đĩa từ 200 GB trở lên (khuyến nghị 300 GB SSD).
- [ ] **Tài khoản dịch vụ và linger**: Tài khoản non-root riêng đã xác minh `sudo loginctl enable-linger "$USER"` (`State=active`, `Linger=yes`).
- [ ] **Bộ đệm bộ nhớ phân tầng**: `zramswap` (`ALGO=zstd`, `PERCENT=50`, `PRIORITY=100`), `/swapfile` 4–8 GB, `vm.swappiness=20` và `vm.page-cluster=0` đang hoạt động trong `swapon --show`.
- [ ] **Giới hạn luồng nhân và theo dõi tệp**: Đã áp dụng `/etc/sysctl.d/99-nocobase-runner-threads.conf` (`kernel.threads-max = 65536`) qua `sudo sysctl --system`, đồng thời nâng `fs.inotify.max_user_instances` và `fs.inotify.max_user_watches` nếu cần.
- [ ] **Đủ công cụ coding và Git CLI**: Mọi công cụ cần cho điều phối, lập trình và review cùng Git CLI tương ứng (`gh`, `glab`, `gt`, v.v.) đã cài đặt, xác thực không tương tác và nằm trong `PATH` của dịch vụ.
- [ ] **Đăng ký và cấu hình gốc**: Đã đăng ký bằng token Studio mới; `settings.json` bật `"autoUpdate": true` và `"agentTools": "runner"`; đã đặt `nocobase-runner config set min-free-disk 15G` (mặc định chỉ `5G`).
- [ ] **Bốn tệp drop-in systemd**: `memory.conf` (chừa 4–6 GB dư địa trên sàn tạm dừng bộ nhớ của Studio), `oom.conf` (`OOMPolicy=continue`), `tasks.conf` (`LimitNPROC=8192`, `TasksMax=4096`) và `node-heap.conf` (`NODE_OPTIONS=--max-old-space-size=8192`).
- [ ] **Tải lại và xác minh**: `systemctl --user show nocobase-runner.service` xác nhận `OOMPolicy`, `MemoryHigh`, `MemoryMax`, `MemorySwapMax`, `TasksMax` và `LimitNPROC` đều đang có hiệu lực.
- [ ] **Cài đặt trên Studio**: Phạm vi đặt là **Shared**, bật toàn bộ công cụ trong quy trình và đặt `slots` tương ứng với dung lượng RAM của máy chủ.
- [ ] **Kiểm thử khói đầu cuối**: `nb-studio runtime list --json` hiển thị máy chủ trực tuyến với `authenticated: true` cho mọi công cụ, và một nhiệm vụ thử nghiệm hoàn tất cả bước lập trình lẫn review chéo độc lập trong cùng một không gian làm việc trên máy chủ đó.
