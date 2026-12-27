---
title: Bản xem trước PR
metaDescription: "Cấu hình cách dựng bản xem trước PR qua agent hoặc CI, mở và thử lại lượt triển khai bản xem trước, và bỏ qua bản xem trước khi không cần thiết."
---

Khi bật Bản xem trước PR, Studio tự động triển khai một ứng dụng xem trước trực tiếp, truy cập được ngay cho mọi pull request đang mở, đồng thời hiển thị đường dẫn xem trước và tài khoản đăng nhập ban đầu ngay trên trang nhiệm vụ. Quản lý sản phẩm, các bên liên quan và kỹ sư đều có thể kiểm chứng hành vi thực tế trước khi merge. Phương thức build bản xem trước của mỗi kho mã nguồn độc lập với nguồn [Kiểm tra](checks.md).

![Mở bản xem trước PR từ trang nhiệm vụ hoặc sao chép thông tin tài khoản ban đầu của ứng dụng xem trước](https://static-docs.nocobase.com/studio-en-preview-20261218-4281944573.webp)

## Chọn phương thức build

Mở **Settings › Code repositories** trong dự án của bạn, nhấp **Edit** ở dòng **Preview environment** của kho mã nguồn mục tiêu, chọn phương thức build rồi lưu lại:

| Phương thức build | Phù hợp nhất với | Cách xuất bản bản xem trước |
| --- | --- | --- |
| Agent build | Dự án chưa có CI hoặc đội muốn Execution Agent tự xác minh bản xem trước | Agent đóng gói ứng dụng theo thư mục, lệnh build và đường dẫn gói sản phẩm trong `README` hoặc `AGENTS.md` của kho, rồi xuất bản bằng lệnh `nb-studio deploy --preview --file <package-path>` |
| CI build | Kho mã nguồn đã chạy GitHub Actions, Jenkins hoặc pipeline CI khác | CI build gói triển khai cho từng PR và xuất bản qua CLI bằng khóa CI của kho mã nguồn (có thể dùng chung khóa CI bên ngoài của mục Kiểm tra) |
| Do not build | Thư viện, script hoặc kho mã nguồn không cần ứng dụng xem trước trực tiếp | Studio không tạo ứng dụng xem trước cho kho mã nguồn này |

![Chọn phương thức build bản xem trước độc lập tại mục Preview environment](https://static-docs.nocobase.com/studio-guide-en-preview-20261127-ad12d3e0f876.webp)

Khi một nhiệm vụ tạo ứng dụng xem trước lần đầu bằng **Agent build**, người khởi tạo nhiệm vụ phải có quyền tạo ứng dụng. Nếu môi trường lưu trữ bản xem trước đích có báo cáo nền tảng chạy và phiên bản Node.js, Studio sẽ tự động sinh lệnh build khớp với kiến trúc đích đó — hãy giữ nguyên các cờ `--target` và `--node-version` ngay cả khi CI runner chạy trên hệ điều hành hoặc kiến trúc khác.

## Xuất bản bản xem trước từ CI

### GitHub Actions

1. Chọn **CI build** và chuyển sang **GitHub Actions workflow**. Chọn các sự kiện PR kích hoạt và môi trường lưu trữ bản xem trước đích, nhập thư mục ứng dụng (`.` cho thư mục gốc kho mã nguồn, hoặc đường dẫn tương đối như `apps/shop`), rồi xác nhận ID ứng dụng.
2. Giao prompt vừa sinh cho một coding agent có quyền ghi vào kho mã nguồn, hoặc mở rộng phần hướng dẫn thủ công để thêm tệp workflow trong `.github/workflows/`. Lưu khóa CI của kho mã nguồn dưới tên `NB_STUDIO_API_KEY` trong phần Actions secrets của kho.
3. Mở hoặc cập nhật một PR. Khi bản build xuất bản thành công, kiểm tra ứng dụng đã triển khai và commit tương ứng tại **Build history** của kho mã nguồn.

![Xem khóa CI của kho mã nguồn và cấu hình pipeline trong mục CI build](https://static-docs.nocobase.com/studio-guide-en-ci-build-20261127-a2f2cc4abfa1.webp)

### Jenkins hoặc CI khác

1. Chuyển sang thẻ **Other CI** và sao chép đoạn script build-và-xuất-bản vào pipeline PR của bạn. Cấu hình `NB_STUDIO_URL` và `NB_STUDIO_API_KEY`, cài `nb-studio` trên runner và đăng nhập xác thực:

   ```sh
   printf '%s' "$NB_STUDIO_API_KEY" | nb-studio login --server "$NB_STUDIO_URL" --api-key-stdin
   ```

2. Gán `PR`, `SHA` và `CI_RUN_URL` lần lượt bằng số pull request, SHA commit mới nhất và đường dẫn nhật ký build. Script sẽ báo cáo trạng thái build trước rồi hỏi Studio xem PR đó có thực sự cần bản xem trước hay không.
3. Đặt lệnh build của dự án vào trong nhánh điều kiện (ví dụ `pnpm build --target linux-arm64-musl --node-version 24 --tar` cho máy chủ xem trước Alpine Linux ARM64 chạy Node.js 24, trỏ `--file` tới `storage/exports/dist.tar.gz`). Giữ nguyên khối kiểm tra điều kiện để CI tự bỏ qua bước build và triển khai mỗi khi Studio đánh dấu bỏ qua bản xem trước.

<span id="pr-previews"></span>

## Mở và thử lại bản xem trước

**Kiểm chứng trên bản xem trước trực tiếp**:

1. Mở thẻ **Code & previews** của nhiệm vụ và tìm đến PR mục tiêu.
2. Kiểm tra xem commit đang triển khai trên bản xem trước có khớp với commit mới nhất của PR hay không; nếu vừa có commit mới được push lên, hãy chờ bản build cập nhật xong trước khi kiểm thử.
3. Mở ứng dụng xem trước. Nếu cần đăng nhập, thành viên có quyền chỉnh sửa nhiệm vụ có thể nhấp **Account** trên dòng PR ở đầu trang nhiệm vụ để sao chép thông tin tài khoản quản trị ban đầu.

Rà soát lần lượt báo cáo bàn giao ngay trong ứng dụng xem trước, rồi quay lại [Nghiệm thu và merge](../use/accept.md) để phê duyệt hoặc yêu cầu chỉnh sửa. Với **Agent build**, khi nhiệm vụ yêu cầu bản xem trước, agent sẽ tự đóng gói các plugin đã kiểm chứng cục bộ cùng dữ liệu mẫu, triển khai bản xem trước và đăng nhập kiểm tra lại. Studio yêu cầu mọi PR đang mở liên kết với nhiệm vụ phải có bản xem trước cập nhật đến commit mới nhất trước khi nhiệm vụ được gửi đi nghiệm thu.

**Tự ngủ khi nhàn rỗi và tự động dọn dẹp**: Các ứng dụng xem trước nhàn rỗi sẽ tự dừng hoặc chuyển sang trạng thái ngủ đông để giải phóng RAM máy chủ và tự đánh thức ở lần truy cập kế tiếp (đánh thức từ ngủ đông sẽ chậm hơn một chút vì cần chuẩn bị lại tệp đã giải nén). Khi PR được merge hoặc đóng, ứng dụng xem trước tương ứng sẽ tự động được dọn sạch — xem [Môi trường](../admin/environments.md#preview-lifecycle) để biết chính sách vòng đời.

**Khắc phục sự cố và thử triển khai lại**: Nếu triển khai bản xem trước thất bại, mở **Code & previews** để xem thông báo lỗi. Nếu thiếu biến môi trường, hãy bổ sung rồi thử lại. Nếu bạn vừa đổi phương thức build, hãy tải lên gói mới bằng phương thức mới. Với **Agent build**, bạn cũng có thể đưa mã nhiệm vụ cho một agent trong phiên riêng tư để xuất bản hoặc thử lại, hoặc chạy `nb-studio preview status` và `nb-studio preview retry` từ CLI (xem [nb-studio CLI](../reference/cli.md)).

## Bỏ qua bản xem trước

Với các thay đổi tài liệu, tái cấu trúc nội bộ hoặc những chỉnh sửa không cần ứng dụng xem trước đang chạy, bạn có thể bỏ qua bản xem trước theo nhiệm vụ hoặc theo PR:

- **Bỏ qua theo nhiệm vụ**: Bất kỳ thành viên nào có quyền chỉnh sửa nhiệm vụ đều có thể bật **No preview required** trong thuộc tính của nhiệm vụ (bản xem trước đã tồn tại trước đó vẫn dùng được bình thường). Với **Agent build**, khi gửi nghiệm thu sẽ không còn yêu cầu bản xem trước mới nhất. Với **CI build**, workflow được sinh sẵn sẽ tự động bỏ qua bước build và triển khai ở lần kích hoạt kế tiếp (nếu một PR liên kết với nhiều nhiệm vụ, chỉ cần bật tùy chọn này ở bất kỳ nhiệm vụ nào là CI sẽ bỏ qua).
- **Bỏ qua theo PR**: Gắn nhãn `no-preview` cho pull request trên nền tảng Git của bạn, pipeline CI cũng sẽ bỏ qua bước build bản xem trước cho PR đó.
