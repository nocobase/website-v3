---
title: "Mô hình dữ liệu"
description: "Các bảng, trường và giá trị trong NocoCRM, cách các bản ghi liên kết với nhau, cùng hướng dẫn thêm trường, thay đổi lựa chọn và thêm bảng mới."
---

Trang này mô tả các bảng, trường dữ liệu, mối quan hệ giữa các bản ghi trong NocoCRM và cách thay đổi mô hình dữ liệu. Định nghĩa trường đầy đủ nằm tại `server/providers/crm/schema.ts` trong kho mã nguồn.

## Quy ước chung

- **Bảng dữ liệu**: mỗi đối tượng trong sáu đối tượng nghiệp vụ có một bảng riêng: `crmLeads`, `crmCompanies`, `crmContacts`, `crmOpportunities`, `crmTasks`, `crmApprovals`.
- **Quan hệ**: các bản ghi tham chiếu lẫn nhau thông qua trường ID. Cơ sở dữ liệu không dùng ràng buộc khóa ngoại; `CrmService` đảm bảo tính toàn vẹn của các mối quan hệ này.
- **Định nghĩa trường**: nằm trong `schema.ts`. Biểu mẫu, danh sách, cơ chế kiểm tra hợp lệ, tài liệu API và tính năng nhập/xuất dữ liệu đều được sinh ra từ đây.
- **Trường tùy chỉnh**: các trường quản trị viên thêm cho công ty và liên hệ ngay trên giao diện. Định nghĩa trường lưu tại dòng `customFields` trong bảng `crmSettings`, giá trị lưu dưới dạng JSON trong trường `customFields` của từng bản ghi và không cần migration; xem [Trường tùy chỉnh](custom-fields.md).
- **Lựa chọn**: cũng nằm trong `schema.ts` và không thể thêm hoặc xóa trên giao diện; tên hiển thị của chúng nằm trong `client/locales/crm/`. AI có bản sao tên riêng cho giai đoạn cơ hội, chủ đề phê duyệt, trạng thái phê duyệt và vai trò liên hệ trong cơ hội tại `server/locales/crm-ai/texts/`.
- **Cơ sở dữ liệu**: mặc định là SQLite; hỗ trợ cả PostgreSQL và MySQL. Tên bảng và tên cột trong cơ sở dữ liệu dùng dấu gạch dưới, ví dụ `crm_leads` và `owner_id`.

## Quan hệ giữa các bản ghi

| Bản ghi | Liên kết với | Các trường |
| --- | --- | --- |
| Liên hệ | Công ty | `companyId` |
| Cơ hội | Công ty, các liên hệ tham gia | `companyId`, `contacts` |
| Phê duyệt | Cơ hội | `opportunityId` |
| Tác vụ | Khách hàng tiềm năng, công ty, cơ hội | `leadId`, `companyId`, `opportunityId` |
| Khách hàng tiềm năng | Công ty, liên hệ và cơ hội được chuyển đổi thành | `convertedCompanyId`, `convertedContactId`, `convertedOpportunityId` |
| Dòng thời gian | Bất kỳ bản ghi nào | `entity`, `recordId` |

## Các đối tượng nghiệp vụ

### Khách hàng tiềm năng

Bảng khách hàng tiềm năng (`crmLeads`) lưu các giao dịch hoặc khách hàng tiềm năng chưa được xác nhận.

