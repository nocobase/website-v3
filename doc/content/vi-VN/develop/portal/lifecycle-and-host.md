---
title: Vòng đời và tích hợp ứng dụng chủ
metaDescription: "Làm chủ các trạng thái và khóa vòng đời portal NocoBase 3, dọn dẹp tài nguyên dài hạn qua start(onStop), chính sách ứng dụng chủ PortalPolicy và điều khiển bằng mã lệnh, cùng cách tùy biến trang và API của Portal Center bằng plugin eject."
---

Portal được build và triển khai cùng với ứng dụng chủ; các thao tác cài đặt, nâng cấp, bật/tắt và gỡ cài đặt đều tác động lên các gói portal đã được đăng ký sẵn trong bản build đang chạy. Để xem hướng dẫn thao tác trên giao diện dành cho quản trị viên, hãy tham khảo [Hướng dẫn sử dụng Multi-portal](../../manual/platform/multi-portal.md). Tài liệu này đi sâu vào máy trạng thái runtime, cơ chế dọn dẹp tài nguyên, chính sách của ứng dụng chủ (`PortalPolicy`), điều khiển vòng đời bằng mã lệnh và tùy biến mã nguồn Portal Center.

## Máy trạng thái cài đặt, trạng thái truy cập và khóa vòng đời

### Sáu trạng thái vòng đời và cờ `enabled` độc lập

Mỗi portal đã đăng ký theo dõi sáu trạng thái vòng đời cài đặt đi kèm với cờ truy cập `enabled` độc lập với `installed`:

| Trạng thái / trường | Ý nghĩa và hành vi |
| --- | --- |
| `uninstalled` | Chưa cài đặt hoặc đã gỡ cài đặt; cả lối vào giao diện lẫn API nghiệp vụ đều không khả dụng |
| `installing` | Đã tiếp nhận yêu cầu cài đặt; đang kiểm tra phụ thuộc, chạy các migration và seed đang chờ, hoặc khởi động tài nguyên |
| `installed` | Đã hoàn tất cài đặt; cho phép các bên gọi được cấp quyền truy cập khi ứng dụng chủ cho phép quyền sử dụng (entitlement) và `enabled !== false` |
| `upgrading` | Portal đã cài đặt đang áp dụng các migration hoặc seed mới trong quá trình khởi động lại ứng dụng |
| `uninstalling` | Đang dừng các tài nguyên runtime đã đăng ký và đóng quyền truy cập vào portal |
| `failed` | Thao tác vòng đời gần nhất gặp lỗi; portal giữ trạng thái không khả dụng và ghi nhận `errorStep` |
| `enabled` (cờ truy cập) | Độc lập với `installed`: tắt cờ này sẽ chặn ngay mọi lối vào và thao tác nghiệp vụ nhưng vẫn giữ nguyên trạng thái cài đặt, tài nguyên đang chạy, các quyền đã cấp, dữ liệu nghiệp vụ và lịch sử migration |

Chỉ những portal đã hoàn tất cài đặt, đang bật và vượt qua bước kiểm tra quyền sử dụng của ứng dụng chủ mới ở trạng thái khả dụng. Các quá trình cài đặt dở dang hoặc thất bại không bao giờ chuyển sang hoạt động.

### Cài đặt, nâng cấp, gỡ cài đặt và khôi phục lỗi

Mọi chuyển đổi vòng đời của portal đều chạy tuần tự dưới `withLifecycleLock(...)` trên `portalCenterServiceToken`:

- **Cài đặt (Install)**: xác minh mọi portal tiên quyết trong `dependencies` đã được cài đặt, chạy các migration và seed đang chờ thuộc portal trên mọi kết nối định danh đã khai báo (xem [Mở rộng cơ sở dữ liệu](extensions/database.md)), sau đó gọi `start(onStop)` để kích hoạt tài nguyên runtime.
- **Nâng cấp khi khởi động lại**: khi ứng dụng khởi động lại, các migration và seed đang chờ chỉ chạy cho các portal đã ở trạng thái `installed`, đồng thời khôi phục những thao tác đã tiếp nhận nhưng chưa hoàn tất trước đó. Việc bổ sung một gói portal mới trong bản nâng cấp sẽ không tự động cài đặt nó.
- **Gỡ cài đặt (Uninstall)**: gọi các callback `onStop` đã đăng ký theo thứ tự ngược lại để giải phóng tài nguyên runtime, đánh dấu `installed` thành `false` và đóng quyền truy cập, trong khi **bảo toàn toàn bộ dữ liệu nghiệp vụ, bản ghi cấu hình và lịch sử tác vụ cơ sở dữ liệu**. Thao tác này không xóa mã nguồn gói và không hoàn tác lược đồ. Nếu đang có portal phụ thuộc đã cài đặt, hệ thống sẽ chặn việc gỡ cài đặt portal tiên quyết.
- **Ghi nhận lỗi và thử lại an toàn**: mọi lỗi xảy ra sẽ đặt `status` thành `failed` và ghi giai đoạn lỗi vào `errorStep` (`dependencies`, `stop`, `database` hoặc `start`). Sau khi khắc phục xong phụ thuộc thiếu, kết nối cơ sở dữ liệu, lỗi tác vụ hoặc lỗi khởi động, hãy kích hoạt luồng thử lại được hỗ trợ để tiếp tục từ lịch sử tác vụ đã ghi nhận trên từng kết nối. **Không bao giờ chỉnh sửa thủ công các bảng nội bộ `portal*`, xóa lịch sử thực thi hoặc viết lại checksum.**

## Quản lý tài nguyên runtime dài hạn với `start(onStop)`

Khởi tạo bộ hẹn giờ, đăng ký lắng nghe, listener hoặc kết nối bền bỉ thuộc portal bên trong callback tùy chọn `start(onStop)` của `portalCenterService.register(...)`. Không bao giờ khởi chạy vòng lặp nền trực tiếp trong `register()`:

```ts
// server/providers/portal-provider.ts
import { ServiceProvider } from '@nocobase/service-provider';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { portalCenterServiceToken } from '@nocobase/app-plugin-multi-portal/server';
import { portalFromPackage } from '@nocobase/app-plugin-multi-portal/shared';
import manifest from '../../package.json' with { type: 'json' };

export class PortalProvider extends ServiceProvider<AppPluginApplication> {
  public readonly name = manifest.name;

  public override register(): void {
    this.app.container.resolve(portalCenterServiceToken).register({
      ...portalFromPackage(manifest),
      defaultInstalled: false,
      async start(onStop) {
        let timer: ReturnType<typeof setInterval> | undefined;
        let client: { close(): Promise<void> } | undefined;

        // Đăng ký hàm dọn dẹp TRƯỚC khi cấp phát tài nguyên để lỗi giữa chừng vẫn giải phóng sạch sẽ
        onStop(async () => {
          if (timer) clearInterval(timer);
          if (client) await client.close();
        });

        client = await connectInventoryStream();
        timer = setInterval(() => {
          void syncStockSnapshots();
        }, 60_000);
      },
    });
  }
}
```

- **Đăng ký `onStop` trước khi cấp phát**: nếu `start()` ném lỗi giữa chừng, khi portal bị gỡ cài đặt, hoặc khi server tắt êm ái, các hàm dọn dẹp đã đăng ký sẽ chạy theo thứ tự LIFO (vào sau ra trước) để giải phóng tài nguyên đã cấp phát.
- **Giữ `register()` không có tác dụng phụ lúc chạy**: `register()` chạy lúc khởi động cho mọi portal đã đăng ký, kể cả những portal chưa cài đặt. Đặt việc cấp phát tài nguyên bên trong `start(onStop)` đảm bảo tài nguyên chỉ khởi chạy sau khi cài đặt xong và dừng gọn gàng khi gỡ cài đặt.

### Khóa vòng đời và tài nguyên theo tiến trình trong triển khai đa tiến trình

- **Trạng thái dùng chung giữa các tiến trình**: khóa vòng đời (dựa trên bảng khóa ở cơ sở dữ liệu mặc định), trạng thái cài đặt và lịch sử migration được chia sẻ giữa mọi tiến trình cùng kết nối vào một cơ sở dữ liệu mặc định, ngăn chặn cài đặt đồng thời hoặc thực thi lặp tác vụ.
- **Phạm vi tài nguyên theo từng tiến trình**: `start(onStop)` chỉ quản lý tài nguyên bên trong tiến trình mà nó đang chạy. Những ứng dụng chạy nhiều bản sao (replica) hoặc tiến trình worker tách biệt cần kích hoạt listener theo tiến trình cho portal mới cài đặt phải điều phối việc kích hoạt thông qua quy trình triển khai hoặc khởi động lại worker.

