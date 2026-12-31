---
title: Đồng bộ người dùng
metaDescription: "Đồng bộ người dùng và phòng ban từ LDAP / Active Directory: thêm nguồn, kiểm tra phòng ban trùng tên và người dùng trùng lặp, xem trước rồi mới ghi, xem lịch sử, xử lý tài khoản có sẵn, việc đổi thư mục và các vấn đề thường gặp."
---

**Đồng bộ người dùng** đọc người dùng và phòng ban từ LDAP / Active Directory vào ứng dụng. Quản trị viên có thể tạo sẵn tài khoản và phòng ban trước khi nhân viên đăng nhập lần đầu. Trước khi ghi, bạn có thể kiểm tra từng mục và xem trước kết quả; dữ liệu chỉ thay đổi sau khi bạn xác nhận. Mỗi lần đồng bộ do quản trị viên bắt đầu thủ công. Việc đồng bộ không vô hiệu hóa hay xóa tài khoản, và cũng không xóa phòng ban.

- **Truy cập quản trị**: **System settings › User sync** (`/main/settings/user-sync/sources`)

![System settings › User sync: loại, cách kết nối, phạm vi và kết quả gần nhất của từng nguồn (ảnh chụp màn hình dùng giao diện tiếng Trung)](/assets/manual/foundation/user-sync-sources-zh.webp)

## Trước khi bắt đầu

1. Đăng ký plugin đồng bộ người dùng và plugin LDAP trong thư mục ứng dụng, rồi khởi động lại ứng dụng:

   ```bash
   pnpm nocobase plugin register user-sync auth-ldap
   ```

2. Chuẩn bị một tài khoản dịch vụ đọc được thư mục. Tài khoản này phải thấy được mọi người dùng và đơn vị tổ chức (OU) cần đồng bộ cùng các thuộc tính của chúng. Chỉ cần quyền đọc.
3. Cấp quyền **Manage user sync** cho người thực hiện trong [Vai trò và phân quyền](roles-and-permissions.md). Người có quyền này có thể tạo và liên kết tài khoản, cũng như thay đổi mọi phòng ban, vì vậy chỉ cấp cho quản trị viên phụ trách dữ liệu tổ chức.

Để đồng bộ phòng ban, bạn còn cần plugin phòng ban, đã có sẵn trong mẫu mặc định. Nếu không có plugin này, bạn vẫn có thể chỉ đồng bộ người dùng.

## Thêm nguồn

Quản lý nguồn trên trang này. Các thiết lập được lưu trong cơ sở dữ liệu. Hãy thêm nguồn trước đây chỉ có trong `config.yml`. Nếu có lịch sử đồng bộ, hãy nhờ quản trị viên chuyển nguồn với ID ban đầu trước.

Mỗi nguồn ứng với một thư mục hoặc một phần của thư mục. Trong tab **Sources**, nhấp **Add source**, nhập tên, chọn loại nguồn **LDAP / Active Directory**, rồi chọn cách kết nối:

| | Link existing authenticator (khuyến nghị) | Standalone |
| --- | --- | --- |
| Cài đặt kết nối | Dùng cài đặt của phương thức đăng nhập LDAP trong [Xác thực](authentication.md) | Nhập riêng trong nguồn |
| Đăng nhập LDAP sau khi đồng bộ | Được, tài khoản đã được liên kết khi đồng bộ | Không, chỉ đồng bộ người dùng và phòng ban |
| Họ tên và email | Theo **Update the name at sign-in** và **Update the email at sign-in** của phương thức đăng nhập | Cập nhật họ tên, không cập nhật email |
| Bộ quyền của tài khoản mới | Cấp theo cài đặt của phương thức đăng nhập | Chỉ có quyền mặc định của hệ thống |

Sau khi đã ghi dữ liệu, bạn không thể đổi cách kết nối, phương thức đăng nhập và thuộc tính ID bên ngoài nữa.