| Trường | Mô tả |
| --- | --- |
| `name`, `phone`, `email`, `linkedin`, `jobTitle`, `gender` | Họ tên, số điện thoại, email, LinkedIn, chức danh và giới tính của liên hệ |
| `company`, `website`, `industry`, `employees`, `annualRevenue`, `currency`, `country`, `state`, `city`, `address`, `companyDescription` | Tên công ty, website, ngành nghề, quy mô nhân sự, doanh thu hằng năm và đơn vị tiền tệ, quốc gia / khu vực, bang / tỉnh, thành phố, địa chỉ và phần giới thiệu |
| `message`, `attachments` | Tin nhắn gốc và tệp đính kèm |
| `source` | Nguồn |
| `status`, `invalidReason` | Trạng thái: `New`, `Working`, `Nurturing`, `Converted`, `Invalid`; bắt buộc nhập lý do không hợp lệ khi trạng thái là `Invalid` |
| `pooledAt` | Thời điểm khách hàng tiềm năng được chuyển vào kho khách hàng tiềm năng; khách hàng tiềm năng có `ownerId` trống sẽ nằm trong kho |
| `customFields` | Giá trị trường tùy chỉnh của cả công ty lẫn liên hệ, được chuyển tương ứng sang khi khách hàng tiềm năng được chuyển đổi |
| `convertedAt`, `convertedCompanyId`, `convertedContactId`, `convertedOpportunityId` | Thời điểm chuyển đổi, cùng ID của công ty, liên hệ và cơ hội đã được chuyển đổi thành |

### Công ty

Bảng công ty (`crmCompanies`) lưu các tổ chức hoặc doanh nghiệp mà bạn có quan hệ kinh doanh.

| Trường | Mô tả |
| --- | --- |
| `name`, `website`, `linkedin`, `industry`, `employees`, `annualRevenue`, `currency`, `country`, `state`, `city`, `address`, `description` | Tên công ty, website, LinkedIn, ngành nghề, quy mô nhân sự, doanh thu hằng năm và đơn vị tiền tệ, quốc gia / khu vực, bang / tỉnh, thành phố, địa chỉ và phần giới thiệu |
| `type` | Phân loại: `Direct customer`, `Partner`, `Reseller`, `Other` |
| `source` | Nguồn |
| `status`, `churnReason` | Trạng thái: `Prospect`, `Qualified`, `Customer`, `Inactive`, `Churned`; bắt buộc nhập lý do rời bỏ khi trạng thái là `Churned`. Công ty chuyển đổi từ khách hàng tiềm năng có trạng thái `Qualified`, và chuyển sang `Customer` khi có một cơ hội thắng |
| `attachments` | Tệp đính kèm |
| `customFields` | Giá trị của các trường tùy chỉnh |
| `signalsWatched`, `signalsCheckedAt` | Công ty có đang được theo dõi tín hiệu hay không và thời điểm kiểm tra gần nhất |

### Liên hệ

Bảng liên hệ (`crmContacts`) lưu thông tin cá nhân tại các công ty khách hàng.

| Trường | Mô tả |
| --- | --- |
| `name`, `phone`, `email`, `linkedin`, `jobTitle`, `gender` | Họ tên, số điện thoại, email, LinkedIn, chức danh và giới tính của liên hệ |
| `companyId`, `employed`, `primary` | Công ty, liên hệ có còn làm việc tại đó không và có phải là liên hệ chính của công ty hay không |
| `customFields` | Giá trị của các trường tùy chỉnh |
| `source` | Nguồn |

### Cơ hội

Bảng cơ hội (`crmOpportunities`) lưu các thương vụ đang triển khai hoặc đã khép lại, theo dõi toàn bộ quá trình từ lần tiếp xúc đầu tiên đến khi chốt.

| Trường | Mô tả |
| --- | --- |
| `name` | Tên cơ hội |
| `companyId` | Công ty |
| `contacts` | Các liên hệ tại công ty cùng vai trò của họ trong quá trình ra quyết định của cơ hội này: `Decision maker`, `Champion`, `Evaluator`, `Influencer`, `End user`, `Blocker`, `Other` |
| `description`, `attachments` | Mô tả và tệp đính kèm |
| `stage`, `lostReason`, `pauseReason`, `resumeAt`, `closedAt` | Giai đoạn: `Initial contact`, `Qualification`, `Validation`, `Proposal`, `Negotiation`, `Contract`, `Won`, `Lost`, `Paused`. Bắt buộc nhập lý do thất bại khi giai đoạn là `Lost`; bắt buộc nhập lý do tạm dừng khi ở giai đoạn `Paused` và có thể chỉ định ngày tiếp tục lại. Ngày đóng được ghi lại khi giai đoạn chuyển sang `Won` hoặc `Lost` |
| `amount`, `currency`, `expectedCloseAt` | Giá trị, đơn vị tiền tệ và ngày dự kiến đóng; đơn vị tiền tệ mặc định lấy theo cài đặt hệ thống |
| `source` | Nguồn |
| `businessType` | Loại hình kinh doanh: `New business`, `Expansion`, `Cross-sell`, `Renewal`, `Tender`, `Other` |

