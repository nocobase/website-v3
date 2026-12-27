---
title: Lưu trữ tệp
metaDescription: "Tìm hiểu vai trò của Lưu trữ tệp trong NocoBase, các hệ thống lưu trữ được hỗ trợ (ổ đĩa cục bộ, tương thích S3, Alibaba Cloud OSS), cơ chế cô lập tệp đính kèm, xem trước trên trình duyệt và cách kiểm tra ổ đĩa trong System settings."
---

**Lưu trữ tệp** quản lý tầng lưu trữ nền, ủy quyền tải xuống và xem trước trên trình duyệt cho toàn bộ tệp đính kèm nghiệp vụ, tài nguyên thương hiệu và tệp xuất dữ liệu trong ứng dụng. Code nghiệp vụ chỉ giao tiếp qua một giao diện tệp thống nhất thay vì phụ thuộc vào nhà cung cấp cụ thể — bạn phát triển cục bộ trên ổ đĩa máy rồi chuyển sang S3 hoặc Alibaba Cloud OSS trên production hoàn toàn bằng cấu hình.

## Các hệ thống lưu trữ được hỗ trợ

Khai báo các ổ đĩa trong mục `drive` của `config.yml` (hoặc qua biến môi trường), sau đó khởi động lại hoặc triển khai lại để áp dụng:

| Hệ thống lưu trữ | Phù hợp nhất cho | Tham số chính |
| --- | --- | --- |
| **Hệ thống tệp cục bộ (`fs`)** | Phát triển cục bộ, máy chủ đơn nút hoặc ổ đĩa dùng chung (mặc định có sẵn đĩa `local`) | `location` (mặc định `storage/`), `visibility` (riêng tư / công khai) |
| **Tương thích S3 (`s3`)** | AWS S3, MinIO, Cloudflare R2, Tencent COS và các dịch vụ lưu trữ tương thích S3 khác | `bucket`, `region`, tùy chọn `endpoint` / `forcePathStyle`, thông tin xác thực (hoặc IAM role) |
| **Alibaba Cloud OSS (`oss`)** | Alibaba Cloud OSS | `bucket`, `region` (`oss-<region>`), tùy chọn `domain` HTTPS, AccessKey hoặc ECS RAM Role (chỉ chọn một) |

> [!TIP] Triển khai nhiều bản sao (multi-instance)
> Các nút chạy trong container hoặc cụm đều có ổ đĩa cục bộ tách biệt. Hãy dùng `s3`, `oss` hoặc ổ đĩa dùng chung cho cụm production nhiều bản sao; xem thêm [Triển khai cụm](../operations/cluster/overview.md).

## Cô lập phân quyền, xem trước trên trình duyệt và trích xuất văn bản

- **Cô lập quyền ở mức từng bản ghi**: NocoBase chủ ý không có trình duyệt tệp toàn cục gom chung tệp đính kèm của mọi phân hệ vào một thư mục. Bất kỳ bảng nghiệp vụ nào cũng có thể đính kèm tệp (tích hợp sẵn thanh tiến trình tải lên, thử lại và hủy), và mỗi lượt tải xuống đều xác minh quyền trên bản ghi qua URL ký số ngắn hạn. Nếu thao tác ghi nghiệp vụ thất bại, tệp vừa tải lên sẽ tự động bị dọn sạch để tránh tệp mồ côi, còn các tệp được quản lý sẽ đi cùng trong gói sao lưu thống nhất.
- **Xem trước sẵn trên trình duyệt và trích xuất văn bản cục bộ**: Ảnh thông dụng, PDF, văn bản thuần / Markdown, âm thanh/video và **DOCX, XLSX, PPTX** đều hiển thị trực tiếp ngay trên trình duyệt — kể cả tệp riêng tư yêu cầu đăng nhập (định dạng cũ `.doc/.xls/.ppt` chỉ chuyển sang trình xem ngoài cho liên kết công khai; vì lý do bảo mật, HTML, SVG và XML không bao giờ hiển thị trực tiếp). Văn bản từ PDF và tệp Office còn có thể được trích xuất cục bộ trong tiến trình cô lập trên máy chủ (không gửi ra dịch vụ bên ngoài) để phục vụ [Kho tri thức](knowledge.md) và tìm kiếm nghiệp vụ.

## Kiểm tra ổ đĩa và xác minh kết nối

