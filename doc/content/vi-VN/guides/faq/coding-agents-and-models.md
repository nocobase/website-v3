---
title: "Tôi có thể tiếp tục dùng coding agent và model yêu thích của mình không?"
deprecated: true
---

Có. NocoBase không ràng buộc vào một nhà cung cấp model duy nhất nào. Với Core, bạn có thể sử dụng các công cụ lập trình như Claude Code hoặc Codex ngay trong thư mục ứng dụng và yêu cầu agent tuân theo tài liệu hướng dẫn phát triển cùng bộ Skills của dự án. Xem [Phát triển ứng dụng đầu tiên](../../getting-started/develop-your-first-app.md).

Với Studio, hãy cài đặt một công cụ lập trình được hỗ trợ trong runtime đã kết nối và đăng nhập bằng tài khoản tương ứng. Studio sẽ cung cấp các agent dựa trên tổ hợp công cụ và model mà runtime đó báo cáo về. Khả năng sử dụng phụ thuộc vào mức độ hỗ trợ của công cụ, quyền truy cập của tài khoản và trạng thái runtime; chỉ nhập một tên model bất kỳ là chưa đủ để model đó hoạt động.

Để thiết lập ban đầu, xem [Kết nối runtime](../../studio/configure/runtimes.md) và [Cấu hình agent](../../studio/configure/agents.md). Để thêm model hoặc điều chỉnh vai trò trong một đội ngũ hiện có, xem [Cấu hình agent](../../studio/configure/agents.md).

## Codex CLI có dùng được các model DeepSeek không?

Có. Codex hỗ trợ nhà cung cấp model tùy chỉnh. DeepSeek đã công bố hướng dẫn tích hợp Codex chính thức và hỗ trợ nguyên bản Responses API mà Codex sử dụng. Hãy cấu hình nhà cung cấp (provider), model và khóa API DeepSeek theo đúng hướng dẫn đó; chỉ cài đặt Codex hoặc đổi tên model thôi là chưa đủ. Xem [hướng dẫn tích hợp DeepSeek](https://api-docs.deepseek.com/quick_start/agent_integrations/codex/) và [cấu hình nhà cung cấp tùy chỉnh của Codex](https://developers.openai.com/codex/config-advanced/) để biết yêu cầu chi tiết về cấu hình và phiên bản.

Khả năng tương thích phụ thuộc vào phiên bản của công cụ và model; việc hỗ trợ tổ hợp này không đồng nghĩa mọi model đều được hỗ trợ. Trước tiên, hãy kiểm chứng ngay trong thư mục dự án rằng model hoạt động ổn định, đọc được hướng dẫn dự án và thực hiện được các tác vụ phát triển. Khi dùng với Studio, hãy xác nhận thêm rằng runtime đã kết nối báo cáo và sử dụng đúng tổ hợp này.
