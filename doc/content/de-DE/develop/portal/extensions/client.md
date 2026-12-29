---
title: Client-Erweiterungen
metaDescription: "Entwickeln Sie NocoBase-3-Portal-Client-Pakete rund um defineClientPlugin, deklarieren Sie Portal-Routen und Navigation mit definePortalRoutes, passen Sie den Rahmen mit PortalLayout an, rufen Sie Portal-APIs über usePortalApi() mit isolierten Caches und einheitlicher Zugriffswiederherstellung auf und befolgen Sie Portal-Seitenkonventionen."
---

Ein Portal wird unter seinem eigenen Wurzelpfad `/portals/<key>` mit `layout: 'none'` gemountet, sodass Seitenleiste und Header der Host-Anwendung niemals innerhalb eines Portals erscheinen. Auf der Client-Seite exportiert `client/plugin.ts` die Client-Plugin-Factory, `client/routes.ts` deklariert den vollständigen Seiten- und Berechtigungskatalog des Portals über `definePortalRoutes`, `client/layout.tsx` setzt `PortalLayout` zusammen und Seiten rufen Fach-APIs des Portals über `usePortalApi()` auf. Siehe [Portal-Struktur](../start/portal-structure.md) für den Paketaufbau, [Client-Erweiterungen](../../plugins/extensions/client.md) für allgemeine Client-Plugin-Slots sowie [Server-Erweiterungen](server.md) und [Berechtigungen und Grenzen](../permissions-and-isolation.md) für Server-APIs und Autorisierung.

## Client-Einstiegspunkt eines Portals

Definieren Sie die Client-Plugin-Factory des Portals in `client/plugin.ts` mit `defineClientPlugin` und re-exportieren Sie sie als Default-Export aus `client/index.ts`:

```ts
// client/plugin.ts
import {
  defineClientPlugin,
  type AppClientPluginFactory,
} from '@nocobase/app-client/plugins';
import locales from './locales/index.js';
import routes from './routes.js';

const plugin: AppClientPluginFactory = defineClientPlugin({
  packageName: '@nocobase/app-portal-inventory',
  locales,
  routes,
});

export default plugin;
```

- `packageName` muss mit `name` in `package.json` übereinstimmen und steuert sowohl den Übersetzungs-Namespace des Portals als auch den globalen Routenpräfix.
- Über `locales` und `routes` hinaus kann ein Portal allgemeine Client-Plugin-Slots wie `serviceProviders`, `reactProviders`, Client-Konfigurationshilfen und Übersetzungsressourcen nutzen (siehe [Client-Erweiterungen](../../plugins/extensions/client.md), [Konfigurationserweiterungen](configuration.md) und [Internationalisierungserweiterungen](i18n.md)). Portalseiten leben jedoch stets in `definePortalRoutes` und nicht in der Haupt-Seitenleiste der Host-Anwendung.
- Registrieren Sie Portal-Pakete in `client/plugins.ts` der Host-Anwendung immer **nach** `@nocobase/app-plugin-multi-portal/client`, damit die Kontext- und Tab-Synchronisations-Provider von Multi-Portal zuerst initialisiert werden.

## Portal-Routen und Navigation mit `definePortalRoutes` deklarieren

### Routensignatur und vollständiges Beispiel

Importieren Sie `definePortalRoutes` aus `@nocobase/app-plugin-multi-portal/client/routes` (welches außerdem `pageAccess`, `actionAccess`, `portalAccess`, `portalAllPagesAccess` und `portalSurface` re-exportiert) und rufen Sie `definePortalRoutes({ manifest, layout?, routes })` auf:

- `manifest`: Die `package.json` des Portal-Pakets; sie liefert Portal-ID, Einstiegspfad (`/portals/<key>`), Übersetzungs-Namespace und Anzeigemetadaten.
- `layout` (optional): Lazy-Loader `() => import('./layout.js')`, der die Layout-Komponente des Portals zurückgibt; weglassen, um das Standard-Seitenleisten-`PortalLayout` zu verwenden.
- `routes`: Die Routendefinitionen für die Seiten des Portals.

