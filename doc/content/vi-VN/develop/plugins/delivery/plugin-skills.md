---
title: Plugin Skills
metaDescription: "Soạn thảo và đồng bộ các Skill tích hợp plugin trong skills/ dành cho Agent của ứng dụng chủ, đồng thời duy trì quy ước phát triển và xác minh ở cấp mã nguồn trong tệp AGENTS.md ở gốc plugin."
---

Một plugin NocoBase 3 có thể bao gồm hai loại tài liệu hướng dẫn Agent phục vụ hai đối tượng và trách nhiệm khác nhau:

| Tệp | Đối tượng | Nội dung cốt lõi | Có đồng bộ qua `skills sync` không? |
| --- | --- | --- | --- |
| `<plugin>/skills/<skill>/SKILL.md` | Agent của ứng dụng chủ sử dụng plugin | Điểm vào công khai, điều kiện tiên quyết, bước tích hợp, phân quyền và cách xác minh | Có (đồng bộ tới `<app>/.agents/skills/<skill>/`) |
| `<plugin>/AGENTS.md` (và `CLAUDE.md`) | Lập trình viên và Agent duy trì mã nguồn plugin | Bố cục mô-đun nội bộ, thay đổi đi kèm, hợp đồng tương thích và lệnh kiểm tra | Không (nằm lại tại gốc plugin) |

Plugin Skill chỉ giải thích cách sử dụng hợp đồng công khai của plugin. Nó **không** triển khai logic lúc chạy và **không** tự động đăng ký các điểm vào Client, Server hay CLI. Tách riêng hướng dẫn tích hợp cho bên sử dụng trong `skills/` và ràng buộc duy trì mã nguồn trong `AGENTS.md` giúp cả hai tài liệu luôn tập trung và súc tích.

## Soạn thảo Plugin Skills (`skills/`)

### Khi nào nên viết và quy tắc đặt tên theo quyền sở hữu gói

Hãy cung cấp Plugin Skill khi Agent của ứng dụng cần gọi API công khai của plugin, lắp ghép component hay hook được export, phân giải `ServiceToken`, chạy lệnh CLI hoặc xử lý sự cố cấu hình. Một plugin chỉ chứa một trang độc lập đơn giản không có bước tích hợp bổ sung nào thì không cần Skill.

Khi tạo plugin mới, truyền `--with skills` để sinh bản nháp và thay thế bằng các năng lực thực tế đã xác minh trước khi đăng ký plugin. Với plugin đã có sẵn, hãy tạo trực tiếp thư mục `skills/`:

```text
packages/app-plugin-notice-cli/
├── cli/
├── skills/
│   └── acme-app-plugin-notice-cli/
│       └── SKILL.md
└── package.json
```

Tên thư mục Skill phải khớp với trường `name` trong frontmatter và tuân thủ nghiêm ngặt tiền tố theo quyền sở hữu gói (chữ thường dạng kebab-case):

- `@nocobase/app-plugin-notice-cli` ánh xạ thành tiền tố `nocobase-app-plugin-notice-cli`.
- Giữ nguyên scope riêng trong tiền tố: `@acme/app-plugin-notice-cli` ánh xạ thành `acme-app-plugin-notice-cli` và không được nhận tiền tố `nocobase-*`.
- Khi tách thành nhiều Skill, hãy tách theo **tác vụ độc lập phía ứng dụng chủ** (không tách theo thư mục `client/` hay `server/`) và nối hậu tố tác vụ sau tiền tố sở hữu (ví dụ `acme-app-plugin-audit-diagnostics`).
- Không bao giờ chiếm dụng tiền tố của gói khác hoặc tên dành riêng `nocobase-app-plugin-development`.

Đảm bảo mảng `files` trong `package.json` của plugin bao gồm cả `dist` và `skills` để Skills được đóng gói cùng bản phát hành:

```json
{
  "files": ["dist", "skills"]
}
```