Xóa trình xác thực sẽ làm gián đoạn đồng bộ. Hãy tạo lại với cùng tên, loại và thuộc tính ID ngoài. Chỉ cần xác nhận thay đổi thuộc tính khi có tài khoản đã liên kết.

### Liên kết phương thức đăng nhập có sẵn

1. Mở **System settings › Authentication**, nhấp **+** ở góc trên bên phải danh sách phương thức đăng nhập và chọn **LDAP / Active Directory**.
2. Nhập loại thư mục, máy chủ, gốc tìm kiếm người dùng và tài khoản dịch vụ. Nếu máy chủ dùng chứng chỉ nội bộ, hãy nhập cả chứng chỉ CA.
3. Nhấp **Test connection**. Khi thấy "The connection works.", nhấp **Add and turn on**.
4. Quay lại biểu mẫu thêm nguồn và chọn phương thức đăng nhập này. DN gốc và bộ lọc người dùng được điền tự động.

![Thêm nguồn đồng bộ: sau khi chọn loại LDAP và phương thức đăng nhập có sẵn, DN gốc và bộ lọc người dùng được điền tự động](/assets/manual/foundation/user-sync-source-zh.webp)

Mỗi phương thức đăng nhập chỉ dùng được cho một nguồn. Khi phương thức đăng nhập bị tắt, nguồn liên kết với nó vẫn đồng bộ được.

### Kết nối độc lập

Phù hợp với thư mục chỉ cần đồng bộ, không cần đăng nhập LDAP. Nhập loại thư mục, thuộc tính ID bên ngoài, máy chủ và tài khoản dịch vụ, rồi nhấp **Test connection** để kiểm tra.

Địa chỉ máy chủ phải dùng `ldaps://`, hoặc `ldap://` được mã hóa bằng StartTLS. Khi đổi địa chỉ máy chủ về sau, bạn cần nhập lại mật khẩu.

### Phạm vi đồng bộ và liên kết tài khoản

| Cài đặt | Tác dụng |
| --- | --- |
| **Base DN** | Chỉ đọc người dùng và phòng ban nằm dưới vị trí này. Bản thân vị trí này không trở thành phòng ban |
| **User filter** | Quyết định mục nào được coi là người dùng. Nếu tự viết bộ lọc cho Active Directory, bạn cần tự loại trừ tài khoản máy tính |
| **Link users by username**, **Link users by email** | Tự động liên kết tài khoản có sẵn khi tên đăng nhập hoặc email trùng khớp và họ tên cũng giống nhau. Khi tắt, quản trị viên xác nhận từng trường hợp |
| **Create accounts for new users** | Khi tắt, chỉ liên kết và cập nhật tài khoản có sẵn. Phải bật nếu cả hai cài đặt trên đều tắt |
| **Parent department** | Phòng ban chứa các phòng ban của nguồn. Nếu để trống, chúng nằm ở cấp cao nhất |
| **Create a department** | Khi lưu nguồn, hệ thống tạo phòng ban dưới cấp trên đã chọn. Hãy chọn tên khác nếu có phòng ban trùng tên ở cùng cấp. |

Khi có nhiều nguồn, bạn nên đặt phòng ban cấp trên và bật **Create a department** cho mỗi nguồn thêm sau, trước lần đồng bộ đầu tiên của nó. Ví dụ, đặt mọi phòng ban của thư mục nhà máy vào "Trụ sở chính / Nhà máy Tô Châu" thì chúng sẽ không xung đột với phòng ban cùng tên ở trụ sở.

![Chọn phòng ban cấp trên "总公司" (Trụ sở chính) cho nhà máy Tô Châu và tạo phòng ban "苏州工厂" (Nhà máy Tô Châu) bên dưới](/assets/manual/foundation/user-sync-scope-zh.webp)

## Thực hiện đồng bộ

