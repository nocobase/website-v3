---
title: "Mô hình dữ liệu"
description: "Các bảng dữ liệu của NocoITAM, các trường và giá trị chính, cách các bản ghi liên kết với nhau và cách thêm trường hoặc bảng mới."
---

Trang này mô tả các bảng và trường dữ liệu chính của NocoITAM cùng cách thay đổi mô hình dữ liệu. Các bảng được định nghĩa qua các migration trong `database/main/migrations/`; tệp `server/providers/itam/collections.ts` liệt kê các trường và thao tác của từng bảng dưới góc nhìn của hệ thống phân quyền.

Các quy ước chung:

- **Khóa chính**: `id` là chuỗi ký tự. Bản ghi tạo trong quá trình vận hành dùng UUID; bản ghi trong dữ liệu seed dùng mã dễ đọc như `cat-laptop` và `loc-hq`.
- **Quan hệ**: các bản ghi liên kết với nhau thông qua các trường ID như `modelId` và `locationId`. Cơ sở dữ liệu không đặt ràng buộc khóa ngoại (foreign key); tầng dịch vụ đảm bảo tính toàn vẹn của các mối liên kết.
- **Trường dùng chung**: hầu hết các bảng có `createdById`, `createdAt` và `updatedAt`; thiết bị, tồn kho, bản quyền phần mềm và các chứng từ nghiệp vụ còn có trường người phụ trách `ownerId`.
- **Trạng thái**: trạng thái của thiết bị, đơn mua hàng, sửa chữa, đợt kiểm kê và thanh lý chỉ thay đổi thông qua các bước chuyển trạng thái vòng đời (lifecycle transitions). Các bước chuyển này được định nghĩa trong `server/lifecycles/` và mọi lần chuyển đều được ghi nhận lại.
- **Trường mở rộng**: trường `fieldTemplate` của danh mục định nghĩa các trường mở rộng cho loại tài sản đó, và giá trị của chúng được lưu trong `attributes` của thiết bị, tồn kho và bản quyền phần mềm; trường `attributes` của mẫu thiết bị đóng vai trò giá trị mặc định cho thiết bị mới.
- **Trường chi phí**: giá mua, giá trị còn lại và các trường tương tự chỉ được trả về cho những vai trò có quyền xem; chúng được đánh dấu là trường chi phí trong các bảng bên dưới.
- **Cơ sở dữ liệu**: mặc định dùng SQLite (`storage/itam.sqlite`); hỗ trợ thêm PostgreSQL và MySQL.

## Các bảng dữ liệu

**Dữ liệu danh mục**

| Bảng | Nội dung | Các trường chính |
| --- | --- | --- |
| `categories` | Danh mục dạng cây | `parentId`; `appliesTo` — loại tài sản: `device` thiết bị, `accessory` phụ kiện, `consumable` vật tư tiêu hao, `component` linh kiện, `entitlement` bản quyền phần mềm; `requiresSerial`, `assignableToPerson`; chu kỳ khấu hao, bảo hành, thay mới và kiểm kê; `fieldTemplate` (các trường mở rộng) |
| `models` | Mẫu thiết bị | `categoryId`, `manufacturerId`, `code`, `specification`, hình ảnh, `warrantyMonths`, `releaseDate`, `eolDate`, `eosDate`, `attributes` |
| `softwareProducts` | Sản phẩm phần mềm | `manufacturerId`, `categoryId`, `deliveryMethod`, `website` |
| `manufacturers` | Nhà sản xuất | `website`, `supportUrl`, `supportPhone`, `supportEmail` |
| `vendors` | Nhà cung cấp | `types`, người liên hệ, số điện thoại, email, địa chỉ, website |
| `locations` | Địa điểm dạng cây | `parentId`, `type`, `address` |
| `departments` | Phòng ban dạng cây | `parentId`, `managerId`, `positions` (danh sách vị trí công việc) |
| `onboardingKits` | Bộ thiết bị nhận việc | `departmentId`, `position`, `items` (mẫu thiết bị, danh mục hoặc sản phẩm phần mềm kèm số lượng) |
| `people` | Nhân sự | `employeeNo`, `email`, `departmentId`, `position`, `locationId` (địa điểm làm việc), `userId` (tài khoản người dùng liên kết), `employmentStatus`: `pending` sắp nhận việc, `active` đang làm việc, `left` đã nghỉ việc; `hireDate`, `leaveDate`, `onboardingOwnerId` (người phụ trách chuẩn bị nhận việc) |

