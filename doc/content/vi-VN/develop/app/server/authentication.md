---
title: Xác thực
metaDescription: "Tích hợp bốn tầng guard xác thực route, auth.authenticators khai báo nạp nóng (gồm xác thực hai yếu tố tích hợp sẵn, plugin passkey và các plugin Feishu, DingTalk, WeCom của bản Professional), API key và tài khoản dịch vụ, quản lý người dùng và bộ chọn phạm vi người dùng, cùng LDAP, mã xác minh và Enterprise platform SSO trong NocoBase 3."
---

Mẫu mặc định của NocoBase 3 tách xác thực, API key và quản lý thành viên thành ba plugin cốt lõi được cài sẵn và bật mặc định nhằm trả lời hai câu hỏi: "ai đang gửi yêu cầu" và "họ đang dùng thông tin xác thực nào". Sau khi đăng nhập, quyền vào trang, thao tác nghiệp vụ và ranh giới dữ liệu cấp dòng do [Phân quyền](authorization.md) đảm nhiệm.

> [!TIP]
> Để xem hướng dẫn thao tác trên giao diện quản trị cho cấu hình phương thức xác thực và quản lý thành viên, hãy xem [Xác thực](../../../manual/foundation/authentication.md) và [Người dùng](../../../manual/foundation/users.md). Về cách đọc phiên đăng nhập, gọi hook hành động đăng nhập và cấu hình guard route phía trình duyệt, hãy xem [Xác thực và phân quyền](../client/auth.md).

## Các plugin cốt lõi và ranh giới trách nhiệm

| Plugin cài sẵn | Plugin đảm nhiệm | Ứng dụng đảm nhiệm |
| --- | --- | --- |
| `@nocobase/app-plugin-authentication` | Runtime Better Auth; các migration `user`, `session`, `account`, `verification`, `deviceCode` và `twoFactor`; `/api/auth/*` và `/api/authentication/*`; các trang có thể tách mã nguồn `/settings/authentication` và `/me/security`; hook phiên và đăng nhập phía client | `server/config/auth.ts`, `client/config/auth.ts`, các trang khách (`/login`, `/register`, `/forgot-password`, `/reset-password`, `/device`), `secrets.keys`, và migration cho các plugin Better Auth bổ sung |
| `@nocobase/app-plugin-api-keys` | Migration bảng `apikey`, các endpoint API key cá nhân và hệ thống, `/settings/api-keys` cùng bảng khóa cá nhân, `requireSignInSession()`, và các service token quản lý khóa | `server/config/api-keys.ts`, điều chỉnh chính sách hết hạn và vô hiệu hóa khi nhàn rỗi, và dọn dẹp khóa liên quan khi xóa cứng người dùng |
| `@nocobase/app-plugin-users` | `/api/users/*`, `/api/users/invitations/*`, `/api/users/me/preferences/*`, `/api/users/scopes/*`, các trang có thể tách mã nguồn `/settings/users` và `/invite/:token`, cùng phạm vi vai trò mặc định `app` | `server/config/users.ts`, `UserRoleScope` tùy chỉnh (bao gồm dọn dẹp khi xóa), các bảng hồ sơ nghiệp vụ liên kết qua `userId`, và tài khoản demo |

## Bảo vệ route và đọc phiên đăng nhập

### Bốn tầng guard xác thực

Gắn route dưới `/api` không tự động xác thực yêu cầu, còn guard route phía frontend chỉ phục vụ trải nghiệm điều hướng. Mọi endpoint cần bảo vệ phía máy chủ phải gắn tường minh tầng middleware xác thực phù hợp:

| Tổ hợp guard | Loại thông tin xác thực được phép | Mã trạng thái từ chối và tình huống sử dụng |
| --- | --- | --- |
| `auth.required({ scopedKeys: true })` | Cookie trình duyệt, CLI Bearer, API key giới hạn phạm vi / API key hệ thống được cấp phép, Agent `runToken` | Các API nghiệp vụ chuẩn; bỏ qua `scopedKeys` sẽ trả về `403 SCOPED_KEY_FORBIDDEN` |
| `auth.required()` | Cookie trình duyệt, CLI Bearer, key cá nhân không giới hạn phạm vi (chỉ khi bật `allowSameAsMe`) | Từ chối toàn bộ scoped key, mọi key tài khoản dịch vụ và Agent `runToken` (`403 SCOPED_KEY_FORBIDDEN`) |
| `auth.required()` + `requireSignInSession()` (`@nocobase/app-plugin-api-keys/server`) | Cookie trình duyệt, CLI Bearer | Từ chối mọi API key (kể cả key cá nhân không giới hạn phạm vi, trả về `403 API_KEY_SESSION_FORBIDDEN`); phù hợp cho endpoint tùy chọn cá nhân và thiết lập bảo mật |
| `auth.required()` + `requireBrowserSession(auth)` (`@nocobase/app-plugin-authentication/server/route-kit`) | Chỉ phiên cookie trình duyệt | Từ chối API key, Bearer token và các thông tin xác thực được cấp phát (`403 AUTHENTICATION_BROWSER_SESSION_REQUIRED`); phù hợp cho các bước giao thức tương tác trên trình duyệt |

