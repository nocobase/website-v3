---
title: Phần cứng và hoạch định năng lực
metaDescription: "Tính toán CPU, RAM và dung lượng đĩa cho máy chủ Studio và các máy chủ Runner khi dùng thử cục bộ hoặc triển khai đội nhóm nhiều máy chủ, bao gồm phiên chạy đồng thời và ứng dụng preview."
---

Chọn đúng cấu hình CPU, bộ nhớ và dung lượng đĩa cho máy chủ Studio và các máy chủ Runner giúp tránh tình trạng các bản build song song tranh chấp tài nguyên, phiên chạy đồng thời chạm trần bộ nhớ và ứng dụng preview bị dừng đột ngột. Tải tài nguyên của Studio tập trung vào hai nhóm tác vụ chính: lập trình và build song song trên máy chủ Runner, cùng các ứng dụng preview và kiểm thử chạy trên máy chủ Studio.

## Cấu hình cho bản dùng thử cục bộ

Bản [dùng thử nhanh cục bộ](quick-try.md) chạy đồng thời Studio, PostgreSQL, máy chủ Git cục bộ (Gitea) và một Runner cá nhân trên cùng một máy tính.

- **Mức khởi điểm khuyến nghị**: Đặt **Max concurrency** của Runner bằng **2** và dành sẵn ít nhất **8 GB** RAM trống cho các phiên chạy đồng thời.
- **Khoảng dự phòng hệ thống**: Chừa thêm bộ nhớ ngoài phần dành cho các phiên chạy đó để phục vụ hệ điều hành, các container Docker và những ứng dụng preview bạn mở lên.
- **Đo thực tế trước khi tăng tải**: Chạy thử một nhiệm vụ phát triển tiêu biểu và mở bản preview trước khi tăng mức chạy đồng thời, đồng thời kiểm tra lượng RAM còn trống và tải CPU trước.

## Triển khai đội nhóm nhiều máy chủ

Khi sử dụng thực tế cho đội nhóm trên môi trường production, hãy triển khai máy chủ Studio và các máy chủ Runner trên những máy riêng biệt hoặc các máy ảo tách biệt để tác vụ build và kiểm thử không bao giờ làm chậm độ phản hồi của nền tảng:

| Vai trò máy chủ | CPU khởi điểm khuyến nghị | RAM khởi điểm khuyến nghị | Ổ đĩa khởi điểm khuyến nghị |
| --- | --- | --- | --- |
| Máy chủ Studio | 4 vCPU | 16 GB | 100 GB+ |
| Máy chủ Runner (mỗi máy) | 16 vCPU | 32 GB | 200 GB+ |

### Tính toán cấu hình máy chủ Studio

Studio đảm nhiệm giao diện web, điều phối nhiệm vụ, lưu trữ artifact build và vận hành các ứng dụng preview được lưu trữ sẵn:

- **Bộ nhớ**: Dự phòng đủ dung lượng cho số lượng ứng dụng preview và kiểm thử chạy đồng thời ở thời điểm cao tải. Nếu PostgreSQL chạy chung trên cùng máy chủ, hãy tính riêng phần bộ nhớ cache cho cơ sở dữ liệu.
- **Ổ đĩa**: Tính thêm dung lượng cho các artifact build được giữ lại, thư mục làm việc của preview, tệp đính kèm tải lên và nhật ký hệ thống. Khi đội nhóm mở rộng, hãy chuyển tệp đính kèm và artifact sang lưu trữ đối tượng (object storage) — xem [Lưu trữ tệp và artifact](../reference/storage.md).

<span id="runner-hardware-and-concurrent-sessions"></span>

### Hoạch định năng lực chạy đồng thời cho Runner

Runner là nơi thực thi công cụ lập trình, cài đặt thư viện phụ thuộc, biên dịch dự án và chạy kiểm thử tự động — đây là thành phần gánh phần lớn tải tính toán:

- **Cấu hình khởi điểm và tỷ lệ bộ nhớ**: Khởi đầu mỗi máy chủ Runner dùng chung ở mức **16 vCPU, 32 GB RAM và SSD 200 GB+**, phân bổ **4 GB RAM cho mỗi phiên chạy đồng thời** và giữ lại 3–6 GB trống cho hệ điều hành cùng các dịch vụ hệ thống.
- **Ổ đĩa và tái sử dụng cache**: Các bản build song song giữa nhiều dự án dùng chung một bộ đệm kho lưu trữ Git bare và `.pnpm-store` qua liên kết cứng (hard link), trong khi cơ chế dọn rác định kỳ tích hợp sẵn sẽ xóa các artifact hết hạn. Một ổ SSD 200–300 GB đáp ứng ổn định nhu cầu vận hành lâu dài của đội nhóm. Runner cũng hỗ trợ [tự động tạm dừng khi quá tải tài nguyên](../configure/runtimes.md#resource-overload) theo ngưỡng CPU, bộ nhớ và đĩa.
- **Tinh chỉnh ở cấp hệ điều hành**: Trên các máy chủ Runner Linux dùng chung cho production, hãy cấu hình giới hạn bộ nhớ cgroup, `OOMPolicy=continue`, ZRAM và giới hạn luồng — xem [Tinh chỉnh runtime](../configure/runtime-tuning.md).

## Chi phí tài nguyên cho ứng dụng preview và kiểm thử

Khi lưu trữ các bản PR preview hoặc môi trường kiểm thử ngay trên máy chủ Studio, bạn cần cộng thêm bộ nhớ chạy ứng dụng vào cấu hình nền:

- **Ứng dụng PR preview**: Dự trù **khoảng 500 MB RAM cho mỗi bản preview đang chạy** (mức tiêu thụ thực tế thay đổi theo số mô-đun ứng dụng và dung lượng dữ liệu). Riêng tám bản preview chạy cùng lúc đã tiêu tốn khoảng 4 GB RAM.
- **Bản preview đã dừng và dung lượng đĩa**: Dừng một bản preview nhàn rỗi sẽ giải phóng bộ nhớ tiến trình ngay lập tức, nhưng artifact build và tệp làm việc được giữ lại vẫn nằm trên đĩa.
- **Môi trường kiểm thử**: Nếu cùng máy chủ đó còn vận hành môi trường kiểm thử của dự án, hãy dự trù riêng bộ nhớ đỉnh trong các đợt chạy kiểm thử. Bạn có thể điều chỉnh giới hạn số ứng dụng chạy đồng thời và thời gian chờ nhàn rỗi — hoặc chuyển ứng dụng kiểm thử sang các container Docker riêng biệt — tại mục [Môi trường lưu trữ](../admin/environments.md).
