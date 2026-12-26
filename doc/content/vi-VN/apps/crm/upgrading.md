---
title: "Nâng cấp và hợp nhất mã nguồn upstream"
description: "Sau khi tùy chỉnh NocoCRM, cách hợp nhất phiên bản mới từ upstream, xử lý xung đột migration cũng như những tệp và dữ liệu cần giữ lại khi nâng cấp."
---

Sau khi bạn tùy chỉnh NocoCRM, mã nguồn của bạn và kho mã nguồn NocoCRM chính thức (gọi tắt là upstream ở bên dưới) sẽ phát triển tách biệt nhau. Trang này hướng dẫn cách hợp nhất một phiên bản upstream mới mà vẫn giữ nguyên các thay đổi của bạn.

## Phiên bản và tag

Mỗi phiên bản NocoCRM được gắn tag trong kho mã nguồn theo dạng `v1.0.0-beta.N`; xem [trang tags trên GitHub](https://github.com/nocobase/NocoCRM/tags). Hãy hợp nhất theo tag phiên bản thay vì một commit bất kỳ trên nhánh `main`.

## Nâng cấp bản cài đặt Docker

Nếu bạn cài đặt NocoCRM bằng Docker và không chỉnh sửa mã nguồn, xem mục [Nâng cấp](docker.md#upgrade) trên trang Triển khai bằng Docker.

## Nâng cấp nền móng NocoBase

Mỗi phiên bản NocoCRM được xây dựng trên một phiên bản mẫu ứng dụng NocoBase nhất định, ghi tại `nocobase.defaultTemplateVersion` trong `package.json`. Số phiên bản này độc lập với số phiên bản của chính NocoCRM. Hợp nhất phiên bản upstream mới sẽ tự động nâng cấp nền móng đi kèm, và đây là cách được khuyến nghị.

Nếu bạn cần gấp một bản sửa lỗi từ phiên bản NocoBase mới hơn trong khi upstream chưa nâng cấp, bạn có thể chủ động nâng cấp trước; xem [Nâng cấp NocoBase Core](../../core/developing-apps/upgrade-nocobase-core.md). Khi giao việc này cho coding agent, bạn chỉ cần nói "nâng cấp NocoBase". Khi hợp nhất upstream sau đó:

- `package.json`, `pnpm-lock.yaml` và mã framework (`client/routing/`, `client/layouts/`, v.v.) có thể phát sinh xung đột. Hãy chọn phiên bản cao hơn giữa hai bên cho các gói phụ thuộc và `defaultTemplateVersion`, sau đó tạo lại lockfile bằng `pnpm install`.
- Sau khi nâng cấp, ngoài các bước kiểm tra thông thường, hãy xác nhận rằng các agent, email, phê duyệt và thông báo đều hoạt động bình thường, đồng thời chạy `pnpm exec vitest run tests/logic/authorization-assignment-safety.test.ts`.

## Hợp nhất phiên bản upstream mới

1. **Sao lưu**: sao lưu cơ sở dữ liệu và thư mục `storage/`.
2. **Thêm kho upstream** (chỉ thực hiện một lần):

   ```bash
   git remote add upstream https://github.com/nocobase/NocoCRM.git
   ```

3. **Hợp nhất trên một nhánh mới**:

   ```bash
   git fetch upstream --tags
   git switch -c upgrade-nococrm
   git merge v1.0.0-beta.N
   ```

4. **Giải quyết xung đột**: với mỗi tệp bị xung đột, hãy đối chiếu xem upstream đã sửa gì và bạn đã sửa gì để giữ trọn mục đích của cả hai phía; không nên đơn thuần ghi đè một bên bằng bên kia. Bạn có thể giao bước này cho coding agent kèm mô tả về những phần bạn đã tùy chỉnh.
5. **Cài gói phụ thuộc và chạy migration**:

   ```bash
   pnpm install
   pnpm nocobase db apply
   ```

6. **Kiểm tra**: chạy `pnpm typecheck` và `pnpm test`, sau đó khởi chạy ứng dụng để xác nhận việc đăng nhập, các trang và trường bạn tùy chỉnh cùng các tính năng của phiên bản mới đều hoạt động ổn định.
7. Khi mọi thứ đã ổn thỏa, hợp nhất nhánh này trở lại nhánh chính của bạn và [triển khai](../../core/deployment/choose-a-deployment-method.md) như thường lệ.

Để các lần hợp nhất về sau diễn ra suôn sẻ hơn:

- Cố gắng đặt mã tùy chỉnh vào các tệp mới và hạn chế tối đa việc sửa đổi những tệp lớn của upstream.
- Ghi chú rõ lý do ở bất kỳ nơi nào bạn chỉnh sửa để sau này dễ quyết định cách xử lý xung đột.
- Đừng sửa code cho những thứ có thể điều chỉnh trực tiếp trên giao diện; xem phần bên dưới.

## Những điểm cần lưu ý với migration

- **Không sửa các migration của upstream**: migration đã hợp nhất thuộc về lịch sử và việc chỉnh sửa nó sẽ gây lỗi sai lệch checksum.
- **Đặt tên riêng cho các migration của bạn**: dùng mốc thời gian khác với upstream và tên thể hiện rõ đó là migration của bạn để tránh trùng lặp.
- **Cảnh báo checksum**: thỉnh thoảng upstream sẽ điều chỉnh lại một migration đã phát hành, ví dụ để tương thích tốt hơn với PostgreSQL hoặc MySQL. Nếu quá trình khởi động báo sai lệch checksum sau khi nâng cấp, hãy chạy `pnpm nocobase db repair` trong terminal; thêm `--dry-run` trước để xem trước những gì lệnh sẽ thay đổi.
- **Luồng phê duyệt**: nếu cả bạn lẫn upstream đều sửa `approvals/deal/`, hãy so sánh thủ công hai luồng khi hợp nhất. Sau khi nâng cấp, quản trị viên cần kích hoạt phiên bản mới trong **System settings › Approvals**.

## Các tùy chỉnh được lưu trong cơ sở dữ liệu

Những điều chỉnh dưới đây nằm trong cơ sở dữ liệu nên không cần hợp nhất khi nâng cấp và sẽ được giữ nguyên:

- cài đặt nghiệp vụ, trường tùy chỉnh, vai trò và bộ quyền trong System settings;
- hướng dẫn nghiệp vụ cùng model, chỉ dẫn và công tắc của các agent chạy nền;
- các kỹ năng đã được chỉnh sửa trên giao diện.

Một kỹ năng tích hợp sẵn do bạn chỉnh sửa sẽ không được cập nhật tự động khi nâng cấp nữa. Để áp dụng nội dung mới từ upstream, hãy đối chiếu trong **System settings › AI › Skills** với `ai/skills/<name>/SKILL.md` trong kho mã nguồn và hợp nhất thủ công.

## Các tệp cần giữ lại khi nâng cấp

Khi nâng cấp mã nguồn, các thành phần sau không nằm trong kho mã nguồn và bắt buộc phải giữ nguyên:

- **`config.yml`**: giá trị `secrets.keys` trong tệp này dùng để mã hóa khóa model, API key, thông tin đăng nhập hộp thư và token WhatsApp đã lưu. Nếu thay đổi các khóa này, hệ thống sẽ không thể giải mã lại các thông tin xác thực đó.
- **Biến môi trường**: chẳng hạn `SECRETS_KEYS`, các biến kết nối cơ sở dữ liệu `DB_*`, cùng `APP_BASE_PATH` và `APP_PUBLIC_ORIGIN`.
- **Thư mục `storage/`**: chứa cơ sở dữ liệu SQLite mặc định `storage/crm.sqlite` và các tệp đính kèm đã tải lên.

Gói triển khai sau khi build không chứa tệp cấu hình, cơ sở dữ liệu hay tệp đã tải lên, vì vậy bạn cũng cần giữ nguyên chúng khi triển khai phiên bản mới.