Khi một endpoint mở cho scoped key hoặc CLI qua `auth.required({ scopedKeys: true })`, hãy ghép nó với `authz.guard(...)` và khai báo `security: credentialRouteSecurity` cùng `cliRoute({ action })` trong `describeRoute()` (thiếu khai báo lược đồ xác thực sẽ trả về `403 CREDENTIAL_NOT_ACCEPTED`):

```ts
// server/routes/orders.ts
import type { Application } from '@nocobase/app-server/application';
import {
  authenticationToken,
  credentialRouteSecurity,
  type AuthEnv,
} from '@nocobase/app-plugin-authentication/server';
import {
  authorizationToken,
  type AuthorizationEnv,
} from '@nocobase/app-plugin-authorization/server';
import {
  apiErrorResponses,
  cliRoute,
  defineApiRoutes,
  describeRoute,
  listResponse,
} from '@nocobase/app-server/router';
import { actionAccess } from '@nocobase/authorization/core';
import { Hono } from 'hono';
import { z } from 'zod';

const ORDERS_VIEW = actionAccess('orders', 'view');

const OrderSummarySchema = z.object({
  id: z.string(),
  viewerId: z.string(),
});

export const orderRoutes = defineApiRoutes<Application>((app) => {
  const auth = app.container.resolve(authenticationToken);
  const authz = app.container.resolve(authorizationToken);
  const router = new Hono<AuthEnv & AuthorizationEnv>();

  router.get(
    '/orders',
    auth.required({ scopedKeys: true }),
    authz.guard(ORDERS_VIEW),
    describeRoute({
      tags: ['Orders'],
      operationId: 'listOrders',
      summary: 'List orders',
      security: credentialRouteSecurity,
      ...cliRoute({ action: 'orders/view' }),
      responses: {
        200: listResponse(OrderSummarySchema),
        ...apiErrorResponses,
      },
    }),
    async (c) => {
      const { user } = c.get('auth')!;
      return c.json({
        data: [{ id: 'ord_001', viewerId: user.id }],
        meta: { page: 1, pageSize: 20, total: 1 },
      });
    },
  );

  return router;
});
```

### Ranh giới bảo mật lúc chạy và thao tác máy chủ tin cậy

Khi viết các route liên quan tới xác thực hoặc tác vụ nền, cần lưu ý hai quy tắc lúc chạy:

- **Kiểm tra CSRF cho thao tác ghi kèm cookie**: Cả `auth.required()` lẫn `auth.optional()` đều bắt buộc kiểm tra `Origin` trên mọi phương thức HTTP không an toàn có gửi kèm cookie (thậm chí chạy trước khi đánh giá `skip`), trả về `403 INVALID_CSRF_ORIGIN` nếu không khớp.
- **Kiểm tra trạng thái tài khoản trực tiếp và kiểm tra hành động động**: `Auth.getSession()` luôn bỏ qua bộ nhớ đệm cookie và kiểm tra trực tiếp `disabledAt` / `deletedAt`; ngay khi tài khoản bị vô hiệu hóa, các phiên HTTP, API key và kết nối realtime sẽ bị hủy hiệu lực ngay lập tức. Để kiểm tra một thông tin xác thực đã cấp với một hành động động, hãy gọi `credentialHolds(auth, action)`.

`@nocobase/app-plugin-authentication/server` còn export các điểm vào máy chủ tin cậy sau:

- `userAdministrationServiceToken`: Các thao tác vòng đời tài khoản tầng thấp (`create`, `disable`, `enable`, `resetPassword`, `revokeSessions`, `remove`, `findPeopleByIds`).
- `beforeUserRemovalToken`: Đăng ký các hook dọn dẹp chạy trong cùng một giao dịch cơ sở dữ liệu trước khi xóa tài khoản tầng thấp.
- `signInMethodsToken`: Cho phép plugin đăng ký thêm dòng phương thức đăng nhập trên trang cài đặt xác thực hoặc ẩn các mục mặc định.
- `Auth.withTransaction(tx, work)`, `Auth.pluginApi(pluginId)` và `Auth.signInUser(...)`: Thực hiện thao tác tài khoản có kiểu chặt chẽ hoặc đăng nhập tin cậy bên trong giao dịch do bên gọi quản lý.