Với nguồn mới, nhấp **Save and start sync**. Với nguồn có sẵn, chọn **Start sync** trong menu ở cuối hàng. Nếu bạn rời trang trước khi nhấp **Confirm and write**, lần đồng bộ sẽ bị hủy và không có dữ liệu nào thay đổi.

Nguồn không đồng bộ phòng ban sẽ không có bước kiểm tra phòng ban; nguồn không đồng bộ người dùng sẽ không có bước kiểm tra người dùng. Bước không có gì cần kiểm tra sẽ được bỏ qua.

### Đọc dữ liệu

Toàn bộ thư mục được đọc theo từng trang. Nếu mất kết nối, bị từ chối quyền hoặc chạm giới hạn trả về của máy chủ, quá trình đồng bộ sẽ dừng và nêu lý do. Không có dữ liệu nào được ghi và cũng không tạo lịch sử.

### Kiểm tra phòng ban

Khi phòng ban của nguồn trùng tên với phòng ban có sẵn cùng cấp, hãy chọn cách xử lý tại đây:

![Kiểm tra phòng ban: phòng ban có sẵn "市场部" (Tiếp thị) được đổi tên thành "市场部（原）" (Tiếp thị, cũ), phòng ban của nguồn được đồng bộ](/assets/manual/foundation/user-sync-review-departments-zh.webp)

| Cách xử lý | Kết quả | Lần đồng bộ sau |
| --- | --- | --- |
| **Rename existing** | Phòng ban của nguồn được đồng bộ. Phòng ban có sẵn nhận tên mới, giữ nguyên thành viên và quyền | Không hỏi lại |
| **Ignore this time** (mặc định) | Phòng ban này và các cấp dưới không được đồng bộ. Người dùng trong đó vẫn được đồng bộ nhưng không gán phòng ban này | Hỏi lại |
| **Always ignore** | Như trên | Không hỏi lại. Có thể khôi phục trong cài đặt của nguồn |

Hai phòng ban không bao giờ bị gộp. Phòng ban do nguồn khác đồng bộ thì không đổi tên được. Muốn giữ cả hai, hãy đặt phòng ban cấp trên cho một trong hai nguồn.

### Kiểm tra người dùng

Khi tên đăng nhập hoặc email trùng với tài khoản có sẵn nhưng chưa chắc là cùng một người, quản trị viên sẽ chọn:

![Kiểm tra người dùng: 张薇 và 张伟 trùng tên đăng nhập nhưng khác họ tên, quản trị viên quyết định liên kết, tạo mới hay bỏ qua](/assets/manual/foundation/user-sync-review-users-zh.webp)

- **Link to existing account**: đúng là cùng một người. Từ đó hệ thống nhận diện theo ID bên ngoài, đổi tên cũng không nhầm.
- **Create account**: là hai người khác nhau. Tên đăng nhập đã có người dùng thì để trống, email đã có người dùng thì thay bằng địa chỉ tạm không nhận được thư.
- **Ignore this time** (mặc định): lần này không ghi, lần sau hỏi lại.
- **Always ignore**: từ nay luôn bỏ qua. Có thể khôi phục trong cài đặt của nguồn.

**Link in bulk** áp dụng cho mọi người dùng đang được lọc có email trùng khớp, kể cả khi khác họ tên. Nếu nhiều người dùng chung một email, hãy kiểm tra từng người trước.

Không thể liên kết tài khoản quản trị viên hệ thống, tài khoản dịch vụ và tài khoản đã xóa.

### Xem trước thay đổi

Phần xem trước hiển thị cơ cấu phòng ban sau khi đồng bộ, và cho biết mỗi người dùng sẽ được tạo mới, liên kết, cập nhật, bỏ qua hay chỉ nhắc nhở. Nhấp **Back** nếu cần điều chỉnh. Khi mọi thứ đã đúng, nhấp **Confirm and write**.

![Xem trước thay đổi: phòng ban hiển thị theo cấp bậc sau khi đồng bộ, đánh dấu phòng ban mới và đổi tên](/assets/manual/foundation/user-sync-preview-zh.webp)