`definePortalRoutes` mountet automatisch die anmeldepflichtige Wurzelroute unter `/portals/<key>` (`name: 'portal'`, `auth: 'required'`, `layout: 'none'`, Root-`authz: 'skip'`), umschlossen von `PortalGate`. `PortalGate` prüft Authentifizierung, Installations- und Aktivierungsstatus, den Portal-Hauptschalter sowie ob das Mitglied mindestens eine Seite öffnen darf, bevor das Portal-Layout und die passende Kindroute gerendert werden.

```ts
// client/routes.ts
import {
  actionAccess,
  definePortalRoutes,
  pageAccess,
} from '@nocobase/app-plugin-multi-portal/client/routes';
import {
  AlertTriangle,
  Boxes,
  LayoutDashboard,
  LifeBuoy,
  Warehouse,
} from 'lucide-react';
import manifest from '../package.json' with { type: 'json' };

export default definePortalRoutes({
  manifest,
  layout: () => import('./layout.js'),
  routes: [
    {
      // Portal-Startseite unter /portals/inventory
      name: 'overview',
      path: '',
      authz: pageAccess('overview'),
      navigation: { title: 'nav.overview', icon: LayoutDashboard, order: 10 },
      breadcrumb: { title: 'nav.overview' },
      componentLoader: () => import('./pages/overview.js'),
    },
    {
      name: 'materials',
      path: 'materials',
      authz: pageAccess('materials'),
      navigation: { title: 'nav.materials', icon: Boxes, order: 20 },
      breadcrumb: { title: 'nav.materials' },
      componentLoader: () => import('./pages/materials/list.js'),
      children: [
        {
          // Ohne eigenes authz wird pageAccess('materials') von der Elternroute geerbt
          name: 'materialDetail',
          path: ':id',
          breadcrumb: { title: 'materials.detailTitle' },
          componentLoader: () => import('./pages/materials/detail.js'),
        },
        {
          // Aktionsgestützte Unterseite nutzt eine Geschäftsaktion statt einer eigenen Seiten-Checkbox
          name: 'materialEdit',
          path: ':id/edit',
          authz: actionAccess('inventory.materials', 'update'),
          breadcrumb: { title: 'materials.editTitle' },
          componentLoader: () => import('./pages/materials/edit.js'),
        },
      ],
    },
    {
      // Optionaler Parameter expandiert zu /portals/inventory/stock/:warehouse und /portals/inventory/stock;
      // die Navigation verlinkt auf die statische URL
      name: 'stock',
      path: 'stock/:warehouse?',
      authz: pageAccess('stock'),
      navigation: { title: 'nav.stock', icon: Warehouse, order: 30 },
      breadcrumb: { title: 'nav.stock' },
      componentLoader: () => import('./pages/stock/index.js'),
    },
    {
      // Teilt pageAccess('stock'), sodass beide Seiten im Rolleneditor eine gemeinsame Checkbox nutzen
      name: 'stockAlerts',
      path: 'stock-alerts',
      authz: pageAccess('stock'),
      navigation: { title: 'nav.stockAlerts', icon: AlertTriangle, order: 35 },
      breadcrumb: { title: 'nav.stockAlerts' },
      componentLoader: () => import('./pages/stock/alerts.js'),
    },
    {
      // Für alle zugänglich, die das Portal betreten dürfen (weiterhin durch den Hauptschalter geschützt)
      name: 'help',
      path: 'help',
      authz: 'skip',
      navigation: { title: 'nav.help', icon: LifeBuoy, order: 90 },
      breadcrumb: { title: 'nav.help' },
      componentLoader: () => import('./pages/help.js'),
    },
  ],
});
```

