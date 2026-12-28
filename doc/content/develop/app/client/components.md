---
title: Frontend components
metaDescription: "Follow NocoBase 3 shadcn Base UI conventions and pnpm lint UI checks, reuse PageHeader, DataTable, StatusBadge, FeedbackForm, PendingButton, and RouteDialog, use useToaster and non-route close guards, and maintain NocoBase UI Library source code."
---

NocoBase 3 follows the **shadcn Base UI (`base-nova`)** model: UI primitive source lives directly in your application's `client/components/ui/` directory and bundles alongside your pages.

## shadcn Base UI conventions and UI linting

### Base UI rules, semantic tokens, and icons

The default template's `components.json` configures `style: "base-nova"` and `iconLibrary: "lucide"` on top of `@base-ui/react` (not Radix UI):

- **Use `render` instead of `asChild`**: when rendering a `Button` as a non-`<button>` element such as `<Link>`, pass `render` together with `nativeButton={false}`:

```tsx
import { Link } from 'react-router';
import { Button } from '#components/ui/button';

<Button nativeButton={false} render={<Link to="/orders/new" />}>
  New order
</Button>
```

- **Utilities and icons**: import `cn` from the `'cn'` package (`client/lib/utils.ts` exists only for shadcn CLI compatibility); use `lucide-react` icons; render enum states with `<StatusBadge>` (`#components/status-badge`), never a solid primary `<Badge variant="default">`.
- **Semantic tokens only**: style with semantic tokens (`bg-background`, `text-muted-foreground`, `border-border`, `bg-hover`) rather than hardcoded Tailwind palette colors, hex values, or arbitrary scales (see [Themes and styles](themes-and-styles.md)).

### Automated UI linting via pnpm lint

`pnpm lint` runs `scripts/lint-ui.mjs` automatically across business pages in `client/pages/` (excluding built-in `auth`, `home`, `me`, and `settings`):

- Flags raw `<button>`, `<input>`, `<select>`, `<textarea>`, and `<dialog>` elements in favor of `#components/ui/*` primitives.
- Flags `<input type="date">` and native HTML validation attributes (`required`, `min`, `max`, `pattern`); use a composed `DatePicker` and `FeedbackForm`.
- Flags hardcoded colors, non-`lucide-react` icons, `Badge` used for status tags, and custom list tables instead of `DataTable`.
- **`FeedbackForm` and `values` / `savedValues` discard-guard checks are non-waivable**; waivable rules can only be exempted with `// ui-component-exception: <reason>` when genuinely necessary.

## Reusing built-in application components

### Page frame and list components (PageHeader, DataTable)

Built-in `#components/*` modules cover standard page shells and record lists:

| Component | Import path | Capabilities |
| --- | --- | --- |
| `PageContainer` / `PageHeader` | `#components/page-container`, `#components/page-header` | Standard width, title, description, actions, and `eyebrow` (hidden `< 640px`) |
| `BackButton` / `RecordLink` | `#components/back-button`, `#components/record-link` | Back navigation preserving ancestor list query params, and record links |
| `DataTable` suite | `#components/data-table` | Exports `DataTable`, `DataTableColumnHeader`, `DataTablePagination`, `DataTableViewOptions`, `DataTableSortMenu`, `DataTableSearch`, `DataTableFilter`, and `DataTableConditionFilter`; supports `search` / `searchBox`, `filters` / `filterCount` (auto mobile sheet), `conditions`, `summary`, `views?: DataTableViews` (resize, freeze, density, auto phone cards), `renderCard`, `listState`, `loadingIdentity`, and `sortableColumns` |
| `RowActions` / `ListFeedback` | `#components/row-actions`, `#components/list-feedback` | Row action menus and unified loading/empty/error states backed by `resolveListState` |

Pass search inputs and filters via `searchBox`, `filters`, and `conditions` rather than stuffing `<Input>` into a custom `toolbar`:

```tsx
import { DataTable, DataTableConditionFilter } from '#components/data-table';
import { PageContainer } from '#components/page-container';
import { PageHeader } from '#components/page-header';

<PageContainer>
  <PageHeader title={t('orders.title')} actions={headerActions} />
  <DataTable
    columns={columns}
    data={rows}
    listState={listState}
    sortableColumns={tableState.sortableColumns}
    searchBox={{ value: search, onChange: setSearch, placeholder: t('orders.search') }}
    conditions={<DataTableConditionFilter {...conditionProps} />}
  />
</PageContainer>;
```

### Form, status badge, and feedback components

