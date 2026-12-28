---
title: Giao một yêu cầu cho đội agent
metaDescription: "Lấy yêu cầu kiểm kê thiết bị làm ví dụ để đi trọn quy trình xử lý một issue trong Studio, từ nêu yêu cầu, khởi chạy, phân công và trả lời câu hỏi cho đến kiểm tra, review, nghiệm thu và merge."
deprecated: true
---

Quản lý tài sản có một yêu cầu mới: mỗi quý công ty đều phải kiểm kê thiết bị một lần, nhưng hiện tại vẫn phải xuất bảng tính rồi đánh dấu thủ công từng món nên rất dễ bỏ sót. Trang này giao yêu cầu đó cho đội agent và theo dõi xuyên suốt từ lúc đề xuất đến khi merge.

Trong Studio, mỗi yêu cầu là một issue. Chỉ có hai trạng thái cần con người ra quyết định là Blocked (bạn trả lời) và In review (bạn nghiệm thu). Lead Agent sẽ điều phối issue qua toàn bộ các bước còn lại. Để xem ý nghĩa từng trạng thái, tham khảo [Trạng thái issue và phân quyền](../studio/admin/members-and-roles.md).

![Bảng issue: mỗi cột tương ứng với một trạng thái](https://static-docs.nocobase.com/20261028201236304.png)

## 1. Nêu yêu cầu và chuyển thành issue

Trong **My sessions**, bắt đầu một [cuộc trò chuyện Runner Agent](../studio/join/runner-agent.md), chọn một Agent đang khả dụng và chọn dự án `itam-lite` trước khi gửi tin nhắn đầu tiên:

```prompt
Quản lý tài sản cần kiểm kê thiết bị mỗi quý một lần. Đây là những gì tôi muốn:
- Quản lý tài sản khởi tạo một đợt kiểm kê và chọn phạm vi thiết bị cần kiểm kê.
- Hỗ trợ IT kiểm tra từng thiết bị: thiết bị có mặt hay không, vị trí có đúng không, người sử dụng có đúng không. Nếu sai lệch thì ghi nhận tình trạng thực tế.
- Khi kết thúc đợt kiểm kê, hệ thống xuất ra kết quả gồm: tổng số thiết bị đã kiểm, số thiết bị khớp thực tế và danh sách liệt kê từng mục sai lệch.
Hãy hỏi tôi về mọi điểm chưa rõ trước khi tạo issue.
```

Agent sẽ hỏi lại vài câu hỏi làm rõ. Bạn quyết định: phạm vi kiểm kê chọn theo vị trí, yêu cầu cấp thiết bị không bị chặn trong thời gian kiểm kê, và nhân viên không được xem các đợt kiểm kê. Agent ghi toàn bộ các quy tắc này vào phần mô tả cùng kịch bản nghiệm thu rồi tạo issue `ITAM-12 Kiểm kê thiết bị`.

<!-- TODO screenshot (English interface, browser width 1440): discussing the device stocktake in My sessions; after the agent asks and you answer, the session lists the created ITAM-12 issue and the Start button -->

**Tiêu chí hoàn thành**: dự án `itam-lite` đã có issue "Kiểm kê thiết bị" và phần mô tả ghi đầy đủ các quy tắc bạn đã chốt cùng các kịch bản nghiệm thu.

## 2. Khởi chạy

Nhấp **Start** ngay trong phiên trò chuyện. Issue chuyển sang trạng thái In progress. Lead Agent trước tiên giao cho một agent lập kế hoạch (tạo hai bảng mới cho đợt kiểm kê và chi tiết kiểm kê, hai trạng thái, cùng phân quyền cho hai vai trò), sau đó bàn giao cho một agent khác phát triển trên nhánh `agent/ITAM-12`, viết bài kiểm thử, chụp ảnh màn hình và mở PR.

Hai khu vực **Now** và **Up next** ở đầu trang issue cho thấy ai đang làm việc và bước tiếp theo là gì, còn **Activity** ghi lại từng lần bàn giao. Để bổ sung yêu cầu, chỉ cần bình luận trực tiếp trên issue. Xem thêm [Theo dõi tiến độ](../studio/use/follow-progress.md).

<!-- TODO screenshot (English interface, browser width 1440): the top of the ITAM-12 issue page, with Now showing the developing agent at work and Up next saying that after development it goes to another vendor for review -->

**Tiêu chí hoàn thành**: issue ở trạng thái In progress và người thực thi là Lead Agent.

## 3. Trả lời câu hỏi

Trong lúc lập kế hoạch, agent gặp một câu hỏi nghiệp vụ cần con người quyết định: khi kiểm kê phát hiện sai lệch, danh mục thiết bị có nên tự động cập nhật theo không? Issue chuyển sang trạng thái Blocked và được đánh dấu **Needs your reply** trong mục **My issues**.

![Một issue bị chặn: thẻ Needs you nêu rõ nội dung cần bạn quyết định](https://static-docs.nocobase.com/20261028203035957.png)

Mở issue và nhấp **Reply**:

```text
Không tự động cập nhật danh mục thiết bị. Khi đợt kiểm kê kết thúc, hãy liệt kê các mục sai lệch để quản lý tài sản xác nhận từng mục một. Chỉ những mục đã được xác nhận mới cập nhật vào danh mục thiết bị.
```

Xem thêm [Trả lời câu hỏi của agent](../studio/use/follow-progress.md).

**Tiêu chí hoàn thành**: issue quay trở lại trạng thái In progress.

## 4. Kiểm tra tự động và review

Ngay khi PR được mở, hệ thống chạy CI trước, sau đó một agent từ nhà cung cấp model khác sẽ thực hiện review độc lập. Agent phát triển xử lý toàn bộ vấn đề được nêu ra rồi PR được review lại. Chỉ khi mọi bước đều đạt thì công việc mới chuyển sang cho bạn. Xem thêm [Kiểm tra tự động và review](../studio/use/accept.md).

## 5. Nghiệm thu và merge

Issue chuyển sang In review và được đánh dấu **Needs your acceptance** trong **My issues**. Hãy đọc báo cáo bàn giao cùng ảnh chụp màn hình, sau đó mở bản xem trước ngay từ trang issue và dùng thử bằng tài khoản quản trị viên ban đầu: với vai trò quản lý tài sản, khởi tạo một đợt kiểm kê theo vị trí; chuyển sang hỗ trợ IT và kiểm tra một vài thiết bị, cố tình nhập một thiết bị sai vị trí; kết thúc đợt kiểm kê rồi kiểm tra xem kết quả có liệt kê đúng sai lệch đó và danh mục thiết bị có được giữ nguyên hay không. Xem thêm [Nghiệm thu nhiệm vụ](../studio/use/accept.md).

![Báo cáo bàn giao và các ảnh chụp màn hình do agent phát triển đính kèm](https://static-docs.nocobase.com/20261028203712314.png)

![Bản xem trước của PR: trang issue hiển thị tên đăng nhập và mật khẩu của quản trị viên ban đầu](https://static-docs.nocobase.com/20261028204209835.png)

Nếu mọi thứ hoạt động đúng như kỳ vọng, nhấp **Merge**. Nếu chưa đạt, nhấp **Send back for changes** và nêu rõ những điểm cần chỉnh sửa.

![Một issue đang ở trạng thái chờ nghiệm thu: nút Merge nằm trên thẻ Needs you](https://static-docs.nocobase.com/20261028201509073.png)

Với các issue bạn quan tâm, hãy nhấp biểu tượng ngôi sao ở góc trên bên phải để theo dõi; chúng sẽ luôn được ghim lên đầu danh sách **My issues**.

![Theo dõi một issue](https://static-docs.nocobase.com/20261029152227386.png)

**Tiêu chí hoàn thành**: issue chuyển sang trạng thái Done và tính năng kiểm kê thiết bị đã được merge vào nhánh mặc định của `itam-lite`.
