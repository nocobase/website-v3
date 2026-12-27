---
title: Kiểm tra
metaDescription: "Chọn nguồn kiểm tra PR cho từng kho mã nguồn, cấu hình quy tắc tự động hóa trên nhánh và gửi kết quả CI bên ngoài cùng nhật ký build về Studio."
---

Trước khi merge code, Studio đưa trực tiếp kết quả kiểm tra tự động và nhật ký build từ pull request liên kết lên trang nhiệm vụ để người phụ trách rà soát mọi thứ tại một nơi duy nhất. Nguồn kiểm tra của từng kho mã nguồn được cấu hình độc lập với phương thức build [Bản xem trước PR](pr-previews.md), giúp bạn dễ dàng kết hợp Studio với bất kỳ hạ tầng CI nào đội đang vận hành.

## Chọn nguồn kiểm tra

Mở **Settings › Code repositories** trong dự án của bạn, nhấp **Edit** ở dòng **Checks** của kho mã nguồn mục tiêu, chọn nguồn kiểm tra rồi lưu lại:

| Nguồn kiểm tra | Phù hợp nhất với | Cách kết quả gửi về Studio |
| --- | --- | --- |
| Agent tự kiểm tra (mặc định) | Kho mã nguồn mới hoặc dự án chưa có hệ thống CI riêng | Execution Agent chạy các script kiểm tra của dự án và báo cáo kết quả qua lệnh `nb-studio check report` |
| CI của máy chủ Git | Kho mã nguồn đã chạy sẵn GitHub Actions, GitLab CI hoặc pipeline được máy chủ Git hỗ trợ | Studio đọc trực tiếp trạng thái kiểm tra từ PR hoặc MR liên kết |
| CI bên ngoài | Các bước kiểm tra chạy trên hệ thống CI độc lập như Jenkins | Pipeline gửi trạng thái và liên kết nhật ký build về Studio ngay trong quá trình chạy |

![Chọn GitHub Actions làm nguồn kiểm tra trên một kho mã nguồn](https://static-docs.nocobase.com/studio-guide-en-checks-20261127-a6340eebb255.webp)

## Quy tắc tự động hóa trên nhánh

Tại mục **Branch rules** trên cùng thẻ kho mã nguồn, bạn kiểm soát cách Studio tự động phản ứng trước kết quả kiểm tra và xung đột merge:

- Có tự động đánh thức Lead Agent để sắp xếp sửa lỗi khi một bước kiểm tra bắt buộc thất bại hay không.
- Có tự động đưa nhiệm vụ sang bước kế tiếp khi toàn bộ kiểm tra đều đạt hay không.
- Có tự động kích hoạt xử lý xung đột khi PR xuất hiện xung đột merge hay không.
- Những mục kiểm tra nào được đánh dấu là **Advisory** — lỗi ở mục kiểm tra dạng tham khảo không chặn việc merge thông thường trong Studio, trong khi mọi mục không liệt kê ở đây đều được xem là bắt buộc.

Các quy tắc bảo vệ nhánh gốc trên máy chủ Git của bạn luôn giữ nguyên hiệu lực. Nếu bạn tắt cơ chế tự động đánh thức, hãy bình luận vào nhiệm vụ bất cứ khi nào muốn nhắc Lead Agent tiếp tục.

## Gửi kết quả từ CI bên ngoài

Sau khi chọn **External CI** tại mục **Checks**, bạn có thể sao chép prompt thiết lập có sẵn trong bảng để giao cho một coding agent cục bộ tự động cập nhật kho mã nguồn, hoặc mở rộng phần hướng dẫn thủ công. Lấy Jenkins làm ví dụ:

1. Tạo một khóa CI cho kho mã nguồn ngay trong bảng (chỉ hiển thị một lần, mặc định có hiệu lực 90 ngày). Trong Jenkins, tạo một chứng chỉ loại **Secret text** có sẵn cho pipeline với ID là `nb-studio-api-key`.
2. Commit tệp script `ci/nb-studio-check.sh` vừa sinh vào kho mã nguồn và tích hợp các biến môi trường cùng các bước kiểm tra từ mẫu `Jenkinsfile` vào pipeline hiện có: trỏ `NB_STUDIO_URL` tới địa chỉ Studio mà CI runner có thể truy cập được, và nạp `NB_STUDIO_API_KEY` từ chứng chỉ Jenkins bạn vừa tạo. Nếu runner chưa có sẵn CLI, script sẽ tự động tải và cài phiên bản `nb-studio` tương khớp từ `NB_STUDIO_URL`.
3. Cập nhật từng giai đoạn bằng lệnh kiểm thử thực tế của dự án, đặt tên riêng cho mỗi mục kiểm tra bạn muốn hiển thị tách biệt trong Studio. Ví dụ, để báo cáo mục kiểm tra tên `test`:

```bash
sh ci/nb-studio-check.sh test pnpm test
```

Script gửi trạng thái `pending` trước khi chạy lệnh, rồi báo cáo thành công hoặc thất bại dựa trên mã thoát kèm liên kết tới nhật ký build của Jenkins. Commit thay đổi, chạy pipeline PR rồi mở thẻ **Code & previews** của nhiệm vụ để xác nhận `test` đã xuất hiện trên commit mới nhất (trạng thái **Not reported yet** cho biết nguồn cấu hình chưa đẩy kết quả lên).

Với các hệ thống CI độc lập khác, chuyển bảng sang **Other CI**, dùng nguyên script báo cáo đó và truyền URL nhật ký job qua biến `BUILD_URL`. Nếu CLI không tự nhận diện được kho mã nguồn hoặc commit trong môi trường CI của bạn, hãy truyền tường minh `--repository` và `--sha` cho lệnh `nb-studio check report` bên trong script.
