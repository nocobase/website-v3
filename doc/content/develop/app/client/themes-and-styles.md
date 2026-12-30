---
title: Themes and styles
metaDescription: "Master NocoBase 3 frontend theming and Tailwind CSS v4 styling: theme presets and runtime CSS variables, semantic colors and surface layers, customizing brand primary colors and adding custom presets, reading and syncing appearance with useAppTheme, and running theme contract tests."
---

NocoBase 3 frontend styling is built on Tailwind CSS v4 and runtime semantic CSS variables. Colors, spacing, typography, line heights, border radii, and shadows are defined in theme stylesheets, so business pages, shadcn primitives, and NocoBase UI Library blocks switch smoothly across color modes and presets without rebuilding.

> [!TIP]
> If you only need to change the application title, logo, favicon, watermark, default appearance, or sidebar style, no code changes are required: administrators can configure them live in the UI (see [User manual › Appearance](../../../manual/foundation/appearance.md)) or set `client.*` in `config.yml` (see [Configuration reference](../../reference/configuration.md)). This page focuses on writing styled components, customizing theme code, and using the runtime appearance API.

## Theme architecture and how it works

`client/styles.css` wires theme preset variables into Tailwind CSS v4:

- **Runtime switching**: `AppThemeProvider` writes the active preset to `data-theme="<id>"` on `<html>`, while `next-themes` sets the `.light` / `.dark` class and `color-scheme`. `@theme inline` maps semantic utility classes directly to runtime CSS variables (for example `bg-card` compiles to `var(--card)` and `p-4` to `calc(var(--spacing) * 4)`).
- **Runtime shadow adapters**: Tailwind compiles named shadows into static values by default. `client/styles.css` resets `--shadow-2xs` through `--shadow-2xl` to `initial` inside `@theme` and redefines them with `@utility shadow-*` (`@apply shadow-(--shadow-*)`) so shadows remain runtime variables while preserving composition with `ring-*`.
- **Preset import order**: `client/styles.css` must import `@import './theme/themes/default.css'` before every other preset. Only `default.css` carries the bare `:root` and `:root.dark` fallback rules; all other presets follow it.

The default template ships two presets that share every color, font, and shadow and differ only in density and line height:

| Preset ID | UI label | Role | `--spacing` | Line height |
| --- | --- | --- | --- | --- |
| `compact` | Compact | First entry in `themePresets`; default and built-in fallback | `0.225rem` | Tighter than Tailwind defaults |
| `default` | Spacious | Roomier alternative preset | `0.25rem` | Tailwind default line heights |

`default` keeps its historical ID for compatibility with saved browser preferences and `config.yml`, while its UI label is **Spacious** rather than "Default"—do not relabel it back to "Default". Beyond adjusting `--spacing` and `--text-*--line-height`, `compact.css` applies density compensation to two fixed-pixel controls: `[data-slot='switch']` recalculates track `width` and `height` with `calc(var(--spacing) * ...)` for `default` and `sm` sizes, and `[data-slot='chart']:has(.recharts-pie)` restores `--spacing: 0.25rem` locally so fixed-radius pie rings do not become overly thin.

## Styling components with semantic tokens

### Semantic colors and surface layers

Always use semantic classes in business pages and components instead of hardcoded Tailwind palettes (such as `bg-blue-600` or `text-gray-500`) or hex values:

| Purpose | Recommended semantic class or variable | Avoid |
| --- | --- | --- |
| Page canvas | `bg-background` | `bg-white`, `bg-gray-50` |
| Cards and panels | `bg-card text-card-foreground` | `bg-white` |
| Overlays (dialogs, drawers, menus) | `bg-popover text-popover-foreground` | Hardcoded background colors |
| Muted surfaces and secondary text | `bg-muted`, `text-muted-foreground` | `bg-gray-100`, `text-gray-500` |
| Body text and primary actions | `text-foreground`, `bg-primary text-primary-foreground`, `text-primary` | `text-black`, `bg-blue-600` |
| Hover and highlighted items | `hover:bg-hover`, `bg-accent text-accent-foreground` | `hover:bg-gray-100` |
| Destructive actions and errors | `text-destructive`, `bg-destructive/10` (`/20` in dark) | `bg-red-500` |
| Borders, inputs, and focus rings | `border` (`border-border`), `border-input`, `ring-ring` | `border-gray-200` |
| Chart series | `fill-chart-1` to `fill-chart-5`, `var(--chart-1)` to `var(--chart-5)` | Hardcoded hex colors |
| Sidebar | `bg-sidebar`, `text-sidebar-foreground`, `border-sidebar-border` | Overriding `--card` inside the sidebar |

