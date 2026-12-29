---
title: Đích xuất bản
description: Kết nối kho mã nguồn trang web và CMS blog, đặt nơi xuất bản thay đổi và bài viết của agent, và chỉ định đích theo quy trình thực hiện.
---

Đích xuất bản quyết định kết quả đã duyệt được đưa đến đâu: thay đổi trên trang web được gửi đến kho mã dưới dạng PR, còn bài viết được ghi vào CMS hoặc tệp trong kho mã. Agent chỉ ghi được vào những đích bạn đã kết nối, và chỉ sau khi được duyệt.

## Kho mã

Mở **Mã nguồn trang web (kho mã Git)** trong **Cài đặt › Nguồn dữ liệu** và nhập kho mã GitHub chứa mã nguồn trang web cùng địa chỉ mà kho đó phục vụ. Agent chỉ mở PR trong kho mã này và không bao giờ gửi đến kho mã upstream.

Một dự án có thể kết nối nhiều kho mã, chẳng hạn một cho trang web và một cho tài liệu. Mỗi địa chỉ chỉ thuộc một kho mã. Để agent chỉ thay đổi một phần nội dung, hãy giới hạn thư mục.

[Môi trường thực thi](agents.md#runtimes) thực hiện tác vụ phải đăng nhập tài khoản GitHub có quyền ghi vào kho mã.

<span id="blog-cms"></span>
## CMS blog

Mở **CMS blog**, nhấp **Đích xuất bản mới** và chọn loại:

| Loại | Phù hợp với | Bài viết mới |
| --- | --- | --- |
| **API bài viết** | CMS bất kỳ cung cấp API bài viết [theo mô tả tại đây](https://github.com/nocobase/NocoReach/blob/main/docs/ARTICLE-API.md) | Lưu dưới dạng bản nháp |
| **Tệp Git** | Bài viết lưu dưới dạng tệp Markdown trong kho mã | Commit vào kho mã |

Nhập tên, địa chỉ và khóa. Ánh xạ trường được đặt trong **Cài đặt nâng cao** (JSON). Sau khi lưu, nhấp **Kiểm tra lại** để xác nhận đích đọc và ghi được.

Hãy tạo khóa riêng cho NocoReach chỉ có quyền đọc và ghi bài viết; không dùng khóa quản trị viên.

Trước khi xuất bản, NocoReach kiểm tra xem có ai khác đã thay đổi bài viết ở đích không, và đích kiểm tra phiên bản một lần nữa khi ghi, nên thay đổi của người khác không bị ghi đè.

## Chỉ định đích theo quy trình thực hiện

Khi có nhiều đích, hãy đặt đích thường dùng làm mặc định, rồi dùng **Đích xuất bản theo quy trình thực hiện** để chọn đích khác khi cần: chẳng hạn bài blog vào CMS của trang web và ghi chú phát hành vào kho mã tài liệu. Bạn vẫn có thể đổi trước khi tác vụ bắt đầu.

![Đích xuất bản theo quy trình thực hiện, mỗi quy trình có thể có đích riêng](https://static-docs.nocobase.com/v3/apps/reach/en/publishing-target.webp)

Một tác vụ có thể có tối đa 5 đích. Cùng một bài viết được ghi vào từng đích, và mỗi kết quả được ghi nhận riêng.
