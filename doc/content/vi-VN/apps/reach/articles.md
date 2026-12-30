---
title: Bài viết
description: Chỉnh sửa trực tiếp bài viết của agent khi duyệt, nhờ AI viết lại đoạn đã chọn, quản lý phiên bản và bản dịch, rồi xuất bản lên CMS hoặc kho mã.
---

Với tác vụ viết bài blog, viết tài liệu hoặc sửa bài viết hiện có, agent nộp bản nháp đầu tiên, sau đó bạn chỉnh sửa, dịch và xuất bản trên trang tác vụ mà không cần sao chép giữa các công cụ.

![Tác vụ bài viết, với bản nháp đã lưu trong CMS và bản xem trước của bài viết](https://static-docs.nocobase.com/v3/apps/reach/en/article-cms.webp)

## Chỉnh sửa và viết lại bằng AI

Khi tác vụ đến bước duyệt, bạn có thể chỉnh sửa trực tiếp tiêu đề, tóm tắt, địa chỉ và nội dung bài viết; thay đổi được lưu tự động. Bạn có thể chèn hình ảnh, bảng và liên kết. Mỗi lúc chỉ một người chỉnh sửa; những người khác có thể đọc.

Để sửa một đoạn, hãy chọn văn bản, nhấp **Viết lại bằng AI** và nêu yêu cầu, ví dụ “ngắn gọn hơn”. AI chỉ viết lại phần đã chọn; bạn có thể dùng kết quả, tiếp tục điều chỉnh hoặc bỏ đi.

Để hướng đến nhóm độc giả khác hoặc sắp xếp lại cấu trúc bài viết, nhấp **Yêu cầu chỉnh sửa** và giao toàn bộ cho agent. Phần bạn đã sửa được lưu thành một phiên bản trước, và agent tiếp tục từ đó.

## Lịch sử phiên bản

Một phiên bản được lưu mỗi khi agent nộp bài và mỗi khi bạn yêu cầu chỉnh sửa. Nhấp **Xem tất cả phiên bản** để xem từng phiên bản và khôi phục phiên bản bất kỳ. Khi khôi phục, một phiên bản mới được tạo và các phiên bản trước vẫn còn trong lịch sử, nên bạn có thể quay lại.

## Bản dịch

Bài viết được viết trước bằng ngôn ngữ chính. Sau khi phiên bản đó được duyệt, agent dịch sang các ngôn ngữ khác mà bạn đánh dấu, rồi bạn duyệt và xuất bản cùng lúc. Có thể đổi ngôn ngữ chính cho đến khi bài viết được duyệt.

Khi một bài viết hiện có thay đổi, agent cập nhật bản dịch theo những gì đã thay đổi ở ngôn ngữ chính và giữ nguyên phần còn lại. Ngôn ngữ mà bài viết chưa có sẽ được dịch toàn bộ.

Nếu bạn chỉ cần bản dịch, hãy tạo tác vụ với quy trình **Dịch sang ngôn ngữ khác** rồi chọn bài viết và ngôn ngữ. Agent chỉ viết những ngôn ngữ bạn đánh dấu và không thay đổi bản gốc.

## Xuất bản

Sau khi được duyệt, bài viết được xuất bản theo [đích xuất bản](publishing-targets.md) của nó:

- **Bài viết mới**: được lưu dưới dạng bản nháp trong CMS, chưa công khai. Bạn đặt ảnh bìa, kiểm tra bố cục và xuất bản trong CMS. NocoReach kiểm tra mỗi 30 phút, và khi thấy bài viết đã xuất bản sẽ bắt đầu ghi nhận kết quả.
- **Bài viết hiện có**: được cập nhật trực tiếp trong CMS.
- **Tệp Git**: được commit vào kho mã, sau đó lên trang theo quy trình riêng của trang web.

Trước khi ghi, NocoReach đọc lại bài viết ở đích một lần nữa. Nếu có người đã thay đổi bài viết, hệ thống dừng lại và hiển thị khác biệt giữa hai bên, và bạn quyết định giữ phiên bản nào.
