---
title: Client localization
metaDescription: Organize client translations in NocoBase 3, keep client/locales/system/ read-only, override plugin copy in application locale files, register locales in locales/index.ts, and verify with pnpm nocobase locales check.
---

Use `client/locales/` to organize application copy and reuse the built-in translation and language-switching mechanisms so menus, forms, empty states, and error feedback stay consistent across languages. For appearance and theme presets, see [Themes and styles](themes-and-styles.md); for server-produced messages and outbound notifications, see [Server localization](../server/localization.md).

## With an agent

```text
Please complete English and Chinese copy for the project feature.

Keep client/locales/system/ untouched and place all business copy in client/locales/en-US.ts and client/locales/zh-CN.ts.
Cover menus, buttons, field hints, empty states, and success and error feedback without visible translation keys.
Format numbers and dates for the current language without changing stored values or business time-zone rules.
Reuse the existing language controls, preserve saved user preferences, and check default behavior in a fresh browser context.
Run pnpm nocobase locales check, typecheck, and app-locale-coverage tests, verify both languages in the browser, and report anything unverified.
```

## Locale files and the read-only system directory

### Keep copy in application locale files

| Location | Responsibility |
| --- | --- |
| `client/locales/system/*.ts` | **Read-only template copy** (shell, `auth.*` sign-in pages, shared components, homepage), replaced during template upgrades |
| `client/locales/en-US.ts` | Application English copy; spreads `system/en-US.ts`, adds business groups and `overrides`, and exports `AppResource` |
| `client/locales/zh-CN.ts` | Matching Chinese copy typed as `AppResource`, so missing or extra keys fail TypeScript compilation |
| `client/locales/index.ts` | Browser locale registry (`LocaleLoaders`) with one dynamic `import()` per language |
| `server/locales/` | Server-produced text (`AppServerResource`) and `server/locales/index.ts` loaders |

Never edit `client/locales/system/` or add business keys inside it: template upgrades replace `system/` directly so upstream shell copy stays current without touching your business copy.

Writing a top-level group in `client/locales/en-US.ts` or `zh-CN.ts` replaces the same-named system group rather than deep-merging it. When extending or rewording keys in a shared group such as `navigation`, `actions`, or `appearance`, spread the system group first:

```ts
// client/locales/en-US.ts (excerpt)
import type { LocaleResource } from '@nocobase/i18n';
import systemEnUS from './system/en-US.js';

const enUS = {
  ...systemEnUS,
  navigation: {
    ...systemEnUS.navigation,
    projects: 'Projects',
  },
  projects: {
    title: 'Projects',
    count_one: '{{count}} project',
    count_other: '{{count}} projects',
    create: {
      success: 'Created project "{{name}}"',
    },
  },
};

export type AppResource = LocaleResource<typeof enUS>;
export default enUS;
```

```ts
// client/locales/zh-CN.ts (excerpt)
import type { AppResource } from './en-US.js';
import systemZhCN from './system/zh-CN.js';

const zhCN: AppResource = {
  ...systemZhCN,
  navigation: {
    ...systemZhCN.navigation,
    projects: '项目',
  },
  projects: {
    title: '项目',
    count_one: '{{count}} 个项目',
    count_other: '{{count}} 个项目',
    create: {
      success: '已创建项目“{{name}}”',
    },
  },
};

export default zhCN;
```

Use `useTranslation()` from `@nocobase/i18n/client` inside React components (never import directly from `react-i18next` or `i18next`):

```tsx
import { useTranslation } from '@nocobase/i18n/client';

export function ProjectCount({ count }: { count: number }) {
  const { t } = useTranslation();
  return <span>{t('projects.count', { count })}</span>;
}
```

Use interpolation (`{{name}}`, `{{count}}`) for complete sentences rather than concatenating translated fragments, and define both `_one` and `_other` suffixes for pluralized keys so every locale keeps the same structure. When memoizing derived columns, options, or Zod schemas with `useMemo`, include `t` in the dependency array so labels update immediately on language switches.

### Override plugin copy without editing installed packages

Text rendered by a plugin (menus, settings titles, buttons) lives in that plugin's own i18n namespace. To reword plugin copy for your product, add an `overrides` block grouped by plugin package name inside your application locale files (`client/locales/en-US.ts`, `client/locales/zh-CN.ts`, and any other locale you ship) instead of modifying `client/locales/system/` or files under `node_modules/`:

```ts
// client/locales/zh-CN.ts (excerpt)
const zhCN: AppResource = {
  ...systemZhCN,
  // Application feature groups...
  overrides: {
    '@nocobase/app-plugin-users': {
      nav: { users: '成员' },
    },
  },
};
```

