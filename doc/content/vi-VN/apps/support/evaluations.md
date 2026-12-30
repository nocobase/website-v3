---
title: "Đánh giá"
description: "NocoSupport kiểm tra hiệu quả từng kỹ năng của Agent trên các trường hợp thực tế bằng bộ đánh giá cố định: xem kết quả trên trang Evaluations, so sánh với lần đánh giá trước và chạy đánh giá trực tiếp trên giao diện hoặc từ dòng lệnh."
---

Trước và sau khi chỉnh sửa một kỹ năng hoặc chuyển đổi model, bạn có thể kiểm tra chất lượng hoạt động của Agent bằng **Evaluations**. Mỗi kỹ năng có một **Eval set** cố định gồm các trường hợp trích từ ticket thực tế, ví dụ như phân loại cần gắn những thẻ nào, trả lời tự động bắt buộc phải chuyển câu hỏi nào cho người thật, và quá trình tìm hiểu phải tìm ra những nguồn nào. Các bộ đánh giá này nằm trong thư mục `ai/evals/` của kho mã nguồn.

## Trang Evaluations

Truy cập trang này tại **System settings › AI › Evaluations**. Mỗi bộ đánh giá hiển thị phạm vi kiểm tra, danh sách các trường hợp và kết quả của từng lượt đánh giá:

- **Pass rate**: tỷ lệ trường hợp được chấm đúng trong tất cả các vòng chạy. Một lượt đánh giá chỉ đạt khi chạm ngưỡng quy định (ví dụ 90%).
- **Single-attempt pass rate**: tỷ lệ vòng chạy được chấm đúng khi tính gộp mọi vòng của tất cả các trường hợp.
- **Size**: số lượng trường hợp và số vòng chạy cho mỗi trường hợp.
- **Model** và phiên bản **Skill**: model và phiên bản kỹ năng đã dùng trong lượt đánh giá.

Mở một lượt đánh giá để xem kết quả từng vòng của từng trường hợp và mục **Against the evaluation before**: khi model, phiên bản kỹ năng hoặc bộ đánh giá thay đổi so với lần trước, hệ thống sẽ đánh dấu để bạn dễ nhận biết nguyên nhân gây ra sự thay đổi.

Khi model không khả dụng (gặp sự cố về cấu hình, khóa API hoặc hạn mức), lượt đánh giá sẽ được đánh dấu là **Unverified** và không tính điểm.

![Trang Evaluations hiển thị tỷ lệ đạt mới nhất của từng kỹ năng và lịch sử các lượt đánh giá trước đây](https://static-docs.nocobase.com/v3/apps/support/evaluations.webp)

## Chạy đánh giá

Những người có quyền **Run evaluations** có thể khởi chạy một lượt đánh giá ngay trên trang Evaluations: chọn model và số vòng chạy cho mỗi trường hợp (từ 1 đến 10). Mặc định, chỉ quản lý mới có quyền này.

Lập trình viên cũng có thể chạy đánh giá từ dòng lệnh, ví dụ:

```bash
pnpm nocobase app eval-triage --runs 3
```

Mỗi kỹ năng có một lệnh riêng: `eval-triage`, `eval-auto-reply`, `eval-grouping`, `eval-group-brief`, `eval-insight`, `eval-translation`, `eval-brief`, `eval-reply-draft`, `eval-assistant` và `eval-investigation`. Kết quả chạy từ dòng lệnh cũng sẽ hiển thị trên trang Evaluations.

Quá trình đánh giá gọi trực tiếp model thật và được tính phí theo mức sử dụng.

## Khi nào nên chạy đánh giá

- **Trước và sau khi chỉnh sửa kỹ năng**: chạy một lần trước khi sửa kỹ năng trong **System settings › AI › Skills**, rồi chạy lại sau khi sửa để đối chiếu.
- **Trước và sau khi đổi model**: trước khi đổi model trên [trang Agent](agents.md#basics), hãy chạy thử một lần với model mới.
- **Sau khi phát hiện lỗi**: lập trình viên có thể đưa lỗi mà người dùng gặp phải thành một trường hợp mới trong bộ đánh giá để ngăn lỗi tái diễn.
