---
title: "Giới thiệu về NocoITAM"
description: "NocoITAM là hệ thống quản lý tài sản CNTT mã nguồn mở xây dựng trên NocoBase 3. Hệ thống quản lý thiết bị, tồn kho và bản quyền phần mềm từ lúc mua sắm đến khi thanh lý, đi kèm các agent giúp đội CNTT rà soát đơn mua hàng, xử lý chênh lệch MDM và chuẩn bị thiết bị cho nhân viên mới."
---

<figure class="crm-banner itam-banner">
<div class="cb-text">
<img src="https://static-docs.nocobase.com/v3/apps/itam/nocoitam-logo.svg" alt="NocoITAM" width="152" height="22">
<p><span>Agent chủ động lo liệu.</span> <span>Tài sản CNTT <b>ngăn nắp</b>.</span></p>
</div>
<img class="cb-art" src="https://static-docs.nocobase.com/v3/apps/itam/nocoitam-banner.svg" alt="" width="640" height="340">
</figure>

NocoITAM là **hệ thống quản lý tài sản CNTT mã nguồn mở** xây dựng trên NocoBase 3. Hệ thống quản lý tập trung thiết bị, phụ kiện, vật tư tiêu hao, linh kiện và bản quyền phần mềm trong cùng một sổ tài sản, bao quát từ mua sắm, nhận hàng, cấp phát, cho mượn, sửa chữa, kiểm kê cho đến thanh lý, đồng thời lưu giữ trọn vẹn lịch sử của mọi bản ghi.

## Cách agent và đội ngũ của bạn phối hợp

| Đội agent | Đội ngũ của bạn |
| --- | --- |
| Khi có đơn mua hàng hoặc đề xuất thanh lý được gửi phê duyệt, kiểm tra xem tồn kho hay thiết bị nhàn rỗi có thể đáp ứng không, so sánh giá trước đây cùng các yêu cầu tương tự, rồi đưa ra khuyến nghị kèm nhận xét soạn sẵn | Phê duyệt hoặc từ chối |
| Sau đợt đồng bộ hằng đêm từ Intune và Jamf, chuyển các thiết bị có chênh lệch với sổ tài sản thành kế hoạch xử lý và gửi đến người phụ trách thiết bị hoặc quản lý tài sản | Tích chọn các bước cần thực hiện, hoặc gác kế hoạch sang một bên |
| Sắp xếp yêu cầu mua hàng, báo giá và phiếu giao hàng được dán hoặc tải lên thành đơn mua hàng hoặc biểu mẫu nhận hàng | Kiểm tra lại rồi lưu hoặc xác nhận nhận hàng |
| Chọn sẵn thiết bị từ kho cho nhân viên mới kèm lý do đề xuất | Đặt giữ, cấp phát hoặc chọn thiết bị khác |
| Chẩn đoán yêu cầu sửa chữa và thanh lý, cân nhắc giữa sửa chữa và thay mới dựa trên báo giá của nhà cung cấp, đồng thời đọc biên bản sửa chữa và giấy chứng nhận tái chế | Quyết định tiếp tục sửa hay thanh lý, và thực hiện thanh lý |
| Tự động điền thông số kỹ thuật và thông tin hỗ trợ từ web khi bạn tạo mới một model hoặc sản phẩm phần mềm | Kiểm tra lại và lưu |
| Trả lời câu hỏi và đề xuất chỉnh sửa ngay trong cuộc hội thoại | Xác nhận kế hoạch ngay trên thẻ đề xuất |

Các đề xuất từ những agent chạy nền sẽ chờ bạn trong [**To decide**](inbox.md#to-decide) và ngay trên các bản ghi liên quan; không có gì thay đổi cho đến khi con người quyết định. Những hiểu biết của đội agent về doanh nghiệp bạn đến từ phần [**Business guidance**](agents.md#business-guidance) do quản trị viên thiết lập.

## NocoITAM bao gồm những gì

- **Sổ tài sản**: [thiết bị](devices.md), quản lý từng chiếc một; [phụ kiện, vật tư tiêu hao và linh kiện](stock.md), quản lý theo số lượng; và [phần mềm cùng bản quyền phần mềm](entitlements.md), bao gồm cả bản quyền vĩnh viễn lẫn gói đăng ký.
- **Vận hành**: [mua sắm](purchases.md) kèm quy trình phê duyệt, [sửa chữa](repairs.md), [kiểm kê](audits.md) và [thanh lý](disposals.md).
- **Nhân sự**: tài sản đứng tên từng nhân viên, chuẩn bị thiết bị cho nhân viên mới và thu hồi tài sản từ người nghỉ việc; xem [Nhân sự, nhân viên mới và người nghỉ việc](people.md).
- **Bảng điều khiển và báo cáo**: các rủi ro cần chú ý, danh sách việc cần làm của đội và mười báo cáo; xem [Bảng điều khiển và báo cáo](workbench-and-reports.md).
- **Dữ liệu tham chiếu**: danh mục, model, sản phẩm phần mềm, nhà sản xuất, nhà cung cấp, địa điểm, phòng ban và nhân sự; xem [Dữ liệu tham chiếu](master-data.md).
- **AI và đội agent**: [quản lý agent](agents.md), [trò chuyện với Asset Steward](assistant.md), các agent chạy nền gồm [**Approval assistant**](approval-review.md), [Theo dõi chênh lệch MDM](mdm-follow-up.md) và [Đề xuất chuẩn bị cho nhân viên mới](onboarding-suggestions.md), cùng tính năng [**AI organise**](form-capture.md) đọc tài liệu vào biểu mẫu.
- **Nền tảng quản lý thiết bị**: kết nối Microsoft Intune và Jamf Pro, đối soát thiết bị với sổ tài sản theo số sê-ri; xem [Kết nối Intune và Jamf](device-sync.md).
- **Quản trị**: [vai trò và phân quyền](roles-and-permissions.md), [cài đặt nghiệp vụ](settings.md), [nhập và xuất dữ liệu](import-and-export.md) và [dữ liệu mẫu](demo-data.md).

Nhấn ⌘K (Ctrl+K trên Windows) ở bất kỳ trang nào để tìm kiếm mọi bản ghi.

NocoITAM tự triển khai trên máy chủ của riêng bạn và sử dụng model AI do bạn lựa chọn. Vì là một ứng dụng NocoBase, bạn có thể tùy biến NocoITAM như bất kỳ ứng dụng NocoBase nào khác — ngay trong [Studio](../../studio/index.md) hoặc với một coding agent; xem thêm [Tổng quan phát triển](development.md).

## Dùng thử trực tuyến

[Bản demo trực tuyến](https://solutions.nocobase.com/itam/) chạy NocoITAM kèm sẵn dữ liệu mẫu. Hệ thống tự động đăng nhập cho bạn; dữ liệu ở chế độ chỉ đọc và được đặt lại mỗi ngày.

Để tự triển khai NocoITAM cho riêng mình, hãy xem [Bắt đầu](get-started.md).
