---
title: "Câu hỏi thường gặp"
description: "Giải đáp các câu hỏi thường gặp về AI, MDM, dữ liệu và cấu hình trong NocoITAM."
---

## AI có tự động thay đổi sổ tài sản không?

Không. Các agent chạy nền chỉ đưa ra đề xuất, còn người phụ trách là người quyết định; các kế hoạch do [Asset Steward](assistant.md) đề xuất chỉ chạy sau khi bạn xác nhận, và biểu mẫu do tính năng AI sắp xếp (AI organise) điền sẵn chỉ được ghi vào hệ thống khi bạn nhấn lưu. Các thao tác gửi phê duyệt, phê duyệt, đặt hàng, thực thi thanh lý và xóa bản ghi chỉ có thể do con người thực hiện trực tiếp trên trang. Xem [Xử lý đề xuất](agents.md#handle-suggestions).

## Tôi có thể sử dụng những model AI nào?

Bất kỳ model nào mà quản trị viên thêm trong **System settings › AI › Model services**, chẳng hạn như DeepSeek, OpenAI, Claude, Gemini hoặc Qwen. Mỗi agent trên trang Agents đều dùng model trò chuyện mặc định của hệ thống trừ khi bạn chọn model khác trên trang riêng của nó, còn trang của Asset Steward cho phép chọn danh sách model được dùng trong cuộc hội thoại. Tính năng tìm kiếm web yêu cầu một dịch vụ model của DeepSeek, OpenAI, Claude, Gemini hoặc Qwen sử dụng địa chỉ chính thức của nhà cung cấp. Xem [Model, kỹ năng và chỉ dẫn](agents.md#models-skills-and-instructions).

## Không có model AI thì những tính năng nào vẫn hoạt động?

Mọi tính năng ngoại trừ AI: sổ tài sản, mua sắm, sửa chữa, kiểm kê, thanh lý, đồng bộ và đối soát MDM, Workbench và báo cáo. Hộp thoại tạo bản ghi mới sẽ mở thẳng biểu mẫu nhập liệu, các điểm truy cập AI trên trang sẽ không hiển thị, nút hội thoại ở góc trên bên phải hiển thị trạng thái không khả dụng và các agent nền sẽ không thể đưa ra đề xuất.

## Vì sao Approval assistant không đưa ra đề xuất?

Trước tiên hãy kiểm tra trong **Agents** xem Approval assistant và trình kích hoạt **Sent for approval** của nó đã được bật hay chưa, đồng thời đảm bảo đang có model khả dụng. Đề xuất chỉ hiển thị cho những người phê duyệt được chỉ định trong yêu cầu; không ai khác có thể nhìn thấy. Người phê duyệt cũng luôn có thể kích hoạt thủ công bằng nút **Review** trên trang chi tiết yêu cầu. Xem [Approval assistant](approval-review.md).

## Vì sao tôi không thấy bất kỳ thông tin nào về MDM?

Nhóm Management platform trên trang thiết bị, trạng thái đồng bộ trong danh sách thiết bị và trang đối soát MDM chỉ xuất hiện sau khi bạn kết nối Intune hoặc Jamf Pro. Hãy kết nối một nền tảng trong **System settings › Business settings › MDM**, hoặc trải nghiệm hai nền tảng mẫu trên hệ thống có [dữ liệu mẫu](demo-data.md). Xem [Kết nối Intune và Jamf](device-sync.md).

## Vì sao tài liệu tải lên không đọc được?

AI chỉ đọc được nội dung văn bản: các tệp Excel, CSV, Word, PDF chứa lớp văn bản và tệp văn bản thuần đều hoạt động bình thường. Ảnh chụp, bản quét (scan) và các tệp định dạng cũ `.xls`, `.doc` không có văn bản đọc trực tiếp được, vì vậy hãy dán nội dung của chúng vào thay thế.

## Nhân viên công ty có thể đăng nhập vào NocoITAM không?

Không. Chỉ đội CNTT mới có tài khoản đăng nhập. Nhân viên công ty là các bản ghi nhân sự trong sổ tài sản đang nắm giữ thiết bị, phụ kiện và suất bản quyền nhưng không đăng nhập vào hệ thống. Khi một nhân sự nghỉ việc, tài khoản người dùng liên kết với họ sẽ tự động bị vô hiệu hóa. Xem [Vai trò và phân quyền](roles-and-permissions.md).

## Làm thế nào để tìm nhanh một bản ghi?

Nhấn ⌘K (Ctrl+K trên Windows) để tìm kiếm thiết bị, nhân sự, đơn mua hàng và dữ liệu danh mục theo tên, mã số hoặc số sê-ri; tìm "MacBook" cũng sẽ ra các thiết bị theo tên mẫu thiết bị của chúng. Kết quả được nhóm theo từng danh sách và các thẻ ở trên cùng hiển thị số kết quả tìm thấy ở mỗi danh sách: chọn một thẻ để xem thêm trong danh sách đó, hoặc nhấn **All N in …** để mở danh sách đã lọc sẵn theo từ khóa của bạn. Chuyển sang **Ask AI** để hỏi bằng ngôn ngữ tự nhiên và nhận câu trả lời từ Asset Steward.

## AI viết nội dung bằng ngôn ngữ nào?

Nội dung do các tác vụ nền tạo ra (chẩn đoán, AI sắp xếp dữ liệu, đề xuất của Approval assistant và xử lý chênh lệch MDM) sử dụng ngôn ngữ được đặt tại **AI working language** trong **System settings › Business settings › General**. Asset Steward sẽ trả lời bằng đúng ngôn ngữ bạn dùng để hỏi.

## Làm thế nào để đặt tiếng Trung Giản thể làm ngôn ngữ mặc định?

Chạy lệnh sau trước lần khởi chạy đầu tiên:

```bash
pnpm nocobase config set i18n.defaultLocale=zh-CN
```

Ngôn ngữ mặc định của hệ thống quyết định ngôn ngữ giao diện mà thành viên mới nhìn thấy đầu tiên. Nó cũng quyết định ngôn ngữ của các danh mục, địa điểm, phòng ban và hướng dẫn nghiệp vụ được ghi vào lúc cài đặt, cùng đơn vị tiền tệ và múi giờ ban đầu (CNY và múi giờ Thượng Hải). Sau khi đã ghi vào cơ sở dữ liệu, các dữ liệu này không tự thay đổi theo ngôn ngữ; bạn có thể đổi lại đơn vị tiền tệ và múi giờ sau đó trong **General**. Mỗi người cũng có thể tự chuyển ngôn ngữ giao diện cá nhân trong menu tài khoản ở góc trên bên phải.

## Khóa model đã lưu hoặc kết nối MDM bỗng nhiên ngừng hoạt động?

Tệp `config.yml` đã bị mất hoặc được tạo lại, kéo theo `secrets.keys` dùng để mã hóa bị thay đổi. Hãy khôi phục `config.yml` từ bản sao lưu, hoặc nhập lại các khóa model và kết nối lại nền tảng MDM.

## Khởi chạy xong nhưng không mở được trang?

Hãy mở đúng địa chỉ ở dòng bắt đầu bằng `Local:` trong đầu ra của lệnh `pnpm dev`, bao gồm cả phần đường dẫn như `/main/`. Nếu cổng 13000 đã bị chiếm, hệ thống sẽ tự dùng một cổng khác. Trong cùng một thư mục chỉ chạy được một tiến trình `pnpm dev`; hãy dừng tiến trình kia trước.

## Tôi quên mật khẩu quản trị viên thì phải làm sao?

Một quản trị viên khác có thể đặt lại mật khẩu tại **System settings › Users**, bằng mục **Reset password** trong menu thao tác của tài khoản đó. Trên bản chạy cục bộ không có quản trị viên nào khác, hãy đặt mật khẩu quản trị viên khởi tạo mới dưới mục `users.initialAdmin` trong `config.yml`, sau đó [xóa dữ liệu và bắt đầu lại](#how-do-i-clear-the-data-and-start-over).

<span id="how-do-i-clear-the-data-and-start-over"></span>
## Làm thế nào để xóa toàn bộ dữ liệu và bắt đầu lại?

Dừng NocoITAM và xóa thư mục `storage/` — nơi chứa cơ sở dữ liệu SQLite `storage/itam.sqlite`, các tệp đã tải lên và các tệp AI đã đọc; giữ lại tệp `config.yml`. Lần khởi chạy tiếp theo sẽ tạo một cơ sở dữ liệu trống và nạp lại dữ liệu ban đầu. Thao tác này xóa toàn bộ dữ liệu cục bộ. Nếu bạn dùng PostgreSQL hoặc MySQL, hãy làm trống luôn cơ sở dữ liệu đó.

## Làm thế nào để dạy cho các agent quy tắc của công ty chúng tôi?

Hãy viết bộ thiết bị tiêu chuẩn, ngân sách, chu kỳ thay mới và yêu cầu phê duyệt vào phần [hướng dẫn nghiệp vụ](agents.md#business-guidance); còn phương pháp làm việc của AI được viết trong [kỹ năng](agents.md#models-skills-and-instructions). Bạn có thể chỉnh sửa chúng lần lượt tại **Business guidance** và **Skills** trong **System settings › AI**; ngoài ra chỉ dẫn của từng agent cũng có thể viết lại trên trang riêng của nó.

## Tôi có thể tự chỉnh sửa bản thân NocoITAM không?

Có. NocoITAM là một ứng dụng NocoBase mã nguồn mở; bạn có thể thêm trường, trang và quy tắc trong [Studio](../../studio/index.md) hoặc cùng với một coding agent. Hướng dẫn nghiệp vụ và kỹ năng giúp thay đổi cách hành xử của các agent mà không cần viết mã. Xem [Tổng quan phát triển](development.md).
