---
title: Nhật ký chẩn đoán
metaDescription: "Xuất nhật ký máy chủ Studio và runtime đã tự động ẩn thông tin nhạy cảm từ giao diện web hoặc CLI nb-studio theo ngày và mức độ, sau đó hợp nhất dòng thời gian cục bộ để xử lý sự cố."
---

Khi điều tra lỗi API, lượt chạy nhiệm vụ thất bại hoặc runtime bị ngắt kết nối, quản trị viên không cần SSH vào từng máy chủ và từng máy runner để đi tìm tệp nhật ký. Tại **Settings › Diagnostics › Logs** — hoặc thông qua lệnh `nb-studio logs export` — bạn có thể đóng gói và tải xuống nhật ký máy chủ lẫn runtime đã được tự động ẩn thông tin nhạy cảm chỉ trong một bước.

![Xuất gói nhật ký chẩn đoán đã ẩn thông tin nhạy cảm theo ngày, mô-đun máy chủ, runtime và mức nhật ký tại Settings › Diagnostics › Logs](https://static-docs.nocobase.com/v3/studio/logs-en-20261225.webp)

## Xuất nhật ký máy chủ

Thành viên có quyền xuất nhật ký chẩn đoán (**Admin**, **Owner**, **System Admin** hoặc vai trò tùy chỉnh được cấp quyền xuất) có thể tải trực tiếp gói nén chẩn đoán `.tar.gz` từ **Settings › Diagnostics › Logs**:

1. **Chọn khoảng ngày**: Chọn ngày bắt đầu và ngày kết thúc theo lịch cục bộ của bạn (mặc định là 1 ngày gần nhất; khoảng thời gian tối đa bị giới hạn bởi `logging.file.retentionDays`, mặc định 7 ngày).
2. **Chọn nguồn nhật ký máy chủ**:
   - **Application logs**: Quá trình khởi động máy chủ, phân phối tác vụ, điều phối nhiệm vụ, tác vụ nền và stack trace lỗi.
   - **Request logs**: Mã trạng thái HTTP API, độ trễ và request ID.
3. **Chọn mức nhật ký tối thiểu**: Mặc định là **All**, hoặc lọc từ `warn`, `error` trở lên để thu gọn dữ liệu đầu ra. Các request thất bại có kèm request ID vẫn được giữ lại ngay cả khi bạn bật bộ lọc.
4. Bấm **Export** để truyền trực tiếp gói `.tar.gz` về trình duyệt. Hộp thoại xuất hiển thị trực tiếp trạng thái thu thập của từng nguồn (đang thu thập, hoàn tất, bị cắt bớt, v.v.). Đóng hộp thoại không làm gián đoạn quá trình tải xuống.

Mỗi thực thể Studio cho phép tối đa 2 lượt xuất nhật ký chạy đồng thời; các yêu cầu thêm sẽ được nhắc thử lại sau ít phút. Việc xuất nhật ký bắt buộc phải dùng phiên đăng nhập tương tác của người dùng — API key và thông tin xác thực của runner không được phép xuất nhật ký chẩn đoán.

## Xuất nhật ký runtime

Ngay trên cùng trang đó, bạn có thể chọn một hoặc nhiều **Runtimes** để gộp nhật ký chính của từng runner cùng nhật ký các lượt chạy nhiệm vụ trong khoảng ngày đã chọn:

- **Phạm vi hiển thị**: Danh sách gồm các **runtime dùng chung** của không gian làm việc và **runtime cá nhân của chính người xuất** (kể cả những runtime đang ngoại tuyến, tuy nhiên không thể kéo nhật ký trực tiếp từ máy đang ngoại tuyến).
- **Trạng thái từng runtime**: Trong khi xuất, Studio báo cáo rõ trạng thái thu thập của từng runner, bao gồm đang xếp hàng, chờ phản hồi, đang tải lên, hoàn tất, bị cắt bớt, ngoại tuyến, quá thời gian, phiên bản không hỗ trợ hoặc vượt giới hạn kích thước.
- **Không lọc theo từng nhiệm vụ**: Nhật ký runtime được thu thập trên toàn bộ khoảng ngày đã chọn thay vì lọc cho một nhiệm vụ đơn lẻ, và không chứa luồng sự kiện hội thoại thô lưu trong cơ sở dữ liệu.

Bạn cũng có thể xuất nhật ký máy chủ và runtime từ terminal bằng phiên CLI `nb-studio` đã xác thực qua đăng nhập trình duyệt:

```bash
# Xuất nhật ký máy chủ và toàn bộ nhật ký runtime truy cập được trong 3 ngày gần nhất
nb-studio logs export --days 3 --out studio-logs.tar.gz

# Lọc theo ngày cụ thể, mức nhật ký tối thiểu và một runtime xác định
nb-studio logs export --since 2026-11-14 --until 2026-11-16 --app-log --runner shared --level warn --out studio-logs.tar.gz
```

## Hợp nhất dòng thời gian để phân tích nguyên nhân gốc

Khi đã có tệp nén chẩn đoán, hãy chạy `nb-studio logs timeline` cục bộ để gộp và sắp xếp nhật ký máy chủ cùng nhật ký của nhiều runner theo đúng trình tự thời gian vào một tệp JSONL duy nhất, có thể lọc thêm theo request ID hoặc mức nhật ký:

```bash
nb-studio logs timeline studio-logs.tar.gz --out timeline.jsonl --level warn --request-id <request-id>
```

Lệnh `nb-studio logs timeline` chạy hoàn toàn ngoại tuyến — không kết nối tới Studio và cũng không đọc thông tin đăng nhập của bạn. Để xử lý sự cố xuyên nhiều tầng, hãy làm theo quy trình sau:

1. **Lấy request ID**: Khi thấy thông báo hoặc hộp thoại lỗi trong Studio, bấm **Copy request ID**, đồng thời ghi lại mã nhiệm vụ, runtime liên quan và thời điểm xảy ra lỗi.
2. **Xuất và hợp nhất dòng thời gian**: Xuất gói nhật ký chẩn đoán bao gồm ngày xảy ra lỗi, rồi chạy `nb-studio logs timeline ... --request-id <request-id>` để đối chiếu song song request HTTP trên Studio, sự kiện điều phối và quá trình thực thi trên runner.
3. **Chuyển cho coding agent cục bộ phân tích bốn tầng**: Đặt gói nén đã ẩn thông tin nhạy cảm hoặc tệp `timeline.jsonl` vào một thư mục cục bộ và để coding agent cục bộ (đã kết nối cả Studio lẫn SSH của runner) đối chiếu cả bốn tầng nhật ký để xác định chính xác nguyên nhân gốc. Xem [Vận hành Studio bằng agent cục bộ](local-agent-ops.md).

## Ẩn thông tin nhạy cảm và chính sách lưu giữ

Studio tự động ẩn thông tin nhạy cảm trong nhật ký máy chủ và runtime trước khi xuất gói nén. Mọi dữ liệu xuất ra đều được tải trực tiếp về máy cục bộ của người vận hành và không bao giờ gửi ra bên ngoài.

### Cấu trúc gói nén và ranh giới ẩn thông tin

- **Cấu trúc thư mục**: Giải nén tệp sẽ thu được `server/` (nhật ký ứng dụng và request của máy chủ), `runners/<runtime-name>/` (nhật ký và bản tóm tắt môi trường của từng runner), `environment.json` và `manifest.json` (ghi lại trạng thái từng nguồn, các ngày đã thu thập, số byte, các ngày bị thiếu và ghi chú cắt bớt nếu có).
- **Ranh giới ẩn thông tin**: Secret, token, mật khẩu và tệp chứa thông tin xác thực không bao giờ bị xuất ra. `environment.json` chỉ chứa số phiên bản, loại cơ sở dữ liệu, phiên bản hệ điều hành và Node.js, danh sách plugin và các cờ tính năng dạng boolean — tuyệt đối không chứa giá trị cấu hình cụ thể.
- **Giới hạn kích thước xuất**: Mỗi lần xuất bị giới hạn tối đa 300 MiB tổng cộng (tối đa 100 MiB cho mỗi nguồn nhật ký máy chủ và 20 MiB cho mỗi runtime). Phần vượt ngưỡng sẽ tự động bị cắt bớt và ghi rõ trong `manifest.json`.

### Chính sách lưu giữ

Thời gian lưu giữ nhật ký máy chủ và hạn mức ổ đĩa được điều khiển trong mục `logging.file` của `config.yml` (mặc định: lưu `7` ngày, `10` MiB mỗi tệp, tổng `500` MiB) và có thể ghi đè bằng `LOG_RETENTION_DAYS` và `LOG_MAX_TOTAL_MB`. Xem [Tham chiếu cấu hình](../reference/config.md). Để theo dõi trực tiếp nhật ký runner ngay trên máy chủ runner, xem [Tham chiếu CLI nocobase-runner](../reference/runner.md).
