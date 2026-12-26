---
title: Dùng thử nhanh cục bộ
metaDescription: "Khởi chạy môi trường NocoBase Studio Community Edition cục bộ trên máy tính trong vài phút bằng coding agent hoặc một dòng lệnh, rồi chạy thử nhiệm vụ đầu tiên."
---

Khởi chạy nhanh bản dùng thử NocoBase Studio Community Edition ngay trên máy tính cá nhân chỉ trong vài phút — không cần máy chủ hay tên miền. Để triển khai production trên máy chủ chuyên dụng, xem [Triển khai production](install.md).

## Cài đặt và khởi chạy

Trước khi bắt đầu, hãy đảm bảo máy tính của bạn đang chạy Docker (có Compose v2), đã cài **Node.js 24+**, **Git** và **curl**, đồng thời đã đăng nhập sẵn ít nhất một coding agent (Claude Code, Codex, OpenCode hoặc Pi). Trên Windows, hãy chạy cài đặt bên trong WSL.

### Cài đặt bằng coding agent (khuyến nghị)

Mở coding agent cục bộ của bạn và gửi prompt sau để kiểm tra điều kiện tiên quyết, chạy trình cài đặt và xác nhận Studio khởi chạy ổn định:

```prompt
Đọc https://docs.nocobase.com/studio/setup/quick-try/, kiểm tra Docker, Node.js 24, Git và các coding agent đã đăng nhập trên máy tôi, chạy lệnh cài đặt một dòng, xác nhận Studio khởi chạy ổn định, rồi trả về URL đăng nhập, email quản trị viên và mật khẩu khởi tạo.
```

### Cài đặt từ terminal

Hoặc chạy trực tiếp trình cài đặt một dòng lệnh trong terminal:

```bash
curl -fsSL https://get.nocobase.com/studio | sh
```

<span id="install-options"></span>

Các tùy chọn phổ biến của trình cài đặt:

| Tùy chọn | Tác dụng |
| --- | --- |
| `--lang <locale>` | Đặt ngôn ngữ mặc định cho trình cài đặt và Studio: `en-US` (mặc định), `zh-CN`, `zh-TW`, `ja-JP`, `ko-KR`, `es-ES`, `fr-FR`, `de-DE`, `pt-BR`, `ru-RU`, `id-ID` hoặc `vi-VN` |
| `--mirror <registry>` | Tải container image từ registry gương thay cho Docker Hub (ví dụ `registry.cn-shanghai.aliyuncs.com`) |
| `--npm-registry <url>` | Chỉ định npm registry dùng để khởi tạo dự án đầu tiên (ví dụ `https://registry.npmmirror.com/`) |
| `--dry-run` | Xem trước các bước sẽ thực hiện mà không thay đổi hệ thống |
| `--uninstall` | Gỡ bỏ các container, runner và `nb-studio` nhưng vẫn giữ dữ liệu trong `~/.nocobase-studio/` |
| `--purge` | Dùng kèm `--uninstall` để xóa hoàn toàn thư mục `~/.nocobase-studio/` |

## Đăng nhập và chạy thử nhiệm vụ đầu tiên

Ở lần chạy đầu tiên, trình cài đặt sẽ tạo ngẫu nhiên mật khẩu quản trị viên. Hãy lưu lại URL, email quản trị viên và mật khẩu khởi tạo được in ra trên terminal (hoặc do coding agent trả về).

1. Mở URL vừa in ra trên trình duyệt (mặc định là `http://localhost:13000/main/` — **giữ nguyên hậu tố `/main/`**).
2. Đăng nhập bằng email quản trị viên và mật khẩu khởi tạo.

