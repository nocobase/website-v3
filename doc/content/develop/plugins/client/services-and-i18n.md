---
title: Client services and localization
metaDescription: Register browser-side plugin services through ServiceProviders and Tokens, bridge subscriptions into React, ship ten-language Client locales, and apply the explicit useTranslation('<package name>') namespace rule.
---

Plugins can contribute application-scoped browser services through Client `ServiceProvider` classes and ship their own browser translations under `client/locales/`. This guide covers both sides: registering and subscribing to a Client service, and organizing plugin-owned Client localization with explicit namespace rules.

For React Context display state, see [React Context and providers](context-and-providers.md). For application-level client service organization and container fundamentals, see [Client services](../../app/client/client-services.md) and [Service container](../../framework/service-container.md). For Server-side translations, see [Background jobs and server localization](../server/background-jobs-and-i18n.md).

## Client services and ServiceProviders

Use a Client `ServiceProvider` (`serviceProviders` in `defineClientPlugin()`) for container registrations, connections, listeners, timers, and cleanup tied to the application lifecycle. Keep page-local loading state in React, and keep shared React Context in `reactProviders` (a component named `SomethingProvider` belongs in `reactProviders`, not `serviceProviders`).

The Client startup sequence is `register all → boot all → finalize render configuration → validate Runtime → start all → ready all`. Startup failures and `app.shutdown()` clean up Providers in reverse order.

Always reuse the host application's HTTP client through `useApiClient()` in React or `apiClientToken` in container-managed code rather than creating a second API client. Read Client-owned config via `app.config.get()` and Server-exposed browser values via `app.config.public.get()` (typed by augmenting `PublicAppConfig` from `@nocobase/app-client`).

### Define the service and original Token

In this example, `@nocobase/app-plugin-announcements` shares an in-memory revision counter so multiple pages refresh when an announcement is saved. Create `client/services/changes.ts` (paths are relative to the plugin root; keep `@nocobase/service-provider`, `react`, and `@nocobase/app-client` in `peerDependencies`):

```ts
import {
  createServiceToken,
  type ServiceToken,
} from '@nocobase/service-provider';

export interface AnnouncementChanges {
  getSnapshot(): number;
  subscribe(listener: () => void): () => void;
  notifySaved(): void;
}

export const announcementChangesToken: ServiceToken<AnnouncementChanges> =
  createServiceToken<AnnouncementChanges>(
    '@nocobase/app-plugin-announcements/changes',
  );

export class DefaultAnnouncementChanges implements AnnouncementChanges {
  private revision: number = 0;
  private readonly listeners: Set<() => void> = new Set();

  public readonly getSnapshot = (): number => this.revision;

  public readonly subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  public notifySaved(): void {
    this.revision += 1;
    for (const listener of this.listeners) listener();
  }

  public dispose(): void {
    this.listeners.clear();
  }
}
```

`getSnapshot()` returns a stable value until `notifySaved()` fires, letting React detect updates cleanly. Only the owning Provider calls `dispose()`; keep it out of the consumer interface.

### Register and clean up through a Provider

Add `client/providers/announcements.ts`:

```ts
import type { ClientApplication } from '@nocobase/app-client';
import { ServiceProvider } from '@nocobase/service-provider';

import {
  announcementChangesToken,
  DefaultAnnouncementChanges,
} from '../services/changes.js';

export class AnnouncementChangesProvider extends ServiceProvider<ClientApplication> {
  public readonly name: string = '@nocobase/app-plugin-announcements/changes';
  private changes: DefaultAnnouncementChanges | undefined;

  public override register(): void {
    this.app.container.singleton(announcementChangesToken, () => {
      this.changes = new DefaultAnnouncementChanges();
      return this.changes;
    });
  }

  public override async shutdown(): Promise<void> {
    this.changes?.dispose();
    this.changes = undefined;
  }
}
```

Record only instances created by this Provider (or use `this.app.container.resolveIfCreated(token)`) so `shutdown()` never instantiates an unused service just to clean it up, and never disposes shared host services.

