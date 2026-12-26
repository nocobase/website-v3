---
title: API key
metaDescription: "Tạo và quản lý khóa tổ chức và khóa cá nhân để cấp quyền truy cập lập trình theo nguyên tắc đặc quyền tối thiểu cho các pipeline CI, script và tích hợp."
---

API key cho phép bạn gọi Studio bằng chương trình mà không cần phiên trình duyệt — ví dụ tải artifact build từ pipeline CI, triển khai ứng dụng kiểm thử hoặc chạy các script báo cáo và kiểm tra sức khỏe định kỳ. Mỗi khóa đều có thể giới hạn theo nhóm quyền và thu hẹp phạm vi tới từng dự án hoặc ứng dụng cụ thể theo nguyên tắc đặc quyền tối thiểu.

## Các loại khóa

Studio cung cấp hai loại API key: **khóa tổ chức** cho các tác vụ tự động dùng chung của đội nhóm và **khóa cá nhân** cho các script riêng của từng thành viên.

| Loại khóa | Nơi quản lý | Mô hình danh tính và phạm vi quyền | Trường hợp sử dụng tiêu biểu |
| --- | --- | --- | --- |
| Khóa tổ chức | **Settings › Members & permissions › API keys** | Danh tính tài khoản dịch vụ độc lập, không gắn với cá nhân nào; chỉ sở hữu các quyền được chọn trên khóa | Pipeline CI, tích hợp hệ thống dài hạn, build và triển khai tự động |
| Khóa cá nhân | **Account settings › API keys** | Hoạt động dưới danh nghĩa thành viên tạo khóa; quyền thực tế là phần giao giữa quyền hiện tại của thành viên đó và phạm vi đã chọn trên khóa | Script CLI cá nhân và công cụ tự động hóa ngắn hạn |

- **Thay đổi nhân sự không làm gián đoạn khóa tổ chức**: Khóa tổ chức tồn tại độc lập với tài khoản người dùng cá nhân và vẫn hoạt động bình thường kể cả khi người tạo rời nhóm hoặc đổi vai trò. Nhật ký kiểm toán ghi lại tên khóa kèm huy hiệu **API key**.
- **Quyền của khóa cá nhân bám theo chủ sở hữu**: Khi một thành viên bị thu hồi quyền hoặc bị vô hiệu hóa tài khoản, toàn bộ khóa cá nhân thuộc tài khoản đó lập tức mất quyền truy cập tương ứng.
- **Ưu tiên khóa tự quản lý cho CI kho lưu trữ**: Khi cấu hình báo cáo CI và triển khai cho một kho lưu trữ, hãy dùng khóa tổ chức gắn với kho lưu trữ được tạo tự động tại [Kiểm tra kho lưu trữ](../configure/checks.md) thay vì tự duy trì phạm vi quyền thủ công.

## Tạo khóa mới

Thực hiện các bước sau tại trang quản lý tương ứng để cấp một khóa theo nguyên tắc đặc quyền tối thiểu:

1. Bấm **Create key**, sau đó nhập tên dễ nhận diện và mô tả mục đích sử dụng.
2. Chọn một bộ quyền mẫu dựng sẵn, hoặc tự chọn các quyền đọc, ghi và quản lý theo nhóm rồi giới hạn phạm vi tới những dự án hoặc ứng dụng cụ thể.
3. Chọn thời hạn hết hiệu lực (mặc định là 90 ngày).
4. Sao chép và lưu trữ giá trị khóa dạng văn bản thuần ngay sau khi tạo. Khi đóng hộp thoại, bạn sẽ không thể xem lại toàn bộ giá trị khóa này nữa.

