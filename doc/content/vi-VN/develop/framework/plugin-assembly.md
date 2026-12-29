---
title: Lắp ráp plugin
metaDescription: "Tìm hiểu sâu mô hình lắp ráp tĩnh tường minh cho ba runtime của NocoBase 3, React Provider ba tầng và ghi đè trang ở client, quy trình cấu hình và thay thế /api tại chỗ ở server, cắt gọn topic CLI và build hook, cùng chuỗi công cụ đăng ký tĩnh, Eject và đồng bộ Skills."
---

NocoBase 3 áp dụng mô hình **lắp ráp tĩnh tường minh** thay vì quét ngầm `node_modules` hoặc thư mục ứng dụng lúc chạy. Mỗi trong ba runtime của ứng dụng — client, server và CLI — đều duy trì điểm gốc lắp ráp (composition root) riêng để kết hợp một cách tất định các khai báo của host và toàn bộ đóng góp từ plugin tại thời điểm build cũng như lúc khởi động.

> [!TIP]
> Trang này dành cho lập trình viên muốn hiểu cách plugin được lắp ráp vào cả ba runtime, cách xung đột và ghi đè được kiểm tra, cùng cách hoạt động của chuỗi công cụ điều phối mã nguồn qua CLI. Để bắt tay xây dựng plugin, hãy xem [Cấu trúc plugin](../plugins/start/plugin-structure.md) và [Mở rộng cấu hình](../plugins/extensions/configuration.md). Để xem thứ tự pha khởi động và tắt, hãy đọc [Vòng đời khởi động](startup-lifecycle.md). Để xem cơ chế tải cấu hình năm tầng, hãy đọc [Tải cấu hình](configuration-loading.md).

## Mô hình lắp ráp tĩnh tường minh cho ba runtime

Việc cài đặt một gói không tự động kích hoạt plugin; một plugin chỉ tham gia vào một runtime sau khi phần xuất công khai của nó được thêm vào mảng tại điểm gốc lắp ráp của runtime đó.

::figure plugin-assembly-overview | Mô hình lắp ráp tĩnh tường minh cho ba runtime và vòng lặp công cụ CLI của NocoBase 3

### Điểm gốc lắp ráp và quy ước đặt tên gói

Mỗi trong ba runtime có tệp điểm gốc lắp ráp, hàm trợ giúp đăng ký và dạng phần tử mảng riêng:

| Runtime | Điểm gốc lắp ráp ứng dụng | Hàm trợ giúp đăng ký | Subpath xuất của plugin | Dạng phần tử mảng |
| --- | --- | --- | --- | --- |
| Client | `client/plugins.ts` | `defineClientPlugins()` | `<package>/client` | Dạng lời gọi hàm, ví dụ `users()` |
| Server | `server/plugins.ts` | `defineServerPlugins()` | `<package>/server` | Dạng tham chiếu giá trị, ví dụ `users` |
| CLI | `cli/plugins.ts` | `defineCliPlugins()` | `<package>/cli` | Dạng tham chiếu giá trị, ví dụ `agents` |

Quá trình lắp ráp và công cụ tuân theo bốn quy tắc chung:

- **Quy ước hai tiền tố dùng chung**: nhận diện cả các gói có scope `app-plugin-*` lẫn các gói multi-portal bản Enterprise `app-portal-*`, dùng chung quy tắc dẫn xuất tên rút gọn và định danh import cục bộ.
- **Thứ tự mảng là thứ tự đóng góp**: các plugin được hợp nhất đúng theo thứ tự xuất hiện trong mảng tại điểm gốc lắp ráp; xóa dòng import và phần tử mảng sẽ tắt plugin đó trên runtime tương ứng.
- **Chỉ xuất những bề mặt cần thiết, khai báo phần lỗi thời**: một plugin chỉ cần xuất các điểm vào runtime mà nó thực sự cài đặt (plugin chỉ chạy phía server có thể bỏ `./client`, còn gói chỉ chứa Skills không cần điểm vào runtime nào); các điểm vào cũ được liệt kê trong `nocobase.deprecatedEntries` của `package.json` sẽ được công cụ đăng ký tự động bỏ qua.
- **Bọc tường minh cho gói không phải plugin**: các gói thông thường chỉ đóng góp bản dịch đa ngôn ngữ hoặc mở rộng nhẹ (như `@nocobase/audit`) vẫn có thể bọc bằng `defineClientPlugin()` và đăng ký tường minh tại điểm gốc lắp ráp.