Trong lần đồng bộ đầu tiên, hoặc ngay sau khi đổi tài khoản dịch vụ, DN gốc hay bộ lọc, hãy chú ý xem có mục "Not found in the source" bất thường nào không.

### Hoàn tất

Bạn có thể rời trang trong khi dữ liệu đang được ghi; quá trình ghi vẫn tiếp tục. Trang hoàn tất tổng hợp kết quả và liệt kê những điều cần lưu ý:

![Đồng bộ hoàn tất: tạo mới 23, liên kết 1, bỏ qua 1, kèm người dùng bị bỏ qua lần này](/assets/manual/foundation/user-sync-done-zh.webp)

- **Error**: chưa được ghi. Xử lý theo hướng dẫn rồi đồng bộ lại. Nội dung đã ghi sẽ không bị tạo trùng.
- **Ignore this time**: lần đồng bộ sau sẽ hỏi lại.
- **Reminder**: trạng thái ở nguồn và ứng dụng không khớp. Ví dụ, người dùng đã bị vô hiệu hóa trong thư mục nhưng vẫn đăng nhập được vào hệ thống này, hoặc không tìm thấy trong nguồn ("Not found in the source"). Việc đồng bộ không xử lý những mục này. Quản trị viên quyết định vô hiệu hóa, kích hoạt hay xóa.

**Hoàn tất khi**: bạn bắt đầu đồng bộ lại và trang hiển thị "Everything is up to date". Mục đã bỏ qua lần này sẽ được hỏi lại, và lời nhắc chưa xử lý vẫn tiếp tục được liệt kê.

## Xem lịch sử đồng bộ

Mỗi lần đồng bộ đã xác nhận đều được lưu trong tab **History**, có thể lọc theo nguồn và kết quả. Nhấp vào thời gian để xem số lượng đã đọc, thay đổi của phòng ban và kết quả của từng người dùng.

![Chi tiết đồng bộ: kết quả, người thực hiện, số lượng đã đọc và thay đổi của từng phòng ban](/assets/manual/foundation/user-sync-record-zh.webp)

| Kết quả | Ý nghĩa |
| --- | --- |
| **Succeeded** | Không có lỗi. Mục bị bỏ qua và lời nhắc không ảnh hưởng đến kết quả |
| **Partly succeeded** | Một số mục chưa được ghi, phần còn lại đã được ghi |
| **Failed** | Quá trình ghi bị gián đoạn, hoặc mọi mục cần ghi đều thất bại |

Khi xóa nguồn, người dùng, phòng ban đã đồng bộ và lịch sử vẫn được giữ lại.

## Khi đã có tài khoản tạo thủ công

Nếu ứng dụng đã có tài khoản tạo thủ công, hãy đồng bộ trước rồi mới mở đăng nhập LDAP. Nếu mở đăng nhập trước, theo cài đặt mặc định, nhân viên có email trùng với tài khoản có sẵn sẽ không đăng nhập được, còn người có email khác sẽ nhận một tài khoản mới và về sau không tự động gộp với tài khoản cũ.

### Đồng bộ trước

1. Thêm phương thức đăng nhập LDAP trong **Authentication**. Phương thức này được bật ngay khi thêm, vì vậy hãy chọn **Turn off** trong menu của nó ngay sau đó.
2. Thêm nguồn liên kết với phương thức đăng nhập này và bắt đầu đồng bộ.
3. Trong **Review users**, xác nhận từng tài khoản khác họ tên. Nếu tài khoản cũ không có tên đăng nhập và email lại khác với thư mục, hãy bổ sung tên đăng nhập trước. Nếu không, hệ thống sẽ tạo tài khoản mới.

### Sau đó mở đăng nhập

