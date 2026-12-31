---
title: Lưu trữ tệp
metaDescription: "Tìm hiểu vai trò của Lưu trữ tệp trong NocoBase, các hệ thống lưu trữ được hỗ trợ (ổ đĩa cục bộ, tương thích S3, Alibaba Cloud OSS), cơ chế cô lập tệp đính kèm, xem trước trên trình duyệt cũng như cách quản lý và kiểm tra ổ đĩa trong System settings."
---

**Lưu trữ tệp** quản lý tầng lưu trữ nền, ủy quyền tải xuống và xem trước trên trình duyệt cho toàn bộ tệp đính kèm nghiệp vụ, tài nguyên thương hiệu và tệp xuất dữ liệu trong ứng dụng. Code nghiệp vụ chỉ giao tiếp qua một giao diện tệp thống nhất thay vì phụ thuộc vào nhà cung cấp cụ thể — bạn phát triển cục bộ trên ổ đĩa máy rồi chuyển sang S3 hoặc Alibaba Cloud OSS trên production hoàn toàn bằng cấu hình.

## Các hệ thống lưu trữ được hỗ trợ

Quản trị viên có thể thêm và chỉnh sửa ổ đĩa ngay trong **System settings › File storage**, thay đổi có hiệu lực ngay khi lưu mà không cần khởi động lại. Bạn cũng có thể khai báo ổ đĩa trong mục `drive` của `config.yml`; cách này cần khởi động lại ứng dụng sau khi sửa:

| Hệ thống lưu trữ | Phù hợp nhất cho | Tham số chính |
| --- | --- | --- |
| **Hệ thống tệp cục bộ (`fs`)** | Phát triển cục bộ, máy chủ đơn nút hoặc ổ đĩa dùng chung (mặc định có sẵn đĩa `local`) | `visibility` (riêng tư / công khai). Ổ đĩa cục bộ thêm trên trang luôn lưu tại `storage/uploads/<name>`; muốn dùng thư mục khác hoặc ổ gắn ngoài, hãy cấu hình `location` trong `config.yml` |
| **Tương thích S3 (`s3`)** | AWS S3, MinIO, Cloudflare R2, Tencent COS và các dịch vụ lưu trữ tương thích S3 khác | `bucket`, `region`, tùy chọn `endpoint` / `forcePathStyle`, thông tin xác thực (hoặc IAM role) |
| **Alibaba Cloud OSS (`oss`)** | Alibaba Cloud OSS | `bucket`, `region` (`oss-<region>`), tùy chọn `domain` HTTPS, AccessKey hoặc ECS RAM Role (chỉ chọn một) |

> [!TIP] Triển khai nhiều bản sao (multi-instance)
> Các nút chạy trong container hoặc cụm đều có ổ đĩa cục bộ tách biệt. Hãy dùng `s3`, `oss` hoặc ổ đĩa dùng chung cho cụm production nhiều bản sao; xem thêm [Triển khai cụm](../operations/cluster/overview.md).

## Cô lập phân quyền, xem trước trên trình duyệt và trích xuất văn bản

- **Cô lập quyền ở mức từng bản ghi**: NocoBase chủ ý không có trình duyệt tệp toàn cục gom chung tệp đính kèm của mọi phân hệ vào một thư mục. Bất kỳ bảng nghiệp vụ nào cũng có thể đính kèm tệp (tích hợp sẵn thanh tiến trình tải lên, thử lại và hủy), và mỗi lượt tải xuống đều xác minh quyền trên bản ghi qua URL ký số ngắn hạn. Nếu thao tác ghi nghiệp vụ thất bại, tệp vừa tải lên sẽ tự động bị dọn sạch để tránh tệp mồ côi, còn các tệp được quản lý sẽ đi cùng trong gói sao lưu thống nhất.
- **Xem trước sẵn trên trình duyệt và trích xuất văn bản cục bộ**: Ảnh thông dụng, PDF, văn bản thuần / Markdown, âm thanh/video và **DOCX, XLSX, PPTX** đều hiển thị trực tiếp ngay trên trình duyệt — kể cả tệp riêng tư yêu cầu đăng nhập (định dạng cũ `.doc/.xls/.ppt` chỉ chuyển sang trình xem ngoài cho liên kết công khai; vì lý do bảo mật, HTML, SVG và XML không bao giờ hiển thị trực tiếp). Văn bản từ PDF và tệp Office còn có thể được trích xuất cục bộ trong tiến trình cô lập trên máy chủ (không gửi ra dịch vụ bên ngoài) để phục vụ [Kho tri thức](knowledge.md) và tìm kiếm nghiệp vụ.