Trạng thái phiên phía frontend, kiểm tra khả năng đăng ký/đặt lại mật khẩu và các hook hành động đăng nhập không giao diện (headless) nằm trong `@nocobase/app-plugin-authentication/client` và `@nocobase/app-plugin-authentication/client/actions`; xem [Xác thực và phân quyền](../client/auth.md) để biết cách dùng và các lưu ý thường gặp.

## Cấu hình phương thức xác thực và ranh giới bảo mật

### Khai báo auth.authenticators và nạp lại trực tiếp

Tệp `server/config/auth.ts` của mẫu mặc định dùng `defineAuthConfig()` để khai báo `defaults.authenticators` dưới dạng dữ liệu thuần, còn `client/config/auth.ts` giữ nguyên một đối tượng rỗng `defineAppConfig((_runtime) => ({}))` vì các plugin tự động đăng ký năng lực authenticator phía client mà không cần duy trì thủ công mảng `plugins`:

```ts
// server/config/auth.ts
import type { AppConfigFactory } from '@nocobase/app-server/config';
import {
  defineAuthConfig,
  type AuthConfig,
} from '@nocobase/app-plugin-authentication/server';

const auth: AppConfigFactory<AuthConfig> = defineAuthConfig({
  fields: {
    'passwordReset.mailer': {
      type: 'string',
      references: 'mailers',
      description: 'Name of an application mailer.',
    },
  },
  defaults: {
    authenticators: {
      username: { type: 'username', enabled: true, displayUsername: false },
      'two-factor': {
        type: 'two-factor',
        enabled: false,
        issuer: 'NocoBase',
        trustDeviceDays: 30,
      },
      'api-key': { type: 'api-key', enabled: true },
      device: {
        type: 'device-authorization',
        enabled: true,
        verificationUri: '/device',
        expiresIn: '10m',
        interval: '5s',
        clientIds: ['nocobase-cli'], // Mẫu mặc định cũng hợp nhất nocobase.cli.auth.clientId từ package.json
      },
      bearer: { type: 'bearer', enabled: true },
    },
    emailAndPassword: { enabled: true, autoSignIn: true },
    session: { storeSessionInDatabase: true },
    account: { encryptOAuthTokens: true },
  },
});

export default auth;
```

Các hành vi cốt lõi của authenticator dạng khai báo:

- **Các loại tích hợp sẵn và nạp lại trực tiếp**: Hỗ trợ sẵn `username`, `two-factor` (xác thực hai yếu tố TOTP, đi kèm sẵn migration bảng `twoFactor`, tắt mặc định và có thể bật/tắt tại **System settings › Authentication**), `device-authorization` (phục vụ đăng nhập CLI qua `/device`, bật mặc định kèm sẵn migration), `bearer`, `social` (`github`, `google`, `microsoft`, `apple`, `gitlab`, `discord`, `slack`, `wechat`, `line`), `oidc`, và `api-key` do `@nocobase/app-plugin-api-keys` đăng ký. Thay đổi `auth.authenticators.*` hoặc bật/tắt `auth.emailAndPassword.enabled` trong `config.yml`, biến môi trường hoặc trang hai khung **System settings › Authentication** (**Authenticators** / **Sessions & security**) sẽ kích hoạt `Auth.reconfigure()` trực tiếp mà không cần khởi động lại. Thao tác tắt hoặc xóa phương thức cuối cùng có thể đăng nhập độc lập sẽ bị từ chối với mã `400 AUTHENTICATION_LAST_SIGN_IN_METHOD`.
- **Độ ưu tiên và cô lập lỗi**: `auth.plugins` và `auth.socialProviders` khai báo ở mức code luôn có độ ưu tiên cao hơn các mục khai báo dữ liệu trùng ID. Nếu một mục authenticator khai báo dữ liệu bị cấu hình sai, mục lỗi đó sẽ bị cô lập và bỏ qua mà không làm gián đoạn đăng nhập mật khẩu.
- **Liên kết tài khoản có kiểm soát**: Các authenticator mạng xã hội và OIDC được quản lý tuyệt đối không tự động gộp tài khoản sẵn có chỉ dựa trên email khi đăng nhập; liên kết chỉ được tạo khi người dùng đã đăng nhập chủ động kết nối tài khoản tại `/me/security`.