Việc bắt buộc dùng ES import tĩnh mang lại ba lợi ích cốt lõi: **ranh giới phân tích được tại thời điểm build** (bundler loại bỏ các plugin chưa đăng ký khỏi bản build), **thứ tự khởi động tất định hoàn toàn giữa mọi môi trường** và **không có tác dụng phụ lúc import** (`define*Plugin()` chỉ trả về khai báo bị đóng băng hoặc factory — nghiêm cấm kết nối cơ sở dữ liệu, khởi chạy bộ định thời hay chạm vào DOM ở tầng cao nhất của module).

## Lắp ráp plugin phía Client

Ở phía client, `resolveAppRuntime()` hợp nhất khai báo của host từ `defineAppRuntime()` với danh sách plugin trong `client/plugins.ts` thành ngữ cảnh chỉ đọc `AppRuntimeContext`:

| Đóng góp phía Client | Nguồn | Quy tắc hợp nhất và sắp xếp |
| --- | --- | --- |
| `config` | Ứng dụng, plugin | Các mục cấu hình mặc định phía client không cần tệp mẫu; thay thế giữa các plugin phải khai báo tường minh `{ factory, replaces }`, còn mục cùng tên của host dưới `client/config/` ghi đè tự nhiên |
| `serviceProviders` | Ứng dụng, plugin | Provider của ứng dụng đứng trước, tiếp theo là provider của plugin theo thứ tự đăng ký, mỗi provider nhận ngữ cảnh `{ packageName, source, options }` |
| `reactProviders` | Ứng dụng, plugin | Phân nhóm vào ba tầng `root`, `application` và `extension` trước, sau đó sắp xếp tô-pô ổn định theo `before` / `after` bên trong từng tầng |
| `routes` | Ứng dụng, plugin | Hợp nhất trên ba bề mặt: route chính `/`, cài đặt hệ thống `/settings` và cài đặt cá nhân `/me` |
| `routeComponentOverrides` | Ứng dụng, plugin, Eject | Nối theo thứ tự "plugin → ứng dụng → Eject", chỉ thay thế trình tải thành phần trang và cách trình bày |
| `locales` | Ứng dụng, plugin | Ngôn ngữ được hỗ trợ do ứng dụng quyết định; plugin đăng ký namespace dưới chính `packageName` của mình |
| `headerActions` / `userMenuItems` | Ứng dụng, plugin | Hợp nhất theo `name` duy nhất và sắp xếp theo `order` (giữ thứ tự đăng ký khi bằng nhau), sau đó ẩn hoặc thay thế thông qua các `Overrides` tương ứng |
| `layoutExtensions` | Chỉ plugin | Gom theo thứ tự đăng ký dựa trên `name` duy nhất cho các `provider` của bố cục đã đăng nhập và ngăn kéo `aside` thanh bên |

### Cô lập React Provider ba tầng và sắp xếp tô-pô trong từng tầng

Các React Provider phía client được xếp chồng từ ngoài vào trong qua ba tầng cố định: **tầng ngoài `root`** (chỉ dành cho ứng dụng, ví dụ chủ đề toàn cục và error boundary), **tầng giữa `application`** (chỉ là tầng mặc định của ứng dụng) và **tầng trong `extension`** (chỉ dành cho plugin, luôn nằm gọn bên trong ngữ cảnh nền của ứng dụng và không thể chiếm tầng gốc). Plugin khai báo tầng của ứng dụng hoặc ứng dụng khai báo tầng `extension` sẽ làm khởi động thất bại ngay lập tức.

