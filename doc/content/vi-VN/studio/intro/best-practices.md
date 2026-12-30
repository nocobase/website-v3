---
title: Hướng dẫn thực hành tốt nhất
metaDescription: Phân tách rõ My Sessions và My Tasks, nắm kỳ vọng thời gian xử lý của Studio, kết hợp Coding Agent cục bộ với nghiệm thu trên Studio và dùng lại mẫu nhiệm vụ phát triển cùng nghiệm thu PR.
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

Quy trình phát triển hằng ngày diễn ra theo ba bước rõ ràng (xem [Bản xem trước PR](../configure/pr-previews.md) và [Nghiệm thu và merge](../use/accept.md)):

<div class="sbp-steps">
  <div class="sbp-step">
    <div class="sbp-step-num">01</div>
    <div class="sbp-step-body">
      <div class="sbp-step-head">
        <div class="sbp-step-title">Thiết kế giải pháp</div>
        <span class="sbp-badge sbp-badge-primary">My Sessions</span>
      </div>
      <p>Trao đổi yêu cầu, phạm vi ranh giới và kế hoạch triển khai với Agent trong <strong>My Sessions</strong>, đính kèm nguyên mẫu gọn nhẹ tuân thủ quy ước frontend của dự án khi có thay đổi giao diện. <strong>Đảm bảo kế hoạch đã hoàn chỉnh và không còn mục nào chưa chốt</strong> trước khi viết mô tả độc lập, tiêu chí nghiệm thu và khởi chạy nhiệm vụ.</p>
    </div>
  </div>
  <div class="sbp-step">
    <div class="sbp-step-num">02</div>
    <div class="sbp-step-body">
      <div class="sbp-step-head">
        <div class="sbp-step-title">Agent thực thi</div>
        <span class="sbp-badge sbp-badge-info">My Tasks</span>
      </div>
      <p>Khởi chạy nhiệm vụ để Lead Agent tự động điều phối lập trình, kiểm tra và dựng bản xem trước. Tránh trò chuyện ngoài lề trong lúc chạy — nếu nhiệm vụ chuyển sang <strong>Blocked</strong> và cần ra quyết định, hãy chốt phương án trong <strong>My Sessions</strong> trước rồi mới phản hồi chỉ thị rõ ràng vào nhiệm vụ.</p>
    </div>
  </div>
  <div class="sbp-step">
    <div class="sbp-step-num">03</div>
    <div class="sbp-step-body">
      <div class="sbp-step-head">
        <div class="sbp-step-title">Tự kiểm tra và nghiệm thu thủ công</div>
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
          <p>Xác nhận bản xem trước đã khớp commit mới nhất, rồi kiểm thử luồng chính và phân quyền bằng <strong>vai trò nghiệp vụ thực tế</strong> (nhờ <strong>My Sessions</strong> hỗ trợ điều tra khi cần). Khi trả lại yêu cầu sửa, ghi rõ <strong>tài khoản sử dụng, các bước thao tác, kết quả thực tế và kết quả mong đợi</strong>; xác nhận đạt rồi mới merge.</p>
        </div>
      </div>
    </div>
  </div>
</div>

## Bốn nguyên tắc thiết yếu khi thiết kế giải pháp

<p class="sbp-desc">Chất lượng thực thi phụ thuộc lớn vào đầu vào được chuẩn bị ở bước 1. Kiểm tra kỹ bốn điểm sau trước khi khởi chạy nhiệm vụ:</p>