### Cấu hình triển khai trọng yếu và bộ nhớ đệm phiên đa instance

| Đường dẫn cấu hình / biến môi trường | Công dụng và lưu ý |
| --- | --- |
| `secrets.keys` / `SECRETS_KEYS` | Vòng khóa bền vững mà Better Auth dùng để dẫn xuất các khóa ký có phiên bản (`auth.secret` chỉ là phương án dự phòng cũ); luôn lưu bền vững ở production để khởi động lại không làm mất hiệu lực mọi phiên đăng nhập |
| `app.publicOrigin` / `APP_PUBLIC_ORIGIN` | Nguồn gốc công khai đầy đủ (giao thức và cổng, **không kèm base path**), dùng cho liên kết đặt lại mật khẩu, callback OAuth và kiểm tra Origin |
| `auth.emailAndPassword.enabled` / `disableSignUp` | Bật/tắt đăng nhập email/mật khẩu và tắt tự đăng ký (đặt `disableSignUp` thành `true` với ứng dụng chỉ cho phép mời) |
| `auth.passwordReset.enabled` / `mailer` / `template` | Bật đặt lại mật khẩu tự động, chọn tên bộ gửi thư dùng chung của ứng dụng (tham chiếu mục `mailers`) và đặt mẫu thư; callback gửi tùy chỉnh đặt tại `auth.emailAndPassword.sendResetPassword` |
| `users.initialAdmin` | Tài khoản quản trị viên ban đầu được cấu hình trước lần Seed đầu tiên; phải khai báo tường minh ở production và không để mật khẩu mẫu |

Trong triển khai đa instance, bất cứ khi nào [Cache](cache.md) được cấu hình với driver dùng chung (như Enterprise Redis có `caching.describe().sharing === 'shared'`), `AuthenticationProvider` sẽ tự động gắn `secondaryStorage` cho Better Auth, và tiền tố cookie tự động được cô lập theo tên ứng dụng, base path và cổng. Tuyệt đối không cài plugin `openAPI()` của Better Auth trên máy chủ vì nó sẽ mở công khai `/api/auth/reference` không cần xác thực.

### Mở rộng bằng authenticator tùy chỉnh, passkey và plugin gốc của Better Auth

- **Khuyến nghị: đăng ký loại authenticator khai báo tùy chỉnh**: Plugin khai báo biến thể cấu hình qua `defineAuthenticatorVariant()` (từ `@nocobase/app-plugin-authentication/server`), đăng ký bộ dựng phía máy chủ trong `boot()` bằng `authenticatorTypesToken.register(...)`, và đăng ký bộ chuyển đổi phía client qua `clientAuthenticatorTypesToken` để tích hợp liền mạch với nạp lại trực tiếp và trang cài đặt xác thực.
- **Plugin passkey (`@nocobase/app-plugin-auth-passkey`)**: Được cài sẵn trong template mặc định nhưng chưa đăng ký (`pluginPolicy: "preinstall-only"`). Chạy `pnpm nocobase plugin register auth-passkey` để thêm vào `server/plugins.ts` và `client/plugins.ts`, khởi động lại rồi kiểm tra migration `202612290002_create_passkey` đã chạy. Sau đó, thêm authenticator `type: 'passkey'` bằng `+` trong **System settings › Authentication**, hoặc cấu hình `rpName`, `rpID` và `origin` dưới `auth.authenticators.passkey` trong `config.yml`. Trang cài đặt và API chỉ cho phép sửa `rpName`; `rpID` và `origin` chỉ đặt được trong cấu hình triển khai. Passkey không được tính là phương thức đăng nhập độc lập cuối cùng, không kích hoạt 2FA khi đăng nhập và không thể truy cập bằng API key. Bạn không cần gọi `passkey()` trong ứng dụng hay tự viết migration.
- **Tích hợp plugin Better Auth gốc chưa tích hợp sẵn**: Chỉ khi cần một phần mở rộng chính thức của Better Auth chưa có dưới dạng plugin khai báo, hãy cấu hình thành cặp trong `server/config/auth.ts` (`auth.plugins`) và `client/config/auth.ts`, đồng thời viết migration tạo bảng hoặc cột tường minh trong `database/main/migrations/`. Không bao giờ sửa trực tiếp migration của plugin hoặc để Better Auth tự động thay đổi cấu trúc bảng (xác thực hai yếu tố đã tích hợp sẵn dưới dạng `type: 'two-factor'`, còn passkey do `@nocobase/app-plugin-auth-passkey` cung cấp).

