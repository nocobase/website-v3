---
title: Configuration
metaDescription: "Master the two browser-side configuration channels in NocoBase 3: read server-published config via app.config.public.get(), declare browser-only code hooks and defaults with client/config/ and ClientAppConfig, and understand default template shell config and server client.* overrides."
---

When building browser UIs, you typically run into two kinds of settings that should not be hardcoded inside components:

1. **Public switches or thresholds owned by the server** (such as whether a module is enabled in the current environment, or the default page size): operators maintain them in `config.yml`, environment variables, or the admin UI. The frontend only needs safe read-only access without ever exposing server secrets or internal connection parameters to the browser.
2. **Code-level settings that only exist in the browser** (such as custom title formatter callbacks, Better Auth client plugin arrays, and default shell title, logo, and sidebar layout): these can contain functions or object instances that cannot be expressed in YAML, yet must be read consistently and overridden on demand across the frontend.

To prevent leaking sensitive data while keeping these two distinct categories separate, NocoBase 3 provides two strictly isolated read channels on `ClientApplication`'s `app.config`:

| API | Source and scope | Typical examples |
| --- | --- | --- |
| `app.config.public.get(path, defaultValue?)` | Read-only values explicitly published by server config sections via `public: true`, plus runtime metadata `i18n.defaultLocale`, `app.displayName`, and `app.version` | `feature.enabled`, `feature.pageSize`, `i18n.defaultLocale` |
| `app.config.get(path, defaultValue?)` | Client defaults (plugin `defineClientPlugin({ config })` and host `client/config/index.ts`), overlaid with runtime shell overrides from server `server/config/client.ts` | `feature.formatTitle`, `app.title`, `api.baseURL`, `layout.sidebarVariant` |

Choosing a channel comes down to one boundary: **any parameter that operators or administrators manage via `config.yml`, environment variables, or the admin UI (whether consumed by the server or the browser) belongs in [Server > Configuration](../server/configuration.md) with `public: true`**. Reserve `client/config/` for non-serializable browser-only code hooks and application shell defaults.

## Dual-channel payload injected into initial HTML

When the server renders the SPA entry HTML, it serializes both channels separately into `<script id="nocobase-runtime-config" type="application/json">`. Below is a real runtime payload (with `feature.pageSize` updated online to `25` and the `example` sample plugin installed):

```json
{
  "version": 1,
  "config": {
    "personalSettings": { "openMode": "page" },
    "app": {
      "title": "NocoBase Configuration Demo App",
      "basePath": "/main"
    },
    "systemSettings": { "entry": "sidebar" },
    "layout": { "sidebarVariant": "sidebar" },
    "api": { "baseURL": "/main/api" }
  },
  "public": {
    "feature": {
      "enabled": true,
      "pageSize": 25
    },
    "example": {
      "enabled": true,
      "pageSize": 4
    },
    "auth": {
      "emailAndPassword": { "enabled": true }
    },
    "i18n": { "defaultLocale": "en-US" },
    "app": {
      "displayName": "Configuration Demo App",
      "version": "3.0.0-beta.15"
    }
  }
}
```

Notice the strict separation:

- The `config` channel carries only server `client.*` shell appearance overrides and runtime-derived mount paths (`app.basePath`, `api.baseURL`), which merge with browser `client/config/` and are read via `app.config.get()`.
- The `public` channel carries only fields explicitly marked `public: true` plus public app metadata. Non-public fields such as `timeoutMs` and `secret: true` fields such as `apiSecret` and `secrets.keys` never appear in the HTML.

## Reading server-published config (`app.config.public`)

Continuing with the `feature` section from [Server > Configuration](../server/configuration.md), after marking `enabled` and `pageSize` with `public: true` in `server/config/feature.ts`, augment `PublicAppConfig` on the client (either in a dedicated `client/config/public.ts` or alongside `ClientAppConfig` in `client/config/feature.ts`):

```ts
// client/config/feature.ts (PublicAppConfig module augmentation)
declare module '@nocobase/app-client' {
  interface PublicAppConfig {
    feature: {
      enabled?: boolean;
      pageSize?: number;
    };
  }
}
```

Read those values in any React component or client service via `useClientApplication()`:

```tsx
import { useClientApplication } from '@nocobase/app-client';

export function useFeaturePublicConfig() {
  const app = useClientApplication();
  return {
    // Passing a default falls back silently if unpublished, without needing an extra has() check
    enabled: app.config.public.get('feature.enabled', true),
    pageSize: app.config.public.get('feature.pageSize', 20),
  };
}
```

Keep two safeguards in mind:

- **Never read server-published keys with `app.config.get()`**: calling `app.config.get()` on a published server path throws an error in development reminding you to use `app.config.public.get()`, and returns `undefined` or the default value in production.
- **Omitting a default value emits a development warning**: if you call `app.config.public.get('feature.enabled')` without a second argument and the server has not published that path, development mode logs a warning to help catch a missing `public: true`.

## Declaring browser-only code-level config (`client/config/`)

When your application needs to manage browser-only code-level configuration containing callbacks, object instances, or client plugin arrays (such as a custom title formatter `formatTitle(item)`), add a section file under `client/config/` and augment `ClientAppConfig` for the same path autocompletion and type safety as `PublicAppConfig`:

