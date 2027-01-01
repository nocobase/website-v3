---
title: Cấu trúc định nghĩa
metaDescription: "Cấu trúc định nghĩa phê duyệt: cây thư mục, tệp JSON cốt lõi, quy tắc dữ liệu và phân quyền, nút luồng, biểu thức nhánh, chọn người theo phòng ban và định dạng kiểm thử tự động."
---

Mỗi quy trình phê duyệt là một tập hợp tệp văn bản nằm dưới `approvals/<key>/` trong kho mã nguồn ứng dụng, với tên thư mục là khóa của quy trình. Sau khi chỉnh sửa tệp, chạy `pnpm nocobase approvals check` để kiểm tra mọi tệp kèm số dòng và JSON pointer; hãy coi đầu ra của lệnh kiểm tra này là căn cứ chính thức.

## Cấu trúc gói và các tệp cốt lõi

Trong kho mã nguồn ứng dụng, mỗi quy trình phê duyệt nằm dưới `approvals/<key>/`, trong đó tên thư mục chính là khóa duy nhất của quy trình. Khi rà soát pull request hoặc xem **View changes › All files** trong trình thiết kế bản Pro, hãy dùng bảng đối chiếu này để biết thay đổi ảnh hưởng đến phần nào:

| Tệp hoặc thư mục | Tính năng hoặc tab tương ứng trong trình thiết kế | Điểm cần kiểm tra khi rà soát |
| --- | --- | --- |
| `approval.json` | Thông tin cơ bản (tên, biểu tượng, danh mục, mẫu tiêu đề, định dạng số chứng từ, trường tóm tắt, thứ tự biểu mẫu mặc định) | Các trường dùng trong mẫu tiêu đề phải hiển thị ở mọi bước; kiểm tra định dạng số và chu kỳ đặt lại |
| `model.json` | Trường biểu mẫu (kiểu trường, tùy chọn, kiểm tra hợp lệ, quan hệ, tệp đính kèm) | Trường mới mặc định là chỉ xem ở các bước sau; cần kiểm tra kỹ các trường bảo mật |
| `flow.json` | Sơ đồ luồng (các nút, nhánh, quy tắc người xử lý, phương thức phê duyệt, thao tác được phép) | Kiểm tra biên điều kiện rẽ nhánh, quy tắc người xử lý và xem có khóa `key` nào của nút bị đổi không |
| `permissions.json` | Tab Fields của nút (ẩn, chỉ xem, được sửa, bắt buộc ở từng bước) | Xác nhận các trường bảo mật đã được ẩn ở những bước bị giới hạn và nút gửi bản sao |
| `locales/<lang>.json` | Nhãn đa ngôn ngữ (tên quy trình, nhãn trường, tùy chọn, tên bước) | Đảm bảo đủ khóa cho ngôn ngữ mặc định; giữ nguyên khóa cũ khi đổi tên nút |
| `env.json` | Người dùng chỉ định đích danh (chỉ dùng tài khoản phát triển và kiểm thử) | Xác nhận không có tài khoản người dùng thật trên production bị commit vào kho mã nguồn |
| `hooks/` | Sự kiện (`hooks/<moment>.ts`) | Kiểm tra bảng nghiệp vụ được đọc/ghi, mốc kích hoạt và chiến lược đồng bộ ngoài |
| `tests/` | Ca kiểm thử tự động và dữ liệu mẫu | Xác nhận các quy tắc nghiệp vụ cốt lõi và ranh giới phân quyền đều được bao phủ |
| `notifications.json` | Tab Notifications trên Pro (ghi đè ở cấp quy trình) | Chỉ có trên Pro; kiểm tra người nhận, kênh gửi và phạm vi hiển thị trường |
| `steps/` | Tab Interface của nút trên Pro (trang biểu mẫu tùy chỉnh) | Chỉ có trên Pro; kiểm tra để không bỏ sót trường bắt buộc |
| `prints.json`, `prints/` | Thiết lập Print trên Pro (mẫu in và tệp Word) | Chỉ có trên Pro; kiểm tra ai được in ở trạng thái nào và các biến trong mẫu Word |
| `connections/` | Không có tab (ghi chú và tệp kiểu cho kết nối ngoài) | Chỉ có trên Pro; xác nhận không chứa thông tin đăng nhập |

