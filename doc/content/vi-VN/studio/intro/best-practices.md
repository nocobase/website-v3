---
title: Hướng dẫn thực hành tốt nhất
metaDescription: Phân tách rạch ròi My Sessions và My Tasks, áp dụng quy trình ba bước thiết kế, thực thi và nghiệm thu, đồng thời chuẩn bị mô tả nhiệm vụ đầy đủ ngữ cảnh cho NocoBase Studio.
---

<p class="sbp-lead">Cộng tác hiệu quả trong Studio dựa trên một ranh giới rõ ràng: <strong>My Sessions dùng để trao đổi yêu cầu, chốt phương án và hỗ trợ nghiệm thu; My Tasks chỉ dành riêng cho thực thi.</strong> Hãy xem mỗi nhiệm vụ như một sub-agent chuyên thực thi, khi đó quy trình phát triển hằng ngày thu gọn lại thành vòng lặp ba bước nhanh gọn.</p>

## Hai không gian cốt lõi với ranh giới rõ ràng

Biết khi nào nên trao đổi trong [My Sessions](../join/runner-agent.md) và khi nào nên giao việc sang [My Tasks](../use/my-tasks.md) là nền tảng để dùng Studio hiệu quả.

<div class="sbp-grid-2">
  <div class="sbp-card sbp-card-session">
    <div class="sbp-card-head">
      <div class="sbp-card-title">My Sessions</div>
      <span class="sbp-badge sbp-badge-primary">Hội thoại chính · Phân tích &amp; quyết định</span>
    </div>
    <p class="sbp-card-sub">Dùng cho <strong>làm rõ yêu cầu, phân tích vấn đề, thiết kế giải pháp và hỗ trợ rà soát</strong>.</p>
    <ul class="sbp-list">
      <li>Làm rõ yêu cầu còn mơ hồ, bối cảnh nghiệp vụ, phạm vi và những phần không làm</li>
      <li>Điều tra nguyên nhân gốc và so sánh các phương án kỹ thuật hoặc UX</li>
      <li>Chốt kế hoạch triển khai, nguyên mẫu gọn nhẹ và tiêu chí nghiệm thu</li>
      <li>Tách và tạo nhiệm vụ, đồng thời hỗ trợ kiểm chứng lỗi trong giai đoạn nghiệm thu</li>
    </ul>
    <div class="sbp-card-foot"><strong>Phong cách:</strong> Thoải mái khám phá, hỏi sâu và giải quyết triệt để mọi điểm chưa rõ tại đây.</div>
  </div>
  <div class="sbp-card sbp-card-task">
    <div class="sbp-card-head">
      <div class="sbp-card-title">My Tasks</div>
      <span class="sbp-badge sbp-badge-info">Sub-agent · Thuần thực thi</span>
    </div>
    <p class="sbp-card-sub">Dùng để <strong>nhận kế hoạch rõ ràng và hoàn thiện bàn giao trọn vẹn</strong>.</p>
    <ul class="sbp-list">
      <li>Lead Agent điều phối các bước và giao việc cho Execution Agent</li>
      <li>Chạy kiểm tra, build và triển khai môi trường bản xem trước PR</li>
      <li>Tự kiểm tra kết quả trước theo đúng tiêu chí nghiệm thu của nhiệm vụ</li>
      <li>Xuất báo cáo bàn giao cùng đường dẫn xem trước và chuyển sang <strong>In Review</strong></li>
    </ul>
    <div class="sbp-card-foot"><strong>Phong cách:</strong> Đưa ra chỉ thị cụ thể, rõ ràng — <strong>tránh đặt câu hỏi mở</strong>.</div>
  </div>
</div>

<div class="sbp-callout" role="note">
  <div class="sbp-callout-title">Nguyên tắc cốt lõi: coi mỗi nhiệm vụ là một sub-agent chỉ thực thi — không bàn bạc yêu cầu trong nhiệm vụ</div>
  <p>Nhiệm vụ chạy bất đồng bộ qua nhiều bước điều phối. Nếu bạn trao đổi yêu cầu, tranh luận chi tiết nhỏ hoặc đặt câu hỏi mở ngay trong nhiệm vụ, <strong>thời gian chờ cho mỗi lượt phản hồi sẽ rất dài</strong> và dễ kéo theo các chỉnh sửa vội vàng <strong>lệch mục tiêu, gây làm lại</strong>.</p>
  <p><strong>Cách làm đúng:</strong> đưa mọi thảo luận, điều tra và cân nhắc phương án về <strong>My Sessions</strong>; chỉ quay lại nhiệm vụ khi đã có chỉ thị cụ thể.</p>
</div>

## Mô hình cộng tác: một phiên chính phân phối nhiều nhiệm vụ thực thi

