---
title: Đưa dự án vào Studio
metaDescription: "Đưa dự án itam-lite vào NocoBase Studio để đội agent có thể tiếp tục phát triển và bảo trì ứng dụng lâu dài."
deprecated: true
---

Khi một hệ thống đã có phiên bản đầu tiên, nó bước vào giai đoạn lặp và cải tiến liên tục:

1. Các tính năng đã xây dựng cần được hoàn thiện thêm và sửa lỗi phát sinh.
2. Các phân hệ tính năng mới cần được bổ sung vào hệ thống.

Nếu một người xử lý nhiều issue song song, họ phải nhảy qua lại giữa nhiều phiên agent khác nhau, và tốc độ tạo đầu ra của agent càng nhanh thì áp lực theo dõi lên người đó càng lớn. Nếu nhiều người cùng phát triển, ngữ cảnh yêu cầu, tài liệu nghiệp vụ và kinh nghiệm dự án rất dễ bị phân tán khắp nơi. Khi một thành viên khác hoặc một agent khác tiếp nhận công việc, phần lớn ngữ cảnh đó có nguy cơ bị thất lạc. Để giải quyết vấn đề này, NocoBase xây dựng NocoBase Studio — nền tảng chuyên biệt để quản trị quy trình phát triển nơi con người và đội agent cùng làm việc.

![Mục My issues trong Studio: những việc đang chờ bạn xử lý luôn hiển thị lên đầu](https://static-docs.nocobase.com/20261028173135810.png)

> [!NOTE] Bạn có thể hoàn thành phần này với phiên bản Studio Community Edition miễn phí
> Để dùng thử Studio cục bộ trên máy tính cá nhân, xem [Cài đặt và sử dụng Studio](../getting-started/collaborate-with-studio.md). Để triển khai cho cả đội nhóm, xem [Tổng quan cài đặt](../studio/setup/install.md), và để biết thời điểm phù hợp chuyển từ Core sang Studio, xem [Cách bắt đầu phù hợp nhất](../getting-started/from-core-to-studio.md). Các năng lực nâng cao như quy trình đa vai trò, phê duyệt triển khai và quản lý chất lượng có trong phiên bản Professional và Enterprise; xem [Chọn phiên bản](../studio/setup/install.md).

## 1. Yêu cầu agent thiết lập Studio

Sử dụng tài liệu [Tổng quan cài đặt](../studio/setup/install.md) để coding agent cục bộ triển khai và cấu hình Studio. Bạn đã có sẵn kho mã nguồn `itam-lite` và sẽ kết nối nó ở bước tiếp theo. Làm theo hướng dẫn của agent khi bước đăng nhập hoặc cấp quyền cần bạn thao tác trực tiếp.

**Tiêu chí hoàn thành**: bạn đăng nhập được vào Studio, runtime đang trực tuyến và có sẵn một Agent hoạt động.

## 2. Tạo dự án liên kết với itam-lite

Trong thư mục `itam-lite`, nhắn cho coding agent của bạn:

```prompt
Dùng nb-studio để tạo một dự án tên là itam-lite trong Studio, liên kết với kho mã nguồn hiện tại và không khởi tạo mới. Xong việc hãy gửi cho tôi địa chỉ dự án.
```

Để xem các tùy chọn khác, tham khảo [Tạo dự án](../studio/setup/new-project.md).

**Tiêu chí hoàn thành**: trang dự án mở được và mục **Project settings › Code repositories** hiển thị `itam-lite`.

## 3. Kết nối CI cho bản xem trước PR (tùy chọn)

Sau khi kết nối, mỗi PR sẽ tự động được triển khai thành một bản xem trước, giúp bạn mở thẳng từ trang issue để dùng thử khi nghiệm thu.

Mở mục **Settings › Code repositories** của dự án, tại dòng **Checks** của `itam-lite`, nhấp **Edit**:

![Mục Code repositories trong cài đặt dự án, nơi có thể chỉnh sửa dòng Checks](https://static-docs.nocobase.com/20261030-studio-code-repositories.webp)

Nhấp **Show prompt** rồi sao chép gửi cho coding agent của bạn. Agent sẽ commit tệp CI, lưu khóa bí mật và mở một PR. Xem chi tiết tại [Kết nối CI](../studio/configure/checks.md).

![Thiết lập kiểm tra: chọn điều kiện kích hoạt và ứng dụng, sau đó gửi prompt cho agent](https://static-docs.nocobase.com/20261030-studio-checks-dialog.webp)

**Tiêu chí hoàn thành**: sau khi bạn merge PR này, dòng **Checks** hiển thị trạng thái đã kết nối, và với mọi PR mở sau đó, bạn đều mở được bản xem trước ngay trên trang issue.
