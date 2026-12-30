---
title: Tổng quan
metaDescription: "Tổng quan về NocoBase Enterprise Multi-tenant Platform: mô hình cô lập mỗi khách thuê một ứng dụng kết hợp cấp phép phân hệ bằng Multi-portal, phân tách vai trò nhà cung cấp và khách thuê, ba mô hình bàn giao, bảng điều khiển vận hành và trợ lý AI tích hợp."
minimumEdition: enterprise
---

Khi một đơn vị ISV hoặc bộ phận CNTT doanh nghiệp cần bàn giao cùng một ứng dụng nghiệp vụ cho nhiều khách hàng hoặc công ty thành viên độc lập — với dữ liệu, tệp tin và cấu hình cô lập, cơ chế cấp phép linh hoạt theo gói phân hệ và thời hạn, cùng khung giờ nâng cấp riêng cho từng khách hàng — hãy sử dụng **Multi-tenant Platform** của NocoBase.

> [!NOTE] Một nền tảng vận hành độc lập, chuyên biệt
> Khác với [Multi-portal](../multi-portal.md) và [Multi-app](../multi-app.md) được bật ngay trong ứng dụng nghiệp vụ, **Multi-tenant Platform** là một mặt phẳng điều khiển doanh nghiệp độc lập (triển khai bằng container image + License Key) thiết kế riêng cho đội vận hành, phát hành, SRE và hỗ trợ của nhà cung cấp — không phải một trang cài đặt bên trong ứng dụng nghiệp vụ. Để so sánh cả ba kiến trúc, xem [Tổng quan nền tảng](../overview.md).

