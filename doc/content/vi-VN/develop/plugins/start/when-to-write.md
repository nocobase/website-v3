---
title: Khi nào nên viết plugin
metaDescription: "Xác định khi nào nên tách một tính năng NocoBase 3 thành plugin để tái sử dụng giữa nhiều ứng dụng hoặc tổ chức theo mô-đun trong một ứng dụng, và tìm hiểu cách phát triển plugin cục bộ ngay trong workspace của App."
---

Trong NocoBase 3, một plugin đóng gói một tính năng thành mô-đun độc lập để ứng dụng (App) tích hợp theo nhu cầu. Có hai lý do chính để viết plugin: **tái sử dụng mã nguồn** giữa nhiều ứng dụng và **tổ chức mã theo mô-đun** trong cùng một ứng dụng. Chỉ cần một trong hai lý do này là đủ để cân nhắc xây dựng plugin.

## 1. Tái sử dụng mã nguồn

Khi nhiều ứng dụng dùng chung một năng lực, hãy tách phần dùng chung đó thành plugin thay vì sao chép mã nguồn qua lại giữa các kho lưu trữ.

Ví dụ, nếu nhiều ứng dụng nghiệp vụ cùng tích hợp một nhà cung cấp SMS, bạn có thể đóng gói phần gửi tin nhắn, cấu hình nhà cung cấp và xử lý lỗi vào trong một plugin duy nhất. Mỗi ứng dụng sẽ tự quyết định thời điểm kích hoạt thông báo (đơn hàng, phê duyệt, cảnh báo) trong khi cùng dùng chung một bản cài đặt được duy trì tập trung.

Việc sửa lỗi và bổ sung tính năng được quản lý tập trung tại plugin, còn các ứng dụng chủ động nâng cấp theo lịch trình riêng. Plugin cung cấp các giao diện công khai ổn định, trong khi mỗi ứng dụng tự sở hữu phần kết nối nghiệp vụ và cấu hình của mình.

Trước khi xây dựng plugin mới, hãy kiểm tra xem đã có plugin tích hợp sẵn hoặc plugin cộng đồng nào đáp ứng năng lực đó chưa (xem [Build và phát hành](../delivery/build-and-publish.md)).

## 2. Tổ chức mã theo mô-đun

Ngay cả khi chỉ có một ứng dụng duy nhất, plugin vẫn giúp phân tách rạch ròi các miền nghiệp vụ ngày càng mở rộng. Việc gom các trang, route, service và migration cơ sở dữ liệu liên quan vào cùng một gói giúp ranh giới rõ ràng hơn, đồng thời đơn giản hóa quyền sở hữu và quá trình nâng cấp.

Ví dụ, một ứng dụng có các phân hệ đơn hàng, tồn kho và báo cáo có thể tổ chức từng miền nghiệp vụ trong thư mục `packages/`:

```text
my-app/
├── client/                        # Bố cục giao diện và điểm vào phía client của ứng dụng
├── server/                        # Kết nối server và điểm vào phía server của ứng dụng
├── packages/
│   ├── app-plugin-orders/         # Mô-đun đơn hàng
│   ├── app-plugin-inventory/      # Mô-đun tồn kho
│   └── app-plugin-reports/        # Mô-đun báo cáo
├── package.json
└── pnpm-workspace.yaml
```

Mỗi plugin tự duy trì phần triển khai, điểm vào công khai, cấu hình và bộ kiểm thử của riêng mình, trong khi ứng dụng quyết định plugin nào được đăng ký và cách kết hợp chúng. Khi các plugin cần phối hợp với nhau (ví dụ, báo cáo cần đọc dữ liệu đơn hàng), hãy giao tiếp thông qua các `ServiceToken` được export hoặc các HTTP endpoint đã được mô tả tài liệu thay vì import trực tiếp các tệp mã nguồn nội bộ.

## Phát triển plugin ngay trong ứng dụng

Hãy bắt đầu bằng việc tạo và cài đặt một ứng dụng (xem [Tạo và khởi chạy ứng dụng](../../../manual/start/create-and-start.md)). Ứng dụng hỗ trợ sẵn pnpm workspace: các plugin cục bộ nằm trong thư mục `packages/`, liên kết qua `workspace:*`, và có thể phát triển, kiểm thử cũng như build cùng ứng dụng mà không cần tải mã nguồn framework NocoBase.

**Một plugin cục bộ có thể chỉ phục vụ riêng cho ứng dụng hiện tại mà không cần phát hành lên npm.** Chỉ phát hành plugin khi nhiều kho lưu trữ cần quản lý phiên bản và phân phối độc lập. Phạm vi của một plugin tương ứng với tính năng nó đảm nhận: plugin có thể chỉ cung cấp một lệnh CLI hoặc vài thành phần giao diện tái sử dụng, hoặc kết hợp đầy đủ các trang client, API server, tác vụ nền và migration cơ sở dữ liệu.

## Chọn cấu trúc phù hợp

Plugin chỉ là một trong nhiều công cụ tổ chức mã nguồn. Những trang và luồng xử lý đơn giản đặc thù cho một ứng dụng nên đặt trực tiếp trong ứng dụng; các hàm tiện ích thuần túy hoặc kiểu dữ liệu dùng chung phù hợp làm mô-đun thông thường hoặc gói tiện ích dùng chung. Hãy chọn plugin khi bạn cần một năng lực khép kín, bật theo nhu cầu, có ranh giới runtime rõ ràng hoặc cần tái sử dụng giữa nhiều ứng dụng.

- Tiếp theo, hãy thực hành theo [Viết plugin đầu tiên của bạn](first-plugin.md) để khởi tạo khung plugin và đi trọn quy trình từ API route, trang giao diện, menu, kiểm thử cho đến đăng ký vào ứng dụng.
- Sau khi chạy thành công plugin đầu tiên, hãy xem [Cấu trúc plugin](plugin-structure.md) để nắm đầy đủ bố cục thư mục, ánh xạ năng lực, quy tắc phụ thuộc và ranh giới build.
- Khi đã sẵn sàng chia sẻ và quản lý phiên bản giữa nhiều ứng dụng, hãy đọc [Build và phát hành](../delivery/build-and-publish.md).
