---
title: Sao lưu & cảnh báo
metaDescription: "Bảo vệ dữ liệu và độ tin cậy trên NocoBase Multi-tenant Platform: sao lưu nền tảng và khôi phục ngoại tuyến, sao lưu khách thuê tự động kèm đồng bộ ngược từ remote node, công cụ sao lưu cơ sở dữ liệu, ghi nhận sao lưu bên ngoài, cùng hệ thống cảnh báo gom nhóm theo nguyên nhân gốc và chế độ tạm tắt tiếng."
minimumEdition: enterprise
---

Đội ngũ vận hành bảo vệ độ bền dữ liệu và sức khỏe dịch vụ thông qua cơ chế **sao lưu hai lớp** và **cảnh báo gom nhóm theo nguyên nhân gốc**. Mọi lịch sao lưu định kỳ đều chạy theo **múi giờ nền tảng** thiết lập tại **System settings › Basic info**.

## Sao lưu hai lớp và khôi phục

Sao lưu được chia thành hai lớp không chồng chéo: **sao lưu nền tảng** bảo vệ danh sách khách thuê, giấy phép, tài khoản và cấu hình của mặt phẳng điều khiển (không bao gồm gói phiên bản và dữ liệu nghiệp vụ của khách hàng); **sao lưu khách thuê** bảo vệ cơ sở dữ liệu và các tệp tải lên của từng khách thuê được nền tảng lưu trữ.

### Sao lưu nền tảng

- Liệt kê các ổ lưu trữ sao lưu riêng tư được phép dưới khóa `platformBackup.disks` trong `config.yml` (tham chiếu từ `drive.disks`), sau đó bật **Daily automatic platform backup** trong **System settings › Backup** cùng khung giờ thấp điểm, thời gian lưu giữ (`1–365` ngày) và ổ lưu trữ; bạn có thể kích hoạt **Back up now** hoặc tải bản lưu bất cứ lúc nào.
- **Phát hiện bản sao lưu bị gián đoạn**: Quá trình sao lưu đang chạy sẽ gửi tín hiệu heartbeat mỗi phút; nếu sự cố khiến tiến trình bị ngắt quá 30 phút, nền tảng sẽ đánh dấu bản sao lưu bị gián đoạn, giải phóng khóa và phát cảnh báo để bạn thử chạy lại ngay.
- **Khôi phục ngoại tuyến**: Để khôi phục nền tảng, hãy dừng toàn bộ tiến trình nền tảng rồi làm theo hướng dẫn **Offline CLI restore** trên trang để kiểm tra và khôi phục trước khi khởi động lại.

### Sao lưu khách thuê và công cụ sao lưu

| Loại khách thuê | Cơ chế sao lưu | Lưu ý vận hành |
| --- | --- | --- |
| **Khách thuê được nền tảng sao lưu** (SQLite, PostgreSQL, KingbaseES hoặc MySQL trên local hoặc remote node) | Tự động sao lưu hằng ngày lúc `03:00` (lưu giữ 30 ngày), cộng thêm tự động sao lưu trước khi nâng cấp, trước khi khôi phục và tự khôi phục nếu nâng cấp thất bại | Cần cài đủ công cụ CLI cơ sở dữ liệu tương ứng trên node (xem bên dưới); bản sao lưu trên remote node mặc định đồng bộ ngược về bộ lưu trữ nền tảng để tải về hoặc khôi phục ngoại tuyến; tùy chỉnh lịch, thời gian lưu giữ (`1–365` ngày), **Back up now** hoặc **Restore** (luôn tạo bản sao lưu an toàn trước) trong **Backup & restore** |
| **Khách thuê dùng cơ sở dữ liệu ngoài khác** (SQL Server, Oracle, Dameng, OceanBase, v.v.) | Nền tảng không tự sao lưu và không tự khôi phục khi nâng cấp thất bại | Chủ động sao lưu ở phía cơ sở dữ liệu và **ghi nhận bản sao lưu bên ngoài** trước khi nâng cấp |
| **Khách thuê triển khai riêng tư** | Do khách hàng tự quản lý trên máy chủ của họ | Không lưu trên nền tảng |

Khi một deployment node (local hoặc remote) lưu trữ các khách thuê dùng PostgreSQL, KingbaseES hoặc MySQL, hãy cài công cụ CLI tương ứng trên node đó (nếu thiếu, hệ thống sẽ đánh dấu cảnh báo ngay trong bảng **Deployment nodes**):
- **PostgreSQL / KingbaseES**: `pg_dump`, `pg_restore`, `psql`
- **MySQL**: `mysqldump`, `mysql`

