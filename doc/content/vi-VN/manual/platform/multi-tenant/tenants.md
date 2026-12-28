---
title: Quản lý tenant
metaDescription: "Hướng dẫn quản lý vòng đời khách hàng cho đội vận hành và hỗ trợ: cấp phát 4 bước cho tenant chính thức, thử nghiệm và triển khai riêng, đăng nhập lần đầu và mật khẩu quản trị ban đầu, cập nhật portal và gia hạn trong 30 giây, bảo vệ chỉ đọc khi hết hạn, xử lý sự cố có kiểm toán và khôi phục từ thùng rác."
minimumEdition: enterprise
---

Khi các phiên bản ứng dụng và gói portal đã sẵn sàng, đội vận hành và chăm sóc khách hàng quản lý trọn vẹn vòng đời từng khách hàng — từ khởi tạo, mở rộng gói giữa kỳ cho đến xử lý sự cố và ngừng cung cấp — tại mục **Tenants**.

![Danh sách Tenants tách biệt tenant Live và Test cùng các bộ lọc nhanh Private, Needs attention, Expiring in 30 days, Upgradable và Disabled bên cạnh hạn mức người dùng, portal đã cấp phép, phiên bản và đếm ngược ngày hết hạn](https://static-docs.nocobase.com/v3/manual/platform/multi-tenant-list.webp)

## Cấp phát tenant mới

Trước tiên, hãy tạo ít nhất một tài khoản nền tảng cho quản trị viên tenant của khách hàng trong **Accounts** (**để trống vai trò nền tảng** — vai trò nền tảng chỉ kiểm soát quyền vào bảng điều khiển nhà cung cấp và không cần thiết cho SSO vào tenant; nhân sự thông thường của khách hàng sẽ được quản lý bên trong ứng dụng tenant). Sau đó nhấn **New tenant** và đi qua trình hướng dẫn bốn bước:

1. **Thông tin cơ bản & hình thức bàn giao**:
   - Chọn mục đích sử dụng (**Live** / **Test**) và chế độ triển khai (**Platform-hosted** / **Private deployment**);
   - Chọn ứng dụng và phiên bản (tenant chính thức chỉ nhận phiên bản ở trạng thái **Released**; tenant thử nghiệm dùng được cả phiên bản **Testing**; không thể đổi ứng dụng sau khi đã tạo);
   - Với tenant lưu trữ trên nền tảng, chọn một nút triển khai (các nút khỏe mạnh còn đủ bộ nhớ trống sẽ được đề xuất; nút có vấn đề sẽ bị khóa chọn kèm lý do) và cấu hình **cơ sở dữ liệu cô lập** cho tenant (SQLite phù hợp cho bản dùng thử; môi trường production hỗ trợ các cơ sở dữ liệu chuyên biệt gồm PostgreSQL, KingbaseES, MySQL, SQL Server, Oracle, Dameng và OceanBase — hãy tạo sẵn một cơ sở dữ liệu trống hoặc một schema riêng cho từng khách hàng rồi nhấn **Test connection**; tuyệt đối không dùng chung cơ sở dữ liệu hay schema giữa các tenant).
2. **Portal & giấy phép**: Chọn các portal khách hàng đã mua (hoặc áp dụng nhanh một gói trong **Common combination**), đặt giới hạn người dùng nội bộ và bên ngoài (mục giới hạn bên ngoài chỉ hiện khi có chọn portal bên ngoài), rồi chọn ngày hết hạn giấy phép.
3. **Đăng nhập & quản trị viên tenant**: Giữ bật **Platform sign-in (SSO)** và chọn (các) tài khoản quản trị viên tenant của khách hàng (nhớ bỏ chọn chính bạn nếu bạn không trực tiếp quản trị ứng dụng của khách hàng đó).
4. **Rà soát & cấp phát**: Các tenant lưu trữ trên nền tảng sẽ tự động thực thi **Lưu thông tin & quyền lợi tenant → Triển khai thực thể cô lập → Cấu hình SSO → Cấp giấy phép & cài portal → Thiết lập quản trị viên & xác minh** (thường mất khoảng 1 phút trên nút cục bộ):

![Màn hình hoàn tất cấp phát tenant hiển thị cả 5 bước tự động kèm thời lượng, thông tin cơ bản, thực thể đang chạy và cơ sở dữ liệu PostgreSQL riêng biệt](https://static-docs.nocobase.com/v3/manual/platform/multi-tenant-create.webp)

- **Đăng nhập lần đầu & mật khẩu cục bộ ban đầu**: Sau khi cấp phát hoàn tất, hãy lưu lại **mật khẩu quản trị ban đầu** của tenant (**chỉ hiển thị một lần duy nhất**, dùng để khôi phục khẩn cấp qua `<tenant-url>/login?auth=local` khi SSO gặp gián đoạn; với tenant lưu trữ trên nền tảng, bạn có thể đặt lại mật khẩu này trong trang chi tiết tenant và mật khẩu mới cũng chỉ hiện một lần). Khi quản trị viên của khách hàng nhấn **Sign in with platform account**, lần đăng nhập đầu tiên sẽ tự động cấp quyền quản trị tenant — kiểm tra cột **Sub-app** tại thẻ **Tenant admins** để xác nhận.
- **Chạy tiếp khi cấp phát lỗi hoặc đổi nút**: Nếu bước nào bị lỗi (như sai mật khẩu cơ sở dữ liệu hoặc nút thiếu bộ nhớ), hãy mở **Deployment log** hoặc nhấn **Diagnose**, xử lý nguyên nhân gốc rồi nhấn **Retry from failed step** (tài nguyên đã tạo sẽ được tái sử dụng mà không sinh thêm thực thể trùng lặp). Nếu lỗi do thiếu bộ nhớ, bạn có thể giải phóng bộ nhớ rồi thử lại, hoặc nhấn **Switch node** đối với tenant chưa từng khởi chạy.
- **Biện pháp bảo vệ cho tenant thử nghiệm**: Tenant thử nghiệm không được tính vào chỉ số production, đồng thời hỗ trợ **cô lập lưu lượng gửi ra ngoài** (chặn email, SMS, tin nhắn IM và webhook ra bên ngoài) và **tự động xóa khi hết hạn**. Từ menu **More › New test tenant** của bất kỳ tenant chính thức nào, đội hỗ trợ cũng có thể dựng nhanh một tenant thử nghiệm có cấu hình tương đương để tái hiện lỗi mà không sao chép dữ liệu khách hàng.
- **Bàn giao ngoại tuyến cho bản triển khai riêng**: Chọn **Private deployment** sẽ bỏ qua bước lưu trữ trên nền tảng và đánh dấu tenant ở trạng thái **Self-hosted**. Tải **tệp giấy phép ngoại tuyến** đã ký và tệp `nocobase-tenant.env` từ thẻ **Delivery & versions**, bàn giao cùng gói ứng dụng cho khách hàng rồi **ghi nhận bàn giao**. Khách hàng đặt `nocobase-tenant.env` cạnh thư mục `dist/`, khởi chạy ứng dụng và nhập giấy phép tại **System settings › Version & license**; những lần gia hạn hoặc mở thêm mô-đun sau này chỉ cần nhập lại tệp giấy phép mới cấp.

## Cập nhật giấy phép và gia hạn

Nhấn vào bất kỳ tenant nào để mở trang chi tiết gồm bảy thẻ (**Overview**, **Tenant admins**, **License & portals**, **Sign-in**, **Instance & version / Delivery & versions**, **Backup & restore** và **Activity log**):

![Trang tổng quan chi tiết tenant hiển thị thông tin khách hàng, thực thể ứng dụng đang chạy cùng biểu đồ xu hướng dung lượng cơ sở dữ liệu, lưu trữ tệp trong 30/90 ngày và người dùng hoạt động 7 ngày](https://static-docs.nocobase.com/v3/manual/platform/multi-tenant-detail.webp)

- **Cập nhật trực tuyến trong 30 giây (không cần khởi động lại)**: Thêm hoặc gỡ portal, điều chỉnh giới hạn người dùng, nhấn **Renew** trong **License & portals** hay cập nhật **Tenant admins** đều tự động đồng bộ xuống tenant lưu trữ trên nền tảng trong khoảng **30 giây** (kiểm tra bằng cách đối chiếu phiên bản giấy phép Issued và Applied; nếu tạm mất kết nối, thực thể vẫn tiếp tục chạy theo giấy phép gần nhất tối đa 1 giờ). Bỏ chọn một portal chỉ thu hồi quyền truy cập — **tuyệt đối không xóa dữ liệu nghiệp vụ của khách hàng**.
- **Tự động chuyển sang chỉ đọc khi hết hạn**: Khi giấy phép hết hạn, tenant chuyển sang **chế độ chỉ đọc** (dữ liệu vẫn xem được trong khi thao tác ghi tạm dừng) cho đến khi được gia hạn. Dùng bộ lọc **Expiring in 30 days** trên danh sách để theo dõi lượng người dùng hoạt động 7 ngày và các ghi chú liên hệ trước đó.
- **Theo dõi số hợp đồng**: Ghi lại **số hợp đồng** và ghi chú mỗi khi điều chỉnh giấy phép hay gia hạn để việc đối soát tài chính và kiểm toán tuân thủ luôn truy vết rõ ràng trong **Activity log**.
- **Xu hướng sử dụng & mức độ hoạt động**: Mục tổng quan của tenant lưu trữ trên nền tảng vẽ biểu đồ tăng trưởng cơ sở dữ liệu và lưu trữ tệp trong 30/90 ngày cùng số người dùng hoạt động 7 ngày (nút từ xa báo cáo số người dùng hoạt động 7 ngày và dung lượng PostgreSQL/MySQL kết nối trực tiếp; tệp cục bộ và SQLite trên nút từ xa hiện chưa được đo).

## Xử lý sự cố chỉ đọc có kiểm toán

Khi khách hàng báo lỗi, đội hỗ trợ không bao giờ cần xin mật khẩu quản trị của khách hàng:

1. Nhấn **Enter tenant to troubleshoot** ở góc trên bên phải trang chi tiết tenant, sau đó ghi rõ lý do và khung thời gian thao tác.
2. Vào tenant ở **chế độ chỉ đọc** để kiểm tra màn hình và dữ liệu; thời điểm vào, người thực hiện và thời điểm thoát đều được ghi tự động phục vụ kiểm toán.
3. **Chính sách truy cập do khách hàng kiểm soát**: Mỗi khách hàng tự chọn trong phần thiết lập tenant của mình xem quyền hỗ trợ từ nhà cung cấp ở trạng thái **Disabled**, **Requires temporary approval** hay **Always allowed** (không áp dụng cho tenant triển khai riêng hoặc đã vô hiệu hóa).

## Vô hiệu hóa, khôi phục và thùng rác

- **Di chuyển sang nút khác**: Khi cần cân bằng tải, ngừng vận hành máy chủ cũ hoặc phục hồi từ một nút từ xa mất kết nối, nhấn **Migrate to another node** trong trang chi tiết của tenant lưu trữ trên nền tảng (xem [Nút triển khai › Di chuyển tenant giữa các nút](nodes.md#migrating-tenants-across-nodes)).
- **Vô hiệu hóa tenant**: Tạm dừng giấy phép của khách hàng và dừng thực thể đang lưu trữ để giải phóng bộ nhớ trên nút mà vẫn giữ nguyên toàn bộ dữ liệu; có thể bật lại bất cứ lúc nào.
- **Xóa & Thùng rác**: Chỉ có thể xóa các tenant đã vô hiệu hóa. Tenant bị xóa trước hết sẽ chuyển vào **Trash** (góc trên bên phải danh sách) và vẫn có thể khôi phục trước khi dọn dẹp vĩnh viễn.

## Bước tiếp theo

- Quản lý tài nguyên node, chế độ bảo trì và di chuyển khách thuê giữa các node: [Deployment node](nodes.md)
- Nâng cấp phiên bản hàng loạt hoặc bàn giao gói nâng cấp ngoại tuyến cho triển khai riêng: [Phát hành & nâng cấp](releases.md)
- Phân quyền theo phạm vi khách thuê và kiểm soát thao tác tra cứu chỉ đọc có lưu vết: [Bảo mật & phân quyền](security-and-permissions.md)
