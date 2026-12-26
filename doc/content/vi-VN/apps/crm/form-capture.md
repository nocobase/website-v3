---
title: "Nhập liệu biểu mẫu (Form capture)"
description: "Agent Form capture chuyển văn bản dán vào thành biểu mẫu khách hàng tiềm năng hoặc cơ hội mới, đồng thời tự động hoàn thiện thông tin công ty mới từ web chỉ với tên công ty."
---

Agent Form capture hỗ trợ bạn điền biểu mẫu khi tạo mới khách hàng tiềm năng, cơ hội hoặc công ty: agent sắp xếp email, đoạn hội thoại hoặc ghi chú bạn dán vào thành biểu mẫu khách hàng tiềm năng hoặc cơ hội; hoặc chỉ từ tên công ty, tra cứu thông tin công khai trên web để điền sẵn biểu mẫu công ty. Agent chỉ điền biểu mẫu — bạn là người kiểm tra và lưu lại; agent không bao giờ tự động lưu bất kỳ dữ liệu nào.

<span id="when-to-use-it"></span>
## Khi nào nên sử dụng

Agent Form capture không có trình kích hoạt và không bao giờ tự chạy. Khi agent được bật, các thao tác **New lead**, **New opportunity** và **New company** sẽ mở mặc định ở chế độ **Organise with AI**; hãy chuyển sang **Fill in a form** nếu bạn muốn tự điền thủ công.

Trên trang của agent, mục **Forms** liệt kê ba biểu mẫu này, mỗi biểu mẫu có công tắc bật/tắt riêng. Khi tắt một biểu mẫu, thao tác tạo mới sẽ mở thẳng biểu mẫu nhập tay mà không hiện **Organise with AI**; khi cả ba đều tắt, thẻ của agent sẽ hiển thị **Off**. Mặc định, chỉ quản trị viên mới được thay đổi các công tắc này. Nếu chưa cấu hình model nào, thao tác tạo mới cũng sẽ mở thẳng biểu mẫu nhập tay.

Agent này không tạo thẻ đề xuất nên không có lịch sử lượt chạy hay tỷ lệ chấp nhận.

<span id="new-lead"></span>
## Khách hàng tiềm năng mới

Dán email, đoạn chat hoặc ghi chú từ triển lãm hay cuộc gọi vào ô **Text to organise**, agent Form capture sẽ tự động điền vào biểu mẫu. Không có dữ liệu nào được lưu cho đến khi bạn kiểm tra và xác nhận tạo.

Agent tạo một khách hàng tiềm năng cho mỗi nhu cầu riêng biệt. Nhiều người thuộc cùng một công ty cùng hỏi về một nhu cầu sẽ được gộp thành một khách hàng tiềm năng: người phụ trách chính sẽ làm liên hệ của khách hàng tiềm năng đó, còn thông tin về những người khác trong văn bản sẽ được đưa vào mục **Original message**. Những người thuộc các công ty khác nhau, hoặc các nhu cầu không liên quan trong cùng một công ty, sẽ được tách thành các khách hàng tiềm năng riêng. Nhân sự của chính công ty bạn không bao giờ bị tạo thành khách hàng tiềm năng.