Bản Community đã bao gồm các tệp định nghĩa phê duyệt cốt lõi và sự kiện cơ bản (đọc/ghi cơ sở dữ liệu chính và gọi hàm server đồng bộ). Khi đăng ký plugin Pro (`@nocobase/app-plugin-approvals-pro`), bạn có thêm ghi đè thông báo theo quy trình (`notifications.json`), trang biểu mẫu tùy chỉnh (`steps/`), mẫu in (`prints.json`), tệp đi kèm cho kết nối ngoài (`connections/`), ghi ngược cơ sở dữ liệu ngoài và sự kiện bất đồng bộ cùng các tùy chọn luồng nâng cao như bỏ phiếu, chuyển tiếp, thêm người ký, gộp duyệt trùng và chuyển quản trị viên khi trống người xử lý. Các gói dùng phần mở rộng Pro cần bật plugin Pro để vượt qua bước kiểm tra và nhập gói.

```text
approvals/
  expense-claim/
    approval.json        Tên, biểu tượng, danh mục, tiêu đề yêu cầu và các trường tóm tắt
    model.json           Các trường biểu mẫu yêu cầu
    flow.json            Các nút, nhánh, người xử lý và thao tác được phép
    permissions.json     Phân quyền trường theo từng bước
    locales/<lang>.json  Văn bản đa ngôn ngữ
    env.json             Người dùng cụ thể (chỉ dùng tài khoản phát triển và kiểm thử)
    hooks/<moment>.ts    Tùy chọn: sự kiện
    lib/*.ts             Tùy chọn: hàm tiện ích thuần dùng chung cho hook và trang
    tests/               Tùy chọn: ca kiểm thử tự động và dữ liệu mẫu
    notifications.json   Tùy chọn, Pro: ghi đè thông báo ở cấp quy trình
    steps/<node>.tsx     Tùy chọn, Pro: trang biểu mẫu tùy chỉnh
    prints.json          Tùy chọn, Pro: thiết lập mẫu in
    prints/*.docx        Tùy chọn, Pro: tệp mẫu Word
    connections/<name>/  Tùy chọn, Pro: tệp đi kèm cho kết nối ngoài
```

Khi đã đăng ký `@nocobase/app-plugin-approvals-pro`, gói phê duyệt có thể sử dụng thêm `notifications.json`, `steps/`, `prints.json`, `prints/`, `connections/`, cùng các thiết lập như `mode: "vote"`, `settings.dedupe`, `onEmpty: "admin"`, `actions.transfer`, `actions.addSigner` và `notifications` ở cấp nút. Nếu ứng dụng đích không bật Pro, hãy xóa hoàn toàn các tệp và khóa này (kể cả khi giá trị là `false`) để kiểm tra và nhập gói thành công.

- **`approval.json`**: khai báo `name` (bắt buộc), `icon` (tên biểu tượng Lucide), `category`, `title` (các trường tham chiếu bằng `{{field}}` phải hiển thị ở `start`, `resubmit` và mọi bước `approve`, `handle`, `cc`; cũng hỗ trợ `{{applicant.nickname}}` và `{{documentNo}}`), tùy chọn `numbering` (định dạng số chứng từ, tối đa 64 ký tự, yêu cầu đúng một biến số thứ tự như `{{0000}}` kèm tổ hợp bất kỳ của `YYYY`/`YY`, `MM`, `DD` và ký tự phân cách như `CG-{{YYYY-MM}}-{{0000}}` hoặc `CG/{{YYYY}}/{{MM}}/{{0000}}`, tự động đặt lại theo đơn vị ngày nhỏ nhất trong `approvals.timeZone`), `summary` (khuyến nghị tối đa ba trường; vượt quá sáu trường sẽ không đạt kiểm tra schema), `refKey` tùy chọn (ví dụ `"purchases:{{orderNo}}"`), và `startFormOrder`.
- **`model.json`**: khai báo mảng `fields` có thứ tự (`name`, `type`, kèm các thuộc tính tùy chọn `interface`, `ui` và `validation`):
  - Giá trị mặc định hỗ trợ `{{today}}`, `{{now}}` và `{{actor.id}}` (cho `belongsTo` trỏ tới `users`).
  - Kiểm tra hợp lệ hỗ trợ `minimum` / `maximum`, `minLength` / `maxLength` / `pattern`, `minItems` / `maxItems` và `nullable: false` (bắt buộc ngay cả khi lưu nháp).
  - Chọn đơn dùng `type: "enum"`, chọn nhiều dùng `type: "json"` kết hợp `interface: "multiSelect"`; quan hệ hỗ trợ `belongsTo` (lưu ảnh chụp), `hasOne` và bảng con; tệp đính kèm dùng `belongsTo` / `hasMany` trỏ tới `files`.