<span id="record-external-backups"></span>
### Ghi nhận bản sao lưu bên ngoài

Với các khách thuê được host nhưng sử dụng cơ sở dữ liệu ngoài khác (như SQL Server, Oracle, Dameng hoặc OceanBase), sau khi hoàn tất sao lưu ở phía ngoài, hãy mở **Backup & restore** và nhấn **Record external backup** kèm mốc thời gian cùng ghi chú (được ghi vào Activity log). Nếu thiếu bản ghi sao lưu kể từ lần nâng cấp gần nhất, hệ thống sẽ cảnh báo trên trang và trong bước kiểm tra trước khi nâng cấp.

## Cảnh báo gom nhóm theo nguyên nhân gốc và tạm tắt tiếng

Nền tảng kiểm tra node, thực thể, tài nguyên, trạng thái đồng bộ giấy phép và sao lưu mỗi phút một lần, rồi tổng hợp các vấn đề tại **Operations monitor › Alerts**. Các dấu hiệu liên quan được tự động gom theo **nguyên nhân gốc** — một node bị mất kết nối chỉ tạo ra một sự cố gom nhóm duy nhất thay vì gửi hàng chục cảnh báo trùng lặp cho từng khách thuê:

![Trang Operations monitor › Alerts hiển thị tóm tắt gom nhóm theo nguyên nhân gốc và danh sách cảnh báo chi tiết bên trái, cùng người nhận, leo thang xử lý, ngưỡng mặc định và các khoảng tạm tắt tiếng bên phải](https://static-docs.nocobase.com/v3/manual/platform/multi-tenant-alerts.webp)

### Quy tắc cảnh báo cốt lõi và ngưỡng mặc định

| Nhóm | Hạng mục cảnh báo | Ngưỡng kích hoạt mặc định |
| --- | --- | --- |
| **Khách thuê & thực thể** | Thực thể ngoại tuyến / Nâng cấp thất bại / Giấy phép chưa đồng bộ | Ngoại tuyến > 5 phút / Tức thì / Chưa đồng bộ > 7 ngày |
| **Deployment node** | Mất kết nối điều khiển / Node không khả dụng / Chạm ngưỡng tài nguyên | CPU > 85% (nghiêm trọng 95%), bộ nhớ > 90% (nghiêm trọng 95%) trong 5 phút; đĩa > 85% hoặc dự báo đầy trong vòng 14 ngày (nghiêm trọng 95%) |
| **Lưu trữ & sao lưu** | CSDL khách thuê quá lớn / Đĩa nền tảng sắp hết / Sự cố sao lưu nền tảng | Một CSDL khách thuê > 20 GB; dung lượng trống nền tảng < 15% (nghiêm trọng 5%); sao lưu bị gián đoạn > 30 phút hoặc > 2 ngày chưa có bản sao lưu thành công |

- **Người nhận, leo thang xử lý và tạm tắt tiếng**: Nhấn **Edit** ở bên phải để chọn người nhận thông báo (trong ứng dụng + email), tùy chỉnh ngưỡng và bật **leo thang xử lý** (nhắc lại tới người phụ trách cấp cao hơn khi cảnh báo nghiêm trọng chưa được xử lý sau 30 phút). Bên cạnh cơ chế tự tắt tiếng khi bảo trì, bạn có thể tạo khoảng tạm tắt tiếng thủ công `1 / 4 / 24` giờ theo phạm vi toàn nền tảng, một node hoặc một khách thuê cụ thể. Nội dung cảnh báo có thể tùy chỉnh tại **System settings › Notifications**.
- **Khi bộ kiểm tra cảnh báo ngừng hoạt động**: Nếu tiến trình kiểm tra cảnh báo dừng quá 5 phút, một biểu ngữ cảnh báo đỏ sẽ xuất hiện trên trang Overview và Operations monitor đối với quản trị viên; hãy kiểm tra nhật ký nền tảng và kết hợp giám sát từ bên ngoài qua `/main/api/platformHealth` (xem [Triển khai & thiết lập ban đầu](deploy.md#two-health-endpoints-do-not-mix-them)).

## Tài liệu liên quan

- Phân quyền vai trò vận hành cho sao lưu, khôi phục và xử lý cảnh báo: [Bảo mật & phân quyền](security-and-permissions.md)
- Cấu hình giám sát ngoài (`/main/api/platformHealth`) và nâng cấp nền tảng: [Triển khai & thiết lập ban đầu](deploy.md)
- Bật chế độ bảo trì node để tạm tắt cảnh báo và xử lý sự cố node từ xa: [Deployment node](nodes.md)
