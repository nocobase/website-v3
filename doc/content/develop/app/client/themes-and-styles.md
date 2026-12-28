---
title: Themes and styles
metaDescription: "Style NocoBase 3 interfaces with semantic theme tokens and Tailwind CSS v4, understand compact vs default presets and density compensations, register custom presets, sync account preferences with useAppTheme, and configure branding and layout appearance."
---

NocoBase 3 styling is built on Tailwind CSS v4 and runtime semantic CSS variables. Colors, spacing, typography, radii, and shadows live in theme stylesheets so business pages, shadcn primitives, and NocoBase UI Library blocks adapt automatically across presets and color modes.

## Color modes and theme preset architecture

### Semantic token inventory and Tailwind v4 shadow mapping

`client/styles.css` imports presets in strict order—`@import './theme/themes/default.css'` **must come first** as the baseline, followed by `compact.css` and custom presets. It also resets `--shadow-*: initial` inside `@theme` and maps `@utility shadow-*` to `shadow-(--shadow-*)` so shadows stay runtime CSS variables.

Complete token inventory per preset:

| Scope | Count | Tokens |
| --- | --- | --- |
| Light block (79 total) | 32 core colors + 4 status + 3 auth brand + 40 scale/typography/shadow | 32 core colors (including `--hover` exposed as `bg-hover`), 4 status colors (`--status-success`, `--status-success-background`, `--status-warning`, `--status-warning-background`), 3 auth brand colors (`--auth-brand-background`, `--auth-brand-highlight`, `--auth-brand-muted`), 4 font stacks, `--spacing`, 26 `--text-*` size/line-height tokens, 7 `--shadow-*` tokens, `--app-content-max-width: 1440px`, `--radius: 0.5rem` |
| Dark block (36 total) | 32 core colors + 4 status | Dark overrides for all 32 core colors (including `--hover`) and 4 status colors |
| Global layout (`styles.css`) | Shell helpers | `--app-header-height: calc(var(--spacing) * 16)` and `.theme-preview` scale variables (`--preview-pad`, `--preview-gap`, `--preview-row`) |

### Differences between compact and default presets

The default template ships `compact` (default dense layout) and `default` (roomy layout):

- **Base density**: `default.css` sets `--spacing: 0.25rem`; `compact.css` sets `--spacing: 0.225rem`.
- **Component density compensations**: `compact.css` explicitly restores `--spacing: 0.25rem` on `[data-slot='switch']` and `[data-slot='chart']:has(.recharts-pie)` so switches and pie charts keep clean proportions.
- **Test contract**: `tests/client/theme-tokens.test.ts` allows `--spacing`, `--radius`, and `--text-*` to vary between presets (asserting `compact --spacing < default --spacing`) while enforcing identical non-dimension color and font tokens.

## Writing theme-aware components

### Colors, hover states, status badges, and interactive feedback

Use semantic classes only—never hardcode Tailwind palette hues (`bg-blue-600`) or hex colors (flagged automatically by `pnpm lint`):

- **Surfaces and text**: `bg-background`, `bg-card`, `bg-muted`, `text-foreground`, `text-muted-foreground`, `border-border`.
- **Hover states**: use `hover:bg-hover` (mapped to `--hover`) for table rows, menu entries, and interactive cards.
- **Enum statuses**: render statuses with `<StatusBadge tone="neutral | info | warning | success" />` (`#components/status-badge`) instead of solid primary `<Badge>`.

### Spacing, radius, typography, and scrollbars

- Use standard Tailwind scale utilities (`p-4`, `gap-3`, `rounded-md`, `text-sm`) rather than arbitrary pixel values (`p-[13px]`) so spacing and typography respond to presets.
- `client/styles.css` uses auto-hiding scrollbars (`[data-scrolling]`) by default; add the `.scroll-shown` utility class to wide tables or code containers that should keep scrollbars visible.

## Customizing and registering theme presets

### Modifying existing presets and theme-tokens tests

After editing `client/theme/themes/default.css` or `compact.css`, run `pnpm test` to verify `tests/client/theme-tokens.test.ts`:

- Confirms every registered preset defines all 32 core colors, all shared tokens, and matching `.theme-preview` selectors.
- Confirms Tailwind compiles color, font, size, spacing, shadow, and radius classes to `var(--...)`.

### Registering a custom preset and mobile theme-color

Add a new preset (for example `brand`) in five steps (note there is **no `#theme/*` import alias** in `package.json#imports`; use relative paths to `client/theme/`):

1. Create `client/theme/themes/brand.css` with `[data-theme='brand']`, `.dark[data-theme='brand']`, and `.theme-preview[data-theme='brand']`.
2. Import `@import './theme/themes/brand.css'` in `client/styles.css` after `default.css`.
3. Add the preset to `client/theme/theme-presets.ts` (read by both client settings and server `server/config/client.ts`):

```ts
// client/theme/theme-presets.ts
export const themePresets = [
  { id: 'compact', labelKey: 'appearance.themes.compact' },
  { id: 'default', labelKey: 'appearance.themes.default' },
  { id: 'brand', labelKey: 'appearance.themes.brand' },
] as const;
```