- **`permissions.json`**: đặt từng trường cấp cao nhất theo từng cột (`start`, `resubmit` và khóa của từng nút `approve`, `handle`, `cc`; nút `parallel` không có cột riêng, còn mỗi nút phê duyệt bên trong các nhánh của nó đều có cột riêng) thành `hide` (mặc định), `read`, `edit` hoặc `req` (`cc` chỉ chấp nhận `hide` / `read`). Nhớ cập nhật các cột khi thêm hoặc đổi tên nút.
- **`locales/<lang>.json`**: lưu các cặp khóa-giá trị bản dịch phẳng theo từng ngôn ngữ, bắt đầu từ ngôn ngữ mặc định của ứng dụng (mặc định `en-US`); thiếu khóa ở ngôn ngữ mặc định được `flow.json` tham chiếu sẽ báo lỗi `LOCALE_KEY_MISSING`.
- **`env.json`**: lưu nhân sự và bản ghi đè theo bước riêng cho từng môi trường (không tính vào mã băm định nghĩa): `start.users` và `nodes.<key>.users` điền cho `{ "type": "env" }`; `start.initiators`, `nodes.<key>.assignee` và `nodes.<key>.to` thay thế nhân sự mặc định của bất kỳ bước nào trong môi trường hiện tại (`[]` hoặc `null` khôi phục mặc định; truyền `keep` khi muốn giữ nguyên ghi đè sau khi mặc định luồng thay đổi). Các tên đăng nhập không khớp khi nhập sẽ được ghi vào `unknownUsers`.

### Ghi đè tệp thông báo ở cấp gói

<span class="edition-badge professional" title="Có sẵn trên phiên bản Professional và Enterprise">Professional+</span>

Bên trong gói phê duyệt, `notifications.json` hỗ trợ công tắc cấp quy trình `enabled` (`false` tắt toàn bộ thông báo mà vẫn giữ nguyên các quy tắc đã lưu), danh sách kênh mặc định cấp quy trình `channels` (bỏ qua sẽ kế thừa toàn bộ kênh thông báo đang bật của ứng dụng có thể gửi tới từng người dùng) và ghi đè theo từng sự kiện `events`; các nút trong `flow.json` cũng có thể khai báo `notifications` ở cấp nút (ưu tiên hơn ghi đè cấp quy trình). Trong mỗi sự kiện, `"default": { "title"?, "body"? }` đặt nội dung dùng chung giữa các kênh, và chỉ cần thêm ghi đè theo từng kênh ở những nơi nội dung hoặc công tắc khác biệt (`false` hoặc `"enabled": false` tắt mọi kênh cho sự kiện đó). Giữ nguyên các khóa bản dịch hiện có khi đổi tên hoặc di chuyển nút; yêu cầu đăng ký `@nocobase/app-plugin-approvals-pro`.

### Mẫu in

<span class="edition-badge professional" title="Có sẵn trên phiên bản Professional và Enterprise">Professional+</span>

`prints.json` lưu các mẫu in của quy trình phê duyệt, tương ứng với thiết lập **Print** trong trình thiết kế. Tệp mẫu Word đặt trong `prints/`. Nếu không có tệp này, chỉ có biểu mẫu chuẩn tích hợp sẵn.