| Component | Import path | Capabilities |
| --- | --- | --- |
| `StatusBadge` | `#components/status-badge` | Enum state tags with `tone?: 'neutral' | 'info' | 'warning' | 'success'` and `size?: 'sm'` |
| `FeedbackForm` | `#components/feedback-form` | Maps server `fieldViolations`, focuses errors in DOM order, and connects `values` / `savedValues` to discard guards |
| `PendingButton` | `#components/pending-button` | Uses `usePendingFeedback` (300ms delay + 10s long-wait tooltip) with CSS Grid width reservation |
| Specialized widgets | `#components/*` | `Loading`, `TaskProgress`, `FlowDiagram`, `LifecycleDiagram`, `SetupReadiness`, `AttachmentList` |

## Application feedback and interaction primitives

### Reporting action results with useToaster

Report every submitted action via `useToaster()` from `@nocobase/app-client` (or `resolveToaster(services)` / `toasterToken` outside React), rendered by the single `<Toaster />` mounted in `client/react-providers.ts` (viewport at `z-index: 100`):

- Never build a separate message banner or restyle toasts with colored borders or accent bars—status shows only in the standard icon.
- `Toaster` exposes only `show(options: ToastOptions): string` and `close(id: string): void` (`type?: 'success' | 'info' | 'warning' | 'error' | 'loading'`); spread `errorToastOptions(error)` to include `requestId` automatically.
- **Runtime details**: plain-text `error` toasts without `action` receive `priority: 'high'`, while JSX or action toasts stay `priority: 'low'`; `duration: 0` or `type: 'loading'` never auto-dismiss; reusing an `id` updates in place without invoking the previous `onClose`; toasts fired before `<Toaster />` mounts are dropped.

### FormFeedback, usePendingFeedback, and non-route close guards

- **`FormFeedback` & `formFeedbackErrors`**: when integrating React Hook Form, pass `shouldFocusError: false` so `FormFeedback` controls DOM-order focusing and `<details>` reveal consistently.
- **`usePendingFeedback(busy, identity?)`**: presentation-only hook (does not lock submission) setting `visible: true` after `300ms` and `longWaiting: true` after `10,000ms`.
- **Non-route dialog guards**: for component-state dialogs (or plugin-owned modals outside routing), use the headless primitives `useUnsavedChangesGuard(dirty?)`, `useUnsavedChanges(dirty)` (returns `markSaved`), and `useGuardedClose(guard, onClose)` from `@nocobase/app-client`.

### Mobile back-dismiss stack and avatar initials

- **`useOverlayBackDismiss`**: built into template `dialog.tsx`, `alert-dialog.tsx`, `sheet.tsx`, and `drawer.tsx` so phone Back dismisses non-route overlays on `< 768px` viewports without leaving the page. Route-driven overlays pass `backDismiss={false}` so routing owns history.
- **`getAvatarInitials(name, { cjk?, fallback? })`**: extracts the last 2 non-whitespace characters for CJK names and the first 2 word initials for Latin names (falling back to `fallback` or `'?'`).

## Route overlays and unsaved-changes protection

### RouteDialog, RouteDrawer, and RouteChildPage contracts