Regeln für die Kompilierung von Seitenfreigaben, das Verhalten des Rolleneditors und die serverseitige Aktionsdurchsetzung finden Sie unter [Berechtigungen und Grenzen](../permissions-and-isolation.md).

### Validierungsregeln für Routen beim Start

`definePortalRoutes` prüft jede Routendefinition bereits bei der Registrierung und bricht den Start sofort ab, sobald eine Bedingung verletzt ist:

| Regel | Durchsetzung |
| --- | --- |
| **Eindeutige Routennamen** | Jeder `name` muss innerhalb des Portals eindeutig sein und zu `/^[a-z0-9][a-z0-9._-]*$/i` passen. `'portal'` (`PORTAL_ROOT_ROUTE`) ist für die Portal-Wurzelroute reserviert. |
| **Einzelne Blatt-Startseite** | Höchstens eine Top-Level-Startseite mit `path: ''` ist zulässig, und sie darf keine `children` deklarieren (geben Sie Unterseiten eigene relative Pfade). |
| **Nur relative Pfade** | Pfade sind relativ zu `/portals/<key>` (oder zur Elternroute). Führende `/`, Pfad-Traversierungen (`.`, `..`, `%2e`), Backslashes `\`, Query-Strings `?` (außer optionale Parametersegmente `:param?`), Hashes `#` und Platzhalter `*` werden abgelehnt. |
| **Verbotene verwaltete und veraltete Felder** | `auth`, `layout`, `parent` und `components` sind unzulässig, da `definePortalRoutes` sie verwaltet. Die entfernten Legacy-Felder `access` und `group` werden ebenfalls abgelehnt – verwenden Sie stattdessen `authz: pageAccess('<key>')`. |
| **Statische URL für die Navigation** | Jede Route mit `navigation` muss mindestens eine statische URL-Variante ohne Parameter besitzen. Routen mit optionalen Segmenten (wie `stock/:warehouse?`) werden automatisch in konkrete Varianten expandiert, und die Navigation verlinkt auf die statische Form. |

### Navigationsgenerierung und Auflösung der Einstiegsseite

Portalseiten erscheinen niemals im Hauptnavigationsmenü der Host-Anwendung; sie werden ausschließlich im eigenen Rahmen des Portals gerendert:

- **Automatische Portal-Navigation**: Routen mit `navigation: { title, icon, order? }` befüllen automatisch die Seitenleiste oder Kopfnavigation des Portals, sortiert nach `order` auf derselben Ebene, wobei Titel im Namespace des Portals übersetzt werden. Eine Route mit optionalem Segment erzeugt einen Link auf ihre statische URL.
- **Berechtigungsgefilterte Links**: Vor dem Rendern von Links wertet `PortalLayout` die vollständige Prüfkette aller Vorfahren für jeden Eintrag aus und blendet jede Seite aus, die das angemeldete Mitglied nicht öffnen darf – einschließlich eigener Einträge aus `sidebar` oder `topNav`.
- **Auflösung der Einstiegs-URL**: Öffnet ein Mitglied ein Portal über **My portals** (`/portals`) oder `<PortalSwitcher />`, ermittelt `useMyPortals()` die Ziel-URL in dieser Reihenfolge:
  1. Öffnet die Portal-Startseite (`/portals/<key>`), sofern erlaubt.
  2. Öffnet andernfalls die erste erlaubte statische Seite (eine Seite ohne erforderliche Pfadparameter).
  3. Erfordert jede erlaubte Seite Pfadparameter (wie `:id`), wird `/portals/<key>` geöffnet und eine integrierte Einstiegsansicht (`landing: true`) gerendert, die das Mitglied auf direkte Datensatz-Links hinweist.

> [!NOTE]
> Routen, die ausschließlich über `authz: 'skip'` geschützt sind, lassen ein Portal allein noch nicht unter **My portals** erscheinen. Zusätzlich zum Portal-Hauptschalter muss ein Mitglied berechtigt sein, mindestens eine Seite ohne `skip` zu öffnen.