<div class="sbp-grid-2">
  <div class="sbp-rule">
    <div class="sbp-rule-head">
      <span class="sbp-rule-num">Nguyên tắc 01</span>
      <div class="sbp-rule-title">Mô tả tự đầy đủ, không còn TBD — làm rõ phân quyền và trường hợp biên</div>
    </div>
    <p>Mỗi nhiệm vụ thực thi độc lập và không nhớ các thỏa thuận ngầm trong phiên trao đổi. Chốt mọi quyết định (không còn TBD) trước khi chạy, nêu rõ <strong>phân quyền, tác động lên dữ liệu cũ, phần ngoài phạm vi (Out of Scope) và tiêu chí nghiệm thu kiểm chứng được</strong>.</p>
    <div class="sbp-dodont">
      <div><span class="sbp-ok">Nên</span>Viết đầy đủ mục tiêu, phạm vi, quy tắc phân quyền/dữ liệu cũ và tiêu chí kiểm thử được ngay trong nội dung nhiệm vụ.</div>
      <div><span class="sbp-no">Tránh</span>Chỉ ghi một dòng tiêu đề hoặc luồng thuận lợi rồi để bỏ ngỏ các câu hỏi cho nhiệm vụ tự đoán.</div>
    </div>
  </div>
  <div class="sbp-rule">
    <div class="sbp-rule-head">
      <span class="sbp-rule-num">Nguyên tắc 02</span>
      <div class="sbp-rule-title">Đọc mã nguồn hiện có trước khi thiết kế, ưu tiên tái sử dụng năng lực sẵn có</div>
    </div>
    <p>Chọn đúng dự án trong <strong>My Sessions</strong> và để Agent kiểm tra bảng dữ liệu, thành phần cùng năng lực có sẵn (như phân quyền, phê duyệt, lưu trữ tệp) trước khi chốt phương án — bảo đảm khớp kiến trúc thực tế thay vì làm lại từ đầu.</p>
    <div class="sbp-dodont">
      <div><span class="sbp-ok">Nên</span>Nhờ Agent trong phiên rà soát mã nguồn hiện tại và chỉ ra các phân hệ tái sử dụng được trước khi chốt kế hoạch.</div>
      <div><span class="sbp-no">Tránh</span>Thiết kế mà không chọn dự án hoặc tự đoán tên API, bảng dữ liệu theo trí nhớ.</div>
    </div>
  </div>
  <div class="sbp-rule">
    <div class="sbp-rule-head">
      <span class="sbp-rule-num">Nguyên tắc 03</span>
      <div class="sbp-rule-title">Tóm lược tài liệu trong My Sessions; tránh tài liệu đồ sộ, ZIP và liên kết bị chặn</div>
    </div>
    <p>Môi trường chạy cô lập không có phiên đăng nhập cá nhân của bạn để mở liên kết hạn chế quyền và tài liệu ngoài cũng dễ thay đổi; PRD hàng chục trang hay tệp <code>.zip</code> cũng làm loãng ràng buộc chính và dễ gây hiểu sai.</p>
    <div class="sbp-dodont">
      <div><span class="sbp-ok">Nên</span>Đọc và tiêu hóa tài liệu ngoài, bản thiết kế hay tệp nén trong <strong>My Sessions</strong> trước rồi dán kết luận cô đọng đã chốt vào nhiệm vụ.</div>
      <div><span class="sbp-no">Tránh</span>Đính kèm PRD đồ sộ hay tệp <code>.zip</code>, hoặc chỉ dán URL wiki, tài liệu, Figma làm đặc tả duy nhất.</div>
    </div>
  </div>
  <div class="sbp-rule">
    <div class="sbp-rule-head">
      <span class="sbp-rule-num">Nguyên tắc 04</span>
      <div class="sbp-rule-title">Dựng nguyên mẫu gọn nhẹ trước cho thay đổi giao diện và theo quy ước dự án</div>
    </div>
    <p>Bố cục trang và tương tác phức tạp rất khó thống nhất chỉ bằng chữ — khi có thay đổi UI, hãy tạo trước nguyên mẫu HTML một trang gọn nhẹ trong <strong>My Sessions</strong> và căn theo hệ thống giao diện sẵn có của dự án. Với ứng dụng NocoBase, thường tái sử dụng:</p>
    <div class="sbp-pills" aria-label="Ví dụ quy ước frontend của dự án">
      <span class="sbp-pill">Thành phần shadcn/ui</span>
      <span class="sbp-pill">Token chủ đề ngữ nghĩa</span>
      <span class="sbp-pill">Bố cục trang sẵn có</span>
      <span class="sbp-pill">Biểu mẫu &amp; bảng chuẩn</span>
      <span class="sbp-pill">Dùng Dialog / Sheet nhất quán</span>
    </div>
    <div class="sbp-dodont">
      <div><span class="sbp-ok">Nên</span>Chốt bố cục bằng nguyên mẫu một trang tái sử dụng thành phần và token sẵn có để giảm sai lệch và làm lại.</div>
      <div><span class="sbp-no">Tránh</span>Mô tả giao diện phức tạp hoàn toàn bằng chữ hoặc tự chế kiểu dáng xung đột với phần còn lại của ứng dụng.</div>
    </div>
  </div>
