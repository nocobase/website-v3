---
title: Bắt đầu
description: Cài đặt NocoReach, tạo dự án, thiết lập model AI và nguồn dữ liệu, kết nối agent cục bộ và hoàn thành tác vụ đầu tiên.
---

Để khám phá mà không cần cài đặt, hãy mở [bản demo trực tuyến](https://solutions.nocobase.com/reach/). Hệ thống tự động đăng nhập bằng tài khoản demo với dữ liệu giả định. Để tự vận hành NocoReach, hãy cài đặt theo hướng dẫn bên dưới. NocoReach là ứng dụng NocoBase 3 mã nguồn mở, mã nguồn có trên [GitHub](https://github.com/nocobase/NocoReach).

<span id="install"></span>
## Cài đặt

### Cài đặt bằng Docker

Đây là cách được khuyến nghị cho cả dùng thử lẫn vận hành thực tế. Trên máy tính hoặc máy chủ đã cài Docker (Linux, macOS hoặc Windows qua WSL), một câu lệnh sẽ khởi chạy NocoReach cùng PostgreSQL:

```bash
curl -fsSL https://raw.githubusercontent.com/nocobase/NocoReach/main/scripts/get-nocoreach/install.sh | sh
```

Nếu muốn dùng thử trước, hãy dùng câu lệnh sau để cài kèm [dữ liệu mẫu](demo-data.md). Lần khởi chạy đầu tiên mất vài phút vì cần tạo dữ liệu mẫu. Dữ liệu mẫu không thể xóa, vì vậy không dùng hệ thống có dữ liệu mẫu cho công việc thực tế.

```bash
curl -fsSL https://raw.githubusercontent.com/nocobase/NocoReach/main/scripts/get-nocoreach/install.sh | sh -s -- --sample-data
```

Để xem các tùy chọn khác, cách truy cập từ máy tính khác, nâng cấp và gỡ bỏ, hãy xem [Triển khai bằng Docker](docker.md).

<span id="run-from-the-source-code"></span>
### Chạy từ mã nguồn

Hãy chạy NocoReach từ mã nguồn khi bạn muốn thay đổi code. Bạn cần Node.js 24 trở lên và pnpm 11 (chạy `corepack enable`). Mặc định, dữ liệu được lưu trong một tệp SQLite.

**Giao cho coding agent**: mở Claude Code, Codex, Cursor hoặc một coding agent khác trong thư mục sẽ chứa NocoReach, rồi nhập yêu cầu sau:

```text
Install NocoReach from https://github.com/nocobase/NocoReach, set the default language to English, start it with demo data, and follow its AGENTS.md and README.
```

**Cài đặt thủ công**: chạy lần lượt các lệnh sau trong terminal:

```bash
git clone https://github.com/nocobase/NocoReach.git
cd NocoReach
pnpm install
pnpm nocobase config init --dialect sqlite
APP_DEFAULT_LOCALE=en-US APP_SAMPLE_DATA=true pnpm dev
```

`APP_DEFAULT_LOCALE=en-US` đặt ngôn ngữ mặc định là tiếng Anh, còn `APP_SAMPLE_DATA=true` thêm dữ liệu mẫu trong lần khởi chạy đầu tiên; hãy bỏ biến này để bắt đầu với cơ sở dữ liệu mới không có dữ liệu mẫu. Mỗi người dùng có thể chuyển giao diện sang tiếng Việt trong menu tài khoản.

Để triển khai lên máy chủ từ mã nguồn, hoặc sử dụng PostgreSQL hay MySQL, hãy xem [Triển khai từ mã nguồn](deploy-from-source.md).

## Đăng nhập

- **Docker**: mở địa chỉ mà trình cài đặt hiển thị ở bước cuối, thường là `http://127.0.0.1:13000/`, và đăng nhập bằng tài khoản và mật khẩu được hiển thị: `admin` cùng mật khẩu được tạo tự động.
- **Mã nguồn**: địa chỉ nằm ở dòng bắt đầu bằng `Local:` trong terminal, thường là `http://127.0.0.1:13000/main/`. Tên người dùng và mật khẩu nằm ở `users.initialAdmin` trong `config.yml`; tên người dùng mặc định là `nocobase`.

Nếu cổng 13000 đã được sử dụng, hệ thống tự động chuyển sang cổng khác.

## Tạo dự án

Mỗi dự án ứng với một trang web hoặc sản phẩm, có nguồn dữ liệu, phân tích hằng ngày, cơ hội và tác vụ riêng.

1. Nhấp vào tên dự án ở đầu trang và chọn **Thêm dự án**.
2. Điền **Tên dự án** và **URL trang web**, rồi chọn **Ngôn ngữ nội dung AI**. Phân tích hằng ngày, cơ hội, tài liệu của tác vụ và bộ nhớ dự án đều được viết bằng ngôn ngữ này.
3. Nhấp **Tạo và kết nối dữ liệu**.

![Hộp thoại thêm dự án, gồm tên, URL trang web và ngôn ngữ nội dung AI](https://static-docs.nocobase.com/v3/apps/reach/en/new-project.webp)

## Thiết lập model AI

Phân tích hằng ngày, chỉnh sửa và gợi ý, cùng khung trò chuyện sử dụng model đám mây; bạn trả phí cho nhà cung cấp model theo mức sử dụng.

1. Mở **Đội ngũ AI › Tác nhân AI** và nhấp **Kết nối dịch vụ mô hình**.
2. Chọn nhà cung cấp, dán khóa API và lưu sau khi kiểm tra thành công.

Cả ba dùng được ngay. Để chọn model khác cho từng phần, nhấp **Cài đặt** bên cạnh phần đó; xem [Quản lý agent](agents.md#model-services).

<span id="connect-your-first-data-source"></span>
## Kết nối nguồn dữ liệu đầu tiên

Mở **Cài đặt › Nguồn dữ liệu**. Có ba cách để bắt đầu:

- **Tìm nguồn dữ liệu trên trang web của bạn**: nhập địa chỉ trang web và nhấp **Khám phá dữ liệu**. NocoReach đọc trang chủ và các liên kết trên đó, liệt kê trang tài liệu, kho mã GitHub và diễn đàn cộng đồng tìm được, rồi kết nối sau khi bạn xác nhận.
- **Dùng tác nhân AI trên máy tính của bạn**: nhấp **Sao chép hướng dẫn cho tác nhân** và dán vào Claude Code hoặc Codex trên máy tính của bạn. Agent lập kế hoạch kết nối và kết nối tất cả sau khi bạn xác nhận. Bạn vẫn tự cấp quyền và nhập token trong trình duyệt.
- **Từng nguồn một**: chọn một nguồn dữ liệu trên trang và nhấp **Kết nối**.

Hãy bắt đầu với **Nội dung trang web** và [Google](google.md). Nguồn thứ nhất chỉ cần địa chỉ; nguồn thứ hai cung cấp dữ liệu lưu lượng và tìm kiếm, nền tảng của phần lớn phân tích. Với các nguồn dữ liệu khác, hãy xem [Tổng quan nguồn dữ liệu](connections.md).

Sau khi dữ liệu được đồng bộ, nhấp **Cập nhật phân tích** trong **Nhận định** để có bản phân tích đầu tiên. Sau đó, phân tích chạy vào 09:00 mỗi ngày.

## Kết nối agent cục bộ

Các tác vụ như viết bài hay thay đổi trang web do Claude Code hoặc Codex trên máy tính hoặc máy chủ của bạn thực hiện, bằng tài khoản đã đăng nhập trên máy đó.

1. Trên một máy tính luôn bật và có mạng, cài đặt Claude Code hoặc Codex rồi đăng nhập.
2. Mở **Đội ngũ AI › Tác nhân AI**, nhấp **Thêm môi trường thực thi** và chạy lệnh được hiển thị trên máy tính đó.
3. Khi môi trường thực thi đã trực tuyến, bật agent cục bộ và đặt làm agent mặc định của dự án.

Để agent thay đổi được trang web của bạn, hãy kết nối thêm **Mã nguồn trang web (kho mã Git)** trong **Nguồn dữ liệu**; để xuất bản bài viết lên CMS, hãy kết nối **CMS blog**. Xem [Đích xuất bản](publishing-targets.md).

## Hoàn thành tác vụ đầu tiên

1. Mở **Cơ hội cải thiện**, chọn một cơ hội, đọc dư địa tăng trưởng và căn cứ của nó.
2. Nhấp **Giao cho tác nhân AI**. NocoReach tạo một tác vụ và mở trang của tác vụ, với phần mô tả và căn cứ đã điền sẵn.
3. Kiểm tra mô tả tác vụ, quy trình thực hiện và các trang cần thay đổi, rồi nhấp **Bắt đầu**.
4. Khi agent làm xong, tác vụ chuyển sang **Cần bạn xác nhận** và bạn nhận được thông báo. Kiểm tra kết quả, rồi chỉnh sửa trực tiếp, yêu cầu chỉnh sửa hoặc duyệt.
5. Sau khi được duyệt, thay đổi được hợp nhất và lên trang, hoặc bài viết được lưu dưới dạng bản nháp trong CMS của bạn. NocoReach so sánh dữ liệu trước và sau vào ngày thứ 7 và ngày thứ 28; xem [Kết quả](results.md).
