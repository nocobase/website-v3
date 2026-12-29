---
title: Lưu giữ phương pháp và kinh nghiệm
metaDescription: "Đưa các chính sách quản lý tài sản vào kho tri thức, viết danh mục kiểm tra ITAM thành một skill và rà soát những gì agent ghi nhận trong bộ nhớ dự án để bối cảnh nghiệp vụ và phương pháp làm việc không bị thất lạc khi đổi người hoặc đổi agent."
deprecated: true
---

Những quy tắc mà Xu Ning (đồng nghiệp khối nghiệp vụ) đã chốt — như thời hạn thanh lý thiết bị hay nguyên tắc sai lệch kiểm kê phải được con người xác nhận — hiện đang nằm rải rác trong các phiên trò chuyện và bình luận của hai issue khác nhau. Studio lưu giữ các tri thức này ở ba nơi:

| | Nội dung lưu trữ | Ai là người viết |
| --- | --- | --- |
| Kho tri thức | Cách nghiệp vụ vận hành: chính sách, quy tắc, các quyết định then chốt | Con người |
| Skills | Cách thực thi công việc: tiêu chuẩn phát triển, danh mục kiểm tra (checklist) | Con người |
| Bộ nhớ dự án | Những cách làm agent từng được điều chỉnh, các lỗi dễ mắc phải | Agent |

## 1. Đưa chính sách quản lý tài sản vào kho tri thức

Mở **Development › Knowledge**, chọn không gian của dự án `itam-lite`, tạo một thư mục tên là "Chính sách quản lý tài sản", rồi tải lên các tệp chính sách sẵn có hoặc tạo một bài viết mới:

```markdown
# Quy tắc cấp phát, thanh lý và kiểm kê thiết bị

## Định mức thiết bị tiêu chuẩn
- Nhân viên mới được cấp một laptop và một màn hình.
- Yêu cầu vượt định mức cần trưởng bộ phận ghi rõ lý do trong yêu cầu cấp thiết bị và do quản lý tài sản phê duyệt.

## Quy tắc thanh lý
- Laptop được thanh lý sau 4 năm và màn hình sau 5 năm. Trước thời hạn đó, cần mô tả tình trạng hư hỏng và đính kèm ảnh chụp.
- Không thể thanh lý trực tiếp thiết bị mà nhân viên vẫn đang sử dụng. Thiết bị phải được thu hồi về trước.
- Thiết bị đã thanh lý mặc định được ẩn khỏi danh mục thiết bị và có thể xem lại khi lọc theo trạng thái. Công tác kiểm toán phải tra cứu được ai đã đề xuất, ai phê duyệt và lý do thanh lý.

## Lịch kiểm kê
- Kiểm kê mỗi quý một lần theo từng đợt dựa trên vị trí, và tổng kiểm kê toàn bộ vào tháng 12 hằng năm.
- Các sai lệch phát hiện khi kiểm kê không tự động cập nhật danh mục thiết bị. Quản lý tài sản xác nhận từng mục trước khi cập nhật.
```

Chỉ nên ghi lại những quy tắc và quyết định không thể tự suy ra từ mã nguồn. Để Xu Ning có thể trực tiếp cập nhật, hãy cấp quyền **Edit** cho Xu Ning trên thư mục này. Để tìm hiểu về không gian, phân quyền và cách agent đọc tài liệu, xem [Kho tri thức](../studio/project/knowledge-base.md).

