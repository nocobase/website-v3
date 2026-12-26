---
title: "Bắt đầu"
description: "Bắt đầu với NocoITAM: dùng thử trực tuyến, cài đặt bằng Docker hoặc từ mã nguồn, sau đó thiết lập cho đội CNTT của bạn."
---

Để khám phá nhanh mà không cần cài đặt, hãy mở [bản demo trực tuyến](https://solutions.nocobase.com/itam/). Hệ thống sẽ đăng nhập sẵn vào tài khoản demo với dữ liệu giả định ở chế độ chỉ đọc. Để tự vận hành NocoITAM, hãy cài đặt theo hướng dẫn bên dưới. NocoITAM là ứng dụng NocoBase 3 mã nguồn mở, với mã nguồn công khai trên [GitHub](https://github.com/nocobase/NocoITAM).

<span id="install"></span>
## Cài đặt

### Cài đặt bằng Docker

Đây là cách được khuyến nghị cho cả nhu cầu dùng thử lẫn vận hành thực tế. Trên máy tính hoặc máy chủ đã cài Docker (Linux, macOS hoặc Windows trên WSL), chỉ cần một câu lệnh để khởi chạy NocoITAM cùng PostgreSQL:

```bash
curl -fsSL https://raw.githubusercontent.com/nocobase/NocoITAM/main/scripts/get-nocoitam/install.sh | sh
```

Nếu muốn trải nghiệm thử, bạn có thể cài kèm dữ liệu mẫu: một công ty giả định khoảng bốn mươi nhân sự kèm thiết bị, tồn kho, bản quyền phần mềm, đơn mua hàng, sửa chữa, kiểm kê, thanh lý và hai nền tảng Intune, Jamf giả lập; xem [Dữ liệu mẫu](demo-data.md). Dữ liệu mẫu không thể xóa sau khi cài, vì vậy không dùng bản cài này cho công việc thực tế.

```bash
curl -fsSL https://raw.githubusercontent.com/nocobase/NocoITAM/main/scripts/get-nocoitam/install.sh | sh -s -- --sample-data
```

Để xem các tùy chọn khác, cách truy cập từ máy tính khác, nâng cấp hoặc gỡ bỏ, hãy xem [Triển khai bằng Docker](docker.md).

<span id="run-from-the-source-code"></span>
### Chạy từ mã nguồn

Hãy chạy NocoITAM từ mã nguồn khi bạn muốn chỉnh sửa code. Môi trường yêu cầu Node.js 24 trở lên và pnpm 11 (chạy `corepack enable`); mặc định dữ liệu được lưu trong một tệp SQLite.

**Giao cho coding agent**: mở Claude Code, Codex, Cursor hoặc một coding agent khác trong thư mục sẽ chứa NocoITAM, rồi nhập yêu cầu sau:

```text
Install NocoITAM from https://github.com/nocobase/NocoITAM, set the default language to English, start it with demo data, and follow its AGENTS.md and README.
```

Coding agent sẽ clone mã nguồn, cài đặt các gói phụ thuộc, tạo tệp cấu hình và khởi chạy NocoITAM cùng dữ liệu mẫu.

**Cài đặt thủ công**: chạy lần lượt các lệnh sau trong terminal:

```bash
git clone https://github.com/nocobase/NocoITAM.git
cd NocoITAM
pnpm install
pnpm nocobase config init --dialect sqlite
pnpm nocobase config set i18n.defaultLocale=en-US
APP_SAMPLE_DATA=true pnpm dev
```

`i18n.defaultLocale=en-US` đặt ngôn ngữ mặc định là tiếng Anh: các danh mục, địa điểm, phòng ban, hướng dẫn nghiệp vụ khởi tạo và dữ liệu mẫu sẽ dùng tiếng Anh, đơn vị đô la Mỹ và múi giờ miền Đông Hoa Kỳ. Thiết lập này chỉ có hiệu lực khi cơ sở dữ liệu được tạo trong lần khởi chạy đầu tiên. `APP_SAMPLE_DATA=true` nạp dữ liệu mẫu trong lần khởi chạy đầu tiên; hãy bỏ biến này nếu bạn muốn khởi tạo trên một cơ sở dữ liệu mới không có dữ liệu mẫu.

Để triển khai lên máy chủ từ mã nguồn hoặc sử dụng PostgreSQL hay MySQL, hãy xem [Triển khai từ mã nguồn](deploy-from-source.md).

## Đăng nhập

- **Docker**: mở địa chỉ mà trình cài đặt hiển thị ở bước cuối, thường là `http://127.0.0.1:13000/`, và đăng nhập bằng tài khoản `admin` cùng mật khẩu được tạo tự động.
- **Mã nguồn**: coding agent sẽ báo cho bạn địa chỉ truy cập; nếu cài thủ công, địa chỉ nằm ở dòng bắt đầu bằng `Local:` trong terminal, thường là `http://127.0.0.1:13000/main/`. Đăng nhập bằng tên người dùng `nocobase` và mật khẩu `admin123`.

Nếu cổng 13000 đã bị chiếm dụng, hệ thống sẽ tự chuyển sang một cổng khác. Khi dùng dữ liệu mẫu, bạn cũng có thể đăng nhập bằng một trong các tài khoản demo của đội CNTT để xem giao diện theo từng vai trò; xem [Dữ liệu mẫu](demo-data.md).

## Thiết lập model AI

Asset Steward và các agent chạy nền cần một dịch vụ model; các tính năng khác không yêu cầu. Bản cài mới chưa có sẵn dịch vụ nào, nên trước tiên bạn cần thêm một dịch vụ model kèm khóa API trong **System settings › AI › Model services**, chẳng hạn như DeepSeek, OpenAI, Claude, Gemini hoặc Qwen.

Asset Steward, các agent chạy nền và các trợ lý AI xuyên suốt ứng dụng đều dùng model trò chuyện mặc định của hệ thống, cho đến khi bạn chọn model riêng cho một agent trên trang của nó trong **Agents**. Tính năng tìm kiếm web cần một model có hỗ trợ tìm kiếm, như DeepSeek, OpenAI, Claude, Gemini hoặc Qwen qua địa chỉ chính thức của nhà cung cấp; xem [Models, skills và hướng dẫn](agents.md#models-skills-and-instructions).

## Trước khi đưa vào vận hành thực tế

Hệ thống dùng cho công việc thực tế nên chạy trên máy chủ với cơ sở dữ liệu mới, không có dữ liệu mẫu. Những gì bạn cấu hình trên máy cá nhân sẽ không tự chuyển theo, vì vậy hãy thực hiện các bước sau trực tiếp trên hệ thống ở máy chủ.

### Mô tả hoạt động của doanh nghiệp

1. Trong **System settings › Business settings**, thiết lập đơn vị tiền tệ, múi giờ, ngôn ngữ làm việc của AI và những người có quyền phê duyệt đơn mua hàng cũng như đề xuất thanh lý (mặc định là IT Asset Manager). Điều chỉnh các ngưỡng nhắc nhở và quy tắc đánh mã nếu cần; xem [Cài đặt nghiệp vụ](settings.md).
2. Trong **System settings › AI › Business guidance**, ghi lại các quy định của công ty: quy mô và các văn phòng, bộ thiết bị tiêu chuẩn cho từng vai trò, chu kỳ thay mới, ngân sách và những hạng mục cần phê duyệt. Asset Steward và mọi agent đều làm việc theo hướng dẫn này; xem [Business guidance](agents.md#business-guidance).
3. Trong **Reference data**, hoàn thiện các danh mục, model, nhà cung cấp, địa điểm và phòng ban, đồng thời thiết lập bộ thiết bị nhận việc theo phòng ban và vị trí; xem [Dữ liệu tham chiếu](master-data.md) và [Nhân sự, nhân viên mới và người nghỉ việc](people.md#onboarding-kits-and-preparing-joiners).

### Thêm thành viên

Tính năng tự đăng ký mặc định bị tắt. Trong **System settings › Users**, hãy tạo tài khoản hoặc gửi lời mời cho đội CNTT và gán vai trò **IT Asset Manager** hoặc **IT Support**; xem [Vai trò và phân quyền](roles-and-permissions.md). Nhân viên thông thường không cần tài khoản; họ được ghi nhận dưới dạng hồ sơ nhân sự trong **Reference data › People**.

### Kết nối nền tảng quản lý thiết bị

Nếu bạn đang quản lý máy tính và điện thoại bằng Microsoft Intune hoặc Jamf Pro, hãy kết nối chúng trong **System settings › Business settings › MDM**. Sau khi kết nối, hệ thống sẽ đồng bộ danh sách thiết bị mỗi đêm và đối soát với sổ tài sản theo số sê-ri; những thiết bị có chênh lệch sẽ xuất hiện trong **MDM review**; xem [Kết nối Intune và Jamf](device-sync.md).

### Nhập dữ liệu

Để đưa sổ tài sản hiện có vào hệ thống, hãy [nhập tệp CSV](import-and-export.md) trong từng danh sách. Các bản ghi liên quan được liên kết theo tên, vì vậy hãy nhập dữ liệu tham chiếu trước — như địa điểm, phòng ban, nhân sự và model — rồi mới nhập thiết bị, tồn kho và bản quyền phần mềm.

Những nhân sự có ngày nhận việc cách thời điểm nhập quá 30 ngày được ghi nhận là nhân viên hiện hữu và không đi qua quy trình chuẩn bị nhận việc. Sau khi dữ liệu tài sản đã được đưa vào, các rủi ro như sắp hết hạn, cấp vượt số suất và tồn kho thấp sẽ hiển thị trong mục **Needs attention** trên [Bảng điều khiển](workbench-and-reports.md#needs-attention).
