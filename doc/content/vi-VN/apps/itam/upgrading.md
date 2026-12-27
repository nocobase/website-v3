---
title: "Nâng cấp"
description: "Sau khi tùy biến NocoITAM, cách hợp nhất phiên bản mới và nâng cấp nền móng NocoBase, cùng các tệp và dữ liệu cần giữ lại khi nâng cấp."
---

Sau khi bạn tùy biến NocoITAM, mã nguồn của bạn và kho mã nguồn NocoITAM chính thức (gọi tắt là upstream bên dưới) sẽ phát triển song song độc lập. Trang này hướng dẫn cách hợp nhất phiên bản mới từ upstream mà vẫn giữ nguyên các thay đổi của bạn. Nếu chỉ cần triển khai một bản build mới, xem [Triển khai](../../core/deployment/choose-a-deployment-method.md).

**Phiên bản và thẻ (tag)**

Mỗi phiên bản NocoITAM được gắn thẻ trong kho mã nguồn theo dạng `v1.0.0-beta.N`; xem [trang thẻ phiên bản trên GitHub](https://github.com/nocobase/NocoITAM/tags). Hãy hợp nhất theo một thẻ phiên bản thay vì một commit bất kỳ trên nhánh `main`.

**Nâng cấp bản cài đặt Docker**

Nếu bạn cài đặt NocoITAM bằng Docker và không chỉnh sửa mã nguồn, hãy xem mục [Nâng cấp](docker.md#upgrade) trong hướng dẫn Triển khai bằng Docker.

**Nâng cấp nền móng NocoBase**

Mỗi phiên bản NocoITAM được xây dựng trên một phiên bản mẫu ứng dụng NocoBase cụ thể, ghi trong `nocobase.defaultTemplateVersion` của tệp `package.json`. Số phiên bản này độc lập với số phiên bản của NocoITAM. Hợp nhất phiên bản mới từ upstream sẽ đồng thời nâng cấp cả nền móng NocoBase, và đó là cách được khuyến nghị.

Nếu bạn cần gấp một bản sửa lỗi từ phiên bản NocoBase mới hơn khi upstream chưa nâng cấp, bạn có thể tự nâng cấp trước; xem [Nâng cấp NocoBase Core](../../core/developing-apps/upgrade-nocobase-core.md). Khi giao cho coding agent, bạn chỉ cần nói "nâng cấp NocoBase". Về sau khi bạn hợp nhất với upstream:

- Các tệp `package.json`, `pnpm-lock.yaml` và mã khung nền (`client/routing/`, `client/layouts/`, v.v.) có thể phát sinh xung đột. Hãy chọn phiên bản cao hơn giữa hai bên cho các gói phụ thuộc và `defaultTemplateVersion`, sau đó tạo lại tệp khóa bằng `pnpm install`.
- Sau khi nâng cấp, ngoài các bước kiểm tra thường lệ, hãy xác nhận Asset Steward, đồng bộ MDM, phê duyệt và thông báo đều hoạt động bình thường, đồng thời chạy `pnpm exec vitest run tests/server/authorization-assignment-safety.test.ts`.

**Hợp nhất phiên bản mới từ upstream**

1. **Sao lưu**: sao lưu cơ sở dữ liệu và thư mục `storage/`.
2. **Thêm kho mã nguồn upstream** (chỉ cần làm một lần):

   ```bash
   git remote add upstream https://github.com/nocobase/NocoITAM.git
   ```

3. **Hợp nhất trên một nhánh mới**:

   ```bash
   git fetch upstream --tags
   git switch -c upgrade-nocoitam
   git merge v1.0.0-beta.N
   ```

4. **Giải quyết xung đột**: với mỗi tệp bị xung đột, hãy xem upstream đã thay đổi gì và bạn đã tùy biến gì để giữ lại ý định của cả hai bên; không ghi đè đơn thuần một bên lên bên kia. Bạn có thể giao bước này cho coding agent kèm ghi chú những nơi bạn đã tùy biến.
5. **Cài đặt gói phụ thuộc và chạy migration**:

   ```bash
   pnpm install
   pnpm nocobase db apply
   ```

6. **Kiểm tra**: chạy `pnpm typecheck` và `pnpm test`, sau đó khởi chạy ứng dụng và kiểm tra đăng nhập, các trang và trường bạn đã tùy biến cùng các tính năng của phiên bản mới. Tốt nhất nên chạy thử một lần trên bản sao cơ sở dữ liệu production chứ không chỉ trên cơ sở dữ liệu trắng.
7. Khi mọi thứ đều ổn thỏa, hợp nhất nhánh đó trở lại nhánh chính và triển khai như bình thường.

Để các lần hợp nhất sau diễn ra suôn sẻ hơn:

- Đặt mã tùy biến trong các tệp mới bất cứ khi nào có thể và hạn chế tối đa việc sửa các tệp lớn của upstream.
- Ghi chú lý do tại mỗi chỗ thay đổi để về sau dễ xác định cách giải quyết xung đột.
- Không sửa mã nguồn cho những điều chỉnh có thể thực hiện ngay trên giao diện; xem [Tùy biến](customization.md).

**Lưu ý về migration**

- **Không sửa migration của upstream**: migration đã hợp nhất là lịch sử; chỉnh sửa nó sẽ gây lỗi sai khác checksum.
- **Đặt tên riêng cho các migration của bạn**: dấu thời gian trong tên tệp phải khác với upstream và tên tệp nên thể hiện rõ là phần bạn thêm vào để tránh trùng tên.
- **Cảnh báo checksum**: đôi khi upstream sẽ điều chỉnh lại một migration đã phát hành. Nếu hệ thống báo sai khác checksum khi khởi chạy sau nâng cấp, hãy chạy `pnpm nocobase db repair` trong terminal.
- **Vòng đời bị đóng băng theo phiên bản**: nếu bạn đã thêm một phiên bản luồng mới cho thiết bị, đơn mua hàng, sửa chữa, kiểm kê hoặc thanh lý và upstream cũng thêm một phiên bản mới, hãy tự đối chiếu thủ công hai định nghĩa khi hợp nhất.
- **Phiên bản mới của luồng phê duyệt cần bật thủ công**: khi upstream cập nhật luồng trong `approvals/`, quản trị viên cần bật phiên bản mới trong **System settings › Approvals** sau khi nâng cấp.
- **Trường bị xóa hoặc đổi tên**: ứng dụng sẽ không thể khởi chạy nếu quyền vai trò đã lưu tham chiếu tới trường không còn tồn tại, vì vậy mọi thay đổi như vậy phải đi kèm migration cập nhật quyền.

**Các tùy biến được lưu trong cơ sở dữ liệu**

Các điều chỉnh sau nằm trong cơ sở dữ liệu nên không cần hợp nhất mã nguồn khi nâng cấp và luôn được giữ nguyên:

- Cài đặt nghiệp vụ: cài đặt chung, phạm vi người phê duyệt, ngưỡng nhắc nhở, quy tắc đánh mã, kết nối MDM và quy tắc đối soát;
- Cài đặt bảng riêng của từng người và cài đặt bảng mặc định cho mọi người;
- Vai trò, phân quyền và người dùng;
- Hướng dẫn nghiệp vụ, công tắc bật/tắt, model, kỹ năng và chỉ dẫn của các agent thiết lập trên trang Agents, cùng các dịch vụ model;
- Dữ liệu danh mục như trường mở rộng của danh mục và bộ thiết bị nhận việc;
- Các kỹ năng đã chỉnh sửa trên giao diện.

Một kỹ năng tích hợp sẵn sau khi bạn đã chỉnh sửa sẽ không còn tự động cập nhật khi nâng cấp. Để dùng nội dung mới từ upstream, hãy so sánh kỹ năng đó trong **System settings › AI › Skills** với tệp `ai/skills/<name>/SKILL.md` trong kho mã nguồn và tự hợp nhất thủ công.

**Các tệp cần giữ lại khi nâng cấp**

Các tệp này không nằm trong kho mã nguồn; hãy giữ nguyên chúng khi nâng cấp mã nguồn:

- **`config.yml`**: mục `secrets.keys` trong tệp này dùng để mã hóa khóa model và client secret của MDM đã lưu. Nếu khóa mã hóa thay đổi, các thông tin xác thực này sẽ không thể giải mã và phải nhập lại.
- **Biến môi trường**: như `SECRETS_KEYS`, thông tin kết nối cơ sở dữ liệu `DB_*`, cùng `APP_BASE_PATH` và `APP_PUBLIC_ORIGIN`.
- **Thư mục `storage/`**: chứa cơ sở dữ liệu SQLite mặc định `storage/itam.sqlite`, các tệp đính kèm và ảnh mẫu thiết bị đã tải lên.

Gói triển khai sau khi build không bao gồm tệp cấu hình, cơ sở dữ liệu hay tệp tải lên, vì vậy hãy nhớ giữ lại chúng khi triển khai phiên bản mới.