Overrides are applied after all namespaces register, so application wording always takes precedence. Because `en-US.ts` defines `AppResource`, adding `overrides` to `en-US.ts` requires matching keys in `zh-CN.ts` (and vice versa) so type checking passes. Inspect a plugin's published locale resource (such as `node_modules/<package-name>/dist/client/locales/en-US.js`) to verify its public keys before overriding.

### Format localized data and handle server copy

Read the active locale with `useLocale()` from `@nocobase/i18n/client` and build `Intl.NumberFormat`, `Intl.DateTimeFormat`, and `Intl.Collator` formatters inside `useMemo` depending on `locale`. Locale formatting and business time zones are separate concerns: switching language must never mutate stored dates or turn date-only values into shifted timestamps.

Map API status codes and stable `reason` fields to application translations rather than showing raw server `error.message` strings to end users. For server-generated errors, emails, and notifications, place translations in `server/locales/` and translate outbound messages into the recipient's locale; see [Server localization](../server/localization.md).

## Register locales and configure defaults

### Register languages in locales/index.ts

The application's own `client/locales/index.ts` determines which languages appear in the browser language picker; shipping a translation file inside a plugin alone never adds a language to the application.

To add a language (for example `ja-JP`):

1. Create `client/locales/system/ja-JP.ts` (copied and translated from an existing system file) and `client/locales/ja-JP.ts` spreading `./system/ja-JP.js`. Annotate it with `AppResource` so missing keys fail type checking (or `PartialLocaleResource<typeof enUS>` from `@nocobase/i18n` while translating incrementally).
2. Register a dynamic loader in `client/locales/index.ts` so the browser downloads only the active locale:

```ts
// client/locales/index.ts
import type { LocaleLoaders } from '@nocobase/i18n';

const locales: LocaleLoaders = {
  'en-US': () => import('./en-US.js'),
  'zh-CN': () => import('./zh-CN.js'),
  'ja-JP': () => import('./ja-JP.js'),
};

export default locales;
```

3. If server-generated text should also support the language, add `server/locales/ja-JP.ts` (typed as `AppServerResource`) and register its loader in `server/locales/index.ts`.
4. Map the language in `interfaceDateLocale` inside `client/components/date-picker.tsx` to its `date-fns` locale so calendar month names match the interface language.

### Check client and server parity with locales check

Run the built-in CLI check after adding or removing a language on either side:

```bash
pnpm nocobase locales check
```

This command compares the locale keys registered in `client/locales/index.ts` and `server/locales/index.ts` and exits nonzero if any language is declared on only one side. A client-only language can still switch in the browser (the server falls back to English and the language control shows an informational notice), while `locales check` reports the intentional mismatch. Note that `locales check` checks registered language lists, not key-by-key translation completeness.

### Configure the default language and runtime switching

Set the default startup locale in `config.yml` (overridable via `APP_DEFAULT_LOCALE`, or live without a restart in **System settings › Appearance**):

```yaml
i18n:
  defaultLocale: zh-CN
```

Startup locale resolution follows:

```text
visitor's saved localStorage choice  →  i18n.defaultLocale  →  en-US
```

The browser's `navigator.language` is intentionally not used, and defaults are never written to `localStorage` as user selections so updating `defaultLocale` immediately applies to visitors who have not explicitly picked a language. Missing keys fall back in order:

```text
active language  →  i18n.defaultLocale  →  en-US
```

`@nocobase/app-plugin-i18n` powers the account menu language switcher (`client/layouts/components/language-switcher.tsx`). Read the current locale with `useLocale()`. If custom UI needs to switch languages programmatically and persist the choice, call `useAppLocale()` from `@nocobase/app-plugin-i18n/client` rather than `useLocale().setLocale` (which changes only in-memory UI state). Keep `useSyncServerLocale()` in `client/layouts/app-layout.tsx` so the server session stays aligned with supported browser choices.

## Verify translations

Run locale coverage, parity, and type checks from the application root:

```bash
pnpm exec vitest run tests/client/app-locale-coverage.test.ts
pnpm exec tsc -p tsconfig.json --noEmit
pnpm nocobase locales check
```

- `tsc` catches keys missing from or extra in sibling locale files (`AppResource` structure mismatch), but does not verify that keys passed to `t('...')` exist.
- `tests/client/app-locale-coverage.test.ts` scans literal `t('...')` calls, route titles, and dynamic key prefixes across `client/` and fails on missing translations.
- Check every supported language in the browser without reloading: inspect menus, empty states, validation messages, `aria-label` attributes, plural counts, date pickers, and overridden plugin copy, and verify `defaultLocale` in a fresh private window without clearing existing users' saved preferences.