Follow four key color conventions:

- **Pick surfaces by elevation layer**: `bg-background` (page) -> `bg-card` (panels and cards) -> `bg-popover` (dialogs and dropdowns). Under the `inset` sidebar variant, the layout automatically remaps `--background` to `var(--card)` inside the content card, so semantic classes adapt across light mode, dark mode, and layout variants without manual `dark:` overrides.
- **No `--destructive-foreground` token**: destructive buttons and alerts use `text-destructive` over a translucent `bg-destructive/10` tint (`/20` in dark mode), so `--destructive` itself must maintain clear contrast on page, card, and popover surfaces.
- **Separate general borders from input borders**: `--border` is intentionally fainter than `--input` for cards, tables, and dividers; keep `border-input` on form controls so input boundaries stay legible.
- **Status badges and charts**: represent enumerated statuses with `<StatusBadge>` from `#components/status-badge` (`tone` of `'neutral'`, `'info'`, `'warning'`, or `'success'`, backed by `--status-success*` and `--status-warning*`) rather than a solid primary `<Badge>`. In Recharts `ChartConfig`, assign `'var(--chart-1)'` through `'var(--chart-5)'` (`--chart-1` tracks `var(--primary)` automatically).

### Spacing, typography, radius, shadows, and global styles

- **Stay on the theme scales**: use standard Tailwind utility scales (`p-4`, `gap-3`, `h-8`, `text-sm`, `rounded-md`, `shadow-sm`) so dimensions respond automatically to `--spacing`, `--text-*`, `--radius` (`rounded-sm` through `rounded-4xl` derive from `0.6x` to `2.6x` of `--radius`), and `--shadow-*`. The UI lint check built into `pnpm lint` flags hardcoded colors and arbitrary pixel values (such as `text-[13px]` or `p-[7px]`) in business pages; when a fixed measurement is genuinely required, add `// ui-component-exception: <reason>` on the preceding line.
- **Typography and content width**: `body`, `h1`–`h6`, and `code`/`pre` are already bound to `--font-sans`, `--font-heading`, and `--font-mono`. Maximum page content width is governed by `--app-content-max-width` (`1440px` by default, independent of `--spacing`); pages that need the full column declare `layout: 'fullWidth'` on their route (see [Pages and menus](pages-and-menus.md)).
- **Rely on global defaults in `client/styles.css`**: the stylesheet already standardizes pointer cursors on clickable controls (except disabled states), a unified 2px subtle focus ring (avoid overriding single controls with `focus-visible:ring-*`), table header and row hover surfaces (`--hover`), compact badge sizing, and scrollbars that reveal only while scrolling (`[data-scrolling]`). Add `.scroll-shown` to wide tables or boards that should always display a horizontal scrollbar.

## Customizing brand colors and adding presets

### Changing the brand primary color or built-in presets

If you only want to replace the default blue primary color with your own brand color, you do not need to create a new preset:

1. **Update both built-in preset files together**: change `--primary` and `--primary-foreground` (plus `--accent` / `--accent-foreground` if desired) in both the light and dark rules of `client/theme/themes/compact.css` and `client/theme/themes/default.css`. `--ring`, `--chart-1`, `--sidebar-primary`, and `--sidebar-primary-foreground` reference `var(--primary)` and follow automatically.
2. **Preserve the two-preset parity contract**: `tests/client/theme-tokens.test.ts` requires `compact.css` and `default.css` to remain identical in both light and dark rules except for dimension tokens (`--spacing`, `--radius`, and `--text-*`). Always apply color, font, shadow, or `--app-content-max-width` updates to both files; when changing font stacks, keep `--font-heading` declared in every preset rule and include fallback fonts for the locales you support.
3. **Sync mobile browser chrome and bootstrap loader colors**: after changing the light or dark primary color, update `THEME_COLORS` in `client/theme/theme-preferences.ts`, `<meta name="theme-color">` in `index.html`, and the initial colors on `.app-bootstrap-loading` so the browser toolbar and first-paint spinner match your brand.

### Adding a custom theme preset