## Das Layout mit `PortalLayout` gestalten

### Props von `PortalLayout`

Importieren Sie `PortalLayout` und die zugehörigen Komponenten in `client/layout.tsx` aus `@nocobase/app-plugin-multi-portal/client/layout`:

| Prop | Typ | Zweck |
| --- | --- | --- |
| `logo` | `ReactNode` | Portal-Branding oben in der Seitenleiste oder am Anfang des Headers. Eine eingeklappte Seitenleiste behält die führenden `32px` bei; platzieren Sie das Bildzeichen daher zuerst. |
| `navigation` | `'sidebar' \| 'top'` | Positionierung der aus den `navigation`-Definitionen der Routen erzeugten Links (Standard `'sidebar'`; `'top'` rendert Links im Header). Wird ignoriert, wenn `sidebar` oder `topNav` übergeben wird. |
| `sidebar` | `readonly PortalNavItem[]` | Eigene Seitenleisten-Links als Ersatz für generierte Links; jeder Eintrag hat das Format `{ path, title, icon?, end? }` mit bereits übersetztem `title` und optionalem exaktem Match `end`. Wird weiterhin nach Routenzugriff gefiltert. |
| `topNav` | `readonly PortalNavItem[]` | Eigene Links im Header (ohne Seitenleiste); wandert auf Smartphones in den mobilen Drawer. |
| `switcher` | `ReactNode` | Üblicherweise `<PortalSwitcher />`, platziert unterhalb des Logos in der Seitenleiste oder im Header, wenn keine Seitenleiste vorhanden ist. Für Ein-Portal-Oberflächen weglassen. |
| `headerActions` | `boolean \| { include?: readonly string[]; exclude?: readonly string[] }` | Header-Aktionen der Host-Anwendung: `true` (Standard) zeigt alle, `include` oder `exclude` filtert nach Aktions-ID und `false` blendet alle aus. Berücksichtigt `headerActionOverrides` und Seitenzugriffsregeln der App. |
| `userMenu` | `ReactNode \| false` | Kontomenü am Ende des Headers; standardmäßig `<PortalUserMenu />`, akzeptiert einen eigenen Knoten oder `false` zum Ausblenden. |
| `children` | `ReactNode` | Ersetzt den Hauptinhaltsbereich; standardmäßig `<PortalOutlet />`. Umschließen Sie `<PortalOutlet />`, um den Container für jede Seite im Portal einheitlich zu gestalten. |

### Integriertes responsives und Laufzeitverhalten

`PortalLayout` und `PortalGate` liefern diese responsiven und Laufzeitfunktionen standardmäßig mit:

- **Einklappbare Desktop-Seitenleiste**: Wechselt zwischen ausgeklappter Breite (`w-64`) und reiner Icon-Ansicht (`w-16`), speichert den Zustand pro Portal in `localStorage` (`nocobase:portal-sidebar:collapsed:<portalId>`) und synchronisiert ihn über Browser-Tabs hinweg.
- **Mobiler Drawer (`<= 767px`)**: Auf Smartphones platzieren sowohl Seitenleisten- als auch Top-Navigations-Layouts das Logo, den Umschalter und die Navigationslinks in einem linken Drawer, der sich nach einer Navigation automatisch schließt.
- **Mobiler Header-Überlauf**: Sind auf Smartphones mehr als zwei Header-Aktionen sichtbar, wandern überschüssige Aktionen in ein Mehr-Popover, während das Kontomenü an letzter Stelle bleibt.
- **Host-Layout-Provider und Asides**: Rendert `AppLayoutProviders`, `PageBreadcrumbProvider` und `<AppAsideOutlet />` neben `<main>`, sodass Host-Asides (wie das In-App-Agent-Panel) nativ innerhalb von Portalen öffnen; Header-Aktionen laufen über `useHeaderActions` und berücksichtigen `headerActionOverrides` der App.
- **Automatischer Übersetzungs-Namespace und Sprachsynchronisierung**: Sowohl `PortalGate` als auch `PortalLayout` umschließen ihren Teilbaum mit `<NamespaceScope ns={context.portal.namespace}>`, sodass `useTranslation()` in `client/layout.tsx` und auf jeder Portalseite direkt den Portal-Namespace liest (siehe [Internationalisierungserweiterungen](i18n.md)); `useSyncServerLocale()` hält Server-Fehlermeldungen synchron mit der Browser-Sprache.
- **Einheitliche Verfügbarkeits- und Ablehnungshinweise**: `PortalGate` rendert eine ganzseitige `PortalNotice` (mit Aktionen zum Anmelden, Erneut versuchen oder Zurück zu My portals), wenn die Sitzung abläuft, der Zugriff verweigert wird, das Portal deaktiviert oder deinstalliert ist oder keine Seite erlaubt ist; unberechtigte Kind- oder Indexseiten zeigen einen Ablehnungshinweis innerhalb des Layouts.