### Tác vụ

Bảng tác vụ (`crmTasks`) lưu các đầu việc cần làm.

| Trường | Mô tả |
| --- | --- |
| `name` | Tiêu đề tác vụ |
| `status` | Trạng thái: `Not done`, `Completed`, `Cancelled` |
| `dueAt`, `completedAt` | Hạn hoàn thành và thời điểm hoàn thành |
| `leadId`, `companyId`, `opportunityId` | Khách hàng tiềm năng, công ty và cơ hội liên quan |
| `internalParticipants` | Đồng nghiệp cùng tham gia |
| `description`, `result`, `attachments` | Mô tả, kết quả và tệp đính kèm |

### Phê duyệt

Bảng phê duyệt (`crmApprovals`) lưu các yêu cầu phê duyệt gắn với một cơ hội.

| Trường | Mô tả |
| --- | --- |
| `name` | Tiêu đề phê duyệt |
| `opportunityId` | Cơ hội |
| `topic`, `description`, `attachments` | Chủ đề, nội dung yêu cầu và tệp đính kèm; các chủ đề gồm: `Discount`, `Payment terms`, `Contract terms`, `Commitment`, `Other` |
| `approverId` | Người đã ra quyết định; để trống khi yêu cầu đang chờ duyệt — lúc này các tác vụ chờ của plugin Approvals sẽ cho biết yêu cầu đang chờ ai |
| `status` | Trạng thái: `Draft`, `Pending approval`, `Approved`, `Rejected`, `Withdrawn` |
| `decisionComment`, `submittedAt`, `decidedAt`, `statusChangedAt` | Ghi chú quyết định, thời điểm gửi, thời điểm ra quyết định và thời điểm thay đổi trạng thái gần nhất |
| `lifecycleVersion`, `lifecycleDefinition` | Phiên bản quy trình còn lại từ các bản phát hành trước; hiện không còn sử dụng |

<span id="common-fields"></span>
### Các trường dùng chung

Cả sáu đối tượng đều có các trường sau (không lặp lại trong các bảng ở trên). Mỗi đối tượng cũng đều có trường `name`, nhưng ý nghĩa khác nhau tùy đối tượng và đã được mô tả trong từng bảng.

| Trường | Mô tả |
| --- | --- |
| `id` | Khóa chính: chuỗi UUID dài 36 ký tự, không phải số tự tăng |
| `ownerId` | Người phụ trách; chỉ khách hàng tiềm năng mới được phép để trống |
| `createdById`, `createdAt`, `updatedAt` | Người tạo, thời điểm tạo và thời điểm cập nhật |

### Các lựa chọn dùng chung

- **Nguồn** (khách hàng tiềm năng, công ty, liên hệ, cơ hội): `Website`, `Marketing`, `Exhibition`, `Search engine`, `AI`, `Customer referral`, `Employee referral`, `Partner`, `Outbound`, `Other`.
- **Quy mô nhân sự**: `1-10`, `11-50`, `51-200`, `201-500`, `501-1000`, `1001-5000`, `5000+`.
- **Ngành nghề**: 23 lựa chọn.
- **Đơn vị tiền tệ**: `USD`, `CNY`, `EUR`, `GBP`, `JPY`, `HKD`, `SGD`, `AUD`, `CAD`.

## Các bảng khác