To add an extra selectable preset (for example `brand`), follow five steps. Note that `package.json#imports` defines **no `#theme/*` alias**, so import modules under `client/theme/` with relative paths.

1. **Create the stylesheet with all four exact selectors**: copy `compact.css` or `default.css` (matching your target density) to `client/theme/themes/brand.css` (the filename must match the preset ID using lowercase letters, digits, and hyphens). If you copied `default.css`, **remove its bare `:root` and `:root.dark` selectors**. Define all 32 core colors, 4 status colors, and all typography, spacing, radius, shadow, and content-width tokens in the light rule, and all 32 core colors plus 4 status colors in the dark rule. Keep the four selectors exact (including single quotes, which `theme-tokens.test.ts` checks literally):

```css
/* client/theme/themes/brand.css */
:root[data-theme='brand'],
.theme-preview[data-theme='brand'] {
  /* Copy all tokens from compact.css or default.css, then customize colors and radius */
  --primary: oklch(0.45 0.12 150);
  --primary-foreground: oklch(0.985 0.005 150);
  /* ... remaining core colors, status colors, fonts, text sizes, spacing, shadows, and --app-content-max-width */
}

:root.dark[data-theme='brand'],
:root.dark .theme-preview[data-theme='brand'] {
  --primary: oklch(0.72 0.13 150);
  --primary-foreground: oklch(0.18 0.02 150);
  /* ... all 32 dark core colors and 4 dark status colors */
}
```

2. **Import it in `client/styles.css`**: append the import after `default.css` and `compact.css`:

```css
@import './theme/themes/default.css';
@import './theme/themes/compact.css';
@import './theme/themes/brand.css';
```

3. **Register it in `client/theme/theme-presets.ts`**: append the entry while keeping `compact` first (the first entry is the built-in fallback expected by template tests). Both the UI switchers and `server/config/client.ts` read this array, so `ThemePresetId` and `client.app.defaultTheme` validation update automatically:

```ts
// client/theme/theme-presets.ts
export const themePresets = [
  { id: 'compact', labelKey: 'appearance.themes.compact' },
  { id: 'default', labelKey: 'appearance.themes.default' },
  { id: 'brand', labelKey: 'appearance.themes.brand' },
] as const;

export type ThemePresetId = (typeof themePresets)[number]['id'];
```

4. **Add translated labels in `client/locales/*.ts`**: extend `appearance.themes` in `en-US.ts`, `zh-CN.ts`, and any other locale files. **Always spread the system group first** so you do not wipe out the rest of the built-in appearance copy (see [Internationalization](i18n.md)):

```ts
// client/locales/en-US.ts
const enUS = {
  ...systemEnUS,
  ...fileUi,
  appearance: {
    ...systemEnUS.appearance,
    themes: {
      ...systemEnUS.appearance.themes,
      brand: 'Brand Green',
    },
  },
};
```

5. **Reuse built-in switchers and sync browser chrome if needed**: once registered, the account menu's Theme submenu and the thumbnail preview cards under **Personal settings › Preferences** (powered by `.theme-preview[data-theme='brand']`) automatically list the new preset without custom UI. If the new preset becomes your default with a different primary color, update `THEME_COLORS` and `index.html` as described above.

### Removing a custom preset

To remove a custom preset cleanly, delete four places together: its entry in `client/theme/theme-presets.ts`, its `@import` in `client/styles.css`, the `client/theme/themes/<id>.css` file, and its `appearance.themes.<id>` locale keys. Update `client.app.defaultTheme` in `config.yml` or Appearance settings if it still references the removed ID; stale IDs cached in browsers are ignored automatically on startup and fall back to the default preset without migration. Avoid removing or reordering the built-in `compact` and `default` presets.

## Reading and switching appearance at runtime

### Using useAppTheme and resolution precedence

`AppThemeProvider` is mounted in the `'root'` layer (`name: 'theme'`) by `client/react-providers.ts`. Components read and change appearance through `useAppTheme()`:

```tsx
import { Button } from '#components/ui/button';
import { useAppTheme } from '../theme/index.js';

export function ThemeQuickSwitch() {
  const { mode, resolvedMode, setMode, preset, setPreset } = useAppTheme();

  return (
    <Button
      variant="outline"
      onClick={() => setMode(resolvedMode === 'dark' ? 'light' : 'dark')}
    >
      {preset} ({mode})
    </Button>
  );
}
```