## API key và tài khoản dịch vụ

### Khóa cá nhân và tài khoản dịch vụ

`@nocobase/app-plugin-api-keys` phân biệt rõ hai nhóm khóa và hai loại tài khoản:

- **API key cá nhân giới hạn phạm vi (personal scoped keys)**: Do người dùng thật tạo trong `/me/security` hoặc trang API keys và truyền qua header `x-api-key`; quyền truy cập thực tế là phần giao giữa vai trò hiện tại của người dùng với phạm vi đã chọn trên khóa.
- **API key hệ thống và tài khoản dịch vụ (`user.kind === 'service'`)**: Thiết kế cho tích hợp máy chủ với máy chủ và script tự động hóa, nhận diện qua `isServiceAccount(user)`. Tài khoản dịch vụ không thể đăng nhập tương tác (mọi nỗ lực đăng nhập trả về `403 SERVICE_ACCOUNT_NO_LOGIN`), không có mật khẩu hay liên kết OAuth, chỉ xác thực qua API key hệ thống, và chỉ hỗ trợ phạm vi dữ liệu toàn bảng hoặc danh sách đối tượng chỉ định rõ.

### Cấu hình chính sách, lưu ý bảo mật và dọn dẹp

Tệp `server/config/api-keys.ts` trong mẫu mặc định gọi `defineApiKeysConfig()` (từ `@nocobase/app-plugin-api-keys/config`). Các quy tắc hỗ trợ nạp lại trực tiếp gồm:

| Thiết lập | Mặc định | Mô tả |
| --- | --- | --- |
| `apiKeys.allowSameAsMe` | `false` | Có cho phép cấp key cá nhân không giới hạn phạm vi với quyền "giống quyền của tôi" hay không (luôn giữ `false` ở production) |
| `apiKeys.personalMaxDays` | `0` (không giới hạn) | Thời hạn tối đa của key cá nhân (`1..365` ngày; cả `0` và `null` trong cấu hình đều có nghĩa không giới hạn, hiển thị là `null` trên API và giao diện) |
| `apiKeys.personalDefaultDays` | `90` | Thời hạn mặc định khi tạo key cá nhân (không được vượt quá `personalMaxDays`) |
| `apiKeys.idleDisableDays` | `0` (tắt) | Số ngày không hoạt động trước khi tự động vô hiệu hóa (`8..365` ngày; `0` hoặc `null` tắt quy tắc) |

Thay đổi các công tắc route như `systemApiKeyRoutes`, `keyAdministrationRoutes` và `inboxChannel` yêu cầu khởi động lại ứng dụng.

> [!WARNING]
> **Không tùy tiện bật `allowSameAsMe: true`**: API key xác thực qua `x-api-key`, trong khi phiên `/device` của CLI dùng `Authorization: Bearer`. Khi bật key cá nhân không giới hạn phạm vi, một key như vậy có thể gọi `GET /api/auth/list-sessions` để đọc raw session token và leo thang thành phiên đăng nhập đầy đủ thông qua `Authorization: Bearer`.

Mã nguồn phía máy chủ có thể phân giải `scopedApiKeysToken`, `systemApiKeysToken`, `memberApiKeysToken` và `idleApiKeysToken` từ `@nocobase/app-plugin-api-keys/server`. Vô hiệu hóa một người dùng sẽ hủy hiệu lực ngay toàn bộ API key của họ nhờ kiểm tra trạng thái trực tiếp; khi xóa cứng người dùng thông qua `userAdministrationService.remove()` tầng thấp, hãy gọi `removeUserApiKeys(connection, userId, configIds)` bên trong `beforeUserRemovalToken` để dọn luôn các bản ghi khóa.

## Quản lý người dùng, lời mời và phạm vi người dùng

### Bảo trì tài khoản, lời mời và các ranh giới

`@nocobase/app-plugin-users` được đăng ký sau Authentication, Authorization và API Keys trong `server/plugins.ts` và `client/plugins.ts`, đi kèm các trang có thể tách mã nguồn `/settings/users`, `/settings/users/create`, `/settings/users/:userId/edit` và trang công khai `/invite/:token`.

