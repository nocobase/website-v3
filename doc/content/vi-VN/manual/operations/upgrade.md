---
title: Nâng cấp phiên bản
metaDescription: "Nâng cấp NocoBase hoặc chuyển sang bản Professional/Enterprise bằng cách yêu cầu coding agent ngay trong kho mã nguồn ứng dụng, kèm bốn hạng mục con người cần kiểm tra trước khi triển khai."
---

Để nâng cấp NocoBase hoặc chuyển từ bản Community sang Professional hay Enterprise, hãy yêu cầu coding agent thực hiện ngay trong kho mã nguồn ứng dụng của bạn. Agent sẽ so sánh thay đổi từ template, giữ nguyên code nghiệp vụ của bạn, cập nhật các gói phụ thuộc và migration, rồi chạy kiểm thử trên một branch Git riêng. Nhiệm vụ của bạn là duyệt kế hoạch, kiểm chứng trên ứng dụng đang chạy và triển khai theo quy trình quen thuộc.

## Nâng cấp bằng coding agent

Hãy commit hết các thay đổi cục bộ để thư mục làm việc Git sạch sẽ, đồng thời đảm bảo bạn đã có bản sao lưu production có thể khôi phục được.

### Nâng cấp lên phiên bản NocoBase mới hơn

Chạy prompt sau tại thư mục gốc của ứng dụng (thay "phiên bản mới nhất" bằng số phiên bản cụ thể nếu cần):

```prompt
Nâng cấp NocoBase trong ứng dụng này lên phiên bản mới nhất.

Hãy kiểm tra dự án và lập kế hoạch nâng cấp trước mà không chỉnh sửa tệp nào:
- Phiên bản hiện tại và phiên bản đích
- Các tệp template, gói phụ thuộc, plugin bị ảnh hưởng và các trang đã eject
- Bất kỳ migration cơ sở dữ liệu hoặc thay đổi cấu hình nào tôi cần xem xét

Sau khi tôi duyệt kế hoạch, hãy áp dụng nâng cấp trên một branch Git mới, giữ nguyên toàn bộ tính năng nghiệp vụ và giao diện hiện có, chạy đầy đủ bộ kiểm thử và báo cáo kết quả. Chưa triển khai lên production.
```

### Chuyển sang bản Professional hoặc Enterprise

Bạn có thể nâng cấp một ứng dụng Community hiện có lên Professional hoặc Enterprise (hoặc từ Professional lên Enterprise) mà vẫn giữ nguyên toàn bộ code nghiệp vụ và dữ liệu. Trước tiên, đăng nhập vào registry thương mại trên terminal của bạn (tuyệt đối không dán thông tin đăng nhập vào khung chat):

```bash
npm login --registry=https://pkg-v3.nocobase.com/ --scope=@nocobase
```

Sau đó yêu cầu coding agent:

```prompt
Nâng cấp ứng dụng này lên phiên bản Enterprise mới nhất. Hãy kiểm tra quyền truy cập registry thương mại, tính tương thích phiên bản và các thay đổi cần thiết, rồi gửi kế hoạch trước mà không chỉnh sửa tệp nào.
Sau khi tôi xác nhận, hãy thực hiện chuyển đổi trên một branch Git mới, giữ nguyên các tính năng nghiệp vụ và dữ liệu hiện có, và không tự động bật Multi-app hay Multi-portal.
```

## Bốn điều chính bạn cần tự kiểm tra

Hãy để coding agent đảm nhiệm phần hợp nhất (merge), còn bạn giữ quyền giám sát ở bốn điểm sau:

1. **Chọn đúng quy trình**:
   - Phát hành thay đổi nghiệp vụ của chính bạn: build và triển khai như bình thường — xem [Triển khai production](deployment/overview.md).
   - Cập nhật một plugin đơn lẻ: yêu cầu coding agent cập nhật riêng plugin đó — xem [Plugin](../foundation/plugins.md).
   - Nâng cấp bản thân NocoBase hoặc chuyển đổi phiên bản thương mại: làm theo trang này.
2. **Duyệt kế hoạch nâng cấp**: Kiểm tra kỹ xem các tính năng nghiệp vụ, giao diện tùy chỉnh, tệp đã eject và các migration cơ sở dữ liệu sắp chạy có hợp lý không trước khi đồng ý sửa đổi.
3. **Kiểm chứng trên môi trường thử nghiệm**: Đừng chỉ dựa vào kiểm thử tự động. Hãy đăng nhập bằng cả tài khoản quản trị và vai trò thông thường để kiểm tra dữ liệu cũ, thao tác ghi mới, tải lên/tải xuống tệp và các phân quyền trọng yếu trước khi merge và triển khai.
4. **Sao lưu trước khi triển khai**: Rollback code không hoàn tác được các migration cơ sở dữ liệu đã chạy. Luôn sao lưu cơ sở dữ liệu, tệp tải lên và `config.yml` (bao gồm `secrets.keys`) trước khi cập nhật production.

## Tham khảo nâng cấp thủ công

Nếu bạn muốn tự nâng cấp không cần coding agent hoặc muốn xem các lệnh bên dưới, hãy mở rộng phần tóm tắt sau hoặc đọc hướng dẫn chi tiết tại [Phát triển › Nâng cấp bản mẫu và kiểm tra tương thích](../../develop/app/build.md#nâng-cấp-bản-mẫu-và-kiểm-tra-tương-thích).

<details>
<summary>Các bước nâng cấp thủ công (nhấn để mở rộng)</summary>

1. **Kiểm tra phiên bản gốc và phiên bản đích**: Đọc `nocobase.templatePackage` và `nocobase.defaultTemplateVersion` trong `package.json`, sau đó kiểm tra phiên bản mới nhất bằng `npm view <template-package>@latest version` (thêm `--@nocobase:registry=https://pkg-v3.nocobase.com/` cho bản thương mại).
2. **Hợp nhất ba chiều (three-way merge) trên branch mới**: Tạo một branch Git riêng, so sánh diff giữa template gốc và template đích, rồi gộp các thay đổi từ upstream trong khi giữ nguyên code nghiệp vụ, route, menu và `config.yml`. Tránh nâng đồng loạt tất cả gói `@nocobase/*` một cách máy móc và tuyệt đối không chỉnh sửa các migration đã áp dụng.
3. **Cài gói phụ thuộc, kiểm tra thành phần đã eject và chạy thử migration**:
   ```bash
   pnpm install && pnpm dedupe
   pnpm nocobase skills sync
   pnpm nocobase plugin eject --status
   pnpm nocobase db apply --dry-run --json
   pnpm nocobase db repair --dry-run --json
   ```
4. **Kiểm chứng và cập nhật mốc phiên bản**: Chạy migration trên môi trường staging, chạy `pnpm check` đến khi vượt qua toàn bộ, cập nhật `nocobase.defaultTemplateVersion` trong `package.json` rồi triển khai theo quy trình production tiêu chuẩn của bạn.

</details>

## Tài liệu liên quan

- Build và triển khai bản phát hành mới: [Tổng quan triển khai production](deployment/overview.md)
- Bật hoặc cập nhật từng plugin riêng lẻ: [Plugin](../foundation/plugins.md)
- Kiểm tra `config.yml` và cấu hình runtime: [Cấu hình ứng dụng](configuration.md)
- Hướng dẫn nâng cấp đầy đủ cho lập trình viên: [Phát triển › Nâng cấp bản mẫu và kiểm tra tương thích](../../develop/app/build.md#nâng-cấp-bản-mẫu-và-kiểm-tra-tương-thích)
