---
title: Hỏi Coding Agent trước tiên
metaDescription: "Bất cứ khi nào có thắc mắc về NocoBase, gặp lỗi, muốn kiểm tra trạng thái ứng dụng hay thay đổi cấu hình và giao diện, hãy hỏi Coding Agent trong thư mục dự án trước tiên."
---

Khi xây dựng hoặc vận hành ứng dụng NocoBase, **bất cứ khi nào bạn gặp điểm chưa rõ, không tìm thấy một thiết lập, gặp lỗi hay muốn thay đổi cách ứng dụng hoạt động, hãy hỏi coding agent trong thư mục dự án của bạn trước tiên.**

Kho mã nguồn của bạn đã chứa sẵn quy ước dự án, các Skill, mã nguồn, cấu hình và nhật ký chạy thực tế. Vì coding agent nắm được cả phiên bản NocoBase chính xác lẫn trạng thái hiện tại của ứng dụng, câu trả lời sẽ khớp trực tiếp với dự án của bạn thay vì suy đoán chung chung.

## Khi nào nên hỏi trước

Hãy dùng ngôn ngữ tự nhiên — bạn không cần nhớ tên gói hay câu lệnh CLI:

### 1. Kiểm tra tính năng có được hỗ trợ không và cách cấu hình

```prompt
NocoBase có hỗ trợ đăng nhập SSO bằng Microsoft Entra ID không? Tôi cần chuẩn bị thông tin xác thực gì bên Entra trước? Chỉ trả lời, chưa chỉnh sửa tệp nào.
```

```prompt
Tôi muốn chuyển ứng dụng này từ SQLite sang PostgreSQL. Cần thay đổi những gì và nên di chuyển dữ liệu hiện có thế nào? Hãy liệt kê các bước trước.
```

### 2. Kiểm tra trạng thái hiện tại của ứng dụng

```prompt
Kiểm tra dự án này và cho tôi biết các plugin tích hợp nào đang bật, cùng với những trang, thao tác và phạm vi dòng dữ liệu mà vai trò sales_rep hiện có trên Orders.
```

### 3. Chẩn đoán lỗi hoặc quyền hạn bất thường

Dán nguyên văn thông báo lỗi, nhật ký terminal hoặc ảnh chụp màn hình để agent lần ra nguyên nhân gốc trong code và cấu hình:

```prompt
Đăng nhập bằng tài khoản sales rep và mở trang Orders thì bị trả về lỗi 403. Đây là nhật ký máy chủ: <dán lỗi>.
Hãy tìm nguyên nhân gốc và giải thích cách sửa trước khi chỉnh sửa bất kỳ dòng code nào.
```

### 4. Đổi bố cục, nhập dữ liệu hoặc bảo trì

```prompt
Tôi muốn thay thanh điều hướng bên trái mặc định bằng thanh điều hướng phía trên và đổi giao diện sang bảng màu xanh navy đậm theo phong cách doanh nghiệp. Hãy đề xuất phương án trước.
```

```prompt
Tôi đã đặt danh sách nhân sự công ty trong tệp org-roster.csv ở thư mục gốc dự án. Hãy kiểm tra các cột và cho tôi xem trước kết quả nhập liệu trước khi ghi vào Departments và Users.
```

## Ba thói quen nên giữ

1. **Hỏi ở chế độ chỉ đọc trước**: Kết thúc các câu hỏi tìm hiểu hoặc gỡ lỗi bằng **"Chỉ trả lời / chẩn đoán trước — chưa chỉnh sửa tệp"** để agent kiểm tra xong rồi mới thay đổi.
2. **Cung cấp đủ ba thông tin khi báo lỗi**: **tài khoản đã dùng + các bước thực hiện chính xác + thông báo lỗi hoặc ảnh chụp màn hình**. Thường chỉ cần một lượt là tìm ra vấn đề.
3. **Không đưa bí mật vào khung chat**: Tuyệt đối không dán mật khẩu cơ sở dữ liệu, API key của LLM hay secret của SSO vào prompt. Hãy hỏi agent cần đặt vào tệp cấu hình hoặc biến môi trường nào rồi tự điền.

## Bước tiếp theo

- Tìm hiểu trọn vòng lặp tạo nguyên mẫu, cải tiến liên tục và rà soát chéo giữa các model: [Phát triển liên tục](workflow.md)
- Xem cách tái sử dụng và tùy biến các năng lực tích hợp sẵn: [Tái sử dụng năng lực tích hợp](built-in-capabilities.md)
- Tham khảo các mẫu prompt sẵn dùng theo từng giai đoạn: [Các prompt thường dùng](prompts.md)