![Tạo khóa tổ chức và chọn phạm vi phân quyền](https://static-docs.nocobase.com/studio-en-api-key-create-20261111-normal-2x.webp)

### Các bộ quyền mẫu phổ biến

| Bộ quyền mẫu | Hành động được phép |
| --- | --- |
| **CI deploy** | Tải lên artifact build, kích hoạt triển khai và thực hiện thao tác vận hành trên các ứng dụng được chọn |
| **CI upload** | Chỉ tải lên artifact build vào các ứng dụng được chọn, không có quyền triển khai |
| **Read only** | Đọc thông tin dự án, nhiệm vụ, báo cáo và chi tiết ứng dụng trong phạm vi được cấp quyền |

### Rào chắn chống leo thang đặc quyền

- **Không leo thang đặc quyền**: Khi tạo hoặc chỉnh sửa khóa, bạn chỉ có thể cấp những quyền mà chính mình đang có và chỉ giới hạn trong các dự án hoặc ứng dụng bạn được phép truy cập.
- **Không cho phép quản trị khóa, tài khoản hay nhật ký**: Không API key nào có thể tạo, xoay vòng hay thu hồi khóa khác, quản lý tài khoản thành viên, chỉnh sửa vai trò hoặc xuất nhật ký chẩn đoán.
- **Môi trường được bảo vệ vẫn bắt buộc con người phê duyệt**: Ngay cả khi có quyền **CI deploy**, API key cũng không thể triển khai trực tiếp lên một môi trường được bảo vệ — nó chỉ có thể gửi yêu cầu triển khai để người phê duyệt môi trường duyệt trong Studio.

## Xoay vòng và thu hồi khóa

Bạn có thể quản lý toàn bộ vòng đời của khóa tổ chức và khóa cá nhân ngay từ danh sách khóa:

- **Chỉnh sửa quyền**: Với khóa tổ chức, bạn có thể cập nhật nhóm quyền hoặc phạm vi dự án/ứng dụng mà không cần đổi giá trị khóa.
- **Xoay vòng (Rotate)**: Giữ nguyên tên khóa, phạm vi quyền và danh tính, đồng thời sinh một giá trị bí mật mới. Giá trị cũ hết hiệu lực ngay lập tức, vì vậy hãy cập nhật ngay các secret trên CI hoặc trong script của bạn.
- **Vô hiệu hóa và kích hoạt lại**: Tạm chặn mọi lệnh gọi API dùng khóa đó; bật lại khi đã xử lý xong sự cố hoặc khi cần cấp lại quyền truy cập.
- **Xóa**: Thu hồi vĩnh viễn khóa và xóa bộ quyền của nó, nhưng vẫn giữ tên khóa trong lịch sử nhật ký kiểm toán.

Khóa tổ chức có đầy đủ lịch sử hoạt động ghi nhận việc tạo mới, đổi tên, cập nhật quyền, xoay vòng, vô hiệu hóa và xóa. Các khóa CI do kho lưu trữ quản lý hiển thị rõ kho lưu trữ nguồn trong danh sách; nếu bạn vô hiệu hóa hoặc xóa thủ công một khóa như vậy, việc báo cáo CI và triển khai tự động của kho lưu trữ đó sẽ bị gián đoạn ngay lập tức.

### Khuyến nghị quản trị và bảo mật

- **Giới hạn quyền tạo khóa cá nhân khi cần**: Nếu đội nhóm muốn ngăn thành viên thông thường tự tạo khóa cá nhân, hãy bỏ quyền tạo API key cá nhân trong vai trò của họ tại [Thành viên và vai trò](members-and-roles.md). Thành viên vẫn có thể xem và thu hồi những khóa cá nhân mình đã tạo trước đó.
- **Truyền khóa qua biến môi trường**: Trong pipeline CI, hãy truyền `NB_STUDIO_SERVER` và `NB_STUDIO_API_KEY` cho `nb-studio` thông qua trình quản lý secret của CI (xem [Tham chiếu CLI nb-studio](../reference/cli.md)). Tuyệt đối không commit khóa dạng văn bản thuần vào kho mã nguồn hoặc in ra nhật ký build.
