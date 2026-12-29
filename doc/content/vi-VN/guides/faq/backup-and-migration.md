---
title: "Làm sao sao lưu, khôi phục và di chuyển dữ liệu ứng dụng?"
deprecated: true
---

Hãy lập kế hoạch riêng cho từng nhóm công việc này. Chỉ riêng mã nguồn hoặc gói build không phải là bản sao lưu dữ liệu:

- **Sao lưu và khôi phục:** sử dụng công cụ phù hợp với cơ sở dữ liệu và hệ thống lưu trữ tệp của bạn. Giữ đồng bộ dữ liệu cơ sở dữ liệu, tệp đã tải lên, phiên bản ứng dụng cùng cấu hình và các khóa cần thiết để khôi phục. Chọn thời điểm sao lưu nhất quán với tải ghi nghiệp vụ, đồng thời kiểm thử lại đăng nhập, phân quyền và các thao tác đọc ghi nghiệp vụ sau khi khôi phục.
- **Thay đổi lược đồ:** dùng migration để quản lý bảng, trường, chỉ mục và các thay đổi dữ liệu khi nâng cấp, và dùng seed cho các bản ghi khởi tạo bắt buộc. Xem [Bảng dữ liệu và khởi tạo dữ liệu](../../core/developing-apps/data-models-and-migrations.md).
- **Di chuyển dữ liệu nghiệp vụ:** khi đổi máy chủ hoặc cơ sở dữ liệu, hãy lập kế hoạch xuất, chuyển đổi, nhập và kiểm chứng cho cả nguồn lẫn đích. Khi chuyển giữa các hệ quản trị cơ sở dữ liệu khác nhau, cần rà soát thêm kiểu trường, quan hệ, chỉ mục và ràng buộc. Chỉ chỉnh sửa thông số kết nối trong `config.yml` không tự di chuyển dữ liệu hiện có.

Các bản build không tự động chứa cơ sở dữ liệu phát triển, tệp đã tải lên hay khóa bí mật lúc chạy. Hãy luôn giữ một bản sao lưu có thể khôi phục trước khi phát hành. Việc rollback ứng dụng không hoàn tác các migration cơ sở dữ liệu hay các bản ghi nghiệp vụ đã phát sinh. Nếu phiên bản ứng dụng cũ không dùng được với lược đồ mới, hãy khôi phục dữ liệu tương ứng và tính toán phương án xử lý các lượt ghi phát sinh sau thời điểm sao lưu. Xem [Phát hành phiên bản ứng dụng mới](../../core/deployment/publish-app-release.md).

Chuyển từ NocoBase 2 sang NocoBase 3 cũng đòi hỏi xây dựng lại phần triển khai ứng dụng chứ không chỉ sao chép dữ liệu. Xem [Di chuyển ứng dụng hiện có](from-v2.md#di-chuyển-ứng-dụng-hiện-có).