| Năng lực | HTTP route và yêu cầu truy cập | Điểm vào phía máy chủ |
| --- | --- | --- |
| Danh bạ và bảo trì tài khoản | `/api/users/*` (yêu cầu xác thực và quyền tài nguyên `users` tương ứng; **bắt buộc** `Idempotency-Key` cho thao tác ghi) | `userManagementServiceToken` (`@nocobase/app-plugin-users/server/tokens`) |
| Lưu nguyên tử hồ sơ và vai trò | `PATCH /api/users/:userId` (bắt buộc `Idempotency-Key`) | Cập nhật đồng thời hồ sơ và vai trò đa phạm vi trong một giao dịch duy nhất |
| Tạo, gửi lại và thu hồi lời mời | `POST /api/users/invitations`, `POST /api/users/invitations/:invitationId/resend`, `DELETE /api/users/invitations/:invitationId` | `UserManagementService.invite(...)`, `defineUsersConfig()` (`invitations.mailer`) |
| Tra cứu và chấp nhận lời mời | `POST /api/users/invitations/lookup` (công khai), `POST /api/users/invitations/accept` (`auth.optional()`) | Đưa người dùng mới hoặc hiện có tham gia qua token lời mời và gán vai trò |
| Phạm vi vai trò tùy chỉnh | `GET /api/users/options`, `PUT /api/users/:userId/roleScopes/:scope` | `userRoleScopeRegistryToken` (`assertCanAdminister`, `assertCanDelete`, `onDelete`) |
| Sự kiện trạng thái tài khoản | Thông báo nỗ lực tối đa sau khi commit | `userAccountEventsToken.subscribe(listener)` với các loại sự kiện `'disabled' \| 'enabled' \| 'deleted'` |
| Tùy chọn cá nhân | `/api/users/me/preferences/*` (`auth.required()` + `requireSignInSession()`, không cần quyền `users`) | `userPreferencesServiceToken`, `resolveUserLocale(...)` |

Ba ranh giới quan trọng trong thực tế:

- **Bắt buộc `Idempotency-Key`**: Khi `repositoryIdempotencyToken` đang hoạt động trong mẫu mặc định, các endpoint ghi người dùng chuẩn (tạo, sửa, xóa, vô hiệu hóa, kích hoạt lại, thay thế vai trò, đặt lại mật khẩu, thu hồi phiên) sẽ từ chối yêu cầu thiếu `Idempotency-Key` với mã `400 OPERATION_KEY_REQUIRED`. Các endpoint lời mời và tùy chọn cá nhân không yêu cầu header này.
- **Điều kiện tiên quyết để xóa tài khoản**: Phạm vi vai trò `app` mặc định tích hợp sẵn chỉ cài đặt `assertCanDelete`, chưa có `onDelete` để dọn dữ liệu bảng nghiệp vụ. Do đó, gọi `DELETE /api/users/:userId?confirm=true` sẽ trả về `400 USER_DELETION_NOT_CONFIGURED` cho đến khi phạm vi vai trò của ứng dụng cài đặt đủ cả hai. Thao tác xóa của quản trị viên giữ lại một bản ghi định danh đã vô hiệu hóa (tombstone) nhằm bảo toàn khóa ngoại nghiệp vụ, và email cũng như tên đăng nhập ban đầu sẽ không thể tái sử dụng.
- **Gửi lại lời mời và trả về liên kết**: Email lời mời ưu tiên dùng `mailers` dùng chung của ứng dụng; khi gọi `resend`, chỉ người mời ban đầu mới nhận lại được `inviteUrl` có thể chia sẻ, và chỉ khi `invitation.data` trống.

> [!IMPORTANT]
> **Tuyệt đối không sửa trực tiếp lược đồ các bảng thuộc quyền sở hữu của plugin xác thực**: Bất cứ khi nào nghiệp vụ cần thêm thuộc tính thành viên (như mã nhân viên, chức danh hay tùy chọn phê duyệt), hãy tạo một bảng nghiệp vụ riêng liên kết qua `userId`. Để tùy biến trang quản lý thành viên hoặc hành vi endpoint, hãy tách đơn vị tương ứng qua [Tùy biến mã nguồn](../../plugins/delivery/source-customization.md).

### Khởi tạo tài khoản demo trong dữ liệu mẫu

Các tài khoản demo và thao tác gán vai trò trực tiếp nên được đăng ký vào `sampleDataToken` bên trong `boot()` của một server provider (các Seed thông thường chạy trong ngữ cảnh cơ sở dữ liệu bị giới hạn nên không gọi được đầy đủ dịch vụ nghiệp vụ):

