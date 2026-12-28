---
title: "Tính năng đầu tiên: danh mục thiết bị"
metaDescription: "Yêu cầu agent xây dựng danh mục thiết bị từ tài liệu thiết kế, dùng thử trực tiếp trên ứng dụng đang chạy và gửi yêu cầu điều chỉnh."
deprecated: true
---

Bước đầu tiên trong tài liệu thiết kế là danh mục thiết bị. Các yêu cầu đã được ghi rõ trong [tài liệu thiết kế](https://github.com/nocobase/docs-examples-v3/blob/main/apps/itam-lite/docs/design.md), nên prompt chỉ cần trỏ thẳng vào đó.

## 1. Gửi yêu cầu

```prompt
Thực hiện bước 1 của docs/design.md: danh mục thiết bị. Ở bước này chỉ quản trị viên sử dụng; vai trò và phân quyền sẽ làm ở bước sau.
```

Những gì agent đã xây dựng:

| Thành phần | Nội dung bao gồm |
| --- | --- |
| Bảng dữ liệu | Một bản migration tạo bảng `devices`, kèm chỉ mục duy nhất trên cột mã tài sản |
| API | Các thao tác liệt kê, tạo, cập nhật và xóa trên `/api/devices`, mỗi thao tác được phân quyền riêng và hiển thị trong tài liệu API tại `/main/api/swagger` |
| Các trang giao diện | Mục **Devices** trên thanh bên: danh sách, tìm kiếm, cùng hộp thoại tạo mới và chỉnh sửa; hỗ trợ cả tiếng Anh và tiếng Trung |
| Cài đặt hệ thống | Tuân theo quy tắc sẵn có của ứng dụng, agent cũng bật thêm hai trang **Users** và **Permission management** |
| Kiểm thử | Các bài kiểm thử API và kiểm thử migration; `pnpm typecheck` và `pnpm lint` đều đạt |

## 2. Dùng thử

Tải lại trình duyệt, mở mục **Devices** và đăng ký thử vài thiết bị. Nếu nhập mã tài sản bị trùng, thông báo lỗi sẽ xuất hiện ngay cạnh ô nhập.

![Đăng ký một thiết bị mới](https://static-docs.nocobase.com/20261030-itam-lite-devices-new-device.webp)

Sau khi dùng thử một lúc, bạn phát hiện hai vấn đề:

- Hai màn hình được nhập cùng một số sê-ri nhưng hệ thống vẫn cho lưu cả hai.
- Khi số lượng thiết bị nhiều lên, bạn muốn chỉ xem những thiết bị đang có trong kho nhưng chưa có bộ lọc.

## 3. Yêu cầu chỉnh sửa

```prompt
Điều chỉnh hai điểm cho danh mục thiết bị:
1. Số sê-ri phải là duy nhất (có thể để trống). Hãy liệt kê trước các bản ghi đang bị trùng để tôi xem; không tự động sửa.
2. Danh sách có thể lọc theo trạng thái và danh mục, đồng thời ô tìm kiếm cũng khớp theo số sê-ri.
```

Agent kiểm tra dữ liệu hiện có trước và báo lại rằng cả `IT-2026-0002` lẫn `IT-2026-0007` đều đang mang số sê-ri `CN0ABC123`. Bạn sửa lại một trong hai bản ghi trong danh mục thiết bị theo đúng số sê-ri thực tế trên máy, rồi bảo agent tiếp tục.

Agent bổ sung một bản migration mới để đặt chỉ mục duy nhất trên cột số sê-ri (các migration đã chạy trước đó không bị sửa lại). Bản migration sẽ dừng lại và liệt kê các thiết bị trùng lặp nếu phát hiện có dữ liệu trùng. Sau khi chỉnh sửa:

![Thông báo khi nhập trùng số sê-ri](https://static-docs.nocobase.com/20261030-itam-lite-devices-duplicate-serial.webp)

![Lọc danh sách thiết bị theo trạng thái](https://static-docs.nocobase.com/20261030-itam-lite-devices-filter-by-status.webp)

**Tiêu chí hoàn thành**: bạn có thể tạo, sửa và xóa thiết bị; mã tài sản hoặc số sê-ri bị trùng được cảnh báo ngay cạnh ô nhập tương ứng; danh sách lọc được theo trạng thái và danh mục; dữ liệu vẫn còn nguyên sau khi tải lại trang.
