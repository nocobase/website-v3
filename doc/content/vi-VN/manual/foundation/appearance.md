---
title: Giao diện
metaDescription: "Tùy chỉnh thương hiệu cho ứng dụng NocoBase trực tuyến với tên thương hiệu, logo, ngôn ngữ mặc định, chủ đề và bố cục thanh bên của riêng bạn, hoặc yêu cầu coding agent tùy biến màu sắc, bố cục và chủ đề riêng."
---

**Giao diện** cho phép bạn tùy chỉnh thương hiệu (white-label) cho ứng dụng bằng bộ nhận diện riêng (tên ứng dụng, logo, favicon, hình mờ watermark và giao diện trang đăng nhập), thiết lập ngôn ngữ mặc định cùng chế độ sáng/tối trên toàn hệ thống, cũng như cấu hình kiểu thanh bên và vị trí các lối vào. Các thay đổi nhận diện thường ngày được áp dụng trực tiếp ngay trong phần cài đặt hệ thống mà không cần khởi động lại; với các yêu cầu sâu hơn như màu thương hiệu, bố cục hoặc bộ chủ đề riêng, bạn có thể giao thẳng cho coding agent điều chỉnh.

- **Lối vào quản trị**: **System settings › Appearance** (`/main/settings/appearance`)

## Tài nguyên thương hiệu và thiết lập mặc định toàn hệ thống

![System settings › Appearance: 1 tên ứng dụng và ngôn ngữ mặc định, 2 logo, favicon và hình mờ, 3 bản xem trước trực tiếp](https://static-docs.nocobase.com/v3/manual/foundation/appearance-settings-v2.webp)

1. **Tên ứng dụng và ngôn ngữ mặc định**: Tên ứng dụng hiển thị trên tab trình duyệt, màn hình đăng nhập và phần đầu thanh bên; ngôn ngữ mặc định áp dụng cho khách truy cập mới và những thành viên chưa thiết lập tùy chọn cá nhân.
2. **Logo, favicon và hình mờ (watermark)**: Tải lên các phiên bản logo sáng/tối cho trạng thái mở rộng và thu gọn khi cần (phiên bản nào bỏ trống sẽ tự động dùng bản thay thế phù hợp); **khi cấu hình logo tùy chỉnh, khung giới thiệu NocoBase trên trang đăng nhập sẽ tự động được ẩn đi**. Bạn cũng có thể thay favicon và hình mờ (tối đa 2 MB trên ổ đĩa mặc định của [Lưu trữ tệp](file-storage.md), hoặc dùng đường dẫn trong `public/` / URL HTTPS).
3. **Xem trước trực tiếp**: Xem ngay giao diện ở chế độ sáng/tối và thanh bên mở rộng/thu gọn trước khi lưu mà không cần sửa code hay khởi động lại. Bên dưới là tùy chọn bảng màu mặc định (**Light** / **Dark** / **System**) và bộ chủ đề (gồm **Compact** / **Spacious** có sẵn cùng các chủ đề tùy chỉnh do coding agent tạo thêm).

> [!NOTE] Tùy chọn cá nhân luôn được ưu tiên
> Thay đổi thiết lập mặc định toàn hệ thống sẽ không ghi đè ngôn ngữ, chế độ màu hay chủ đề mà từng thành viên đã lưu tại **Personal settings › Preferences**.

## Kiểu thanh bên, vị trí lối vào và chân trang

- **Kiểu thanh bên**: Chọn **Inset**, **Floating** hoặc **Flush** trên máy tính (trên thiết bị di động luôn hiển thị dạng ngăn kéo).
- **Vị trí lối vào**: Đặt mục cài đặt hệ thống ở góc dưới bên trái thanh bên, thanh trên bên phải, hoặc ẩn đi (hãy ghi nhớ đường dẫn `/main/settings` trước khi ẩn); chọn mở cài đặt cá nhân ở dạng toàn trang hoặc hộp thoại nổi.
- **Chân thanh bên**: Phiên bản Community hiển thị chân trang mặc định của NocoBase; các phiên bản **Professional và Enterprise** cho phép tùy chỉnh tiêu đề, tiêu đề phụ và nội dung liên kết.

Mọi thiết lập ghi đè trực tuyến đều hỗ trợ nút **Reset to default** để khôi phục nhanh về `config.yml` hoặc giá trị mặc định ban đầu, và khi có nhiều người chỉnh sửa cùng lúc hệ thống sẽ cảnh báo trước khi ghi đè. Các trường ở trạng thái chỉ đọc cho biết tài khoản chỉ có quyền xem, kho lưu cấu hình trong cơ sở dữ liệu đang tắt, giá trị đang bị khóa bởi biến môi trường / `config.locked`, hoặc đang dùng cú pháp rút gọn trong `config.yml` (chẳng hạn một dòng `logo: /logo.svg`).

## Yêu cầu coding agent tùy biến màu sắc, bố cục hoặc chủ đề

Khi muốn **đổi màu chủ đạo của thương hiệu, điều chỉnh kiểu chữ hay độ bo góc, thay đổi bố cục mặc định hoặc bổ sung bộ chủ đề riêng**, hãy nói trực tiếp với coding agent của bạn:

```prompt
Đổi màu thương hiệu chủ đạo sang xanh rêu đậm cho cả chế độ sáng và tối, đảm bảo độ tương phản rõ ràng trên các nút bấm và mục điều hướng đang chọn.
```

```prompt
Thêm một bộ chủ đề tùy chỉnh tên là "Warm Slate" với độ bo góc lớn hơn cùng bảng màu sáng/tối đầy đủ để tôi có thể chọn trong Appearance và Personal preferences.
```

## Tài liệu liên quan

- Sắp xếp menu và tùy chỉnh bố cục: [Trang và menu](pages-and-menus.md)
- Ổ đĩa mặc định cho tài nguyên thương hiệu tải lên: [Lưu trữ tệp](file-storage.md)
- Thứ tự ưu tiên cấu hình và cơ chế khóa: [Cấu hình ứng dụng](../operations/configuration.md)
- Tài liệu dành cho nhà phát triển: [Phát triển › Giao diện và kiểu dáng](../../core/developing-apps/themes-and-styles.md)
