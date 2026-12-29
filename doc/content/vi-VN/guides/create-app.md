---
title: Tạo ứng dụng
metaDescription: "Yêu cầu agent tạo một ứng dụng NocoBase sử dụng SQLite trong thư mục trống, đăng nhập, tìm hiểu các thành phần AGENTS.md, rules, skills và App foundation có sẵn, rồi thực hiện commit Git đầu tiên."
deprecated: true
---

Trang này tạo ứng dụng ITAM mang tên `itam-lite`. Toàn bộ các trang tiếp theo sẽ tiếp tục phát triển trên nền ứng dụng này.

## 1. Cài đặt skill tạo ứng dụng

```bash
npx skills@latest add nocobase/skills-v3 --skill nocobase-create-app -g
```

Chọn công cụ coding bạn đang dùng khi được hỏi. Skill này chỉ phục vụ việc khởi tạo ứng dụng; sau khi ứng dụng đã được tạo, các skill phát triển đi kèm trong ứng dụng sẽ đảm nhận phần việc tiếp theo.

## 2. Yêu cầu agent tạo ứng dụng

Tạo một thư mục trống `itam-lite` và bắt đầu phiên làm việc của coding agent ngay trong thư mục đó:

```prompt
Tạo một ứng dụng NocoBase 3 trong thư mục hiện tại sử dụng SQLite làm cơ sở dữ liệu. Khi ứng dụng chạy xong, hãy gửi cho tôi URL và tài khoản đăng nhập.
```

Agent sẽ kiểm tra phiên bản Node.js và pnpm, khởi tạo dự án, cài đặt các gói phụ thuộc, sinh tệp cấu hình, sau đó khởi chạy ứng dụng rồi gửi lại cho bạn URL (ví dụ `http://127.0.0.1:13000/main/`) cùng thông tin tài khoản. Nếu muốn tự tạo ứng dụng thủ công hoặc gặp sự cố trong quá trình khởi tạo, hãy xem mục [Tạo ứng dụng](../manual/start/create-and-start.md) của Core.

Đăng nhập bằng tài khoản `nocobase` / `admin123`, bạn sẽ thấy trang chủ của ứng dụng.

![Trang chủ sau khi đăng nhập](https://static-docs.nocobase.com/20261030-itam-lite-create-app-home.webp)

## 3. Bốn thành phần quan trọng trong dự án

| Vị trí | Vai trò | Ai duy trì |
| --- | --- | --- |
| `AGENTS.md` | Bộ quy tắc và mục lục mà agent đọc trước khi bắt đầu bất kỳ công việc nào: nơi đặt mã nguồn, năng lực nào cần dùng trực tiếp từ plugin | Con người và agent; nên giữ ngắn gọn |
| `.agents/rules/` | Các quy ước riêng của ứng dụng này, chẳng hạn quy tắc nghiệp vụ và quy ước đặt tên | Con người và agent; được commit cùng mã nguồn |
| `.agents/skills/` | Các skill phát triển được đồng bộ từ gói phụ thuộc, khớp với phiên bản đang cài đặt | Đồng bộ tự động; không chỉnh sửa thủ công |
| App foundation | Trang **System settings › App foundation**, liệt kê các năng lực Core mà ứng dụng đang sử dụng | NocoBase |

Hãy mở **App foundation** ngay lúc này, bạn sẽ thấy các năng lực như mô hình hóa dữ liệu, người dùng và tổ chức, phân quyền, thông báo, cùng quy trình và phê duyệt. Khi xây dựng danh mục thiết bị, yêu cầu cấp thiết bị và phê duyệt, cũng như vai trò và phân quyền ở các bước sau, agent sẽ tái sử dụng trực tiếp chúng thay vì viết lại từ đầu.

![App foundation](https://static-docs.nocobase.com/20261030-itam-lite-create-app-foundation.webp)

## 4. Commit đầu tiên

```prompt
Khởi tạo một kho lưu trữ Git và thực hiện commit đầu tiên.
```

`config.yml` (nơi chứa các khóa bí mật), cơ sở dữ liệu SQLite, `node_modules/` và `.agents/skills/` đều đã được loại trừ sẵn trong `.gitignore`. Từ bước này trở đi, agent sẽ tự động commit sau mỗi bước hoàn thành.

**Tiêu chí hoàn thành**: bạn nhìn thấy trang chủ sau khi đăng nhập bằng tài khoản quản trị viên, và `git log` hiển thị commit đầu tiên.
