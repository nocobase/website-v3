---
title: Theo dõi tiến độ
metaDescription: "Nắm rõ các trạng thái nhiệm vụ, theo dõi chi tiết nhiệm vụ, lịch sử chạy và đặc tả hiện hành, bổ sung yêu cầu qua bình luận cũng như xử lý các câu hỏi gây chặn, lỗi thực thi và bàn giao."
---

Khi nhiệm vụ đã bắt đầu chạy, trang chi tiết nhiệm vụ cho biết rõ ràng trong nháy mắt agent nào đang làm việc trên runtime nào, Lead Agent dự định làm gì tiếp theo và đâu là chỗ cần bạn tham gia. Bạn có thể làm rõ quy tắc, trả lời câu hỏi gây chặn hoặc can thiệp khi lượt chạy gặp lỗi. Khi kết quả bàn giao đã sẵn sàng, chuyển sang bước [Nghiệm thu và merge](accept.md).

## Trạng thái nhiệm vụ

Studio sử dụng sáu trạng thái nhiệm vụ cố định mà dự án không thể thêm, xóa hay đổi tên:

<div class="states" aria-label="Từ Backlog sang In Progress, qua lại giữa In Progress và In Review, rồi sang Done"><span class="st-pill"><span class="si backlog"></span>Backlog</span><span class="arrow">→</span><span class="st-pill"><span class="si progress"></span>In Progress</span><span class="arrow">⇄</span><span class="st-pill"><span class="si review"></span>In Review</span><span class="arrow">→</span><span class="st-pill"><span class="si done"></span>Done</span></div>
<div class="states" aria-label="Qua lại giữa In Progress và Blocked; nhiệm vụ chưa hoàn thành có thể chuyển sang Canceled"><span class="st-pill"><span class="si progress"></span>In Progress</span><span class="arrow">⇄</span><span class="st-pill"><span class="si blocked"></span>Blocked</span><span class="arrow">·</span><span>Nhiệm vụ chưa hoàn thành</span><span class="arrow">→</span><span class="st-pill"><span class="si cancel"></span>Canceled</span></div>

| Trạng thái | Ý nghĩa |
| --- | --- |
| Backlog | Chưa bắt đầu; không tự động chạy |
| In Progress | Đội agent đang tích cực xử lý nhiệm vụ |
| Blocked | Đang chờ bổ sung thông tin, quyết định nghiệp vụ hoặc điều kiện bên ngoài |
| In Review | Đã gửi kết quả bàn giao và đang chờ người phụ trách nghiệm thu |
| Done | Đã được nghiệm thu, hoặc toàn bộ PR liên kết đã được merge |
| Canceled | Không tiếp tục triển khai nữa |

