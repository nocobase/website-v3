---
title: Runtime
metaDescription: "Kết nối các máy chủ nocobase-runner để vận hành Coding Agent trực tuyến trên 22 công cụ lập trình với phạm vi cá nhân/dùng chung, giới hạn chạy đồng thời, tự động tạm dừng theo hạn mức và bảo vệ dung lượng đĩa."
---

**Runtime (`nocobase-runner`)** là **nền móng máy chủ thực thi và công cụ lập trình** dành cho các **Coding Agent** trực tuyến — hoạt động song song với [Dịch vụ model](models.md) dành cho Chat Agent. Khi kết nối máy chủ, máy ảo (VM) hoặc máy trạm của lập trình viên, Coding Agent trực tuyến có thể điều khiển các công cụ lập trình đã đăng nhập cục bộ để đọc code, chạy kiểm thử, gọi CLI của ứng dụng và xử lý các tác vụ kỹ thuật phức tạp nhiều bước.

Nếu đội của bạn chỉ sử dụng [Chat Agent](business-agents.md) dựa trên LLM, bạn không cần thiết lập runtime nào.

- **Quản trị hệ thống**: **System settings › AI › Runtimes** (`/main/settings/runtimes`)
- **Runtime cá nhân**: Mọi thành viên đã đăng nhập có thể tự kết nối máy trạm cá nhân tại **Personal settings › Agent** (`/main/me/agent`) mà không cần quyền quản trị viên.