::figure studio-best-practices-style+studio-sessions-and-tasks | My Sessions hội tụ yêu cầu thành kế hoạch đã chốt rồi phân phối; Nhiệm vụ 1, 2 và 3 thực thi độc lập.

## Quy trình phát triển rút gọn trong ba bước

Không còn các cổng duyệt cồng kềnh hay bàn giao thủ công — phát triển hằng ngày thu gọn thành ba bước rõ ràng (xem [Bản xem trước PR](../configure/pr-previews.md) và [Nghiệm thu và merge](../use/accept.md)):

<div class="sbp-steps">
  <div class="sbp-step">
    <div class="sbp-step-num">01</div>
    <div class="sbp-step-body">
      <div class="sbp-step-head">
        <div class="sbp-step-title">Thiết kế giải pháp cùng Agent</div>
        <span class="sbp-badge sbp-badge-primary">My Sessions</span>
      </div>
      <p>Trao đổi yêu cầu, phạm vi ranh giới và kế hoạch triển khai với Agent trong <strong>My Sessions</strong>, đính kèm nguyên mẫu gọn nhẹ tuân thủ quy ước frontend NocoBase khi có thay đổi giao diện. <strong>Đảm bảo kế hoạch triển khai đã hoàn chỉnh và không còn mục nào chưa chốt</strong> trước khi viết mô tả độc lập, tiêu chí nghiệm thu và khởi chạy nhiệm vụ.</p>
    </div>
  </div>
  <div class="sbp-step">
    <div class="sbp-step-num">02</div>
    <div class="sbp-step-body">
      <div class="sbp-step-head">
        <div class="sbp-step-title">Agent thực thi</div>
        <span class="sbp-badge sbp-badge-info">My Tasks</span>
      </div>
      <p>Khởi chạy nhiệm vụ để Lead Agent tự động điều phối lập trình, kiểm tra và dựng bản xem trước. Tránh trò chuyện ngoài lề trong lúc chạy — nếu nhiệm vụ chuyển sang <strong>Blocked</strong> hoặc cần điều chỉnh giữa chừng, hãy phản hồi bằng một chỉ thị cụ thể; xử lý các câu hỏi phức tạp trong <strong>My Sessions</strong> trước.</p>
    </div>
  </div>
  <div class="sbp-step">
    <div class="sbp-step-num">03</div>
    <div class="sbp-step-body">
      <div class="sbp-step-head">
        <div class="sbp-step-title">Nghiệm thu có Agent hỗ trợ</div>
        <span class="sbp-badge sbp-badge-success">My Tasks &amp; My Sessions</span>
      </div>
      <p>Nghiệm thu đi qua hai chốt kiểm soát — Agent tự kiểm tra trong nhiệm vụ trước, sau đó con người xác nhận trên bản xem trước:</p>
      <div class="sbp-substeps">
        <div class="sbp-substep">
          <div class="sbp-substep-label">Chốt 1 · Tự kiểm tra trong nhiệm vụ</div>
          <p>Trước khi chuyển sang <strong>In Review</strong>, Agent rà soát từng mục trong <strong>tiêu chí nghiệm thu</strong> của nhiệm vụ, chạy đạt các kiểm tra và đính kèm báo cáo bàn giao cùng đường dẫn xem trước.</p>
        </div>
        <div class="sbp-substep">
          <div class="sbp-substep-label">Chốt 2 · Con người nghiệm thu trên bản xem trước (Agent hỗ trợ)</div>
          <p>Kiểm chứng trang thực tế và luồng nghiệp vụ trên <strong>môi trường xem trước</strong>; nhờ Agent trong <strong>My Sessions</strong> hỗ trợ điều tra các trường hợp biên rồi merge khi đã xác nhận.</p>
        </div>
      </div>
    </div>
  </div>
</div>

## Bốn nguyên tắc thiết yếu khi thiết kế giải pháp

<p class="sbp-desc">Chất lượng thực thi bị giới hạn bởi chất lượng đầu vào ở bước 1. Hãy giữ vững bốn nguyên tắc sau:</p>

