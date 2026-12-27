---
title: "Các tùy chỉnh phổ biến"
description: "Cách thêm trang và báo cáo vào NocoCRM, điều chỉnh quy trình phê duyệt và phân quyền, thay đổi kỹ năng và chỉ dẫn của các agent, cùng phạm vi tác động của từng thay đổi."
---

Trang này liệt kê những tùy chỉnh phổ biến nhất và vị trí thực hiện từng loại. Để thay đổi trường, lựa chọn hoặc bảng dữ liệu, xem [Mô hình dữ liệu](data-model.md#changing-the-data-model). Nhiều điều chỉnh có thể thực hiện ngay trên giao diện mà không cần đụng tới mã nguồn. Khi thực sự cần sửa code, hãy giao cho coding agent: agent sẽ tuân theo `AGENTS.md` trong kho mã nguồn để thực hiện đúng chi tiết và các bước kiểm tra.

## Quy tắc trước khi sửa mã nguồn

- **Mọi chuỗi hiển thị đều phải đi qua hệ thống dịch**: mọi chuỗi trên giao diện nằm trong `client/locales/crm/`. Tệp `index.ts` chứa tiếng Anh và tiếng Trung, còn 10 ngôn ngữ khác mỗi ngôn ngữ có tệp riêng; nếu thiếu bất kỳ mục nào, bước kiểm tra kiểu sẽ báo lỗi. Nội dung do AI viết (tên tác vụ, tên giai đoạn, tiêu đề kế hoạch, hướng dẫn nghiệp vụ tích hợp sẵn, v.v.) nằm trong `server/locales/crm-ai/texts/`, mỗi ngôn ngữ trong 12 ngôn ngữ có một tệp riêng, và có bài kiểm thử rà soát độ đầy đủ của tất cả ngôn ngữ. Xem [Bản địa hóa](../../core/developing-apps/localization.md).
- **Mỗi endpoint tự chịu trách nhiệm bảo mật**: mọi endpoint `/api` mới phải tự kiểm tra đăng nhập và phân quyền, được khai báo trong tài liệu API và sử dụng cấu trúc lỗi dùng chung. Xem [HTTP routes và APIs](../../core/developing-apps/apis-and-services.md) và [Xác thực, phân quyền và phạm vi dữ liệu](../../core/developing-apps/authentication-and-permissions.md).
- **Bài kiểm thử đặt trong `tests/`**: kiểm thử từng endpoint trong ba trường hợp: đã đăng nhập, chưa đăng nhập và không đủ quyền.

## Thêm trang hoặc báo cáo

**Trang**

1. Tạo thành phần trang trong `client/pages/` và export mặc định (`default export`); xem [Trang, định tuyến và điều hướng](../../core/developing-apps/pages-routes-and-navigation.md). Khi trang có các trang con hoặc tệp hỗ trợ riêng, hãy tổ chức thành thư mục chứa `index.tsx`.
2. Khai báo route trong `client/routes.ts`: tên, đường dẫn, `auth: 'required'`, `authz: page('<name>')`, `componentLoader` tải lười (lazy load) và `navigation` cho nhóm menu tương ứng. Các trang cài đặt được khai báo trong `client/pages/settings/routes.ts`.
3. Khi trang cần dữ liệu từ máy chủ, hãy thêm endpoint trong `server/routes/`, đăng ký trong `server/routes/crm.ts` và thêm đường dẫn vào `server/routes/crm-paths.ts` để bước kiểm tra đăng nhập bao phủ nó. Đặt logic nghiệp vụ trong một dịch vụ thuộc `server/providers/crm/` và đọc dữ liệu qua `CrmService` dưới ngữ cảnh người dùng hiện tại để quy tắc quyền bản ghi được áp dụng.
4. **Cho phép các vai trò bán hàng mở trang**: một trang chưa được cấp quyền sẽ chỉ mở được với quản trị viên. Thêm trang vào `crmPages` trong `server/providers/crm/resources.ts` để các bản cài mới tự động cấp quyền. Bộ quyền của hệ thống hiện có sẽ không bị ghi đè, nên quản trị viên cần tích chọn thủ công trong **System settings › Roles & permissions**.

**Báo cáo**

Các báo cáo hiện có được tính toán trong `server/providers/crm/reports.ts`, `statistics.ts` và `dashboard.ts`, trả về qua `/api/dashboard` và hiển thị bởi `client/components/crm/dashboard-reports.tsx`. Để thêm một báo cáo mới, hãy viết hàm tính toán tại đó, đưa kết quả vào phản hồi của endpoint, thêm thẻ biểu đồ và bổ sung chuỗi văn bản tương ứng.

## Điều chỉnh phê duyệt và phân quyền

**Những gì có thể thay đổi trên giao diện**

| Nội dung cần thay đổi | Vị trí |
| --- | --- |
| Ai có thể phê duyệt | **System settings › Users**: gán vai trò **Sales manager** cho thành viên; mọi người có vai trò này đều là người phê duyệt |
| Các trường trên công ty và liên hệ | **System settings › Custom fields**; xem [Trường tùy chỉnh](custom-fields.md) |
| Vai trò của từng người | **System settings › Users** |
| Quyền hạn của từng vai trò | **System settings › Roles & permissions**: quyền xem, tạo, sửa, xóa từng loại bản ghi và phạm vi bản ghi; các năng lực như gán bản ghi, phê duyệt, xuất dữ liệu, gửi WhatsApp; và quyền truy cập trang |
| Khi nào cần phê duyệt | **System settings › AI › Skills**: chỉnh sửa tiêu chuẩn phê duyệt trong hai kỹ năng `opportunity-follow-up` và `approval-review`, đồng thời giữ nội dung giữa hai kỹ năng thống nhất với nhau. Opportunity follow-up dựa vào đó để xác định điều khoản nào cần xin duyệt, còn Approval review dựa vào đó để đưa ra khuyến nghị |

Tiêu chuẩn phê duyệt chỉ là hướng dẫn cho các agent, không phải quy tắc cưỡng chế: mã nguồn không chặn việc chuyển giai đoạn cơ hội khi chưa có phê duyệt.

**Những gì cần sửa mã nguồn**

- **Các bước phê duyệt và người phê duyệt**: luồng được định nghĩa trong `approvals/deal/` và do plugin Approvals vận hành. Sau khi bạn chỉnh sửa, phiên bản mới sẽ xuất hiện dưới dạng ứng viên để quản trị viên kích hoạt trong **System settings › Approvals**; các yêu cầu đang xử lý vẫn hoàn tất theo phiên bản lúc chúng bắt đầu.
- **Trạng thái phê duyệt và chuyển đổi trạng thái**: nằm trong `server/providers/crm/approvals.ts`, kết nối với luồng tại `approval-flow.ts`.
- **Chủ đề phê duyệt**: cập nhật các lựa chọn chủ đề trong `schema.ts`, chuỗi giao diện trong `client/locales/crm/` và tên chủ đề của từng ngôn ngữ (`topicNames`) trong `server/locales/crm-ai/texts/`.
- **Bộ quyền bán hàng mặc định**: định nghĩa tại `crmPermissionSet` trong `resources.ts`. Script seed chỉ ghi một lần trong lần cài đặt đầu tiên và các lần khởi chạy sau không bao giờ ghi đè lại. Đối tượng hoặc thao tác bạn thêm mới sẽ hiện trên trang thiết lập vai trò ngay khi được đăng ký trong `resources.ts`.
- **Sau khi thay đổi phân quyền, hãy chạy** `pnpm exec vitest run tests/logic/authorization-assignment-safety.test.ts`. Không cấp quyền nghiệp vụ cho mọi người dùng đã đăng nhập và không mở rộng vai trò member tích hợp sẵn.

Xem thêm tại [Vai trò và phân quyền](roles-and-permissions.md) và [Phê duyệt](approvals.md).

## Thay đổi kỹ năng và chỉ dẫn của các agent

NocoCRM có bảy agent: Sales Expert làm việc trong cuộc hội thoại và sáu agent chạy nền gồm Lead follow-up, Opportunity follow-up, Approval review, Task preparation, Company signals và Form capture. Tất cả đều vận hành trên plugin Agents.

**Những gì có thể thay đổi trên giao diện**

| Nội dung cần thay đổi | Vị trí |
| --- | --- |
| Nội dung các kỹ năng phương pháp | **System settings › AI › Skills**; thay đổi có hiệu lực ngay |
| Model, kỹ năng và chỉ dẫn của một agent chạy nền | **AI › Agents**: mở agent và chỉnh sửa trong **Settings** |
| Thời điểm agent chạy nền tự kích hoạt | Các công tắc của từng agent trong **AI › Agents** |
| Giới thiệu công ty, bảng giá sản phẩm, nhịp độ theo dõi | **System settings › AI › Business guidance**; mọi cuộc hội thoại và tác vụ nền đều tuân theo, ngoại trừ Company signals |
| Ngôn ngữ làm việc của AI | **System settings › Business settings** |
| Những model mà cuộc hội thoại được dùng | Mục **Available models** của Sales Expert trong **AI › Agents** |
| Dịch vụ model | **System settings › AI › Model services** |

Một kỹ năng tích hợp sẵn đã được bạn chỉnh sửa sẽ không còn tự động cập nhật khi nâng cấp NocoCRM. Kỹ năng chưa chỉnh sửa sẽ được cập nhật lên nội dung mới khi phiên bản mới khởi chạy.

**Những gì cần sửa mã nguồn**

- **Nội dung khởi tạo của các kỹ năng tích hợp sẵn**: nằm trong `ai/skills/<name>/SKILL.md`, tổng cộng sáu kỹ năng. Để thêm kỹ năng mới, tạo một thư mục mới, thêm tên vào `METHOD_SKILLS` trong `server/providers/crm-agents/skill.ts` và viết mã đọc kỹ năng đó.
- **System prompt của Sales Expert**: được lắp ghép bằng mã nguồn và không chỉnh sửa được trên giao diện. Chỉ dẫn nền nằm trong `crm-agents/preset.ts`, quy tắc hội thoại trong `rules.ts`, còn phương thức truy vấn và đề xuất kế hoạch thay đổi trong `skill.ts`.
- **Cách vận hành của các agent chạy nền**: quy tắc dùng chung nằm trong `crm-agents/background.ts`. Prompt của từng agent nằm trong `server/providers/crm/`: `lead-evaluation.ts`, `opportunity-evaluation.ts`, `approval-review.ts`, `task-preparation.ts`, `company-signals.ts` và `form-capture.ts`. Phần riêng cho biểu mẫu tạo mới khách hàng tiềm năng và cơ hội nằm trong `lead-capture.ts` và `opportunity-capture.ts`.

Dù bạn tùy chỉnh thế nào, agent vẫn chỉ ghi dữ liệu thông qua kế hoạch thay đổi sau khi con người xác nhận, và chỉ nhìn thấy đúng phạm vi dữ liệu của người dùng hiện tại.

Xem thêm tại [Agents](agents.md).
