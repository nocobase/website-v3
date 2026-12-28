---
title: Cơ sở dữ liệu
metaDescription: "Tìm hiểu 8 hệ quản trị cơ sở dữ liệu được NocoBase hỗ trợ, cách kết nối nhiều cơ sở dữ liệu và cơ sở dữ liệu ngoài sẵn có, cơ chế migration có phiên bản cho lược đồ và cách kiểm tra bảng chỉ đọc trong System settings."
---

NocoBase giúp ứng dụng của bạn không bị trói buộc vào một nhà cung cấp cơ sở dữ liệu nào: nền tảng hỗ trợ chính thức 8 hệ quản trị cơ sở dữ liệu mã nguồn mở và thương mại, cho phép một ứng dụng kết nối đồng thời nhiều cơ sở dữ liệu hoặc nối thẳng vào cơ sở dữ liệu ERP/CRM sẵn có mà không làm thay đổi lược đồ của chúng, quản lý tiến hóa lược đồ bằng các migration có phiên bản trong mã nguồn, và đi kèm trình khám phá lược đồ chỉ đọc để kiểm chứng và xử lý sự cố.

## Các cơ sở dữ liệu và chế độ kết nối được hỗ trợ

Môi trường phát triển cục bộ chạy ngay trên SQLite; khi muốn chuyển sang cơ sở dữ liệu khác, bạn chỉ cần nói với coding agent:

- **Mã nguồn mở (5)**: SQLite, PostgreSQL, MySQL / MariaDB, SQL Server và Oracle.
- **Thương mại (3, từ bản Pro+)**: Dameng, KingbaseES và OceanBase.

Một ứng dụng có thể kết nối đồng thời nhiều cơ sở dữ liệu, mỗi kết nối chọn một trong hai chế độ sở hữu lược đồ:

| Chế độ | Bên duy trì lược đồ | Tình huống sử dụng điển hình |
| --- | --- | --- |
| **Managed** (`managed`) | Chính ứng dụng này thông qua migration và seed có phiên bản | Cơ sở dữ liệu chính của ứng dụng hoặc cơ sở dữ liệu phân tích riêng |
| **External** (`external`) | Hệ thống ERP, CRM hoặc hệ thống nguồn có sẵn | Kết nối tới cơ sở dữ liệu hiện hữu và bỏ qua toàn bộ migration cùng DDL |

**External** chỉ xác định quyền sở hữu lược đồ, không đồng nghĩa dữ liệu chỉ được đọc; code nghiệp vụ có thể đọc hay ghi bản ghi hay không vẫn phụ thuộc vào quyền tài khoản cơ sở dữ liệu và phân quyền của ứng dụng.

## Quản lý cơ sở dữ liệu cùng coding agent

Việc tạo bảng, chỉnh sửa cột và lập chỉ mục đều được lưu dưới dạng migration có phiên bản ngay trong kho mã nguồn — được duyệt qua Git, kiểm thử và triển khai mạch lạc thay vì sửa trực tiếp trên trình duyệt. Quá trình chạy migration có **khóa migration** (mỗi thời điểm chỉ một tiến trình chạy) và **xác minh checksum** (tự động từ chối nếu lịch sử bị sửa đổi). Bạn cũng có thể đóng gói các cơ sở dữ liệu `managed` cùng tệp đính kèm thành một **gói sao lưu xác thực SHA-256** duy nhất — khi khôi phục, hệ thống luôn chụp trạng thái hiện tại trước, từ chối gói không tương thích và tự động rollback nếu gặp lỗi:

```prompt
Thiết kế hai bảng Hợp đồng và Thanh toán: Hợp đồng có mã hợp đồng duy nhất, khách hàng, tổng giá trị, ngày ký và trạng thái. Bảng Thanh toán tham chiếu tới Hợp đồng, chặn xóa hợp đồng khi đã có bản ghi thanh toán, và thêm chỉ mục trên cặp cột hợp đồng + ngày thanh toán. Viết và chạy migration.
```

