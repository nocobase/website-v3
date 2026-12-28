---
title: Deployment node
metaDescription: "Vận hành local node và remote node trên NocoBase Multi-tenant Platform: theo dõi trạng thái node và chế độ bảo trì, quản lý thực thể, di chuyển khách thuê giữa các node, cùng cách gắn, bảo trì và xử lý sự cố remote node."
minimumEdition: enterprise
---

Mọi khách thuê được nền tảng lưu trữ đều chạy trên một **deployment node**. Nền tảng có sẵn node `Local Host`; khi bộ nhớ hoặc dung lượng đĩa dần hạn hẹp, hoặc khi một số khách hàng cần máy chủ riêng, bạn có thể gắn thêm các remote node Linux mà trình duyệt vẫn truy cập qua tên miền thống nhất của nền tảng.

Mở **Operations monitor › Deployment nodes** để xem trạng thái của từng local node và remote node, số thực thể đang chạy, mức sử dụng CPU/bộ nhớ/đĩa trực tiếp và tình trạng sẵn sàng của công cụ sao lưu cơ sở dữ liệu:

![Trang Operations monitor › Deployment nodes hiển thị trạng thái local node, node đang bảo trì và remote node, số lượng thực thể, chỉ số tài nguyên trực tiếp và kiểm tra công cụ sao lưu](https://static-docs.nocobase.com/v3/manual/platform/multi-tenant-nodes.webp)

## Trạng thái node và chế độ bảo trì

- **Bốn trạng thái node**: **Running** (nhận cấp phát khách thuê mới), **Maintenance** (ngừng nhận khách thuê mới mà không làm gián đoạn các khách thuê đang chạy), **Disconnected** (mất kết nối điều khiển từ xa — ứng dụng đang chạy vẫn truy cập được, nhưng không thể triển khai, nâng cấp hay khởi động lại) và **Unavailable** (lối vào không thể truy cập, máy chủ ngoại tuyến hoặc thông tin xác thực đã bị thu hồi — khách thuê bị ảnh hưởng).
- **Chế độ bảo trì & cấu hình node**: Nhấn vào bất kỳ node nào để xem biểu đồ tài nguyên, dung lượng còn lại và top 5 thành phần chiếm đĩa cục bộ nhiều nhất; dùng **Set as default node**, cấu hình **Node variables** (truyền biến môi trường dùng chung như `SMTP_HOST` tới các thực thể trên node đó; cần khởi động lại thực thể để áp dụng), hoặc nhấn **Enter maintenance** trước khi vá lỗi hay cập nhật daemon (mặc định tạm tắt tiếng cảnh báo mà không làm gián đoạn khách thuê đang chạy).

## Quản lý thực thể trên node

Tại **Operations monitor › Instances**, bạn có thể lọc toàn bộ thực thể được host (bao gồm cả thực thể độc lập không thuộc khách thuê) theo node hoặc trạng thái, sắp xếp theo kích thước cơ sở dữ liệu hoặc tệp, và thao tác **Logs** (đã ẩn dữ liệu nhạy cảm, chỉ super admin xem được), **Trends**, **Start / Stop / Restart** hoặc **Resume / Cancel**. Dừng thực thể giúp giải phóng bộ nhớ trên node mà vẫn giữ nguyên toàn bộ dữ liệu.

| Trạng thái thực thể | Ý nghĩa và bước xử lý |
| --- | --- |
| **Running** | Đang chạy hoạt động hoặc tạm ngủ theo nhu cầu (tự động thức dậy khi có lưu lượng) |
| **Stopped** | Đã dừng thủ công hoặc khách thuê bị tắt; nhấn **Start** khi cần chạy lại |
| **Unknown** | Mất kết nối điều khiển tới remote node trong khi lối vào ứng dụng vẫn truy cập được; kiểm tra `nocobase-daemon` và mạng |
| **Offline** | Lỗi ngoài dự kiến, mất tín hiệu heartbeat hoặc node không khả dụng; kiểm tra **Logs** hoặc chi tiết node |

> **Giải phóng chỗ khi thiếu bộ nhớ**: Cơ chế kiểm tra dung lượng cũng dự trữ bộ nhớ cho các thực thể đang ngủ và sẽ từ chối khởi chạy thực thể mới thay vì đẩy khách hàng đang chạy ra ngoài. Khi khởi động hoặc khởi động lại một thực thể từ **Instances** trong lúc thiếu bộ nhớ, hệ thống sẽ mở hộp thoại hướng dẫn dừng các thực thể đang nhàn rỗi và thử lại ngay.

<span id="migrating-tenants-across-nodes"></span>
## Di chuyển khách thuê giữa các node

Khi cần mở rộng quy mô, cho nghỉ hưu máy chủ cũ hoặc khôi phục từ một remote node không thể truy cập, hãy mở trang chi tiết của khách thuê được host và nhấn **Migrate to another node**:

- **Di chuyển trực tuyến (online migration)**: Chọn node đích có cùng kiến trúc, đủ bộ nhớ trống và truy cập được tới cơ sở dữ liệu ngoài của khách thuê. Khách thuê sẽ vào chế độ bảo trì ngắn trong lúc di chuyển; dữ liệu SQLite đi cùng ứng dụng và tệp tin, còn cơ sở dữ liệu ngoài vẫn giữ nguyên vị trí, và bản cũ sẽ tự động được dọn sạch sau khi chuyển mạch (nếu còn bản sao lưu cục bộ chưa đồng bộ trên node nguồn, hãy tải về trước).
- **Di chuyển khôi phục ngoại tuyến (offline recovery migration)**: Khi một remote node không thể liên lạc được nữa, hãy chọn một bản sao lưu hoàn chỉnh đã đồng bộ về bộ lưu trữ nền tảng để khôi phục và chuyển khách thuê sang một node khác đang khỏe mạnh (xác nhận bản cũ đã dừng và sẽ không tự khởi chạy lại; di chuyển ngoại tuyến không hỗ trợ chuyển ngược bằng một cú nhấp).

## Gắn thêm remote node

Khi bộ nhớ hoặc đĩa trên máy chủ đơn lẻ bắt đầu chật, hoặc có khách hàng yêu cầu phần cứng riêng, bạn có thể thêm remote node Linux bất kỳ lúc nào (chuẩn bị máy chủ có Node.js 24+, `curl` và kết nối mạng thông suốt tới nền tảng):

1. **Đăng nhập bằng tên miền công khai của nền tảng** và nhấn **Connect remote node**.
2. Nhập tên node, cổng ứng dụng và **địa chỉ nội bộ / công khai** (khi điền cả hai, nền tảng ưu tiên địa chỉ nội bộ và tự chuyển sang địa chỉ công khai nếu cần) để sinh **lệnh cài đặt dùng một lần có hiệu lực trong 10 phút**.
3. Chạy lệnh cài đặt đó bằng tài khoản người dùng Linux thường trên máy chủ đích để cài và khởi chạy node daemon. Khi trình hướng dẫn xác nhận các probe đều đạt, chọn **Take new tenants now** hoặc **Stay in maintenance** (tiện lợi nếu bạn cần cấu hình thêm tự khởi động).

> [!NOTE] Lưu ý khi dùng remote node
> - Gói phiên bản ứng dụng khách thuê phải khớp hệ điều hành, kiến trúc CPU và phiên bản Node.js của remote node thì mới có thể cấp phát khách thuê lên node đó.
> - Trên production, hãy quản lý node daemon bằng dịch vụ hệ thống (như `systemd`) để tự khởi chạy sau khi khởi động lại máy, và tuyệt đối không xóa thư mục cấu hình hay thư mục dữ liệu khách thuê trên node.
> - Khách thuê chạy trên remote node dùng SQLite, PostgreSQL, KingbaseES hoặc MySQL mặc định vẫn được nền tảng sao lưu tự động và đồng bộ ngược về bộ lưu trữ nền tảng (dùng để tải về hoặc khôi phục ngoại tuyến nếu node gặp sự cố); với các cơ sở dữ liệu ngoài khác, hãy chủ động sao lưu bên ngoài và [ghi nhận bản sao lưu bên ngoài](backups-and-alerts.md#record-external-backups) trước khi nâng cấp.

<span id="maintain-remote-nodes"></span>
## Bảo trì remote node

Dừng hoặc nâng cấp node daemon sẽ làm khởi động lại các khách thuê đang chạy trên node đó — hãy nhấn **Enter maintenance** trước rồi thoát chế độ bảo trì sau khi xong. Từ menu **⋯** trong trang chi tiết node, bạn cũng có thể chạy **Reconnect** (giữ nguyên ID node và các thực thể sau khi đổi IP/cổng hoặc dựng lại máy) hoặc **Revoke credential** (ngắt quyền quản trị ngay lập tức mà không dừng các khách thuê đang chạy).

| Hiện tượng | Cách xử lý |
| --- | --- |
| `This Daemon home belongs to a different Main` | Thư mục đang gắn với một nền tảng khác; hãy đặt một `NOCOBASE_DAEMON_HOME` mới |
| Host ứng dụng không khỏe hoặc kẹt ở trạng thái khởi động | Kiểm tra trạng thái daemon và nhật ký trên máy chủ node; thường do xung đột cổng |
| Node báo **Disconnected** sau khi khởi động lại máy | Chưa cấu hình tự khởi chạy; hãy quản lý node daemon bằng `systemd` hoặc dịch vụ init khác |
| Node báo **Unavailable** hoặc không truy cập được lối vào | Chạy curl `<node-address>/__live` từ máy chủ nền tảng (kỳ vọng `{"status":"ok"}`), kiểm tra tường lửa/proxy rồi nhấn **Re-check** |

## Tài liệu liên quan

- Giám sát trạng thái node, ngưỡng tài nguyên và tự động tắt cảnh báo khi bảo trì: [Sao lưu & cảnh báo](backups-and-alerts.md)
- Khởi tạo, di chuyển và quản lý các phiên bản khách thuê trên những node này: [Quản lý tenant](tenants.md)
- Quy trình nâng cấp nền tảng và các endpoint kiểm tra sức khỏe từ bên ngoài: [Triển khai & thiết lập ban đầu](deploy.md)
