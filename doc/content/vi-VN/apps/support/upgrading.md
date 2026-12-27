---
title: "Nâng cấp"
description: "Sau khi tùy chỉnh NocoSupport, cách hợp nhất các phiên bản mới từ bản gốc, nâng cấp nền tảng NocoBase và danh sách các tệp cùng dữ liệu cần giữ lại khi nâng cấp."
---

Sau khi bạn đã tùy chỉnh NocoSupport, mã nguồn của bạn và kho lưu trữ NocoSupport chính thức (gọi là upstream bên dưới) sẽ phát triển song song theo hai nhánh riêng. Trang này hướng dẫn cách hợp nhất các phiên bản mới từ upstream trong khi vẫn giữ nguyên các thay đổi của bạn. Nếu chỉ cần triển khai bản build mới, xem [Triển khai](../../core/deployment/choose-a-deployment-method.md).

**Nâng cấp bản cài đặt Docker**

Nếu bạn cài đặt NocoSupport bằng Docker và không chỉnh sửa mã nguồn, xem mục [Nâng cấp](docker.md#upgrade) trong bài Triển khai với Docker.

**Phiên bản và tag**

Mỗi phiên bản NocoSupport đều được gắn tag trong kho mã nguồn theo dạng `v1.0.0-beta.N`; bạn có thể xem danh sách đầy đủ trên [trang tags trên GitHub](https://github.com/nocobase/NocoSupport/tags). Chúng tôi khuyến nghị hợp nhất theo một tag phiên bản cụ thể thay vì một commit bất kỳ trên nhánh `main`.

**Nâng cấp nền tảng NocoBase**

Mỗi phiên bản NocoSupport được xây dựng dựa trên một phiên bản mẫu ứng dụng NocoBase, được ghi nhận tại `nocobase.defaultTemplateVersion` trong `package.json`, tách biệt với số phiên bản riêng của NocoSupport. Khi bạn hợp nhất một phiên bản upstream mới, nền tảng cũng sẽ được nâng cấp theo; đây là cách được khuyến nghị.

Nếu bạn cần gấp một bản vá trong phiên bản NocoBase mới hơn mà upstream chưa kịp nâng cấp, bạn có thể tự nâng cấp trước; xem [Nâng cấp NocoBase Core](../../core/developing-apps/upgrade-nocobase-core.md). Khi giao việc này cho coding agent, bạn chỉ cần nói "nâng cấp NocoBase". Đến khi hợp nhất upstream sau đó:

- Các tệp `package.json`, `pnpm-lock.yaml` và mã framework (`client/routing/`, `client/layouts/`, v.v.) có thể phát sinh xung đột. Với phiên bản các gói phụ thuộc và `defaultTemplateVersion`, hãy chọn phiên bản cao hơn giữa hai bên, sau đó tạo lại tệp lock bằng `pnpm install`.
- Sau khi nâng cấp, bên cạnh các bước kiểm tra thông thường, hãy xác nhận rằng việc gửi nhận email, các kênh chat, Agent, tính toán SLA và thông báo đều hoạt động bình thường, đồng thời chạy `pnpm exec vitest run tests/server/authorization-assignment-safety.test.ts`.

**Hợp nhất một phiên bản upstream mới**

1. **Sao lưu**: sao lưu cơ sở dữ liệu và thư mục `storage/`.
2. **Thêm kho lưu trữ upstream** (chỉ cần làm một lần):

   ```bash
   git remote add upstream https://github.com/nocobase/NocoSupport.git
   ```

3. **Hợp nhất trên một nhánh mới**:

   ```bash
   git fetch upstream --tags
   git switch -c upgrade-nocosupport
   git merge v1.0.0-beta.N
   ```

4. **Giải quyết xung đột**: với mỗi tệp bị xung đột, hãy xem kỹ upstream đã thay đổi gì và bạn đã thay đổi gì để giữ trọn ý định của cả hai phía; không ghi đè đơn thuần một bên lên bên kia. Bạn có thể giao bước này cho coding agent và cho agent biết các tùy chỉnh của bạn nằm ở đâu.
5. **Cài đặt gói phụ thuộc và chạy migration**:

   ```bash
   pnpm install
   pnpm nocobase db apply
   ```

6. **Kiểm tra**: chạy `pnpm typecheck` và `pnpm test`, sau đó khởi động ứng dụng để xác nhận việc đăng nhập, các trang và trường bạn đã tùy chỉnh cũng như các tính năng mới đều hoạt động tốt. Tốt nhất hãy chạy thử một lần trên bản sao cơ sở dữ liệu production chứ không chỉ trên cơ sở dữ liệu trống.
7. Khi mọi thứ đều ổn thỏa, hợp nhất nhánh này trở lại nhánh chính của bạn và triển khai như bình thường.

Để các lần hợp nhất sau nhẹ nhàng hơn:

- Đặt các tùy chỉnh vào các tệp mới bất cứ khi nào có thể và hạn chế chỉnh sửa các tệp lớn của upstream.
- Ghi rõ lý do ở những nơi bạn thay đổi để sau này dễ quyết định cách xử lý xung đột.
- Không sửa mã nguồn cho những điều chỉnh có thể làm trực tiếp trên giao diện; xem [Tùy chỉnh](customization.md).

**Những điều cần lưu ý về migration**

- **Không chỉnh sửa các migration của upstream**: các migration đã hợp nhất là lịch sử của hệ thống; sửa đổi chúng sẽ gây lỗi sai lệch checksum.
- **Đặt tên riêng cho các migration của bạn**: dấu thời gian trong tên tệp phải khác với upstream và tên tệp nên thể hiện rõ là do bạn thêm vào để tránh trùng tên.
- **Cảnh báo checksum**: thỉnh thoảng upstream sẽ chỉnh sửa lại một migration đã phát hành. Nếu sau khi nâng cấp, hệ thống báo sai lệch checksum khi khởi động, hãy chạy `pnpm nocobase db repair` trong terminal.
- **Trường bị xóa hoặc đổi tên**: khi các thiết lập phân quyền đã lưu vẫn tham chiếu tới một trường không còn tồn tại, ứng dụng sẽ không thể khởi động; vì vậy các thay đổi dạng này phải đi kèm một migration cập nhật lại các quyền đó.

- **Phê duyệt từ phiên bản v1.0.0-beta.96 trở về trước**: tính năng phê duyệt hiện chạy trên plugin approvals của NocoBase. Quá trình nâng cấp sẽ xóa các bản ghi phê duyệt cũ mà không chuyển đổi chúng, nên hãy sao lưu cơ sở dữ liệu và xuất ra những bản ghi cần lưu giữ trước khi nâng cấp.

**Các tùy chỉnh lưu trong cơ sở dữ liệu**

Những điều chỉnh dưới đây được lưu trong cơ sở dữ liệu. Chúng không cần hợp nhất khi nâng cấp và sẽ được giữ nguyên như cũ:

- Danh mục dịch vụ, thẻ, quy tắc phân công và quy tắc Ticket push;
- Quy tắc ticket, chẳng hạn thời hạn mở lại ticket;
- Tên ứng dụng, logo và các thiết lập khác trong Appearance;
- Kết nối và cài đặt của từng kênh, bao gồm các mẫu xác nhận tiếp nhận mà bạn đã chỉnh sửa;
- Vai trò, phân quyền và người dùng;
- Các thiết lập trên trang Agent: công tắc, model, ngôn ngữ làm việc, thông tin nền và mức độ của từng năng lực, cùng các dịch vụ model;
- Các kỹ năng đã được chỉnh sửa trên giao diện.

Một kỹ năng tích hợp sẵn mà bạn đã chỉnh sửa sẽ không còn được cập nhật tự động khi nâng cấp. Để áp dụng nội dung mới từ upstream, hãy so sánh kỹ năng đó trong **System settings › AI › Skills** với tệp `ai/skills/<name>/SKILL.md` trong kho mã nguồn và tự hợp nhất thủ công. Các mẫu xác nhận tiếp nhận mà bạn chưa chỉnh sửa sẽ được cập nhật lên nội dung của phiên bản mới.

**Các tệp cần giữ lại khi nâng cấp**

Khi nâng cấp mã nguồn, những thành phần sau không nằm trong kho lưu trữ và bắt buộc phải được giữ nguyên:

- **`config.yml`**: mục `secrets.keys` bên trong dùng để mã hóa các model key, mật khẩu hộp thư và thông tin xác thực nền tảng đã lưu. Nếu khóa này thay đổi, hệ thống sẽ không thể giải mã được các thông tin xác thực đó và bạn sẽ phải nhập lại toàn bộ.
- **Biến môi trường**: chẳng hạn `SECRETS_KEYS`, thông tin kết nối cơ sở dữ liệu `DB_*`, cùng `APP_BASE_PATH` và `APP_PUBLIC_ORIGIN`.
- **Thư mục `storage/`**: chứa cơ sở dữ liệu SQLite mặc định `storage/database.sqlite` và các tệp đính kèm đã tải lên.

Gói triển khai sau khi build cũng không bao gồm tệp cấu hình, cơ sở dữ liệu hay tệp đã tải lên, vì vậy hãy giữ lại chúng mỗi khi bạn triển khai phiên bản mới.
