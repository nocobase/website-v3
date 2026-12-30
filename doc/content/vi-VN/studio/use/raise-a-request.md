---
title: Đề xuất yêu cầu
metaDescription: "Tạo nhiệm vụ trên Studio thông qua cuộc hội thoại với agent hoặc biểu mẫu thủ công, đi kèm quy tắc nghiệp vụ rõ ràng, nguyên mẫu HTML, tiêu chí nghiệm thu và quan hệ phụ thuộc giữa các nhiệm vụ."
---

Khi bạn cung cấp cho Studio mục tiêu nghiệp vụ, quy tắc và tiêu chí nghiệm thu rõ ràng, Lead Agent sẽ đảm nhận việc điều phối khâu phát triển và kiểm chứng đến đúng các Execution Agent. Nếu yêu cầu vẫn đang hình thành, hãy trao đổi để làm rõ trước qua hội thoại; nếu phạm vi đã chốt gọn, hãy điền thẳng biểu mẫu và khởi chạy ngay.

## Tạo qua hội thoại

Hãy dùng cuộc hội thoại với agent khi yêu cầu vẫn cần thảo luận thêm hoặc cần làm rõ các trường hợp biên:

1. Nhấp **New task** trong **My Tasks**, danh sách nhiệm vụ hoặc trang dự án — hoặc nhấn phím <kbd>C</kbd> từ bất kỳ chế độ xem danh sách nào.
2. Mô tả bài toán nghiệp vụ cần giải quyết, đính kèm ảnh chụp màn hình hoặc tệp tham chiếu nếu có.
3. Trả lời các câu hỏi làm rõ của agent, sau đó rà soát tiêu đề, mô tả yêu cầu và tiêu chí nghiệm thu đã được cấu trúc rõ ràng.
4. Nhấp **Start** để giao nhiệm vụ cho đội agent, hoặc chọn **Not now** để lưu lại trong **Backlog**.

![Tạo nhiệm vụ thông qua cuộc hội thoại với agent](https://static-docs.nocobase.com/studio-en-new-task-20261111-normal-2x.webp)

```prompt
Hiển thị điểm đánh giá và phân hạng của từng nhà cung cấp trong danh sách nhà cung cấp. Nhân viên thu mua có thể lọc theo phân hạng, và không được phép tạo đơn hàng mới cho nhà cung cấp đang bị tạm ngưng.
```

Nếu bạn đã thống nhất xong kế hoạch trong một phiên làm việc độc lập, bạn có thể chuyển trực tiếp cuộc trao đổi đó thành nhiệm vụ — xem [My Sessions](../join/runner-agent.md).

## Tạo thủ công

Khi phạm vi công việc đã hoàn toàn rõ ràng, chuyển sang **Fill in manually** ngay trong hộp thoại tạo nhiệm vụ mới:

1. Nhập tiêu đề cùng mô tả, đồng thời xác nhận dự án đích và người phụ trách.
2. Chọn **Start now** hoặc **Later**.
3. Nhấp **Create and start** hoặc **Create**.

![Điền trực tiếp tiêu đề, yêu cầu và tùy chọn khởi chạy cho nhiệm vụ](https://static-docs.nocobase.com/studio-en-manual-task-20261111-normal-2x.webp)

Trên phiên bản Professional và Enterprise, nếu phía nghiệp vụ xác nhận yêu cầu và nghiệm thu kết quả còn lập trình viên khởi chạy thực thi và merge code, hãy chỉ định riêng Requester và Development Owner ngay khi tạo nhiệm vụ. Xem [Quy trình đa vai trò](multi-role-workflow.md#requester).

## Viết yêu cầu rõ ràng

Bạn không cần chỉ định chi tiết cách triển khai kỹ thuật — hãy tập trung vào các sự thật nghiệp vụ và ranh giới phạm vi thật dứt khoát:

| Yếu tố | Ví dụ |
| --- | --- |
| Mục tiêu | Nhân viên thu mua cần cách nhận diện nhanh các nhà cung cấp rủi ro cao |
| Quy tắc nghiệp vụ | Mọi đơn hàng của nhà cung cấp hạng C đều bắt buộc phê duyệt, không phân biệt giá trị |
| Kịch bản nghiệm thu | Tạo một đơn hàng giá trị nhỏ với nhà cung cấp hạng C phải kích hoạt bước phê duyệt |
| Phạm vi | Chỉ áp dụng cho đơn hàng mới; không kích hoạt phê duyệt lại đối với các đơn hàng cũ |
| Tài liệu tham chiếu | Tuân theo Bảng tiêu chí chấm điểm nhà cung cấp trong kho tri thức, hoặc đính kèm nguyên mẫu HTML đã duyệt |

**Dựng nguyên mẫu HTML trước cho thay đổi giao diện**: Bố cục, thứ tự cột và tương tác trên biểu mẫu rất khó diễn đạt chính xác nếu chỉ dùng lời văn. Hãy nhờ agent trong [My Sessions](../join/runner-agent.md) tạo nguyên mẫu HTML một tệp, tinh chỉnh trực quan bằng **Page preview** của Studio (xem [Knowledge Base](../project/knowledge-base.md)) rồi đính kèm nguyên mẫu đã duyệt vào nhiệm vụ để giảm thiểu việc làm đi làm lại. Khi có nhiều phương án khả thi, hãy yêu cầu agent trình bày các lựa chọn cùng ưu nhược điểm trước khi bắt tay vào triển khai.

## Nhiệm vụ con và quan hệ phụ thuộc

Sau khi nhiệm vụ bắt đầu, Lead Agent sẽ tự động lập kế hoạch thiết kế, viết code, review và kiểm chứng — bạn không cần tự chia nhỏ từng bước kỹ thuật. Chỉ nên tách thành các nhiệm vụ con khi từng phần của một đầu việc lớn cần được nghiệm thu độc lập hoặc bàn giao theo giai đoạn:

- Thêm nhiệm vụ con thủ công trên trang nhiệm vụ, hoặc nhờ agent phác thảo danh sách nhiệm vụ con từ nhiệm vụ cha.
- Các nhiệm vụ con theo giai đoạn sẽ tự động chờ những giai đoạn trước hoàn thành.
- Thiết lập **Predecessors** trong phần thuộc tính nhiệm vụ để nhiệm vụ chỉ bắt đầu sau khi các nhiệm vụ phụ thuộc đã hoàn thành hoặc bị hủy.

Độ ưu tiên ảnh hưởng đến thứ tự được chọn vào hàng đợi. Để theo dõi quá trình thực thi hoặc can thiệp sau khi nhiệm vụ đã khởi chạy, xem [Theo dõi tiến độ](follow-progress.md).