![Danh sách System settings › AI › Runtimes hiển thị các máy chủ dùng chung và máy trạm cá nhân kèm trạng thái trực tuyến, số lượt chạy đồng thời, công cụ lập trình đã đăng nhập, phạm vi chia sẻ và phiên bản runtime](https://static-docs.nocobase.com/v3/manual/foundation/ai-runtimes.webp)

## Công cụ lập trình hỗ trợ và phạm vi sử dụng

Hệ thống hỗ trợ sẵn 22 công cụ lập trình phổ biến (bao gồm Claude Code, Codex, OpenCode, Cursor, Gemini CLI, Antigravity CLI, Qwen Code và Kimi CLI; trong đó Codex và Claude Code được chọn mặc định). Mỗi runtime đều khai báo phạm vi sử dụng rõ ràng:

- **Personal**: Chỉ nhận các lượt chạy do chính chủ sở hữu khởi tạo và chỉ nạp biến môi trường của chủ sở hữu đó — phù hợp để kết nối máy trạm cá nhân hoặc máy phát triển riêng.
- **Shared**: Nhận lượt chạy từ mọi thành viên trong đội. Chỉ quản trị viên có quyền quản lý runtime mới tạo được runtime dùng chung, hoặc chủ sở hữu có thể nâng cấp một runtime cá nhân sau bước xác nhận bảo mật.

> [!WARNING] Runtime không phải là sandbox
> Các công cụ lập trình chạy với toàn bộ quyền cục bộ của tài khoản hệ điều hành đang vận hành `nocobase-runner`. Hãy triển khai các runtime dùng chung hoặc phục vụ production trên máy ảo (VM), container hoặc máy chủ cô lập riêng — tuyệt đối không cài trên máy trạm chứa tệp cá nhân nhạy cảm hoặc máy chủ cơ sở dữ liệu production chính.

## Kết nối máy chủ và đưa vào vận hành

1. **Tạo runtime và cấp token dùng một lần**: Nhấn **Add runtime**, chọn phạm vi (`Personal` / `Shared`), các công cụ lập trình được phép và giới hạn chạy đồng thời tối đa (mặc định `3`, phạm vi `1–64`, có thể đặt trần riêng cho từng công cụ) để tạo **token đăng ký dùng một lần có hiệu lực trong 10 phút**.
2. **Cài đặt và đăng ký trên máy đích**: Đưa prompt vừa tạo cho một agent trên máy chủ đích để kiểm tra **Node.js 24+**, trạng thái đăng nhập công cụ và thiết lập tiến trình nền (`launchd` trên macOS / `systemd` trên Linux), hoặc chạy lệnh cài đặt một dòng trên `macOS`, `Linux` hay `Windows (WSL)`.
3. **Bật Coding Agent**: Khi đã trực tuyến, máy chủ tự động báo cáo các công cụ lập trình đã đăng nhập và danh sách model khả dụng. Mở **[System settings › AI › Agents](business-agents.md)**, nhấn **Add agent**, chọn **Coding Agent**, rồi đánh dấu công cụ và model bạn muốn cung cấp cho người dùng.

> [!WARNING] Chuẩn bị CLI ứng dụng
> Runtime hiển thị trực tuyến chỉ có nghĩa là máy chủ đã kết nối. Để xử lý hội thoại, Coding Agent trực tuyến còn phải cài gói CLI ứng dụng từ ứng dụng của bạn. Nếu thiếu gói này, hội thoại sẽ thất bại trước khi có phản hồi với lỗi `cliUnavailable`.
>
> - **Production**: `pnpm build` tự động đóng gói CLI ứng dụng.
> - **Phát triển cục bộ**: `pnpm dev` không tự đóng gói. Hãy chạy `pnpm nocobase cli build --universal` tại thư mục gốc của ứng dụng trước; sau đó không cần khởi động lại ứng dụng.

## Cơ chế an toàn khi vận hành

- **Theo dõi hạn mức và tự động tạm dừng**: Các công cụ có báo cáo chu kỳ hạn mức sẽ hiển thị tỷ lệ sử dụng trực tiếp và thời điểm đặt lại; bạn có thể cấu hình ngưỡng **Pause at** (`1–100%`) cho từng công cụ để ngừng nhận lượt chạy mới cho đến khi hạn mức được làm mới.
- **Bảo vệ dung lượng đĩa và giữ nguyên workspace**: Máy chủ tự động dừng nhận lượt chạy mới khi dung lượng đĩa trống xuống dưới ngưỡng an toàn (không làm gián đoạn các lượt đang chạy) và giữ lại các workspace còn thay đổi chưa commit để không thất thoát công việc.
- **Chính sách phía máy chủ và tự cập nhật**: Danh sách kho mã nguồn được phép và tên các biến môi trường truyền qua trong `~/.nocobase-runner/policy.json` được duy trì cục bộ trên máy chủ và chỉ hiển thị ở chế độ chỉ đọc trên giao diện (giá trị bí mật không bao giờ tải lên). Tiến trình nền tự động cập nhật giữa các lượt chạy, hoặc bạn có thể chạy `nocobase-runner update`.
- **Thu hồi và quyền sở hữu**: Máy chủ đang hoạt động phải được **thu hồi (revoke)** trước (vô hiệu hóa token và đưa các lượt đang chờ trở lại hàng đợi) rồi mới có thể xóa. Chủ sở hữu có quyền đổi tên, chỉnh giới hạn đồng thời và hạn mức; quản trị viên có thể bật/tắt công cụ trên máy chủ dùng chung, gỡ trạng thái tạm dừng hạn mức hoặc thu hồi bất kỳ máy chủ nào trong tình huống khẩn cấp.

## Tài liệu liên quan

- Bật các công cụ lập trình đã báo cáo thành trợ lý trực tuyến: [Agent nghiệp vụ](business-agents.md)
- Kết nối LLM đám mây và cục bộ cho Chat Agent và Kho tri thức: [Dịch vụ model](models.md)
- Thiết lập đơn giá hoặc quy tắc gói thuê bao `$0` cho công cụ lập trình: [Mức sử dụng và đơn giá](usage.md)
- Duy trì quy trình chuẩn và nguyên tắc dùng chung cho các agent trực tuyến: [Skills](skills.md)
- Cài đặt và sử dụng CLI ứng dụng, hoặc kết nối qua MCP: [CLI và MCP](cli-and-mcp.md)
- Hướng dẫn lập trình viên về cấu hình, đóng gói và phân phối CLI ứng dụng: [Phát triển › CLI ứng dụng](../../develop/app/cli/app-cli.md)
