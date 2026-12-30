---
title: Câu hỏi thường gặp
description: Giải đáp các câu hỏi thường gặp về AI, dữ liệu, chi phí, xuất bản và triển khai NocoReach.
---

## AI có tự thay đổi trang web hoặc xuất bản bài viết không?

Không. Thay đổi trên trang web và bài viết phải được người phụ trách tác vụ hoặc quản trị viên duyệt, và chỉ được xuất bản sau khi duyệt. Phản hồi cộng đồng và email xây dựng liên kết chỉ là bản nháp, do bạn tự gửi. Xem [Thực hiện và duyệt](execution-and-review.md).

## Tôi có thể dùng model AI nào?

Mọi model mà quản trị viên thêm trong dịch vụ mô hình. Phân tích hằng ngày, chỉnh sửa và gợi ý, cùng khung trò chuyện có thể dùng model khác nhau. Tác vụ do Claude Code hoặc Codex trên máy tính của bạn thực hiện. Xem [Quản lý agent](agents.md).

## Những gì dùng được khi không có model AI?

Kết nối dữ liệu, các trang dữ liệu, kiểm tra trang web, tình hình hiện tại và kết quả đều hoạt động, và bạn có thể tạo, hoàn thành tác vụ thủ công. Phân tích hằng ngày, soạn và viết lại bằng AI, cùng trò chuyện đám mây cần dịch vụ mô hình. Để agent thực hiện tác vụ, bạn chỉ cần [môi trường thực thi](agents.md#runtimes).

## NocoReach tốn bao nhiêu?

NocoReach là mã nguồn mở và miễn phí. Bạn trả phí cho các dịch vụ bên thứ ba mình chọn: model AI, tài khoản Claude Code hoặc Codex, và tùy chọn DataForSEO cùng X API. Với hai dịch vụ cuối, bạn có thể đặt hạn mức hằng tháng. Xem [Chi phí và hạn mức](connections.md#costs-and-quotas).

## Có thể dùng khi không có DataForSEO không?

Có. Lưu lượng, sự kiện, hiệu suất tìm kiếm, kiểm tra trang web, GitHub, lượt tải xuống, diễn đàn và Hacker News không phụ thuộc vào DataForSEO. Từ khóa, backlink, câu hỏi và lượt nhắc đến thương hiệu trong tìm kiếm AI, Google Trends, Reddit và YouTube cần dịch vụ này.

## Dữ liệu của tôi được lưu ở đâu?

Trong cơ sở dữ liệu và máy chủ do bạn tự triển khai. Khi chạy phân tích và tác vụ, nội dung liên quan được gửi đến nhà cung cấp model hoặc agent bạn đã chọn. Thông tin xác thực của nguồn dữ liệu được lưu dưới dạng mã hóa.

## Vì sao hôm nay không có cơ hội mới?

Có thể biến động dữ liệu chưa đủ để tạo thành cơ hội, hoặc dữ liệu hay phân tích gặp vấn đề. Hãy kiểm tra lần lượt:

1. phân tích hằng ngày hôm nay có thành công không, trong **Cài đặt › Chạy tự động**;
2. các nguồn dữ liệu đã đồng bộ chưa, trong [Tình trạng dữ liệu](connections.md#data-health);
3. có biến động nào vẫn đang được theo dõi không, trong **Cơ hội cải thiện › Đang theo dõi**;
4. có quá nhiều [quy tắc phân tích](daily-analysis.md#adjust-the-rules) bị tắt không, hoặc có thiếu nguồn dữ liệu mà quy tắc cần không.

## Vì sao tác vụ của tôi chưa bắt đầu?

Tác vụ chỉ bắt đầu khi bạn nhấp **Bắt đầu** trên trang của tác vụ. Nếu đã xác nhận mà vẫn ở trong hàng đợi, thường là không có môi trường thực thi nào trực tuyến: hãy bảo đảm máy tính đang bật, có mạng và Runner đang chạy.

## Vì sao thiếu một số menu?

Trang dữ liệu chỉ xuất hiện sau khi nguồn dữ liệu tương ứng được kết nối. Nếu đã kết nối mà bạn vẫn không thấy, hãy nhờ quản trị viên kiểm tra [vai trò](members-and-keys.md#roles-and-what-they-can-do) của bạn.

## Vì sao số liệu khác với Google?

Có ba nguyên nhân thường gặp. Trang Lưu lượng truy cập mặc định loại trừ bot đã nhận diện, vì vậy hãy chuyển sang **All traffic** trước khi so sánh. Dữ liệu Search Console trễ 2–3 ngày và không có các truy vấn rất hiếm. Hoặc khoảng thời gian hay tài sản ở hai bên khác nhau.

## Vì sao quyền Google hết hạn sau vài ngày?

Ứng dụng trong Google Cloud vẫn ở trạng thái thử nghiệm, và ở trạng thái đó quyền đã cấp hết hạn sau mỗi 7 ngày. Trong “Đối tượng”, hãy xuất bản ứng dụng sang production, rồi cấp quyền lại.

## Tôi có thể quản lý nhiều trang web không?

Có. Hãy [thêm một dự án](projects-network-schedules.md#several-projects) cho mỗi trang web; dữ liệu, cơ hội và tác vụ của chúng tách biệt nhau.

## AI viết bằng ngôn ngữ nào?

Phân tích, cơ hội, tài liệu của tác vụ và bộ nhớ dự án dùng **Ngôn ngữ nội dung AI** của dự án, có thể đổi trong kiến thức dự án. Bài viết dùng ngôn ngữ được chọn trong tác vụ. Mỗi người tự chọn ngôn ngữ giao diện trong menu tài khoản, và hai cài đặt này không ảnh hưởng lẫn nhau.

## Có hỗ trợ kho mã ngoài GitHub không?

Hiện tại, thay đổi trên trang web chỉ có thể gửi dưới dạng PR trên GitHub. Với dịch vụ lưu trữ mã khác, bạn có thể xuất bản bài viết qua [API bài viết](publishing-targets.md#blog-cms), hoặc nhờ agent soạn tài liệu rồi tự thay đổi trang web.

## Vì sao các khóa đã lưu không dùng được nữa?

NocoReach mã hóa thông tin xác thực đã lưu bằng khóa mã hóa (`secrets.keys`) trong `config.yml`. Nếu `config.yml` bị mất hoặc tạo lại, sẽ không đọc được chúng. Hãy khôi phục `config.yml` từ bản sao lưu; nếu không có, hãy nhập lại khóa model và kết nối lại từng nguồn dữ liệu.

## Nếu quên mật khẩu quản trị viên thì sao?

Một quản trị viên khác có thể đặt lại trong **Cài đặt › Thành viên & vai trò**. Nếu bạn cài đặt bằng Docker, mật khẩu tạo lúc đầu nằm trong `~/.nocoreach/.env`.

## Làm thế nào để xóa dữ liệu và bắt đầu lại?

Khi chạy từ mã nguồn, hãy dừng NocoReach, xóa thư mục `storage/` và giữ lại `config.yml`; lần khởi chạy tiếp theo sẽ tạo cơ sở dữ liệu trống. Với Docker, hãy gỡ bằng `--uninstall --purge` rồi cài đặt lại. Cả hai cách đều xóa toàn bộ dữ liệu, vì vậy hãy sao lưu trước. Nếu dùng PostgreSQL hoặc MySQL của riêng bạn, hãy làm trống cả cơ sở dữ liệu đó.