## Chính sách ứng dụng chủ (`PortalPolicy`) và điều khiển vòng đời bằng mã lệnh

Khi ứng dụng chủ cần kiểm soát khả năng hiển thị portal, điều kiện cài đặt hoặc thao tác ghi quản trị dựa trên gói đăng ký, giấy phép hoặc trạng thái thanh toán, hãy đăng ký một `PortalPolicy` và sử dụng các API vòng đời bằng mã lệnh.

### Đăng ký một `PortalPolicy` chỉ đọc

Đăng ký duy nhất một `PortalPolicy` lên `portalCenterServiceToken` bên trong lời gọi `ServiceProvider.register()` của ứng dụng chủ — sau khi Multi-portal đăng ký service của nó và trước khi các tác vụ cơ sở dữ liệu chạy (đăng ký chính sách thứ hai sẽ ném lỗi; xem [Service và container](../app/server/services-and-container.md)):

```ts
// Ứng dụng chủ server/providers/portal-policy.ts
import { ServiceProvider } from '@nocobase/service-provider';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  portalCenterServiceToken,
  type PortalPolicy,
} from '@nocobase/app-plugin-multi-portal/server';

const hostPortalPolicy: PortalPolicy = async ({ portal, connection }) => {
  const state = await hostEntitlements.forPortal(connection, portal.id);
  return {
    entitled: state === 'active' || state === 'grace',
    canInstall: state === 'active',
    canManage: state === 'active',
    canUninstall: state === 'active' && !isLockedByHost(portal.id),
  };
};

export class HostPortalPolicyProvider extends ServiceProvider<AppPluginApplication> {
  public readonly name = 'host-portal-policy';

  public override register(): void {
    this.app.container
      .resolve(portalCenterServiceToken)
      .registerPolicy(hostPortalPolicy);
  }
}
```

Giữ callback **tuyệt đối chỉ đọc** và sẵn sàng hoạt động ngay trong giai đoạn khởi động cơ sở dữ liệu. Luôn dùng `connection` được truyền vào cho các truy vấn đọc cục bộ để callback tham gia vào transaction đang mở của bên gọi khi có.

| Cờ quyết định | Mặc định | Tác dụng |
| --- | --- | --- |
| `entitled` | Bắt buộc | Quyết định portal có xuất hiện trong danh mục quản lý và trình chỉnh sửa vai trò / API key hay không; để thành viên truy cập còn cần đã cài đặt, `enabled !== false` và có quyền tương ứng |
| `canInstall` | Mặc định theo `entitled` | Quyết định có cho phép **cài đặt mới** qua API quản lý, tác vụ cơ sở dữ liệu hoặc đồng bộ từ ứng dụng chủ hay không (chỉ có hiệu lực khi `entitled` là `true`) |
| `canManage` | Mặc định theo `entitled` | Kiểm soát các thao tác ghi tương tác đối với cài đặt, trạng thái truy cập và thiết lập portal; cài đặt tương tác đòi hỏi cả `canInstall` lẫn `canManage` |
| `canUninstall` | Theo `canManage` nếu bỏ qua | Khi đặt tường minh `false`, chặn thao tác gỡ cài đặt tương tác ngay cả khi các thao tác quản lý khác vẫn được phép |

Khi không đăng ký `PortalPolicy`, ứng dụng dùng hành vi danh mục và cài đặt mặc định. Các điểm vào server — bao gồm bộ điều phối `/api/portals/<key>/*` và bề mặt phân quyền của portal — đánh giá lại quyết định chính sách trên từng thao tác (xem [Phân quyền và ranh giới](permissions-and-isolation.md) và [Mở rộng Server](extensions/server.md)).

### Áp dụng giai đoạn gia hạn chỉ đọc và thu hồi quyền sử dụng

Để áp đặt giai đoạn gia hạn chỉ đọc (read-only grace period) trước khi quyền sử dụng hết hạn:

- **Trong giai đoạn gia hạn**: trả về `entitled: true`, `canInstall: false` và `canManage: false`. Thành viên đã được cấp quyền vẫn có thể xem portal và quản trị viên có quyền quản lý vai trò vẫn chỉnh sửa được phân quyền cho các portal còn quyền sử dụng. Thao tác cài đặt mới và các ghi quản lý tương tác bị chặn, trong khi portal đã hoàn tất cài đặt trước đó vẫn có thể khôi phục khi khởi động lại hoặc qua `ensureInstalled`. Hãy thực thi quy tắc chỉ đọc của ứng dụng chủ ngay bên trong từng lệnh ghi nghiệp vụ được bảo vệ (và các điểm vào tác vụ nền tương đương).
- **Khi thu hồi hoặc hết hạn**: trả về `entitled: false`. Portal lập tức bị gỡ khỏi danh mục và lối vào của thành viên, đồng thời mọi lời gọi API nghiệp vụ trực tiếp đều bị cả bề mặt portal lẫn bộ điều phối từ chối. Quyền vai trò đã lưu và trạng thái `enabled` vẫn giữ nguyên để khi gia hạn trở lại quyền truy cập được khôi phục gọn gàng.

### Đồng bộ cài đặt bằng mã lệnh, endpoint trạng thái truy cập và cài đặt sẵn trên cơ sở dữ liệu mới

Tích hợp từ ứng dụng chủ có bốn điểm vào được hỗ trợ cho việc điều phối tự động và thiết lập triển khai:

- **Đồng bộ cài đặt sau khi cấp quyền (`ensureInstalled`)**: trong các ứng dụng chủ có kiểm soát gói sử dụng, hãy giữ portal đăng ký với `defaultInstalled: false`. Sau khi ứng dụng chủ commit quyền sử dụng, gọi `await portals.ensureInstalled(portalId)` **bên ngoài mọi transaction hoặc khóa vòng đời đang mở**. Phương thức này tự lấy khóa vòng đời dùng chung, trả về ngay nếu đã cài đặt, hoặc xác minh điều kiện rồi chạy migration, seed và kích hoạt. Kiểm tra `status` cùng `errorStep` trả về và thử lại sau khi xử lý xong lỗi hoặc tranh chấp khóa.
- **Chuyển đổi trạng thái truy cập bằng mã lệnh (`setEnabled`)**: lấy `withLifecycleLock` và cập nhật bên trong một transaction cơ sở dữ liệu qua `portals.setEnabled(id, { enabled, revision }, tx, subject)`:

```ts
await portals.withLifecycleLock(() =>
  connection.transaction((tx) =>
    portals.setEnabled(
      portalId,
      { enabled: false, revision },
      tx,
      operatorUserId,
    ),
  ),
);
```

- **Endpoint quản lý trạng thái truy cập**: gọi `PUT /api/portalCenter/portals/{id}/accessState` (với `{id}` đã mã hóa URL qua `encodeURIComponent`), gửi `{ enabled, revision }` trong thân JSON kèm header `Idempotency-Key`. Endpoint này yêu cầu thao tác `install` của `multiPortal.management` và sự cho phép `canManage` từ ứng dụng chủ. Biên nhận lũy đẳng (idempotency receipt) dựa vào bảng `mutationReceipts` trong mẫu ứng dụng chủ — hãy giữ nguyên migration đó. Tắt portal sẽ chặn toàn bộ truy cập từ thành viên, API key và agent nhưng vẫn bảo toàn trạng thái cài đặt, tài nguyên đang chạy, các quyền đã cấp, dữ liệu nghiệp vụ và lịch sử migration; quá trình đồng bộ vẫn giữ nguyên giá trị `enabled` đã lưu.
- **Cài đặt sẵn trên cơ sở dữ liệu mới ở ứng dụng chủ độc lập**: nếu một bản triển khai độc lập muốn cài đặt sẵn một bộ portal nền tảng trên cơ sở dữ liệu mới hoàn toàn, hãy gọi `seedPortalInstallation(context, portalId, true)` trong một seed khởi tạo thuộc ứng dụng chủ trong khi vẫn giữ mỗi gói portal ở `defaultInstalled: false`. Trên cơ sở dữ liệu đã khởi tạo, seed đó không chạy lại nên các portal bổ sung trong các bản nâng cấp về sau vẫn ở trạng thái chưa cài đặt cho đến khi được cài đặt tường minh (xem [Seed và dữ liệu mẫu](../app/database/seeds.md)).