4. Add `appearance.themes.brand` translations in `client/locales/en-US.ts`, `client/locales/zh-CN.ts`, and `client/locales/ja-JP.ts`.
5. **Mobile browser toolbar tint**: `applyThemeColor()` in `client/theme/theme-preferences.ts` currently sets `<meta name="theme-color">` to `#002ad1` (light) / `#070707` (dark); update `THEME_COLORS` there if your brand hue changes.

## Reading and switching themes at runtime

### Using useAppTheme and account preference sync

`AppThemeProvider` mounts in the `'root'` layer (`name: 'theme'`) via `client/react-providers.ts`. Read and update mode or preset through `useAppTheme()`:

```tsx
import { useAppTheme } from '../theme/index.js';

export function ThemeQuickSwitch() {
  const { mode, resolvedMode, setMode, preset, setPreset } = useAppTheme();

  return (
    <button
      type="button"
      onClick={() => setMode(resolvedMode === 'dark' ? 'light' : 'dark')}
    >
      {preset} / {mode}
    </button>
  );
}
```

- **First-paint initialization**: `client/index.tsx` runs `initializeTheme(base, presets)` synchronously before React mounts, reading `nocobase:<encodedBase>:theme:color-scheme` and `nocobase:<encodedBase>:theme:preset` from `localStorage` or runtime defaults.
- **Signed-in sync**: `ThemeAccountSync` (mounted inside `AppLayout`) syncs `theme.mode` and `theme.preset` to `@nocobase/app-plugin-users/client/preferences` (`useUserPreferenceStore`).

### Cross-tab isolation and save-failure rollback

- **Signed-in cross-tab isolation**: while signed in, `AppThemeProvider` suppresses `localStorage` `StorageEvent` sync so another browser tab logged into a different account cannot hijack the active tab's appearance; anonymous tabs still sync.
- **Error rollback**: if persisting an account theme preference fails, `ThemeAccountSync` reports an error toast via `useToaster()` and reverts the UI to the previous mode and preset.

## Branding and layout configuration

### Title, multi-variant logo fallback chain, and watermarks

Configure branding under `client.app` in `config/config.yaml`:

```yaml
client:
  app:
    title: Acme Commerce
    defaultColorScheme: system # light | dark | system
    defaultTheme: compact
    logo:
      light: /assets/logo-light.svg
      dark: /assets/logo-dark.svg
      mark: /assets/mark.svg
      markDark: /assets/mark-dark.svg
    favicon: /assets/favicon.png
    watermark: "" # '' hides watermark; omit for default geometry; supports path, https URL, data:image/, or legacy boolean
```

Exact resolution rules:

- **Logo fallback chain**: `base = light ?? mark ?? dark ?? markDark`; `light = base`, `dark = dark ?? base`, `mark = mark ?? base`, and **`markDark` resolves as `markDark -> mark -> dark -> light`**. Setting any custom logo sets `customLogo: true` and hides the NocoBase marketing panel on auth pages.
- **Server HTML injection & `og:image`**: `runtime-html.ts` rewrites `<title>`, replaces `<link rel="icon">` (keeping `apple-touch-icon` and `mask-icon`), and populates `og:image` / `twitter:image` via **`mark -> light -> dark -> markDark`**. Inline `data:image/` works for `favicon` and client logos, **never for `og:image` / `twitter:image`**; root-relative paths become absolute URLs only when `app.publicOrigin` is configured.

### Sidebar variants, footer options, and public config boundaries

- **Sidebar variants**: `client.layout.sidebarVariant` accepts `'sidebar'`, `'floating'`, or `'inset'` (which remaps content surface variables).
- **Sidebar footer & edition gate**: `client.layout.sidebarFooter` accepts `'default'`, `'compact'`, `false`, or `{ title, subtitle?, href? }`. The **object form is enabled only in Pro and Enterprise editions**; Community silently falls back to `'default'`.
- **Config namespace**: `client.app.*` and `client.layout.*` are client-section keys read via `app.config.get(...)`, distinct from server-published `app.config.public.get(...)` (see [Services and container](services-and-container.md)).

## Verifying theme behavior

Run three checks after theme or branding changes:

1. Run `pnpm test` to verify `tests/client/theme-tokens.test.ts`.
2. Run `pnpm lint` to ensure business pages contain no hardcoded colors or arbitrary spacing values.
3. Inspect light/dark modes across `compact`, `default`, and custom presets on tables, switches, dialogs, status badges, and sign-in branding panels.

## Related documentation

- Component conventions, shadcn overrides, and UI Library integration: [Frontend components](components.md)
- Read runtime `client.app.*` branding and default theme configuration: [Configuration](configuration.md)
- Configure sidebar variants, page layouts, and navigation structure: [Pages and menus](pages-and-menus.md)
- Admin UI guide for logos, watermarks, default themes, and sidebar styles: [Manual › Appearance](../../../manual/foundation/appearance.md)