![Bảng điều khiển tổng quan của Multi-tenant Platform hiển thị tổng số khách thuê, số đang chạy, sự cố cấp phát, hạn dùng trong 30 ngày, người dùng hoạt động, việc cần làm phân nhóm, biểu đồ người dùng hoạt động 12 tuần và danh sách deployment node](https://static-docs.nocobase.com/v3/manual/platform/multi-tenant-overview.webp)

## Mỗi khách thuê một ứng dụng + cấp phép bằng Multi-portal

NocoBase triển khai đa khách thuê theo kiến trúc **mỗi khách thuê một ứng dụng**: nhà cung cấp chỉ bảo trì một sản phẩm ứng dụng khách thuê duy nhất, còn nền tảng sẽ cấp phát một thực thể chạy cô lập riêng cho mỗi khách hàng.

- **Cô lập dữ liệu và runtime**: Mỗi khách hàng có cơ sở dữ liệu riêng (hoặc schema riêng trên PostgreSQL / KingbaseES), cấu hình riêng, bộ lưu trữ tệp riêng và URL riêng. Đợt tăng tải đột biến hay sự cố nâng cấp của một khách hàng không bao giờ ảnh hưởng đến khách hàng khác.
- **Bán theo gói phân hệ với Multi-portal**: Đóng gói các phân hệ trong ứng dụng khách thuê bằng [Multi-portal](../multi-portal.md) (chẳng hạn Quản lý thiết bị, Phụ tùng, Kiểm tra chất lượng và Dịch vụ hiện trường). Khi cấp phát, bạn chỉ cần tích chọn các portal khách hàng đã mua; khi khách hàng mua thêm phân hệ về sau, thay đổi có hiệu lực **trong vòng 30 giây** mà không cần triển khai lại mã nguồn.

| Khách hàng mẫu | Gói portal được cấp phép | Trải nghiệm sau khi đăng nhập |
| --- | --- | --- |
| East China Precision | Equipment Ops, Spare Parts, Field Service | Ba thẻ portal được cấp phép hiển thị trên bàn làm việc |
| Hengyuan Logistics | Equipment Ops, Spare Parts | Chỉ hiển thị hai portal; phân hệ mua thêm sẽ tự hiện ngay khi cấp phép |

## Bảng điều khiển nhà cung cấp so với ứng dụng khách thuê

| Khía cạnh | Nền tảng nhà cung cấp (một bảng điều khiển) | Ứng dụng khách thuê (mỗi khách hàng một bản) |
| --- | --- | --- |
| **Người dùng** | Quản trị viên nhà cung cấp, phụ trách phát hành, vận hành, SRE và hỗ trợ | Quản trị viên khách thuê và nhân sự của từng khách hàng |
| **Trách nhiệm** | Phát hành phiên bản, quản lý danh mục gói portal, cấp phát & gia hạn khách thuê, nâng cấp theo đợt, giám sát node/sao lưu và xử lý sự cố chỉ đọc có kiểm toán | Quy trình nghiệp vụ hằng ngày, sử dụng các portal được cấp phép và quản lý người dùng, vai trò nội bộ của khách hàng |
| **Quyền sở hữu dữ liệu** | Lưu danh sách khách thuê, trạng thái giấy phép, tài khoản và chỉ số giám sát — **không bao giờ lưu dữ liệu nghiệp vụ của khách hàng** | Lưu toàn bộ cơ sở dữ liệu nghiệp vụ và tệp tải lên của khách hàng |

::figure multi-tenant-roles | Nền tảng quản lý tập trung toàn bộ khách thuê; mỗi khách thuê chạy thực thể ứng dụng riêng và chỉ bật các portal được cấp phép.

## Ba mô hình bàn giao

Bạn có thể kết hợp linh hoạt giữa mô hình **nền tảng lưu trữ (platform-hosted)** và **khách hàng tự triển khai (self-hosted)** cho các nhóm khách hàng khác nhau ngay trên cùng một bảng điều khiển:

::figure multi-tenant-deployment | Khách thuê platform-hosted chạy trên local node hoặc remote node phía sau địa chỉ nền tảng; khách thuê tự triển khai chạy trên máy chủ riêng của khách hàng.

- **Platform-hosted · Local node**: Tích hợp sẵn trong container nền tảng, cho phép cấp phát khách thuê ngay lập tức kèm sao lưu tự động hằng ngày và tự động rollback khi nâng cấp thất bại.
- **Platform-hosted · Remote node**: Gắn thêm máy chủ Linux khi số lượng khách thuê tăng lên hoặc khi có khách hàng yêu cầu phần cứng riêng — khách hàng vẫn truy cập qua tên miền thống nhất của nền tảng, giữ nguyên cơ chế sao lưu tự động (mặc định đồng bộ ngược về bộ lưu trữ nền tảng) và di chuyển giữa các node.
- **Khách hàng tự triển khai (triển khai riêng tư)**: Với khách hàng yêu cầu toàn bộ hệ thống đặt tại hạ tầng nội bộ (on-premises), bạn đăng ký khách thuê trên nền tảng rồi xuất **giấy phép ngoại tuyến** có chữ ký số cùng tệp biến môi trường; khi gia hạn hoặc mua thêm portal chỉ cần cấp tệp giấy phép mới.

## Ba ranh giới phân quyền

- **Quản trị viên khách thuê** (thiết lập trên nền tảng): Ai được đăng nhập vào khách thuê đó qua platform SSO với tư cách quản trị viên của khách thuê (**để trống vai trò nền tảng** — vai trò nền tảng chỉ kiểm soát quyền truy cập vào bảng điều khiển của nhà cung cấp).
- **Portal & hạn mức** (thiết lập trên nền tảng): Khách hàng được cấp những portal nào, giới hạn số người dùng nội bộ/bên ngoài và ngày hết hạn.
- **Phân quyền nghiệp vụ trong khách thuê** (thiết lập bên trong ứng dụng khách thuê): Nhân viên nào được mở portal nào và thao tác trên bản ghi nào — hoàn toàn do khách hàng tự kiểm soát. Ví dụ, bật Equipment Ops cho Công ty A là cấp phân hệ đó cho họ; quản trị viên của Công ty A sẽ quyết định nhân viên nào được chỉnh sửa và ai chỉ được xem.

## Trợ lý AI tích hợp sẵn

Sau khi cấu hình dịch vụ model, nút **Assistant** trên thanh tiêu đề cùng các công cụ AI nội tuyến sẽ hỗ trợ chẩn đoán lỗi cấp phát hoặc nâng cấp khách thuê, soạn ghi chú phát hành, đánh giá tác động khi nâng cấp giữa các phiên bản và soạn thư nhắc gia hạn hoặc thông báo nâng cấp gửi khách hàng — tự động che dữ liệu nhạy cảm và luôn yêu cầu con người xác nhận trước các thao tác rủi ro.

## Lộ trình tài liệu hướng dẫn

Multi-tenant là giải pháp Enterprise — [liên hệ đội ngũ NocoBase](https://www.nocobase.com/contact/) để nhận container image của nền tảng và License Key. Thực hiện theo 7 tài liệu dưới đây đúng thứ tự triển khai:

1. **[Triển khai & thiết lập ban đầu](deploy.md)**: Hoạch định dung lượng, cài đặt, thiết lập ban đầu (License, thương hiệu white-label, múi giờ), probe kiểm tra sức khỏe và nâng cấp nền tảng.
2. **[Phát triển ứng dụng khách thuê](tenant-app.md)**: Bật năng lực ứng dụng đa khách thuê, tách phân hệ thương mại bằng Multi-portal, quy tắc phát triển & migration và kiểm tra đóng gói trước khi phát hành.
3. **[Phát hành & nâng cấp](releases.md)**: Tải phiên bản lên, xây dựng danh mục portal và gói phổ biến, đưa bản thử nghiệm lên phát hành chính thức, nâng cấp hàng loạt, tự động khôi phục và rollback trong 30 ngày.
4. **[Quản lý khách thuê](tenants.md)**: Cấp phát 4 bước (bản chính thức, bản thử nghiệm cô lập kết nối ra ngoài và bàn giao ngoại tuyến riêng tư), cập nhật giấy phép trực tiếp trong 30 giây, bảo vệ chỉ đọc khi hết hạn, hỗ trợ xử lý sự cố có kiểm toán và khôi phục từ thùng rác.
5. **[Deployment node](nodes.md)**: Quản lý local node và remote node, chế độ bảo trì, thao tác thực thể, gắn mới và bảo trì remote node.
6. **[Sao lưu & cảnh báo](backups-and-alerts.md)**: Sao lưu hai lớp và ghi nhận bản sao lưu bên ngoài, cùng hệ thống cảnh báo gom nhóm theo nguyên nhân gốc và tạm tắt tiếng.
7. **[Bảo mật & phân quyền](security-and-permissions.md)**: Chính sách đăng nhập & bảo mật, cùng 5 vai trò nhà cung cấp dựng sẵn có cô lập phạm vi khách thuê.