Mỗi provider nhận một ID định danh đầy đủ duy nhất `<packageName>:<name>`. Các ràng buộc `before` / `after` trong nội bộ từng tầng chỉ được tham chiếu tới các ID tồn tại trong cùng tầng và được giải bằng thuật toán sắp xếp tô-pô Kahn ổn định (các nút không có ràng buộc được lấy ra theo thứ tự đăng ký ban đầu); tham chiếu xuyên tầng, đích không tồn tại hoặc vòng lặp đều chặn khởi động ngay lập tức.

### Hợp nhất route ba bề mặt, cắt tỉa và kiểm tra ghi đè

`defineAppRoutes()` (gốc ứng dụng), `defineSystemSettingsRoutes()` (mặc định `/settings`, ứng dụng có thể tắt bằng `systemSettingsRoutes: false`) và `definePersonalSettingsRoutes()` (mặc định `/me`, ứng dụng có thể tắt bằng `personalSettingsRoutes: false`) được hợp nhất thành một cây route duy nhất dùng chung cơ chế xác thực, phân quyền và tải lười. Chỉ ứng dụng mới được gọi `defineSettingsCategories()` để sắp xếp các nhóm cài đặt; plugin chỉ có thể khai báo nhóm mới hoặc gắn trang vào nhóm hiện có.

Sau khi hợp nhất, cây route và các mở rộng UI đi qua ba giai đoạn (minh họa ở nửa trái sơ đồ bên dưới):

1. **Cắt tỉa route (`excludedRouteIds` và `disabled`)**: loại bỏ các ID định danh kèm tên gói được chỉ định cùng cây con của chúng, tự động dọn dẹp các nhóm rỗng không phải danh mục (giữ lại các danh mục cài đặt dùng chung), và lưu các mục bị loại vào bản đồ loại trừ để phân biệt chủ đích loại trừ với lỗi gõ sai.
2. **Ghi đè thành phần trang (`routeComponentOverrides`)**: các nguồn ghi đè nối nhau theo thứ tự "plugin → ứng dụng → Eject", tự động bỏ qua mọi `routeId` đã bị loại trừ. Việc ghi đè trùng lặp cho cùng một `routeId` bị từ chối và đích phải là một trang thực thụ (không phải nhóm hay route không tồn tại); bản ghi đè chỉ thay thế trình tải thành phần cùng tùy chọn `presentation` mà vẫn giữ nguyên đường dẫn và siêu dữ liệu phân quyền.
3. **Ghi đè thanh tiêu đề / menu và kiểm tra lối tắt**: `headerActionOverrides` và `userMenuItemOverrides` báo lỗi ngay nếu tham chiếu tới một `name` chưa đăng ký; quá trình khởi động cũng kiểm tra mọi `routeId` mà thao tác thanh tiêu đề, mục menu tài khoản và lối tắt thanh bên tham chiếu — đích phải là trang có thật, còn tham chiếu tới trang do ứng dụng chủ động loại trừ sẽ vượt qua bước kiểm tra và được lọc bỏ tự động.

## Lắp ráp plugin phía Server

Ở phía server, `resolveAppServerPlugins()`, `resolveAppRuntime()` và `Application` cùng nhau phân giải và lắp ráp plugin. Mỗi plugin gọi `defineServerPlugin()` để khai báo `packageName`, đường dẫn tuyệt đối `baseDir` và các đóng góp của mình:

| Đóng góp phía Server | Thời điểm lắp ráp | Ràng buộc và hành vi cốt lõi |
| --- | --- | --- |
| `config` | `resolveAppRuntime()` (trước khi kết nối CSDL) | Các mục cấu hình mặc định không cần tệp mẫu; hỗ trợ `{ factory, replaces }` để thay thế tường minh mục cùng tên của plugin khác, với `server/config/` của host ghi đè tự nhiên; nghiêm cấm khai báo các mục bootstrap dành riêng (`config`, `database`, `secrets`, `server`, `snowflake`) |
| `configVariants` | Trước khi tải biến môi trường | Hợp nhất vào bộ máy cấu hình trước khi phân giải tầng `env` để ánh xạ biến môi trường và quy tắc che giấu động theo biến thể có hiệu lực; xem [Tải cấu hình](configuration-loading.md) |
| `requiredConfigSections` | Khai báo plugin hoặc thuộc tính tĩnh trên Provider | Khai báo tĩnh các mục cấu hình bắt buộc để `config check` kiểm tra được mà không cần khởi tạo provider |
| `serviceProviders` | `Application.addRuntimeContributions()` | Đăng ký toàn bộ provider của plugin theo thứ tự trước, rồi mới tới provider của chính ứng dụng |
| `routes` | `Application.registerRoutes()` | Tách `scope: 'api'` (gắn dưới router `/api` thống nhất) và `scope: 'root'` (gắn dưới router gốc `/`) |
| `locales` | Sau khi cơ sở dữ liệu và kho cấu hình được gắn | Chỉ tải ngôn ngữ mặc định lúc khởi động; các ngôn ngữ khác được tải lười theo yêu cầu |
| `database` | Pha phân giải tác vụ cơ sở dữ liệu | Phân giải thư mục migration và seed cho cả kết nối mặc định lẫn các kết nối có tên |

> [!NOTE]
> Middleware HTTP toàn cục và middleware API là năng lực phía ứng dụng được đăng ký trên `Application` thông qua `addHttpMiddleware()` và `addApiMiddleware()`; chúng không phải trường khai báo plugin của `defineServerPlugin()`.

### Đường dẫn cơ sở dữ liệu đa kết nối và `nocobase-db-manifests`

Quá trình phân giải plugin phía server bắt buộc `baseDir` phải là đường dẫn tuyệt đối và mọi đường dẫn con cơ sở dữ liệu phải bắt đầu bằng `./` không chứa ký tự leo thư mục `..`. Plugin có thể khai báo `migrations` / `seeds` phẳng cho kết nối mặc định cũng như tác vụ cho các kết nối có tên trong `database.connections.<name>` (đường dẫn bỏ trống sẽ mặc định về `./database/<name>/{migrations,seeds}`).

Vì lịch sử migration và seed theo dõi mã kiểm tra SHA-256 của văn bản mã nguồn TypeScript, mọi plugin đóng gói tác vụ cơ sở dữ liệu đều phải chạy `nocobase-db-manifests` sau khi biên dịch để sinh `.manifest.json` (ghi cả `sourceChecksum` lẫn `artifactChecksum`) nằm cạnh thư mục `migrations` và `seeds` đã biên dịch. Trước khi import, trình tải runtime kiểm tra tính toàn vẹn của bản biên dịch và đối khớp bảng lịch sử thông qua `sourceChecksum`, giúp mã nguồn và bản đã biên dịch có chung định danh tác vụ.

### Khử trùng lặp route `/api` và quy trình ghi đè tại chỗ

Hono khớp route theo thứ tự đăng ký, nên một route trùng đăng ký sau sẽ âm thầm trở thành mã chết. Để ngăn điều này, `Application.registerRoutes()` chạy trọn quy trình khử trùng lặp và ghi đè tại chỗ trước khi mount `/api`. Sơ đồ dưới đây đặt cạnh nhau các cơ chế phòng vệ lắp ráp ở client và đường ống ghi đè `/api` ở server:

::figure plugin-override-pipelines | Cơ chế phòng vệ xung đột và quy trình ghi đè ở Client và Server

`assertNoDuplicateApiRoutes()` và `planApiRouteOverrides()` đảm bảo bốn nguyên tắc cốt lõi:

- **Khử trùng lặp có chuẩn hóa tham số**: gom toàn bộ route `scope: 'api'`, các route tích hợp `/swagger` và `/cli`, cùng các `forwardedApiRoutes` chuyển tiếp động đăng ký trong `boot()`; chuẩn hóa `/users/:id` và `/users/:userId` thành cùng một mẫu (chỉ kiểm tra endpoint, không tính middleware) và chặn khởi động ngay khi phát hiện xung đột.
- **Thay thế tại chỗ bảo toàn thứ tự và chèn trước catch-all**: khi ghi đè một route thông thường, endpoint mới **thay thế route gốc tại đúng vị trí cũ** (ví dụ ghi đè `/users/:userId` không bao giờ làm xáo trộn route tĩnh `/users/options` đăng ký phía trước nó); khi đích nằm trong phạm vi một route catch-all (như `/auth/*`), bản ghi đè được chèn ngay trước catch-all để chỉ tiếp quản đúng đường dẫn cụ thể đó.
- **Rào chắn nghiêm ngặt chống lỗi âm thầm**: khởi động thất bại ngay khi có bản ghi đè treo không có đích tương ứng (chẳng hạn sau khi nâng cấp plugin làm đổi tên đường dẫn), cố ghi đè route của chính ứng dụng (hãy sửa trực tiếp mã nguồn ứng dụng), ghi đè route được chuyển tiếp động, ghi đè cùng một endpoint hai lần, hoặc dùng `use()` hay `all()` đại diện bên trong router ghi đè.
- **Thứ tự mount khớp với tài liệu và nội soi**: mount router `/api` đã áp dụng ghi đè cùng `apiNotFoundHandler` trước, sau đó mới mount các route `scope: 'root'` (để fallback `/*` của SPA không bao giờ nuốt nhầm các API không tồn tại), và gọi `apiDocs.attach()` sau cùng, đảm bảo `/api/swagger`, `/api/cli/manifest` và `inspectApiRoutes(app)` đều phản ánh đúng các route đang hoạt động thực tế.

## Lắp ráp CLI và hook build

Plugin CLI được khai báo bằng `defineCliPlugin()` và tổng hợp trong `cli/plugins.ts` qua `defineCliPlugins()`, áp dụng ba nhóm quy tắc trong quá trình lắp ráp:

- **Dẫn xuất và mở rộng topic**: tự động bỏ scope gói cùng tiền tố `app-plugin-` / `app-portal-` (hoặc hậu tố `-cli` đối với gói không phải plugin) để dẫn xuất topic cấp cao nhất; khai báo `topic` tường minh không khớp với tên dẫn xuất sẽ báo lỗi ngay. Các plugin đi kèm hoặc mở rộng có thể khai báo `extendsTopic` (loại trừ lẫn nhau với `topic`) để thêm lệnh con dưới topic của plugin có sẵn mà không chiếm một namespace cấp cao mới.
- **Lệnh hai luồng và cắt gọn cho bản build**: `commands` và `rootCommand` khả dụng trong cả workspace mã nguồn lẫn bản build `dist/cli/index.js`; `devCommands` và `devRootCommand` (loại trừ lẫn nhau với `rootCommand`) chỉ tồn tại trong workspace mã nguồn và tự động bị lược bỏ khi build `dist/`. Các lớp lệnh được kiểm tra theo kiểu duck-typing để tránh lỗi lệch `instanceof` giữa các phiên bản và hỗ trợ lệnh con lồng nhau phân tách bằng dấu hai chấm.
- **Các hook cho đường ống build và dev**:

| Đường ống | Trường | Các giai đoạn khả dụng | Ngữ nghĩa kích hoạt |
| --- | --- | --- | --- |
| `pnpm build` | `buildHooks` | `beforeBuild`, `afterClientBuild`, `afterServerBuild`, `afterBuild` | Kích hoạt tại các điểm kiểm tra sẵn sàng bản build; `beforeBuild` chạy **sau khi** dọn sạch `dist` để hook có thể ghi an toàn vào `dist` |
| `pnpm dev` | `devHooks` | `beforeDev` | Chế độ dev khởi chạy song song tiến trình client và server chạy dài hạn nên chỉ có giai đoạn tiền khởi chạy |

Mỗi hook chỉ định `command: string[]` và khởi tạo tiến trình con trực tiếp không qua shell, tránh lỗi thoát ký tự khoảng trắng và sai khác giữa các hệ điều hành, đồng thời chủ đích không cho phép dùng `&&`, pipe hay tiền tố biến môi trường nội tuyến.

## Chuỗi công cụ điều phối mã nguồn: đăng ký, Eject và đồng bộ Skills

