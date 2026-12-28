---
title: Trau chuốt yêu cầu và làm việc hằng ngày trong Studio
metaDescription: "Những thói quen thực tế giúp định hình yêu cầu rõ ràng, đặt câu hỏi trực tiếp về dự án và tiếp nhận yêu cầu mạch lạc từ các phòng ban khác vào NocoBase Studio."
deprecated: true
---

## Trong Studio, hãy trao đổi kỹ yêu cầu trước khi tạo issue

Đừng vội tạo issue rồi khởi chạy ngay lập tức. Trước tiên hãy thảo luận thấu đáo yêu cầu cùng agent trong **My sessions**: cần xây dựng gì, các quy tắc và ranh giới ra sao, cũng như tiêu chí nghiệm thu là gì. Chỉ khi mọi thứ đã rõ ràng mới yêu cầu agent tạo issue và khởi chạy.

Khi yêu cầu đã được chốt trước lúc issue bắt đầu, đội agent sẽ hỏi ít câu hơn và đỡ phải làm lại nhiều lần, đồng thời phần mô tả issue cũng lưu giữ trọn vẹn các quy tắc và tiêu chí nghiệm thu.

```prompt
<Mô tả yêu cầu trong hai hoặc ba câu>
Hãy hỏi tôi trước về mọi điểm chưa rõ. Khi hai bên đã thống nhất, hãy ghi đầy đủ các quy tắc và tiêu chí nghiệm thu vào mô tả issue rồi tạo issue.
```

![Mô tả yêu cầu trong My sessions để agent tách thành các issue có thể triển khai](https://static-docs.nocobase.com/20261029151954700.png)

## Hỏi thẳng Studio khi bạn có thắc mắc về dự án

Cả đồng nghiệp khối nghiệp vụ lẫn lập trình viên đều có thể hỏi agent cách logic nghiệp vụ của dự án vận hành hoặc hành vi của một tính năng cụ thể mà không cần đọc code hay đi tìm người hỏi. Nhấp **Ask agent** trên trang dự án hoặc trang issue để mở phiên trò chuyện đã gắn sẵn ngữ cảnh của trang hiện tại:

```prompt
Khi nào một yêu cầu cấp thiết bị cần quản lý tài sản phê duyệt? Sau khi được phê duyệt, trạng thái và người sử dụng của thiết bị thay đổi như thế nào?
```

![Nhấp Ask agent trên trang dự án với ngữ cảnh là dự án hiện tại](https://static-docs.nocobase.com/20261030-studio-ask-agent.webp)

Bạn cũng có thể hỏi trực tiếp trong **My sessions** rồi chọn dự án muốn hỏi:

![Đặt câu hỏi trực tiếp trong My sessions](https://static-docs.nocobase.com/20261029151954700.png)

## Các phòng ban khác cũng nên soạn yêu cầu cùng agent trước

Khi các bộ phận như hành chính hay tài chính gửi yêu cầu, hãy đề nghị họ dùng agent của chính mình soạn rõ trước: ai sử dụng, cần thực hiện những gì và các quy tắc là gì. Với những màn hình khó diễn đạt bằng lời, nên đính kèm thêm một bản demo HTML.

```prompt
Tôi muốn gửi cho bộ phận IT một yêu cầu: <một câu mô tả>. Hãy hỏi tôi vài câu làm rõ trước, viết thành một tài liệu yêu cầu hoàn chỉnh, sau đó tạo một tệp HTML demo duy nhất minh họa các trang chính.
```

Khi đội phát triển tiếp nhận, họ sẽ cùng agent cập nhật thiết kế đối chiếu với tài liệu thiết kế hệ thống trước rồi mới bắt đầu xây dựng.