Ngoài sáu đối tượng nghiệp vụ, NocoCRM còn có các bảng dưới đây. Tên của chúng đều bắt đầu bằng `crm`, lưu trữ dòng thời gian, tệp đính kèm, cài đặt, kế hoạch thay đổi của agent, tín hiệu công ty, WhatsApp và các dữ liệu khác. Dữ liệu về người dùng, phân quyền, email, tác vụ định kỳ và bản thân các agent do các plugin của NocoBase lưu trữ và quản lý nên không nằm trong bảng này.

| Bảng | Nội dung |
| --- | --- |
| `crmHistory` | Dòng thời gian: lịch sử thay đổi trường, bình luận và phản hồi, thẻ đề xuất của AI cùng trạng thái, chuỗi email, hội thoại WhatsApp, tín hiệu công ty |
| `crmFiles`, `crmFileUploads` | Thông tin tệp đính kèm và người tải lên. Plugin File của NocoBase lưu nội dung tệp trên ổ lưu trữ; các bản ghi tham chiếu tệp theo ID trong `attachments`, và những tệp không được bản ghi nào tham chiếu trong 7 ngày sẽ được dọn dẹp vào sáng sớm mỗi ngày |
| `crmSettings` | Cài đặt lưu theo từng dòng khóa-giá trị: dòng `business` chứa cài đặt nghiệp vụ và hướng dẫn nghiệp vụ, dòng `customFields` chứa định nghĩa trường tùy chỉnh; các dòng khác lưu công tắc agent, model và chỉ dẫn của agent chạy nền, WhatsApp app secret, v.v. |
| `crmUserPreferences` | Ngôn ngữ giao diện mà từng người dùng sử dụng gần nhất trong NocoCRM, được ghi nhận tự động khi họ mở trang; hệ thống dùng giá trị này khi xử lý bản ghi thay cho người đó lúc họ vắng mặt |
| `crmPlans`, `crmPlanRows` | Các kế hoạch thay đổi do agent đề xuất để con người xác nhận, cùng từng bước bên trong kế hoạch |
| `crmAiWatches` | Các yêu cầu theo dõi, đề xuất phê duyệt hoặc chuẩn bị tác vụ được kích hoạt từ một cuộc hội thoại sẽ được ghi lại tại đây cho tới khi hoàn tất; sau đó kết quả được gửi trả về cuộc hội thoại đó và dòng này sẽ bị xóa |
| `crmSignals`, `crmSignalChecks` | Các tín hiệu do agent Company signals phát hiện (`Funding`, `Hiring`, `Executives`, `Major news`, `Risk`) và lịch sử của mỗi lần kiểm tra |
| `crmWa*` | Số điện thoại WhatsApp, danh bạ và định danh WhatsApp của họ, cuộc hội thoại, tin nhắn và các webhook đã nhận |

## Cách email và WhatsApp liên kết với bản ghi

- **Email**: bản thân thư được lưu trong các bảng của plugin Mail và không trỏ trực tiếp tới bản ghi NocoCRM. Mỗi phút một lần, NocoCRM đọc hộp thư của từng thành viên và ghi một mục `mail` cho mỗi chuỗi thư vào dòng thời gian của các bản ghi liên quan: khách hàng tiềm năng chưa chuyển đổi và liên hệ được khớp theo địa chỉ email, còn công ty khớp theo tên miền website. Khi một liên hệ khớp, chuỗi thư cũng xuất hiện trên công ty của liên hệ đó và các cơ hội mà họ tham gia. Email gửi trực tiếp từ một bản ghi cũng được ghi nhận như một tác vụ đã hoàn thành.
- **WhatsApp**: mỗi liên hệ WhatsApp gắn với một khách hàng tiềm năng hoặc liên hệ thông qua `leadId` hoặc `contactId`, và tự động chuyển sang liên hệ mới khi chuyển đổi; mỗi cuộc hội thoại ghi một mục `whatsapp` vào dòng thời gian.

<span id="changing-the-data-model"></span>
## Thay đổi mô hình dữ liệu

Mọi thay đổi đối với mô hình dữ liệu đều bắt đầu bằng một tệp migration cơ sở dữ liệu theo các quy tắc sau:

- **Migration là bất biến**: một migration đã được hợp nhất thuộc về lịch sử; mọi chỉnh sửa sau đó đều phải tạo bằng một migration mới. Mỗi migration phải độc lập hoàn chỉnh, khai báo rõ từng trường, chỉ mục và phần `down` tương ứng; giá trị `name` được export phải khớp với tên tệp. Migration được viết thủ công, không có lệnh tự sinh.
- **Chạy migration**: chạy `pnpm nocobase db apply` hoặc khởi động lại `pnpm dev`. Khi migration chưa được hợp nhất, bạn có thể chạy lại nó bằng `pnpm nocobase db redo`.
- **Không chỉnh sửa các tệp tự sinh**: thư mục `database/main/collections/` được sinh ra từ các migration.
- **Kiểm thử**: kiểm thử cả `up` lẫn `down` của migration trên cơ sở dữ liệu thật; xem `tests/logic/ai-watches-migration.test.ts`.

Để tìm hiểu cách viết migration, xem [Tạo bảng và khởi tạo dữ liệu](../../core/developing-apps/data-models-and-migrations.md).

<span id="add-a-field"></span>
### Thêm một trường

Để thêm trường cho công ty hoặc liên hệ, trước tiên hãy xem [trường tùy chỉnh](custom-fields.md) đã đủ đáp ứng chưa vì cách đó không cần sửa code. Khi trường cần đưa vào mã nguồn, hãy lấy ví dụ thêm trường "Số hợp đồng" `contractNo` cho cơ hội:

1. **Viết migration**: tạo tệp mới trong `database/main/migrations/` theo đúng định dạng đặt tên hiện có, ví dụ `202612010001_crm_opportunity_contract_no.ts`. Trong `up`, thêm trường bằng `builder.alterCollection('crmOpportunities', ...)`; trong `down`, gỡ trường đó ra. Sau đó chạy migration.
2. **Thêm định nghĩa trường**: thêm trường vào `definitions.opportunities.fields` trong `server/providers/crm/schema.ts` kèm kiểu dữ liệu, trạng thái bắt buộc và các lựa chọn; để hiển thị trên danh sách, thêm trường đó vào `columns`. Sau bước này, kiểm tra hợp lệ phía máy chủ, tài liệu API, biểu mẫu tạo/sửa, cột danh sách và nhập/xuất dữ liệu đều tự động hỗ trợ trường mới.
3. **Quy tắc nghiệp vụ** (tùy chọn): logic kiểm tra hợp lệ chéo giữa nhiều trường đặt trong nhánh xử lý cơ hội của `CrmService.save`. Ném ra một `CrmError` kèm mã lỗi và thêm thông báo lỗi vào chuỗi giao diện.
4. **Trang chi tiết**: phần chi tiết trên trang bản ghi được bố cục thủ công. Thêm trường vào nhóm thông tin chi tiết của cơ hội trong `client/pages/crm-entity-detail.tsx`; biểu tượng của các trường nằm trong `client/components/crm/field-icons.tsx`.
5. **Chuỗi hiển thị**: thêm `contractNo: ['Contract no.', '合同编号']` vào `fields` trong `client/locales/crm/index.ts`, sau đó thêm mục tương ứng vào từng tệp trong 10 tệp ngôn ngữ còn lại.
6. **AI** (tùy chọn): tính năng thu thập từ biểu mẫu và theo dõi cơ hội chỉ điền các trường nằm trong danh sách cố định. Để AI nhận diện hoặc cập nhật trường này, hãy thêm nó vào danh sách trường trong `opportunity-capture.ts` và `opportunity-evaluation.ts`. Tương tự, quá trình chuyển đổi khách hàng tiềm năng chỉ sao chép các trường có trong danh sách; xem `conversion.ts`.
7. **Kiểm thử**: với API, xem `tests/logic/crm/records.test.ts`; với biểu mẫu và trang chi tiết, xem `tests/components/crm-form.test.tsx`.

Không cần chỉnh sửa phân quyền: quyền của các vai trò bán hàng trên cơ hội bao phủ toàn bộ trường, nên trường mới sẽ tự động được bao gồm.

