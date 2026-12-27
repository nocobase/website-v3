---
title: "Kết nối Intune và Jamf"
description: "Kết nối Microsoft Intune và Jamf Pro với NocoITAM để đồng bộ danh sách thiết bị mỗi đêm, liên kết vào sổ tài sản theo số sê-ri và xử lý các điểm chênh lệch trên trang MDM review."
---

NocoITAM có thể kết nối với các nền tảng quản lý thiết bị (MDM): Microsoft Intune và Jamf Pro. Sau khi kết nối, hệ thống sẽ đọc danh sách thiết bị từ nền tảng MDM mỗi đêm, liên kết từng thiết bị vào sổ tài sản theo số sê-ri và liệt kê các điểm chênh lệch giữa hai bên. Quá trình đồng bộ chỉ có quyền đọc: không thay đổi dữ liệu trong sổ tài sản lẫn trên MDM.

## Kết nối nền tảng

Mở **System settings › Business settings › MDM**, và trong mục **MDM sync**, nhấn **Connect** bên cạnh nền tảng tương ứng.

| Nền tảng | Cần chuẩn bị trước trên nền tảng | Thông tin cần điền |
| --- | --- | --- |
| Intune | Đăng ký một ứng dụng trong Entra ID, cấp quyền ứng dụng Microsoft Graph `DeviceManagementManagedDevices.Read.All` kèm chấp thuận của quản trị viên (admin consent), sau đó tạo client secret | **Directory (tenant) ID**, **Client ID**, **Client secret** |
| Jamf Pro | Trong Jamf Pro tại mục "Settings › System › API roles and clients", tạo một vai trò chỉ có hai quyền Read Computers và Read Mobile Devices, sau đó tạo API client gắn với vai trò đó (yêu cầu Jamf Pro 10.49 trở lên) | **Jamf Pro address**, **Client ID**, **Client secret** |

Nút **Test connection** sẽ đăng nhập và đọc trang thiết bị đầu tiên mà không lưu cấu hình; khi kết nối thành công, hệ thống hiển thị số lượng thiết bị đã đọc được. Khi mọi thông tin đã chính xác, nhấn **Save**.

- Client secret được lưu ở dạng mã hóa và không hiển thị lại; khi chỉnh sửa kết nối, bạn có thể để trống trường này để giữ nguyên khóa đã lưu. Việc mã hóa yêu cầu thiết lập `secrets.keys` trong tệp `config.yml` của máy chủ; nếu thiếu cấu hình này, trang sẽ không thể lưu khóa bí mật.
- Bạn cũng có thể khai báo kết nối dưới mục `deviceSync.intune` và `deviceSync.jamf` trong `config.yml`, hoặc cung cấp qua các biến môi trường `INTUNE_TENANT_ID`, `INTUNE_CLIENT_ID`, `INTUNE_CLIENT_SECRET`, `JAMF_URL`, `JAMF_CLIENT_ID` và `JAMF_CLIENT_SECRET`. Khi đó tệp cấu hình sẽ có hiệu lực quyết định và trang cài đặt sẽ ở chế độ chỉ đọc.
- **Disconnect** sẽ xóa kết nối và khóa bí mật đã lưu. Các bản ghi thiết bị đã đồng bộ trước đó vẫn được giữ lại, và nền tảng sẽ ngừng đồng bộ.

Để xem trạng thái đồng bộ và nhấn **Sync now**, người dùng cần có quyền cài đặt nghiệp vụ; mặc định cả IT Asset Manager và IT Support đều có quyền này.

> [!NOTE]
> Kết nối Intune đã được kiểm chứng trên một tenant thực tế. Kết nối Jamf Pro được xây dựng dựa trên tài liệu API công khai của Jamf và chưa được kiểm chứng trong môi trường thực tế.

Khi hệ thống đã nạp [dữ liệu mẫu](demo-data.md) và chưa kết nối nền tảng thực tế nào, Intune và Jamf sẽ hiển thị dưới dạng kết nối **Demo data**: nhấn **Sync now** sẽ chạy lại các bản ghi mẫu mà không kết nối tới nền tảng thật. Nhấn **Connect** để thay thế bằng kết nối thực tế.