**Tài sản**

| Bảng | Nội dung | Các trường chính |
| --- | --- | --- |
| `devices` | Thiết bị, mỗi chiếc một bản ghi | `deviceNo`, `serialNo`, `modelId` (cùng `categoryId` và `manufacturerId` lấy từ mẫu thiết bị); `status`: `inStock` tồn kho, `inUse` đang sử dụng, `onLoan` đang cho mượn, `inRepair` đang sửa chữa, `retired` đã ngừng sử dụng, `pendingDisposal` chờ thanh lý, `disposed` đã thanh lý, `lost` bị mất; `ownership`: `owned` thuộc sở hữu, `leased` đi thuê, `borrowed` đi mượn, `byod` thiết bị cá nhân của nhân viên; `assigneeType` và `assigneeId` (gán cho nhân sự, địa điểm hoặc thiết bị); hạn giữ chỗ và hạn mượn; `locationId`, `departmentId`, `vendorId`, `purchaseOrderId`; `warrantyEndDate`, `plannedReplacementDate`, `lastAuditedAt`; các trường chi phí `purchasePrice`, `bookValue`, `depreciatedAmount` |
| `stockItems` | Phụ kiện, vật tư tiêu hao và linh kiện, mỗi lô một bản ghi | `kind`: `accessory`, `consumable`, `component`; `categoryId`, `modelId`, `locationId`; `totalQuantity`, `usedQuantity`, `minimumQuantity` (mức tồn kho tối thiểu) |
| `stockHoldings`, `stockMovements` | Đối tượng đang nắm giữ vật tư tồn kho và toàn bộ lịch sử nhập, xuất cấp, thu hồi và điều chỉnh | `holderType`, `holderId`, `quantity`; `type` và nguồn gốc của biến động |
| `entitlements` | Bản quyền phần mềm; bản quyền vĩnh viễn và gói thuê bao dùng chung một bảng | `kind`: `perpetual` vĩnh viễn, `subscription` thuê bao; `softwareProductId`; `licensingModel`: `perUser` theo người dùng, `perDevice` theo thiết bị, `site` toàn tổ chức, `free` miễn phí; `seatCount`, `assignedCount`, `complianceStatus`: `compliant` tuân thủ, `overAllocated` cấp vượt mức, `idle` nhàn rỗi; `productKey` (cần quyền riêng để xem); `startDate`, `expiryDate`, `maintenanceExpiryDate`; với thuê bao có thêm `billingModel`, `billingCycle`, `autoRenew`; các trường chi phí `unitPrice`, `annualCost` |
| `entitlementSeats` | Phân bổ suất bản quyền | `entitlementId`, `holderType` (nhân sự hoặc thiết bị), `holderId`, `account`, thời điểm cấp phát và thu hồi |

**Chứng từ nghiệp vụ**

| Bảng | Nội dung | Các trường chính |
| --- | --- | --- |
| `purchaseOrders` | Đơn mua hàng | `orderNo`, `reason`, `ownerId` (người phụ trách), `departmentId`, `vendorId`, `neededBy`, `expectedAt`; `status`: `draft` nháp, `pendingApproval` chờ duyệt, `approved` đã duyệt, `rejected` bị từ chối, `ordered` đã đặt hàng, `partiallyReceived` nhận một phần, `completed` hoàn tất, `cancelled` đã hủy; trường chi phí `estimatedTotal` |
| `purchaseOrderLines`, `purchaseReceipts` | Hạng mục mua hàng và từng đợt nhận hàng | Với hạng mục: `itemType`, `modelId` hoặc `softwareProductId`, `quantity`, `receivedQuantity`, trường chi phí `unitPrice`; với đợt nhận hàng: các thiết bị, vật tư tồn kho hoặc bản quyền phần mềm được tạo ra |
| `approvals` | Phê duyệt đơn mua hàng và thanh lý. Plugin Approvals thực thi luồng duyệt và từng kết quả cũng được ghi vào bảng này | `subjectType`, `subjectId`, `amount`, `approverIds`, `status`: `pending`, `approved`, `rejected`, `withdrawn`; `comment` |
| `repairs` | Sửa chữa | `repairNo`, `deviceId`, `method`, `vendorId`, `faultCategory`, `faultDescription`, `result`: `inProgress`, `repaired`, `unrepairable`, `replaced`, `cancelled`, `scrapped`; báo giá và gợi ý nên sửa hay thay mới; các trường chi phí `cost`, `quoteAmount` |
| `auditTasks`, `auditItems` | Đợt kiểm kê và kết quả kiểm kê của từng thiết bị | Với đợt kiểm kê: `scope`, `executorIds`, `status`; với từng mục kiểm kê: địa điểm, người dùng và trạng thái trên sổ tài sản so với thực tế kiểm đếm, `result` và `resolution` |
| `disposals`, `disposalDevices` | Phiếu thanh lý và các thiết bị nằm trong phiếu | `disposalNo`, `method`, `reason`, `status`: `draft`, `pendingApproval`, `approved`, `rejected`, `executed`; đơn vị tiếp nhận, phương pháp xóa dữ liệu; các trường chi phí `bookValueTotal`, `proceeds`, `expenses` |

