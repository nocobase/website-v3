---
title: Thành viên và vai trò
metaDescription: Mời và quản lý thành viên Studio, tra cứu ma trận phân quyền của các vai trò mặc định, cấu hình vai trò tùy chỉnh và nắm rõ ranh giới quyền hạn của agent.
---

Mô hình kiểm soát truy cập theo vai trò của Studio giúp đội nhóm quản lý thống nhất quy trình thêm thành viên, trạng thái tài khoản và phạm vi thao tác — kiểm soát chính xác những gì mỗi thành viên và agent được phép truy cập trên dự án, nhiệm vụ, runtime, kho tri thức và cài đặt hệ thống. Toàn bộ chức năng quản lý thành viên và vai trò nằm tại **Settings › Members & permissions**. Với các thiết lập mặc định toàn không gian làm việc như tiền tố mã nhiệm vụ, vai trò mặc định cho thành viên mới và nhãn dùng chung, xem [Cài đặt không gian làm việc](workspace.md).

![Xem danh sách tài khoản thành viên, vai trò và trạng thái](https://static-docs.nocobase.com/studio-en-members-20261111-normal-2x.webp)

## Mời thành viên

Quản trị viên (Admin) và chủ sở hữu (Owner) có thể mời thành viên mới tại **Settings › Members & permissions › Members**. Để Studio tự động gửi email mời, trước tiên hãy cấu hình địa chỉ công khai và dịch vụ gửi mail trong `config.yml`; xem [Thông báo](notifications.md#invitation-email).

1. Mở **Settings › Members & permissions › Members** và nhấp **Invite members**.
2. Nhập một hoặc nhiều địa chỉ email, phân tách bằng dấu xuống dòng, dấu phẩy hoặc khoảng trắng (tối đa 50 địa chỉ mỗi lượt).
3. Chọn các dự án muốn thêm người được mời làm thành viên dự án, sau đó nhấp **Send invitations**.

![Nhập email thành viên và chọn dự án tham gia](https://static-docs.nocobase.com/studio-en-invite-20261111-normal-2x.webp)

Nếu chưa cấu hình dịch vụ gửi mail hoặc quá trình gửi email thất bại, Studio sẽ hiển thị **Email not sent**. Bạn có thể nhấp **Copy invitation link** để gửi trực tiếp liên kết mời. Liên kết mời có hiệu lực trong 7 ngày. Khi người được mời mở liên kết, nhập tên và đặt mật khẩu, họ sẽ tự động tham gia với vai trò mặc định đã cấu hình trong [Cài đặt không gian làm việc](workspace.md).

<span id="personal-settings"></span>

## Chấp nhận lời mời và cài đặt cá nhân

Khi nhận được liên kết mời, thành viên xác nhận email được mời, nhập tên hiển thị và đặt mật khẩu (tối thiểu 8 ký tự) để đăng nhập. Nếu email đó đã có tài khoản từ trước, hãy đăng nhập vào tài khoản hiện có trước khi mở liên kết mời.

Sau khi đăng nhập, nhấp vào ảnh đại diện ở góc trên bên phải và mở **Account settings** để cấu hình bảy mục cá nhân:

| Mục | Nội dung có thể cấu hình |
| --- | --- |
| Profile | Cập nhật tên hiển thị và tên người dùng. Liên hệ chủ sở hữu không gian làm việc nếu cần đổi địa chỉ email liên kết |
| Account & security | Đổi mật khẩu đăng nhập. Khi lưu, hệ thống tự động đăng xuất toàn bộ phiên đang hoạt động trên các thiết bị khác |
| Preferences | Chuyển đổi ngôn ngữ giao diện, giao diện màu và mật độ hiển thị; tự động đồng bộ giữa các phiên đăng nhập |
| Notifications | Bật/tắt âm báo, thông báo trên máy tính và thông báo đẩy trên thiết bị (thông báo đẩy yêu cầu HTTPS; trên iPhone, cần thêm Studio vào màn hình chính từ Safari trước — xem [Thông báo](notifications.md)) |
| Agent | Thiết lập **Runner preference** (**Auto**, **Prefer shared runtimes** hoặc **Prefer personal runtimes**) và **Commit attribution** (mặc định theo cài đặt của dự án; có thể tùy chọn ghi nhận agent là đồng tác giả commit) |
| API keys | Tạo [khóa cá nhân](api-keys.md) để gọi API của Studio dưới danh tính của chính bạn |
| Git | Kết nối tài khoản Git cá nhân (qua OAuth, mã thiết bị hoặc personal access token, tùy cấu hình tại [Tích hợp nền tảng Git](../configure/git.md)) để các thao tác push branch, tạo PR và merge được ghi nhận dưới tài khoản cá nhân của bạn |

![Cấu hình ngôn ngữ giao diện và tùy chọn hiển thị](https://static-docs.nocobase.com/studio-en-preferences-20261111-normal-2x.webp)

![Cài đặt Git cá nhân và điều kiện kết nối](https://static-docs.nocobase.com/studio-en-personal-git-20261111-normal-2x.webp)

Việc ủy quyền Git cá nhân là tùy chọn. Với các kho mã nguồn đã kết nối trong Studio, agent trong nhiệm vụ và **My Sessions** dùng thứ tự **ủy quyền Git cá nhân → kết nối của đội / tổ chức** và không chuyển về đăng nhập cục bộ của runner (xem [Thứ tự ưu tiên thông tin xác thực Git](../configure/git.md#git-credential-order)). Sau khi hoàn tất thiết lập tài khoản, thành viên có thể bắt đầu cộng tác ngay trong [My sessions](../join/runner-agent.md) hoặc [Gửi yêu cầu](../use/raise-a-request.md).

## Quản lý tài khoản

Danh sách thành viên hỗ trợ tìm kiếm theo tên hiển thị, tên người dùng hoặc email, đồng thời lọc giữa tài khoản đang hoạt động và tài khoản đã vô hiệu hóa.

| Thao tác tài khoản | Vai trò được phép mặc định |
| --- | --- |
| Xem danh sách thành viên và vai trò | Member, Admin, Owner, System Admin |
| Mời thành viên, gán vai trò, định nghĩa vai trò | Admin, Owner, System Admin |
| Sửa hồ sơ tài khoản khác, vô hiệu hóa/kích hoạt lại tài khoản, đặt lại mật khẩu người khác | Owner, System Admin |
| Cấp hoặc thu hồi vai trò Owner | Owner, System Admin |

- **Vô hiệu hóa và kích hoạt lại**: Vô hiệu hóa một tài khoản sẽ lập tức chặn đăng nhập, chấm dứt các phiên đang hoạt động và thu hồi hiệu lực mọi [khóa API](api-keys.md) cá nhân của thành viên đó, đồng thời vẫn giữ nguyên toàn bộ lịch sử nhiệm vụ, bình luận và commit. Bạn có thể kích hoạt lại tài khoản bất cứ lúc nào để khôi phục quyền truy cập.
- **Đổi và đặt lại mật khẩu**: Thành viên tự đổi mật khẩu tại **Account settings › Account & security**. Owner và System Admin có thể đặt lại mật khẩu cho thành viên khác ngay trong danh sách thành viên.
- **Bảo vệ tài khoản đặc quyền cao**: Studio ngăn việc gỡ bỏ Owner cuối cùng. Chỉ System Admin mới có thể chỉnh sửa tài khoản System Admin, và chỉ Owner hoặc System Admin mới có thể chỉnh sửa tài khoản Owner.

## Vai trò mặc định và ma trận phân quyền

Studio tích hợp sẵn bốn vai trò mặc định, bao phủ từ cộng tác hằng ngày đến quản trị toàn bộ hệ thống:

| Vai trò | Trách nhiệm |
| --- | --- |
| Member | Gửi, theo dõi và nghiệm thu nhiệm vụ trong các dự án được truy cập, quản lý dự án do mình phụ trách và kết nối/bảo trì runtime cá nhân |
| Admin | Quản lý cài đặt không gian làm việc, runtime dùng chung, agent, kết nối Git, khóa cấp tổ chức, nhật ký chẩn đoán, lời mời thành viên và vai trò |
| Owner | Toàn bộ quyền của Admin cộng thêm quyền sửa hồ sơ thành viên, vô hiệu hóa hoặc kích hoạt tài khoản, đặt lại mật khẩu người khác và cấp/thu hồi vai trò Owner |
| System Admin | Tài khoản quản trị khởi tạo ban đầu với toàn quyền cấp hệ thống; vai trò và trạng thái tài khoản này được hệ thống bảo vệ và không thể sửa trong danh sách vai trò thông thường |

Bảng dưới đây tóm tắt phân quyền mặc định cho các thao tác nghiệp vụ và hệ thống phổ biến theo từng vai trò tích hợp sẵn:

| Nhóm thao tác | Member | Admin | Owner | System Admin |
| --- | --- | --- | --- | --- |
| Xem và xử lý nhiệm vụ | Các dự án được truy cập và nhiệm vụ liên quan | Tất cả | Tất cả | Tất cả |
| Cài đặt dự án và kho tri thức dự án | Các dự án mình phụ trách | Tất cả | Tất cả | Tất cả |
| Xóa dự án và nhiệm vụ | Không được phép | Được phép | Được phép | Được phép |
| Quản lý kho tri thức hệ thống | Chỉ khi được cấp quyền | Tất cả | Tất cả | Tất cả |
| Runtime | Kết nối và bảo trì runtime cá nhân | Quản lý runtime dùng chung | Quản lý runtime dùng chung | Tất cả |
| Cấu hình agent và skill | Sử dụng các năng lực đã bật | Quản lý | Quản lý | Quản lý |
| Kết nối Git và khóa cấp tổ chức | Không được phép | Quản lý | Quản lý | Quản lý |
| Khóa API cá nhân | Điều khiển theo nút bật/tắt của vai trò | Được phép | Được phép | Được phép |
| Xuất nhật ký chẩn đoán | Không được phép | Được phép | Được phép | Được phép |
| Mời thành viên và quản lý vai trò | Không được phép | Được phép | Được phép | Được phép |
| Sửa hồ sơ người khác, vô hiệu hóa tài khoản, đặt lại mật khẩu người khác | Không được phép | Không được phép | Được phép | Được phép |
| Cấp hoặc thu hồi vai trò Owner | Không được phép | Không được phép | Được phép | Được phép |

Ngay cả khi một Member thông thường được cấp quyền thao tác trên nhiệm vụ, phạm vi truy cập vẫn bị giới hạn bởi **phạm vi hiển thị của dự án** — họ chỉ nhìn thấy các dự án công khai hoặc dự án mà mình là thành viên.

## Vai trò tùy chỉnh

Để kiểm soát truy cập chi tiết hơn, hãy mở **Settings › Members & permissions › Roles** để tạo vai trò mới hoặc nhân bản một vai trò mặc định làm điểm khởi đầu, sau đó tùy chỉnh phân quyền theo ba nhóm: **Pages**, **Settings** và **Business actions**.

![Xem và quản lý các vai trò của đội nhóm](https://static-docs.nocobase.com/studio-en-roles-20261111-normal-2x.webp)

- **Phạm vi thao tác nghiệp vụ**: Thường gồm ba mức **None**, **Related** và **All**. Ý nghĩa cụ thể của **Related** tùy thuộc vào từng thao tác và được mô tả trực tiếp ngay trong trình chỉnh sửa phân quyền (chẳng hạn chỉ áp dụng cho các dự án mà thành viên là trưởng dự án).
- **Kết hợp quyền trang và quyền cài đặt**: Quyền trang kiểm soát việc hiển thị mục điều hướng, còn quyền nghiệp vụ và quyền cài đặt kiểm soát năng lực đọc/ghi thực tế. Ví dụ, để cho phép thành viên dùng các trang Agents, Runtimes, Skills hoặc Usage, trước tiên hãy cấp quyền truy cập trang, sau đó cấp quyền đọc hoặc quản lý đối với các cài đặt cụ thể (như đơn giá model) khi cần.
- **Điều kiện trước khi xóa vai trò**: Trước khi xóa một vai trò, hãy chuyển toàn bộ thành viên đang giữ vai trò đó sang vai trò khác và đảm bảo vai trò này không được chọn làm **Default role for new members**.
- **Kiểm soát chặt quyền quản lý vai trò**: Bất kỳ ai có quyền định nghĩa hoặc gán vai trò đều có thể tự cấp đặc quyền cao hơn cho bản thân hoặc người khác. Chỉ nên giao quyền này cho những quản trị viên chịu trách nhiệm quản trị truy cập.

<span id="agent-permission-boundaries"></span>

## Ranh giới quyền hạn của agent

Mỗi khi một agent chạy nhiệm vụ hoặc phiên làm việc, nó đồng thời chịu ràng buộc bởi **quyền hiện tại của người khởi tạo** và **danh sách thao tác được phép dành riêng cho agent** (nhiệm vụ thường chạy dưới danh nghĩa người phụ trách nhiệm vụ; phiên làm việc chạy dưới danh nghĩa thành viên đã mở phiên). Agent không bao giờ vượt quá quyền của người khởi tạo hay tự thực hiện các thao tác rủi ro cao hoặc thao tác phê duyệt vốn chỉ dành cho con người:

| Năng lực | Lead Agent | Execution Agent | Chi tiết |
| --- | --- | --- | --- |
| Chuyển trạng thái nhiệm vụ | Chỉ chuyển giữa **In progress**, **Blocked** và **In review** | Không thể đổi trạng thái nhiệm vụ | Nhiệm vụ ở Backlog cần con người nhấp **Start**; việc nghiệm thu yêu cầu người phụ trách xác nhận hoặc tất cả PR liên kết đã được merge |
| Branch, push và PR | Điều phối và phân công | Có thể commit branch, push code và mở PR | Không thể thay con người nghiệm thu nhiệm vụ hoặc merge PR |
| Xuất bản bản xem trước PR | Điều phối và phân công | Tùy cấu hình kho mã nguồn | Do Execution Agent xuất bản khi kho mã nguồn dùng chế độ **Agent build**; xem [Bản xem trước PR](../configure/pr-previews.md) |
| Thao tác trên kho tri thức | Đọc, chỉnh sửa và quản lý trong phạm vi quyền của người khởi tạo | Đọc, chỉnh sửa và quản lý trong phạm vi quyền của người khởi tạo | Không thể thay con người lưu trữ (archive) mục tri thức; có thể đề xuất lưu tệp đính kèm qua `nb-studio kb offer` — xem [Kho tri thức](../project/knowledge-base.md) |
| Bộ nhớ dự án | Đọc để lấy ngữ cảnh | Cập nhật cùng PR của nhiệm vụ | Được bồi đắp liên tục thông qua quá trình review và merge PR; xem [Bộ nhớ dự án](../project/project-memory.md) |
| Thành viên, vai trò, khóa API và nhật ký chẩn đoán | Không được phép | Không được phép | Chỉ dành cho tài khoản con người có thẩm quyền thực hiện qua giao diện web hoặc phiên CLI cá nhân |

> [!TIP] Ranh giới tương tự áp dụng cho coding agent cục bộ
> Một coding agent cục bộ kết nối với Studio thông qua `nb-studio` sẽ hoạt động dưới danh tính và phân quyền tài khoản cá nhân của bạn. Agent không thể truy cập các dự án ngoài quyền hạn hay thực hiện thao tác vượt quá vai trò của bạn. Xem [Sử dụng trong coding agent cục bộ](../join/local-agent.md).
