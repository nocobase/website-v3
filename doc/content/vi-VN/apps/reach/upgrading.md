---
title: Nâng cấp và hợp nhất mã nguồn upstream
description: Sau khi tùy chỉnh NocoReach, hợp nhất các phiên bản mới, xử lý xung đột và biết những tệp, dữ liệu nào cần giữ lại khi nâng cấp.
---

Sau khi bạn tùy chỉnh NocoReach, code của bạn và kho mã NocoReach chính thức (gọi tắt là upstream ở bên dưới) sẽ phát triển tách biệt. Hãy làm theo các bước sau để hợp nhất phiên bản upstream mới mà vẫn giữ các thay đổi của bạn.

Với hệ thống cài bằng Docker mà bạn chưa thay đổi code, hãy xem [Nâng cấp](docker.md#upgrade) trong Triển khai bằng Docker.

## Phiên bản và tag

Mỗi phiên bản NocoReach được gắn tag `v1.0.0-beta.N` trong kho mã; xem [trang tag trên GitHub](https://github.com/nocobase/NocoReach/tags). `CHANGELOG.md` liệt kê thay đổi của từng phiên bản. Hãy hợp nhất phiên bản theo tag, không phải một commit bất kỳ trên nhánh `main`.

Mỗi phiên bản được xây dựng trên phiên bản mẫu ứng dụng NocoBase ghi ở `nocobase.defaultTemplateVersion` trong `package.json`. Hợp nhất phiên bản upstream mới cũng nâng cấp NocoBase. Để chỉ nâng cấp NocoBase, hãy xem [Nâng cấp phiên bản](../../manual/operations/upgrade.md).

## Hợp nhất phiên bản mới

1. **Sao lưu** cơ sở dữ liệu, `config.yml` và thư mục `storage/`.
2. **Thêm kho mã upstream** (chỉ cần một lần):

   ```bash
   git remote add upstream https://github.com/nocobase/NocoReach.git
   ```

3. **Hợp nhất trên một nhánh mới**:

   ```bash
   git fetch upstream --tags
   git switch -c upgrade-nocoreach
   git merge v1.0.0-beta.N
   ```

4. **Xử lý xung đột**; xem bên dưới.
5. **Cài đặt các gói phụ thuộc và chạy migration**:

   ```bash
   pnpm install
   pnpm nocobase db apply
   ```

6. **Kiểm tra**: chạy `pnpm typecheck` và `pnpm test`, rồi khởi chạy ứng dụng và xác nhận việc đăng nhập, đồng bộ dữ liệu, phân tích hằng ngày, thực hiện tác vụ và các tính năng bạn đã tùy chỉnh đều hoạt động.
7. Khi mọi thứ đã đúng, hợp nhất lại vào nhánh chính và [triển khai](../../manual/operations/deployment/overview.md) như thường lệ.

Hãy giữ lại những mục sau khi nâng cấp, vì chúng không nằm trong kho mã:

- **`config.yml`** và biến môi trường: `secrets.keys` mã hóa khóa model, ủy quyền Google và thông tin xác thực của từng nguồn dữ liệu; nếu thay đổi, sẽ không đọc được các thông tin này;
- **Thư mục `storage/`**: cơ sở dữ liệu SQLite mặc định và các tệp đã tải lên.

Quy tắc, quy trình thực hiện, kỹ năng, vai trò và kiến thức dự án thay đổi trên giao diện được lưu trong cơ sở dữ liệu và vẫn còn sau khi nâng cấp.

## Xử lý xung đột

Với mỗi tệp xung đột, trước hết hãy tìm hiểu upstream đã thay đổi gì và bạn đã thay đổi gì, rồi giữ mục đích của cả hai; không chỉ lấy bên này ghi đè bên kia. Bạn có thể giao bước này cho coding agent và cho biết mình đã tùy chỉnh những gì.

- **Gói phụ thuộc**: lấy phiên bản cao hơn trong `package.json` và tạo lại lockfile bằng `pnpm install`.
- **Migration**: không sửa migration của upstream. Đặt cho migration của bạn dấu thời gian khác và tên cho biết đó là của bạn. Nếu sau khi nâng cấp báo checksum không khớp, trước hết hãy chạy `pnpm nocobase db repair --dry-run` để xem những gì sẽ thay đổi.
- **Bản dịch**: nếu cả hai bên đều thêm văn bản, hãy giữ các mục của cả hai.

Hãy viết phần tùy chỉnh trong tệp mới khi có thể, thay đổi các tệp lớn của upstream ít nhất có thể, và ghi lại lý do ngay tại nơi bạn thay đổi. Lần hợp nhất sau sẽ dễ hơn.
