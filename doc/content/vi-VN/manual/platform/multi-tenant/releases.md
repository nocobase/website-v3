---
title: Phát hành & nâng cấp
metaDescription: "Vòng lặp phát hành sản phẩm khép kín trên Nền tảng đa khách thuê NocoBase: tải phiên bản thủ công hoặc qua CI, quản lý danh mục portal và gói phổ biến, kiểm thử trước khi phát hành, nâng cấp hàng loạt theo đợt, tự động khôi phục, rollback trong 30 ngày và nâng cấp triển khai riêng."
minimumEdition: enterprise
---

Quản lý sản phẩm và quản lý phát hành vận hành một vòng lặp bàn giao xuyên suốt trên Nền tảng đa khách thuê: **tải lên phiên bản ứng dụng tenant → biên tập danh mục portal và các gói phổ biến → xác minh trên tenant thử nghiệm → phát hành cho tenant production → nâng cấp an toàn các tenant hiện có theo từng đợt**.

## Tải lên và quản lý phiên bản

Build gói lưu trữ ứng dụng tenant ngay trong kho mã nguồn riêng, đúng với hệ điều hành, kiến trúc CPU và phiên bản Node.js của nút đích (xem [Phát triển ứng dụng tenant](tenant-app.md#build-and-pre-release-checks), nhớ tăng số phiên bản sau mỗi lần thay đổi), sau đó xuất bản tại **Apps & versions**:

- **Tải lên thủ công**: Nhấn **Upload version package**, chọn tệp `dist.tar.gz` và thêm ghi chú phát hành — nền tảng sẽ tự động đọc tên ứng dụng, số phiên bản và các portal đã khai báo.
- **Đẩy tự động qua CI**: Tạo khóa chỉ dùng cho việc tải lên trong **System settings › API keys** (giới hạn cho từng ứng dụng cụ thể hoặc tất cả ứng dụng kèm ngày hết hạn), nhấn **Integration guide** để sao chép lệnh đẩy ứng với URL nền tảng vào pipeline CI của bạn và xuất bản bản build tự động — tải lại đúng phiên bản đã có sẽ không tạo bản trùng lặp.

![Trang Apps & versions chọn một ứng dụng ở phía trên, lọc phiên bản All/Testing/Released/Disabled ở bên trái, và xem các tenant đủ điều kiện, portal, nhật ký thay đổi cùng điều khiển nâng cấp hàng loạt ở bên phải](https://static-docs.nocobase.com/v3/manual/platform/multi-tenant-versions.webp)

- **Cổng an toàn Testing → Released**: Phiên bản mới tải lên luôn bắt đầu ở trạng thái **Testing** — chỉ có thể dùng để cấp phát hoặc nâng cấp **tenant thử nghiệm**, tuyệt đối không tác động tới khách hàng đang vận hành thực tế. Sau khi xác minh xong, nhấn **Release to production tenants** (có thể dùng AI tích hợp để soạn ghi chú phát hành gửi khách hàng) để chuyển sang trạng thái **Released**.
- **Bảo trì danh mục ứng dụng**: Chỉnh sửa tên hiển thị công khai, biểu tượng và nhóm ngành của ứng dụng, hoặc vô hiệu hóa các ứng dụng đã ngừng phát hành mà không làm ảnh hưởng đến những tenant đang chạy.

## Danh mục portal và gói phổ biến

Các portal được khai báo trong gói phiên bản đã tải lên sẽ tự động hiển thị trong **Portal catalog**, được nhóm theo từng ứng dụng:

![Trang Portal catalog được nhóm theo ứng dụng, hiển thị phiên bản xuất hiện đầu tiên của từng portal, số tenant đang dùng, bộ lọc portal bên ngoài và thẻ Common combinations](https://static-docs.nocobase.com/v3/manual/platform/multi-tenant-portals.webp)

- **Thông tin hiển thị với khách hàng**: Tùy chỉnh tên hiển thị, biểu tượng và mô tả cho từng portal, đồng thời theo dõi phiên bản giới thiệu portal đó và số lượng tenant đang sử dụng (quản trị viên tenant cũng có thể đổi tên portal cục bộ cho đội ngũ của họ).
- **Gói phổ biến (gói thương mại)**: Chuyển sang thẻ **Common combinations** để lưu lại các tổ hợp portal thường bán cùng nhau, giới hạn người dùng nội bộ/bên ngoài mặc định và thời hạn giấy phép mặc định (chẳng hạn *Starter*, *Growth* và *Enterprise*). Đội vận hành có thể áp dụng nhanh một gói khi cấp phát mới hoặc nâng cấp gói cho khách hàng; việc chỉnh sửa hay vô hiệu hóa gói không bao giờ ảnh hưởng tới các tenant hiện có.

## Nâng cấp tenant

Việc phát hành một phiên bản mới **không bao giờ** tự động ép nâng cấp các khách hàng hiện có — người phụ trách phát hành chủ động triển khai nâng cấp theo lịch riêng (tenant production chỉ được nâng cấp lên các phiên bản ở trạng thái **Released**):

- **Nâng cấp hàng loạt và kế hoạch theo đợt**: Mở **Apps & versions**, chọn phiên bản đích và xem thẻ **Tenants** — khách hàng được phân nhóm tự động thành **Upgradable**, **Cannot upgrade yet** (kèm lý do cụ thể và liên kết khắc phục), **In use** và **Private**. Chọn các tenant cần nâng cấp, nhấn **Upgrade selected tenants**, rà soát **kiểm tra trước nâng cấp** (gồm đánh giá tác động nâng cấp bằng AI, cảnh báo thiếu portal và xác nhận sao lưu ngoài) cùng thông báo cập nhật rồi bắt đầu nâng cấp tuần tự. Với các đợt nâng cấp chia nhiều pha, hãy bật **Staged upgrade plan** (mặc định đi từ tenant thử nghiệm trước, đến nhóm tenant thực tế chạy thử nghiệm canary, rồi mới tới các tenant còn lại — có thể tùy chỉnh cho từng tenant; xác nhận để chạy đợt 1, sau đó tự tay đẩy từng đợt tiếp theo hoặc đóng kế hoạch bất cứ lúc nào).
- **Nâng cấp từng tenant**: Khởi chạy đúng quy trình nâng cấp an toàn này từ thẻ **Overview** hoặc **Instance & version** của từng tenant. Việc đóng ngăn kéo theo dõi tiến độ không làm gián đoạn tác vụ đang chạy nền; toàn bộ lịch sử được lưu trong **Upgrade records**.

![Màn hình tiến độ nâng cấp tenant hàng loạt hiển thị các tenant đã thành công, thất bại và đã khôi phục, đang chạy và đang chờ cùng thời lượng và các thao tác AI Diagnose, Retry, Rollback](https://static-docs.nocobase.com/v3/manual/platform/multi-tenant-upgrade.webp)

### Tự động sao lưu, khôi phục và rollback trong 30 ngày

- **Ba bước cho mỗi tenant**: Các tenant lưu trữ trên nền tảng sử dụng cơ sở dữ liệu được nền tảng hỗ trợ sao lưu (SQLite, PostgreSQL, KingbaseES hoặc MySQL trên nút cục bộ hoặc nút từ xa) chạy tuần tự **tự động sao lưu cơ sở dữ liệu và tệp → triển khai phiên bản mới và chạy migration → kiểm tra sức khỏe**. Chỉ duy nhất tenant đó tạm dừng trong giây lát; mọi khách hàng khác vẫn hoạt động bình thường. (Với các cơ sở dữ liệu ngoài khác như SQL Server, Oracle, Dameng hoặc OceanBase, hãy [ghi nhận bản sao lưu ngoài](backups-and-alerts.md#record-external-backups) trước khi nâng cấp.)
- **Tự động khôi phục khi lỗi + chẩn đoán bằng AI**: Nếu bước nâng cấp hoặc kiểm tra sức khỏe thất bại trên tenant lưu trữ có hỗ trợ sao lưu của nền tảng, nền tảng sẽ tự động khôi phục lại từ bản sao lưu trước nâng cấp. Nhấn **Diagnose** để xem bản tóm tắt nhật ký lỗi do AI phân tích, xử lý nguyên nhân gốc rồi nhấn **Retry** (hoặc **Retry restore** nếu bước khôi phục gặp lỗi).
- **Rollback trong 30 ngày sau nâng cấp**: Nếu sự cố chỉ xuất hiện sau khi nâng cấp đã thành công, bạn có thể khởi chạy **Rollback** từ **Upgrade records** trong vòng 30 ngày (nền tảng sẽ sao lưu trạng thái hiện tại trước và yêu cầu bạn xác nhận rằng dữ liệu phát sinh sau thời điểm nâng cấp sẽ bị ghi đè).

## Nâng cấp triển khai riêng

Nền tảng không nâng cấp từ xa đối với các bản triển khai riêng. Bạn tải gói nâng cấp tương ứng từ thẻ **Private** hoặc thẻ **Delivery & versions** của tenant, bàn giao cho khách hàng tự áp dụng sau khi đã sao lưu, rồi nhấn **Record delivery** trên nền tảng khi hoàn tất.

## Bước tiếp theo

- Khởi tạo khách thuê, điều chỉnh giấy phép trực tuyến và quản lý vòng đời khách thuê: [Quản lý tenant](tenants.md)
- Xem lại quy tắc đóng gói và kỷ luật migration cho ứng dụng khách thuê trước khi build: [Phát triển ứng dụng tenant](tenant-app.md)
- Thiết lập sao lưu trước khi nâng cấp và cảnh báo khi nâng cấp thất bại: [Sao lưu & cảnh báo](backups-and-alerts.md)