### Cấu trúc `SKILL.md` xoay quanh tác vụ phía ứng dụng chủ

Tổ chức nội dung xoay quanh các tác vụ thực tế mà Agent của ứng dụng sẽ thực hiện:

- Nêu rõ điều kiện kích hoạt cụ thể và các trường hợp loại trừ tường minh trong `description`.
- Giữ `SKILL.md` ngắn gọn, dễ thực thi, chỉ bao gồm điều kiện tiên quyết, các bước tích hợp ngắn nhất, ranh giới phân quyền cùng quyền sở hữu và tiêu chí nghiệm thu quan sát được. Đưa các bảng tham số dài hoặc hướng dẫn xử lý sự cố vào các tệp được liên kết trực tiếp dưới thư mục `references/` ngang cấp.
- Bảng dưới đây tóm tắt những ranh giới cần nêu rõ khi viết Skill:

| Điều cần nêu rõ | Điều tuyệt đối không hướng dẫn App Agent làm |
| --- | --- |
| Các subpath export công khai, `ServiceToken` gốc, đường dẫn API, lệnh CLI và tài nguyên UI Library | Import tệp mã nguồn nội bộ của plugin hoặc đường dẫn sâu chưa export |
| Danh tính xác thực, quyền tài nguyên và thao tác, phạm vi dữ liệu và ranh giới endpoint công khai | Xem việc ẩn nút trên giao diện như kiểm tra phân quyền phía server |
| Điều kiện tiên quyết ứng dụng phải chuẩn bị (bảng nghiệp vụ, mục cấu hình, cấp quyền vai trò, đăng ký plugin tường minh) | Mặc định plugin đã được đăng ký và bật chỉ vì phụ thuộc đã cài đặt |
| Mã lỗi ổn định, trường đầu ra, yêu cầu lũy đẳng và phương pháp xác minh quan sát được | Dùng `plugin inspect` thay cho kiểm chứng hành vi thực tế |
| Chỉ mô tả các năng lực hiện đã triển khai và những mục tiêu nằm ngoài phạm vi | Viết tài liệu cho các giao diện đang dự kiến hoặc chưa triển khai |

Chỉ rõ các ranh giới dễ gây hiểu nhầm: ví dụ, chỉ import một Client component công khai không đòi hỏi phải thêm plugin vào `client/plugins.ts` (chỉ đăng ký khi `./client` cung cấp một runtime plugin factory), và phía server phải import đúng `ServiceToken` gốc do plugin cung cấp export thay vì tạo lại một token mới với cùng chuỗi tên.

Ví dụ tối giản của `SKILL.md`:

````markdown
---
name: acme-app-plugin-notice-cli
description: Preview notice text with the installed notice-cli plugin when checking whitespace or character counts. Does not save, publish, or send notices.
---

# Preview notice text

Work from the target App root using the plugin's public CLI; do not import private source files.

- **Prerequisites**: `@acme/app-plugin-notice-cli` is installed and its `./cli` entry is registered in `cli/plugins.ts`.
- **Command**: run `pnpm nocobase notice-cli preview --text "Hello" --json`.
- **Contract**: trims surrounding whitespace, accepts 1-200 UTF-16 code units, and returns `ok: true`, `result.text`, and `result.length` (Unicode code points). Blank or oversized text exits nonzero with `error.code: "INVALID_TEXT"`.
- **Scope**: read-only preview; does not persist, publish, or send notices.
````

### Đồng bộ và xác minh Plugin Skills

Khi chạy `pnpm nocobase plugin register` trong ứng dụng đích, mặc định các Skills đi kèm plugin sẽ tự động được đồng bộ (trừ khi truyền `--no-skills`). Bạn cũng có thể chủ động đồng bộ thủ công từ thư mục gốc ứng dụng bất cứ lúc nào:

```bash
# Đồng bộ Skills từ toàn bộ phụ thuộc @nocobase/* được khai báo trực tiếp và các plugin đã đăng ký
pnpm nocobase skills sync

# Chỉ đồng bộ một gói đã cài đặt cụ thể
pnpm nocobase skills sync --package @acme/app-plugin-notice-cli
```

