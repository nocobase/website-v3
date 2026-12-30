---
title: Bộ nhớ dự án
metaDescription: Lưu trữ các ràng buộc nghiệp vụ đã chốt, bài học rút ra và đường dẫn tới tài liệu tham khảo bên ngoài ngay trong kho mã nguồn để mọi thành viên và agent tái sử dụng.
---

**Project Memory** (bộ nhớ dự án) lưu lại các quy tắc nghiệp vụ đã được xác nhận, ràng buộc kỹ thuật và bài học kinh nghiệm rút ra trong quá trình phát triển và nghiệm thu ngay bên trong kho mã nguồn của bạn. Mỗi khi một thành viên khác hoặc model AI khác tiếp nhận nhiệm vụ mới, các agent sẽ tự động nạp những ghi nhớ này để bạn không phải lặp lại cùng một quy tắc trong mọi prompt nhiệm vụ.

## Nguồn gốc của các ghi nhớ

Bộ nhớ dự án được lưu thành từng tệp riêng trong thư mục `.nb-studio/memory/` thuộc kho mã nguồn. Các tệp này trải qua quy trình review code và merge bình thường cùng với pull request của nhiệm vụ, và những nhiệm vụ tiếp theo trên kho mã nguồn đó sẽ tự động đọc chúng.

| Loại | Nội dung ghi nhận | Ví dụ |
| --- | --- | --- |
| Feedback | Thông lệ và điều chỉnh đã được đội xác nhận | Mọi đơn hàng của nhà cung cấp hạng C đều phải qua phê duyệt, bất kể giá trị |
| Project | Quyết định kiến trúc và ràng buộc không dễ nhận ra nếu chỉ đọc code | Đánh số các bản migration cơ sở dữ liệu chặt chẽ theo đúng thứ tự merge |
| Reference | Chỉ dẫn tới nguồn tài liệu chuẩn nằm ngoài kho mã nguồn | Xem Bảng chấm điểm nhà cung cấp trong kho tri thức để biết trọng số đánh giá |

Bộ nhớ dự án không nên chép lại những gì đã thể hiện rõ trong mã nguồn, `README` hay `AGENTS.md`. Tiến độ nhiệm vụ tạm thời, nhật ký thực thi, khóa bí mật và thông tin cá nhân tuyệt đối không được đưa vào bộ nhớ dự án. Hãy dùng [Kho tri thức](knowledge-base.md) cho tài liệu nghiệp vụ sống do cả đội biên tập, và dùng [Skills](skills.md) cho các quy trình phát triển và review chuẩn hóa.

## Rà soát và chỉnh sửa

Mở **Develop › Project Memory** ở thanh bên rồi chọn dự án và kho mã nguồn, hoặc duyệt trực tiếp trong thẻ **Memory** của dự án. Bạn có thể lọc các mục theo loại hoặc tìm theo từ khóa, sau đó nhấp vào bất kỳ mục nào để xem trọn nội dung cùng commit gốc đã bổ sung mục đó.

![Duyệt các mục bộ nhớ dự án dùng chung của một kho mã nguồn](https://static-docs.nocobase.com/studio-en-memory-20261111-normal-2x.webp)

Bất cứ khi nào bạn nêu một quy tắc lâu dài trong bình luận nhiệm vụ hoặc phiên làm việc, agent sẽ đánh giá xem quy tắc đó có phù hợp đưa vào bộ nhớ dự án hay không, rồi tự thêm mới hoặc cập nhật tệp tương ứng ngay trong PR của nhiệm vụ để cả đội review:

```prompt
Ghi nhớ quy tắc dự án này: tất cả báo cáo xuất tệp phải mặc định theo múi giờ công ty và gắn thêm ngày xuất vào tên tệp. Hãy cập nhật Bộ nhớ dự án để các tính năng xuất dữ liệu về sau đều tuân thủ chuẩn này.
```

## Dọn dẹp ghi nhớ đã cũ

Khi một ghi nhớ hiện có mâu thuẫn với code mới hơn, agent sẽ chỉnh sửa hoặc xóa ghi nhớ đó ngay trong PR của nhiệm vụ liên quan. Bạn cũng có thể yêu cầu agent dọn dẹp các mục đã lỗi thời qua bình luận nhiệm vụ, hoặc tự mở PR xóa các tệp tương ứng trong `.nb-studio/memory/`.

Với các dự án có nhiều kho mã nguồn, mỗi kho mã nguồn duy trì một thư mục `.nb-studio/memory/` riêng. Nội dung ghi nhớ tuân theo quy ước ngôn ngữ của kho mã nguồn đó (mặc định dùng tiếng Anh nếu không chỉ định). Giữ mỗi kho mã nguồn dưới 50 mục và mỗi mục dưới 4 KB sẽ giúp việc truy xuất luôn nhanh và chính xác.
