---
title: Phát triển liên tục và cộng tác
metaDescription: "Giữ cho ứng dụng NocoBase vận hành tin cậy qua nhiều vòng lặp cùng coding agent: dựng prototype bằng HTML trước, kiểm chứng trên trình duyệt, lưu quy tắc dự án và review chéo bằng model khác."
---

Xây dựng xong tính năng đầu tiên mới chỉ là bước khởi đầu. Phần mềm doanh nghiệp thực tế luôn trải qua nhiều lần điều chỉnh quy tắc, bàn giao nhân sự và bảo trì dài hạn. Áp dụng quy trình dưới đây giúp giảm thiểu việc làm đi làm lại, phát hiện sớm sai lệch nghiệp vụ và phân quyền, đồng thời giữ cho quá trình cộng tác qua nhiều phiên làm việc luôn nhất quán.

<span id="align-on-scope-and-prototype-in-html"></span>
## Thống nhất phạm vi và dựng prototype bằng HTML

Tránh dồn toàn bộ hệ thống vào một prompt duy nhất. Hãy chia nhỏ công việc theo từng phân hệ nghiệp vụ và hoàn thiện dứt điểm từng phạm vi rõ ràng:

1. **Thống nhất quy tắc nghiệp vụ trước**: Trao đổi rõ các vai trò, dữ liệu, quy trình và phân quyền với coding agent. Với các dự án lớn hơn, bạn có thể lưu lại các quyết định đã thống nhất vào một tài liệu thiết kế (chẳng hạn `docs/design.md`) và dẫn đường dẫn từ `AGENTS.md` để các phiên sau dễ dàng tham chiếu — đây là thói quen hữu ích, không phải bắt buộc.
2. **Dựng prototype HTML trước khi viết code (rất nên làm)**: Bố cục trang, mật độ cột và cách biểu mẫu tương tác rất khó chốt chỉ qua mô tả bằng chữ. Hãy yêu cầu coding agent tạo một **tệp prototype HTML duy nhất** để bạn mở và bấm thử trực tiếp trên trình duyệt, chỉnh sửa giao diện đến khi ưng ý rồi mới bắt tay vào viết code frontend và backend thật.
3. **Duyệt kế hoạch trước các thay đổi lớn**: Trước mỗi tính năng mới hoặc đợt chỉnh sửa quy mô lớn, hãy yêu cầu agent phác thảo những phần sẽ đụng tới, các điểm cần quyết định và cách kiểm chứng kết quả.

## Kiểm chứng trên trình duyệt và phản hồi cụ thể

Vượt qua bộ kiểm thử tự động không đồng nghĩa với việc quy tắc nghiệp vụ hay phân quyền đã chính xác. Hãy luôn kiểm tra trực tiếp trên ứng dụng đang chạy:

- **Kiểm thử bằng vai trò nghiệp vụ thực tế**: Đừng chỉ kiểm tra bằng tài khoản quản trị hệ thống. Hãy đăng nhập bằng vai trò nhân viên thông thường để xác minh menu đã được ẩn đúng, dữ liệu được cách ly theo từng dòng và các thao tác nhạy cảm đã bị chặn.
- **Báo lỗi bằng dữ kiện cụ thể**: Cung cấp đủ 4 thông tin — **tài khoản nào, các bước thực hiện, kết quả thực tế và kết quả mong đợi** — thay vì nhận xét chung chung.
- **Commit sau mỗi cột mốc**: Các commit Git nhỏ gọn giúp việc rà soát thay đổi (diff) và rollback trở nên nhẹ nhàng hơn nhiều.

## Lưu quy tắc dự án và bàn giao sang phiên mới

Hãy bắt đầu một phiên coding agent mới khi xong một hạng mục thay vì kéo dài mãi một luồng trò chuyện khiến ngữ cảnh bị nhiễu:

- **Lưu lại các quy ước lặp lại**: Ghi các quy tắc chung của dự án (như định dạng mã số, quy tắc làm tròn hay ngưỡng chiết khấu) vào `.agents/rules/` và liệt kê trong `AGENTS.md`. Mọi phiên làm việc, lập trình viên hoặc model mới đều sẽ tự động tuân theo.
- **Bàn giao gọn gàng**: Ở phiên mới, yêu cầu agent đọc `AGENTS.md`, các tài liệu thiết kế hiện có và những commit gần nhất để tóm tắt tiến độ trước khi nhận nhiệm vụ tiếp theo.

## Review code bằng model thứ hai

Một model duy nhất rất dễ bỏ sót điểm mù của chính mình. Trước khi merge hoặc phát hành các thay đổi quan trọng, hãy mở một phiên review chỉ đọc bằng model của nhà cung cấp khác:

```prompt
Review toàn bộ các thay đổi chưa commit hiện tại dựa trên AGENTS.md. Kiểm tra ranh giới phân quyền, tính toàn vẹn dữ liệu và các lỗi tiềm ẩn. Liệt kê các phát hiện theo mức độ nghiêm trọng mà không chỉnh sửa code.
```

Xử lý các vấn đề thực sự phát sinh, chạy lại kiểm thử và xác minh lại các luồng bị ảnh hưởng ngay trên trình duyệt.

## Bước tiếp theo

- Kiểm tra mức độ tái sử dụng năng lực có sẵn và tùy chỉnh trang tiêu chuẩn cục bộ: [Tái sử dụng và tùy chỉnh các tính năng dựng sẵn](built-in-capabilities.md)
- Sao chép các mẫu prompt dùng ngay theo từng giai đoạn phát triển và vận hành: [Các prompt thường dùng](prompts.md)