Export Provider constructors from `client/providers/index.ts` (never instantiate classes or wrap constructors in dynamic imports) and pass `serviceProviders` to `defineClientPlugin()` in `client/plugin.ts`:

```ts
import type { ClientServiceProviderConstructor } from '@nocobase/app-client/plugins';
import { AnnouncementChangesProvider } from './announcements.js';

const serviceProviders: readonly ClientServiceProviderConstructor[] = [
  AnnouncementChangesProvider,
];

export default serviceProviders;
```

### Subscribe from React and expose the public contract

Create `client/hooks/use-announcement-revision.ts`:

```ts
import { useService } from '@nocobase/app-client';
import { useSyncExternalStore } from 'react';

import { announcementChangesToken } from '../services/changes.js';

export function useAnnouncementRevision(): number {
  const changes = useService(announcementChangesToken);
  return useSyncExternalStore(
    changes.subscribe,
    changes.getSnapshot,
    changes.getSnapshot,
  );
}
```

`useService()` resolves the singleton; `useSyncExternalStore()` subscribes and automatically unsubscribes on unmount. Call `changes.notifySaved()` only after an authorized save API succeeds, never inside `finally` or on cancellation. Reload page data using standard cancellation-safe request logic; see [Data requests and forms](../../app/client/data-requests-and-forms.md).

Preserve the plugin factory default export in `client/index.ts` and expose the Token, contract type, and hook:

```ts
export { default } from './plugin.js';
export { announcementChangesToken } from './services/changes.js';
export type { AnnouncementChanges } from './services/changes.js';
export { useAnnouncementRevision } from './hooks/use-announcement-revision.js';
```

Consumers import the original Token or hook from `@nocobase/app-plugin-announcements/client` and register the plugin factory in `client/plugins.ts`. Importing a hook alone does not register its ServiceProvider. See [Manifest and public exports](../start/manifest-and-exports.md).

### Test Client ServiceProvider lifecycle and subscriptions

Test real registration, shared revisions, unmount cleanup, and `app.shutdown()` in `tests/client/service-provider.test.tsx`:

```tsx
import { renderWithApp } from '@nocobase/app-testing/client';
import { act, screen } from '@testing-library/react';
import type { ReactElement } from 'react';
import { expect, it, vi } from 'vitest';

import { useAnnouncementRevision } from '../../client/hooks/use-announcement-revision.js';
import plugin from '../../client/index.js';
import { announcementChangesToken } from '../../client/services/changes.js';

function Revision({ id }: { id: string }): ReactElement {
  return <output data-testid={id}>{useAnnouncementRevision()}</output>;
}

it('shares revisions and releases listeners on shutdown', async () => {
  const view = await renderWithApp(
    <>
      <Revision id='a' />
      <Revision id='b' />
    </>,
    { plugins: [plugin()] },
  );
  const changes = view.app.container.resolve(announcementChangesToken);
  act(() => changes.notifySaved());
  expect(screen.getByTestId('a').textContent).toBe('1');
  expect(screen.getByTestId('b').textContent).toBe('1');

  const listener = vi.fn();
  const stop = changes.subscribe(listener);
  stop();
  act(() => changes.notifySaved());
  expect(listener).not.toHaveBeenCalled();

  changes.subscribe(listener);
  view.unmount();
  await view.app.shutdown();
  changes.notifySaved();
  expect(listener).not.toHaveBeenCalled();
});
```

## Client localization

Plugins own translations for their own UI and domain copy. The host App chooses which languages it exposes in its selector and owns language selection and persistence through `@nocobase/app-plugin-i18n`. Client (`client/locales/`) and Server (`server/locales/`) keep separate locale modules so browser bundles never import server resources.

### Create locale resources and ship all ten languages

Scaffold locale resources from the App root with `--with client.locales`:

```bash
pnpm create @nocobase/plugin@beta notice-i18n --with client.components --with client.locales
```

When adding localization to an existing plugin, provide all three pieces: resource files under `client/locales/`, the lazy loader manifest `client/locales/index.ts`, and `locales` in `defineClientPlugin()`. Declare `@nocobase/i18n` in `peerDependencies` because it holds shared React context and runtime state.

