---
title: Viết tài liệu thiết kế hệ thống trước
metaDescription: "Trao đổi kỹ thiết kế ITAM cùng agent và lưu tài liệu thiết kế ngay trong kho mã nguồn, sau đó mô tả mọi yêu cầu về sau bằng ngôn ngữ nghiệp vụ, bao gồm ai sử dụng, cần làm gì và các quy tắc áp dụng."
deprecated: true
---

Đừng yêu cầu agent tạo ra cả một hệ thống chỉ bằng một câu duy nhất. Yêu cầu kiểu "Xây dựng một hệ thống quản lý tài sản IT" bỏ ngỏ hàng chục câu hỏi nghiệp vụ, buộc agent chỉ có thể tự đoán thay bạn. Hãy thảo luận kỹ thiết kế với agent trước, ghi thành tài liệu ngay trong kho mã nguồn, rồi lấy đó làm căn cứ cho mọi yêu cầu về sau.

## 1. Thảo luận thiết kế cùng agent

Mở một phiên làm việc mới trong thư mục `itam-lite`:

```prompt
Tôi muốn xây dựng một hệ thống quản lý tài sản IT tinh gọn. Khoan viết code vội; hãy cùng nhau hoàn thiện thiết kế trước.
Có ba vai trò: nhân viên gửi yêu cầu cấp thiết bị, quản lý tài sản phê duyệt, còn hỗ trợ IT cấp phát thiết bị và ghi nhận vào danh mục thiết bị.
Hãy hỏi tôi về những điểm cần quyết định, mỗi lần một nhóm câu hỏi, kèm theo đề xuất của bạn cho từng câu hỏi.
```

Agent sẽ hỏi lần lượt từng nhóm câu hỏi. Hướng dẫn này đã chốt các phương án sau:

| Câu hỏi của agent | Quyết định đã chốt |
| --- | --- |
| Một thiết bị gồm những trường nào? Mã tài sản và số sê-ri có bắt buộc duy nhất không? | Mã tài sản bắt buộc nhập và phải duy nhất; số sê-ri là tùy chọn |
| Yêu cầu nào cần phê duyệt? | Yêu cầu laptop và điện thoại cần phê duyệt; bất kỳ yêu cầu nào từ người đang sử dụng từ 2 thiết bị trở lên cũng cần phê duyệt. Quản trị viên có thể điều chỉnh cả hai quy tắc này |
| Ai phê duyệt và ai cấp phát? | Bất kỳ quản lý tài sản nào cũng có thể phê duyệt, nhưng không được duyệt yêu cầu của chính mình; hỗ trợ IT chọn một thiết bị đang có trong kho để cấp phát |
| Nhân viên được xem những gì? | Chỉ xem được yêu cầu của chính mình và các thiết bị đang được cấp cho mình |
| Những gì nằm ngoài phạm vi phiên bản này? | Mua sắm, sửa chữa, kiểm kê, thanh lý, thu hồi trả lại, phê duyệt nhiều cấp, nhập và xuất dữ liệu |
| Công ty có hệ thống thiết kế (design system) riêng không? | Không, sử dụng các quy ước thiết kế tích hợp sẵn của NocoBase 3 |

Nếu công ty bạn có hệ thống thiết kế riêng (bảng màu, phông chữ, quy tắc thành phần giao diện), hãy đặt các tệp đó vào kho mã nguồn và báo cho agent biết ngay ở bước này.

## 2. Ghi lại thành tài liệu

```prompt
Hãy ghi toàn bộ thiết kế đã thống nhất vào docs/design.md gồm: vai trò, dữ liệu, quy trình, các trang giao diện, phân quyền, cùng kế hoạch bàn giao theo từng bước và tiêu chí nghiệm thu cho từng bước.
Đăng ký tài liệu này vào AGENTS.md: phải đọc trước mọi thay đổi nghiệp vụ; khi một yêu cầu làm thay đổi thiết kế, cập nhật tài liệu trước rồi mới sửa code.
```