**Lịch sử bản ghi và tệp đính kèm**

| Bảng | Nội dung |
| --- | --- |
| `historyEvents` | Lịch sử hoạt động: mọi thao tác và bình luận kèm nguồn phát sinh (nhập dữ liệu, tác vụ định kỳ, đồng bộ thiết bị, đề xuất AI, kế hoạch do Asset Steward đề xuất) |
| `changeLogs` | Thay đổi ở mức từng trường dữ liệu: giá trị cũ và giá trị mới |
| `allocations` | Từng giai đoạn cấp phát, cho mượn, luân chuyển hoặc thu hồi |
| `attachmentLinks`, `itamFiles` | Liên kết giữa tệp đính kèm với bản ghi và thông tin tệp; nội dung tệp được lưu trữ bởi plugin File |
| `reminders` | Các mục nhắc nhở "Needs attention" trên Workbench, được tính lại trong tác vụ bảo trì hằng ngày |

**Các bảng khác**

| Bảng | Nội dung |
| --- | --- |
| `itamSettings` | Cài đặt dạng cặp khóa-giá trị: cài đặt nghiệp vụ, hướng dẫn nghiệp vụ, công tắc bật/tắt của các agent |
| `numberSequences` | Số thứ tự hiện tại của từng loại mã chứng từ |
| `managedDevices`, `deviceSyncRuns` | Bản ghi thiết bị do các nền tảng MDM báo cáo (liên kết với thiết bị trong sổ tài sản) và từng lần chạy đồng bộ |
| `deviceSyncConnections`, `deviceSyncDismissals`, `deviceSyncExemptions` | Kết nối MDM lưu trên trang (khóa bí mật được mã hóa), các chênh lệch đã bỏ qua và các thiết bị được đánh dấu không cần quản lý |
| `itamAgentRuns` | Mỗi lần chạy của các agent nền cùng đề xuất sinh ra |
| `itamPlans`, `itamPlanSteps` | Các kế hoạch do Asset Steward và tính năng xử lý chênh lệch MDM đề xuất đang chờ con người xác nhận, cùng các bước bên trong |
| `receiptRuns`, `onboardingRuns` | Từng lần đọc phiếu giao hàng khi nhận hàng và từng lần chọn thiết bị cho nhân viên mới |
| `demoRecords` | Các bản ghi do dữ liệu mẫu tạo ra, dùng để xóa khi dọn dữ liệu mẫu |

Người dùng, vai trò, cuộc hội thoại, kỹ năng, dịch vụ model, luồng phê duyệt, thông báo, cài đặt bảng, tác vụ định kỳ và lịch sử chuyển trạng thái vòng đời do các plugin của NocoBase lưu trữ và quản lý nên không nằm trong các bảng trên.

<span id="change-the-data-model"></span>
## Thay đổi mô hình dữ liệu

**Kiểm tra trước xem trường mở rộng đã đủ dùng chưa**: nếu bạn chỉ muốn ghi nhận thêm một vài thông tin cho một loại tài sản nhất định, chẳng hạn dung lượng RAM và ổ cứng của máy tính xách tay, hãy chỉnh mục **Extended fields** của danh mục đó trong **Reference data › Categories** mà không cần viết mã. Các kiểu trường được hỗ trợ gồm Text, Number, Date, Select và Yes / no, và có thể đặt là bắt buộc. Trường đã có dữ liệu chỉ có thể ẩn đi chứ không thể xóa.

