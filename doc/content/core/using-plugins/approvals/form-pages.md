---
title: Custom form pages
minimumEdition: professional
description: Write a form page for an approval step with steps/*.tsx — when you need one, the @nocobase/approval-ui components, common patterns, what a page can import, compiling and previewing, limits and a complete expense claim example.
---

Each step's form is generated from the field permissions by default, with no code. Custom form pages come with Pro: when the generated form is not enough, write a form page for the step: a React component that only decides how the fields are laid out and shown. The approval plugin still handles the form state, the action buttons, comments and submission, and the field permissions still decide what can be seen and written.

An Agent can write the page for you (click **Customize the interface with the Agent** in the designer, or ask a Coding Agent in the application repository; see [Create and adjust flows with an Agent](../../../manual/foundation/approvals/design-with-agent.md)), or a developer can write it directly in the approval's directory in the application repository. Writing and saving page code needs the "Manage approval flows" permission (`manage` on `approvalFlows.flows`). Code in the designer can be read but not edited there.

## Setup

The running application compiles form pages, and form pages must share one copy of `@nocobase/approval-ui` with the host page. The Vite plugin from the Pro plugin (`@nocobase/app-plugin-approvals-pro/vite`) takes care of that.

Applications created from a NocoBase 3 template need no manual setup: the template's `vite.config.ts` calls `loadAppVitePlugins()`, which loads the Vite plugins of the plugins registered in `client/plugins.ts`, so it takes effect once you [register the Pro plugin](../../../manual/foundation/approvals/quickstart.md#register-the-plugins).

If your `vite.config.ts` has been changed and no longer calls `loadAppVitePlugins()`, add it back to the `plugins` array the way the template does:

```ts
import { loadAppVitePlugins } from '@nocobase/dev-config/vite/plugins';

// in the config returned by createAppViteConfig(async (environment) => ({ ... }))
plugins: [
  ...(await loadAppVitePlugins({ appRoot: __dirname, environment })),
  // ...the application's other plugins
],
```

Without it, the startup log shows a warning and every step uses the default form.

## When you need one

A form page fits when:

- fields should be grouped, placed side by side or explained;
- a field needs a different control, such as a button group or an amount input with a unit or thousands separators;
- the page should show a hint computed from what has been filled in, such as a total, a number of days or an over-limit warning;
- the same step should show different content when starting, resubmitting, handling and viewing.

To change only the order of the start form's fields, set `startFormOrder` in `approval.json`; no page is needed.

| File | Used for |
| --- | --- |
| `steps/start.tsx` | The start form, also used when a request returned to the applicant is resubmitted |
| `steps/<node key>.tsx` | The approval, handling or copy node with this key in `flow.json`, for its task and the approval details |
| A step without a file | The generated form |

A node key is a stable identifier. Changing it amounts to deleting the node and adding another, so rename its `steps/<key>.tsx` along with it.

## Basic rules

`steps/<key>.tsx` default-exports a React component that **takes no props**:

```tsx
import { ApprovalFields } from '@nocobase/approval-ui';

export default function Step() {
  return <ApprovalFields />;
}
```

| Who | Is responsible for |
| --- | --- |
| The approval plugin's page | Form state, field permissions, the Approve, Return and Reject buttons, comments, submission, loading the page, and falling back to the generated form on errors |
| `steps/<key>.tsx` | The layout and display of the fields |
| The server | Compiling the page and checking its imports; checking the field permissions again on submission and writing only the fields this step may write |

- The page has no submit function and needs no buttons or comment box of its own.
- The page is not a security boundary: hiding a field in the page does not take away the permission, and an input drawn for a read-only field cannot write it.
- A field the permissions let someone fill but the page does not show cannot be filled, so put required fields on the page. The step's Interface in the designer warns "The field permissions let … fill …, but the page does not show it, so it cannot be filled", and also warns when the page names fields the collection does not have.

## @nocobase/approval-ui components

All of the page's data comes from the approval plugin; the components do not call the API themselves.

| Export | Use |
| --- | --- |
| `<ApprovalFields names? className?>` | Show a group of fields with the default controls. Without `names`, every visible field; with it, these fields in the given order, skipping hidden ones |
| `<ApprovalField name label? className? render?>` | Show one field: the default control for its permission, read-only when read-only, nothing when hidden. `label` replaces the title and `render` draws your own control |
| `useField(name)` | A field's state (`FieldState`), or `null` when the field is hidden in this step |
| `useRecord()` | The form's current values, read-only fields included; they change as the user types |
| `useTask()` | The current step: `nodeKey`, `mode`, the current user's task `task` (`null` when there is none) and the approval request `document` (`status`, `title`, `initiator`, `version`) |
| `useT()` | A text function `t(key, vars?)`: it reads the approval package's `locales/<language>.json` first, then the application's texts, and returns the key unchanged when neither has it |

What `FieldState` holds:

```ts
interface FieldState {
  name: string;
  title: string; // the field name in the current language
  value: unknown;
  permission: 'read' | 'edit' | 'req';
  required: boolean; // true when permission is 'req'
  error?: string; // a required field left empty, or the server's rejection
  onChange(value: unknown): void; // no effect when the field cannot be written
}
```

The values of `useTask().mode`:

| mode | When |
| --- | --- |
| `start` | Starting an approval |
| `resubmit` | The applicant changes and resubmits a returned request |
| `task` | A handler opens their own task |
| `view` | Viewing a request: handled, copied or as an administrator |

These components and hooks work only in `steps/*.tsx` and the files it imports, rendered by the approval page. Elsewhere they throw "@nocobase/approval-ui is used outside an approval page".

## Common patterns

### Start from the generated form

The simplest starting point lists the step's current fields in `ApprovalFields`. Reordering or removing a name changes the step's field order and what it shows:

```tsx
import { ApprovalFields } from '@nocobase/approval-ui';

export default function Step() {
  return <ApprovalFields names={['title', 'category', 'amount', 'reason']} />;
}
```

### Group fields and place them side by side

```tsx
import { ApprovalField, ApprovalFields } from '@nocobase/approval-ui';

export default function Start() {
  return (
    <div className='grid gap-6'>
      <section className='grid gap-3'>
        <h3 className='text-sm font-medium text-muted-foreground'>Basics</h3>
        <div className='grid gap-3 sm:grid-cols-2'>
          <ApprovalField name='title' className='sm:col-span-2' />
          <ApprovalField name='category' />
          <ApprovalField name='amount' />
        </div>
      </section>
      <section className='grid gap-3'>
        <h3 className='text-sm font-medium text-muted-foreground'>Details</h3>
        <ApprovalFields names={['reason', 'remark']} />
      </section>
    </div>
  );
}
```

- Style with Tailwind classes; only the classes used are generated. Theme variables (such as `text-muted-foreground` and `bg-primary`) and dark mode follow the application.
- Phones show the same page, so write narrow screens first: one column by default, side by side from `sm:` up.

### Frame fields with a shadcn component

```tsx
import { ApprovalFields } from '@nocobase/approval-ui';

import { Card, CardContent, CardHeader, CardTitle } from '#components/ui/card';

export default function Start() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Expense details</CardTitle>
      </CardHeader>
      <CardContent>
        <ApprovalFields names={['amount', 'invoiceNo', 'reason']} />
      </CardContent>
    </Card>
  );
}
```

`#components/ui/card` is the application's shadcn component. For what is available and how to add a component the application lacks, see [Use shadcn components](#use-shadcn-components).

### Use a different control

`render` receives the `FieldState`; draw your own control and write the value with `onChange`:

```tsx
import { ApprovalField, useTask } from '@nocobase/approval-ui';
import { cn } from 'cn';

const LEVELS = [
  { value: 'low', label: 'Normal' },
  { value: 'normal', label: 'Soon' },
  { value: 'high', label: 'Urgent' },
];

export default function Start() {
  const { mode } = useTask();
  return (
    <ApprovalField
      name='urgency'
      render={(field) => {
        const locked = field.permission === 'read' || mode === 'view';
        return (
          <fieldset className='grid gap-1.5'>
            <legend className='text-sm font-medium'>
              {field.title}
              {field.required ? <span className='text-destructive'> *</span> : null}
            </legend>
            <div className='flex flex-wrap gap-2'>
              {LEVELS.map((level) => (
                <button
                  key={level.value}
                  type='button'
                  disabled={locked}
                  aria-pressed={field.value === level.value}
                  className={cn(
                    'rounded-md border px-3 py-1 text-sm',
                    field.value === level.value && 'border-primary bg-primary/10 text-primary',
                  )}
                  onClick={() => field.onChange(level.value)}
                >
                  {level.label}
                </button>
              ))}
            </div>
            {field.error ? <p className='text-sm text-destructive'>{field.error}</p> : null}
          </fieldset>
        );
      }}
    />
  );
}
```

- When you draw the control, show the title, the required mark and the error yourself.
- `onChange` has no effect when the field cannot be written, but the control is not disabled automatically: check `permission === 'read'` and `mode === 'view'`. The default controls without `render` handle this themselves.
- Values have the same types as in the generated form: `decimal` is a string (to keep precision), a date is a `YYYY-MM-DD` string, a date-time is an ISO string, a toggle is a boolean and an option is its value.

### Show a computed hint

```tsx
import { ApprovalFields, useRecord } from '@nocobase/approval-ui';

const days = (from: unknown, to: unknown): number | null => {
  if (typeof from !== 'string' || typeof to !== 'string' || !from || !to) return null;
  return Math.round((Date.parse(to) - Date.parse(from)) / 86400000) + 1;
};

export default function Start() {
  const values = useRecord();
  const total = days(values.startDate, values.endDate);
  return (
    <div className='grid gap-3'>
      <ApprovalFields names={['startDate', 'endDate', 'reason']} />
      {total !== null && total > 0 ? (
        <p className='text-sm text-muted-foreground'>{total} day(s) in total</p>
      ) : null}
    </div>
  );
}
```

- `useRecord()` is only for display. A value computed in the page is not written back to the request and is no validation; to compute on the server or stop a submission, use a `beforeStart` or `node.<key>.beforeAct` [hook](hooks.md).
- Fields hidden in this step are not in `useRecord()`.

### Show different content in different situations

```tsx
import { ApprovalField, ApprovalFields, useT, useTask } from '@nocobase/approval-ui';

export default function Start() {
  const { mode } = useTask();
  const t = useT();
  return (
    <div className='grid gap-3'>
      {mode === 'resubmit' ? (
        <p className='rounded-md bg-amber-50 p-3 text-sm text-amber-900'>{t('page.returned')}</p>
      ) : null}
      <ApprovalFields names={['title', 'amount']} />
      {mode === 'start' || mode === 'resubmit' ? <ApprovalField name='attachments' /> : null}
    </div>
  );
}
```

Define `page.returned` in each language's `locales/<language>.json` in the approval package. A page for an approval node can check `useTask().task` to see whether the current user has a task, and show the request status from `document.status`.

### Share one page across steps

- Import files of the approval package by relative path, such as `../components/amount-summary` or `../lib/format`. Put the approval's own components in `components/` and pure functions in `lib/`; hooks can use `lib/*.ts` too, so keep React out of it.
- When several steps share a layout, write it in `components/` and have each `steps/<key>.tsx` only re-export it: `export { default } from '../components/review-layout';`. Steps in the same folder can re-export each other, such as `export { default } from './mgr';` in `steps/gm.tsx`.
- When the designer checks whether a step's fillable fields are on the page, it reads only `steps/<key>.tsx` itself. Write fillable fields in the step file as `<ApprovalField name='…'>`, and put your own controls in `components/` and use them from `render` (`render={(field) => <MoneyInput field={field} />}`). Do not hide a whole `<ApprovalField>` inside a component, or the designer reports the field as missing from the page. Read-only steps are not affected.

### Icons and style helpers

```tsx
import { ApprovalField } from '@nocobase/approval-ui';
import { cva } from 'class-variance-authority';
import { Info } from 'lucide-react';

const note = cva('flex items-start gap-2 rounded-md p-3 text-sm', {
  variants: {
    tone: { info: 'bg-muted text-muted-foreground', warn: 'bg-amber-50 text-amber-900' },
  },
});

export default function Start() {
  return (
    <div className='grid gap-3'>
      <p className={note({ tone: 'info' })}>
        <Info className='mt-0.5 size-4 shrink-0' />
        Claims over 5,000 also need the general manager's approval.
      </p>
      <ApprovalField name='amount' />
    </div>
  );
}
```

## What a page can import

| Import | Notes |
| --- | --- |
| `@nocobase/approval-ui` | The components and hooks above |
| `react`, `react/jsx-runtime` | The same React as the application |
| `cn`, `class-variance-authority` | Style helpers shared by the application |
| `@base-ui/react/<subpath>` | By subpath; the root entry `@base-ui/react` cannot be imported |
| `lucide-react` | Always available; only the icons used go into the page |
| Packages in `approvals.ui.packages` | npm packages the application lists in `config.yml`; see [Add an npm package](#add-an-npm-package) |
| `#components/ui/<name>` | shadcn components the application has installed or the approval package carries in `components/ui/`; other folders under `#components/` are not available |
| Approval package files starting with `./` or `../` | `components/`, `lib/`, other `steps/` and `*.css`; hook files are not part of the page build |

Any other import fails to compile: an unlisted npm package reports `UI_IMPORT`, and `node:*`, the application's internal modules and the like report `UI_COMPILE`.

### Add an npm package

Take `react-number-format` for thousands separators in the claim amount. An application developer does this in the application; the approval plugin does not change:

1. Install it into the application's `dependencies` (deployment packages leave out `devDependencies`, and production compiles the pages with it):

   ```bash
   pnpm add react-number-format
   ```

2. List it in the application's `config.yml`:

   ```yaml
   approvals:
     ui:
       packages:
         - dayjs
         - react-number-format
   ```

   Or use the environment variable `APPROVALS_UI_PACKAGES=dayjs,react-number-format`. When it is set, it replaces the whole list in `config.yml`.

3. Restart the application. In development, restarting `pnpm dev` is enough; the front end does not need rebuilding. Startup checks the list: a package that is not installed logs a warning and the pages that use it fall back to the generated form; a subpath (such as `dayjs/plugin/utc`, which should be `dayjs`) or a package that must be shared with the application (`react`, `react-dom`, `@nocobase/approval-ui`) is an error and the application does not start.

4. Import it in the page, subpaths included (such as `dayjs/plugin/utc`):

   ```tsx
   import { ApprovalField } from '@nocobase/approval-ui';
   import { NumericFormat } from 'react-number-format';

   export default function Start() {
     return (
       <ApprovalField
         name='amount'
         render={(field) => (
           <label className='grid gap-1.5 text-sm'>
             {field.title}
             <NumericFormat
               className='h-9 rounded-md border px-3'
               thousandSeparator
               prefix='$'
               decimalScale={2}
               value={(field.value as string) ?? ''}
               onValueChange={(v) => field.onChange(v.value)}
             />
           </label>
         )}
       />
     );
   }
   ```

5. Build and deploy as usual, with the same list in the deployed `config.yml` or environment variable.

Afterwards:

- After a package is upgraded and the application restarted, the pages are compiled again with the new version.
- When a package still in use is removed from the list, the enabled versions that use it are marked as having a broken interface at the startup check and fall back to the generated form; approval management tells administrators, and approvals continue.
- A package's React is the application's too, so packages with React components can usually be listed directly. Packages that must share one instance with the application (reading its providers, theme or global state, such as `next-themes` or `sonner`) cannot be added this way.

### Use shadcn components

`<name>` is the shadcn component name (lowercase with hyphens, such as `card` or `radio-group`), and the export names match the shadcn documentation:

```tsx
import { Badge } from '#components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '#components/ui/tabs';
```

Every component under the application's `client/components/ui/` can be imported. The default template includes `alert`, `alert-dialog`, `badge`, `breadcrumb`, `button`, `card`, `checkbox`, `collapsible`, `combobox`, `context-menu`, `dialog`, `dropdown-menu`, `empty`, `field`, `input`, `input-group`, `kbd`, `label`, `popover`, `radio-group`, `select`, `separator`, `sheet`, `sidebar`, `skeleton`, `spinner`, `switch`, `table`, `tabs`, `textarea`, `toast` and `tooltip`; what the application actually has is what counts.

There are two ways to add a component the application lacks:

| Way | Suits | Takes effect |
| --- | --- | --- |
| Install it in the application | The application uses it too, or several approvals need it | With the application's build and deployment, for every approval |
| Put it in the approval package | Only this approval needs it and the application code should stay as it is | Saved and enabled with the approval's version, without rebuilding the application |

**Install it in the application** from the application root:

```bash
# See which components the application already has
pnpm exec shadcn info --json

# Add a component; yes n answers no to every "overwrite existing file" question, keeping components the template changed
yes n | pnpm exec shadcn add progress
```

Several components can be added at once, and the components they depend on come along. The CLI also installs the npm packages a component needs and bundles them into the application's front end; pages use them through `#components/ui/<name>`, so they need no entry in `approvals.ui.packages`. In development, `pnpm dev` picks up new components; in production, rebuild and deploy the application.

**Put it in the approval package**: save the component source as `components/ui/<name>.tsx` in the approval package, together with any components it depends on that the application lacks. In the application repository, add the file directly; on a running application, write it to an editable version with the application CLI:

```bash
approvals versions file put <key> <version> components/ui/progress.tsx --revision <revision> --content-file progress.tsx
```

`--revision` is the version's current revision, which `approvals versions list <key>` shows; when someone else changed the version meanwhile, the command returns `DRAFT_CHANGED`, so read it again and retry.

Get the component source with `pnpm exec shadcn view progress` in the application root (the `files[].content` of its output). The npm packages the component uses must also be importable by pages, or `UI_IMPORT` is reported.

Compiling looks for the application's component first, then the one in the approval package. When the application later installs a component of the same name, the application's copy is used automatically and the package's copy can be removed. To change the look, pass `className` to the component first.

## Compiling, previewing and errors

- **Compiling**: the server compiles all pages of a version, one entry per `steps/<key>.tsx`, separately from the application's build. Styles apply only inside the page and do not affect the rest of the application; content the page renders into overlays (such as a Popover or Dialog attached to `body`) is outside the page container, so use classes the application already has there.
- **Preview**: open the step's interface in the designer: the start and resubmit forms on the **Form fields** tab, other steps on the **Interface** tab of the node settings under **Flow design**. Switch between desktop and phone widths and fill in sample data; the preview uses the saved version's build and the current field permissions.
- **Checks**: a page that does not compile reports `UI_COMPILE` and an unlisted package `UI_IMPORT`, both with file and line. Check with `pnpm nocobase approvals check approvals/<key>` in the application repository, or `approvals check <key> <version>` on a running application; a version with these errors cannot be enabled.
- **Runtime errors**: when a page fails to load or render, the generated form is used with a notice, and the approval continues with its buttons and comment box intact. So check in the preview that the custom layout actually appears.
- **Versions**: pages go with versions. A request always uses the pages of the version locked when it started; enabling a new version affects only requests started afterwards.
- **Application upgrades**: after the application is rebuilt, startup checks the enabled versions again. A version whose page needs a component that is gone and still does not compile is marked as having a broken interface, falls back to the generated form, and approval management tells administrators.

## Known limits

- `FieldState` has no "writable here" flag: when you draw your own control, decide the disabled state from `permission === 'read'` and `useTask().mode === 'view'`.
- Relation fields and subtables have no dedicated page controls.
- Asset files such as images and fonts cannot be imported.
- Do not call the API to write data from a page: the page runs as the current user, and such writes bypass the approval flow.

## Complete example: an expense claim

The expense claim goes to the department manager (`mgr`), then the general manager (`gm`) when the amount is over 5,000, then a finance countersign (`fin`). Its fields are `title`, `expenseType`, `amount`, `occurredOn`, `description` and `financeNote`. To show several steps sharing a layout, it adds a general manager step to the expense claim from the [Quick start](../../../manual/foundation/approvals/quickstart.md), with a different amount threshold; form pages are a Pro feature, so the Community [example application](https://github.com/nocobase/docs-examples-v3/tree/15566c541867c015ed1d24ad805983caf76b686f/apps/approvals-expense-claim) does not contain these files.

```text
approvals/expense-claim/
  steps/start.tsx               start and resubmit
  steps/mgr.tsx, steps/gm.tsx   re-export the shared layout
  steps/fin.tsx                 finance writes its note
  components/review-layout.tsx  layout shared by the manager and the general manager
  components/amount-hint.tsx    over-limit hint
  lib/limits.ts                 pure functions
```

`steps/start.tsx`:

```tsx
import { ApprovalField, useRecord, useT, useTask } from '@nocobase/approval-ui';

import { AmountHint } from '../components/amount-hint';

export default function Start() {
  const { mode } = useTask();
  const values = useRecord();
  const t = useT();
  return (
    <div className='grid gap-6'>
      {mode === 'resubmit' ? (
        <p className='rounded-md bg-amber-50 p-3 text-sm text-amber-900 dark:bg-amber-950 dark:text-amber-200'>
          {t('page.returned')}
        </p>
      ) : null}
      <div className='grid gap-3 sm:grid-cols-2'>
        <ApprovalField name='title' className='sm:col-span-2' />
        <ApprovalField name='expenseType' />
        <ApprovalField name='occurredOn' />
        <ApprovalField name='amount' />
      </div>
      <AmountHint amount={values.amount} />
      <ApprovalField name='description' />
    </div>
  );
}
```

`components/amount-hint.tsx`:

```tsx
import { useT } from '@nocobase/approval-ui';
import { TriangleAlert } from 'lucide-react';

import { GM_LIMIT, overLimit } from '../lib/limits';

export function AmountHint({ amount }: { amount: unknown }) {
  const t = useT();
  if (!overLimit(amount)) return null;
  return (
    <p className='flex items-center gap-2 text-sm text-amber-700 dark:text-amber-400'>
      <TriangleAlert className='size-4 shrink-0' />
      {t('page.overLimit', { limit: GM_LIMIT })}
    </p>
  );
}
```

`lib/limits.ts`: the pages use it, and hooks can too, so both judge the amount the same way.

```ts
export const GM_LIMIT = 5000;

export const overLimit = (amount: unknown): boolean => Number(amount ?? 0) > GM_LIMIT;
```

`steps/mgr.tsx` and `steps/gm.tsx` are both a single line:

```tsx
export { default } from '../components/review-layout';
```

`components/review-layout.tsx`:

```tsx
import { ApprovalFields, useRecord, useT, useTask } from '@nocobase/approval-ui';

import { AmountHint } from './amount-hint';

export default function ReviewLayout() {
  const { task } = useTask();
  const values = useRecord();
  const t = useT();
  return (
    <div className='grid gap-6'>
      {task ? (
        <p className='rounded-md bg-muted p-3 text-sm text-muted-foreground'>{t('page.reviewHint')}</p>
      ) : null}
      <div className='grid gap-3 sm:grid-cols-2'>
        <ApprovalFields names={['title', 'expenseType', 'amount', 'occurredOn']} />
      </div>
      <AmountHint amount={values.amount} />
      <ApprovalFields names={['description', 'financeNote']} />
    </div>
  );
}
```

`steps/fin.tsx`:

```tsx
import { ApprovalField, ApprovalFields, useT, useTask } from '@nocobase/approval-ui';

export default function Fin() {
  const { task } = useTask();
  const t = useT();
  return (
    <div className='grid gap-6'>
      <ApprovalFields names={['title', 'expenseType', 'amount', 'occurredOn', 'description']} />
      <ApprovalField name='financeNote' label={task ? t('page.financeNoteLabel') : undefined} />
    </div>
  );
}
```

`page.returned`, `page.overLimit`, `page.reviewHint` and `page.financeNoteLabel` go into language files such as `locales/en-US.json`, for example `"page.overLimit": "Over {{limit}}: the general manager also approves this claim."`.

In the field permissions, `financeNote` is `hide` in the `mgr` column and `edit` in the `fin` column, and the other fields are `read` at the approval nodes. So although the manager's page lists `financeNote`, the manager does not see it; no layout changes that.