![Organise with AI chuyển ghi chú triển lãm về hai người thành một khách hàng tiềm năng, hiển thị văn bản gốc bên cạnh biểu mẫu](https://static-docs.nocobase.com/v3/apps/crm/lead-capture.png)

Khi kiểm tra lại biểu mẫu:

- Các trường được đánh dấu **Check** chứa những giá trị không nêu trực tiếp trong văn bản — chẳng hạn quy mô công ty được ước tính từ số lượng nhân sự. Các trường để trống là thông tin không có trong văn bản.
- **Set for all** cho phép thiết lập người phụ trách và nguồn của toàn bộ khách hàng tiềm năng cùng một lúc.
- **Possibly already in the CRM** liệt kê các bản ghi có thể bị trùng lặp, kèm nhãn **(same person)** hoặc **(same company)**. Chọn **Merge into it…** để gộp nội dung bạn vừa dán vào khách hàng tiềm năng sẵn có thay vì tạo mới; xem [Khách hàng tiềm năng trùng lặp và gộp](leads.md#duplicate-leads-and-merging).
- Bạn có thể chỉnh sửa **Your text** rồi nhấp **Organise again**, hoặc nhập yêu cầu điều chỉnh vào **Tell AI what to change**, ví dụ “Đặt nguồn của cả hai là Khách hàng giới thiệu”. AI chỉ thay đổi đúng phần bạn yêu cầu và giữ nguyên các chỉnh sửa tay của bạn.

Các giá trị được ghi bằng ngôn ngữ của văn bản nguồn. Đoạn văn bản bạn dán sẽ không bị lưu lại. Chỉ những khách hàng tiềm năng bạn đánh dấu chọn mới được tạo; nếu bật **Run Lead follow-up once created**, agent [Lead follow-up](lead-follow-up.md) sẽ lập tức đánh giá từng khách hàng tiềm năng mới tạo.

## Cơ hội mới

Dán đoạn văn bản — như email khách hàng hỏi mua thêm, gia hạn hợp đồng hoặc thông báo mời thầu — và agent Form capture sẽ tự động điền thông tin cơ hội: tên cơ hội, công ty, giai đoạn, giá trị và đơn vị tiền tệ, ngày chốt dự kiến, nguồn, loại hình kinh doanh, mô tả cùng các liên hệ phía khách hàng và vai trò của họ.

- Công ty được đối chiếu với công ty đã có sẵn, và các cá nhân được khớp với danh sách liên hệ của công ty đó. Những người chưa có trong hệ thống sẽ được gắn nhãn **New** và được tạo thành liên hệ mới cùng lúc với cơ hội.
- Nếu công ty đã có các cơ hội đang mở, bước kiểm tra sẽ liệt kê chúng để tránh mở trùng cùng một cơ hội.
- Giai đoạn bán hàng được đánh giá dựa trên bằng chứng có trong văn bản và ưu tiên xếp ở giai đoạn sớm hơn nếu chưa chắc chắn.
- Các giá trị có kèm đơn vị, chẳng hạn “500k”, sẽ được quy đổi thành con số đầy đủ.

Khi cần điều chỉnh, hãy nhập yêu cầu vào **Tell AI what to change**.

<span id="new-company"></span>
## Công ty mới

Khi tạo công ty mới, nhập **Company name** và bổ sung thông tin bạn đã biết (như thành phố hoặc website) vào mục **What you know (optional)**. Agent Form capture sẽ tìm kiếm trên web (mất khoảng nửa phút) rồi điền vào biểu mẫu công ty: tên chính thức, website, trang LinkedIn, ngành nghề, số lượng nhân viên, doanh thu hằng năm, địa điểm và đoạn giới thiệu ngắn.

- **Sources** liệt kê các trang web mà agent đã đọc. Các giá trị trích trực tiếp từ những trang này sẽ không bị đánh dấu cần kiểm tra; chỉ những giá trị suy luận mới bị đánh dấu.
- **Already in the CRM** liệt kê các công ty trùng tên đã có trong hệ thống.
- **Search again** thực hiện lại thao tác tìm kiếm một lần nữa.

Tính năng tìm kiếm trên web sử dụng model của agent Form capture; về các model hỗ trợ tìm kiếm, xem [Tìm kiếm trên web](agents.md#web-search).

## Điều chỉnh cách sắp xếp dữ liệu

Chọn model, skill và chỉ dẫn trong mục **Settings** trên trang của Form capture; xem [Model, skill và chỉ dẫn](agents.md#models-skills-and-instructions). Skill mặc định là `form-capture`, quy định cách trích xuất dữ liệu từ văn bản để điền biểu mẫu, bao gồm tiêu chí gắn nhãn **Check** cho trường dữ liệu. Xem [Skills](agents.md#skills).