### Typische Layout-Beispiele

Ein Portal mit Kopfnavigation für externe Kunden ohne gemeinsame Header-Aktionen und ohne Umschalter:

```tsx
// client/layout.tsx
import { PortalLayout } from '@nocobase/app-plugin-multi-portal/client/layout';
import { useTranslation } from '@nocobase/i18n/client';
import type { ReactElement } from 'react';
import { Logo } from './assets/logo.js';

export default function Layout(): ReactElement {
  const { t } = useTranslation();
  return (
    <PortalLayout
      logo={<Logo title={t('title')} />}
      navigation='top'
      headerActions={false}
    />
  );
}
```

Zentrierter Inhalt mit begrenzter Maximalbreite auf jeder Seite durch Umschließen von `<PortalOutlet />`:

```tsx
// client/layout.tsx
import {
  PortalLayout,
  PortalOutlet,
  PortalSwitcher,
} from '@nocobase/app-plugin-multi-portal/client/layout';
import { useTranslation } from '@nocobase/i18n/client';
import type { ReactElement } from 'react';
import { Logo } from './assets/logo.js';

export default function Layout(): ReactElement {
  const { t } = useTranslation();
  return (
    <PortalLayout
      logo={<Logo title={t('title')} />}
      switcher={<PortalSwitcher />}
      headerActions={{ exclude: ['agent'] }}
    >
      <div className='mx-auto w-full max-w-5xl'>
        <PortalOutlet />
      </div>
    </PortalLayout>
  );
}
```

Wenn nur eine einzelne Seite einen schmaleren Container benötigt, setzen Sie diesen Wrapper direkt in der jeweiligen Seitenkomponente, statt das gemeinsame Layout zu ändern.

### Hilfsexporte für Layout und Portale

Zusätzlich zu `PortalLayout` und `PortalOutlet` exportiert Multi-Portal die folgenden Komponenten und Hooks:

| Export | Import-Unterpfad | Zweck |
| --- | --- | --- |
| `PortalPage` | `@nocobase/app-plugin-multi-portal/client/page` (auch re-exportiert aus `/client/layout`) | Minimale Seitenhülle (`PageContainer` und `PageHeader`), die Titel und Beschreibung des Portals aus den Paketmetadaten oder seinem Übersetzungs-Namespace liest. |
| `usePortal()` | `@nocobase/app-plugin-multi-portal/client/layout` | Gibt innerhalb eines Portals `{ portal, routes, Index?, landing? }` zurück, außerhalb `null`. |
| `usePortalText(portal?)` | `@nocobase/app-plugin-multi-portal/client/layout` | Löst lokalisierten `{ title, description }` aus Paketmetadaten oder dem Übersetzungs-Namespace des Portals auf. |
| `useMyPortals()` | `@nocobase/app-plugin-multi-portal/client/layout` | Liefert `{ portals, status, retry }` für eigene Umschalter oder Portalverzeichnisse (`status`: `'loading' \| 'ready' \| 'unauthenticated' \| 'denied' \| 'error'`). |
| `usePortalFrame()` | `@nocobase/app-plugin-multi-portal/client/layout` | Liefert `{ collapsed, mobile, closeNavigation }` innerhalb von Seitenleiste, Drawer oder Header-Switcher-Slot von `PortalLayout` (außerhalb `null`). |
| `MyPortals`, `PortalCard`, `PortalIcon` | `@nocobase/app-plugin-multi-portal/client/layout` | Komponenten für das Verzeichnis `/portals`, einzelne Portalkarten und farbtonabhängige Portal-Icons (`size?: 'xs' \| 'sm' \| 'md'`). |
| `PortalHeaderActions`, `PortalUserMenu`, `PortalSwitcher` | `@nocobase/app-plugin-multi-portal/client/layout` | Wiederverwendbare Bausteine für Header-Aktionen, Kontomenü und Portal-Umschalter. |

## Portal-APIs mit `usePortalApi()` aufrufen

### Einsatz mit TanStack Query und Cache-Isolation

Importieren Sie `usePortalApi` aus `@nocobase/app-plugin-multi-portal/client/layout` und verwenden Sie es direkt mit `useQuery` und `useMutation` von TanStack Query (allgemeine Client-Request-Konventionen siehe [API-Anfragen](../../app/client/api-requests.md)):

```tsx
// client/pages/materials/list.tsx
import { usePortalApi } from '@nocobase/app-plugin-multi-portal/client/layout';
import { useQuery } from '@tanstack/react-query';

interface Material {
  id: string;
  code: string;
  name: string;
  stock: number;
}

export function useMaterials(page: number) {
  const api = usePortalApi();

  return useQuery({
    queryKey: api.portalQueryKey('materials', { page }),
    queryFn: ({ signal }) =>
      api.request<{ data: Material[]; meta: { total: number } }>({
        path: 'materials',
        query: { page, pageSize: 20 },
        signal,
      }),
  });
}
```

Zentrale Verhaltensweisen:

- **Automatischer Kontext im Portal, explizites Manifest außerhalb**: Rufen Sie `usePortalApi()` im `Layout` und auf Seiten eines Portals ohne Argumente auf. Außerhalb eines Portals (etwa in einer Dashboard-Karte der Haupt-App) übergeben Sie das `package.json`-Manifest des Portals als `usePortalApi(manifest)`; der Aufruf von `usePortalApi()` ohne `manifest` außerhalb eines Portals wirft einen Fehler.
- **Relative Pfadauflösung**: Sowohl `api.request({ path })` als auch `api.stream({ path })` akzeptieren Pfade relativ zu `/api/portals/<key>`; sowohl `'materials'` als auch `'/materials'` werden zu `/api/portals/<key>/materials` aufgelöst.
- **Cache-Isolation und Bereinigung pro Portal und Benutzer**: `api.portalQueryKey(...parts)` liefert `['portal', key, userId, ...parts]`, sodass verschiedene Portale und verschiedene Benutzer in TanStack Query niemals kollidieren. Da jeder Eintrag den Präfix `['portal', key]` teilt, kann Multi-Portal den gesamten Query-Scope eines Portals bei Zugriffsverlust, Deaktivierung, Deinstallation oder Teardown-Bereinigung auf einen Schlag invalidieren oder verwerfen.
- **Warum `usePortalApi().repository()` absichtlich wirft**: Generisches Collection-CRUD (`/api/<collection>/...`) wird nicht über `/api/portals/<key>` geroutet, weshalb ein Aufruf von `usePortalApi().repository(...)` einen Fehler wirft. Verwenden Sie `useApiClient().repository(name)` für generische Collection-Endpunkte, die durch Collection-Berechtigungen gesteuert werden (siehe [Repositories](../../app/database/repositories.md) und [Server-Erweiterungen](server.md)).