![Đăng nhập Studio bằng tài khoản quản trị khởi tạo](https://static-docs.nocobase.com/studio-en-login-20261111-normal-2x.webp)

3. Sau khi đăng nhập, Studio mở ngay phiên làm việc đầu tiên hiển thị kế hoạch của Agent cho **My first project** cùng một thẻ nhiệm vụ gợi ý có nút **Start**. Môi trường dùng thử cục bộ của bạn đã sẵn sàng.
4. Bấm **Start** để theo dõi Lead Agent điều phối quá trình lập trình, chạy kiểm tra tự động, review độc lập và bàn giao nghiệm thu.

> [!TIP] Đổi mật khẩu khởi tạo sau khi đăng nhập
> Bấm vào ảnh đại diện ở góc trên bên phải và vào **Account settings › Account and security** để cập nhật mật khẩu. Đổi mật khẩu Studio không làm thay đổi mật khẩu của Gitea cục bộ.

## Trình cài đặt thiết lập những gì

Script cài đặt tạo một môi trường dùng thử cục bộ khép kín trong thư mục `~/.nocobase-studio/`:

- **Studio và cơ sở dữ liệu**: Studio Community Edition và PostgreSQL chạy qua Docker Compose.
- **Máy chủ Git cục bộ (Gitea)**: Lưu trữ các kho mã nguồn cho dự án dùng thử, khởi tạo cùng email quản trị viên và mật khẩu ban đầu giống Studio.
- **Runtime cục bộ**: Đăng ký chính máy tính của bạn làm một [runtime](../configure/runtimes.md) cá nhân và cài đặt cả `nocobase-runner` lẫn CLI `nb-studio`. Trên máy tính xách tay, hãy giữ mức chạy đồng thời ở **2** trở xuống để tránh cạn bộ nhớ — xem [Phần cứng và hoạch định năng lực](hardware.md).
- **Dự án mẫu và phiên khởi đầu**: Tạo sẵn **My first project** với một ứng dụng NocoBase cùng phiên làm việc đầu tiên chứa sẵn nhiệm vụ có thể chạy ngay.

## Cấu hình, nâng cấp và gỡ cài đặt

| Tệp trong `~/.nocobase-studio/` | Mục đích | Lệnh áp dụng thay đổi |
| --- | --- | --- |
| `config/config.yml` | Cấu hình cốt lõi của Studio (cơ sở dữ liệu, dịch vụ email, lưu trữ tệp và các mục khác) | `docker compose -f ~/.nocobase-studio/compose.yml restart studio` |
| `.env` | Tên image, cổng, ngôn ngữ mặc định, tài khoản quản trị khởi tạo, `SECRETS_KEYS` và `POSTGRES_PASSWORD` | `docker compose -f ~/.nocobase-studio/compose.yml up -d` |

Chạy lại trình cài đặt vẫn giữ nguyên các chỉnh sửa của bạn. Các biến tương ứng trong `.env` được ưu tiên cao hơn `config.yml`. Hãy sao lưu kỹ `SECRETS_KEYS` — nếu mất khóa này, Studio không thể giải mã các thông tin xác thực đã lưu.

<span id="upgrade-stop-uninstall"></span>

Để nâng cấp, chỉ cần chạy lại lệnh cài đặt một dòng. Trình cài đặt sẽ giữ nguyên cấu hình của bạn và sao lưu `data/` sang `backups/` trước khi chuyển sang image mới.

```bash
# Dừng và khởi động lại
docker compose -f ~/.nocobase-studio/compose.yml down
docker compose -f ~/.nocobase-studio/compose.yml up -d

# Gỡ cài đặt nhưng giữ lại dữ liệu (thêm --purge để xóa luôn dữ liệu)
curl -fsSL https://get.nocobase.com/studio | sh -s -- --uninstall
```

## Xử lý sự cố

| Hiện tượng | Nội dung cần kiểm tra |
| --- | --- |
| Trình cài đặt dừng do thiếu công cụ phụ thuộc | Cài đặt các công cụ được liệt kê trong terminal rồi chạy lại script. |
| Runtime báo không có công cụ lập trình nào đã đăng nhập | Đăng nhập vào công cụ lập trình trong terminal trước. Với Claude Code, chuyển các biến `ANTHROPIC_*` từ shell profile sang mục `env` trong `~/.claude/settings.json`, rồi bấm **Recheck** tại **Agent Management › Runtimes**. |
| Tải image bị quá thời gian | Kiểm tra cấu hình proxy Docker hoặc kết nối mạng, hoặc truyền tham số `--mirror` để dùng registry gương. |
| Container khởi động lại liên tục | Chạy `docker compose -f ~/.nocobase-studio/compose.yml logs --tail=100 studio` để kiểm tra lỗi cấu hình hoặc xung đột cổng. |
| Không tải được trang đăng nhập | Xác nhận URL có kèm `/main/` và cổng `13000` không bị tiến trình khác chiếm dụng. |

Sau khi chạy thử nhiệm vụ đầu tiên, hãy khám phá thêm [My Sessions](../join/runner-agent.md) và [Gửi yêu cầu](../use/raise-a-request.md). Khi sẵn sàng triển khai lên production, tiếp tục với [Triển khai production](install.md).