<div class="sbp-grid-2">
  <div class="sbp-rule">
    <div class="sbp-rule-head">
      <span class="sbp-rule-num">Nguyên tắc 01</span>
      <div class="sbp-rule-title">Không bỏ sót ngữ cảnh</div>
    </div>
    <p>Mỗi nhiệm vụ thực thi độc lập và không thể đoán ra các quyết định ngầm trong phiên trao đổi nếu chúng không được viết vào nhiệm vụ.</p>
    <div class="sbp-dodont">
      <div><span class="sbp-ok">Nên</span>Viết mô tả tự đầy đủ: mục tiêu, phạm vi, phần không làm và tiêu chí nghiệm thu.</div>
      <div><span class="sbp-no">Tránh</span>Chỉ viết một dòng tiêu đề rồi kỳ vọng nhiệm vụ tự suy đoán quy tắc và ràng buộc.</div>
    </div>
  </div>
  <div class="sbp-rule">
    <div class="sbp-rule-head">
      <span class="sbp-rule-num">Nguyên tắc 02</span>
      <div class="sbp-rule-title">Chốt kế hoạch không còn điểm mở; tránh tài liệu cồng kềnh &amp; ZIP</div>
    </div>
    <p>Chốt mọi quyết định, không để lại mục TBD nào trước khi khởi chạy. Ghi thẳng logic cốt lõi, quy tắc trường dữ liệu và tiêu chí nghiệm thu vào nội dung nhiệm vụ, tối đa đính kèm thêm một nguyên mẫu gọn nhẹ.</p>
    <div class="sbp-dodont">
      <div><span class="sbp-ok">Nên</span>Đưa kế hoạch đã chốt trực tiếp vào nội dung nhiệm vụ (không TBD) + nguyên mẫu một trang gọn nhẹ.</div>
      <div><span class="sbp-no">Tránh</span>Khởi chạy khi còn câu hỏi bỏ ngỏ hoặc thả tài liệu hàng chục trang hay tệp <code>.zip</code> vào nhiệm vụ.</div>
    </div>
  </div>
  <div class="sbp-rule">
    <div class="sbp-rule-head">
      <span class="sbp-rule-num">Nguyên tắc 03</span>
      <div class="sbp-rule-title">Không dán trực tiếp liên kết bên ngoài</div>
    </div>
    <p>Môi trường chạy cô lập không có phiên đăng nhập cá nhân của bạn để đọc các liên kết hạn chế quyền, và tài liệu ngoài cũng có thể thay đổi theo thời gian.</p>
    <div class="sbp-dodont">
      <div><span class="sbp-ok">Nên</span>Đọc và tóm lược tài liệu ngoài trong <strong>My Sessions</strong> trước rồi dán kết luận đã chốt vào nội dung nhiệm vụ.</div>
      <div><span class="sbp-no">Tránh</span>Dán URL wiki, tài liệu hoặc Figma làm đặc tả duy nhất của nhiệm vụ.</div>
    </div>
  </div>
  <div class="sbp-rule">
    <div class="sbp-rule-head">
      <span class="sbp-rule-num">Nguyên tắc 04</span>
      <div class="sbp-rule-title">Tuân thủ quy ước frontend NocoBase trong nguyên mẫu</div>
    </div>
    <p>Đồng bộ nguyên mẫu với hệ thống giao diện sẵn có ngay từ đầu để tránh lệch phong cách, tự tạo thành phần dư thừa hoặc phải làm lại.</p>
    <div class="sbp-pills" aria-label="Quy ước frontend NocoBase">
      <span class="sbp-pill">Thành phần shadcn/ui</span>
      <span class="sbp-pill">Token ngữ nghĩa</span>
      <span class="sbp-pill">Một thao tác chính ở PageHeader</span>
      <span class="sbp-pill">DataTable + menu dòng …</span>
      <span class="sbp-pill">Sheet / Dialog / AlertDialog</span>
    </div>
    <div class="sbp-dodont">
      <div><span class="sbp-ok">Nên</span>Tái sử dụng bố cục, thành phần chuẩn và token giao diện để chuyển thành code mượt mà.</div>
      <div><span class="sbp-no">Tránh</span>Tự sáng tạo kiểu dáng riêng xung đột với phần còn lại của ứng dụng.</div>
    </div>
  </div>
</div>

## Giao tiếp trong nhiệm vụ: chỉ thị rõ ràng vs câu hỏi mở

<p class="sbp-desc">Trước khi trả lời trong nhiệm vụ, hãy tự hỏi: "Nội dung này có chứa câu hỏi mở hay lựa chọn chưa chốt không?" Nếu có, hãy quay lại <strong>My Sessions</strong> trước.</p>