1. Xem chi tiết đồng bộ và kiểm tra kết quả của các tài khoản cũ là "Linked".
2. Quay lại **Authentication** và bật phương thức đăng nhập LDAP này.
3. Đăng nhập bằng tài khoản của một nhân viên đã liên kết và kiểm tra rằng bạn vào đúng tài khoản cũ.

## LDAP / Active Directory

Phòng ban lấy từ các đơn vị tổ chức (OU) trong thư mục, và phòng ban chính của người dùng là OU cấp trên gần nhất. Các vùng chứa có sẵn của Active Directory như `Users` không phải là OU nên không trở thành phòng ban; người dùng nằm trực tiếp trong đó sẽ không có phòng ban. Phòng ban được thêm thủ công vẫn được giữ dưới dạng kiêm nhiệm.

### Nhiều phương thức đăng nhập

Khi trụ sở và nhà máy có thư mục riêng, hãy thêm phương thức đăng nhập và nguồn cho từng thư mục. Sau khi cùng một người được liên kết với một tài khoản, họ có thể đăng nhập bằng cả hai thư mục. Họ tên, email và phòng ban chính do nguồn liên kết trước cập nhật, còn phòng ban của nguồn kia là kiêm nhiệm. Muốn thư mục nào chịu trách nhiệm cập nhật thì đồng bộ thư mục đó trước.

Những phần do máy chủ khác lưu giữ, chẳng hạn miền con của Active Directory, không được đọc tự động. Phần xem trước liệt kê các vị trí chưa đọc được, và lần đồng bộ đó không báo bất kỳ ai là "Not found in the source". Nếu cần dữ liệu này, hãy thêm nguồn khác cho máy chủ tương ứng. Miền con và tham chiếu giữa các máy chủ (referral) chưa được kiểm thử trong môi trường Windows AD thực tế, vì vậy hãy kiểm tra kỹ phần xem trước và số lượng đã đọc trong lần đồng bộ đầu tiên.

### Quyền của tài khoản dịch vụ

Thông thường, thư mục sẽ ẩn những gì tài khoản dịch vụ không có quyền xem thay vì báo lỗi. Khi đó việc đồng bộ trông vẫn bình thường nhưng thiếu một số người dùng và phòng ban. Những mục từng được đồng bộ sẽ bị báo "Not found in the source".

Khi gặp thông báo này, trước tiên hãy so sánh **Read** trong chi tiết đồng bộ với số lượng thực tế trong thư mục, rồi kiểm tra quyền đọc của tài khoản dịch vụ đối với các OU liên quan. Chỉ vô hiệu hóa tài khoản hoặc xóa phòng ban sau khi chắc chắn người đó đã nghỉ việc hoặc phòng ban đã giải thể.

### Họ tên từ nhiều nguồn

Khi họ tên của cùng một người khác nhau ở hai thư mục, chỉ bật **Update the name at sign-in** trong một phương thức đăng nhập, là phương thức liên kết với nguồn chịu trách nhiệm cập nhật họ tên. Nếu bật ở cả hai, tài khoản sẽ đổi theo họ tên của thư mục dùng để đăng nhập.

## Đổi thư mục hoặc thuộc tính ID bên ngoài

Người dùng và phòng ban được nhận diện theo ID bên ngoài. Khi ID này thay đổi, cùng một người sẽ bị coi là người dùng mới, vì vậy đừng sửa trực tiếp nguồn đã đồng bộ.

Nếu chỉ địa chỉ máy chủ thay đổi còn thư mục vẫn như cũ, bạn chỉ cần sửa địa chỉ máy chủ. Quan hệ đối ứng không bị ảnh hưởng.

### Đổi thư mục

