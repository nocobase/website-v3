---
title: "Câu hỏi thường gặp"
description: "Giải đáp các câu hỏi thường gặp về AI, dữ liệu và thiết lập của NocoCRM."
---

## AI có tự ý thay đổi bản ghi của tôi không?

Không. Các agent chỉ đưa ra đề xuất; quyền quyết định thuộc về con người. Đề xuất theo dõi, phân tích của Approval review và phần chuẩn bị tác vụ đều nằm chờ dưới dạng thẻ cho đến khi có người chấp nhận, còn [Sales Expert](assistant.md) chỉ thực hiện thay đổi sau khi bạn xác nhận kế hoạch của nó. Không có nội dung nào được gửi cho khách hàng nếu chưa có người trực tiếp bấm gửi. Xem [Xử lý đề xuất](agents.md#handle-suggestions).

## Tôi có thể sử dụng những model AI nào?

Bất kỳ model nào quản trị viên thêm vào Model services, chẳng hạn OpenAI, Anthropic, Google, DeepSeek hoặc Qwen. Mỗi agent có thể dùng một model khác nhau. Các agent có tìm kiếm web cần dùng model hỗ trợ tìm kiếm; xem [Tìm kiếm web](agents.md#web-search). Xem thêm [Bắt đầu](get-started.md#set-up-ai-models).

## Không có model AI thì những gì vẫn hoạt động?

Mọi tính năng trừ các agent: bản ghi, tác vụ, phê duyệt, báo cáo, email và WhatsApp. Nút **New** mở biểu mẫu thông thường, các nút AI sẽ bị làm mờ và không có lượt theo dõi tự động nào được kích hoạt. Các thẻ đề xuất đã tạo từ trước vẫn xử lý được bình thường.

## Tại sao lượt theo dõi không tự chạy?

Hãy kiểm tra trong **AI › Agents** xem agent và điều kiện kích hoạt đã được bật chưa; lượt kiểm tra hằng ngày mặc định bị tắt. Bản ghi đang có sẵn thẻ chờ xử lý sẽ không được theo dõi lại, tương tự với cơ hội đã thắng/thất bại hoặc khách hàng tiềm năng đang nằm trong [kho khách hàng tiềm năng](leads.md#the-lead-pool); ngoài ra, khách hàng tiềm năng nhập từ CSV cũng không tự động theo dõi khi mới tạo. Bạn luôn có thể chọn **Run Lead follow-up** hoặc **Run Opportunity follow-up** ngay trên bản ghi. Xem [Agents](agents.md#automatic-triggers).

## Tại sao tôi không thấy đề xuất mà đồng nghiệp nhắc tới?

Đề xuất chỉ hiển thị cho người phụ trách bản ghi. Phân tích của Approval review chỉ hiển thị cho những người phê duyệt nhận được yêu cầu, còn phần chuẩn bị tác vụ chỉ hiển thị cho người phụ trách và những người tham gia tác vụ đó.

## Làm sao tìm nhanh một bản ghi?

Nhấn nút tìm kiếm ở góc trên bên trái hoặc nhấn tổ hợp phím ⌘K (Ctrl+K trên Windows) để tìm cùng lúc khách hàng tiềm năng, cơ hội, công ty, liên hệ, tác vụ và phê duyệt theo tên, công ty, email, số điện thoại, website hoặc LinkedIn. Cơ hội và liên hệ cũng có thể tìm theo tên công ty của chúng. Dòng cuối cùng, **Ask AI**, sẽ chuyển câu hỏi đó cho [Sales Expert](assistant.md).

## Tôi đã @mention đồng nghiệp trong bình luận. Tại sao họ không nhận được thông báo?

Chỉ những người có quyền xem bản ghi đó mới nhận được thông báo khi được nhắc tên.

## AI viết bằng ngôn ngữ nào?

Các agent viết bằng **AI working language**, có thể chọn bất kỳ ngôn ngữ nào trong 12 ngôn ngữ giao diện được hỗ trợ tại [Cài đặt nghiệp vụ](settings.md#defaults). Tính năng AI organise điền giá trị trường theo ngôn ngữ của đoạn văn bản bạn dán vào. Sales Expert trả lời bằng chính ngôn ngữ bạn đặt câu hỏi.

## Làm sao thay đổi ngôn ngữ mặc định?

NocoCRM mặc định dùng tiếng Anh. Ngôn ngữ mặc định của hệ thống quyết định ngôn ngữ giao diện mà thành viên mới nhìn thấy lần đầu, đồng thời quyết định ngôn ngữ của dữ liệu mẫu: hệ thống nạp dữ liệu tiếng Trung Giản thể khi ngôn ngữ mặc định là tiếng Trung, và dữ liệu tiếng Anh trong các trường hợp còn lại.

Để đặt tiếng Trung Giản thể làm ngôn ngữ mặc định lâu dài, hãy thiết lập `i18n.defaultLocale: zh-CN` trong `config.yml`. Nếu bạn chỉ thêm `APP_DEFAULT_LOCALE=zh-CN` trước lệnh khởi chạy, ngôn ngữ mặc định sẽ quay lại tiếng Anh ở lần khởi chạy tiếp theo khi không có biến này. Dữ liệu mẫu sau khi đã nạp sẽ không thay đổi theo ngôn ngữ.

Mỗi người cũng có thể tự chuyển ngôn ngữ giao diện của riêng mình trong menu tài khoản.

## Làm sao hướng dẫn các agent về bảng giá và quy tắc của chúng tôi?

Hãy ghi chúng vào mục [hướng dẫn nghiệp vụ](agents.md#business-guidance). Các tiêu chuẩn phê duyệt nằm trong phần kỹ năng; xem [Tiêu chuẩn phê duyệt](approval-review.md#approval-standards).

## Tôi có thể thêm trường mới không?

Có. Quản trị viên có thể thêm trường cho công ty và liên hệ tại **System settings › Custom fields**; xem [Trường tùy chỉnh](custom-fields.md). Việc thêm trường cho các loại bản ghi khác đòi hỏi sửa mã nguồn; xem [Mô hình dữ liệu](data-model.md#add-a-field).

## Tôi có thể tự chỉnh sửa bản thân NocoCRM không?

Có. NocoCRM là một ứng dụng NocoBase mã nguồn mở, nên bạn có thể thêm trường, trang và quy tắc trong [Studio](../../studio/index.md) hoặc bằng coding agent. Hướng dẫn nghiệp vụ và kỹ năng cho phép thay đổi hành vi của các agent mà không cần viết code.

## Tại sao tôi không mở được trang sau khi khởi chạy?

Hãy mở đúng địa chỉ nằm trên dòng bắt đầu bằng `Local:` trong kết quả đầu ra của `pnpm dev`, bao gồm cả phần đường dẫn như `/main/`. Nếu cổng 13000 đang bị chiếm, hệ thống sẽ dùng cổng khác. Chỉ có thể chạy một tiến trình `pnpm dev` trong cùng một thư mục, vì vậy hãy dừng tiến trình cũ trước nếu có.

## Tại sao hiển thị thông báo trợ lý không khả dụng?

Thông báo "The assistant is not available" nghĩa là hiện chưa có model nào mà trợ lý có thể sử dụng. Quản trị viên cần thêm một dịch vụ model trong **System settings › AI › Model services**, sau đó chọn **Available models** trong cài đặt của Sales Expert; xem [Thiết lập model AI](get-started.md#set-up-ai-models).

## Quên mật khẩu quản trị viên thì xử lý thế nào?

Một quản trị viên khác có thể đặt lại mật khẩu tại **System settings › Users** bằng tùy chọn **Reset password** trong menu thao tác của tài khoản. Trên bản cài cục bộ không có quản trị viên nào khác, hãy đặt mật khẩu quản trị viên khởi tạo mới tại mục `users.initialAdmin` trong `config.yml` rồi [bắt đầu lại với cơ sở dữ liệu trống](#how-do-i-start-over-with-an-empty-database).

## Tại sao các khóa hoặc hộp thư đã lưu đột nhiên ngừng hoạt động?

NocoCRM mã hóa khóa model, token hộp thư và token WhatsApp đã lưu bằng các khóa mã hóa trong `config.yml` (`secrets.keys`). Nếu `config.yml` bị mất hoặc được tạo mới lại, hệ thống không còn đọc được các thông tin xác thực đã lưu. Hãy khôi phục tệp `config.yml` đã sao lưu, hoặc nhập lại khóa model và kết nối lại các hộp thư cũng như số WhatsApp.

<span id="how-do-i-start-over-with-an-empty-database"></span>
## Làm thế nào để bắt đầu lại với cơ sở dữ liệu trống?

Dừng NocoCRM và xóa thư mục `storage/` — nơi chứa cơ sở dữ liệu SQLite `storage/crm.sqlite` cùng các tệp đã tải lên; giữ nguyên `config.yml`. Lần khởi chạy tiếp theo sẽ tạo một cơ sở dữ liệu trống mới. Thao tác này xóa toàn bộ dữ liệu cục bộ. Nếu dùng PostgreSQL hoặc MySQL, hãy làm trống cơ sở dữ liệu đó nữa.
