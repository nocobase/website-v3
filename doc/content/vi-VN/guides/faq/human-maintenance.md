---
title: "Lập trình viên có thể tiếp quản ứng dụng do AI xây dựng không?"
deprecated: true
---

Có. Con người và AI thậm chí có thể luân phiên cùng phát triển. Toàn bộ trang, API, logic nghiệp vụ và migration cơ sở dữ liệu của một ứng dụng Core đều nằm trong kho mã nguồn của bạn. Lập trình viên có thể trực tiếp chỉnh sửa, kiểm thử và phát hành ứng dụng mà không cần chuyển đổi dự án sang định dạng khác.

Khi bàn giao, hãy cung cấp đầy đủ mã nguồn cùng tệp lockfile, hướng dẫn chạy và triển khai, các quy tắc nghiệp vụ, bộ kiểm thử cũng như quy trình quản lý cấu hình và khóa bí mật. Hãy ghi lại các quyết định quan trọng trong tài liệu dự án thay vì chỉ để nằm trong lịch sử trò chuyện với AI. Xem [Cấu trúc dự án](../../core/developing-apps/project-structure.md) để nắm rõ vai trò của từng thư mục.

Lập trình viên vẫn tuân thủ các quy ước về phân quyền, API và migration của ứng dụng, đồng thời tái sử dụng các năng lực sẵn có của Core. Khi một agent quay lại làm việc trên dự án, hãy yêu cầu nó đọc mã nguồn hiện tại cùng tài liệu hướng dẫn của dự án rồi tiếp tục phát triển từ đó. Xác minh các thay đổi qua [kiểm thử và nghiệm thu](../../core/developing-apps/testing-and-acceptance.md), sau đó [phát hành phiên bản mới](../../core/deployment/publish-app-release.md).