1. Thêm phương thức đăng nhập và nguồn cho thư mục mới, rồi chọn **Save only**. Đừng sửa địa chỉ cũ thành địa chỉ của thư mục mới.
2. Kiểm tra các tài khoản có sẵn và bổ sung tên đăng nhập cho những tài khoản vừa không có tên đăng nhập vừa dùng email tạm.
3. Xóa nguồn cũ. Tài khoản, phòng ban và lịch sử vẫn được giữ lại. Khi nguồn cũ còn tồn tại, phòng ban của nó không đổi tên được.
4. Đồng bộ nguồn mới. Người dùng có cùng tên đăng nhập hoặc email và cùng họ tên sẽ tự động được liên kết với tài khoản cũ. Xác nhận những người còn lại trong **Review users**.
5. Phòng ban của thư mục mới được tạo riêng. Khi trùng tên, hãy chọn **Rename existing**. Thiết lập quyền và trưởng phòng ban cho phòng ban mới, rồi xóa phòng ban cũ bắt đầu từ cấp thấp nhất.

Quy trình này chưa được kiểm thử trọn vẹn từ đầu đến cuối. Hãy chạy thử trong môi trường kiểm thử và xác nhận các tài khoản được đối ứng đúng trước khi áp dụng cho môi trường chính thức.

### Đổi thuộc tính ID bên ngoài

Nếu bạn đổi thuộc tính ID bên ngoài của phương thức đăng nhập trong **Authentication** sau khi đã ghi dữ liệu, các tài khoản đã liên kết có thể không đăng nhập được. Nguồn liên kết cũng hiển thị "The external ID attribute was changed" và không đồng bộ được nữa.

