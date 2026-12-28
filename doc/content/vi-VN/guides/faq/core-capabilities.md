---
title: "NocoBase 3 có phải chỉ là bộ Skills không? Tôi có cần tự xây dựng người dùng, cơ cấu tổ chức và phân quyền không?"
deprecated: true
---

NocoBase Core cung cấp runtime ứng dụng, các thư viện nền tảng như tầng cơ sở dữ liệu cùng các plugin về xác thực, người dùng, phân quyền, tệp tin và thông báo. Bộ Skills hướng dẫn agent cách sử dụng những năng lực này. Ứng dụng khi chạy vẫn phụ thuộc vào Core chứ không chỉ là một tập hợp prompt.

Mẫu mặc định đã đăng ký sẵn các plugin xác thực, người dùng và phân quyền, đồng thời đi kèm các phân hệ quản trị người dùng và vai trò chuẩn bị sẵn. Bạn chỉ cần kết nối các trang quản trị khi phát triển ứng dụng. Bạn không cần xây lại chức năng đăng nhập hay phân quyền, nhưng vẫn cần định nghĩa các thao tác nghiệp vụ cùng phạm vi dữ liệu và cưỡng chế chúng trong API của mình. Ví dụ, quy tắc "nhân viên kinh doanh chỉ được sửa khách hàng của chính mình" phải giới hạn quyền truy cập dữ liệu ở phía máy chủ chứ không chỉ ẩn nút bấm trên giao diện. Xem [Xác thực, phân quyền và phạm vi dữ liệu](../../core/developing-apps/authentication-and-permissions.md).

Người dùng và vai trò chưa phải là một cơ cấu tổ chức hoàn chỉnh. Hãy mô hình hóa phòng ban, chức vụ, sự phối hợp liên phòng ban cùng phạm vi dữ liệu tương ứng cho nghiệp vụ của bạn, hoặc tích hợp với một hệ thống quản lý cơ cấu tổ chức sẵn có. Không nên mặc định rằng một ứng dụng mới có sẵn đầy đủ tính năng quản lý phòng ban giống như NocoBase 2.

Xem [danh mục plugin](../../core/reference/plugins.md) và [Quản lý plugin](../../core/developing-apps/manage-plugins.md) để biết các năng lực hiện có và cách kích hoạt chúng.