Tài liệu do agent biên soạn chính là [docs/design.md](https://github.com/nocobase/docs-examples-v3/blob/main/apps/itam-lite/docs/design.md) trong kho mã nguồn ví dụ. Phần cuối tài liệu chia quá trình phát triển thành ba bước, tương ứng với đúng ba trang tiếp theo:

| Bước | Kết quả bàn giao | Tiêu chí hoàn thành |
| --- | --- | --- |
| 1 Danh mục thiết bị | Bảng thiết bị, các API và các trang giao diện | Có thể tạo, sửa và tìm kiếm thiết bị; mã tài sản trùng lặp hiển thị thông báo ngay cạnh ô nhập; dữ liệu vẫn còn nguyên sau khi tải lại trang |
| 2 Yêu cầu cấp thiết bị và phê duyệt | Yêu cầu, quy trình, thông báo, quản lý quy trình | Yêu cầu laptop được phê duyệt rồi hỗ trợ IT cấp phát, thiết bị chuyển sang Đang sử dụng trong danh mục thiết bị; yêu cầu màn hình chuyển thẳng sang Sẵn sàng cấp phát; những người liên quan đều nhận được thông báo trong ứng dụng |
| 3 Vai trò và phân quyền | Ba vai trò cùng phạm vi dữ liệu tương ứng | Đăng nhập lần lượt bằng cả ba tài khoản, những gì nhìn thấy và thao tác được khớp với ma trận phân quyền; các lệnh gọi API vượt quá quyền hạn của vai trò đều bị từ chối |

Hãy đọc kỹ lại toàn bộ tài liệu và yêu cầu agent chỉnh sửa bất kỳ điểm nào chưa chính xác.

Nếu cần một quy trình bài bản hơn, bạn có thể dùng [OpenSpec](https://github.com/Fission-AI/OpenSpec) (mỗi thay đổi được viết thành đề xuất, thiết kế và danh sách công việc) hoặc [superpowers](https://github.com/obra/superpowers) (lên ý tưởng, lập kế hoạch rồi mới thực thi).

## 3. Bao quát đủ ba điểm trong mọi yêu cầu về sau

Tài liệu thiết kế bao quát toàn bộ hệ thống. Còn mỗi yêu cầu cụ thể nên nêu rõ ba điểm bằng ngôn ngữ nghiệp vụ:

- Ai là người sử dụng.
- Cần thực hiện những gì.
- Các quy tắc: ai được làm gì, và dữ liệu nào tuyệt đối không được tác động.

Cùng một yêu cầu, được viết theo hai cách khác nhau:

```prompt
Thiết bị cần cho phép trả lại.
```

```prompt
Thêm thao tác "Trả lại" vào danh mục thiết bị.
Hỗ trợ IT nhấp Trả lại trên một thiết bị đang ở trạng thái Đang sử dụng và điền vị trí trả về; thiết bị chuyển sang trạng thái Trong kho và xóa thông tin người đang sử dụng.
Chỉ hỗ trợ IT và quản lý tài sản mới được thực hiện trả lại thiết bị, nhân viên không có quyền. Các thiết bị đang ở trạng thái Trong kho, Đang sửa chữa hoặc Đã thanh lý không thể trả lại.
```

Với cách viết đầu tiên, agent phải tự đoán ai có quyền trả lại thiết bị và trạng thái thay đổi ra sao. Với cách viết thứ hai, agent bám sát yêu cầu mà không cần đoán, đồng thời kế hoạch thực hiện cũng rõ ràng hơn nhiều.

Đối với các yêu cầu lớn hơn, hãy để agent đề xuất kế hoạch trước và chỉ bắt đầu triển khai sau khi bạn xác nhận:

```prompt
Khoan sửa code vội. Hãy liệt kê thay đổi này chạm vào những phần nào, các câu hỏi tôi cần quyết định và cách bạn dự định kiểm chứng kết quả.
```

Để tìm hiểu thêm về cách viết yêu cầu và nghiệm thu kết quả, xem [Tiếp tục phát triển ứng dụng của bạn](../manual/start/first-feature.md).

**Tiêu chí hoàn thành**: kho mã nguồn đã có tệp `docs/design.md`, tệp này đã được đăng ký vào mục lục trong `AGENTS.md`, và cuối tài liệu có kế hoạch bàn giao theo từng bước cùng tiêu chí nghiệm thu cho mỗi bước.
