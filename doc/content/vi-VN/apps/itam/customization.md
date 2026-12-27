---
title: "Tùy biến"
description: "Điều chỉnh NocoITAM phù hợp với nghiệp vụ của bạn: những gì có thể thay đổi trực tiếp trên giao diện, và những phần mã nguồn cần chỉnh khi thay đổi trang, phân quyền, quy trình và agent."
---

Nhiều tùy chỉnh có thể thực hiện ngay trên giao diện mà không cần sửa mã nguồn. Khi thực sự cần thay đổi mã nguồn, chúng tôi khuyến nghị giao cho coding agent thực hiện; agent sẽ tự rà soát chi tiết và bước kiểm tra dựa theo tệp `AGENTS.md` trong kho mã nguồn. Để thay đổi trường dữ liệu hoặc thêm bảng mới, xem [Mô hình dữ liệu](data-model.md#change-the-data-model).

**Những gì có thể thay đổi ngay trên giao diện**

| Nội dung muốn thay đổi | Vị trí thực hiện |
| --- | --- |
| Ghi nhận thêm vài thông tin cho một loại tài sản | **Reference data › Categories**: chỉnh sửa mục **Extended fields** của danh mục |
| Bộ thiết bị tiêu chuẩn cho nhân viên mới | **Reference data › Departments**: cấu hình **Onboarding kits** cho từng phòng ban và vị trí |
| Quy tắc đánh mã, mốc ngày nhắc nhở, tiền tệ và múi giờ | **System settings › Business settings**; xem [Cài đặt nghiệp vụ](settings.md) |
| Phạm vi người được phép phê duyệt đơn mua hàng và thanh lý | **System settings › Business settings › General**; xem [Phạm vi người phê duyệt](settings.md#who-may-approve) |
| Kết nối MDM và quy tắc đối soát | **System settings › Business settings › MDM**; xem [Kết nối Intune và Jamf](device-sync.md) |
| Vai trò của từng thành viên và quyền hạn của từng vai trò | **System settings › Users** và **System settings › Roles & permissions**; xem [Vai trò và phân quyền](roles-and-permissions.md) |
| Quy định công ty, bộ thiết bị tiêu chuẩn, ngân sách và chu kỳ thay mới | **System settings › AI › Business guidance**, mọi agent đều tuân thủ tài liệu này |
| Cách AI làm việc | **System settings › AI › Skills**, cùng kỹ năng và chỉ dẫn của từng agent trên trang của nó trong **Agents**; thay đổi có hiệu lực ngay lập tức |
| Thời điểm các agent nền tự động chạy và biểu mẫu nào hỗ trợ AI điền nhanh | Các công tắc bật/tắt trong **Agents** |
| Model nào được sử dụng | Trang của từng agent trong **Agents**; mặc định dùng model trò chuyện mặc định của hệ thống tại **System settings › AI › Model services** |
| Ngôn ngữ AI dùng để viết nội dung | **AI working language** trong **System settings › Business settings › General** |
| Cột hiển thị, thứ tự sắp xếp và bộ lọc mặc định khi mở danh sách | **Table settings** trên danh sách; xem [Cài đặt bảng](devices.md#table-settings) |

Một kỹ năng tích hợp sẵn sau khi bạn đã chỉnh sửa sẽ không còn bị ghi đè khi nâng cấp; các kỹ năng chưa chỉnh sửa sẽ tự động cập nhật sang nội dung mới khi phiên bản mới khởi chạy.

**Quy tắc cần nhớ trước khi sửa mã nguồn**

- **Văn bản giao diện phải đi qua bản dịch**: mọi chuỗi hiển thị trên giao diện nằm trong `client/locales/`, mỗi ngôn ngữ trong 12 ngôn ngữ có một tệp riêng. Xem [Bản địa hóa](../../core/developing-apps/localization.md).
- **API tự bảo vệ bảo mật của mình**: mọi API `/api` mới đều phải tự kiểm tra đăng nhập và phân quyền, được khai báo trong tài liệu API và sử dụng cấu trúc lỗi tiêu chuẩn. Logic nghiệp vụ được đặt trong các dịch vụ tại `server/providers/itam/`. Xem [Định tuyến HTTP và API](../../core/developing-apps/apis-and-services.md) và [Xác thực, phân quyền và phạm vi dữ liệu](../../core/developing-apps/authentication-and-permissions.md).
- **Kiểm thử nằm trong `tests/`**: kiểm thử mọi API trong các tình huống đã đăng nhập, chưa đăng nhập và không đủ quyền.

**Thêm trang mới**

1. Tạo thành phần trang trong `client/pages/itam/` và export mặc định (default export); xem [Trang, định tuyến và điều hướng](../../core/developing-apps/pages-routes-and-navigation.md).
2. Khai báo route và vị trí hiển thị trên menu trong `client/routes.ts`. Trang có mục menu sẽ tự động trở thành một quyền truy cập trang, định danh theo tên route.
3. Nếu trang cần dữ liệu từ máy chủ, hãy thêm API trong `server/routes/itam/` và đặt logic nghiệp vụ vào một dịch vụ.
4. Cấp quyền hiển thị trang cho các vai trò CNTT: quyền vai trò trên các hệ thống hiện có không bị ghi đè lại, nên bạn hãy thêm trang vào `ADDED_PAGES` trong `server/providers/itam/reconcile-grants.ts` để tự động bổ sung khi khởi động, hoặc để quản trị viên tích chọn trong **System settings › Roles & permissions**.

**Điều chỉnh phân quyền và quy trình**

- **Thao tác nghiệp vụ mới**: thêm thao tác vào danh sách `actions` của bảng tương ứng trong `server/providers/itam/collections.ts` và bổ sung tiêu đề hiển thị quyền. Trang thiết lập vai trò sẽ dựa vào đó để liệt kê các thao tác có thể cấp quyền.
- **Trạng thái và bước chuyển**: được định nghĩa trong `server/lifecycles/`. Các bản ghi hiện có tham chiếu đến phiên bản 1 của định nghĩa; để thay đổi trạng thái, bước chuyển hoặc điều kiện, hãy thêm phiên bản mới thay vì sửa phiên bản 1.
- **Luồng phê duyệt**: phê duyệt đơn mua hàng và thanh lý chạy trên plugin Approvals, với định nghĩa luồng nằm trong `approvals/purchase-order` và `approvals/disposal`. Khóa của luồng và tên các hàm mà luồng gọi được lưu gắn với từng lượt phê duyệt nên không được đổi tên chúng. Quản trị viên cần bật phiên bản mới của luồng trong **System settings › Approvals**.
- **Quyền mặc định của hai vai trò nghiệp vụ**: dữ liệu seed chỉ ghi một lần duy nhất lúc cài đặt ban đầu và các lần khởi động sau không ghi đè lại. Sau khi chỉnh sửa phân quyền, hãy chạy `pnpm exec vitest run tests/server/authorization-assignment-safety.test.ts`. Không cấp quyền nghiệp vụ cho mọi người dùng đã đăng nhập và không mở rộng quyền cho vai trò Member tích hợp sẵn.

**Thay đổi các agent**

| Nội dung muốn thay đổi | Vị trí mã nguồn |
| --- | --- |
| Nội dung khởi đầu của các kỹ năng tích hợp sẵn | `ai/skills/<name>/SKILL.md`. Khi sửa một kỹ năng đã phát hành, hãy thêm mã băm (hash) của phiên bản bị thay thế vào `server/providers/itam-agents/shipped-skills.ts` để các bản cài đặt chưa chỉnh sửa kỹ năng đó được tự động cập nhật |
| Chỉ dẫn và công cụ của Asset Steward | `server/providers/itam-agents/`: chỉ dẫn nền trong `preset.ts`, phương pháp làm việc trong `skill.ts`, công cụ trong `assistant.ts`, truy vấn trong `reads.ts` |
| Chỉ dẫn mặc định của các agent nền (có thể viết lại trên trang của từng agent) | Quy tắc dùng chung trong `server/providers/itam-agents/work-agents.ts`; Approval assistant trong `server/providers/itam/approval-review.ts`, xử lý chênh lệch MDM trong `device-sync-followup.ts` |
| AI sắp xếp dữ liệu (AI organise), chẩn đoán và đọc tài liệu | `server/providers/itam/ai-reading.ts` |
| Các thao tác có thể nằm trong một kế hoạch | `server/providers/itam/ai-writes.ts` và `server/routes/itam/ai-records.ts` |

Approval assistant và tính năng xử lý chênh lệch MDM đều có bộ kịch bản đánh giá riêng (`server/providers/itam/evals/`). Trước khi sửa kỹ năng, chỉ dẫn hoặc đổi model, hãy gọi `POST /api/itam/ai/evals/approval-review` hoặc `POST /api/itam/ai/evals/device-sync` bằng tài khoản có quyền cài đặt nghiệp vụ. API sẽ chạy toàn bộ kịch bản với model trò chuyện mặc định hiện tại rồi trả về số kịch bản đạt và các vấn đề gặp phải ở từng kịch bản.

Dù bạn tùy biến thế nào, mọi thay đổi ghi dữ liệu của agent đều phải đi qua kế hoạch hoặc đề xuất và chỉ chạy sau khi con người xác nhận; đồng thời agent chỉ nhìn thấy đúng phạm vi dữ liệu mà người dùng hiện tại được phép xem. Xem thêm tại [Agents](agents.md).