<div class="sbp-table-wrap">
  <table class="sbp-table">
    <thead>
      <tr>
        <th style="width:18%">Tình huống</th>
        <th style="width:40%">Nên tránh (hỏi / trò chuyện trong nhiệm vụ)</th>
        <th style="width:42%">Nên dùng (chốt trong phiên, chỉ gửi chỉ thị)</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td>Tương tác giao diện</td>
        <td class="sbp-bad"><span class="sbp-mark-bad">✕</span>"Biểu mẫu tạo mới này nên dùng hộp thoại hay ngăn kéo bên phải? Bạn thấy kiểu nào thuận tay hơn?"</td>
        <td class="sbp-good"><span class="sbp-mark-good">✓</span>"Đổi biểu mẫu tạo mới từ Dialog sang Sheet cỡ vừa bên phải, giữ nguyên các trường; đóng ngăn kéo và làm mới danh sách sau khi gửi thành công."</td>
      </tr>
      <tr>
        <td>Lỗi trên bản xem trước</td>
        <td class="sbp-bad"><span class="sbp-mark-bad">✕</span>"Bấm Lưu trên bản xem trước không thấy phản hồi — do API lỗi hay frontend không gửi yêu cầu? Xem giúp mình với?"</td>
        <td class="sbp-good"><span class="sbp-mark-good">✓</span>Điều tra nguyên nhân trước trong <strong>My Sessions</strong>, rồi chỉ thị: "Sửa lỗi nút Lưu không phản hồi: hiển thị lỗi kiểm tra hợp lệ dưới trường tương ứng khi không hợp lệ, và chỉ gọi API gửi khi dữ liệu hợp lệ."</td>
      </tr>
      <tr>
        <td>Thay đổi phạm vi giữa chừng</td>
        <td class="sbp-bad"><span class="sbp-mark-bad">✕</span>"Tiện xem có thêm luôn xuất hàng loạt được không? Nếu phức tạp quá thì thôi."</td>
        <td class="sbp-good"><span class="sbp-mark-good">✓</span>Quyết định trong <strong>My Sessions</strong> xem gộp vào hay tách nhiệm vụ; nếu gộp thì nêu rõ: "Thêm nút xuất CSV trên thanh công cụ danh sách, chỉ xuất các dòng đang lọc với cùng quyền xem danh sách."</td>
      </tr>
    </tbody>
  </table>
</div>

## Mẫu mô tả nhiệm vụ dùng lại ngay

<p class="sbp-desc">Sau khi hoàn tất thiết kế không còn điểm mở trong <strong>My Sessions</strong>, hãy dùng mẫu này để bảo đảm đủ ngữ cảnh và giúp bước tự kiểm tra ở Chốt 1 có tiêu chí rõ ràng.</p>

```markdown title="Mẫu mô tả nhiệm vụ (Markdown)"
## Bối cảnh và mục tiêu
- Vấn đề cần giải quyết và kết quả mong đợi (một câu nêu rõ giá trị cốt lõi)

## Kế hoạch triển khai (đã chốt, không còn mục mở)
- Trang / phân hệ / API / bảng dữ liệu chịu ảnh hưởng: liệt kê rõ ràng
- Quy tắc nghiệp vụ cốt lõi và logic tương tác (chốt hoàn toàn, không còn TBD):
  1. Quy tắc 1 (trường chính, chuyển trạng thái, phân quyền)
  2. Quy tắc 2 (thông báo kiểm tra hợp lệ, trạng thái rỗng, trường hợp biên)

## Ngoài phạm vi (Out of Scope)
- Liệt kê rõ những gì không thay đổi để tránh lan man phạm vi

## Nguyên mẫu gọn nhẹ (tùy chọn)
- Đính kèm nguyên mẫu một trang ngắn gọn tuân thủ quy ước frontend NocoBase (shadcn/ui, token ngữ nghĩa, bố cục chuẩn)
- Không đính kèm PRD đồ sộ, tệp nén ZIP hay liên kết bên ngoài bị giới hạn quyền

## Tiêu chí nghiệm thu (tự kiểm tra trong nhiệm vụ + xác nhận bản xem trước)
1. [Hành vi] Hành vi cụ thể, kiểm chứng được và kết quả mong đợi
2. [UI / quy ước] Tuân thủ quy ước frontend NocoBase ở chế độ sáng/tối và màn hình hẹp
3. [Trường hợp biên / phân quyền] Dữ liệu không hợp lệ và truy cập trái phép được xử lý đúng đặc tả
4. [Bàn giao] Các kiểm tra bắt buộc đều đạt và môi trường xem trước xác nhận được toàn bộ mục trên
```

<div class="sbp-summary" aria-label="Tóm tắt nhanh">
  <div class="sbp-summary-item">
    <strong>My Sessions = Phân tích &amp; quyết định</strong>
    <span>Trao đổi yêu cầu, điều tra vấn đề, chốt kế hoạch và hỗ trợ nghiệm thu tại đây.</span>
  </div>
  <div class="sbp-summary-item">
    <strong>My Tasks = Sub-agent thực thi</strong>
    <span>Chỉ gửi kế hoạch đã chốt và chỉ thị cụ thể — không trò chuyện lan man hay câu hỏi mở.</span>
  </div>
  <div class="sbp-summary-item">
    <strong>Đầu vào sạch = Đúng ngay từ đầu</strong>
    <span>Không mục mở, đủ ngữ cảnh, không tệp nén lớn hay link thô, nguyên mẫu khớp quy ước UI NocoBase.</span>
  </div>
</div>