```ts
// client/config/feature.ts
import { defineAppConfig, type AppConfigFactory } from '@nocobase/app-client';

export interface FeaturePreviewItem {
  readonly id: string;
  readonly title: string;
  readonly summary: string;
}

export interface FeatureClientConfig {
  readonly labelPrefix: string;
  readonly minQueryLength: number;
  readonly formatTitle: (item: FeaturePreviewItem) => string;
}

declare module '@nocobase/app-client' {
  interface ClientAppConfig {
    feature: FeatureClientConfig;
  }

  interface PublicAppConfig {
    feature: {
      enabled?: boolean;
      pageSize?: number;
    };
  }
}

const feature: AppConfigFactory<FeatureClientConfig> = defineAppConfig(() => ({
  labelPrefix: '#',
  minQueryLength: 2,
  formatTitle: (item) => `#${item.id} ${item.title.trim()}`,
}));

export default feature;
```

Register it in `defaultAppConfigs({ ... })` inside `client/config/index.ts` (keeping all built-in shell sections):

```ts
// client/config/index.ts
import { defaultAppConfigs, type AppConfigFactory } from '@nocobase/app-client';
import type { AuthConfig } from '@nocobase/app-plugin-authentication/client';
import api from './api.js';
import app from './app.js';
import auth from './auth.js';
import feature from './feature.js';
import { layout, systemSettings } from './shell.js';

const defaultConfigs: AppConfigFactory<{
  auth: AuthConfig;
  app: ReturnType<typeof app>;
  api: ReturnType<typeof api>;
  feature: ReturnType<typeof feature>;
  systemSettings: ReturnType<typeof systemSettings>;
  layout: ReturnType<typeof layout>;
}> = defaultAppConfigs({
  auth,
  app,
  api,
  feature,
  systemSettings,
  layout,
});

export default defaultConfigs;
```

You can then read the full section or nested paths with full type safety in any component or client service:

```tsx
const app = useClientApplication();
const featureClientConfig = app.config.get('feature');
const labelPrefix = app.config.get('feature.labelPrefix');
```

Client `defineAppConfig((runtime) => ...)` receives the runtime context (allowing `resolveAppUrl()` to adapt to any mount subpath) and does not provide server `env`, `secret`, or database `writable` capabilities. If your app installs a client plugin that ships its own `config`, the host only needs to create a same-named file when overriding its default hooks or options (see [Developing plugins > Configuration extensions](../../plugins/extensions/configuration.md)).

## Default template `client/config/` layout and server overrides

The default template's `client/config/` directory contains two completely different kinds of files, and only the first participates in `AppConfig` merging:

| Category | Files | Responsibility and runtime behavior |
| --- | --- | --- |
| **Shell config sections (in `defaultAppConfigs`)** | `app.ts`, `api.ts`, `auth.ts`, `shell.ts`, `index.ts` | Declares default shell configuration (`app`, `api`, `auth`, `systemSettings`, `layout`), whose appearance and layout keys can be overridden at runtime by server `server/config/client.ts` |
| **Static navigation and icon customization** | `app-menu.ts`, `settings-menu.ts`, `header-menu.ts`, `menu-icons.ts` | Static code modules imported directly by the frontend layout to control primary navigation, settings menus, header actions, and custom icon mappings; not part of `AppConfig` (see [Pages and menus](pages-and-menus.md)) |

Each of the five built-in shell sections has a clear scope:

- `app` (`app.ts`): application title, logo variants (`light`, `dark`, `mark`, `markDark`), `favicon`, and background watermark.
- `api` (`api.ts`): API base URL derived via `resolveAppUrl('/api')` for the active mount prefix.
- `auth` (`auth.ts`): Better Auth client options and custom browser-side authenticator parameters.
- `systemSettings` (`shell.ts`): System settings entry placement (`sidebar`, `header`, `none`) and global toggle (`enabled`).
- `layout` (`shell.ts`): sidebar style (`sidebar`, `floating`, `inset`) and sidebar footer settings (`sidebarFooter`).

### Runtime overrides from the server `client` section

The default template defines the server-side `client` section in `server/config/client.ts` (every declared field is `writable`, `apply: 'live'`, `liveMode: 'read-on-use'`) and injects the resolved values into the `config` channel of `<script id="nocobase-runtime-config">` on HTML responses, overriding matching defaults from `client/config/app.ts` and `client/config/shell.ts`.

When administrators adjust the app name, branding, default color scheme, or navigation layout in **System settings › Appearance**, the UI writes to server `client.*` through a protected endpoint and takes effect immediately:

![System settings › Appearance: edit app name, default language, branding assets, and theme preset online; saving writes to the runtime store for server/config/client.ts and overrides client/config/ defaults in initial HTML](/assets/develop/configuration/app-client-appearance-zh.png)

- **Paths overridable via `config.yml` or System settings › Appearance**: `app.title`, `app.defaultColorScheme`, `app.defaultTheme`, `app.logo.{light,dark,mark,markDark}`, `app.favicon`, `app.watermark`, `personalSettings.openMode`, `systemSettings.entry`, and `layout.sidebarVariant` (Professional and Enterprise also expose `layout.sidebarFooter.{title,subtitle,href}`).
- **Edition boundary**: Community edition does not declare custom footer fields in `server/config/client.ts` and the shell ignores them; custom sidebar footer copy and links are available in Professional and Enterprise.
- **Never put sensitive values or business/plugin config into `client.*`**: `client.*` is injected into frontend HTML in plaintext and is meant solely for shell appearance and layout. Declare business and plugin runtime settings in their own server sections and publish safe fields via `public: true`.

## Related documentation

- Server config declarations, environment variables, and live updates: [Server > Configuration](../server/configuration.md)
- Dual-side zero-template plugin config and overrides: [Developing plugins > Configuration extensions](../../plugins/extensions/configuration.md)
- Client container, providers, and HTML injection: [Services and container](services-and-container.md), [Configuration loading](../../framework/configuration-loading.md)
- Built-in sections and `client.*` dictionary: [Configuration reference](../../reference/configuration.md)