Thành viên có quyền sửa nhiệm vụ có thể đổi trạng thái thủ công. Lead Agent chỉ chuyển trạng thái giữa **In Progress**, **Blocked** và **In Review**, còn Execution Agent không bao giờ tự đổi trạng thái nhiệm vụ. Nhiệm vụ ở **Backlog** bắt buộc phải được khởi chạy tường minh thì Lead Agent mới tiếp nhận — nhắc tới agent bằng `@` trong bình luận sẽ không bỏ qua bước khởi chạy. Sau khi nhiệm vụ đã ở trạng thái **Done** hoặc **Canceled**, người phụ trách vẫn có thể [mở lại nhiệm vụ](accept.md#reopen) bằng một bình luận.

## Chi tiết nhiệm vụ

![Phần tóm tắt nhiệm vụ hiển thị agent nào đang làm việc và bước tiếp theo là gì](https://static-docs.nocobase.com/v3/studio/task-detail-en-20261225.webp)

| Khu vực | Nội dung hiển thị |
| --- | --- |
| Now | Trạng thái thực thi theo thời gian thực: agent đang chạy, runtime hoặc lý do đang chờ |
| Next | Bước tiếp theo do Lead Agent sắp lịch |
| Needs you | Câu hỏi, yêu cầu xác nhận, lỗi thực thi hoặc đề nghị nghiệm thu kèm nút thao tác |
| Delivery report | Phạm vi thay đổi, kết quả kiểm chứng và tiêu chí nghiệm thu |
| Properties | Người phụ trách, người thực thi, độ ưu tiên, nhãn, quy trình và mốc thời gian |

Mục **Description** lưu yêu cầu nhiệm vụ, **Code & previews** gom các PR liên kết, kết quả kiểm tra và đường dẫn xem trước, còn **Activity** mặc định hiển thị các cuộc trao đổi (chuyển sang **All** để xem toàn bộ sự kiện hệ thống). Nếu nhiệm vụ có các nhiệm vụ con, bạn có thể theo dõi trạng thái từng nhiệm vụ con ngay trên trang chi tiết. Để xem tiến độ toàn dự án, xem [Quản lý dự án](../project/settings.md#project-overview).

## Lịch sử chạy

Mở thẻ **Runs** để xem mọi lượt thực thi của agent — trạng thái, thời lượng, bản ghi chi tiết — cùng tổng lượng token và chi phí ước tính tóm tắt theo từng model ở phía trên:

![Kiểm tra agent, trạng thái, thời lượng và bản ghi thực thi của từng lượt chạy](https://static-docs.nocobase.com/v3/studio/task-runs-en-20261225.webp)

Khi yêu cầu được cập nhật thêm trong quá trình trao đổi, Lead Agent sẽ tổng hợp các quy tắc mới nhất đã xác nhận vào mục **Current spec**, giúp bạn rà soát lại ngay trong **Runs** và đối chiếu khi nghiệm thu.

| Thao tác | Mục đích |
| --- | --- |
| View transcript | Đọc chi tiết các bước thực thi và đầu ra của agent |
| View full prompt | Kiểm tra chính xác ngữ cảnh đã gửi cho agent |
| Stop | Yêu cầu dừng lượt chạy đang hoạt động (các chỉnh sửa code đã tạo sẽ không tự động hoàn tác) |
| Retry | Khởi chạy một lượt mới tự động nối tiếp từ bản ghi trước đó |

Khi có lượt tự động thử lại, mở bản ghi lượt chạy để xem thời lượng, kết quả và lý do thất bại của từng lần thử; tổng thời lượng bao gồm tất cả các lần thử. Để theo dõi chi phí và lượng tiêu thụ model ở cấp đội nhóm, xem [Mức sử dụng](../project/usage.md).

## Bình luận và ghi chú

- **Comment**: Bổ sung yêu cầu, trả lời câu hỏi hoặc nhắc tới `@` một agent cụ thể. Bình luận sẽ đánh thức agent được nhắc tên và người thực thi nhiệm vụ.
- **Note**: Để lại ghi chú nội bộ cho đội nhóm mà không đánh thức bất kỳ agent nào.
- **Reply**: Tiếp tục trao đổi theo luồng bên dưới một bình luận cụ thể để giữ nguyên ngữ cảnh.
- **Ask Agent**: Nhấp **Ask Agent** ở góc trên bên phải để mở một phiên riêng tư đã nạp sẵn ngữ cảnh nhiệm vụ hiện tại — rất tiện khi bạn muốn tự điều tra một điểm vướng mắc hoặc đánh giá tác động của thay đổi. Khi muốn cả đội cùng nắm kết luận, hãy đăng kết luận đó lại dưới dạng bình luận trong nhiệm vụ.

```prompt
Sau khi nhà cung cấp bị tạm ngưng, các đơn hàng cũ vẫn phải xem được và cho phép nhập kho nhận hàng. Chỉ chặn việc tạo đơn hàng mới. Hãy điều chỉnh lại theo quy tắc này.
```

Các thay đổi về yêu cầu sẽ tác động đến bước lập kế hoạch và triển khai phía sau. Nếu bạn chỉ muốn thảo luận phương án trước mà chưa sửa code ngay, hãy nói rõ điều đó trong bình luận.

<span id="answer-blocking-questions"></span>

## Trả lời câu hỏi gây chặn

Khi agent cần một quyết định nghiệp vụ hoặc một điều kiện phụ thuộc bên ngoài, nhiệm vụ sẽ xuất hiện trong **My Tasks › Waiting for you** kèm thẻ **Needs you** nêu rõ câu hỏi cụ thể:

1. Đọc thẻ **Needs you**; nhấp **View latest Lead Agent note** nếu bạn muốn xem thêm bối cảnh.
2. Nhấp **Reply** rồi nhập quyết định nghiệp vụ hoặc ngữ cảnh còn thiếu ngay trong luồng trao đổi.
3. Ngay sau khi gửi, Lead Agent tự động tiếp tục quá trình phát triển dựa trên câu trả lời của bạn.

![Nhiệm vụ ở trạng thái Blocked liệt kê rõ câu hỏi nghiệp vụ đang chờ người phụ trách phản hồi](https://static-docs.nocobase.com/studio-en-req-blocked-20261111-normal-2x.webp)

```prompt
Tất cả đơn hàng từ nhà cung cấp hạng C đều bắt buộc phải có trưởng bộ phận thu mua phê duyệt, không phân biệt giá trị. Các nhà cung cấp khác tiếp tục áp dụng theo ngưỡng giá trị đơn hàng.
```

Nếu bạn chưa chắc nên chọn phương án nào, hãy yêu cầu agent liệt kê trước các lựa chọn kèm ưu nhược điểm của từng phương án.

> [!WARNING] Tuyệt đối không dán bí mật hoặc thông tin xác thực vào bình luận
> Khi nhiệm vụ cần API key, mật khẩu cơ sở dữ liệu hoặc các giá trị nhạy cảm khác, hãy cung cấp thông qua mục **Agent run variables** của dự án hoặc cấu hình môi trường — tuyệt đối không đưa vào bình luận hay ghi chú. Xem [Quản lý dự án](../project/settings.md).

<span id="run-failures"></span>

## Xử lý lỗi thực thi

**Lỗi lượt chạy**: Mở thẻ **Runs** để kiểm tra nguyên nhân cụ thể (chẳng hạn lỗi mạng tạm thời, hết hạn mức model hoặc runtime đang ngoại tuyến). Sau khi hết số lần tự động thử lại, thẻ quyết định ở đầu trang sẽ cung cấp các lựa chọn thử lại, phân công lại hoặc dừng thử lại. Hãy khôi phục dịch vụ phụ thuộc bên ngoài hoặc runtime trước khi thử lại; khi điều kiện cho phép, Lead Agent cũng sẽ thử giao bước bị lỗi sang một agent khác phù hợp hơn.

**Giới hạn lượt chạy kích hoạt từ bình luận**: Mặc định, mỗi nhiệm vụ cho phép tối đa 20 lượt chạy agent kích hoạt từ bình luận trong vòng 24 giờ (quản trị viên có thể điều chỉnh giới hạn này trong [Agents](../configure/agents.md)). Khi chạm ngưỡng, Studio tạm dừng cơ chế tự động kích hoạt và thông báo cho người phụ trách. Hãy kiểm tra xem agent có đang lặp lại cùng một cách sửa hay không; khi sẵn sàng tiếp tục, bạn có thể thao tác trực tiếp trên trang nhiệm vụ hoặc gửi một chỉ dẫn mới cụ thể hơn.

## Bàn giao và dừng lượt chạy

**Bàn giao quyền phụ trách**: Khi quyền phụ trách nhiệm vụ được chuyển giao cho bạn, quá trình thực thi của agent sẽ tự động tạm dừng cho đến khi bạn phản hồi:

- **Accept**: Nhận vai trò người phụ trách hiện tại và tiếp tục trả lời câu hỏi hoặc thực hiện nghiệm thu.
- **Decline**: Trả nhiệm vụ về cho người phụ trách trước đó (nếu tài khoản đó đã bị vô hiệu hóa, bạn vẫn giữ quyền phụ trách và nhiệm vụ tiếp tục ở trạng thái tạm dừng).

**Yêu cầu chạy trên runtime cá nhân**: Khi đồng đội kích hoạt công việc trên nhiệm vụ của bạn nhưng cần dùng đến runtime cá nhân của bạn, Studio sẽ hỏi xác nhận trước. Lượt chạy chỉ đi vào máy của bạn khi bạn đồng ý; nếu từ chối, lượt thực thi sẽ bị hủy. Xem [Runtimes](../configure/runtimes.md) để tìm hiểu về phạm vi và mức độ hiển thị của runtime cá nhân.

**Dừng lượt chạy đang diễn ra**: Nhấp **Stop** trong thẻ **Runs** để ngắt lượt thực thi hiện tại. Hãy xem qua phần việc đã hoàn thành và các chỉnh sửa dở dang trước, sau đó để lại bình luận hướng dẫn agent bước tiếp theo cần làm.
