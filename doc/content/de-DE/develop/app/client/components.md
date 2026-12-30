---
title: Frontend-Komponenten
metaDescription: "Befolgen Sie die NocoBase-3-Konventionen für shadcn Base UI und UI-Prüfungen per pnpm lint, verwenden Sie PageHeader, DataTable, StatusBadge, FeedbackForm, PendingButton und RouteDialog wieder, nutzen Sie useToaster und routenunabhängige Schließ-Guards und pflegen Sie den Quellcode der NocoBase UI Library."
---

NocoBase 3 folgt dem Modell **shadcn Base UI (`base-nova`)**: Der Quellcode der UI-Primitives liegt direkt im Verzeichnis `client/components/ui/` Ihrer Anwendung und wird zusammen mit Ihren Seiten gebündelt.

## Konventionen für shadcn Base UI und UI-Linting

### Base-UI-Regeln, semantische Tokens und Icons

Die `components.json` der Standardvorlage konfiguriert `style: "base-nova"` und `iconLibrary: "lucide"` auf Basis von `@base-ui/react` (nicht Radix UI):

- **Verwenden Sie `render` statt `asChild`**: Wenn Sie einen `Button` als Nicht-`<button>`-Element wie `<Link>` rendern, übergeben Sie `render` zusammen mit `nativeButton={false}`:

```tsx
import { Link } from 'react-router';
import { Button } from '#components/ui/button';

<Button nativeButton={false} render={<Link to="/orders/new" />}>
  Neuer Auftrag
</Button>
```

- **Hilfsfunktionen und Icons**: Importieren Sie `cn` aus dem Paket `'cn'` (`client/lib/utils.ts` existiert nur aus Kompatibilitätsgründen für die shadcn-CLI); verwenden Sie Icons aus `lucide-react`; stellen Sie Enum-Zustände mit `<StatusBadge>` (`#components/status-badge`) dar und niemals mit einem vollfarbigen primären `<Badge variant="default">`.
- **Ausschließlich semantische Tokens**: Gestalten Sie Oberflächen mit semantischen Tokens (`bg-background`, `text-muted-foreground`, `border-border`, `bg-hover`) statt mit fest kodierten Tailwind-Palettenfarben, Hex-Werten oder willkürlichen Skalen (siehe [Themes und Stile](themes-and-styles.md)).

### Automatisiertes UI-Linting mit pnpm lint

`pnpm lint` führt `scripts/lint-ui.mjs` automatisch über Geschäftsseiten in `client/pages/` aus (ausgenommen die integrierten Bereiche `auth`, `home`, `me` und `settings`):

- Meldet rohe `<button>`-, `<input>`-, `<select>`-, `<textarea>`- und `<dialog>`-Elemente zugunsten von `#components/ui/*`-Primitives.
- Meldet `<input type="date">` sowie native HTML-Validierungsattribute (`required`, `min`, `max`, `pattern`); verwenden Sie stattdessen einen zusammengesetzten `DatePicker` und `FeedbackForm`.
- Meldet fest kodierte Farben, Icons außerhalb von `lucide-react`, für Status-Tags zweckentfremdete `Badge`-Komponenten sowie eigene Listentabellen anstelle von `DataTable`.
- **Prüfungen für `FeedbackForm` sowie den Verwerfen-Schutz über `values` / `savedValues` sind nicht ausnahmefähig**; ausnahmefähige Regeln dürfen nur bei echtem Bedarf mit `// ui-component-exception: <reason>` ausgesetzt werden.

## Integrierte Anwendungskomponenten wiederverwenden

### Seitenrahmen und Listenkomponenten (PageHeader, DataTable)

Integrierte `#components/*`-Module decken Standard-Seitengerüste und Datensatzlisten ab:

| Komponente | Importpfad | Funktionen |
| --- | --- | --- |
| `PageContainer` / `PageHeader` | `#components/page-container`, `#components/page-header` | Standardbreite, Titel, Beschreibung, Aktionen und `eyebrow` (ausgeblendet bei `< 640px`) |
| `BackButton` / `RecordLink` | `#components/back-button`, `#components/record-link` | Zurück-Navigation unter Erhalt der Query-Parameter übergeordneter Listen sowie Datensatz-Links |
| `DataTable`-Suite | `#components/data-table` | Exportiert `DataTable`, `DataTableColumnHeader`, `DataTablePagination`, `DataTableViewOptions`, `DataTableSortMenu`, `DataTableSearch`, `DataTableFilter` und `DataTableConditionFilter`; unterstützt `search` / `searchBox`, `filters` / `filterCount` (automatisches mobiles Sheet), `conditions`, `summary`, `views?: DataTableViews` (Spaltenbreite, Fixierung, Dichte, automatische Kartenansicht auf Smartphones), `renderCard`, `listState`, `loadingIdentity` und `sortableColumns` |
| `RowActions` / `ListFeedback` | `#components/row-actions`, `#components/list-feedback` | Zeilenaktionsmenüs sowie einheitliche Lade-, Leer- und Fehlerzustände auf Basis von `resolveListState` |

Übergeben Sie Suchfelder und Filter über `searchBox`, `filters` und `conditions`, statt `<Input>` in eine eigene `toolbar` zu packen:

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

### Formular-, Status-Badge- und Feedback-Komponenten

| Komponente | Importpfad | Funktionen |
| --- | --- | --- |
| `StatusBadge` | `#components/status-badge` | Enum-Status-Tags mit `tone?: 'neutral' | 'info' | 'warning' | 'success'` und `size?: 'sm'` |
| `FeedbackForm` | `#components/feedback-form` | Bildet serverseitige `fieldViolations` ab, fokussiert Fehler in DOM-Reihenfolge und verbindet `values` / `savedValues` mit dem Verwerfen-Schutz |
| `PendingButton` | `#components/pending-button` | Verwendet `usePendingFeedback` (300 ms Verzögerung + Tooltip bei langer Wartezeit ab 10 s) mit Breitenreservierung per CSS Grid |
| Spezialisierte Widgets | `#components/*` | `Loading`, `TaskProgress`, `FlowDiagram`, `LifecycleDiagram`, `SetupReadiness`, `AttachmentList` |

## Feedback- und Interaktions-Primitives der Anwendung

### Aktionsergebnisse mit useToaster melden

Melden Sie jede abgeschickte Aktion über `useToaster()` aus `@nocobase/app-client` (oder außerhalb von React über `resolveToaster(services)` / `toasterToken`). Die Darstellung übernimmt der einzige `<Toaster />`, der in `client/react-providers.ts` eingebunden ist (Viewport bei `z-index: 100`):

- Bauen Sie niemals ein separates Meldungsbanner und gestalten Sie Toasts nicht mit farbigen Rahmen oder Akzentbalken um – der Status erscheint ausschließlich über das Standard-Icon.
- `Toaster` stellt nur `show(options: ToastOptions): string` und `close(id: string): void` bereit (`type?: 'success' | 'info' | 'warning' | 'error' | 'loading'`); verteilen Sie `errorToastOptions(error)`, um `requestId` automatisch anzuhängen.
- **Laufzeitdetails**: Reine Text-Toasts vom Typ `error` ohne `action` erhalten `priority: 'high'`, während JSX- oder Aktions-Toasts bei `priority: 'low'` bleiben; `duration: 0` oder `type: 'loading'` schließen sich nie automatisch; die Wiederverwendung einer `id` aktualisiert den Toast direkt, ohne das vorherige `onClose` aufzurufen; Toasts, die vor dem Mounten von `<Toaster />` ausgelöst werden, werden verworfen.

### FormFeedback, usePendingFeedback und routenunabhängige Schließ-Guards

- **`FormFeedback` & `formFeedbackErrors`**: Übergeben Sie bei der Integration mit React Hook Form `shouldFocusError: false`, damit `FormFeedback` die Fokussierung in DOM-Reihenfolge sowie das Aufklappen von `<details>` einheitlich steuert.
- **`usePendingFeedback(busy, identity?)`**: Rein darstellungsorientierter Hook (sperrt keine Formularübermittlung), der nach `300 ms` `visible: true` und nach `10.000 ms` `longWaiting: true` setzt.
- **Routenunabhängige Dialog-Guards**: Für über Komponentenzustand gesteuerte Dialoge (oder Plugin-eigene Modals außerhalb des Routings) verwenden Sie die Headless-Primitives `useUnsavedChangesGuard(dirty?)`, `useUnsavedChanges(dirty)` (liefert `markSaved`) und `useGuardedClose(guard, onClose)` aus `@nocobase/app-client`.

### Mobiler Zurück-Schließ-Stack und Avatar-Initialen