</div>

## Kịch bản thực tế và kỳ vọng thời gian xử lý

<p class="sbp-desc">Hiểu rõ vì sao mỗi nhiệm vụ Studio mất nhiều thời gian hơn — đồng thời kết hợp Coding Agent cục bộ với <strong>My Sessions</strong> đúng giai đoạn — sẽ giảm đáng kể cảm giác chờ đợi và công sức làm lại.</p>

### Vì sao một nhiệm vụ Studio mất nhiều thời gian hơn

Coding Agent cục bộ dừng lại ngay sau khi viết xong mã cho một người. Một nhiệm vụ chuẩn trong Studio tự động chạy trọn vẹn chuỗi bàn giao cấp đội nhóm ở hậu trường (xem [Quy trình làm việc](../project/workflows.md)):

- **Chuỗi bàn giao tự động khép kín**: Tạo nhánh cô lập và nạp skills cùng bộ nhớ dự án, lập kế hoạch triển khai khi cần, viết mã kèm tự động sửa các kiểm tra thất bại, chỉ định **review độc lập chéo model từ nhà cung cấp khác**, triển khai bản xem trước PR trực tiếp, rồi tự rà soát theo tiêu chí nghiệm thu và xuất báo cáo bàn giao.
- **Giá trị đổi lại**: Thời gian chạy bất đồng bộ dài hơn cho mỗi nhiệm vụ đổi lấy khả năng chạy song song không cần trông terminal và độ tin cậy bàn giao ở quy mô nhóm, giúp con người tập trung vào thiết kế và nghiệm thu.
- **Cách tăng tốc thay đổi nhỏ**: Chuyển các chỉnh sửa rủi ro thấp (như câu chữ hay nhãn trường) sang quy trình **Lightweight** trong thuộc tính nhiệm vụ, và bật **No preview required** khi không cần xem trước giao diện trực tiếp (xem [Bản xem trước PR](../configure/pr-previews.md)).

### Dựng nền móng bằng Coding Agent cục bộ, rồi nghiệm thu trên Studio

Mỗi giai đoạn phát triển cần một sự cân bằng khác nhau giữa tốc độ phản hồi tức thì và mức độ quản trị:

- **Giai đoạn 0 → 1 dựng nền móng và khám phá mạnh**: Khung kiến trúc, bố cục trang cốt lõi và thử nghiệm nguyên mẫu cần lặp liên tục theo thời gian thực với Coding Agent cục bộ. Khi nền móng đã chạy ổn, đẩy mã lên kho và mở PR để Studio đảm nhận kiểm tra tự động, review độc lập và nghiệm thu trên bản xem trước PR (xem [Mẫu nhiệm vụ nghiệm thu cho PR đã có sẵn](#mẫu-nhiệm-vụ-nghiệm-thu-cho-pr-đã-có-sẵn)).
- **Giai đoạn 1 → N phát triển liên tục và cộng tác nhóm**: Khi nền tảng đã ổn định, đưa toàn bộ tính năng hằng ngày, sửa lỗi và công việc song song của nhóm vào vòng lặp **My Sessions → My Tasks → Nghiệm thu bản xem trước** trên Studio. Bạn cũng có thể kết nối Coding Agent cục bộ qua `nb-studio` để tra cứu và tạo nhiệm vụ (xem [Dùng Coding Agent cục bộ](../join/local-agent.md)).

### Tách yêu cầu lớn theo các lát cắt nghiệp vụ nghiệm thu độc lập

Tránh dồn cả một phân hệ vào một nhiệm vụ khổng lồ (PR quá lớn, review trả lại nhiều lần, bản xem trước khó đối chiếu từng mục) cũng như tránh tách máy móc theo tầng kỹ thuật ("Nhiệm vụ 1 backend, Nhiệm vụ 2 frontend", khiến nhiệm vụ 1 không thể kiểm chứng trọn vẹn trên bản xem trước còn nhiệm vụ 2 phải chờ).

- **Tách theo vòng khép kín dọc có thể kiểm chứng độc lập**: Mỗi nhiệm vụ nên hoàn thiện một lát cắt nhỏ nhưng trọn vẹn để có thể trình diễn và nghiệm thu riêng trên bản xem trước trực tiếp.
- **Nối thứ tự bằng phụ thuộc tiên quyết, chỉ chạy song song khi không chồng tệp**: Với các phần có thứ tự bắt buộc, cấu hình **phụ thuộc tiên quyết** trong thuộc tính nhiệm vụ (xem [Tạo yêu cầu](../use/raise-a-request.md)), và chỉ chạy song song các nhiệm vụ sửa những nhóm tệp tách biệt.

### Nhờ Agent phân loại và xử lý hàng loạt nhiệm vụ lặt vặt

Sau một lượt kiểm thử thường phát sinh nhiều mục nhỏ lẻ (sửa chữ, chỉnh căn lề, thêm bộ lọc). Thay vì tự nhập biểu mẫu và theo dõi từng mục một, hãy đưa toàn bộ danh sách cho Agent trong **My Sessions** (hoặc Coding Agent cục bộ đã nối `nb-studio`):

- **Gộp các sửa đổi nhỏ cùng trang hoặc cùng phân hệ vào một nhiệm vụ**: Tránh mở đồng thời nhiều PR đụng cùng nhóm tệp gây xung đột merge liên tục và nhân nhiều lần thời gian review cũng như dựng bản xem trước.
- **Tách hàng loạt các mục độc lập để chạy song song**: Để Agent soạn mô tả cùng tiêu chí nghiệm thu và tạo nhiều nhiệm vụ trong một lượt, kết hợp quy trình **Lightweight** cho chỉnh sửa rủi ro thấp; sau đó nhờ Agent ngay trong **My Sessions** tổng hợp tiến độ và các mục chờ nghiệm thu từ danh sách nhiệm vụ liên kết.

### Khi nhiệm vụ bị chặn, quay về My Sessions hỏi Agent cách xử lý

Khi nhiệm vụ chuyển sang **Blocked** kèm thẻ **Needs you** mà bạn chưa chắc về tác động nghiệp vụ, lựa chọn kỹ thuật hay nguyên nhân lỗi, đừng hỏi ngược lại ngay trong luồng bình luận nhiệm vụ — mỗi lượt hỏi đáp trong nhiệm vụ đều kích hoạt lại vòng điều phối và kéo dài thời gian chờ.

- **Trao đổi kèm đủ ngữ cảnh nhiệm vụ**: Nhấp **Ask Agent** ở góc trên bên phải trang nhiệm vụ (tự động nạp ngữ cảnh nhiệm vụ hiện tại; xem [Theo dõi tiến độ](../use/follow-progress.md)), hoặc nhập `#<mã-nhiệm-vụ>` trong phiên chủ đề gốc để kéo nhiệm vụ bị chặn vào trao đổi.
- **Chốt trước, ra chỉ thị sau**: Nhờ Agent trong phiên đọc mã nguồn và nhật ký chạy, giải thích điểm nghẽn và so sánh ưu nhược điểm các phương án; sau khi bạn chốt, hãy gửi lại quyết định rõ ràng vào nhiệm vụ bị chặn.

### Lưu quy tắc dài hạn vào Skills, Kho tri thức và Bộ nhớ dự án

Lặp đi lặp lại cùng một bộ quy chuẩn và ràng buộc nghiệp vụ trong mọi mô tả nhiệm vụ vừa tốn công vừa dễ bỏ sót. Hãy lưu quy tắc tái sử dụng đúng chỗ để các nhiệm vụ sau tự động kế thừa:

- **Quy chuẩn lập trình, giao diện và review**: Lưu thành [Skills](../project/skills.md) và gắn làm kỹ năng thường trực của dự án để không phải nhắc lại trong từng nhiệm vụ.
- **Chính sách nghiệp vụ và tài liệu tham chiếu dài hạn**: Duy trì trong [Kho tri thức](../project/knowledge-base.md) để thành viên và Agent cùng tra cứu theo phân quyền rõ ràng.
- **Ràng buộc chi tiết và lưu ý chốt trong quá trình phát triển, nghiệm thu**: Lưu vào [Bộ nhớ dự án](../project/project-memory.md) đi kèm PR để giữ nguyên ngữ cảnh dù đổi người phụ trách hay đổi model, đồng thời dọn định kỳ các mục đã cũ.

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
      <tr>
        <td>Quyết định khi bị chặn</td>
        <td class="sbp-bad"><span class="sbp-mark-bad">✕</span>"Đoạn này đang bị chặn — giữa Phương án A và Phương án B, cách nào ít ảnh hưởng tới API hiện tại hơn? Mình cũng chưa chắc."</td>
        <td class="sbp-good"><span class="sbp-mark-good">✓</span>Đánh giá phương án trước trong <strong>My Sessions</strong>, rồi trả lời quyết định: "Chọn Phương án A: giữ nguyên các trường API cũ để tương thích ngược, đặt trường mới là tùy chọn và bổ sung unit test."</td>
      </tr>
    </tbody>
  </table>
</div>

## Mẫu mô tả nhiệm vụ dùng lại ngay

### Mẫu nhiệm vụ phát triển thông thường

Sau khi hoàn tất thiết kế không còn điểm mở trong **My Sessions**, hãy dùng mẫu này để bảo đảm đủ ngữ cảnh và giúp bước tự kiểm tra ở Chốt 1 có tiêu chí rõ ràng.

```markdown title="Mẫu nhiệm vụ phát triển thông thường (Markdown)"
## Bối cảnh và mục tiêu
- Vấn đề cần giải quyết và kết quả mong đợi (một câu nêu rõ giá trị cốt lõi)

## Kế hoạch triển khai (đã chốt, không còn mục mở)
- Trang / phân hệ / API / bảng dữ liệu chịu ảnh hưởng: liệt kê rõ ràng (thành viên nghiệp vụ có thể nhờ Agent trong phiên đối chiếu mã nguồn để bổ sung)
- Quy tắc nghiệp vụ cốt lõi và logic tương tác (chốt hoàn toàn, không còn TBD):
  1. Quy tắc 1 (trường chính, chuyển trạng thái, phân quyền)
  2. Quy tắc 2 (thông báo kiểm tra hợp lệ, trạng thái rỗng, trường hợp biên)

## Ngoài phạm vi (Out of Scope)
- Liệt kê rõ những gì không thay đổi để tránh lan man phạm vi

## Nguyên mẫu gọn nhẹ (tùy chọn, khi có thay đổi giao diện)
- Đính kèm nguyên mẫu một trang ngắn gọn tuân thủ quy ước frontend của dự án (với ứng dụng NocoBase: thành phần shadcn/ui và token ngữ nghĩa)
- Không đính kèm PRD đồ sộ, tệp nén ZIP hay liên kết bên ngoài bị giới hạn quyền

## Tiêu chí nghiệm thu (tự kiểm tra trong nhiệm vụ + xác nhận bản xem trước)
1. [Hành vi] Hành vi cụ thể, kiểm chứng được và kết quả mong đợi
2. [UI / quy ước] (Khi có thay đổi giao diện) Tuân thủ quy ước frontend của dự án ở các chủ đề và màn hình hẹp
3. [Trường hợp biên / phân quyền] Dữ liệu không hợp lệ và truy cập trái phép được xử lý đúng đặc tả
4. [Bàn giao] Tất cả kiểm tra bắt buộc đều đạt và môi trường xem trước xác nhận được toàn bộ mục trên
```

### Mẫu nhiệm vụ nghiệm thu cho PR đã có sẵn

Sau khi hoàn tất phần nền móng hoặc tính năng tại máy bằng Coding Agent cục bộ và đẩy PR lên, hãy tạo nhiệm vụ nghiệm thu theo cấu trúc sau và gắn PR đó vào nhiệm vụ để Agent **chạy kiểm tra, review độc lập chéo model, xác nhận bản xem trước và sửa lỗi ngay trên nhánh PR hiện có mà không mở PR trùng lặp**:

```markdown title="Mẫu nhiệm vụ nghiệm thu cho PR đã có sẵn (Markdown)"
## PR hiện có và bối cảnh thay đổi
- Kho mã nguồn và PR đích: <tên-kho> #<số-PR> (nhánh: <nhánh-nguồn> -> <nhánh-đích>)
- Chỉ thị thực thi: Phần triển khai cơ bản đã được đẩy lên PR này; thực hiện kiểm tra, review độc lập chéo model và sửa lỗi trực tiếp trên nhánh PR hiện tại — không tạo nhánh mới hay triển khai lại từ đầu
- Mục tiêu: Một câu nêu rõ vấn đề PR này giải quyết và giá trị nghiệp vụ

## Phạm vi thay đổi và điều kiện kiểm chứng
- Trang / phân hệ / API / bảng dữ liệu chịu ảnh hưởng: liệt kê các khu vực thay đổi chính
- Điều kiện và lối vào kiểm thử: biến môi trường hoặc dữ liệu mẫu cần có, trang/menu bắt đầu nghiệm thu và các tài khoản vai trò kiểm thử
- Đã kiểm chứng cục bộ: ví dụ unit test và luồng giao diện cơ bản tại máy
- Trọng tâm cần Studio xác nhận: ví dụ phân quyền đa vai trò, dữ liệu biên và kiểm thử trên bản xem trước PR trực tiếp

## Yêu cầu review và sửa lỗi
- Trọng tâm review chéo model: tính nhất quán của quy tắc nghiệp vụ, rủi ro leo thang quyền, tương thích dữ liệu và hồi quy, quy ước mã nguồn và giao diện của dự án
- Xử lý lỗi phát hiện: Nếu kiểm tra bắt buộc thất bại hoặc review phát hiện vấn đề chặn, sửa và đẩy cập nhật trực tiếp lên nhánh PR này cho tới khi mọi kiểm tra đạt và bản xem trước phản ánh commit mới nhất
- Ngoài phạm vi (Out of Scope): Liệt kê rõ những phần không chỉnh sửa thêm trong PR này để tránh phình phạm vi

## Tiêu chí nghiệm thu (tự kiểm tra trong nhiệm vụ + xác nhận bản xem trước)
1. [Hành vi] Các luồng nghiệp vụ cốt lõi và kết quả mong đợi cần xác nhận từng mục
2. [Phân quyền / biên] Kiểm thử bằng vai trò nghiệp vụ thực tế (không chỉ quản trị viên) về menu, phạm vi dữ liệu và chặn thao tác trái phép
3. [UI / quy ước] (Khi có thay đổi giao diện) Tuân thủ quy ước frontend của dự án ở các chủ đề và màn hình hẹp
4. [Bàn giao] Tất cả kiểm tra bắt buộc đều đạt, review độc lập không còn mục chặn, bản xem trước PR truy cập được kèm báo cáo bàn giao và bằng chứng kiểm chứng
```