## Đồng bộ và đối khớp

Tác vụ đồng bộ tự động chạy mỗi ngày vào lúc 01:30, ngoài ra bạn có thể nhấn **Sync now** trên trang cài đặt MDM. Lịch sử các lần chạy cũng hiển thị trong mục **Device sync** tại **System settings › Schedules**. Mục **Latest sync** hiển thị kết quả và số liệu thống kê: số thiết bị đã đọc, số thiết bị mới thêm và đã liên kết, cùng số thiết bị ở trạng thái **No longer reported**.

| Kết quả | Ý nghĩa |
| --- | --- |
| **Succeeded** | Đã đọc toàn bộ thiết bị |
| **Stopped part way** | Xảy ra lỗi giữa chừng; lần chạy này sẽ không đánh dấu thiết bị nào là ngừng báo cáo để tránh việc một sự cố mạng khiến toàn bộ thiết bị "biến mất" |
| **Failed** | Ví dụ: đăng nhập bị từ chối (kiểm tra lại địa chỉ, tenant ID, client ID và secret), thiếu quyền truy cập, hoặc không thể kết nối tới nền tảng (hệ thống sẽ thử lại vào đêm tiếp theo) |

Quy tắc đối khớp:

- **Theo số sê-ri**: không phân biệt chữ hoa chữ thường và bỏ qua khoảng trắng ở đầu/cuối; các chuỗi sê-ri giữ chỗ như "To be filled by O.E.M." hoặc toàn số 0 sẽ không được đối khớp. Hệ thống không đối khớp thiết bị theo tên máy hoặc địa chỉ MAC.
- Khi sổ tài sản có đúng một thiết bị trùng số sê-ri, thiết bị sẽ được liên kết tự động; khi có nhiều thiết bị cùng số sê-ri, hệ thống đánh dấu **Serial on several devices** để con người tự chọn.
- Sau khi đã liên kết, mối liên kết sẽ bám theo ID thiết bị trên nền tảng MDM, nhờ vậy vẫn được giữ nguyên ngay cả khi số sê-ri thay đổi sau này. Các liên kết bạn tạo thủ công và các thiết bị bạn chọn **Unlink** đều được bảo toàn trong các lần đồng bộ tiếp theo.
- Người dùng chính trên MDM được đối khớp với nhân sự trong sổ tài sản theo email, chỉ khi có đúng một nhân sự mang địa chỉ email đó.
- Các thiết bị được MDM đánh dấu là thiết bị cá nhân (BYOD) sẽ được loại khỏi mọi lượt kiểm tra khi tùy chọn **Ignore personal devices** đang bật.

Sau khi kết nối nền tảng MDM, thông tin MDM sẽ hiển thị ở các vị trí sau:

- Nhóm **Management platform** trên **trang chi tiết thiết bị**: hiển thị mẫu thiết bị, hệ điều hành, người dùng chính, trạng thái tuân thủ, mã hóa và thời điểm đồng bộ gần nhất do nền tảng báo cáo, kèm đường dẫn mở thiết bị đó trên bảng điều khiển Intune hoặc Jamf. Các điểm chênh lệch được gắn cờ ngay tại đây cùng các nút mở thao tác luân chuyển, cấp phát và các nghiệp vụ liên quan.
- **Danh sách thiết bị**: hiển thị cột **Last sync**, bộ lọc **Sync status** (On a platform, Unmanaged, Silent) và nút **MDM review** kèm số lượng ở đầu danh sách.
- **Người nghỉ việc**: các thiết bị vẫn đang trực tuyến với người dùng chính là người nghỉ việc sẽ được liệt kê ở đầu tab **In their name**, đồng thời được gắn cờ trên thẻ người nghỉ việc tại Workbench. Xem thêm [Nhân sự](people.md).

<span id="mdm-review"></span>
## Đối soát MDM

