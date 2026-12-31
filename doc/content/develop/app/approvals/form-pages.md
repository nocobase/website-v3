---
title: Custom form pages
minimumEdition: professional
metaDescription: "Custom approval step form pages in NocoBase 3 Pro: capability boundaries and fallback, host setup, @nocobase/approval-ui components, allowed modules, and compilation limits."
---

Pro allows customizing per-step layouts and controls via `steps/start.tsx` (start and resubmit) and `steps/<node key>.tsx` (approval, handling, or copy steps) inside the approval package. Authoring or importing custom form page code requires the high-risk **Edit approval code** (`approvalFlows.flows/code`) permission.

## Capability boundaries and fallback

Each approval step generates a default form from its field permissions automatically. You do not need a custom form page just to reorder fields on the start form. When you need multi-column layouts, custom input controls, or live hints based on current values, click **Customize the interface with the Agent** on the node's Interface tab in the designer, or ask a local Agent to build it.

Key boundaries to keep in mind:

- **Layout and presentation only**: action buttons, comment boxes, submission, and field permissions remain managed by Approvals. Custom pages cannot bypass server field permissions or write directly to business tables.
- **Client hints do not replace server validation**: live values computed in the UI are display-only and are never saved to the request. Use events for reliable server-side calculations or blocking checks.
- **Per-version compilation and preview**: pages are compiled per approval version, so submitted requests always retain the version's layout. Preview desktop and mobile widths in the designer, which also flags omitted editable or required fields.
- **Automatic fallback on failure**: if a custom page fails to load or render, or if an upgrade removes a referenced package or component, Approvals falls back to the standard form automatically and alerts administrators in approval management so work is never blocked.
- **Known limits**: relations and child tables do not yet have dedicated custom page controls, and direct static asset imports (images, fonts) are not supported.

## Host setup

Pro custom form pages rely on `@nocobase/app-plugin-approvals-pro/vite` to share `@nocobase/approval-ui` with the host app. Default templates already call `loadAppVitePlugins()` in `vite.config.ts`; if you customized `vite.config.ts`, keep it in `plugins`:

```ts
import { loadAppVitePlugins } from '@nocobase/dev-config/vite/plugins';

// Inside createAppViteConfig(async (environment) => ({ ... })):
plugins: [
  ...(await loadAppVitePlugins({ appRoot: __dirname, environment })),
],
```

When multiple approvals share additional third-party npm packages or shadcn components:

- **Allow extra npm packages**: install the package in app `dependencies` (deployments skip `devDependencies`), list it under `approvals.ui.packages` in `config.yml` (or comma-separated in `APPROVALS_UI_PACKAGES`), and restart. Do not list `react`, `react-dom`, `@nocobase/approval-ui`, or packages relying on host global providers (such as `sonner` or `next-themes`).
- **Install host shadcn components**: run `yes n | pnpm exec shadcn add <name>` from the app root and rebuild so step pages can import `#components/ui/<name>`. If only one approval needs a component without modifying host code, place it under `components/ui/<name>.tsx` inside the package (or upload on a running app via `nocobase-app approvals versions file put <key> <version> components/ui/<name>.tsx --revision <revision> --content-file ...`).

## Step page authoring and core components

Each file default-exports a React component taking no props, responsible solely for laying out and rendering fields using `@nocobase/approval-ui`:

| Export | Purpose |
| --- | --- |
| `<ApprovalFields names? className?>` | Renders a list of fields with default controls (all visible fields if `names` is omitted; hidden fields are skipped) |
| `<ApprovalField name label? className? render?>` | Renders one field respecting read-only/hidden state; pass `render` for a custom control |
| `useField(name)` | Returns `FieldState` (`name`, `title`, `value`, `permission`, `required`, `error`, `onChange`), or `null` when hidden |
| `useRecord()` | Live current form values (excluding hidden fields), for display and hints only—does not replace server validation |
| `useTask()` | Step context: `nodeKey`, `mode` (`start`/`resubmit`/`task`/`view`), `task`, and `document` |
| `useT()` | Localization helper `t(key, vars?)` reading package `locales/` first, then application locales |

Grouped layout and conditional hint example (`steps/start.tsx`):

```tsx
import { ApprovalField, ApprovalFields, useRecord, useT, useTask } from '@nocobase/approval-ui';
import { Card, CardContent, CardHeader, CardTitle } from '#components/ui/card';
import { TriangleAlert } from 'lucide-react';

export default function Start() {
  const { mode } = useTask();
  const values = useRecord();
  const t = useT();
  const overLimit = Number(values.amount ?? 0) > 5000;

  return (
    <div className='grid gap-4'>
      {mode === 'resubmit' ? (
        <p className='rounded-md bg-amber-50 p-3 text-sm text-amber-900'>{t('page.returned')}</p>
      ) : null}
      <Card>
        <CardHeader>
          <CardTitle>{t('page.basics')}</CardTitle>
        </CardHeader>
        <CardContent className='grid gap-3 sm:grid-cols-2'>
          <ApprovalField name='title' className='sm:col-span-2' />
          <ApprovalField name='expenseType' />
          <ApprovalField name='amount' />
        </CardContent>
      </Card>
      {overLimit ? (
        <p className='flex items-center gap-2 text-sm text-amber-700'>
          <TriangleAlert className='size-4 shrink-0' />
          {t('page.overLimit', { limit: 5000 })}
        </p>
      ) : null}
      <ApprovalFields names={['expenseDate', 'description']} />
    </div>
  );
}
```

When using `<ApprovalField render={...} />`, render the label, required indicator, and error message yourself, and disable input when `field.permission === 'read' || mode === 'view'`. Field value formats match the default form: strings for `decimal`, `YYYY-MM-DD` for dates, ISO strings for datetimes, booleans for switches, and option values for selects. Place shared layouts in package-local `components/`, but keep writable `<ApprovalField>` calls directly in `steps/<key>.tsx` so the designer's missing-field check detects them accurately.

## Allowed modules and compilation limits

| Allowed import | Notes |
| --- | --- |
| `@nocobase/approval-ui`, `react`, `react/jsx-runtime` | Approval form components, hooks, and host-shared React |
| `cn`, `class-variance-authority`, `lucide-react` | Styling utilities and tree-shaken icons |
| `@base-ui/react/<subpath>` | Subpath imports only (no root `@base-ui/react`) |
| `#components/ui/<name>` | Host `client/components/ui/` or package-local `components/ui/` shadcn components |
| `./`, `../` relative paths | Package-local `components/`, `lib/`, other `steps/`, and `*.css` (not `hooks/`) |
| Extra host npm packages | Installed in app `dependencies` and listed in `approvals.ui.packages` |

- Pages compile on the server per version with styles scoped to the form container (portals mounted on `body` should use existing host classes) and remain locked to the submission version.
- Unlisted npm imports fail with `UI_IMPORT`; `node:*` or internal app imports fail with `UI_COMPILE`. Versions with compilation errors cannot be activated; runtime errors fall back automatically to the default form.
- Relations and child tables do not yet have dedicated custom page controls, static asset imports (images, fonts) are unsupported, and step pages must never invoke write APIs directly.