```ts
// server/providers/demo-users.ts
import type { Application } from '@nocobase/app-server/application';
import { sampleDataToken } from '@nocobase/app-server/sample-data';
import { userManagementServiceToken } from '@nocobase/app-plugin-users/server/tokens';
import { ServiceProvider } from '@nocobase/service-provider';

export class DemoUsersProvider extends ServiceProvider<Application> {
  readonly name = 'demo-users';

  boot(): void {
    const container = this.app.container;

    container.resolve(sampleDataToken).register({
      name: 'sales/demo-users',
      packageName: 'my-app', // Tên package trong package.json của ứng dụng
      async run() {
        const users = container.resolve(userManagementServiceToken);
        await users.create({
          name: 'Alice Chen',
          username: 'alice',
          email: 'alice@example.com',
          password: 'demo12345',
          roleScopes: { app: ['sales-engineer'] },
        });
      },
    });
  }
}
```

### Bộ chọn phạm vi người dùng và tùy chọn cá nhân

Khi một quy trình nghiệp vụ cần cấu hình người phê duyệt, người nhận thông báo hoặc quy tắc cộng tác viên, hãy lưu trực tiếp mảng JSON chuẩn `[{ type, params }]` và tái sử dụng năng lực phạm vi người dùng (user scope):

- **Phân giải và mở rộng phía máy chủ**: Phân giải `userScopeServiceToken` từ `@nocobase/app-plugin-users/server/tokens`, gọi `resolve()`, `validate()` hoặc `explain()` để tính ra danh sách ID thành viên hiệu lực, hoặc gọi `register()` trong các plugin cơ cấu tổ chức để bổ sung loại điều kiện mới (tích hợp sẵn: `users` và `role`):

```ts
import { userScopeServiceToken } from '@nocobase/app-plugin-users/server/tokens';

// Phân giải phạm vi người dùng bên trong dịch vụ máy chủ hoặc route handler
const userIds = await container
  .resolve(userScopeServiceToken)
  .resolve(record.approvers, {
    connection: transaction,
    subjectId: requesterId,
  });
```

- **Tùy chọn cá nhân và thành phần ghép cặp phía frontend**: Khi tác vụ nền gửi thông báo hoặc email, hãy đọc ngôn ngữ ưa thích của người nhận bằng `resolveUserLocale(...)` được export từ `@nocobase/app-plugin-users/server`. Ở phía frontend, sử dụng `<UserScopePicker />` từ `@nocobase/app-plugin-users/client` và `useUserPreference(key, { defaultValue })` từ `@nocobase/app-plugin-users/client/preferences`.

## Các phần mở rộng xác thực tùy chọn và Enterprise

### Đăng nhập và thông báo qua nền tảng làm việc ở bản Professional (Feishu / DingTalk / WeCom)

Template ứng dụng Professional và Enterprise cài sẵn `@nocobase/app-plugin-feishu` (`type: 'feishu'`), `@nocobase/app-plugin-dingtalk` (`type: 'dingtalk'`) và `@nocobase/app-plugin-wecom` (`type: 'wecom'`). Cả ba đều có `edition: "pro"` và `pluginPolicy: "preinstall-only"`. Các plugin này không tạo bảng; trước khi được đăng ký, `@nocobase/im-platform` hiển thị lệnh kích hoạt của chúng trong menu `+` ở trang cài đặt xác thực.

- **Đăng ký và cấu hình**: Chạy `pnpm nocobase plugin register feishu`, `dingtalk` hoặc `wecom` (tự động đăng ký cả phía máy chủ và client) rồi khởi động lại. Sau đó cấu hình trực tuyến trong **System settings › Authentication** với hiệu lực tức thì, hoặc khai báo dưới `auth.authenticators.<name>` trong `config.yml` và truyền khóa bí mật (`appSecret` / `clientSecret` / `secret`) từ biến môi trường bằng `defineAuthConfig({ env: ... })`.
- **Nhiều ứng dụng và đăng nhập trong ứng dụng khách**: Mỗi nền tảng hỗ trợ nhiều authenticator (`multiple: true`), nhưng chỉ một authenticator trên mỗi nền tảng được tự động đăng nhập trong ứng dụng khách (`inApp.enabled: true` với Feishu và WeCom, `inApp.mode: 'oauth' | 'microapp'` với DingTalk). DingTalk bắt buộc có `corpId` khi dùng `signUp: 'create'` hoặc `inApp.mode: 'microapp'`.
- **Kênh thông báo tương ứng**: Mỗi plugin đồng thời đăng ký một kênh thông báo cùng loại (`type` của `notification.channels.<name>` là `feishu` / `dingtalk` / `wecom`, trường `authenticator` ghi tên authenticator). Kênh dùng lại thông tin xác thực của authenticator đó, và không thể xóa authenticator khi vẫn còn kênh tham chiếu đến nó.