Define the key shape in `client/locales/en-US.ts` using semantic keys and `{{placeholder}}` interpolation:

```ts
import type { LocaleResource } from '@nocobase/i18n';

const enUS = {
  layout: 'Layout: {{mode}}',
  compact: 'Compact',
  comfortable: 'Comfortable',
};

export type NoticeI18NResource = LocaleResource<typeof enUS>;
export default enUS;
```

Type every other locale file against the complete resource type (never `PartialLocaleResource`), so any newly added key fails typechecking until translated everywhere:

```ts
// client/locales/zh-CN.ts
import type { NoticeI18NResource } from './en-US.js';

const zhCN: NoticeI18NResource = {
  layout: '布局：{{mode}}',
  compact: '紧凑',
  comfortable: '舒适',
};

export default zhCN;
```

NocoBase 3 plugins ship all ten supported BCP 47 locale tags in both `client/locales/` and `server/locales/`, even if an individual App exposes only a subset:

| Locale key | Language | Example `layout` | `compact` | `comfortable` |
| --- | --- | --- | --- | --- |
| `en-US` | English | `Layout: {{mode}}` | `Compact` | `Comfortable` |
| `zh-CN` | Simplified Chinese | `布局：{{mode}}` | `紧凑` | `舒适` |
| `zh-TW` | Traditional Chinese (Taiwan) | `版面配置：{{mode}}` | `緊湊` | `舒適` |
| `ja-JP` | Japanese | `レイアウト：{{mode}}` | `コンパクト` | `ゆったり` |
| `es-ES` | Spanish (Spain) | `Diseño: {{mode}}` | `Compacto` | `Cómodo` |
| `pt-BR` | Portuguese (Brazil) | `Layout: {{mode}}` | `Compacto` | `Confortável` |
| `fr-FR` | French | `Disposition : {{mode}}` | `Compacte` | `Confortable` |
| `de-DE` | German | `Layout: {{mode}}` | `Kompakt` | `Komfortabel` |
| `vi-VN` | Vietnamese | `Bố cục: {{mode}}` | `Gọn` | `Thoải mái` |
| `id-ID` | Indonesian | `Tata letak: {{mode}}` | `Ringkas` | `Nyaman` |

Keep each language behind a lazy dynamic import in `client/locales/index.ts` (never eagerly import all dictionaries at startup):

```ts
import type { LocaleLoaders } from '@nocobase/i18n';

const locales: LocaleLoaders = {
  'en-US': () => import('./en-US.js'),
  'zh-CN': () => import('./zh-CN.js'),
  'zh-TW': () => import('./zh-TW.js'),
  'ja-JP': () => import('./ja-JP.js'),
  'es-ES': () => import('./es-ES.js'),
  'pt-BR': () => import('./pt-BR.js'),
  'fr-FR': () => import('./fr-FR.js'),
  'de-DE': () => import('./de-DE.js'),
  'vi-VN': () => import('./vi-VN.js'),
  'id-ID': () => import('./id-ID.js'),
};

export default locales;
```

Use exact BCP 47 keys (`zh-TW`, not `zh_TW` or `zh-Hant`), keep `{{placeholders}}` and product names intact, and map all ten locales for date or calendar libraries such as `date-fns` (`enUS`, `zhCN`, `zhTW`, `ja`, `es`, `ptBR`, `fr`, `de`, `vi`, `id`). Libraries that ship shared translations (such as `@nocobase/i18n`) follow the same ten-language completeness rule.

### The plugin namespace rule (`useTranslation('<package name>')`)

A plugin's i18n namespace is always its exact `package.json#name`, matching `packageName` in both Client and Server declarations. Never invent a short alias or borrow the App's package name. Lookup starts in the plugin namespace and falls back through the App namespace and `@nocobase/i18n` base resources.

Always use `@nocobase/i18n/client` rather than binding directly to `react-i18next`, and apply the explicit namespace rule based on where the component renders:

- **Exported components and hooks** rendered by an App or sibling plugin MUST bind the plugin namespace explicitly with `useTranslation('<package name>')` (or `withNamespace(NS, Component)`), because namespace scope follows the React render tree rather than file ownership.
- **Ejectable pages** listed in `nocobase.ejectable.client` MUST also call `useTranslation('<package name>')` explicitly whenever the page renders text of its own, because once ejected into the App's `client/overrides/` it renders outside the plugin's route wrapper. Composition-only pages and redirects omit `useTranslation` and let child components translate their own text. See [Ejectable pages and API routes](../delivery/ejectable-units.md).
- **Internal non-ejectable plugin routes and React Providers** inherit the plugin namespace automatically from the route contribution, though passing the package namespace constant explicitly is always safe.

```tsx
import { useTranslation } from '@nocobase/i18n/client';
import type { ReactElement } from 'react';

const NOTICE_NS = '@nocobase/app-plugin-notice-i18n';

export function NoticeLabel(): ReactElement {
  const { t } = useTranslation(NOTICE_NS);
  return <p>{t('layout', { mode: t('comfortable') })}</p>;
}
```

Binding a namespace selects which dictionary to read; it never registers resources. The host App must still register the plugin's Client factory in `client/plugins.ts`. A component-only package without a Client plugin entry should accept translated labels through props, or provide a locales-only Client factory for the App to register.

### App product wording overrides

An App can customize plugin wording without editing plugin source by adding an `overrides` entry in its own locale files:

```ts
// my-app/client/locales/zh-CN.ts
export default {
  overrides: {
    '@nocobase/app-plugin-notice-i18n': {
      comfortable: '宽松',
    },
  },
};
```

Overrides express App-specific product wording; missing or broken translations still belong in the plugin's own locale files.

### Verify Client translations and language switching

Test components against the real test runtime from `@nocobase/i18n/testing` (never mock `@nocobase/i18n/client`). The test runtime is strict and throws if a key is missing from the fallback chain, even when `defaultValue` is provided.

Omit `namespace` on `TestI18nProvider` when testing exported components or ejectable pages so the test proves they bind their own package namespace explicitly:

```tsx
import { renderWithApp } from '@nocobase/app-testing/client';
import {
  createTestI18nRuntime,
  TestI18nProvider,
} from '@nocobase/i18n/testing';
import { act, render, screen } from '@testing-library/react';
import { expect, it } from 'vitest';

import { NoticeLabel } from '../../client/components/plugin-component.js';
import plugin from '../../client/index.js';
import locales from '../../client/locales/index.js';

it.each([
  ['en-US', 'Layout: Comfortable'],
  ['zh-CN', '布局：舒适'],
])('renders the plugin namespace in %s', async (locale, text) => {
  await renderWithApp(<NoticeLabel />, { plugins: [plugin()], locale });
  expect(screen.getByText(text)).toBeInTheDocument();
});

it('updates a mounted component when the language changes', async () => {
  const runtime = await createTestI18nRuntime({
    namespaces: { '@nocobase/app-plugin-notice-i18n': locales },
  });
  render(
    <TestI18nProvider runtime={runtime}>
      <NoticeLabel />
    </TestI18nProvider>,
  );
  expect(screen.getByText('Layout: Comfortable')).toBeInTheDocument();
  await act(async () => {
    await runtime.changeLanguage('zh-CN');
  });
  expect(screen.getByText('布局：舒适')).toBeInTheDocument();
});
```

Run checks, register the plugin, and verify language switching in the live App:

```bash
pnpm --filter @nocobase/app-plugin-notice-i18n format
pnpm --filter @nocobase/app-plugin-notice-i18n check
pnpm nocobase plugin register @nocobase/app-plugin-notice-i18n --no-install --dry-run
pnpm nocobase plugin register @nocobase/app-plugin-notice-i18n --no-install
pnpm build
```

In an independent App, rely on plugin typechecks and behavior tests (`pnpm i18n:check` is a NocoBase source-repository script rather than a universal App command). Also confirm that built locale modules remain lazy chunks inside `dist/`.
