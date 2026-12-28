---
title: Cấu hình reverse proxy và HTTPS
metaDescription: Cấu hình public origin, xử lý HTTPS trên Nginx và chuyển tiếp WebSocket cho các bản triển khai production của NocoBase 3, xử lý proxy nhiều tầng và khắc phục lỗi 403/426/404.
---

Khi mở ứng dụng cho truy cập công khai hoặc sử dụng trong toàn đội ngũ ở môi trường production, hãy đặt Nginx, Caddy hoặc load balancer đám mây phía trước NocoBase 3 để xử lý định tuyến tên miền và HTTPS. Cấu hình này áp dụng cho cả triển khai bằng [Docker](docker.md) lẫn [PM2](pm2.md).

## URL truy cập và ba thiết lập phải khớp nhau

Giả sử người dùng mở `https://apps.example.com/main/` (nếu dùng cổng không chuẩn như `:8443`, hãy ghi nhất quán ở mọi nơi), và Nginx cục bộ chuyển tiếp yêu cầu tới cổng `13000`. Ba thiết lập sau phải khớp với nhau:

| Thiết lập | Ví dụ | Mục đích |
| --- | --- | --- |
| `app.publicOrigin` (`config.yml`) hoặc `APP_PUBLIC_ORIGIN` | `https://apps.example.com` | Scheme, host và cổng không mặc định nhìn từ trình duyệt (bỏ `:443` với HTTPS chuẩn); dùng cho callback, chuyển hướng và kiểm tra origin |
| `APP_BASE_PATH` | `/main` | Đường dẫn mount của ứng dụng (mặc định `/main`); các trang, API và WebSocket nằm tại `/main/`, `/main/api/…` và `/main/ws` |
| Proxy upstream | `http://127.0.0.1:13000` | Địa chỉ upstream mà proxy có thể kết nối tới (dùng tên service như `http://app:13000` khi dùng chung mạng Docker) |

- **Docker**: Đặt `APP_PUBLIC_ORIGIN` và `APP_BASE_PATH` trong mục `environment` của `docker-compose.yml`, giới hạn `ports` về `127.0.0.1:13000:13000` khi Nginx chạy trên cùng máy chủ, rồi tạo lại container.
- **PM2**: Truyền `--origin https://apps.example.com --base-path /main --host 127.0.0.1 --port 13000` khi cài đặt, hoặc cập nhật `app.env` trong thư mục cài đặt rồi khởi động lại PM2.

## Mẫu cấu hình Nginx cho HTTPS và WebSocket

Trỏ tên miền về máy chủ, chuẩn bị chứng chỉ TLS và thêm cấu hình sau vào tệp site của Nginx (chỉ cần khai báo khối `map` một lần trong ngữ cảnh `http` nếu dùng chung cho nhiều site):

```nginx
map $http_upgrade $connection_upgrade {
    default upgrade;
    ''      close;
}

server {
    listen 443 ssl;
    server_name apps.example.com;

    ssl_certificate     /etc/nginx/tls/apps.example.com.fullchain.pem;
    ssl_certificate_key /etc/nginx/tls/apps.example.com.key;

    # Đặt bằng hoặc lớn hơn maxFileSizeMb của ổ đĩa (mặc định 20 MB) để hỗ trợ tải tệp lên
    client_max_body_size 50m;

    location /main/ {
        proxy_pass http://127.0.0.1:13000;
        proxy_http_version 1.1;

        proxy_set_header Host $http_host;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection $connection_upgrade;
        proxy_read_timeout 300s;
    }
}
```

Những chi tiết quan trọng giúp tránh các lỗi thường gặp:

- **Không thêm dấu `/` ở cuối `proxy_pass`** (`http://127.0.0.1:13000`), để backend vẫn nhận đủ `/main/api/…` và `/main/ws`. Khi đổi đường dẫn mount sang `/crm`, hãy cập nhật đồng thời cả `APP_BASE_PATH` lẫn `location /crm/`.
- **Giữ nguyên host, cổng và scheme**: `$http_host` giữ lại các cổng không mặc định còn `$scheme` chuyển tiếp giao thức HTTPS, đảm bảo callback đăng nhập và kiểm tra WebSocket origin khớp với trình duyệt.
- **Đồng bộ giới hạn kích thước tệp tải lên**: Đặt `client_max_body_size` bằng hoặc lớn hơn thiết lập `maxFileSizeMb` trong [Lưu trữ tệp](../../foundation/file-storage.md) để Nginx không chặn các tệp dung lượng lớn.

