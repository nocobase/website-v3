---
title: Tổng quan
metaDescription: "So sánh ba kiến trúc Multi-portal, Multi-app và Multi-tenant trong NocoBase Enterprise: cổng nghiệp vụ theo vai trò trong một ứng dụng, ứng dụng độc lập dùng chung platform SSO và đa khách thuê với thực thể riêng biệt."
minimumEdition: enterprise
---

Khi tổ chức mở rộng từ một ứng dụng đơn lẻ sang nhiều mảng nghiệp vụ, nhiều đội ngũ kỹ thuật độc lập hoặc cung cấp phần mềm SaaS cho nhiều khách hàng, NocoBase Enterprise cung cấp ba kiến trúc cấp nền tảng — **Multi-portal**, **Multi-app** và **Multi-tenant** — mà bạn có thể áp dụng từng bước hoặc kết hợp với nhau.

## So sánh nhanh

| Kiến trúc | Bài toán giải quyết | Ranh giới cô lập | Phù hợp nhất khi |
| --- | --- | --- | --- |
| **[Multi-portal](multi-portal.md)** | Tách **một ứng dụng** thành nhiều không gian nghiệp vụ với logo và menu riêng | Dùng chung người dùng, vai trò, runtime và chu kỳ phát hành | Một hệ thống phục vụ kho hàng, đơn hàng và tài sản với lối vào phân theo vai trò |
| **[Multi-app](multi-app.md)** | Vận hành **nhiều ứng dụng độc lập** với tài khoản nền tảng, SSO và lưu trữ tập trung | Tách riêng mã nguồn, cơ sở dữ liệu, cấu hình và lịch phát hành | CRM, kho vận và tài chính do các đội ngũ riêng phụ trách, dùng chung đăng nhập một lần giữa các ứng dụng |
| **[Multi-tenant](multi-tenant/overview.md)** | Cấp phát **một thực thể ứng dụng riêng cho từng khách hàng** kèm cấp phép theo phân hệ và vận hành tập trung | Cô lập cơ sở dữ liệu, tệp tin và URL theo từng khách hàng; khung giờ nâng cấp độc lập | Mô hình ISV / SaaS hoặc triển khai cho nhiều công ty thành viên do một đội ngũ vận hành quản lý |

> [!NOTE] Yêu cầu nền tảng độc lập
> Multi-portal và Multi-app được bật trực tiếp ngay trong ứng dụng Enterprise và không cần cài đặt nền tảng đa khách thuê (Multi-tenant Platform). Nền tảng đa khách thuê là một hệ thống quản trị vận hành và bàn giao độc lập, được triển khai riêng để phục vụ nhiều khách hàng độc lập từ cùng một sản phẩm.

## Multi-portal: một ứng dụng, nhiều không gian nghiệp vụ

Một ứng dụng duy nhất có thể chứa nhiều portal — ví dụ như Kho hàng, Đơn hàng và Tài sản. Thành viên vào các không gian được cấp quyền từ **My portals**, mỗi nơi có nhận diện thương hiệu, trang chủ và thanh điều hướng riêng nhưng vẫn dùng chung tài khoản, thông báo và đợt nâng cấp.

::figure architecture-style+architecture-portals | Nhiều cổng nghiệp vụ chạy trong cùng một ứng dụng, dùng chung xác thực và runtime.

Portal tổ chức các lối vào nghiệp vụ trong cùng một ứng dụng; đây **không phải** là ranh giới cô lập ứng dụng hay khách thuê. Quyền truy cập dữ liệu vẫn do vai trò và phạm vi dữ liệu kiểm soát (và một ứng dụng vẫn có thể kết nối tới nhiều cơ sở dữ liệu nếu cần).

## Multi-app: ứng dụng độc lập, đăng nhập thống nhất

Khi các hệ thống nghiệp vụ cần đội ngũ riêng, cơ sở dữ liệu độc lập và nhịp phát hành khác nhau, hãy tách chúng thành các ứng dụng độc lập kết nối với một **Main app**. Main app đảm nhận tài khoản nền tảng, platform SSO, cổng khởi chạy **My Apps**, lưu trữ vận hành tập trung và tích hợp ứng dụng bên ngoài.

::figure architecture-apps | Ứng dụng nền tảng chính và các ứng dụng con nghiệp vụ chạy độc lập, kết nối qua hệ thống định danh thống nhất.

Đăng nhập thống nhất chỉ xác minh danh tính người dùng — không bao giờ tự động cấp quyền nghiệp vụ hay quyền quản trị bên trong ứng dụng con, cũng không gộp dữ liệu giữa các ứng dụng.

## Multi-tenant: mỗi khách hàng một ứng dụng riêng

NocoBase triển khai mô hình đa khách thuê theo kiến trúc **mỗi khách thuê một ứng dụng**: nhà cung cấp vận hành một hệ thống **Multi-tenant Platform** chuyên biệt để phát hành phiên bản ứng dụng khách thuê, đóng gói các bộ portal, cấp phát thực thể cô lập cho từng khách hàng (lưu trữ trên local/remote node của nền tảng hoặc khách hàng tự triển khai với giấy phép ngoại tuyến), đồng thời quản lý nâng cấp theo đợt, tự động khôi phục, giám sát và hỗ trợ có phân phạm vi vai trò.

::figure architecture-tenancy | Mỗi khách thuê chạy một thực thể ứng dụng cô lập riêng và chỉ bật các portal đã được cấp phép.

## Các cách kết hợp phổ biến

- **Multi-app + Multi-portal**: Ứng dụng chính lưu trữ nhiều ứng dụng con độc lập, và bên trong mỗi ứng dụng con lại dùng Multi-portal để phân tách không gian làm việc giữa các phòng ban.
- **Multi-tenant + Multi-portal**: Xây dựng một sản phẩm khách thuê duy nhất với các tính năng đóng gói thành từng portal; khi cấp phát cho khách hàng chỉ cần chọn gói tính năng họ đã mua, và có thể bật thêm phân hệ mở rộng trực tiếp về sau mà không cần triển khai lại mã nguồn.

## Bước tiếp theo

- Tách nhiều không gian nghiệp vụ và nhận diện thương hiệu ngay trong một ứng dụng: [Multi-portal](multi-portal.md)
- Vận hành nhiều ứng dụng độc lập với một hệ thống tài khoản và đăng nhập một lần (SSO): [Multi-app](multi-app.md)
- Cung cấp mỗi khách hàng một phiên bản riêng cùng gói tính năng và vận hành tập trung: [Đa khách thuê](multi-tenant/overview.md)