Lưu ý ranh giới quyền sở hữu thư mục `.agents/` phía ứng dụng (khớp với `.gitignore` của mẫu ứng dụng):

- **`.agents/skills/`, `.claude/skills/` và `.agents/.skills-sync.json`** là đầu ra đồng bộ tự động và đã nằm trong `.gitignore`. Không bao giờ sửa trực tiếp các bản sao đã đồng bộ. Một lượt đồng bộ đầy đủ sẽ tự động dọn dẹp Skills cũ từ các gói đã gỡ bỏ trong khi vẫn giữ nguyên các Skill riêng của ứng dụng không mang tiền tố `nocobase-`.
- **`.agents/rules/`** thuộc quyền sở hữu của ứng dụng, được commit vào Git và không bao giờ bị `skills sync` ghi đè.

Sau khi đồng bộ, hãy xác minh ba điểm sau:

1. Xác nhận `<app>/.agents/skills/<skill>/SKILL.md` đã được đồng bộ và tệp lưu trữ tạo bởi `pnpm --filter <plugin> pack` có bao gồm `skills/`.
2. Thực hiện trọn quy trình theo đúng nội dung Skill trong ứng dụng đích cho cả luồng tích hợp lẫn các nhánh lỗi, xác nhận câu lệnh, đầu vào, phân quyền và đầu ra khớp hoàn toàn với phần triển khai.
3. Mỗi khi các export công khai, câu lệnh, đầu vào, phân quyền hoặc bước xác minh thay đổi, hãy cập nhật `skills/` ngay trong cùng thay đổi đó.

## Duy trì hướng dẫn phát triển plugin (`AGENTS.md`)

`@nocobase/create-plugin` tạo sẵn `AGENTS.md` và `CLAUDE.md` tại gốc plugin (`CLAUDE.md` chỉ tham chiếu `@AGENTS.md` để duy trì một nguồn sự thật duy nhất). Hãy tập trung `AGENTS.md` vào các quy ước đặc thù của riêng plugin mà Agent không thể suy ra trực tiếp từ tên thư mục, tránh lặp lại hướng dẫn phát triển plugin chung:

| Chủ đề | Chi tiết trọng tâm cần ghi lại |
| --- | --- |
| Trách nhiệm và quyền sở hữu | Plugin này sở hữu những gì, và bảng, phân quyền hay quy trình nào thuộc về ứng dụng chủ hoặc plugin khác |
| Điểm vào chính và thay đổi đi kèm | Đường dẫn các mô-đun cốt lõi, cùng các export, kiểm thử, README và Skills phải cập nhật đồng thời khi thay đổi hành vi |
| Hợp đồng tương thích | Đường dẫn export dùng từ bên ngoài, đường dẫn API, `operationId`, tham số CLI, mã lỗi và `ServiceToken` |
| Lệnh xác minh | Các script gói thực tế chạy từ gốc ứng dụng (như `pnpm --filter <pkg> check`) và các bước nghiệm thu phía ứng dụng chủ |
| Ràng buộc đặc biệt | Các chi tiết dễ bỏ sót (như quy tắc đếm ký tự, ràng buộc migration hoặc thứ tự giải phóng tài nguyên khi shutdown) |

Mỗi khi hợp đồng công khai thay đổi, hãy cập nhật đồng bộ `AGENTS.md`, `README.md`, kiểm thử và `skills/`, đồng thời dọn bỏ kịp thời các ghi chú xử lý sự cố tạm thời.

## Tài liệu liên quan

- Bố cục thư mục plugin, manifest gói và các điểm vào công khai: [Cấu trúc plugin](../start/plugin-structure.md)
- Kiểm thử và đóng gói phát hành plugin: [Kiểm thử](testing.md), [Build và phát hành](build-and-publish.md)