### Behandlung von Zugriffsfehlern und automatische Wiederherstellung

Zwei aus `@nocobase/app-plugin-multi-portal/client/layout` exportierte Hilfsfunktionen unterscheiden Dispatcher-Ablehnungen von Fachfehlern auf Seitenebene:

- `portalAccessFailureKind(error)`: Gibt eine Fehlerart nur dann zurück, wenn `error` ein `ApiClientError` in der Domäne `portalCenter` mit einer der drei reservierten Dispatcher-Antworten ist, und andernfalls `undefined`:
  - `401` + `PORTAL_AUTHENTICATION_REQUIRED` -> `'unauthenticated'`
  - `403` + `PORTAL_ACCESS_DENIED` -> `'denied'`
  - `404` + `PORTAL_NOT_AVAILABLE` -> `'unavailable'`
- `isPortalAccessFailure(error)`: Type-Guard, der `true` zurückgibt, wenn `portalAccessFailureKind(error) !== undefined`.

Schlägt innerhalb eines Portals ein `usePortalApi()`-Aufruf (`request` oder `stream`) mit einem Portal-Zugriffsfehler für das aktuelle Portal fehl, entfernt `PortalGate` das `PortalLayout`, rendert die einheitliche `PortalNotice` und invalidiert `['portals']` sowie den Query-Scope des Portals, während das an den Aufrufer zurückgegebene Promise weiterhin abgelehnt wird. Der Hinweis verschwindet automatisch – und mountet das Layout neu sowie lädt Seiten ohne kompletten Browser-Reload erneut –, sobald eines der folgenden Ereignisse eintritt:

1. Die Berechtigungsrevision des Benutzers ändert sich (zum Beispiel stellt ein Administrator den Zugriff wieder her).
2. Ein anderer Browser-Tab installiert, aktiviert oder deinstalliert ein Portal (synchronisiert über `BroadcastChannel`).
3. Der Benutzer klickt auf dem Hinweisbildschirm auf **Retry**.

Alle anderen Fehler – einschließlich Validierungsfehler (`400`), aktionsbezogener `403`-Fehler, Portal-Fachfehler wie `INVENTORY_MATERIAL_NOT_FOUND` und durchgereichter `401`-Fehler anderer Plugins – bleiben der Seite zur Behandlung über `useToaster()` oder Inline-Feedback überlassen.

## Konventionen für Portalseiten

Portalseiten folgen denselben shadcn/ui-Komponenten- und UX-Konventionen wie reguläre Anwendungsseiten (siehe [Komponenten und UI-Konventionen](../../app/client/components.md) und [Plugin-Internationalisierung](../../plugins/extensions/i18n.md)), mit einigen wichtigen Unterschieden bei Importen, Query-Zuständen und URLs.

### Paketlokale `#imports` und Styling

- **Komponenten gehören dem Portal-Paket**: Importe wie `#components/*`, `#hooks/*` und `#lib/*` lösen über die eigene `package.json#imports` (und `publishConfig.imports`) des Portals in das `client/`-Verzeichnis des Portals auf – niemals in das der Host-Anwendung. Verzeichnisimporte wie `#components/data-table` erfordern exakte Einträge in `imports`.
- **Niemals private App-Shell- oder Routing-Dateien importieren**: Kopieren oder importieren Sie weder private Shell-Komponenten noch `client/routing/`-Hilfsdateien (`back-button.tsx`, `breadcrumbs.tsx`) der Host-App. Deklarieren Sie gemeinsam genutzte Client-Bibliotheken in `peerDependencies`.
- **Theme-Tokens und Tailwind-Scanning**: Bevorzugen Sie Theme-Tokens des Hosts (`bg-background`, `text-foreground`, `border-border`, `bg-sidebar`) sowie Standard-Utility-Klassen. Führt ein Portal Utility-Klassen ein, die in der Host-App noch nicht vorkommen, stellen Sie sicher, dass das Content-Scanning von Tailwind `packages/app-portal-*` einschließt.

