---
title: Plugin
metaDescription: "Hiểu cách NocoBase đóng gói các tính năng tích hợp sẵn và thương mại thành plugin theo dõi trực tiếp trong mã nguồn, cách bật, cập nhật, tắt plugin và kiểm tra trạng thái trong System settings › Plugins."
---

Các tính năng tích hợp sẵn và phần mở rộng thương mại của NocoBase (như Phê duyệt, Kho tri thức, In mẫu tài liệu, Nhật ký kiểm toán và Đa khách thuê) đều được cung cấp dưới dạng **plugin**. Khác với các cơ chế cài nóng lúc chạy, **plugin của NocoBase là một phần mã nguồn và thư viện phụ thuộc của ứng dụng**: khi bật một plugin, nó được ghi vào `package.json` và đăng ký tĩnh các điểm vào client, server hoặc CLI để toàn bộ dự án luôn nằm gọn trong Git, kiểm tra kiểu, kiểm thử và quy trình build.

## Bật, cập nhật và tắt plugin

Trong công việc hằng ngày, bạn không cần nhớ tên gói hay câu lệnh CLI — chỉ cần mô tả nhu cầu nghiệp vụ cho coding agent để nó tự kiểm tra và bật đúng plugin. Khi cần chạy lệnh thủ công trong **thư mục mã nguồn ứng dụng**:

- **Bật plugin**: Chạy `pnpm nocobase plugin register <name>` (các plugin phụ thuộc còn thiếu sẽ được nối theo đúng thứ tự). Khởi động lại `pnpm dev` ở môi trường cục bộ, hoặc build lại và triển khai lên production.
- **Cập nhật**: Chạy `pnpm nocobase plugin update <name>`; bộ Skills đi kèm sẽ tự động đồng bộ.
- **Tắt hoặc gỡ bỏ**: Chạy `pnpm nocobase plugin unregister <name>` để gỡ đăng ký chạy, hoặc `pnpm nocobase plugin remove <name>` để xóa luôn cả thư viện phụ thuộc và Skills.

Ba cơ chế bảo vệ luôn được áp dụng khi thay đổi plugin:

- **Kiểm soát phụ thuộc**: Nếu một plugin khác đang bật hoặc mã nguồn nghiệp vụ của bạn vẫn đang import plugin đó, thao tác tắt sẽ bị chặn kèm danh sách chính xác các plugin hoặc đường dẫn tệp cần dọn trước.
- **Bảo toàn dữ liệu lịch sử**: Tắt hoặc gỡ plugin không bao giờ tự động xóa các bảng cơ sở dữ liệu hay bản ghi đã tồn tại.
- **Môi trường production chỉ đọc**: Bản build đã triển khai không chứa mã nguồn. Luôn thay đổi plugin trong kho mã nguồn, commit rồi triển khai lại.

## Mở rộng và tách từng phần mã nguồn (partial eject)

Khi một plugin có sẵn cần điều chỉnh theo đặc thù nghiệp vụ, hãy đi từ mức nhẹ nhất đến can thiệp sâu hơn:

- **Ưu tiên điểm mở rộng (extension points)**: Phần lớn nhu cầu tinh chỉnh (ghi đè câu chữ, thêm trường dữ liệu, gắn hook vòng đời, bổ sung nhà cung cấp riêng) đều làm được qua tùy chọn plugin và service API mà không ảnh hưởng tới các lần nâng cấp sau.
- **Tách từng phần mã nguồn (`plugin eject`)**: Khi cần tùy biến riêng một trang hoặc một route của plugin (ví dụ thêm cột đặc thù công ty vào màn hình Users), bạn chỉ cần eject đúng đơn vị đó vào dự án trong khi phần còn lại của plugin vẫn nâng cấp bình thường. Sau mỗi lần nâng cấp, chạy `pnpm nocobase plugin eject --status` để xem những đơn vị đã eject nào có thay đổi từ bản gốc.
- **Plugin nội bộ dùng chung nhiều dự án**: Đóng gói các phân hệ nghiệp vụ dùng chung (như bộ xử lý hợp đồng chung hay bộ kết nối ERP) thành plugin nội bộ để từng dự án chủ động ghim và nâng cấp phiên bản độc lập.

## Xem trạng thái trong System settings

Mở **System settings › Plugins** (`/main/settings/plugins`) để kiểm tra mọi plugin đang bật, đã cài sẵn hoặc cấu hình thiếu sót, và sao chép sẵn các lệnh đăng ký, sửa lỗi, cập nhật hay tắt plugin (plugin thương mại có gắn nhãn **Professional** hoặc **Enterprise**, còn các mục cần xử lý sẽ được đẩy lên đầu danh sách):

![System settings › Plugins hiển thị các trạng thái đã bật, cài sẵn và cần chú ý](https://static-docs.nocobase.com/v3/manual/foundation/plugins-overview-v2.webp)

| Trạng thái | Ý nghĩa |
| --- | --- |
| **Enabled** | Đã khai báo trong `dependencies` và đăng ký đầy đủ các điểm vào bắt buộc |
| **Not enabled (preinstalled)** | Được mẫu khởi đầu đưa sẵn vào `devDependencies` để bật nhanh ở môi trường cục bộ, không đóng gói vào bản build production |
| **Needs attention** | Thiếu điểm vào (client, server hoặc CLI) hoặc thiếu phụ thuộc bắt buộc; mở **Commands** để chạy **Repair** hoặc nhờ coding agent khắc phục |

## Tài liệu liên quan

- Cách Coding Agent tái sử dụng và tùy chỉnh cục bộ năng lực tích hợp sẵn: [Tái sử dụng và tùy chỉnh các tính năng dựng sẵn](../agent/built-in-capabilities.md)
- Nâng cấp phiên bản NocoBase hoặc chuyển sang bản Professional và Enterprise: [Nâng cấp phiên bản](../operations/upgrade.md)
- Tài liệu lập trình viên về viết plugin tái sử dụng và tùy biến mã nguồn: [Phát triển › Khi nào nên viết plugin](../../develop/plugins/start/when-to-write.md), [Tùy biến mã nguồn](../../develop/plugins/delivery/source-customization.md)