Kiểm tra cấu hình và nạp lại Nginx:

```bash
nginx -t && nginx -s reload
```

## Proxy nhiều tầng và load balancer

Khi load balancer đám mây (ALB / SLB) hoặc Kubernetes Ingress xử lý HTTPS ở lớp ngoài rồi chuyển tiếp qua HTTP tới Nginx ở lớp trong:

- **Lớp biên ngoài**: Xử lý HTTPS, chuyển tiếp trang, API và WebSocket theo tiền tố đường dẫn, ghi đè mọi header `X-Forwarded-Proto` do client gửi lên bằng scheme thực tế và đặt thời gian chờ nhàn rỗi (idle timeout) lớn hơn chu kỳ heartbeat.
- **Nginx lớp trong**: Vì `$scheme` ở lớp trong là `http`, hãy chuyển tiếp lại header do proxy tin cậy ở lớp ngoài thiết lập (đồng thời giới hạn quyền truy cập cổng lớp trong chỉ cho proxy đó):

```nginx
proxy_set_header X-Forwarded-Proto $http_x_forwarded_proto;
```

Trong mô hình nhiều ứng dụng, hãy chuyển tiếp thêm đường dẫn mount của từng ứng dụng con; xem [Đa ứng dụng](../../platform/multi-app.md).

## Kiểm tra và xử lý sự cố

1. **Kiểm tra health check**: Gọi thử cả `http://127.0.0.1:13000/main/api/healthz` nội bộ lẫn `https://apps.example.com/main/api/healthz` từ bên ngoài; cả hai đều phải trả về JSON chứa `"ok": true`.
2. **Đăng nhập và tải lại trang**: Đăng nhập qua tên miền công khai, tải lại trang và kiểm tra trong tab **Network** của DevTools để chắc chắn các yêu cầu API đi đúng cùng origin, đúng đường dẫn gốc và phiên đăng nhập vẫn được giữ nguyên.
3. **Nâng cấp kết nối WebSocket**: Trong **Network → WS**, kiểm tra `wss://apps.example.com/main/ws` hoàn tất với mã `101 Switching Protocols` (thử đồng bộ thời gian thực trên hai tab, ví dụ đánh dấu đã đọc một thông báo trong hộp thư).

| Hiện tượng | Cách khắc phục |
| --- | --- |
| WebSocket trả về `403` (`WebSocket origin is not allowed`) | Đối chiếu `X-Forwarded-Proto` và `Host` với header `Origin` của trình duyệt; dùng `$http_host` cho cổng khác 443 và `$http_x_forwarded_proto` trên proxy lớp trong |
| WebSocket trả về `426` | Kiểm tra lại `proxy_http_version 1.1` cùng hai header `Upgrade` và `Connection` ở khối `location` tương ứng (lưu ý: yêu cầu HTTP GET thông thường tới `/main/ws` vốn trả về 426; hãy kiểm tra đúng yêu cầu WS của trình duyệt) |
| Bị chuyển hướng sang host nội bộ hoặc mất phiên khi tải lại trang | Đảm bảo `app.publicOrigin` / `APP_PUBLIC_ORIGIN` và `APP_BASE_PATH` khớp với URL trình duyệt, và xác minh HTTPS khớp với cờ cookie |
| Trang tải được nhưng API hoặc tài nguyên tĩnh trả về `404` | Kiểm tra xem proxy có cắt mất hoặc nhân đôi `/main` hay không—đặc biệt là dấu `/` thừa ở cuối `proxy_pass` |
| Tải tệp lên bị lỗi `413` | Tăng `client_max_body_size` trên mọi tầng proxy đồng bộ với `maxFileSizeMb` của ổ đĩa |
| WebSocket bị ngắt kết nối định kỳ | Tăng thời gian chờ đọc/nhàn rỗi của proxy (`proxy_read_timeout`) trên toàn bộ các tầng |

## Tài liệu liên quan

- Tổng quan triển khai: [Tổng quan triển khai production](overview.md)
- Hướng dẫn triển khai: [Triển khai bằng Docker](docker.md) và [Triển khai bằng PM2 (app-installer)](pm2.md)
- Điều chỉnh `app.publicOrigin` và kiểm tra cấu hình: [Cấu hình ứng dụng](../configuration.md)
- Điều chỉnh giới hạn kích thước tệp tải lên: [Lưu trữ tệp](../../foundation/file-storage.md)