![Kho tri thức: không gian và thư mục ở bên trái, tài liệu ở bên phải](https://static-docs.nocobase.com/20261028205037978.png)

**Tiêu chí hoàn thành**: khi bạn hỏi trong một phiên làm việc "Laptop sau bao nhiêu năm thì được thanh lý?", agent trả lời 4 năm và nêu rõ đang trích dẫn từ bài viết này.

## 2. Viết một skill: danh mục kiểm tra ITAM

Mỗi lần nghiệm thu kết quả, bạn đều phải đăng nhập bằng các vai trò khác nhau để kiểm tra phân quyền và xem mọi thay đổi trên danh mục thiết bị có để lại lịch sử truy vết hay không. Hãy đóng gói quy chuẩn đó thành một skill để cả agent phát triển lẫn agent review tự động đối chiếu theo.

Trước hết, yêu cầu coding agent cục bộ soạn thảo bản nháp:

```prompt
Đọc mã nguồn itam-lite cùng báo cáo bàn giao của hai issue kiểm kê thiết bị và thanh lý thiết bị, rồi soạn một skill mang tên itam-checklist: liệt kê các yêu cầu về phân quyền và lịch sử truy vết (audit trail) mà mọi thay đổi trên hệ thống này bắt buộc phải kiểm tra. Chỉ viết các quy ước đặc thù cho dự án này.
```

Kết quả sẽ tương tự như sau:

```markdown
---
name: itam-checklist
description: "Đọc khi phát triển, tự kiểm thử hoặc review bất kỳ thay đổi nào trong itam-lite liên quan đến thiết bị, yêu cầu cấp thiết bị, thanh lý hoặc kiểm kê. Liệt kê các yêu cầu về phân quyền và lịch sử truy vết mà hệ thống này bắt buộc phải kiểm tra."
---

# Danh mục kiểm tra ITAM

## Kiểm thử đầy đủ cả ba vai trò
- Nhân viên: chỉ thấy các thiết bị được gán cho mình, không thấy các đợt kiểm kê hay yêu cầu thanh lý.
- Hỗ trợ IT: xử lý yêu cầu cấp thiết bị, nhập kết quả kiểm kê và gửi yêu cầu thanh lý, nhưng không có quyền phê duyệt.
- Quản lý tài sản: phê duyệt yêu cầu cấp phát và thanh lý, khởi tạo và kết thúc đợt kiểm kê, đồng thời xác nhận sai lệch kiểm kê.
- Với mỗi kịch bản nghiệm thu, hãy đăng nhập tối thiểu hai vai trò chịu ảnh hưởng và đính kèm ảnh chụp màn hình vào báo cáo bàn giao.

## Mọi thay đổi trên danh mục thiết bị đều lưu vết
- Khi trạng thái, vị trí hoặc người sử dụng của một thiết bị thay đổi, phải truy xuất được ai đã thay đổi, vào thời điểm nào và do yêu cầu nào tác động.
- Tuyệt đối không xóa trực tiếp bản ghi thiết bị. Thanh lý thiết bị chỉ thay đổi trạng thái chứ không xóa bản ghi.

## Kho tri thức là nguồn chuẩn của quy tắc nghiệp vụ
- Định mức thiết bị tiêu chuẩn, thời hạn thanh lý và lịch kiểm kê phải tuân theo bài viết "Quy tắc cấp phát, thanh lý và kiểm kê thiết bị" trong kho tri thức. Không tự suy đoán hay gán cứng trong mã nguồn.
```

Sau khi rà soát nội dung ổn thỏa, yêu cầu agent thêm skill vào Studio:

```prompt
Dùng nb-studio để tạo itam-checklist làm một Studio skill và áp dụng nó cho dự án itam-lite.
```

Sau đó skill sẽ xuất hiện trong **Agent management › Skills**, đồng thời được liệt kê ở mục **Project settings › Default skills** của `itam-lite`.

![Danh sách skill: các skill tích hợp sẵn và skill riêng của đội](https://static-docs.nocobase.com/20261028210018195.png)

Skills có thể được gắn ở ba cấp độ: toàn cục, dự án và kho mã nguồn. Xem thêm [Skills](../studio/project/skills.md).

![Gắn toàn cục và tự động gắn cho dự án mới trong trang chi tiết của skill](https://static-docs.nocobase.com/20261028210517252.png)

![Danh sách Default skills trong cài đặt dự án](https://static-docs.nocobase.com/20261029152525192.png)

![Default skills có thể áp dụng riêng cho một kho mã nguồn](https://static-docs.nocobase.com/20261029152621517.png)

**Tiêu chí hoàn thành**: ở issue tiếp theo có liên quan đến thiết bị, agent review kiểm tra phân quyền vai trò và lịch sử truy vết theo đúng danh mục kiểm tra, còn báo cáo bàn giao có đầy đủ ảnh chụp màn hình từ các vai trò khác nhau.

## 3. Xem bộ nhớ dự án

Agent tự ghi nhận bộ nhớ dự án. Dữ liệu này được lưu trong thư mục `.nb-studio/memory/` của kho mã nguồn, được commit và review chung cùng PR, nhờ đó cả Claude lẫn Codex đều đọc cùng một bản ghi nhớ. Bạn có thể xem trực tiếp tại **Development › Project memory**, ví dụ:

| Loại | Ví dụ |
| --- | --- |
| Feedback | Các sai lệch kiểm kê không tự động cập nhật danh mục thiết bị; chỉ cập nhật sau khi quản lý tài sản xác nhận |
| Project | Thanh lý thiết bị chỉ thay đổi trạng thái thay vì xóa bản ghi vì công tác kiểm toán cần tra cứu lịch sử |
| Reference | Thời hạn thanh lý và lịch kiểm kê tuân theo bài viết "Quy tắc cấp phát, thanh lý và kiểm kê thiết bị" trong kho tri thức |

![Bộ nhớ dự án: xem theo dự án và kho mã nguồn, lọc theo loại](https://static-docs.nocobase.com/20261028205613068.png)

Khi muốn agent ghi nhớ một quy tắc lâu dài, chỉ cần nhắn trực tiếp cho agent ngay trên issue. Xem thêm [Bộ nhớ dự án](../studio/project/project-memory.md).

**Tiêu chí hoàn thành**: chính sách quản lý tài sản đã được lưu trong kho tri thức và `itam-checklist` đã được gắn vào dự án `itam-lite`.
