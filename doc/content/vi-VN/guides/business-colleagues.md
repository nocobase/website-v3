---
title: Mời đồng nghiệp khối nghiệp vụ tham gia
metaDescription: "Mời quản lý tài sản vào Studio để họ trực tiếp nêu yêu cầu bằng ngôn ngữ nghiệp vụ trong My sessions, đồng thời trả lời câu hỏi, ra quyết định và nghiệm thu kết quả trong My issues mà không cần cài đặt agent."
deprecated: true
---

Yêu cầu kiểm kê thiết bị xuất phát từ quản lý tài sản, nhưng trước đó bạn lại là người phải chuyển lời, trả lời câu hỏi thay và đứng ra nghiệm thu. Trang này mời Xu Ning — quản lý tài sản (đồng nghiệp khối nghiệp vụ) — tham gia trực tiếp vào dự án `itam-lite`: tự gửi yêu cầu trên giao diện web của Studio, trả lời các câu hỏi nghiệp vụ của agent và trực tiếp nghiệm thu kết quả mà không cần viết code hay cài đặt bất kỳ agent nào.

## 1. Mời Xu Ning

Mở **Settings › Members**, nhấp **Invite members**, nhập email của Xu Ning, chọn `itam-lite` trong mục **Projects** rồi nhấp **Send invitations**. Xem thêm [Mời thành viên](../studio/admin/members-and-roles.md).

![Mời thành viên mới](https://static-docs.nocobase.com/20261030155133745.png)

Xu Ning mở liên kết mời, nhập tên hiển thị cùng mật khẩu rồi nhấp **Create account and join**. Xem thêm [Đăng nhập và cài đặt cá nhân](../studio/admin/members-and-roles.md).

**Tiêu chí hoàn thành**: Xu Ning xuất hiện trong danh sách tại **Settings › Members**.

## 2. Xu Ning gửi yêu cầu

Xu Ning muốn bổ sung quy trình thanh lý thiết bị. Trong Studio, Xu Ning mở **My sessions**, nhấp **New session**, chọn chế độ **Runner Agent** và chọn `itam-lite` làm dự án:

```prompt
Khi một thiết bị bị hỏng hoặc đã quá cũ, nó cần được thanh lý. Hiện tại chúng tôi chỉ xóa thẳng khỏi danh mục thiết bị nên không còn lưu lịch sử nào. Đây là những gì tôi cần:
- Khi hỗ trợ IT phát hiện thiết bị cần thanh lý, họ gửi yêu cầu thanh lý kèm lý do và ảnh chụp.
- Quản lý tài sản phê duyệt yêu cầu. Sau khi duyệt, trạng thái thiết bị chuyển sang Đã thanh lý và không còn xuất hiện trong danh sách thiết bị khả dụng để yêu cầu cấp phát.
- Với mỗi thiết bị đã thanh lý, chúng tôi có thể xem ai đã đề xuất, ai phê duyệt và vì lý do gì.
Hãy hỏi tôi trước về bất kỳ điểm nào bạn chưa chắc chắn.
```

Agent hỏi thêm một số câu hỏi làm rõ và Xu Ning trả lời theo đúng quy định của công ty: laptop đủ 4 năm và màn hình đủ 5 năm thì được thanh lý; nếu sớm hơn thời hạn đó phải mô tả rõ tình trạng hư hỏng; thiết bị nhân viên vẫn đang giữ phải được thu hồi trước; quản lý tài sản là người phê duyệt. Xu Ning nhắn "hãy tạo issue" rồi nhấp **Start**. Vì Xu Ning là người phụ trách issue nên toàn bộ câu hỏi và bước nghiệm thu về sau đều gửi thẳng tới Xu Ning. Xem thêm [My sessions](../studio/join/runner-agent.md).

<!-- TODO screenshot (English interface, browser width 1440): Xu Ning discussing device retirement in the Runner Agent mode of My sessions, with the created issue and Start listed on the right of the session -->

**Tiêu chí hoàn thành**: dự án `itam-lite` đã có issue "Thanh lý thiết bị" do Xu Ning phụ trách và đang ở trạng thái In progress.

## 3. Xu Ning trả lời câu hỏi

Trong quá trình phát triển, agent đặt câu hỏi: thiết bị đã thanh lý có tiếp tục hiển thị trong danh mục thiết bị không? Tại **My issues**, Xu Ning thấy issue được gắn nhãn **Needs your reply** và nhấp **Reply**:

```text
Mặc định không hiển thị thiết bị đã thanh lý trong danh mục thiết bị, nhưng cho phép người dùng lọc theo trạng thái để xem lại. Công tác kiểm toán cần tra cứu lịch sử này.
```

<!-- TODO screenshot (English interface, browser width 1440): Xu Ning's My issues, with the device retirement issue marked Needs your reply in the Waiting for you group -->

## 4. Xu Ning nghiệm thu kết quả

Khi issue chuyển sang In review, Xu Ning đọc báo cáo bàn giao cùng ảnh chụp màn hình rồi mở bản xem trước để kiểm thử trực tiếp: gửi yêu cầu thanh lý cho một thiết bị nhân viên đang sử dụng và kiểm tra xem hệ thống có chặn lại không; sau khi thu hồi thiết bị, gửi lại yêu cầu, phê duyệt rồi xác minh thiết bị đó không còn xuất hiện trong danh sách thiết bị sẵn sàng cấp phát. Nếu mọi thứ đúng như mong đợi, Xu Ning nhấp **Merge**. Xem thêm [Nghiệm thu nhiệm vụ](../studio/use/accept.md).

**Tiêu chí hoàn thành**: issue "Thanh lý thiết bị" đã chuyển sang Done và Xu Ning trực tiếp trả lời toàn bộ câu hỏi nghiệp vụ.