- **`useOverlayBackDismiss`**: Ist in `dialog.tsx`, `alert-dialog.tsx`, `sheet.tsx` und `drawer.tsx` der Vorlage integriert, sodass die Zurück-Taste auf Smartphones bei Viewports `< 768px` routenunabhängige Overlays schließt, ohne die Seite zu verlassen. Routengesteuerte Overlays übergeben `backDismiss={false}`, damit das Routing die Historie verwaltet.
- **`getAvatarInitials(name, { cjk?, fallback? })`**: Extrahiert bei CJK-Namen die letzten 2 Nicht-Leerzeichen und bei lateinischen Namen die ersten 2 Wortanfangsbuchstaben (mit Fallback auf `fallback` oder `'?'`).

## Routen-Overlays und Schutz vor ungespeicherten Änderungen

### Verträge für RouteDialog, RouteDrawer und RouteChildPage

Unterrouten mit `presentation: { kind: 'dialog' | 'drawer' | 'child-page' }` müssen eine einzelne stabile Wurzelkomponente `<RouteDialog>`, `<RouteDrawer>` oder `<RouteChildPage>` rendern und können den Overlay-Zustand über `useRouteOverlay()` auslesen. Globale React-Context-Wrapper und seitliche Layout-Panels finden Sie unten unter [Globale React Provider](#globale-react-provider) sowie bei den Layout-Erweiterungen unter [Seiten und Menüs](pages-and-menus.md).

### Automatischer DiscardScope und Wertevergleich in FeedbackForm

`<RouteDialog>`, `<RouteDrawer>` und `<RouteChildPage>` **umschließen ihre Kinder automatisch mit `DiscardScope`**. Übergeben Sie `values` und `savedValues` an `<FeedbackForm>` (sowie optional ein additives `dirty?: boolean | (() => boolean)` an das Overlay), um Backdrop-Klicks, `Esc`, Browser-Zurück und In-App-Navigation einheitlich abzusichern:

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
        {/* Formularfelder */}
        <PendingButton type="submit" pending={submission.submitting}>
          Speichern
        </PendingButton>
      </FeedbackForm>
    </RouteDialog>
  );
}
```

**Verdrahten Sie niemals manuell einen zweiten `AlertDialog` zusammen mit `useNavigationGuard` und `beforeClose` innerhalb von `<RouteDialog>`**: Das kollidiert mit dem integrierten `DiscardScope` und löst doppelte Verwerfen-Bestätigungen aus.

## Globale React Provider

Wenn Sie den gesamten Komponentenbaum der Anwendung mit einem gemeinsamen React Context, einem globalen Overlay-Host oder einer Error Boundary umschließen möchten, registrieren Sie diesen in `client/react-providers.ts` über `defineClientReactProviders()` (seitenübergreifende Nicht-React-Geschäftsservices und Start-/Stopp-Ressourcen gehören in `client/service-provider.ts`; siehe [Services und Container](services-and-container.md)).

Behalten Sie beim Hinzufügen eigener Wrapper-Komponenten stets die integrierten Einträge `theme` (Ebene `'root'`) und `toaster` (Ebene `'application'`) der Vorlage bei:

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
    // Einziger Toast-Host der Vorlage; Seiten dürfen keinen zweiten Toaster einbinden
    { name: 'toaster', layer: 'application', component: Toaster },
    {
      name: 'workspace-ui',
      layer: 'application',
      component: WorkspaceUiProvider,
    },
  ]);

export default reactProviders;
```

`<AppClientRoot>` rendert den Komponentenbaum fest von außen nach innen: `<BrowserRouter>` -> `<ClientApplicationContext.Provider>` / `<NavigationGuardProvider>` -> feste Vorlagen-Wrapper (`AppI18nProvider`, `AppSidebarPreferenceProvider`) -> nach Ebenen sortierte `reactProviders` (`'root'` -> `'application'` -> `'extension'`) -> **`<RoutesQueryClientProvider>`** -> `<AppRouter>`. Beachten Sie bei `client/react-providers.ts` drei strikte Regeln:

- **Ebenen-Isolation**: Anwendungscode darf nur `layer: 'root'` (z. B. globales Theme oder Error Boundary) oder `layer: 'application'` (Standardebene, etwa für `toaster` und UI-Kontexte) verwenden. `'extension'` ist ausschließlich Client-Plugins vorbehalten (z. B. Authentifizierungs- und Autorisierungs-Provider); Ebenenverstöße werfen beim Start einen Fehler.
- **Topologische Sortierung innerhalb derselben Ebene**: Mit `before` und `after` steuern Sie die Schachtelung innerhalb derselben Ebene über die vollständige paketqualifizierte ID (`<packageName>:<name>`). Ebenenübergreifende Verweise und Zyklen führen zu einem Startfehler (Details zum Sortieralgorithmus unter [Plugin-Assemblierung](../../framework/plugin-assembly.md)).
- **Router- und Container-Hooks funktionieren, Seiten-Query-Caches nicht**: Da `<BrowserRouter>` und `<ClientApplicationContext.Provider>` außen liegen, können Sie in einem React Provider sicher `useService()`, Übersetzungs-Hooks und React-Router-Hooks verwenden. `<RoutesQueryClientProvider>` liegt jedoch ganz innen um die Routen (und wird bei einem Sitzungswechsel neu gemountet), sodass kein React Provider den TanStack-Query-Cache von Routenseiten lesen kann — nutzen Sie für routenübergreifende Daten einen Client-Service oder Komponenten innerhalb der Routen.

## NocoBase UI Library nutzen und Komponenten-Quellcode pflegen

### Registry-Konfiguration, Blöcke hinzufügen und devDependencies verwalten

`components.json` konfiguriert die `@nocobase`-Registry (`https://ui.nocobase.com/r/{name}.json`) vor. Stellen Sie `shadcn add` immer `yes n |` voran, damit bestehende angepasste Primitives niemals überschrieben werden, und verschieben Sie neu hinzugefügte reine Client-Pakete in die `devDependencies` (Client-Code wird zur Build-Zeit gebündelt; belassen Sie Server-Abhängigkeiten sowie `@nocobase/i18n` mit `^`-Bereich in `dependencies`):

```bash
# shadcn-Primitives oder @nocobase-Blöcke hinzufügen, ohne bestehende Dateien zu überschreiben
yes n | pnpm exec shadcn add calendar
yes n | pnpm exec shadcn add @nocobase/auth-forms
```

Für Datumseingaben fügen Sie `calendar` hinzu, verschieben `react-day-picker` in die `devDependencies` und setzen einen `DatePicker` zusammen, statt `<input type="date">` zu verwenden.

### Sieben angepasste Primitives, die niemals überschrieben werden dürfen, und Upgrades

Die folgenden **7** Dateien in `client/components/ui/` enthalten NocoBase-Integrationen und **dürfen niemals** durch `shadcn add` überschrieben werden:

1. `dialog.tsx` (`useOverlayBackDismiss`, `backDismiss`, `forceRender`-Backdrop, `useTranslation`)
2. `alert-dialog.tsx` (`useOverlayBackDismiss`, `backDismiss`, `forceRender`)
3. `sheet.tsx` (`useOverlayBackDismiss`, `backDismiss`, `forceRender`, `useTranslation`)
4. `drawer.tsx` (verwendet `@base-ui/react/drawer` – nicht `vaul` – mit `useOverlayBackDismiss` und `useTranslation`)
5. `spinner.tsx` (re-exportiert `BrandSpinner`)
6. `toast.tsx` (Base-UI-Toast-Manager, `BrandSpinner`, `useTranslation`)
7. **`sidebar.tsx`** (exportiert `SidebarExpandedScope`, erforderlich für den Dialogmodus der persönlichen Einstellungen)

Prüfen Sie bei Upgrades von Upstream-Primitives die Änderungen mit `pnpm exec shadcn diff <name>`, führen Sie sie manuell zusammen und verifizieren Sie das Ergebnis mit `pnpm lint` und `pnpm test`.

## Weiterführende Dokumentation

- Semantische Theme-Tokens, Hell-/Dunkelmodus und Dichtevoreinstellungen: [Themes und Stile](themes-and-styles.md)
- Routen, Layouts, Dialoge, Drawer und Menüeinträge registrieren: [Seiten und Menüs](pages-and-menus.md)
- Komponentenbeschriftungen, Toast-Meldungen und Leerzustände übersetzen: [Internationalisierung](i18n.md)
- Überblick über die Blöcke und Nutzung der NocoBase UI Library: [Handbuch › UI-Komponentenbibliothek](../../../manual/foundation/ui-components.md)