Khi thực sự cần thay đổi mã nguồn, mọi thay đổi đối với mô hình dữ liệu đều bắt đầu từ một database migration:

- **Không sửa migration đã hợp nhất**: migration đã merge là lịch sử, mọi điều chỉnh chỉ được thực hiện bằng một migration mới. Một migration phải tự đầy đủ, khai báo rõ từng trường, chỉ mục và hàm `down` tương ứng; thuộc tính `name` được export phải khớp với tên tệp.
- **Chạy migration**: chạy `pnpm nocobase db apply`, hoặc khởi động lại `pnpm dev`. Khi migration chưa được merge, bạn có thể chạy lại bằng `pnpm nocobase db redo`.
- **Không sửa các tệp được sinh tự động**: thư mục `database/main/collections/` được sinh ra từ các migration.
- **Kiểm thử**: kiểm thử cả `up` và `down` của migration trên cơ sở dữ liệu thật.

Về cách viết migration, xem [Tạo bảng và khởi tạo dữ liệu](../../core/developing-apps/data-models-and-migrations.md).

**Thêm một trường dữ liệu**, lấy ví dụ thêm một trường mới cho thiết bị:

1. **Viết migration**: tạo tệp mới trong `database/main/migrations/` theo đúng định dạng tên tệp hiện có; thêm trường bằng `builder.alterCollection('devices', ...)` và gỡ bỏ trường đó trong `down`.
2. **Phân quyền**: thêm trường vào danh sách `fields` của bảng tương ứng trong `server/providers/itam/collections.ts`; nếu đó là trường giá cả hoặc chi phí, hãy thêm vào danh sách trường chi phí. Các quyền vai trò đã lưu liệt kê từng trường một cách tường minh, vì vậy hãy đăng ký thêm trường đó vào `ADDED_FIELDS` trong `server/providers/itam/reconcile-grants.ts`, nếu không các vai trò trên hệ thống hiện có sẽ không nhìn thấy trường mới.
3. **API**: bổ sung kiểm tra hợp lệ cho trường mới trong `server/routes/itam/` (với thiết bị là `device-schemas.ts`) và trong dịch vụ tương ứng.
4. **Trang giao diện**: thêm trường vào định nghĩa trường trong `client/lib/itam/` cũng như trên biểu mẫu, danh sách và trang chi tiết của các trang liên quan.
5. **Bản dịch giao diện**: thêm tên trường vào đủ 12 tệp ngôn ngữ trong `client/locales/`.
6. **Nhập dữ liệu** (tùy chọn): để hỗ trợ nhập từ CSV, thêm trường vào `IMPORT_SPECS` trong `server/providers/itam/imports.ts`.
7. **Kiểm thử**: kiểm thử API trong cả ba tình huống: đã đăng nhập, chưa đăng nhập và không đủ quyền.

> [!NOTE]
> Khi xóa hoặc đổi tên một trường, bạn cũng phải viết migration để cập nhật các quyền vai trò đã lưu. Plugin phân quyền sẽ kiểm tra toàn bộ quyền đã lưu khi khởi động và ứng dụng sẽ không thể khởi chạy nếu có quyền tham chiếu tới trường không còn tồn tại.

**Thay đổi trạng thái và bước chuyển**: vòng đời được định nghĩa trong `server/lifecycles/`. Các bản ghi hiện có tham chiếu tới phiên bản 1 của định nghĩa, vì vậy không được sửa trực tiếp phiên bản 1; để thay đổi trạng thái, bước chuyển hoặc điều kiện, hãy thêm một phiên bản mới và cho các bản ghi mới sử dụng phiên bản đó.

**Thêm một bảng mới**: viết migration tạo bảng, viết dịch vụ trong `server/providers/itam/` để đọc/ghi dữ liệu và thêm API trong `server/routes/itam/` có tự kiểm tra đăng nhập và phân quyền. Nếu đây là một loại đối tượng nghiệp vụ mới, hãy khai báo thêm vào `collections.ts` để trang thiết lập vai trò liệt kê được các thao tác có thể cấp quyền, đồng thời bổ sung chuỗi văn bản vào tất cả các tệp ngôn ngữ. Những thay đổi dạng này đụng tới nhiều vị trí, vì vậy chúng tôi khuyến nghị giao cho coding agent thực hiện theo khuôn mẫu của một đối tượng hiện có và dùng `AGENTS.md` để rà soát đủ mọi phần cần thêm.