## Quản lý ổ đĩa lưu trữ

Mở **System settings › File storage** (`/main/settings/file-storage`) để quản lý các ổ đĩa lưu trữ và xem những tính năng nào đang lưu tệp. Trang này không bao giờ hiển thị các khóa bí mật đã lưu.

- **Thêm nơi lưu trữ**: Chọn ổ đĩa cục bộ, lưu trữ tương thích S3, Alibaba Cloud OSS hoặc loại lưu trữ do plugin cung cấp, rồi điền cấu hình và lưu. Trước khi lưu, máy chủ sẽ dùng cấu hình đó để ghi, đọc, tạo liên kết và xóa một tệp tạm. Nếu bất kỳ bước nào thất bại, sẽ không có gì được lưu.
- **Chỉnh sửa**: Loại lưu trữ, thư mục của ổ đĩa cục bộ, cũng như bucket và region của S3 và OSS không thể thay đổi sau khi tạo ổ đĩa; hãy thêm một ổ đĩa mới nếu cần đổi. Nếu ổ đĩa đã có tệp, máy chủ cũng đọc thử một tệp trước khi lưu để đảm bảo thay đổi không làm tệp cũ bị lỗi không đọc được.
- **Đặt làm mặc định**: Ổ đĩa sẽ được kiểm tra trước và sẽ không đổi mặc định nếu kiểm tra thất bại. Sau khi chuyển, các tệp tải lên mới theo ổ mặc định sẽ lưu vào ổ mới, còn tệp hiện có vẫn nằm nguyên chỗ cũ và vẫn tải xuống bình thường. Chỉ ổ đĩa riêng tư mới có thể đặt làm mặc định.
- **Đổi chế độ hiển thị**: Mọi ổ đĩa ngoài ổ mặc định và ổ tích hợp `local` đều có thể chuyển đổi giữa riêng tư và công khai. Việc chuyển không cập nhật hàng loạt quyền của các tệp sẵn có nhưng sẽ ảnh hưởng đến khả năng truy cập: khi chuyển sang công khai, tệp riêng tư cũ có thể bị lộ và tệp tải lên mới cũng công khai; khi chuyển sang riêng tư, các liên kết công khai cũ có thể ngừng hoạt động và địa chỉ công khai của ổ đĩa cục bộ cũng ngừng phục vụ. Trước khi chuyển ổ đĩa sang công khai, hãy chắc chắn trong đó không có nội dung cần giữ riêng tư.
- **Ổ đĩa tích hợp `local`**: Dù có phải ổ mặc định hay không, chỉ có thể thay đổi giới hạn dung lượng mỗi tệp và không thể xóa.
- **Khôi phục cài đặt triển khai**: Đưa ổ đĩa vốn xuất phát từ cấu hình triển khai nhưng đã được chỉnh trên trang trở về cấu hình triển khai ban đầu. Ổ đĩa cũng được kiểm tra trước khi khôi phục.

