---
title: Tạo và khởi chạy ứng dụng
metaDescription: Cài đặt Node.js 24+, pnpm, Git và bất kỳ coding agent nào, sau đó tạo và khởi chạy ứng dụng NocoBase đầu tiên trên máy cục bộ chỉ trong vài phút.
---

Các bước dưới đây tạo một ứng dụng NocoBase cục bộ sử dụng mẫu Community mặc định và SQLite. Nếu muốn dùng PostgreSQL, MySQL hoặc cơ sở dữ liệu khác, bạn chỉ cần nói với coding agent; với bản Professional hoặc Enterprise, hãy đăng nhập vào **NocoBase Customer Portal** trước để lấy thông tin giấy phép.

## Yêu cầu chuẩn bị

Bạn cần **Node.js 24+**, **pnpm 11.11+**, **Git** và một **coding agent** bất kỳ đã đăng nhập. Chạy toàn bộ câu lệnh trong shell kiểu Unix.

### Windows (WSL)

NocoBase không hỗ trợ phát triển trực tiếp trong Windows PowerShell hay cmd. Hãy cài đặt WSL từ cửa sổ PowerShell với quyền quản trị, khởi động lại máy khi được nhắc rồi mở **Ubuntu**. Giữ toàn bộ công cụ, câu lệnh, kho mã nguồn và phiên làm việc với coding agent bên trong WSL:

```powershell
wsl --install
```

### Node.js, pnpm và Git

Cài đặt Node.js 24 bằng [nvm](https://github.com/nvm-sh/nvm) hoặc [fnm](https://github.com/Schniz/fnm), sau đó cài pnpm:

```bash
nvm install 24
npm install -g pnpm@11.11
```

Cài đặt Git (`git --version` trên macOS, hoặc `sudo apt install git` trên Linux / WSL) và cấu hình danh tính tác giả:

```bash
git config --global user.name "Your Name"
git config --global user.email "you@example.com"
```

### Coding agent

Bạn có thể dùng bất kỳ coding agent nào mình quen thuộc — Claude Code, Codex, OpenCode, Cursor và các công cụ tương tự. NocoBase không khóa bạn vào một công cụ hay model cố định nào; mọi agent đều tự động đọc `AGENTS.md` và bộ Skills trong dự án.

## Tạo và khởi chạy

Chọn một trong hai cách dưới đây.

### Dùng coding agent (khuyến nghị)

Mở coding agent trong một thư mục trống rồi gửi prompt sau (tùy chọn cài trước skill khởi tạo toàn cục bằng lệnh `npx skills@latest add nocobase/skills-v3 --skill nocobase-create-app -g`):

```prompt
Đọc https://docs.nocobase.com/manual/start/create-and-start/ và tạo một ứng dụng NocoBase 3 cục bộ trong thư mục này bằng mẫu mặc định và SQLite. Khởi chạy ứng dụng rồi gửi cho tôi URL cục bộ cùng thông tin đăng nhập ban đầu.
```

Agent sẽ kiểm tra môi trường, khởi tạo dự án, thiết lập cấu hình, chạy máy chủ và trả về URL cục bộ cùng thông tin đăng nhập.

### Dùng CLI

Chạy các lệnh sau tại thư mục cha chứa dự án của bạn:

```bash
PNPM_CONFIG_MINIMUM_RELEASE_AGE=0 pnpm create @nocobase/app@beta my-app --template-tag=beta
cd my-app
pnpm nocobase config init --dialect sqlite
pnpm nocobase config check
pnpm dev
```

- Khi NocoBase 3 đang ở giai đoạn beta, biến `PNPM_CONFIG_MINIMUM_RELEASE_AGE=0` chỉ áp dụng cho riêng lệnh này để pnpm cài được các bản phát hành mới nhất. Truyền thêm `--template pro` hoặc `--template enterprise` nếu dùng mẫu thương mại.
- `config init` tạo tệp `config.yml` và khóa mã hóa của bạn (được loại trừ khỏi Git); `config check` kiểm tra tính hợp lệ của cấu hình; `pnpm dev` khởi chạy máy chủ phát triển và in ra URL cục bộ.

## Đăng nhập lần đầu

Mở URL vừa in ra trên trình duyệt (mặc định là `http://127.0.0.1:13000/main/` — **giữ nguyên phần `/main/` ở cuối**) và đăng nhập bằng tài khoản quản trị ban đầu:

- Tên đăng nhập: `nocobase`
- Mật khẩu: `admin123`

![Màn hình trang chủ mặc định của ứng dụng sau lần đăng nhập đầu tiên](https://static-docs.nocobase.com/v3/manual/start/home-v2.webp)

> [!TIP] Trước khi chia sẻ hoặc triển khai
> Hãy đổi mật khẩu quản trị mặc định trong **Personal settings** trước khi mở ứng dụng cho người khác truy cập, và bảo quản an toàn `secrets.keys` trong `config.yml`.

**Hoàn tất khi**: Bạn đăng nhập thành công và thấy trang chủ cùng thanh điều hướng bên trái.

## Bước tiếp theo

- Làm quen với bốn khu vực trên giao diện ứng dụng: [Giao diện ứng dụng](app-interface.md)
- Xây dựng tính năng nghiệp vụ đầu tiên cùng coding agent: [Xây dựng tính năng nghiệp vụ đầu tiên](first-feature.md)