```json
{
  "default": "expense-form",
  "templates": [
    {
      "key": "standard",
      "type": "standard",
      "sections": ["form", "attachments", "approval"]
    },
    {
      "key": "expense-form",
      "type": "word",
      "name": "Expense form",
      "statuses": ["approved"],
      "printers": [
        { "type": "initiator" },
        { "type": "roles", "roles": ["finance"] }
      ],
      "file": { "sha256": "<sha256>", "filename": "expense-form.docx" }
    }
  ]
}
```

- **`templates`** (bắt buộc, tối đa 50): `key` bắt đầu bằng chữ thường, có thể gồm chữ thường, chữ số, `_` và `-`; `type` là `standard` hoặc `word`. `name` và `enabled` là tùy chọn.
- **`default`**: `key` của mẫu mà nút **Print** sử dụng; nếu bỏ trống thì dùng biểu mẫu chuẩn.
- **`record`**: có ghi việc in và tải xuống vào hoạt động của yêu cầu hay không; mặc định là `true`.
- **`statuses`**: các trạng thái được in: `running`, `returned`, `approved`, `rejected`, `withdrawn`, `terminated`. Nếu bỏ trống, mọi trạng thái đã gửi đều in được.
- **`printers`**: ai được in; chỉ cần khớp một mục. `type` có thể là `viewers`, `initiator`, `handlers`, `cc`, `admins`, `roles`; với `roles`, cần ghi thêm tên vai trò. Nếu bỏ trống, ai xem được yêu cầu đều in được.
- **Biểu mẫu chuẩn** (`standard`): `heading` đặt tiêu đề; `sections` chọn trong `form`, `attachments`, `approval` và `comments` (mặc định ba mục đầu); `approvalDetail` là `result` (kết quả từng bước, mặc định) hoặc `full` (toàn bộ quá trình); `orientation` là `portrait` (mặc định) hoặc `landscape`.
- **Mẫu Word** (`word`): `file` ghi tên tệp và SHA-256 của tệp `.docx` trong `prints/`, tối đa 10 MB. Cần plugin [In theo mẫu](../../../manual/foundation/template-print.md).

Hãy cập nhật `sha256` mỗi khi thay tệp Word; nếu không, việc nhập sẽ báo lỗi `INVALID_PACKAGE`. Trong mẫu, dùng `{d.form.<trường>}` để lấy giá trị biểu mẫu và các biến như `{d.nodes.<key của nút>.signer}` để lấy kết quả từng bước. Khi biến trỏ tới trường hoặc bước không tồn tại, bước kiểm tra sẽ báo `FIELD_UNKNOWN` hoặc `STEP_UNKNOWN`.

### Tệp kết nối ngoài

<span class="edition-badge professional" title="Có sẵn trên phiên bản Professional và Enterprise">Professional+</span>

Khi hook sử dụng cơ sở dữ liệu ngoài, bạn có thể đặt các tệp đi kèm như ghi chú và định nghĩa kiểu trong `connections/<tên>/` để lưu và phân phối cùng gói phê duyệt:

```text
connections/
  erp/
    README.md
    types.ts
```