### Thay đổi lựa chọn

Các lựa chọn như nguồn, giai đoạn, trạng thái và phân loại đều nằm trong `schema.ts` và không cần migration. Để thêm hoặc xóa một lựa chọn, hãy đồng thời cập nhật danh sách lựa chọn trong định nghĩa trường, `defaultSettings.options` và tên lựa chọn trong cả 12 tệp ngôn ngữ. Đối với giai đoạn cơ hội, chủ đề phê duyệt hoặc trạng thái phê duyệt, hãy cập nhật thêm các tên mà AI sử dụng (`stageNames`, `topicNames`, `statusNames`) trong cả 12 tệp thuộc `server/locales/crm-ai/texts/`. Giá trị cũ trong các bản ghi hiện có không tự động thay đổi; hãy xử lý những bản ghi đó trước khi xóa một lựa chọn.

Vai trò liên hệ trong cơ hội là trường hợp ngoại lệ: các giá trị này không nằm trong `schema.ts` mà được khai báo riêng trong phần kiểm tra hợp lệ phía máy chủ, biểu mẫu, trang chi tiết và prompt của AI, với tên AI dùng là `roleNames`. Khi cần thay đổi, chúng tôi khuyến nghị giao việc này cho coding agent để đảm bảo tìm đủ mọi vị trí đang sử dụng.

### Thêm một bảng

Trước tiên, hãy xác định bản chất của bảng:

**Bảng chỉ lưu dữ liệu cho một tính năng riêng**, như bảng tín hiệu công ty (`crmSignals`) hoặc danh sách tác vụ AI mà cuộc hội thoại đang chờ (`crmAiWatches`):

1. Viết migration tạo bảng bằng `builder.createCollection('crm<Name>', ...)`; tên bảng bắt đầu bằng `crm`.
2. Viết dịch vụ trong `server/providers/crm/` để đọc và ghi bảng đó.
3. Nếu trang giao diện cần dữ liệu này, thêm API trong `server/routes/`, đăng ký trong `server/routes/crm.ts` và thêm đường dẫn vào `server/routes/crm-paths.ts` để bước kiểm tra đăng nhập bao phủ nó.

**Bảng đại diện cho một loại đối tượng nghiệp vụ mới** cần trang danh sách, trang chi tiết, phân quyền và nhập/xuất dữ liệu tương tự khách hàng tiềm năng hay cơ hội. Đây là thay đổi lớn hơn:

1. Viết migration tạo bảng có đầy đủ [các trường dùng chung](#common-fields).
2. Thêm đối tượng đó vào kiểu `Entity` và `definitions` trong `schema.ts`. API, tài liệu API, biểu mẫu, danh sách, nhập/xuất dữ liệu và tài nguyên phân quyền đều được sinh ra từ đây.
3. Thêm tên tiếng Anh và tham số đường dẫn của đối tượng vào `objectNames` trong `server/routes/schemas/records.ts`.
4. Thêm đối tượng và biểu tượng của nó vào danh sách trang bản ghi trong `client/routes.ts`; phần chi tiết trên trang chi tiết của nó được bố cục thủ công trong `client/pages/crm-entity-detail.tsx`.
5. Đối tượng sẽ tự động xuất hiện trong danh sách đối tượng của trang thiết lập vai trò. Đưa các trang của nó vào `crmPages` trong `server/providers/crm/resources.ts`; trên hệ thống đang vận hành, quản trị viên cần cấp quyền bổ sung trong **System settings › Roles & permissions**.
6. Thêm tên đối tượng, các trường và lựa chọn vào đủ 12 tệp ngôn ngữ.

Tìm kiếm toàn cục, dòng thời gian, Sales Expert, To decide và nhiều tính năng khác cũng đang lưu danh sách sáu đối tượng cố định. Chúng tôi khuyến nghị giao việc này cho coding agent và yêu cầu agent lấy một đối tượng có sẵn (chẳng hạn phê duyệt) làm mẫu để rà soát mọi nơi cần bổ sung.