![System settings › File storage: 1 nút kiểm tra tất cả ổ đĩa và thêm nơi lưu trữ, 2 kết quả kiểm tra của từng ổ đĩa, 3 menu thao tác trên hàng của một ổ đĩa](https://static-docs.nocobase.com/v3/manual/foundation/file-storage-disks-v3.webp)

### Kiểm tra ổ đĩa có hoạt động không

Khi người có quyền **Check storage** mở trang, mọi ổ đĩa đã cấu hình đầy đủ nhưng chưa có kết quả kiểm tra sẽ tự động được kiểm tra một lần. Bạn cũng có thể nhấn **Check storage** trong menu trên hàng của ổ đĩa, hoặc nhấn **Check all disks**, bất cứ lúc nào. Lần kiểm tra chỉ ghi, đọc và xóa một tệp tạm trong thư mục `nocobase-check/` của ổ đĩa, không chạm vào tệp nghiệp vụ, và được ghi vào [Nhật ký kiểm toán](audit-logs.md). Khi chạy nhiều bản sao, chỉ bản sao phản hồi yêu cầu được kiểm tra.

### Những ổ đĩa không thể xóa

Ổ đĩa tích hợp sẵn, cũng như ổ đĩa khai báo từ mã nguồn ứng dụng hoặc `config.yml`, không có thao tác **Delete**.

Với ổ đĩa được thêm trên trang, nút **Delete** sẽ bị vô hiệu hóa kèm lý do khi:

- đó là ổ đĩa mặc định;
- có cài đặt đang tham chiếu tới nó, chẳng hạn ổ đĩa cho artifact build hoặc bản sao lưu trong tính năng lưu trữ ứng dụng (application hosting);
- có tính năng đang lưu tệp mới lên ổ đĩa đó, hoặc trên đó vẫn còn tệp;
- không thể thống kê được tệp của một tính năng nào đó.

Xóa ổ đĩa chỉ gỡ bỏ cấu hình và không di chuyển tệp.

### Xem tính năng nào đang lưu tệp

Tab **Features** liệt kê từng tính năng lưu tệp, ổ đĩa sử dụng, việc tải xuống có cần đăng nhập và phân quyền hay không, cùng số lượng và tổng dung lượng tệp. Khi bật các plugin tương ứng, tệp xuất nhật ký kiểm toán và artifact build của tính năng lưu trữ ứng dụng cũng xuất hiện tại đây.

![System settings › File storage › Features: 1 tab Features, 2 ổ đĩa mà từng tính năng sử dụng, 3 cách tải xuống, 4 số tệp và tổng dung lượng](https://static-docs.nocobase.com/v3/manual/foundation/file-storage-features-v3.webp)

## Ranh giới vận hành

- **Đổi ổ đĩa mặc định giữ nguyên tệp hiện có**: Chỉ các tệp tải lên mới đi vào ổ đĩa mới. Tệp hiện có vẫn được đọc từ ổ đĩa đang chứa chúng, đó là lý do trang không cho xóa ổ đĩa vẫn còn tệp. Các ổ đĩa khai báo trong `config.yml` không có lớp bảo vệ này, nên đừng tự tay xóa bỏ ổ đĩa khi nó vẫn đang được dùng.
- **Đồng bộ giới hạn dung lượng ở proxy**: Mỗi ổ đĩa áp dụng mức `maxFileSizeMb` (mặc định `20 MB`). Khi nâng giới hạn này, hãy tăng tương ứng cấu hình trên Nginx / Ingress (chẳng hạn `client_max_body_size`).
- **Xóa bản ghi mặc định vẫn giữ tệp vật lý**: Xóa một bản ghi tệp đính kèm chỉ xóa siêu dữ liệu nhằm tránh mất dữ liệu ngoài ý muốn; việc dọn đối tượng vật lý sẽ do từng tính năng chủ động xử lý khi cần.
- **Phân quyền quản trị**: Trong [Vai trò và phân quyền](roles-and-permissions.md), để mở trang này cần quyền truy cập trang **File storage** và **View**. Kiểm tra ổ đĩa cần quyền **Check storage**. Thêm, sửa, xóa ổ đĩa và chọn ổ mặc định cần quyền **Configure storage** — đây là quyền nhạy cảm chỉ nên cấp cho quản trị viên vận hành hệ thống.

## Yêu cầu coding agent cấu hình lưu trữ hoặc thêm tệp đính kèm

Bạn có thể thao tác trực tiếp ngay trên trang. Nếu muốn quản lý cấu hình lưu trữ cùng với bản triển khai, bạn có thể yêu cầu coding agent chỉnh sửa `config.yml`:

```prompt
Thêm một ổ đĩa Alibaba Cloud OSS làm ổ lưu trữ mặc định trong config.yml (dùng thông tin xác thực mẫu và vùng oss-cn-hangzhou), nâng giới hạn mỗi tệp lên 50 MB, đồng thời giữ lại ổ đĩa local hiện có để các tệp cũ vẫn truy cập bình thường.
```

```prompt
Thêm tính năng tải lên, liệt kê và xem trước trên trình duyệt cho tệp đính kèm riêng tư ở trang chi tiết Hợp đồng, lưu vào thư mục contracts/ trên ổ đĩa mặc định và chỉ cho phép tải xuống đối với những thành viên có quyền xem hợp đồng đó.
```

## Tài liệu liên quan

- Phân quyền và dấu vết kiểm toán: [Vai trò và phân quyền](roles-and-permissions.md) · [Nhật ký kiểm toán](audit-logs.md)
- Triển khai cụm và cấu hình: [Triển khai cụm](../operations/cluster/overview.md) · [Cấu hình ứng dụng](../operations/configuration.md)
- Tài liệu dành cho nhà phát triển: [Phát triển › Lưu trữ tệp](../../develop/app/server/file-storage.md)
