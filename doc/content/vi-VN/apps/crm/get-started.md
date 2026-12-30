---
title: "Bắt đầu"
description: "Bắt đầu với NocoCRM: dùng thử trực tuyến, cài đặt bằng Docker hoặc từ mã nguồn, sau đó thiết lập cho đội ngũ của bạn."
---

Để khám phá nhanh mà không cần cài đặt, hãy mở [bản demo trực tuyến](https://solutions.nocobase.com/crm/). Hệ thống sẽ đăng nhập sẵn vào tài khoản demo với dữ liệu giả định ở chế độ chỉ đọc. Để tự vận hành NocoCRM, hãy cài đặt theo hướng dẫn bên dưới. NocoCRM là ứng dụng NocoBase 3 mã nguồn mở, với mã nguồn công khai trên [GitHub](https://github.com/nocobase/NocoCRM).

<span id="install"></span>
## Cài đặt

### Cài đặt bằng Docker

Đây là cách được khuyến nghị cho cả nhu cầu dùng thử lẫn vận hành thực tế. Trên máy tính hoặc máy chủ đã cài Docker (Linux, macOS hoặc Windows trên WSL), chỉ cần một câu lệnh để khởi chạy NocoCRM cùng PostgreSQL:

```bash
curl -fsSL https://raw.githubusercontent.com/nocobase/NocoCRM/main/scripts/get-nococrm/install.sh | sh
```

Nếu muốn trải nghiệm thử, bạn có thể cài kèm dữ liệu mẫu gồm một đội bán hàng giả định cùng khách hàng, cơ hội, tác vụ và phê duyệt; xem [Dữ liệu mẫu](demo-data.md). Dữ liệu mẫu không thể xóa sau khi cài, vì vậy không dùng bản cài này cho công việc thực tế.

```bash
curl -fsSL https://raw.githubusercontent.com/nocobase/NocoCRM/main/scripts/get-nococrm/install.sh | sh -s -- --sample-data
```

Để xem các tùy chọn khác, cách truy cập từ máy tính khác, nâng cấp hoặc gỡ bỏ, hãy xem [Triển khai bằng Docker](docker.md).

<span id="run-from-the-source-code"></span>
### Chạy từ mã nguồn

Hãy chạy NocoCRM từ mã nguồn khi bạn muốn chỉnh sửa code. Môi trường yêu cầu Node.js 24 trở lên và pnpm 11 (chạy `corepack enable`); mặc định dữ liệu được lưu trong một tệp SQLite.

**Giao cho coding agent**: mở Claude Code, Codex, Cursor hoặc một coding agent khác trong thư mục sẽ chứa NocoCRM, rồi nhập yêu cầu sau:

```text
Install NocoCRM from https://github.com/nocobase/NocoCRM, set the default language to English, start it with demo data, and follow its AGENTS.md and README.
```

Coding agent sẽ clone mã nguồn, cài đặt các gói phụ thuộc, tạo tệp cấu hình và khởi chạy NocoCRM cùng dữ liệu mẫu.

**Cài đặt thủ công**: chạy lần lượt các lệnh sau trong terminal:

```bash
git clone https://github.com/nocobase/NocoCRM.git
cd NocoCRM
pnpm install
pnpm nocobase config init --dialect sqlite
APP_DEFAULT_LOCALE=en-US APP_SAMPLE_DATA=true pnpm dev
```

`APP_DEFAULT_LOCALE=en-US` đặt ngôn ngữ mặc định là tiếng Anh, còn `APP_SAMPLE_DATA=true` nạp dữ liệu mẫu trong lần khởi chạy đầu tiên; hãy bỏ biến này nếu bạn muốn khởi tạo trên một cơ sở dữ liệu trống không có dữ liệu mẫu.

Để triển khai lên máy chủ từ mã nguồn hoặc sử dụng PostgreSQL hay MySQL, hãy xem [Triển khai từ mã nguồn](deploy-from-source.md).

## Đăng nhập

- **Docker**: mở địa chỉ mà trình cài đặt hiển thị ở bước cuối, thường là `http://127.0.0.1:13000/`, và đăng nhập bằng tài khoản `admin` cùng mật khẩu được tạo tự động.
- **Mã nguồn**: coding agent sẽ báo cho bạn địa chỉ truy cập; nếu cài thủ công, địa chỉ nằm ở dòng bắt đầu bằng `Local:` trong terminal, thường là `http://127.0.0.1:13000/main/`. Đăng nhập bằng tên người dùng `nocobase` và mật khẩu `admin123`.

Nếu cổng 13000 đã bị chiếm dụng, hệ thống sẽ tự chuyển sang một cổng khác. Khi dùng dữ liệu mẫu, bạn cũng có thể đăng nhập bằng một trong bốn tài khoản nhân viên bán hàng demo; xem [Dữ liệu mẫu](demo-data.md).

<span id="set-up-ai-models"></span>
## Thiết lập model AI

Các tính năng AI của NocoCRM cần một dịch vụ model. Bản cài mới chưa có sẵn dịch vụ nào, nên trước tiên bạn cần thêm một dịch vụ trong **System settings › AI › Model services**.

![Trang Model services với một dịch vụ DeepSeek đã được cấu hình](https://static-docs.nocobase.com/v3/apps/crm/models.webp)

Sau đó mở **AI › Agents**:

- Trong mục **Settings** của **Sales Expert**, chọn các **Available models**. Bạn phải chọn ít nhất một model thì người dùng mới có thể bắt đầu cuộc trò chuyện.
- Agent chạy nền nếu chưa được chọn model riêng sẽ dùng model đầu tiên trong danh sách dịch vụ model. Để dùng model khác, hãy chọn trong mục **Settings** trên trang của chính agent đó.

## Trước khi đưa vào vận hành thực tế

Hệ thống dùng cho công việc thực tế nên chạy trên máy chủ với cơ sở dữ liệu mới, không có dữ liệu mẫu. Những gì bạn cấu hình trên máy cá nhân sẽ không tự chuyển theo, vì vậy hãy thực hiện các bước sau trực tiếp trên hệ thống ở máy chủ.

### Mô tả hoạt động kinh doanh của bạn

1. Trong **System settings › Business settings**, thiết lập đơn vị tiền tệ, múi giờ làm việc và ngôn ngữ làm việc của AI, đồng thời điều chỉnh số ngày cho lời nhắc và cảnh báo bản ghi bị chững nếu cần; xem [Cài đặt nghiệp vụ](settings.md).
2. Trong **System settings › AI › Business guidance**, mô tả doanh nghiệp của bạn: sản phẩm hoặc dịch vụ đang bán, các gói phiên bản và mức giá, cùng nhóm khách hàng mục tiêu. Đội agent không bao giờ báo cho khách hàng một mức giá không có trong mục này; xem [Business guidance](agents.md#business-guidance).
3. Nếu cần lưu thêm thông tin khách hàng mà NocoCRM chưa có sẵn trường dữ liệu, hãy thêm [trường tùy chỉnh](custom-fields.md).

### Thêm thành viên

Trong **System settings › Users**, tạo tài khoản hoặc mời thành viên mới rồi gán vai trò **Salesperson** hoặc **Sales manager**. Vì **Sales manager** là người quyết định các yêu cầu phê duyệt, bạn cần có ít nhất một người giữ vai trò này; xem [Vai trò và phân quyền](roles-and-permissions.md#add-members-and-assign-roles).

### Kết nối hộp thư

Mỗi thành viên tự kết nối hộp thư của mình trong **Communication › Mailboxes**. Sau khi kết nối, các email trao đổi với khách hàng sẽ hiển thị trên bản ghi tương ứng và đội agent sẽ đọc chúng khi theo dõi; xem [Email](mail.md).

### Nhập dữ liệu

Để đưa danh sách khách hàng hiện có vào hệ thống, hãy [nhập tệp CSV](import-and-export.md) gồm khách hàng tiềm năng, công ty, liên hệ và cơ hội.

Ngay khi thành viên bắt đầu tạo khách hàng tiềm năng và ghi nhận công việc, các đề xuất từ [Lead follow-up](lead-follow-up.md) và [Opportunity follow-up](opportunity-follow-up.md) sẽ bắt đầu xuất hiện trong [**To decide**](inbox.md).
