---
title: "Tôi có cần chọn Skill cho từng tác vụ không? Nếu Skill riêng của tôi bị xung đột thì sao?"
deprecated: true
---

Thông thường, bạn chỉ cần mô tả yêu cầu nghiệp vụ mà không phải chọn thủ công từng Skill ở mỗi lần thực hiện. Coding Agent của bạn cần hỗ trợ tự động khám phá skill và có khả năng đọc các skill của dự án. Tuy nhiên, việc tự động lựa chọn không phải lúc nào cũng đảm bảo tuyệt đối. Nếu agent bỏ sót quy ước của dự án, hãy yêu cầu rõ nó đọc tệp `AGENTS.md` của dự án cùng Skill liên quan, rồi kiểm tra lại nhật ký thực thi của nó.

Các ứng dụng V3 sử dụng `nocobase-app-development` cục bộ trong dự án làm điểm vào phát triển chính. Các skill của nền tảng no-code như `nocobase-data-modeling` và `nocobase-ui-builder` tuyệt đối không được áp dụng trực tiếp cho ứng dụng V3 Core. Mẫu ứng dụng hiện tại cũng đã chủ động loại trừ các NocoBase 2 Skills cài đặt toàn cục. Xem [Phát triển ứng dụng đầu tiên](../../getting-started/develop-your-first-app.md).

Các Skill riêng của bạn có thể bổ sung quy tắc nghiệp vụ, quy ước thiết kế và tiêu chí nghiệm thu. Khi các hướng dẫn mâu thuẫn với nhau, hãy kiểm tra phiên bản và phạm vi tác vụ của chúng, sau đó tuân theo thứ bậc ưu tiên chỉ dẫn của agent bạn đang dùng. Không có quy tắc chung nào mặc định rằng NocoBase Skills luôn được ưu tiên cao hơn. Hãy duy trì các quy ước đã thống nhất của đội ngũ trong tài liệu hướng dẫn thuộc sở hữu dự án thay vì sửa trực tiếp vào các Skill được sinh ra qua quá trình đồng bộ thư viện phụ thuộc.

Trong Studio, các skill toàn cục, cấp dự án và trong kho mã nguồn được kết hợp lại, trong đó phạm vi cụ thể hơn sẽ được ưu tiên khi trùng tên skill. Tuy nhiên, quy tắc gắn kết này không tự động giải quyết các mâu thuẫn giữa những skill khác tên nhau. Xem [Skills trong Studio](../../studio/project/skills.md).
