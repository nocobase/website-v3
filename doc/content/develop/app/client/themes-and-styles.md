---
title: Themes and styles
metaDescription: Style NocoBase 3 interfaces with semantic theme tokens, customize compact and default presets, register custom presets in client/theme/theme-presets.ts, and configure brand and appearance settings.
---

Build business interfaces with the application's existing shadcn components and semantic theme tokens. Change colors, spacing, fonts, and radii in the theme files so lists, forms, and dialogs adapt together. NocoBase UI Library components and business blocks follow the same component conventions.

The product catalog example uses default template `1.0.0-beta.85`. It includes a product list, an edit dialog, and three presets. Product edits stay in memory and reset on reload; appearance preferences use the template's browser storage mechanism. You can [run the example](#example-source-and-setup) before trying each feature.

## Color modes and theme presets

Appearance has two independent settings:

- **Color mode**: `light`, `dark`, or `system`, selecting the light or dark rules. `system` follows the operating system.
- **Theme preset**: the palette, fonts, density, radii, and shadows. Each preset supports both light and dark modes. Selecting a preset does not change the color mode.

The Default template ships two presets that share the same colors (32 core tokens plus 4 status tokens), fonts, shadows, and `--app-content-max-width` (`1440px`), differing only in density:

| Preset ID | Label | Role | `--spacing` | `--radius` | Line heights |
| --- | --- | --- | --- | --- | --- |
| `compact` | Compact | First in `themePresets`: default and fallback | `0.225rem` | `0.5rem` | Tighter than Tailwind defaults |
| `default` | Spacious | Roomier alternative; also defines bare `:root` and `:root.dark` fallbacks in `default.css` | `0.25rem` | `0.5rem` | Tailwind defaults |

`default` is a historical preset ID, not an instruction to select a default automatically, which is why it is labeled **Spacious**. The example below also registers a custom `brand` preset.

These files belong to the application template and are maintained inside your application:

| File | Purpose |
| --- | --- |
| `client/theme/themes/*.css` | Preset CSS variables for light, dark, and `.theme-preview` rules |
| `client/styles.css` | Preset imports (`default.css` first) and Tailwind token mappings |
| `client/theme/theme-presets.ts` | Preset registry (`id` and `labelKey`), read by both the client UI and `server/config/client.ts` |
| `client/theme/theme-provider.tsx`, `theme-context.ts`, `theme-account.tsx` | `AppThemeProvider`, `useAppTheme()`, and `ThemeAccountSync` for account-synced preferences and cross-tab sync |
| `client/theme/theme-settings.tsx`, `client/pages/me/appearance.tsx` | Account menu **Theme** submenu and **Personal settings › Preferences** preview cards |
| `client/theme/theme-preferences.ts` | Storage keys, configured defaults, and `initializeTheme()` called at startup |

`AppThemeProvider` is already registered at the application root. Business components consume its state; they need neither another provider nor another run of `shadcn init` or `shadcn apply`.

## Build components with theme tokens

### Colors and interaction states

Choose classes by purpose rather than a fixed color. The catalog panel uses `bg-card text-card-foreground`, with `text-muted-foreground` for supporting text:

```tsx
// client/pages/products/index.tsx: panel markup inside the component
<section className='overflow-hidden rounded-lg border border-border bg-card text-card-foreground shadow-sm'>
  <div className='flex flex-col gap-2 border-b border-border p-6'>
    <h2 className='font-heading text-lg font-semibold'>{t('products.inventory')}</h2>
    <p className='text-sm text-muted-foreground'>{t('products.editHint')}</p>
  </div>
  <DataTable columns={columns} data={products} pagination={false} getRowId={(product) => product.id} />
</section>
```

`DataTable` is the application's existing table component; `columns` and `products` are defined in this page. See the [product page source](https://github.com/nocobase/docs-examples-v3/blob/d2a4fc7ef80558996299c2475abeefe049aa6874/apps/themes-and-styles/client/pages/products/index.tsx) for imports, column definitions, and data.

Select surface and foreground classes together:

| Purpose | Classes |
| --- | --- |
| Page | `bg-background text-foreground` |
| Cards and panels | `bg-card text-card-foreground` |
| Floating surfaces | `bg-popover text-popover-foreground` |
| Primary actions | `bg-primary text-primary-foreground` |
| Supporting text | `text-muted-foreground` |
| Dividers and error text | `border-border`, `text-destructive` |

Reuse existing buttons, inputs, and dialogs, which already handle hover, focus, and disabled states. For enumerated statuses, use `StatusBadge` (`#components/status-badge`), which reads `--status-success`, `--status-success-background`, `--status-warning`, and `--status-warning-background` alongside `--primary` and `--muted`. When validation fails, set `aria-invalid` and show an error message rather than relying on color alone. See the [edit form source](https://github.com/nocobase/docs-examples-v3/blob/d2a4fc7ef80558996299c2475abeefe049aa6874/apps/themes-and-styles/client/pages/products/edit.tsx).

Select **Light → Compact** to inspect panels, the table, and status badges. Then select **Dark**: the same components use the dark tokens.

![Product list and semantic colors in the Compact preset](https://static-docs.nocobase.com/v3/core/themes-and-styles/compact-light.png)

### Spacing, radii, and fonts

Dimensions also use theme utilities. Above, `p-6` reads `--spacing`, `rounded-lg` reads `--radius`, and `shadow-sm` reads `--shadow-sm`. Use `font-heading` for headings, `font-sans` for body text, and `font-mono` for code or SKUs.

```tsx
// client/pages/products/index.tsx: contents of the SKU column
<code className='text-sm text-muted-foreground'>{row.original.sku}</code>
```

`text-sm` uses both a font-size token and a line-height token. Changing font sizes while retaining an unsuitable fixed height can clip input or button text, so check these controls when adjusting density.

Select **Spacious** to increase table and panel spacing while keeping the same colors. **Brand** also demonstrates serif headings and larger corners; see [Register a custom preset](#register-a-custom-preset).

![Product list in the Spacious preset](https://static-docs.nocobase.com/v3/core/themes-and-styles/default-light.png)

## Customize theme presets

### Change an existing preset

Edit its CSS file directly. The example changes `--spacing` in `compact.css` from the template's `0.225rem` to `0.21rem`:

```css
/* client/theme/themes/compact.css: a token in the existing rule */
:root[data-theme='compact'],
.theme-preview[data-theme='compact'] {
  /* Retain the other tokens. */
  --spacing: 0.21rem;
}
```

Selecting **Compact** tightens the product panels, buttons, and table, as shown in the [Compact screenshot](#colors-and-interaction-states). `.theme-preview` applies the same tokens to the appearance selector's thumbnails.

The template's Compact and Spacious presets share colors, fonts, and shadows; they differ in density, and `tests/client/theme-tokens.test.ts` enforces that colors, fonts, and shadows stay aligned between `compact.css` and `default.css`. Change both files when updating their shared palette or fonts. Add a separate preset when you want to retain a different appearance alongside them. Keep existing IDs: browser preferences, account preferences, and configuration refer to them.

[View the Compact preset source](https://github.com/nocobase/docs-examples-v3/blob/d2a4fc7ef80558996299c2475abeefe049aa6874/apps/themes-and-styles/client/theme/themes/compact.css)

### Register a custom preset

Copy a complete preset (`compact.css` or `default.css`) to `client/theme/themes/brand.css` and change the IDs in its selectors to `brand`. Retain all 32 color tokens, status tokens, and non-color tokens, then adjust the values you need. The excerpt below shows selected changes; the [complete Brand preset](https://github.com/nocobase/docs-examples-v3/blob/d2a4fc7ef80558996299c2475abeefe049aa6874/apps/themes-and-styles/client/theme/themes/brand.css) includes the remaining tokens.

```css
/* client/theme/themes/brand.css: excerpt */
:root[data-theme='brand'],
.theme-preview[data-theme='brand'] {
  /* Retain the remaining tokens from the complete preset. */
  --font-heading: var(--font-serif);
  --spacing: 0.25rem;
  --radius: 0.75rem;
  --primary: #0f766e;
  --primary-foreground: rgb(255 255 255);
  --accent: #f0fdfa;
  --accent-foreground: #115e59;
  --ring: var(--primary);
}

:root.dark[data-theme='brand'],
:root.dark .theme-preview[data-theme='brand'] {
  /* Retain the full set of dark color tokens. */
  --primary: #5eead4;
  --primary-foreground: #042f2e;
  --accent: #134e4a;
  --accent-foreground: #99f6e4;
  --ring: var(--primary);
}
```

Values are complete CSS colors: HEX, RGB, or OKLCH, without an additional `hsl()` wrapper. Adjust backgrounds and foregrounds together, covering light, dark, and `.theme-preview` selectors (including alias declarations such as `--font-heading: var(--font-sans)` and `--sidebar: var(--card)`). Do not include bare `:root` or `:root.dark` rules in the new preset: only `default.css` carries them.

Then connect the preset in three places:

1. Import it after the existing presets in `client/styles.css`, keeping `default.css` first:

   ```css
   @import './theme/themes/default.css';
   @import './theme/themes/compact.css';
   @import './theme/themes/brand.css';
   ```

2. Register it in `client/theme/theme-presets.ts`, keeping `compact` first (the first entry is the built-in fallback):

   ```ts
   // client/theme/theme-presets.ts
   export const themePresets = [
     { id: 'compact', labelKey: 'appearance.themes.compact' },
     { id: 'default', labelKey: 'appearance.themes.default' },
     { id: 'brand', labelKey: 'appearance.themes.brand' },
   ] as const;

   export type ThemePresetId = (typeof themePresets)[number]['id'];
   ```

3. Extend the application locale files while preserving existing translations (never edit `client/locales/system/`). The English entry is below; extend `systemZhCN.appearance` in `zh-CN.ts` the same way. See [Client localization](localization.md):

   ```ts
   // client/locales/en-US.ts: a field in the enUS object
   appearance: {
     ...systemEnUS.appearance,
     themes: { ...systemEnUS.appearance.themes, brand: 'Brand' },
   },
   ```

Once registered in `client/theme/theme-presets.ts`, the new preset automatically surfaces in all built-in appearance controls without modifying shell or settings components:

- **System settings › Appearance** (`/settings/appearance`): `server/config/client.ts` imports `themePresets` directly to build the allowed `client.app.defaultTheme` enum, so administrators can pick the new preset as the application default with a live thumbnail preview.
- **Personal settings › Preferences** (`/me/preferences`): renders every entry of `themePresets` as an isolated `.theme-preview` card.
- **Account menu › Theme**: lists every registered preset in registry order.

The [stylesheet entry](https://github.com/nocobase/docs-examples-v3/blob/d2a4fc7ef80558996299c2475abeefe049aa6874/apps/themes-and-styles/client/styles.css), [preset registry](https://github.com/nocobase/docs-examples-v3/blob/d2a4fc7ef80558996299c2475abeefe049aa6874/apps/themes-and-styles/client/theme/theme-presets.ts), and [locale sources](https://github.com/nocobase/docs-examples-v3/tree/d2a4fc7ef80558996299c2475abeefe049aa6874/apps/themes-and-styles/client/locales) contain the complete implementation.

Select **Brand**, then **Light** and **Dark**, to see the primary color, heading font, and radii change together.

![Brand preset in light mode](https://static-docs.nocobase.com/v3/core/themes-and-styles/brand-light.png)

![Brand preset in dark mode](https://static-docs.nocobase.com/v3/core/themes-and-styles/brand-dark.png)

## Read and change appearance at runtime

### Use useAppTheme for account-synced mode and preset switching

In current templates, import `useAppTheme()` from `client/theme/index.ts`. It returns `mode` (`'light' | 'dark' | 'system'`), `resolvedMode` (`'light' | 'dark'`), `preset`, `setMode()`, and `setPreset()`. Choices made through `useAppTheme()` apply immediately, update the browser's first-paint cache, and persist to the signed-in user's account preferences (`theme.mode` and `theme.preset` via `/api/users/me/preferences` managed by `ThemeAccountSync`):

```tsx
import { useAppTheme } from '../../theme/index.js';
import { themePresets } from '../../theme/theme-presets.js';
import { Button } from '#components/ui/button';

// Inside a component rendered under AppThemeProvider
const { mode, resolvedMode, preset, setMode, setPreset } = useAppTheme();

{(['light', 'dark', 'system'] as const).map((nextMode) => (
  <Button
    key={nextMode}
    variant={mode === nextMode ? 'default' : 'outline'}
    aria-pressed={mode === nextMode}
    onClick={() => setMode(nextMode)}
  >
    {t(`appearance.${nextMode}`)}
  </Button>
))}

{themePresets.map(({ id, labelKey }) => (
  <Button
    key={id}
    variant={preset === id ? 'default' : 'outline'}
    aria-pressed={preset === id}
    onClick={() => setPreset(id)}
  >
    {t(labelKey)}
  </Button>
))}
```

Use `resolvedMode` (or `resolvedTheme` from `next-themes`'s `useTheme()` when only reading the active browser mode) to detect whether light or dark colors are actually rendered in `system` mode; never check `mode === 'dark'` alone. Calling `useTheme().setTheme()` from `next-themes` updates only the current browser without saving to the signed-in account, so prefer `useAppTheme()` for user-facing controls.

Business components should never manipulate storage keys (`nocobase:<scope>:theme:color-scheme`, `nocobase:<scope>:theme:preset`) or `<html>` attributes directly, or keep a second copy of the appearance choice in local state.

![System mode with the applied light appearance](https://static-docs.nocobase.com/v3/core/themes-and-styles/system-light.png)

![Appearance panel showing Brand and its dark thumbnail](https://static-docs.nocobase.com/v3/core/themes-and-styles/appearance-preview.png)

[View the appearance controls source in the example app](https://github.com/nocobase/docs-examples-v3/blob/d2a4fc7ef80558996299c2475abeefe049aa6874/apps/themes-and-styles/client/pages/products/appearance-controls.tsx)

## Configure brand and appearance defaults

### Set default appearance and brand assets

Configure application defaults and branding in **System settings › Appearance**, through the CLI, or in `config.yml` under `client.app` and `client.layout` instead of editing `app-brand.tsx`, `sidebar-footer.tsx`, or `index.html`:

```bash
pnpm nocobase config set client.app.defaultColorScheme=dark client.app.defaultTheme=brand --json
```

```yaml
client:
  app:
    title: Acme Workspace
    defaultColorScheme: dark # light | dark | system
    defaultTheme: brand      # registered ID in client/theme/theme-presets.ts
    logo:
      light: /logo-light.svg
      dark: /logo-dark.svg
      mark: /mark.svg
      markDark: /mark-dark.svg
    favicon: /favicon.svg
    watermark: ''            # image path/URL, or '' for none; omit for default NocoBase geometry
  layout:
    sidebarVariant: sidebar  # sidebar | floating | inset
    sidebarFooter: default   # default | compact | false | { title, subtitle?, href? } (Pro and Enterprise)
```

`client.app.logo` accepts either a single path/URL or the `{ light, dark, mark, markDark }` object (`light`/`dark` for the expanded sidebar, `mark`/`markDark` for the collapsed icon sidebar and sign-in pages, with automatic fallback toward `light`). The server writes `title`, `favicon`, and the mark URL (`og:image`, `twitter:image`) into the initial HTML response so browser tabs and shared link previews display your brand before client JavaScript runs.

Do not replace `client.app.defaultColorScheme` or `client.app.defaultTheme` with a hard-coded `defaultTheme` prop on `AppThemeProvider`: startup (`initializeTheme()`) and React mounting could otherwise apply different defaults.

Open the product page in a fresh private window. **Dark** and **Brand** should be selected without saving an explicit user preference.

![A fresh browser using the configured dark Brand defaults](https://static-docs.nocobase.com/v3/core/themes-and-styles/configured-defaults.png)

Restore the example's initial configuration:

```bash
pnpm nocobase config set client.app.defaultColorScheme=system client.app.defaultTheme=compact --json
```

[View the example configuration](https://github.com/nocobase/docs-examples-v3/blob/d2a4fc7ef80558996299c2475abeefe049aa6874/apps/themes-and-styles/config.example.yml)

### Precedence of account preferences, browser cache, and defaults

Each setting (color mode and preset) resolves independently:

- For a signed-in user, `ThemeAccountSync` resolves their account's saved preference (`theme.mode`, `theme.preset`), falling back to `config.yml` defaults (`client.app.defaultColorScheme`, `client.app.defaultTheme`), then the built-in fallback (`system` and the first entry of `themePresets`, `compact`). Browser `localStorage` keys are scoped to the application mount path (`resolveAppBase()`) and paint the first frame before session preferences load.
- For a signed-out visitor or standalone example without account sync, resolution checks browser storage, then `config.yml`, then the built-in fallback.
- Invalid modes and unregistered preset IDs are ignored rather than throwing. Defaults are never written to storage as explicit user choices, so updating `config.yml` or **System settings › Appearance** immediately affects users who have not made a personal choice.

[View the preference resolution source](https://github.com/nocobase/docs-examples-v3/blob/d2a4fc7ef80558996299c2475abeefe049aa6874/apps/themes-and-styles/client/theme/theme-preferences.ts)

## Check the theme in use

After editing a preset, inspect actual pages in light mode, dark mode, and narrow layouts. Pay particular attention to body text, supporting text, primary buttons, keyboard focus, and dialogs. Check foreground/background contrast together; a successful CSS build cannot establish readability.

Select **Arc desk lamp**, clear the product name, enter `-1` as the price, and select **Save**. The dialog should retain the inputs, show both errors, and focus the name field. Correcting and saving updates the list; reloading restores the demonstration data. Escape cancels and returns focus to the product link that opened the dialog.

![Validation errors and focus in the light Brand preset](https://static-docs.nocobase.com/v3/core/themes-and-styles/brand-error-light.png)

![Validation errors and focus in the dark Brand preset](https://static-docs.nocobase.com/v3/core/themes-and-styles/brand-error-dark.png)

On narrow screens, the appearance controls stack vertically. The wide table scrolls within its own region rather than widening the whole page.

Run the theme and page tests and the type check from the example App's root:

```bash
pnpm exec vitest run tests/client/theme-tokens.test.ts tests/client/theme-preferences.test.ts tests/client/client-theme.test.tsx tests/client/app-locale-coverage.test.ts tests/client/products.test.tsx
pnpm exec tsc -p tsconfig.json --noEmit
```

These tests cover token completeness, preference fallbacks, switching, and form interactions. The example README provides the browser test command. Screenshots and automated assertions still need to be considered alongside a visual readability check.

## Example source and setup

The [complete example and README](https://github.com/nocobase/docs-examples-v3/tree/d2a4fc7ef80558996299c2475abeefe049aa6874/apps/themes-and-styles) require Node.js 24 or later and pnpm 11. Dependencies are locked in the committed `pnpm-lock.yaml`. Get the source in a separate directory:

```bash
git clone https://github.com/nocobase/docs-examples-v3.git
cd docs-examples-v3
git checkout d2a4fc7ef80558996299c2475abeefe049aa6874
cd apps/themes-and-styles
pnpm install --frozen-lockfile
pnpm nocobase config init --dialect sqlite --json
pnpm nocobase config check --json
pnpm dev
```

Append `products` to the application URL printed at startup: an application mounted at `/main/` serves the demo at `/main/products`. The demonstration page needs no sign-in. SQLite is used to run this standalone example; themes do not depend on a particular database or external service. Keep an existing application's configuration rather than initializing it again.

The README maps each usage to source files, supplies browser checks, and records verification scope. The catalog uses fixed English demonstration data and does not call a product API.