Trang **MDM review** liệt kê toàn bộ các điểm chênh lệch giữa sổ tài sản và MDM. Bạn có thể mở trang này từ menu **Assets › Devices › MDM review**, hoặc nhấn **View details** tại cột MDM review trên Workbench. Để xem trang này, bạn cần có quyền xem thiết bị.

| Tab | Nội dung liệt kê | Cách xử lý |
| --- | --- | --- |
| **Mismatched** | Các thiết bị có mặt ở cả hai bên nhưng thông tin không khớp: **Silent** (thiết bị đang sử dụng nhưng quá lâu không đồng bộ), **Other user** (người dùng chính trên MDM khác với người sử dụng trong sổ tài sản), **Status differs** (không ở trạng thái đang sử dụng trong sổ tài sản nhưng gần đây vẫn trực tuyến trên MDM) | Mở thao tác luân chuyển, cấp phát, đưa về trạng thái **In stock** hoặc báo mất thiết bị; hoặc chọn **Ignore** trong menu ⋮ để giữ nguyên thông tin trên sổ tài sản |
| **Only in MDM** | Các thiết bị có trên MDM nhưng chưa có trong sổ tài sản | **Register**, **Link to a device** hoặc **Keep off the register** |
| **Only on the register** | Các thiết bị đang sử dụng trong sổ tài sản, thuộc danh mục cần quản lý nhưng không có MDM nào báo cáo | Đưa thiết bị vào quản lý trên MDM, hoặc đánh dấu **Not to be managed** và nhập lý do |

- **Register** mở biểu mẫu tạo thiết bị mới với mẫu thiết bị, vị trí lưu trữ và người sử dụng được điền sẵn từ MDM cùng số sê-ri đã khóa; ngay khi lưu, thiết bị sẽ được liên kết lập tức.
- Các bản ghi bạn đã xử lý không bao giờ bị mất: các mục **Ignored**, **Kept off the register**, **Not to be managed**, **Settled** (liên kết thủ công hoặc đăng ký mới trong 30 ngày gần nhất) và **Long silent** đều được liệt kê bên dưới từng tab, và nút **Restore** giúp đưa bản ghi quay lại danh sách cần đối soát. Một chênh lệch đã bị bỏ qua sẽ tự động xuất hiện trở lại nếu thông tin từ MDM thay đổi; thiết bị được đánh dấu không cần quản lý sẽ tự gỡ đánh dấu ngay khi xuất hiện trên MDM.
- Các nút thao tác trên từng dòng phụ thuộc vào quyền thiết bị của bạn: liên kết, hủy liên kết, bỏ qua và đánh dấu không cần quản lý yêu cầu quyền chỉnh sửa thiết bị; đăng ký mới và giữ ngoài sổ tài sản yêu cầu quyền tạo thiết bị.

Các ngưỡng mà các tab dùng để phát hiện chênh lệch nằm trong mục **Review rules** trên trang cài đặt MDM:

| Cài đặt | Mặc định | Tác dụng |
| --- | --- | --- |
| **Days without contact before a device in use is silent** | 30 | Vượt quá số ngày này, thiết bị sẽ bị gắn cờ **Silent** |
| **Days within which contact contradicts an off-duty status** | 7 | Thiết bị đang ở trạng thái tồn kho, sửa chữa hoặc đã thanh lý nhưng có trực tuyến trong khoảng số ngày này sẽ bị gắn cờ **Status differs** |
| **Managed categories** | Laptop, Desktop, Mobile phone | Các thiết bị đang sử dụng thuộc những danh mục này (và danh mục con của chúng) phải xuất hiện trên MDM |
| **Ignore personal devices** | Bật | Các thiết bị được MDM đánh dấu là thiết bị cá nhân sẽ được loại khỏi danh sách đối soát |

Các điểm chênh lệch trên trang MDM review có thể được chuyển cho tính năng [Xử lý chênh lệch MDM](mdm-follow-up.md) để tổng hợp thành kế hoạch xử lý cụ thể.
