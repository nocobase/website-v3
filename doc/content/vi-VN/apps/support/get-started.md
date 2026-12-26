---
title: "Bắt đầu"
description: "Bắt đầu với NocoSupport: trải nghiệm bản dùng thử trực tuyến, cài đặt bằng Docker hoặc từ mã nguồn, sau đó thiết lập cho đội hỗ trợ của bạn."
---

Để khám phá mà không cần cài đặt, bạn hãy mở bản [dùng thử trực tuyến](https://solutions.nocobase.com/support/). Trang sẽ tự đăng nhập vào tài khoản demo; dữ liệu là dữ liệu giả lập và không thể chỉnh sửa. Để tự vận hành NocoSupport, hãy cài đặt theo hướng dẫn dưới đây. NocoSupport là ứng dụng NocoBase 3 mã nguồn mở và mã nguồn được lưu trên [GitHub](https://github.com/nocobase/NocoSupport).

<span id="install"></span>
## Cài đặt

### Cài đặt bằng Docker

Đây là cách được khuyến nghị, phù hợp cho cả việc dùng thử lẫn vận hành thực tế. Trên máy tính hoặc máy chủ đã cài Docker (Linux, macOS hoặc Windows qua WSL), chỉ cần một lệnh để chạy NocoSupport cùng PostgreSQL:

```bash
curl -fsSL https://raw.githubusercontent.com/nocobase/NocoSupport/main/scripts/get-nocosupport/install.sh | sh
```

Nếu muốn trải nghiệm thử, bạn có thể nạp sẵn dữ liệu mẫu gồm đội hỗ trợ của một công ty phần mềm giả lập cùng khách hàng, ticket từ mọi kênh, tác vụ, phê duyệt và các bài viết kho tri thức; xem thêm [Dữ liệu mẫu](demo-data.md). Dữ liệu mẫu không thể xóa bỏ, vì vậy đừng dùng bản cài đặt này cho công việc thực tế.

```bash
curl -fsSL https://raw.githubusercontent.com/nocobase/NocoSupport/main/scripts/get-nocosupport/install.sh | sh -s -- --sample-data
```

Ngôn ngữ mặc định là tiếng Anh và dữ liệu mẫu cũng được tạo bằng tiếng Anh. Thêm `--lang zh-CN` nếu muốn dùng tiếng Trung Giản thể. Để xem các tùy chọn khác, cách truy cập từ máy tính khác, nâng cấp và gỡ cài đặt, xem [Triển khai bằng Docker](docker.md).

<span id="run-from-the-source-code"></span>
### Chạy từ mã nguồn

Hãy chạy NocoSupport từ mã nguồn khi bạn cần chỉnh sửa code. Hệ thống yêu cầu Node.js 24 trở lên và pnpm 11 (chạy `corepack enable`); mặc định dữ liệu được lưu trong tệp SQLite.

**Giao cho coding agent**: mở Claude Code, Codex, Cursor hoặc một coding agent khác tại thư mục sẽ đặt NocoSupport và nhập yêu cầu:

```text
Install NocoSupport from https://github.com/nocobase/NocoSupport, set the default language to English, start it with demo data, and follow its AGENTS.md and README.
```

Agent sẽ clone mã nguồn, cài đặt gói phụ thuộc, tạo cấu hình và khởi chạy NocoSupport cùng dữ liệu mẫu.

**Cài đặt thủ công**: chạy lần lượt các lệnh sau trong terminal:

```bash
git clone https://github.com/nocobase/NocoSupport.git
cd NocoSupport
pnpm install
pnpm nocobase config init --dialect sqlite
APP_SAMPLE_DATA=true pnpm dev
```

`APP_SAMPLE_DATA=true` sẽ nạp dữ liệu mẫu trong lần khởi chạy đầu tiên; bỏ biến này nếu bạn muốn bắt đầu với cơ sở dữ liệu trống. Ngôn ngữ mặc định là tiếng Anh và dữ liệu mẫu cũng dùng tiếng Anh. Nếu muốn dùng tiếng Trung Giản thể, hãy chạy `pnpm nocobase config set i18n.defaultLocale=zh-CN` trước lần chạy `pnpm dev` đầu tiên: thiết lập này chỉ có hiệu lực ở lần khởi chạy đầu, khi đó dữ liệu mẫu cũng sẽ được tạo bằng tiếng Trung Giản thể.

Để triển khai lên máy chủ từ mã nguồn hoặc chạy trên PostgreSQL hay MySQL, hãy xem [Triển khai từ mã nguồn](deploy-from-source.md).

## Đăng nhập

- **Docker**: mở địa chỉ mà trình cài đặt hiển thị ở cuối quá trình, thường là `http://127.0.0.1:13000/`, rồi đăng nhập bằng tài khoản `admin` và mật khẩu được tạo tự động.
- **Mã nguồn**: coding agent sẽ báo cho bạn địa chỉ truy cập; nếu cài đặt thủ công, địa chỉ nằm ở dòng bắt đầu bằng `Local:` trong terminal, thường là `http://127.0.0.1:13000/main/`. Đăng nhập bằng tên người dùng `nocobase` và mật khẩu `admin123`.

Nếu cổng 13000 đã được dùng, hệ thống sẽ chọn một cổng khác. Khi có dữ liệu mẫu, bạn cũng có thể đăng nhập với tư cách thành viên đội hỗ trợ mẫu hoặc mở cổng khách hàng dưới vai trò khách hàng; xem [Dữ liệu mẫu](demo-data.md).

<span id="set-up-ai-models"></span>
## Thiết lập model AI

Chỉ Agent mới cần dịch vụ model; các chức năng khác không yêu cầu.

1. Trong **System settings › AI › Models**, thêm một dịch vụ model và nhập khóa API, chẳng hạn DeepSeek, OpenAI, Claude, Gemini hoặc Qwen.
2. Mở **Agent** trên thanh bên, chọn một model rồi lưu lại.

Agent được bật sẵn theo mặc định và sẽ bắt đầu hoạt động ngay sau khi bạn chọn model. Nội dung ticket sẽ được gửi tới nhà cung cấp của model đã chọn. Để xem chi tiết chức năng của từng năng lực, hãy tham khảo [Trang Agent](agents.md).

## Trước khi đưa vào sử dụng thực tế

Hệ thống vận hành chính thức nên chạy trên máy chủ với cơ sở dữ liệu mới và không chứa dữ liệu mẫu. Những cấu hình bạn thử nghiệm trên máy cá nhân sẽ không tự chuyển sang máy chủ, vì vậy hãy thực hiện các bước sau trên hệ thống máy chủ sau khi đã [thiết lập model AI](#set-up-ai-models).

### Thiết lập dịch vụ và quy tắc

1. Trong **System settings › Service catalog**, cấu hình giờ làm việc và mục tiêu cho từng mức độ ưu tiên sao cho khớp với các gói dịch vụ bạn cung cấp, đồng thời chọn một dịch vụ mặc định; xem [Dịch vụ và SLA](services-and-sla.md).
2. Tạo các thẻ thường dùng trong **Tags** và thiết lập người nhận ticket mới trong **Assignment rules**; xem [Cấu hình nghiệp vụ](settings.md).
3. Trong **System settings › Ticket rules**, điều chỉnh thời gian mở lại ticket cùng mốc nhắc nhở và tự động đóng đối với các ticket đang chờ khách hàng; xem [Quy tắc ticket](ticket-rules.md).
4. Trong **Agent** trên thanh bên, điền phần **Background**: giới thiệu công ty, sản phẩm, phiên bản, chính sách dịch vụ và các thông tin liên quan. Agent sẽ tham chiếu thông tin này khi hỗ trợ đội ngũ của bạn; xem [Trang Agent](agents.md#basics).

### Thêm thành viên

NocoSupport không hỗ trợ tự đăng ký tài khoản. Trong **System settings › Users**, hãy tạo tài khoản cho đội hỗ trợ hoặc gửi lời mời và gán vai trò **Agent** hoặc **Supervisor** cho từng người; xem [Vai trò và phân quyền](roles-and-permissions.md).

### Nhập danh sách khách hàng

Tạo công ty và người liên hệ trong mục **Customers** trên thanh bên, sau đó ghi nhận các dịch vụ mỗi công ty đã mua kèm thời hạn tại tab **Services** của công ty đó; xem [Công ty và người liên hệ](customers.md). Để khách hàng có thể gửi và theo dõi ticket trực tuyến, hãy bật **Portal sign-in** cho người liên hệ; xem [Cổng khách hàng](customer-portal.md).

### Kết nối các kênh

Trong **System settings › Connections**, kết nối hộp thư hỗ trợ, biểu mẫu web, từng nền tảng chat và API; xem [Kênh tiếp nhận và liên kết nhóm](channels.md). Nhóm chat hoặc cuộc trò chuyện trên nền tảng chat phải được liên kết với một công ty trước khi tin nhắn trong đó trở thành ticket của công ty ấy.

### Chuẩn bị kho tri thức

Soạn các bài viết hướng dẫn trong mục **Knowledge** trên thanh bên, hoặc nạp tài liệu sản phẩm sẵn có của bạn tại mục **External documents**; xem [Kho tri thức](knowledge.md). Cả bản nháp phản hồi lẫn phản hồi tự động đều dựa trên nội dung này.