Xoay quanh các điểm gốc lắp ráp tường minh, CLI cung cấp ba cơ chế điều phối mã nguồn tự động để duy trì đăng ký, tiếp quản mã nguồn và tài liệu hướng dẫn cho AI mà không làm xáo trộn mã viết tay:

- **Chỉnh ghép văn bản hẹp dẫn hướng bằng AST cho `plugin register` / `unregister`**: các lệnh sử dụng thiết kế hai pha `plan/apply` (hỗ trợ xem trước `--dry-run` và hoàn tác từ snapshot khi lỗi), chỉnh ghép `client/plugins.ts`, `server/plugins.ts` và `cli/plugins.ts` theo vị trí byte AST nhằm bảo toàn bình luận của tác giả, dòng trống và thứ tự, đồng thời kiểm tra `exports` cùng `nocobase.deprecatedEntries` để ngăn import sai. Các mục cấu hình ưu tiên tiêm không cần tệp mẫu qua `defineServerPlugin({ config })` / `defineClientPlugin({ config })`; với plugin mẫu cũ vẫn khai báo `nocobase.appConfig`, bước đăng ký tự động sao chép và nối `server/config/`, còn bước hủy đăng ký sẽ kiểm tra tệp có bị tùy biến, đang được tham chiếu hay dùng chung không — giữ lại nếu xóa sẽ mất an toàn.
- **Tiếp quản mã nguồn và tái tạo toàn phần cho `plugin eject`**: sao chép các đơn vị được khai báo có thể eject vào `client/overrides/<package>/...` hoặc `server/overrides/<package>/...` (các bản ghi đè viết tay cho route không thuộc plugin đặt trong thư mục dành riêng `server/overrides/_app/`), chèn dòng tiêu đề theo dõi phiên bản và mã SHA-256 ở dòng đầu tiên:

  ```ts
  // Ejected from @nocobase/app-plugin-users@1.0.0: client/pages/users/users.tsx (sha256:a1b2c3d4e5f6) units: users
  ```

  `client/overrides/index.ts` và `server/overrides/index.ts` không bao giờ bị vá từng phần; chúng luôn được tái tạo hoàn chỉnh từ các bản sao trên đĩa và nối vào `routeComponentOverrides` / `apiRouteOverrides`. Sau khi nâng cấp plugin, hãy chạy `pnpm nocobase plugin eject --status` để phát hiện thay đổi từ mã nguồn gốc (xem [Tùy biến mã nguồn](../plugins/delivery/source-customization.md)).
- **Đồng bộ và phản chiếu Skills qua `skills sync`**: đọc các thư mục `skills/nocobase-*` từ phụ thuộc trực tiếp của ứng dụng và các plugin đã đăng ký trên cả ba runtime, đồng bộ vào `.agents/skills/`, ghi nhận quyền sở hữu trong `.agents/.skills-sync.json` (không đụng tới `.agents/rules/` hay tệp thuộc sở hữu ứng dụng), và phản chiếu sang `.claude/skills/` bằng symlink tương đối để các coding agent AI khác nhau cùng đọc một bản cập nhật thống nhất.

## Tài liệu liên quan

- Rào chắn pha và thứ tự khởi động ba runtime: [Vòng đời khởi động](startup-lifecycle.md)
- Máy trạng thái container và đồng nhất token giữa các gói: [Container Dependency Injection](dependency-injection.md)
- Hợp nhất cấu hình năm tầng, cấu hình plugin không cần tệp mẫu và biến thể: [Tải cấu hình](configuration-loading.md)
- Khai báo cấu hình plugin, thay thế giữa các plugin và migration: [Phát triển plugin › Mở rộng cấu hình](../plugins/extensions/configuration.md)
- Bố cục thư mục plugin, bề mặt xuất và siêu dữ liệu manifest: [Cấu trúc plugin](../plugins/start/plugin-structure.md)
- Tiếp quản trang và route server của plugin bằng `plugin eject`: [Tùy biến mã nguồn](../plugins/delivery/source-customization.md)
- Danh mục gói lõi và plugin tích hợp sẵn: [Các gói lõi và plugin](../reference/packages-and-plugins.md)