### Listen-Query-Parameter und Zurück-Links beibehalten

Portale pflegen nicht den Routen-Query-Speicher `useRouteSearches()` oder `useAncestorSearch()` der Host-App. Stattdessen wird der Listenzustand (Suche, Filter, Sortierung, Paginierung) über `location.search` in der URL mitgeführt:

- **`location.search` über Links weiterreichen**: Jeder Link von einer Liste zu einem Datensatz-Drawer, einer Detail-, Bearbeitungs- oder Druckseite – sowie jeder Link zurück – sollte `{ pathname, search: location.search }` statt eines nackten Pfad-Strings übergeben.
- **Explizite Zurück-Links rendern**: Der Header von `PortalLayout` zeigt den Titel der innersten passenden Route (`breadcrumb.title ?? navigation.title`) statt per `usePageBreadcrumb` gesetzter Breadcrumbs. Rendern Sie auf Unterseiten einen expliziten Zurück-Link oberhalb von `PageHeader`:

```tsx
import { useTranslation } from '@nocobase/i18n/client';
import { ArrowLeftIcon } from 'lucide-react';
import { Link, useLocation } from 'react-router';

export function MaterialBackLink() {
  const { t } = useTranslation();
  const { search } = useLocation();

  return (
    <Link
      to={{ pathname: '..', search }}
      className='inline-flex w-fit items-center gap-1 text-sm text-muted-foreground hover:text-foreground'
    >
      <ArrowLeftIcon className='size-4' />
      {t('nav.materials')}
    </Link>
  );
}
```

Wenn die logische Elternseite einer Unterseite nicht ihre Elternroute ist (etwa eine Druckroute, die zu einer Detailroute zurückkehrt), verweisen Sie statt `'..'` auf den absoluten Portalpfad und behalten dasselbe `search` bei.

### Absolute Portal-Links und Datei-Download-URLs

- **Absolute Router-Links**: Codieren Sie niemals `/main` oder einen Deployment-Basispfad fest ein. Stellen Sie absoluten Router-Pfaden stets `usePortal()?.portal.entry` voran:

```tsx
import { usePortal } from '@nocobase/app-plugin-multi-portal/client/layout';
import { Link, useLocation } from 'react-router';

const entry = usePortal()?.portal.entry ?? ''; // z. B. '/portals/inventory'
const { search } = useLocation();

<Link
  to={{
    pathname: `${entry}/materials/${encodeURIComponent(material.id)}`,
    search,
  }}
>
  {material.name}
</Link>;
```

- **Datei-Downloads und direkte Asset-URLs**: Direkte Links, die `usePortalApi()` umgehen (wie Anhangs-Downloads oder Medien-URLs), sollten ihre Adresse mit `resolveAppUrl` und `api${entry}/...` zusammensetzen, damit sie unter jedem Deployment-Basispfad funktionieren:

```ts
import { resolveAppUrl } from '@nocobase/app-client';

const downloadUrl = resolveAppUrl(
  `api${entry}/materials/${encodeURIComponent(materialId)}/attachments/${encodeURIComponent(fileId)}/file`,
);
```

## Weiterführende Dokumentation

- Portal-API-Routen, Domänen-Services und Abhängigkeiten zwischen Portalen: [Server-Erweiterungen](server.md)
- Portal-Übersetzungs-Scopes für 12 Sprachen und Konsistenzprüfungen: [Internationalisierungserweiterungen](i18n.md)
- Portal-Zugriffsschalter, Rollen-Tabs und Datenisolationsregeln: [Berechtigungen und Grenzen](../permissions-and-isolation.md)
- Gemeinsame shadcn-Komponentenkonventionen und NocoBase UI Library: [Frontend-Komponenten](../../app/client/components.md)