Child routes declaring `presentation: { kind: 'dialog' | 'drawer' | 'child-page' }` must render a single stable `<RouteDialog>`, `<RouteDrawer>`, or `<RouteChildPage>` root and may read overlay state via `useRouteOverlay()`. For global React Context wrappers and layout side panels, see [Global React Providers](#global-react-providers) below and layout extensions in [Pages and menus](pages-and-menus.md).

### Automatic DiscardScope and FeedbackForm value diffing

`<RouteDialog>`, `<RouteDrawer>`, and `<RouteChildPage>` **automatically wrap children in `DiscardScope`**. Pass `values` and `savedValues` to `<FeedbackForm>` (and optional additive `dirty?: boolean | (() => boolean)` on the overlay) to protect backdrop clicks, `Esc`, browser back, and in-app navigation uniformly:

```tsx
import { FeedbackForm } from '#components/feedback-form';
import { PendingButton } from '#components/pending-button';
import { RouteDialog } from '#components/route-overlay';

export default function EditOrderDialog() {
  return (
    <RouteDialog>
      <FeedbackForm
        values={draft}
        savedValues={initialValues}
        onSubmit={handleSubmit}
      >
        {/* form controls */}
        <PendingButton type="submit" pending={submission.submitting}>
          Save
        </PendingButton>
      </FeedbackForm>
    </RouteDialog>
  );
}
```

**Never hand-wire a second `AlertDialog`, `useNavigationGuard`, and `beforeClose` inside `<RouteDialog>`**: it conflicts with the built-in `DiscardScope` and triggers double discard confirmations.

## Global React Providers

When you need to wrap the entire application component tree with a shared React Context, global overlay host, or error boundary, register it in `client/react-providers.ts` via `defineClientReactProviders()` (cross-page non-React business services and startup/shutdown resources belong in `client/service-provider.ts`; see [Services and container](services-and-container.md)).

When adding custom wrapper components, always preserve the template's built-in `theme` (`'root'` layer) and `toaster` (`'application'` layer) entries:

```ts
// client/react-providers.ts
import {
  defineClientReactProviders,
  type AppClientReactProviderDefinition,
} from '@nocobase/app-client/plugins';

import { Toaster } from '#components/ui/toast';

import { WorkspaceUiProvider } from './providers/workspace-ui-provider.js';
import { AppThemeProvider } from './theme/theme-provider.js';

export const reactProviders: readonly AppClientReactProviderDefinition[] =
  defineClientReactProviders([
    { name: 'theme', layer: 'root', component: AppThemeProvider },
    // Single toast host for the template; pages must not mount a second Toaster
    { name: 'toaster', layer: 'application', component: Toaster },
    {
      name: 'workspace-ui',
      layer: 'application',
      component: WorkspaceUiProvider,
    },
  ]);

export default reactProviders;
```

`<AppClientRoot>` renders the component tree in a fixed outside-in order: `<BrowserRouter>` -> `<ClientApplicationContext.Provider>` / `<NavigationGuardProvider>` -> fixed template wrappers (`AppI18nProvider`, `AppSidebarPreferenceProvider`) -> layered `reactProviders` (`'root'` -> `'application'` -> `'extension'`) -> **`<RoutesQueryClientProvider>`** -> `<AppRouter>`. Follow three hard constraints when configuring `client/react-providers.ts`:

- **Layer isolation**: application code may only declare `layer: 'root'` (such as global themes or error boundaries) or `layer: 'application'` (the default layer, used by `toaster` and business UI contexts). `'extension'` is reserved exclusively for client plugins (such as authentication and authorization providers); violating layer ownership throws at startup.
- **Same-layer topological ordering**: use `before` and `after` to control nesting order within the same layer, referencing targets by their full package-qualified ID (`<packageName>:<name>`). Cross-layer references and cycles throw at startup (see [Plugin assembly](../../framework/plugin-assembly.md) for the sorting algorithm).
- **Router and container hooks work, but page query caches are unreachable**: because `<BrowserRouter>` and `<ClientApplicationContext.Provider>` wrap the providers, you can safely call `useService()`, i18n hooks, and React Router hooks inside a React Provider. However, `<RoutesQueryClientProvider>` sits innermost around the routes (and remounts cleanly when the signed-in session changes), so no React Provider can read route-level TanStack Query caches—use a client service or route-level components for cross-route shared data.

## Using NocoBase UI Library and maintaining component source

### Registry config, adding blocks, and managing devDependencies

`components.json` preconfigures the `@nocobase` registry (`https://ui.nocobase.com/r/{name}.json`). Prefix `shadcn add` with `yes n |` so existing customized primitives are never overwritten, and move newly added client-only packages to `devDependencies` (client code is bundled at build time; keep server deps and `^`-ranged `@nocobase/i18n` in `dependencies`):

```bash
# Add shadcn primitives or @nocobase blocks without overwriting existing files
yes n | pnpm exec shadcn add calendar
yes n | pnpm exec shadcn add @nocobase/auth-forms
```

For date inputs, add `calendar`, move `react-day-picker` to `devDependencies`, and compose a `DatePicker` instead of using `<input type="date">`.

### Seven customized primitives never to overwrite and upgrades

The following **7** files in `client/components/ui/` contain NocoBase integrations and **must never be overwritten** by `shadcn add`:

1. `dialog.tsx` (`useOverlayBackDismiss`, `backDismiss`, `forceRender` backdrop, `useTranslation`)
2. `alert-dialog.tsx` (`useOverlayBackDismiss`, `backDismiss`, `forceRender`)
3. `sheet.tsx` (`useOverlayBackDismiss`, `backDismiss`, `forceRender`, `useTranslation`)
4. `drawer.tsx` (uses `@base-ui/react/drawer`—not `vaul`—with `useOverlayBackDismiss` and `useTranslation`)
5. `spinner.tsx` (re-exports `BrandSpinner`)
6. `toast.tsx` (Base UI Toast manager, `BrandSpinner`, `useTranslation`)
7. **`sidebar.tsx`** (exports `SidebarExpandedScope` required by Personal Settings dialog mode)

When upgrading upstream primitives, inspect changes with `pnpm exec shadcn diff <name>`, merge manually, and verify with `pnpm lint` and `pnpm test`.

## Related documentation

- Semantic theme tokens, light/dark modes, and density presets: [Themes and styles](themes-and-styles.md)
- Register routes, layouts, dialogs, drawers, and navigation entries: [Pages and menus](pages-and-menus.md)
- Internationalize component labels, toast messages, and empty states: [Internationalization](i18n.md)
- Visual catalog and usage overview of NocoBase UI Library: [Manual › UI component library](../../../manual/foundation/ui-components.md)