- Thư mục không có cấu trúc cố định; chỉ giữ lại các tệp `.json`, `.ts`, `.tsx`, `.css` và `.md`.
- Các tệp này không được biên dịch, kiểm tra hay thực thi, và không tạo kết nối. Hook không thể import từ đây; hãy đặt mã dùng chung trong `lib/`.
- Không lưu thông tin đăng nhập tại đây. Khai báo kết nối thực tế trong `config.yml` của ứng dụng, xem [Thêm kết nối có tên](../database/external-databases.md#thêm-kết-nối-có-tên); hook sử dụng qua `ctx.db.connection('<tên>')`.

## Quy tắc dữ liệu, phân quyền và môi trường

### Lưu trữ tách biệt và bản chụp nghiệp vụ

Yêu cầu phê duyệt lưu dữ liệu riêng tách biệt nên bạn không cần tạo bảng nghiệp vụ trước. Khi một trường tham chiếu tới bản ghi nghiệp vụ (như khách hàng hoặc đơn mua hàng sẵn có), thao tác gửi yêu cầu sẽ lưu lại bản chụp của bản ghi đó tại thời điểm gửi; các chỉnh sửa sau này trên bản ghi nghiệp vụ không làm thay đổi các yêu cầu đã gửi hoặc đã hoàn tất.

Các trường tệp đính kèm yêu cầu bật [lưu trữ tệp](../server/file-storage.md) kèm một ổ đĩa lưu trữ mặc định.

### Phân quyền trường được cưỡng chế trên máy chủ

Phạm vi trường mà mỗi bước được xem hoặc sửa được cưỡng chế trực tiếp trên máy chủ chứ không chỉ ẩn trên trình duyệt:

- **Nhất quán giữa biểu mẫu và API**: trường bị ẩn không bao giờ được gửi về phía client ở bước đó, và trường chỉ xem không thể bị chỉnh sửa qua các request gửi lên.
- **Nhất quán ở tiêu đề và tóm tắt**: các trường được tham chiếu trong mẫu tiêu đề yêu cầu phải hiển thị ở bước khởi tạo, gửi lại và mọi bước phê duyệt, xử lý cũng như gửi bản sao. Trường bị ẩn ở một bước sẽ không xuất hiện trên thẻ tóm tắt của bước đó.
- **Nhất quán trong thông báo**: khi mẫu thông báo tham chiếu đến trường biểu mẫu, các trường bị ẩn đối với người nhận sẽ được lược bỏ khỏi nội dung thông báo.

### Cô lập môi trường cho luồng và người xử lý

Định nghĩa luồng phê duyệt đi qua các môi trường phát triển, kiểm thử và production thông qua mã nguồn hoặc gói xuất ra, trong khi người xử lý thực tế được quản lý riêng theo từng môi trường:

- **Ưu tiên dùng vai trò**: khi nhân sự gia nhập hoặc chuyển vị trí, chỉ cần cập nhật thành viên của vai trò mà không cần sửa hay phát hành lại luồng.
- **Không đưa người thật vào Git**: tệp `env.json` trong kho mã nguồn chỉ nên chứa tài khoản phát triển và kiểm thử. Các đợt bàn giao không bao giờ ghi đè người xử lý đã chọn trực tuyến mà chỉ điền vào các bước còn trống.
- **Cô lập môi trường cho quy tắc phòng ban và cấp trên**: các lệnh ngoại tuyến `check`, `build` và `verify` nạp các điều kiện chọn người do các plugin server đã đăng ký của ứng dụng khai báo (bao gồm plugin phòng ban), nên các quy tắc tương đối (`from: "subject"`, `department.subjectSuperiors`) đều vượt qua kiểm tra và bàn giao cùng kho mã nguồn. Việc chỉ định phòng ban cụ thể theo ID (`departmentIds`) hoặc người dùng theo ID (`type: "users"`) trong `flow.json` sẽ cảnh báo `PEOPLE_NOT_PORTABLE`; trong trình thiết kế, cả người dùng cụ thể lẫn phòng ban chọn đích danh đều lưu riêng theo môi trường và không đưa vào tệp xuất.

## Các nút luồng, biểu thức nhánh và chọn người theo phòng ban

`flow.json` khai báo `start` (`allUsers`, `initiators`, `draft`), `settings` toàn cục (`withdraw`, `onApplicant`, `onEmpty` và `dedupe` trên Pro) và cây `nodes` theo thứ tự:

```json
{
  "start": { "allUsers": true, "draft": true },
  "settings": { "withdraw": "beforeFirstAction" },
  "nodes": [
    {
      "key": "mgr",
      "type": "approve",
      "name": "node.mgr",
      "assignee": { "type": "env" },
      "actions": { "return": ["applicant"] }
    },
    {
      "key": "big",
      "type": "branch",
      "name": "node.big",
      "branches": [
        {
          "key": "over1k",
          "name": "br.big.over1k",
          "when": "values.amount > 1000",
          "nodes": [
            {
              "key": "fin",
              "type": "approve",
              "name": "node.fin",
              "assignee": { "type": "env" },
              "actions": { "return": ["applicant", "previous"] }
            }
          ]
        },
        { "key": "other", "name": "br.big.other", "else": true, "nodes": [] }
      ]
    },
    { "key": "cc", "type": "cc", "name": "node.cc", "to": [{ "type": "env" }] }
  ]
}
```

- **Các nút và phương thức**: `key` phải duy nhất trên toàn bộ cây, bắt đầu bằng chữ cái thường và giữ ổn định. Các loại nút tích hợp sẵn là `approve`, `handle`, `branch` và `cc`; bản Pro bổ sung `parallel` (phê duyệt song song) và `subflow` (luồng con). `approve` và `handle` hỗ trợ `mode: "any"` (mặc định), `"all"` (thêm `sequential: true` để duyệt tuần tự) và `"vote"` trên Pro (`passCount` / `passPercentage`).
- **Phê duyệt song song (`parallel`, Pro+)**: khai báo ít nhất hai nhánh phê duyệt trong `config.branches: [{ when?, node }]` (mỗi `node` phải là một nút `approve` độc lập; không lồng nút xử lý/CC/rẽ nhánh/luồng con/song song) và `config.join: { mode: "all" | "any", shortCircuit?: boolean, onReject?: "reject" | "return" | "continue" }`. Biểu thức `when` của nhánh không đánh giá được sẽ mặc định đưa nhánh đó vào; các điều kiện và luồng con phía sau có thể đọc `steps.<key>.outcome`, `steps.<key>.values.approvedCount` / `rejectedCount` / `totalCount` và `steps.<branchKey>.outcome`.
- **Luồng con (`subflow`, Pro+)**: yêu cầu khóa quy trình đích `config.flow`, với các trường tùy chọn `initiator` (mặc định `[{"type":"applicant","params":{}}]`, phải phân giải ra đúng một người dùng đang hoạt động; `type: "users"` bị từ chối — dùng `{"type":"env"}` cho người chỉ định đích danh), `start` (`"auto"` / `"manual"`), `input` (`{ "<childField>": "<parentFieldOrResult>" }`), `output` (`{ "<childField>": "<parentFieldOrEmpty>" }`), `onRejected` (`"reject"` / `"return"` / `"continue"`) và `onCancelled` (`"cancel"` / `"return"`).
- **Thiết lập thao tác**: `actions` trên nút nhận `approveNeedsComment`, `reject`, `rejectNeedsComment`, `doneNeedsComment`, `return` (`applicant` / `previous` / các nút đã đi qua), `transfer`, `delegate` và `addSigner` (`next` / `back`) trên Pro, cùng thao tác tùy chỉnh dưới `extensions`.
- **Nhánh điều kiện**: mỗi nhánh có biểu thức `when` hoặc `else: true` (đúng một nhánh `else`, đặt ở cuối). Biểu thức hỗ trợ `values.<field>`, `applicant.<field>`, `steps.<key>.outcome`, `steps.<key>.values.<field>`, phép so sánh, `and`/`or`/`not`, `in [...]`, toán tử tập hợp chọn nhiều (`hasAny [...]`, `hasAll [...]`) và phép toán số học, không hỗ trợ gọi hàm; lỗi khi đánh giá trả về `false`.
- **Định dạng người xử lý**: `{ "type": "role", "params": { "roles": ["finance"] } }`, `{ "type": "env" }` hoặc `{ "type": "users", "params": { "userIds": ["12"] } }` (cảnh báo `PEOPLE_NOT_PORTABLE`; `cc` chấp nhận thêm `{ "type": "applicant" }`; Pro bổ sung `userField` trên biểu mẫu và `nodeAssignee`). `envScope` cũ và `scopes` cấp cao nhất trong `env.json` đã ngừng dùng và chỉ còn được đọc để tương thích ngược.

Khi plugin phòng ban được bật, cả ứng dụng đang chạy lẫn các lệnh ngoại tuyến `approvals check` / `build` / `verify` đều hỗ trợ chọn người theo cơ cấu tổ chức (`departmentIds` vẫn phát sinh cảnh báo `PEOPLE_NOT_PORTABLE`; nên ưu tiên quy tắc tương đối hoặc ghi đè theo môi trường):

| `type` | `params` | Phân giải thành |
| --- | --- | --- |
| `department.leaders` | `{ "from": "subject", "up": 0, "onVacant": "ascend" }` | Trưởng phòng của phòng ban chính thuộc người đề xuất (hoặc cao hơn `up` cấp); `onVacant`: `ascend` / `stop` |
| `department.leaders` | `{ "departmentIds": ["<dept ID>"] }` | Trưởng phòng của các phòng ban cụ thể |
| `department.members` | `{ "from": "subject", "up": 0, "includeDescendants": true }` | Thành viên phòng ban chính của người đề xuất (tùy chọn gồm phòng ban trực thuộc) |
| `department.members` | `{ "departmentIds": ["<dept ID>"], "includeDescendants": true }` | Thành viên của các phòng ban cụ thể (tùy chọn gồm phòng ban trực thuộc) |
| `department.subjectSuperiors` | `{ "level": 1, "type": "department" }` | Cấp trên bậc N của người đề xuất; `type: "direct"` ưu tiên cấp trên trực tiếp (plugin phòng ban bản Enterprise) |

`department.subjectLeaders` chỉ giữ lại cho các định nghĩa cũ; hãy dùng `department.leaders` trong các luồng mới.

## Định dạng kiểm thử tự động

Mỗi khi agent cục bộ hoặc agent trực tuyến tạo mới hay cập nhật một quy trình phê duyệt, agent sẽ chuyển các quy tắc nghiệp vụ thành ca kiểm thử tự động và chạy thử:

- **Thực thi tách biệt**: kiểm thử chạy trên một cơ sở dữ liệu SQLite tạm thời mà không chạm vào dữ liệu ứng dụng đang hoạt động, còn các lời gọi dịch vụ ngoài dùng dữ liệu giả lập thay vì kết nối tới hệ thống thật.
- **Điểm cần rà soát**: bạn không cần đọc trực tiếp tệp kiểm thử. Chỉ cần xác nhận mọi quy tắc cốt lõi đều có ca kiểm thử đạt, bao phủ đủ các mốc biên rẽ nhánh (dưới, bằng, trên), người xử lý từng bước, quyền ẩn và sửa trường, bản sao và thông báo, cũng như thao tác ghi dữ liệu nghiệp vụ cho cả trường hợp khớp lẫn không khớp điều kiện.

Mỗi tệp `tests/*.test.json` chạy trong một cơ sở dữ liệu SQLite tạm thời tách biệt. `tests/fixtures/people.json` định nghĩa người dùng kiểm thử, vai trò và ghi đè `env`; `tests/fixtures/documents.json` lưu các payload biểu mẫu tái sử dụng:

```json
{
  "title": "A claim over $1,000 goes to finance",
  "steps": [
    { "action": "submit", "values": { "title": "Conference trip", "expenseType": "travel", "amount": 1850, "expenseDate": "2026-12-18" } },
    { "action": "approve", "as": "mike" },
    { "expect": "pendingExactly", "tasks": { "fin": ["fiona"] } }
  ]
}
```

- **Hành động (`action`, mặc định `as` là người đề xuất)**: `submit`, `save`, `resubmit`, `withdraw`, `cancel`, `terminate`, `approve`, `reject`, `complete`, `return` (`target`: `applicant` hoặc khóa nút), `markRead`, `executeAction` (thao tác tùy chỉnh) và `resumeNode` (nút tùy chỉnh); Pro bổ sung `transfer`, `assign`, `addSigners` và `opine`. Gắn `expectError` (ví dụ `{ "reason": "FIELD_NOT_WRITABLE", "field": "amount" }`) để kiểm chứng lỗi kỳ vọng.
- **Khẳng định (`expect`)**: `path` (`startable`/`nodes`/`assignees`), `pendingExactly`, `document` (`status`/`title`/`refKey`/`data`/`revision`), `visible`, `copies`, `notices`, `calls`, `writes` và `precheck`.