- **Đổi nhầm**: khôi phục giá trị ban đầu. Nguồn hoạt động lại ngay và quan hệ đối ứng cũ vẫn còn hiệu lực.
- **Thực sự cần đổi**: giữ nguyên phương thức đăng nhập cũ và thêm một phương thức mới với thuộc tính mới. Sau đó làm theo [Đổi thư mục](#đổi-thư-mục) để thêm nguồn mới, xóa nguồn cũ và đồng bộ. Khi nhân viên đã đăng nhập được bằng phương thức mới, hãy tắt phương thức cũ.

Nguồn chưa từng ghi dữ liệu thì có thể sửa trực tiếp.

### Làm lần đồng bộ cũ mất hiệu lực

Nếu bạn đổi phương thức đăng nhập, cách kết nối hoặc thuộc tính ID bên ngoài của nguồn khi một lần đồng bộ đang dừng ở bước kiểm tra hay xem trước, lần đồng bộ đó sẽ mất hiệu lực. Tuy nhiên, nếu sau đó bạn đổi lại giá trị ban đầu, lần đồng bộ này vẫn có thể tiếp tục và ghi dữ liệu đã đọc trước khi thay đổi.

Nếu không muốn dùng lần đồng bộ đó nữa, nhấp **Cancel sync**. Nếu nó đang mở trên trang của người khác, hãy chọn lại **Start sync** trong menu của nguồn. Khi lần đồng bộ mới bắt đầu, lần cũ sẽ báo rằng đã có lần đồng bộ mới và nó không còn hiệu lực, nên không ghi được nữa.

## Quy mô và giới hạn

- Mỗi lần đồng bộ đọc tối đa **10.000 người dùng và 2.500 phòng ban**. Nếu vượt quá, hãy chia thành nhiều nguồn với các DN gốc khác nhau. Nếu chỉ người dùng vượt quá, bạn cũng có thể chia bằng các bộ lọc người dùng khác nhau. Mỗi phương thức đăng nhập chỉ dùng cho một nguồn, nên mỗi nguồn cần phương thức đăng nhập riêng hoặc dùng chế độ Standalone.
- Tại một thời điểm, một ứng dụng chỉ ghi được từ một nguồn.
- Trong khi ghi phòng ban, người khác phải chờ khi lưu phòng ban, dữ liệu càng nhiều thì chờ càng lâu. Hãy thực hiện lần đồng bộ đầu tiên và các thay đổi lớn ngoài giờ cao điểm.
- Không hỗ trợ đồng bộ theo lịch, gộp phòng ban của nguồn vào phòng ban có sẵn, và hoàn tác lần đồng bộ đã ghi.
- Bộ quyền ứng với nhóm LDAP không được cập nhật khi đồng bộ mà vẫn cập nhật khi người dùng đăng nhập.
- Chỉ Active Directory mới cho biết người dùng đã bị vô hiệu hóa hay chưa.

> [!NOTE] Lần đồng bộ đầu tiên ngay sau khi nhập hàng loạt người dùng
> Với PostgreSQL, nếu bạn đồng bộ ngay sau khi nhập nhiều người dùng bằng cách khác, số liệu thống kê của cơ sở dữ liệu có thể chưa được cập nhật. Khi đó việc ghi phòng ban sẽ chậm hơn, người khác phải chờ lâu hơn khi lưu phòng ban hoặc được yêu cầu thử lại sau. Hãy chờ số liệu thống kê tự cập nhật, hoặc nhờ quản trị viên cơ sở dữ liệu chạy `ANALYZE` trước khi đồng bộ.

## Vấn đề thường gặp

| Hiện tượng | Cách xử lý |
| --- | --- |
| Hiển thị "No sync source available" | Đăng ký plugin cung cấp nguồn, chẳng hạn plugin LDAP, rồi khởi động lại ứng dụng |
| Có dấu chấm than đỏ trước tên nguồn và không bắt đầu đồng bộ được | Trỏ chuột hoặc chạm vào biểu tượng để xem lý do, chẳng hạn phương thức đăng nhập đã bị gỡ hoặc phòng ban cấp trên đã bị xóa |
| "The base DN does not exist, another server holds it, or the service account cannot see it." | Kiểm tra chính tả của DN gốc và quyền của tài khoản dịch vụ |
| "The server limits how much it returns" | Nhờ quản trị viên thư mục tăng giới hạn cho tài khoản dịch vụ, hoặc thu hẹp phạm vi đồng bộ |
| Nhiều nhân viên đang làm việc bị báo "Not found in the source" | Trước tiên hãy kiểm tra [quyền của tài khoản dịch vụ](#quyền-của-tài-khoản-dịch-vụ), DN gốc và bộ lọc. Đừng vội vô hiệu hóa tài khoản |
| Người khác "started a new sync" | Mỗi ứng dụng chỉ giữ lần đồng bộ chưa xác nhận mới nhất. Hãy trao đổi với người đó rồi bắt đầu lại |
| Phòng ban chỉnh thủ công bị khôi phục sau khi đồng bộ | Tên và cấp trên của phòng ban đã đồng bộ, cùng phòng ban chính của người dùng, đều theo nguồn, nên hãy sửa trong thư mục. Muốn chuyển tất cả sang chỗ khác, hãy đổi phòng ban cấp trên của nguồn |
| Tài khoản mới không có tên đăng nhập | Tên đăng nhập trong thư mục đã có người dùng hoặc không đúng quy tắc, chẳng hạn chứa dấu gạch nối. Hãy bổ sung trong [Người dùng](users.md). Quan hệ đối ứng không bị ảnh hưởng |
| Lưu phòng ban phải chờ lâu hoặc được yêu cầu thử lại sau | Chờ lần ghi hiện tại hoàn tất rồi lưu lại. Nếu vừa nhập hàng loạt người dùng, xem [Quy mô và giới hạn](#quy-mô-và-giới-hạn) |

## Tài liệu liên quan

- Quản lý tài khoản và vô hiệu hóa thành viên đã nghỉ việc: [Người dùng](users.md)
- Quản lý phòng ban, kiêm nhiệm và trưởng phòng ban: [Cơ cấu tổ chức](organization.md)
- Quản lý phương thức đăng nhập: [Xác thực](authentication.md)
- Kết nối hệ thống nhân sự và hệ thống khác: [Phát triển nguồn đồng bộ người dùng](../../develop/plugins/extensions/user-sync-source.md)
