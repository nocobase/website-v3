---
title: Skills
metaDescription: "Quản lý các gói Agent Skills có phiên bản trong NocoBase 3: hiểu cách gắn skill cho Chat Agent và Coding Agent theo gắn toàn cục hoặc phạm vi nghiệp vụ, chỉnh sửa trực tiếp hoặc nhập/xuất tệp zip, và so sánh hay khôi phục phiên bản an toàn."
---

**Skills** giúp đội ngũ đóng gói các quy trình thao tác chuẩn (SOP), chính sách SLA, bảng kiểm phê duyệt, chuẩn phản hồi khách hàng và script hỗ trợ để các [Agent nghiệp vụ](business-agents.md) trực tuyến (cả Chat Agent lẫn Coding Agent) luôn tuân thủ thống nhất cùng một bộ quy tắc — không cần lặp lại prompt trong mỗi cuộc trò chuyện hay sửa mã nguồn mỗi khi chính sách thay đổi.

- **Quản trị hệ thống**: **System settings › AI › Skills** (`/main/settings/skills`)

![Danh sách System settings › AI › Skills hiển thị tên skill, mô tả, nhãn gắn toàn cục, số lượng tệp, phiên bản và mốc thời gian cập nhật](https://static-docs.nocobase.com/v3/manual/foundation/agents/skills-list.webp)

## Cách gắn skill cho agent nghiệp vụ

Trong NocoBase 3, skill không được bật tắt thủ công từng cái trên trang chi tiết của mỗi agent. Thay vào đó, skill được áp dụng theo **phạm vi** thông qua hai cơ chế:

1. **Gắn toàn cục chỉ với một lần bật (áp dụng cho mọi agent trực tuyến)**:
   Mở trang chi tiết của skill bất kỳ và bật **Global attachment** trong mục **Attachments** (lưu ngay lập tức). Từ thời điểm đó:
   - Mọi cuộc trò chuyện **Chat Agent** mới mở từ bảng chat đều tự động nạp tất cả skill đang gắn toàn cục;
   - Mọi lượt chạy **Coding Agent** mới gửi tới runtime đều mặc định nhận tất cả skill đang gắn toàn cục.
   Các skill đang gắn toàn cục sẽ hiển thị nhãn **Global** trong danh sách.
2. **Gắn có mục tiêu theo phân hệ, dự án hoặc lối vào riêng**:
   Nếu một quy tắc chỉ nên áp dụng trong một ngữ cảnh cụ thể — chẳng hạn chỉ nạp `order-approval-check` cho lối vào rà soát sơ bộ phê duyệt đơn hàng, hoặc chỉ nạp quy ước riêng của dự án trong một dự án hay thư mục làm việc cụ thể — hãy để **Global attachment** ở trạng thái tắt và yêu cầu coding agent của bạn gắn skill đó vào đúng phạm vi nghiệp vụ, dự án hoặc lối vào đích. Toàn bộ liên kết đang hiệu lực đều hiển thị trong mục **Attachments** trên trang chi tiết của skill.

### Thứ tự ưu tiên và cơ chế đọc theo nhu cầu

- **Thứ tự ghi đè ba tầng**: Khi nhiều tầng cùng gắn skill trùng `name`, tầng cụ thể hơn sẽ ghi đè tầng rộng hơn:
  ```text
  Global attachment → Business scope (module, project, or dedicated entry) → Workdir
  ```
- **Nạp theo nhu cầu**: Agent trực tuyến ban đầu chỉ xem `name` và `description` từ phần YAML front matter của `SKILL.md`, và chỉ đọc toàn bộ nội dung chính hay các tệp trong `references/`, `scripts/` khi tác vụ thực sự cần đến — nhờ đó giữ ngữ cảnh prompt gọn gàng, không bị nhiễu bởi quy tắc không liên quan.

## Cấu trúc gói và giới hạn

Skills tuân theo chuẩn thư mục mở **Agent Skills** và hỗ trợ cả chỉnh sửa trực tiếp trên giao diện lẫn nhập/xuất tệp `.zip` để sao lưu hoặc di chuyển:

- **`SKILL.md` (bắt buộc)**: Phần YAML front matter khai báo `name` duy nhất (trùng tên thư mục) và `description` (giúp agent nhận biết khi nào cần đọc), theo sau là phần hướng dẫn chi tiết (tối đa `200 KB`).
- **`references/`, `scripts/`, `assets/` (tùy chọn)**: Bảng tra cứu, script hỗ trợ thực thi được và tệp mẫu (tối đa 200 tệp phụ trợ, `5 MB` mỗi tệp, tổng `20 MB` mỗi skill, tệp `.zip` tải lên tối đa `25 MB`). Tệp được khử trùng lặp trên [Lưu trữ tệp](file-storage.md); thư mục rỗng sẽ không được lưu.

## Lịch sử phiên bản, khôi phục và phân quyền

- **Phiên bản bất biến và khôi phục an toàn**: Mỗi lần lưu hoặc nhập tệp zip đều tạo một phiên bản mới kèm kiểm tra xung đột lạc quan, và các agent trực tuyến luôn đọc phiên bản mới nhất. Dùng **Compare** để xem khác biệt từng tệp; nhấn **Restore** sẽ lưu ảnh chụp được chọn thành phiên bản kế tiếp `vN+1` mà không xóa lịch sử trung gian.
- **Tách bạch vai trò**: Xem, xuất và so sánh yêu cầu quyền xem skill; tạo mới, nhập gói, xóa và bật/tắt gắn toàn cục yêu cầu quyền quản lý skill; riêng quyền chỉnh sửa skill hiện có có thể cấp thêm cho người phụ trách nghiệp vụ thông qua phân quyền nghiệp vụ.

## Phân biệt Skills và Kho tri thức

- **[Skills](skills.md)**: Quy tắc và quy trình chỉ dẫn agent *cách làm việc* (bảng kiểm phê duyệt, nguyên tắc phản hồi, định dạng đầu ra, script hỗ trợ), được đọc theo nhu cầu dựa trên phạm vi và mô tả.
- **[Kho tri thức](knowledge.md)**: Tài liệu tham khảo để cả *con người và agent tra cứu* trong phạm vi phân quyền (chính sách công ty, sổ tay sản phẩm, tệp PDF/Office), được truy xuất và trích dẫn khi cần.

## Yêu cầu coding agent tạo và gắn skill

```prompt
Tạo một skill nghiệp vụ tên là order-approval-check hướng dẫn Approval Agent kiểm tra lần lượt xem mức chiết khấu có vượt quá 15% hay không, khách hàng có hóa đơn quá hạn trên 30 ngày hay không và tồn kho có đáp ứng ngày giao hàng hay không; trả về kết quả theo cấu trúc Tóm tắt / Rủi ro / Đề xuất và tuyệt đối không tự duyệt hay từ chối thay người phê duyệt.
Không gắn toàn cục — chỉ gắn skill này vào lối vào Approval Agent trên trang chi tiết Phê duyệt đơn hàng.
```

## Tài liệu liên quan

- Cấu hình các trợ lý trực tuyến sử dụng skill: [Agent nghiệp vụ](business-agents.md)
- Lưu trữ chính sách và tài liệu tham khảo có thể tìm kiếm của nhóm: [Kho tri thức](knowledge.md)
- Cấu hình ổ lưu trữ cho các tệp tài nguyên của skill: [Lưu trữ tệp](file-storage.md)
- Hướng dẫn lập trình viên về gắn phạm vi skill: [Phát triển › Plugin Agents](../../core/using-plugins/agents-and-knowledge/agents.md)