### LDAP và Active Directory

Để kết nối OpenLDAP hoặc Active Directory, hãy đăng ký `@nocobase/app-plugin-auth-ldap`, thêm `defineLdapConfig()` trong `server/config/ldap.ts`, và đổi `defaults` trong `server/config/auth.ts` thành một hàm để tiêm `ldap(runtime)`:

```ts
// server/config/auth.ts
import { defineAuthConfig } from '@nocobase/app-plugin-authentication/server';
import { ldap } from '@nocobase/app-plugin-auth-ldap/server';

export default defineAuthConfig({
  defaults: (runtime) => ({
    authenticators: {
      username: { type: 'username', enabled: true, displayUsername: false },
      'api-key': { type: 'api-key', enabled: true },
      bearer: { type: 'bearer', enabled: true },
    },
    plugins: [ldap(runtime)],
  }),
});
```

- Ở phía client, truyền `authentication({ signInMethods: ['ldap'] })` trong `client/plugins.ts` rồi nối `useLdapSignInMethod()` và `useLdapLogin()` vào trang đăng nhập của bạn.
- Giao thức `ldap://` không mã hóa bị từ chối mặc định (hãy dùng `ldaps://` hoặc StartTLS trừ khi đặt tường minh `allowInsecureTransport: true`). Plugin cung cấp `authLdapServiceToken` (`testConnection`, `onBeforeSignIn`, `onSignIn`) và hỗ trợ ánh xạ DN nhóm thư mục sang bộ quyền khi đăng nhập.

### Mã xác minh và xác thực nâng cao (step-up verification)

Để sử dụng mã xác minh SMS, liên kết số điện thoại (`userPhones`) và xác thực lại cho thao tác nhạy cảm, hãy đăng ký `@nocobase/app-plugin-verification` sau các plugin xác thực, API key và thông báo:

- Cấu hình kênh SMS và giới hạn tần suất bằng `defineVerificationConfig(...)` (kết hợp với [Cache](cache.md) dùng chung để đếm chính xác trong triển khai đa instance).
- Phân giải `verificationServiceToken` để đăng ký ngữ cảnh nghiệp vụ (`registerScene`), kiểm tra mã (`verify`), hoặc tiêu thụ header `X-Verification-Token` qua `registerStepUpPurpose` và `consumeStepUp`.
- Plugin cung cấp bốn API và các client hook mà không kèm sẵn trang giao diện đầy đủ hay route đăng nhập/đặt lại mật khẩu qua SMS; mã xác minh luôn được gửi qua `sendTransient()` và không bao giờ lưu xuống cơ sở dữ liệu.

### Enterprise platform SSO và identity provider

Trong mô hình triển khai đa ứng dụng Enterprise, ứng dụng chính có thể bật `@nocobase/app-plugin-identity-provider` (`defineSsoConfig`, `identityAuthPlugins`) làm nhà cung cấp danh tính OIDC nội bộ, trong khi các ứng dụng con bật `@nocobase/app-plugin-platform-sso` (`platformAuthOptions`, `signInMethodsToken.hideProvider`) để tiếp nhận đăng nhập một lần toàn nền tảng gọn gàng. Các plugin này đảm nhiệm đăng nhập thống nhất giữa ứng dụng chính và ứng dụng con, hoàn toàn độc lập với authenticator khai báo `oidc` tổng quát dùng cho các IdP bên ngoài.

## Tài liệu liên quan

- Phân quyền trang và thao tác, quy tắc dữ liệu bốn lớp và lớp bảo vệ route: [Phân quyền](authorization.md)
- Route API tùy chỉnh, kiểm tra đầu vào, ghi dữ liệu bất biến và hợp đồng OpenAPI: [Định tuyến](routes.md)
- Hook phiên đăng nhập frontend, hành động đăng nhập và lớp bảo vệ route phía client: [Xác thực và phân quyền](../client/auth.md)
- Tách mã nguồn trang và endpoint xác thực hoặc quản lý người dùng để tùy biến: [Tùy biến mã nguồn](../../plugins/delivery/source-customization.md)
- Cấu hình phương thức đăng nhập, API key và tài khoản thành viên trên giao diện quản trị: [Sổ tay › Xác thực](../../../manual/foundation/authentication.md), [Sổ tay › Người dùng](../../../manual/foundation/users.md)