```prompt
Kết nối một cơ sở dữ liệu khách hàng PostgreSQL chỉ đọc từ bên ngoài có tên externalCrm. Không chạy bất kỳ migration hay lệnh DDL nào lên cơ sở dữ liệu này, và nạp các tham số kết nối thông qua một tiền tố biến môi trường riêng.
```

## Kiểm tra lược đồ chỉ đọc trong System settings

Mở **System settings › Database** (`/main/settings/database-explorer`), chọn một kết nối và một bảng, rồi chuyển qua lại giữa **Logical definition** và **Physical structure** để kiểm chứng mô hình dữ liệu hoặc rà soát lược đồ trên môi trường production (nhấn **Refresh** sau khi chạy migration hoặc khi hệ thống nguồn có thay đổi để nạp lại siêu dữ liệu mà không cần khởi động lại):

- **Logical definition (mặc định)**: Hiển thị mô hình mà NocoBase đã phân tích — tên bảng logic và vật lý, kiểu trường cùng thuộc tính (khóa chính, độ dài, độ chính xác, giá trị mặc định, duy nhất, enum), quan hệ, chỉ mục logic và câu lệnh SQL của view.

![Chế độ xem Logical definition cho bảng orders hiển thị khóa chính, ràng buộc duy nhất, giá trị mặc định và kiểu trường](https://static-docs.nocobase.com/v3/manual/start/first-feature-db-v2.webp)

- **Physical structure (theo yêu cầu)**: Truy vấn trực tiếp cơ sở dữ liệu nền khi bạn chuyển tab để hiển thị **cột vật lý** thực tế, **khóa ngoại** (kèm quy tắc `ON DELETE` / `ON UPDATE`), **chỉ mục vật lý** và các ràng buộc.

![Chế độ xem Physical structure cho bảng orders hiển thị các cột gốc, chỉ mục và ràng buộc](https://static-docs.nocobase.com/v3/manual/foundation/database-physical-v2.webp)

## Ranh giới bảo mật và phân quyền

- **Chỉ trả về siêu dữ liệu đã lọc sạch**: Các API chỉ trả về tên kết nối, hệ quản trị (dialect), chế độ sở hữu và lược đồ — không bao giờ lộ host, cổng, thông tin xác thực, đường dẫn SQLite, chứng chỉ TLS hay tham số connection pool. Thao tác liệt kê kết nối không tự kết nối vào cơ sở dữ liệu, nên một cơ sở dữ liệu ngoài đang mất kết nối sẽ không làm kẹt việc kiểm tra các kết nối khác.
- **Tuyệt đối chỉ đọc**: Không tồn tại endpoint nào cho phép ghi dữ liệu, chạy migration hay truy vấn bản ghi. Kết nối ngoài chỉ đọc siêu dữ liệu danh mục và không bao giờ tạo bảng trên cơ sở dữ liệu ngoài.
- **Tách biệt quyền**: [Vai trò và phân quyền](roles-and-permissions.md) tách riêng quyền **Database** (truy cập trang) và **Database explorer › View** (`databaseExplorer`); xem trên trình duyệt cần đủ cả hai quyền, trong khi [API keys](api-keys.md) giới hạn phạm vi chỉ cần quyền View.

## Tài liệu liên quan

- Cấp quyền truy cập trang và quyền xem trình khám phá cơ sở dữ liệu: [Vai trò và phân quyền](roles-and-permissions.md)
- Quản lý các lớp cấu hình kết nối `config.yml` và biến môi trường cơ sở dữ liệu: [Cấu hình ứng dụng](../operations/configuration.md)
- Cấu hình nhiều cơ sở dữ liệu: [Phát triển › Kết nối cơ sở dữ liệu và dialect](../../develop/app/database/connections-and-dialects.md), [Kết nối cơ sở dữ liệu ngoài](../../develop/app/database/external-databases.md)
- Migration và seed có phiên bản: [Phát triển › Migration cơ sở dữ liệu](../../develop/app/database/migrations.md)
