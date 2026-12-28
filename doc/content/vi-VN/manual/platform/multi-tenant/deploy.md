---
title: Triển khai & thiết lập ban đầu
metaDescription: "Triển khai NocoBase Multi-tenant Platform: hoạch định tài nguyên máy chủ và địa chỉ HTTPS, khởi tạo cấu hình và chạy bằng Docker Compose, hoàn tất giấy phép, thương hiệu và múi giờ, kết nối probe kiểm tra sức khỏe và nâng cấp nền tảng."
minimumEdition: enterprise
---

Trước khi tiếp nhận khách hàng đầu tiên, quản trị viên hệ thống cần hoàn thành ba bước nền tảng: **hoạch định tài nguyên máy chủ sau một địa chỉ HTTPS ổn định**, **triển khai và khởi chạy nền tảng**, và **thiết lập giấy phép, nhận diện thương hiệu white-label cùng múi giờ nền tảng**. [Liên hệ đội ngũ NocoBase](https://www.nocobase.com/contact/) để nhận container image của nền tảng và License Key.

## Hoạch định trước triển khai & khởi chạy lần đầu

Chuẩn bị một máy chủ Linux có sẵn Docker và Docker Compose (với môi trường cài đặt ngoại tuyến, nạp image bằng lệnh `docker load -i <image-archive>`), đồng thời chốt trước hai điều kiện tiên quyết:

- **Chốt địa chỉ HTTPS công khai ổn định**: Callback SSO của khách thuê, định tuyến và đồng bộ giấy phép đều phụ thuộc vào địa chỉ công khai của nền tảng (ví dụ `https://tenants.example.com`). Hãy cấu hình [reverse proxy và HTTPS](../../operations/deployment/reverse-proxy.md) (giữ nguyên đường dẫn đầy đủ, cookie và WebSocket) trước khi tạo khách thuê đầu tiên.
- **Tính toán bộ nhớ theo số lượng khách thuê được host**: Mỗi khách thuê được nền tảng lưu trữ chạy như một thực thể ứng dụng cô lập. Nền tảng dự trữ khoảng **320 MB cho mỗi khách thuê** khi xét duyệt khởi chạy thực thể mới (khách thuê ở trạng thái ngủ sẽ tự thức dậy khi có lưu lượng, vì vậy cần tính theo tổng số khách thuê được host cộng thêm phần dự phòng cho nền tảng, hệ điều hành và cơ sở dữ liệu chạy cùng máy). Phân bổ dung lượng đĩa đủ cho gói phiên bản, tệp của khách thuê và 30 ngày sao lưu hằng ngày theo mặc định.

  | Số khách thuê được host | Bộ nhớ dự trữ ước tính cho khách thuê |
  | --- | --- |
  | 10 | ~3,2 GB |
  | 50 | ~16 GB |
  | 100 | ~32 GB |

Làm theo hướng dẫn [Triển khai bằng Docker](../../operations/deployment/docker.md) cùng ghi chú trong gói bàn giao để khởi tạo cấu hình với Docker Compose (luôn sao lưu các khóa chính trong `config.yml` cùng với cơ sở dữ liệu) và khởi động nền tảng. Sau khi đăng nhập, mở **Operations monitor › Deployment nodes** để xác nhận node tích hợp `Local Host` đang ở trạng thái **Running** (trình duyệt truy cập vào khách thuê thông qua tên miền nền tảng mà không cần mở thêm cổng phụ).

## Thiết lập ban đầu

Mở **System settings** để cấu hình các mục **Basic info**, **Login & security**, **Notifications**, **Backup**, **AI & models**, **API keys**, **License** và **More settings**:

![Trang System settings › Basic info của Multi-tenant Platform hiển thị đồng bộ URL nền tảng, tên/logo/màu thương hiệu white-label, thông tin liên hệ hỗ trợ và múi giờ nền tảng](https://static-docs.nocobase.com/v3/manual/platform/multi-tenant-settings.webp)

Hoàn tất bốn bước kiểm tra sau trước khi mở tài khoản cho khách hàng:

1. **Kích hoạt License Key** (thẻ **License**): Nhập License Key được cấp và xác nhận trạng thái đã kích hoạt.
2. **Cấu hình thương hiệu white-label & email hỗ trợ** (thẻ **Basic info**): Đặt tên đầy đủ, tên viết tắt, logo (tải ảnh lên hoặc dùng ký hiệu ngắn) và màu nhấn của nền tảng — thông tin này sẽ hiển thị đồng bộ trên giao diện quản trị, tiêu đề trình duyệt và màn hình "Sign in with platform account" của từng khách thuê. Nhập **email hỗ trợ** để bật cảnh báo tự động khi giấy phép sắp hết hạn.
3. **Thiết lập múi giờ nền tảng** (thẻ **Basic info**): Ngày hết hạn giấy phép, thời hạn khách thuê thử nghiệm, lời nhắc gia hạn, bản tin tóm tắt hằng ngày và toàn bộ lịch sao lưu tự động đều chạy theo múi giờ nền tảng. Hãy đặt theo múi giờ vận hành của doanh nghiệp bạn (ví dụ `Asia/Ho_Chi_Minh` hoặc `Asia/Shanghai`) để tác vụ sao lưu ban đêm không rơi vào giờ cao điểm.
4. **Đồng bộ URL nền tảng**: Nếu địa chỉ công khai của nền tảng thay đổi, mục Basic info sẽ tự động phát hiện các khách thuê còn tham chiếu địa chỉ cũ và cung cấp nút **Update all** để sửa đồng loạt callback SSO.

## Probe kiểm tra sức khỏe bên ngoài và nâng cấp nền tảng

<span id="two-health-endpoints-do-not-mix-them"></span>
### Hai endpoint kiểm tra sức khỏe (không dùng lẫn lộn)

Cả hai endpoint đều không yêu cầu đăng nhập và trả về `200` khi ổn định hoặc `503` khi gặp sự cố:

- **Liveness probe** (`/main/api/healthz`): Chỉ kiểm tra tiến trình còn sống mà không truy vấn các thành phần phụ thuộc — gắn endpoint này vào Docker hoặc trình quản lý tiến trình để tự động khởi động lại khi cần.
- **Kiểm tra sức khỏe nền tảng** (`/main/api/platformHealth`): Kiểm tra kết nối cơ sở dữ liệu, khả năng ghi vào bộ lưu trữ và xác nhận tiến trình kiểm tra cảnh báo đã chạy trong vòng 5 phút gần nhất — gắn endpoint này vào hệ thống giám sát cloud hoặc uptime probe để **cảnh báo cho đội SRE** (tuyệt đối không dùng làm probe khởi động lại container).

### Nâng cấp Multi-tenant Platform

1. Chạy một bản sao lưu nền tảng mới nhất và sao lưu thư mục `storage/` cùng tệp `config.yml` trong thư mục triển khai.
2. Cập nhật thẻ phiên bản image của nền tảng trong `docker-compose.yml` rồi chạy `docker compose -p multi-tenant up -d --wait --wait-timeout 180` (migration cơ sở dữ liệu nền tảng sẽ tự động chạy khi khởi động).
3. Với các remote node, lần lượt chuyển từng node sang chế độ bảo trì, cập nhật `nocobase-daemon`, rồi thoát chế độ bảo trì (xem [Deployment node](nodes.md#maintain-remote-nodes)).

> Nâng cấp nền tảng **không bao giờ** tự động nâng cấp ứng dụng khách thuê của khách hàng; hãy lên lịch nâng cấp khách thuê theo từng đợt trong [Phát hành & nâng cấp](releases.md).

## Bước tiếp theo

- Chuyển đổi ứng dụng Enterprise thành ứng dụng cho khách thuê và đóng gói bản phát hành: [Phát triển ứng dụng tenant](tenant-app.md)
- Kết nối và quản lý các node triển khai cục bộ hoặc từ xa để chạy phiên bản khách thuê: [Deployment node](nodes.md)
- Thiết lập sao lưu định kỳ và cảnh báo gom nhóm theo nguyên nhân gốc: [Sao lưu & cảnh báo](backups-and-alerts.md)
