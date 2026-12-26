---
title: Cài đặt không gian làm việc
metaDescription: Cấu hình tiền tố mã nhiệm vụ mặc định, vai trò mặc định cho thành viên mới và bộ nhãn dùng chung trên toàn bộ dự án trong Studio.
---

Tại **Settings › Workspace**, quản trị viên và chủ sở hữu quản lý các thiết lập mặc định cho toàn không gian làm việc, bao gồm tiền tố mã nhiệm vụ mặc định, vai trò gán cho thành viên mới được mời và các nhãn nhiệm vụ dùng chung giữa các dự án. Để quản lý tài khoản thành viên và chính sách phân quyền, xem [Thành viên và vai trò](members-and-roles.md).

## Cài đặt chung

Mở **Settings › Workspace › General** để cấu hình các giá trị mặc định toàn cục cho đội nhóm:

![Cấu hình tiền tố mã nhiệm vụ mặc định và vai trò cho thành viên mới tại Settings › Workspace › General](https://static-docs.nocobase.com/v3/studio/workspace-general-en-20261225.webp)

| Thiết lập | Mô tả |
| --- | --- |
| Task key prefix | Tiền tố mặc định áp dụng cho các dự án tạo mới (ví dụ: `NB` sẽ sinh mã `NB-1`, `NB-2`, v.v.). Từng dự án có thể ghi đè tiền tố này trong [Cài đặt dự án](../project/settings.md). Thay đổi tiền tố toàn cục không đổi mã của các nhiệm vụ đã tồn tại |
| Default role for new members | Vai trò tự động gán khi một thành viên được mời chấp nhận lời mời và tham gia không gian làm việc lần đầu (mặc định là **Member**). Vai trò này chỉ áp dụng một lần lúc gia nhập và có thể thay đổi hoặc thu hồi sau đó trong [Thành viên và vai trò](members-and-roles.md) |

> [!NOTE] Xóa vai trò đang đặt làm mặc định
> Nếu một vai trò tùy chỉnh đang được chọn làm **Default role for new members**, hãy chuyển sang vai trò mặc định khác trên trang này trước khi xóa vai trò đó khỏi danh sách vai trò.

## Nhãn toàn cục

Mở **Settings › Workspace › Labels** để tạo và duy trì bộ nhãn dùng chung khả dụng trên mọi dự án, phục vụ phân loại nhiệm vụ, lọc chế độ xem và theo dõi chỉ số bàn giao.

![Tạo và quản lý nhãn dùng chung tại Settings › Workspace › Labels](https://static-docs.nocobase.com/v3/studio/workspace-labels-en-20261225.webp)

- **Tổ chức theo chiều phân loại rõ ràng**: Xây dựng một tập nhãn gọn gàng theo mảng nghiệp vụ, phân hệ, mức độ khẩn cấp hoặc loại thay đổi kèm màu sắc phân biệt để cả đội lọc nhanh trong [My tasks](../use/my-tasks.md) và **Development › Tasks**.
- **Tự động đồng bộ khi chỉnh sửa**: Đổi tên nhãn hoặc đổi màu sắc sẽ cập nhật ngay lập tức trên tất cả nhiệm vụ đang gắn nhãn đó. Xóa nhãn chỉ gỡ bỏ bản thân nhãn chứ không xóa bất kỳ nhiệm vụ nào.
- **Quản lý từ CLI**: Thành viên đăng nhập `nb-studio` với đủ quyền hạn cũng có thể tra cứu và quản lý nhãn không gian làm việc qua lệnh `nb-studio label`. Xem [Tài liệu tham khảo CLI nb-studio](../reference/cli.md).