## Tùy biến trang và API của Portal Center (`plugin eject`)

Khi ứng dụng chủ cần tùy biến các trang tích hợp sẵn hoặc endpoint quản lý của Portal Center, hãy dùng `nocobase plugin eject` để chỉ tiếp quản đúng các đơn vị cần sửa, còn phần còn lại của `@nocobase/app-plugin-multi-portal` vẫn do gói quản lý (xem [Tùy biến mã nguồn](../plugins/delivery/source-customization.md)).

Liệt kê toàn bộ các đơn vị có thể tách mã nguồn do Multi-portal khai báo:

```bash
pnpm nocobase plugin eject multi-portal --list
```

Plugin khai báo 3 trang client và 5 thao tác server có thể tách mã nguồn:

| Phía | Khóa đơn vị có thể tách (`ejectable`) | Mục đích |
| --- | --- | --- |
| Trang Client | `myPortals` | Trang My portals dành cho thành viên |
| Trang Client | `workbenchRedirect` | Chuyển hướng tương thích sang My portals |
| Trang Client | `portalCatalog` | Trang danh mục Settings › Portals dành cho quản trị viên |
| Thao tác Server | `portalsCatalogue` | Liệt kê các portal trong danh mục quản lý |
| Thao tác Server | `portalRoleModuleOptions` | Liệt kê tùy chọn portal cho trình chỉnh sửa vai trò và API key |
| Thao tác Server | `portalsListMyPortals` | Liệt kê các portal đang chạy mà thành viên đăng nhập được phép truy cập |
| Thao tác Server | `portalsInstallation` | Cài đặt hoặc gỡ cài đặt một portal |
| Thao tác Server | `portalsUpdateAccessState` | Bật hoặc tắt một portal |

Ví dụ, tách đồng thời trang danh sách portal của thành viên và endpoint phía sau nó:

```bash
pnpm nocobase plugin eject multi-portal myPortals portalsListMyPortals
```

Tuân thủ hai quy tắc khi chỉnh sửa các tệp đã tách mã nguồn để các lần nâng cấp tương lai dễ bảo trì:

- **Tái sử dụng các export công khai của plugin thay vì sao chép mã nội bộ**:
  - Trang Client tái sử dụng `MyPortalsView`, `useMyPortals`, `PortalCatalog` và `MY_PORTALS_PATH` từ `@nocobase/app-plugin-multi-portal/client/pages`.
  - Endpoint Server tái sử dụng `portalCenterServiceToken`, `info`, `mutation`, `requirePermission`, `requestPortalLocale` và các schema (`ModuleOptionsQuery`, `PortalParams`, `enabledInput`, `installationInput`, `installationView`) từ `@nocobase/app-plugin-multi-portal/server/route-kit`.
- **Giữ nguyên hợp đồng công khai và xác minh**: giữ nguyên phương thức HTTP, đường dẫn, `operationId` cùng các lớp bảo vệ xác thực/phân quyền của route, sau đó chạy lệnh kiểm tra ghi đè và kiểm thử ứng dụng trước khi bàn giao (xem [Kiểm thử](delivery/testing.md)):

```bash
pnpm nocobase plugin eject --check
```

## Tài liệu liên quan

- Quyền truy cập portal, chính sách bản ghi và cơ chế chặn khi portal ngừng hoạt động: [Phân quyền và ranh giới](permissions-and-isolation.md)
- Migration cơ sở dữ liệu theo vòng đời, khôi phục lỗi và giữ lại dữ liệu khi gỡ: [Mở rộng cơ sở dữ liệu](extensions/database.md)
- Quy chuẩn chung của `nocobase plugin eject` và kiểm tra tương thích khi nâng cấp: [Tùy biến mã nguồn](../plugins/delivery/source-customization.md)
- Danh sách kiểm tra end-to-end cho toàn bộ vòng đời portal: [Kiểm thử](delivery/testing.md)