- **Use `useAppTheme()`, not `useTheme()`**: `client/theme/index.ts` also re-exports `useTheme()` from `next-themes`, but `useTheme().setTheme()` updates only the current browser locally and does not save to the signed-in account. Always call `useAppTheme()` to change appearance, and never manipulate storage keys or `<html>` attributes directly.
- **Do not pass `defaultTheme` directly to `AppThemeProvider`**: `initializeTheme()` runs before React mounts and cannot see React props, causing a visible flash on mount. Configure defaults via `client.app.defaultColorScheme` and `client.app.defaultTheme` in `config.yml` or **System settings › Appearance**.

Color mode and preset each resolve independently in this priority order:

| Priority | Color mode (`mode`) | Theme preset (`preset`) |
| --- | --- | --- |
| 1. Signed-in account preference | User preference `theme.mode` | User preference `theme.preset` |
| 2. Browser cache (signed out or first paint) | Valid mode in `localStorage` | Registered preset ID in `localStorage` |
| 3. Application defaults | `client.app.defaultColorScheme` | `client.app.defaultTheme` |
| 4. Built-in fallback | `system` | First entry in `themePresets` (`compact`) |

### First-paint initialization, account sync, and tab isolation

- **Flash-free startup**: `client/index.tsx` calls `initializeTheme(resolveAppBase(), presetIds)` synchronously before React mounts, reading base-path-scoped keys (`nocobase:<scope>:theme:color-scheme` and `nocobase:<scope>:theme:preset`, isolating multiple apps on the same origin) to set `<html>` attributes and `<meta name="theme-color">` immediately while clearing invalid cached values.
- **Bidirectional account sync**: `ThemeAccountSync` mounted by `AppLayout` syncs `theme.mode` and `theme.preset` with `@nocobase/app-plugin-users/client/preferences` (`useUserPreferenceStore`). A user with no saved preference falls back to the application defaults rather than inheriting whatever a previous user chose in the same browser.
- **Signed-in cross-tab isolation and rollback on failure**: while a user is signed in, `AppThemeProvider` suppresses cross-tab `StorageEvent` listeners so another tab signed into a different account cannot hijack the active page's appearance through shared `localStorage` (guest sessions still sync across tabs). If saving account preferences fails, `ThemeAccountSync` reports an error through `useToaster()` and rolls back to the previously saved mode and preset.

## Verification and troubleshooting

After modifying theme tokens, presets, or styling rules, run three checks:

1. **Run the theme and locale contract tests**:

```bash
pnpm exec vitest run \
  tests/client/theme-tokens.test.ts \
  tests/client/theme-preferences.test.ts \
  tests/client/client-theme.test.tsx \
  tests/client/app-locale-coverage.test.ts
pnpm lint
pnpm typecheck
```

`theme-tokens.test.ts` verifies that every registered preset defines all 32 core colors and non-color tokens, matches all four selectors identically, keeps `compact` and `default` identical outside dimension tokens, and compiles `client/styles.css` with Tailwind to confirm colors, fonts, sizes, spacing, radii, and shadows all resolve to runtime `var(--...)` variables. `pnpm lint` catches hardcoded colors and arbitrary pixel sizes in business pages.

2. **Inspect the built-in interactive fixture**: with `pnpm dev` running, open `<app-base-url>/tests/fixtures/theme-tokens.html` (for example `http://127.0.0.1:13000/main/tests/fixtures/theme-tokens.html`). It renders the sidebar, theme submenu, buttons, inputs, overlays, cards, chart palette, and all radii and shadows on one page while sharing storage keys with the running app.
3. **Spot-check contrast and density**: switch across light and dark modes and between `compact`, `default`, and any custom presets in the running app, checking text and `--primary-foreground` readability, at least `3:1` contrast for chart series against `--card`, plus switches, dialogs, status badges, and mobile layouts.

## Related docs

- shadcn Base UI conventions, global React Providers, and UI Library integration: [Frontend components](components.md)
- Dual-channel client configuration and `server/config/client.ts` overrides: [Configuration](configuration.md)
- Maintaining `client/locales/` and extending system copy groups: [Internationalization](i18n.md)
- Full `client.app.*` and `client.layout.*` configuration dictionary: [Configuration reference](../../reference/configuration.md)
- Live admin configuration for branding, logos, watermarks, default appearance, and sidebar style: [User manual › Appearance](../../../manual/foundation/appearance.md)