Mở **System settings › File storage** (`/main/settings/file-storage`) để xem ở chế độ chỉ đọc danh sách các ổ đĩa đã cấu hình và các tính năng đã đăng ký (chỉ hiện tóm tắt vị trí đã ẩn thông tin nhạy cảm, không bao giờ lộ khóa bí mật):

![System settings › File storage hiển thị danh sách ổ đĩa đã cấu hình, chế độ hiển thị, giới hạn dung lượng, số lượng tính năng và nút Check](https://static-docs.nocobase.com/v3/manual/foundation/file-storage-disks-v2.webp)

- **Kiểm tra lưu trữ và kết nối**: Rà soát chế độ hiển thị, giới hạn dung lượng mỗi tệp, số lượng sử dụng và nguồn cấu hình của từng ổ đĩa. Nhấn **Check** hoặc **Check all disks** để chạy quy trình kiểm chứng 4 bước bên trong thư mục `nocobase-check/` (ghi tệp tạm → đọc lại và đối chiếu → tạo URL tải xuống → xóa tệp tạm) mà không chạm vào tệp nghiệp vụ; mỗi lần kiểm tra đều được ghi vào [Nhật ký kiểm toán](audit-logs.md).
- **Tính năng đã đăng ký**: Chuyển sang tab **Features** để rà soát plugin và phân hệ nào sở hữu bảng tệp nào, ghi vào ổ đĩa nào, lượt tải yêu cầu xác thực hay dùng liên kết công khai, cùng tổng số tệp và dung lượng.

![System settings › File storage › Features liệt kê các bảng tệp đính kèm đã đăng ký, ổ đĩa đích và chính sách truy cập](https://static-docs.nocobase.com/v3/manual/agent/verify-file-storage-v2.webp)

## Ranh giới vận hành

- **Đổi ổ đĩa mặc định không làm mất lịch sử**: Cập nhật `drive.default` chỉ áp dụng cho các tệp tải lên mới; hãy giữ lại khai báo ổ đĩa cũ trong `drive.disks` để tệp cũ vẫn đọc được bình thường.
- **Đồng bộ giới hạn dung lượng ở proxy**: Mỗi ổ đĩa áp dụng mức `maxFileSizeMb` (mặc định `20 MB`). Khi nâng giới hạn này, hãy tăng tương ứng cấu hình trên Nginx / Ingress (chẳng hạn `client_max_body_size`).
- **Xóa bản ghi mặc định vẫn giữ tệp vật lý**: Xóa một bản ghi tệp đính kèm chỉ xóa siêu dữ liệu nhằm tránh mất dữ liệu ngoài ý muốn; việc dọn đối tượng vật lý sẽ do từng tính năng chủ động xử lý khi cần.
- **Phân quyền quản trị**: Trong [Vai trò và phân quyền](roles-and-permissions.md), để xem màn hình này cần quyền vào trang **File storage** và quyền **View**; để chạy kiểm tra kết nối cần thêm quyền **Check storage**.

## Yêu cầu coding agent cấu hình lưu trữ hoặc thêm tệp đính kèm

```prompt
Thêm một ổ đĩa Alibaba Cloud OSS làm ổ lưu trữ mặc định trong config.yml (dùng thông tin xác thực mẫu và vùng oss-cn-hangzhou), nâng giới hạn mỗi tệp lên 50 MB, đồng thời giữ lại ổ đĩa local hiện có để các tệp cũ vẫn truy cập bình thường.
```

```prompt
Thêm tính năng tải lên, liệt kê và xem trước trên trình duyệt cho tệp đính kèm riêng tư ở trang chi tiết Hợp đồng, lưu vào thư mục contracts/ trên ổ đĩa mặc định và chỉ cho phép tải xuống đối với những thành viên có quyền xem hợp đồng đó.
```

## Tài liệu liên quan

- Câu hỏi thường gặp về lưu trữ đối tượng: [Có thể lưu tệp trên Alibaba Cloud OSS hoặc S3 không?](../../guides/faq/object-storage.md)
- Phân quyền và dấu vết kiểm toán: [Vai trò và phân quyền](roles-and-permissions.md) · [Nhật ký kiểm toán](audit-logs.md)
- Triển khai cụm và cấu hình: [Triển khai cụm](../operations/cluster/overview.md) · [Cấu hình ứng dụng](../operations/configuration.md)
- Tài liệu dành cho nhà phát triển: [Phát triển › Lưu trữ tệp](../../core/framework/file-storage.md) · [Quản lý tệp](../../core/using-plugins/data-and-files/file-management.md)
