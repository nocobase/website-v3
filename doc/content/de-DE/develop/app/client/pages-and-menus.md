---
title: Seiten und Menüs
metaDescription: "Deklarieren Sie NocoBase-3-Client-Routen mit defineAppRoutes, System- und persönlichen Einstellungsrouten, defaultChild, Routen-Overlays mit automatischem DiscardScope, Arbeitsbereich-Seitenleisten, deklarativen Menüs, dem Dialogmodus für persönliche Einstellungen sowie Plugin-Eject-Overrides."
---

NocoBase 3 verwendet deklarative Routendefinitionen zur Beschreibung von URLs, Lazy-Page-Loadern, Darstellungs-Hosts, Authentifizierungs- und Autorisierungsregeln, Arbeitsbereich-Seitenleisten sowie Breadcrumbs, während Menügruppierung und -reihenfolge in eigenen Konfigurationsdateien gepflegt werden.

## Routenregistrierung und drei Oberflächenbereiche

### defineAppRoutes, Systemeinstellungen und persönliche Einstellungen

`@nocobase/app-client/plugins` (und `@nocobase/app-client`) exportiert drei bereichsspezifische Hilfsfunktionen:

| Hilfsfunktion | Mount-Präfix | Bereich und integrierte Kategorien |
| --- | --- | --- |
| `defineAppRoutes(routes, options?)` | `/` | Routen des Hauptarbeitsbereichs; `options` akzeptiert `{ layout?: 'none' | 'fullWidth'; disabled?: boolean }` |
| `defineSystemSettingsRoutes(routes, options?)` | `/settings` (`SYSTEM_SETTINGS_ROUTE_PATH`) | Systemeinstellungen; `SYSTEM_SETTINGS_CATEGORIES` (`account`, `ai` standardmäßig als Untermenü, `messages`, `automation`, `data`, `application`, `system`, Fallback `other`) |
| `definePersonalSettingsRoutes(routes, options?)` | `/me` (`PERSONAL_SETTINGS_ROUTE_PATH`) | Persönliche Einstellungen; `PERSONAL_SETTINGS_CATEGORIES` (Fallback `account`, `integrations`; die Legacy-Aliase `preferences`/`messages`/`other` werden auf `account` abgebildet) |

Deklarieren Sie Anwendungsrouten in `client/routes.ts` und binden Sie sie in `client/runtime.ts` ein:

```ts
// client/routes.ts
import {
  actionAccess,
  defineAppRoutes,
  pageAccess,
} from '@nocobase/app-client/plugins';

export default defineAppRoutes([
  {
    name: 'orders',
    path: '/orders',
    componentLoader: () => import('./pages/orders/list.js'),
    auth: 'required',
    authz: pageAccess('orders'),
    navigation: { title: 'nav.orders', icon: 'shopping-bag', order: 10 },
    children: [
      {
        name: 'orders.new',
        path: 'new',
        componentLoader: () => import('./pages/orders/create-dialog.js'),
        authz: actionAccess('orders', 'create'),
        presentation: { kind: 'dialog', title: 'orders.newTitle' },
      },
      {
        name: 'orders.detail',
        path: ':id',
        componentLoader: () => import('./pages/orders/detail.js'),
        presentation: { kind: 'child-page' },
      },
    ],
  },
]);
```

### Standard-Unterrouten und Laufzeit-Ausschluss

- **Integriertes `defaultChild`**: Seiten oder pfadbesitzende Gruppen mit Unterrouten können `defaultChild: '<childName>'` setzen. Die Validierung beim Start stellt sicher, dass das Ziel eine untergeordnete Seite mit statischem Pfad ist, und bindet automatisch `<Route index element={<Navigate replace to={route.defaultChild.path} />} />` ein – ganz ohne manuellen `matchPath`- oder `<Navigate>`-Code.
- **Routen deaktivieren und ausschließen**: Einzelne Routenbeiträge akzeptieren `{ disabled: true }`; zudem kann die Host-Runtime in `client/runtime.ts` über `defineAppRuntime({ excludedRouteIds, systemSettingsRoutes: false, personalSettingsRoutes: false })` ganze Bereiche oder einzelne IDs deaktivieren.
- **Hinweis zu `client.systemSettings.enabled`**: Wird `client.systemSettings.enabled: false` in der statischen `config.yaml` gesetzt, entfernt `AppRouter` den Bereich `/settings`; da `server/config/client.ts` das Feld jedoch nicht als `writable` markiert, lässt es sich nicht per `nocobase config set` ändern.

## Pfadparameter, Verschachtelung und Darstellungsformen

### Statische Pfade, dynamische Parameter und Query-Zustand

- Statische Segmente (`orders/new`) und dynamische Parameter (`orders/:id`) koexistieren sauber; doppelte kanonische Pfade oder widersprüchliche Parameternamen auf derselben Ebene (`:id` vs. `:orderId`) lassen die Startvalidierung fehlschlagen.
- Speichern Sie Listenfilter, Sortierung und Paginierung in URL-Suchparametern mithilfe von `useListLocation` und `useTableUrlState` unter [API-Anfragen](api-requests.md). Prüfen Sie mit `useHasRoute(routeId)`, ob eine optionale Zielroute registriert ist.

### Unterseiten, Routen-Dialoge und Routen-Drawer

Unterrouten legen über `presentation` (`AppClientRoutePresentation`) fest, wie sie über ihrer übergeordneten Route dargestellt werden:

| `presentation.kind` | Verhalten und Shell-Komponente |
| --- | --- |
| `'content'` | Wird inline im `<Outlet />` der übergeordneten Route gerendert |
| `'child-page'` | Überlagert den Hauptinhaltsbereich der übergeordneten Route unter Beibehaltung deren Zustands; umschließen Sie die Unterroute mit `<RouteChildPage>` (`#components/route-child-page`) |
| `'dialog'` | Öffnet einen modalen Dialog über der übergeordneten Route (erfordert `presentation.title`, optional `namespace`); umschließen Sie die Unterroute mit `<RouteDialog>` (`#components/route-overlay`) |
| `'drawer'` | Öffnet einen seitlichen Drawer über der übergeordneten Route (erfordert `presentation.title`, optional `namespace`); umschließen Sie die Unterroute mit `<RouteDrawer>` |

`@nocobase/app-client/route-containers` stellt `RouteOverlayContext`, `RouteOverlayHostContext` und `RouteChildPageHostContext` bereit, sodass Plugin- und Anwendungs-Overlays ein gemeinsames Host-Panel verwenden.

### Zurück zur übergeordneten Ansicht, automatischer DiscardScope und Navigations-Guards

- **Zurückkehren unter Erhalt der Filter**: Verwenden Sie `<BackButton>` (`#components/back-button`) oder `useAncestorSearch(pathname, publicKeys)`, um mit unveränderten Suchparametern zur übergeordneten Liste zurückzukehren.
- **Automatischer Schutz vor ungespeicherten Änderungen (`DiscardScope`)**: `<RouteDialog>`, `<RouteDrawer>` und `<RouteChildPage>` **umschließen ihre Kinder automatisch mit `DiscardScope`**. Übergeben Sie `values` und `savedValues` an `<FeedbackForm>` (`#components/feedback-form`) – oder eine optionale `dirty`-Prop an das Overlay –, um eine einheitliche Verwerfen-Bestätigung bei Backdrop-Klicks, `Esc`, Browser-Zurück und Routenwechseln zu erhalten. **Fügen Sie keinen zweiten manuellen `AlertDialog` mit `useNavigationGuard` innerhalb eines `RouteDialog` hinzu.**
- **Signatur für eigene Guards**: Für Verlassensprüfungen außerhalb von Formularen übergeben Sie `(attempt: NavigationAttempt) => boolean | Promise<boolean>` an `useNavigationGuard`, wobei `attempt` `{ action: 'push' | 'replace' | 'pop'; destination?: Partial<Path> }` bereitstellt. Änderungen der Overlay-Tiefe bei gleicher URL, die durch das mobile `useOverlayBackDismiss` ausgelöst werden, umgehen Seiten-Guards automatisch.

## Authentifizierung, Berechtigungen und Layout-Regeln

### Auth-Weiterleitungen, authz-Vererbung und Standards für persönliche Einstellungen

- **Automatische Weiterleitung nach der Anmeldung**: `auth` akzeptiert `'required'` (Standard), `'guest'` oder `'optional'`. Unauthentifizierte Aufrufe von Routen mit `auth: 'required'` leiten auf `/login?redirect=<encodedPath>` weiter, und `GuestAuthentication` führt Benutzer nach der Anmeldung zu diesem validierten internen Pfad zurück.
- **`authz`-Prüfungen und ODER-Arrays**: Akzeptiert `'skip'`, `'unrestricted'`, eine einzelne Prüfung (`pageAccess`, `actionAccess`) oder ein nicht-leeres Array von Prüfungen (ODER-Semantik). Unterrouten erben `authz` vom nächsten übergeordneten Knoten, wenn das Feld weggelassen wird.
- **Standardwerte auf oberster Ebene**:
  - Top-Level-Seiten mit `auth: 'required'` in `defineAppRoutes` und `defineSystemSettingsRoutes` verwenden standardmäßig `'unrestricted'`, wenn `authz` fehlt (mit einer Entwicklerwarnung im Log).
  - **Ausnahme in `definePersonalSettingsRoutes`**: Fehlt `authz` bei Seiten der persönlichen Einstellungen mit `auth: 'required'`, gilt standardmäßig **`'skip'`**, sodass alle angemeldeten Benutzer ihr eigenes Konto verwalten können.
  - Routen mit `auth: 'guest'` und `'optional'` verwenden standardmäßig `'skip'`.

### Layout-Regeln, Entwurfserhalt bei erneuter Berechtigungsprüfung und Lade-Wiederholungen

- **`layout`-Matrix**: Akzeptiert `'fullWidth'` oder `'none'` und setzt `auth: 'required'` voraus. `defineSystemSettingsRoutes()` erlaubt **ausschließlich `'fullWidth'`**; `definePersonalSettingsRoutes()` **untersagt `layout`**; untergeordnete Routen können das `layout` einer übergeordneten Seite nicht überschreiben.
- **Entwurfserhaltende Berechtigungs-Nachprüfungen**: Löst eine Live-Berechtigungsinvalidierung eine erneute Prüfung auf einer gemounteten Seite aus, verbirgt `ClientRoute` den Baum innerhalb von React 19 `<Activity mode="hidden">` und blockiert währenddessen die Navigation über `useNavigationGuard` und `beforeunload`. Bleibt der Zugriff erlaubt, bleiben ungespeicherte Entwürfe erhalten; wird er entzogen, wird die Seite abgebaut und die Zugriffsverweigerungs-Ansicht angezeigt.
- **Zweistufige Wiederherstellung bei Chunk-Ladefehlern**: Fehler beim verzögerten Import zeigen zunächst eine Schaltfläche **Retry** und ergänzen bei erneutem Fehlschlag eine Aktion **Reload page** (um veraltete Browser-Module-Maps zu umgehen).

## Menüzusammenstellung, Arbeitsbereich-Seitenleisten und Header-Erweiterungen

### Deklarative Anwendungs- und Einstellungsmenüs

Der Menüaufbau liegt unter `client/config/` und nutzt Primitives aus `@nocobase/app-client/menu` (`item`, `submenu`, `group`, `divider`, `hide`, `remaining`):

- `client/config/app-menu.ts`: Hauptnavigation (`appMenu`) und arbeitsbereichsspezifische Seitenleisten (`sidebarMenus`).
- `client/config/settings-menu.ts`: Systemeinstellungen (`systemSettingsMenu`, ersetzt das veraltete `defineSettingsCategories()`) und persönliche Einstellungen (`personalSettingsMenu`).
- `client/config/header-menu.ts`: Header-Aktionen (`headerActionsMenu`) und Benutzermenü (`userMenu`).

Alle sechs Konfigurationsexporte akzeptieren entweder ein **statisches Eintrags-Array** oder eine **Builder-Funktion `(context) => entries`**. Der Aufklappzustand bleibt über das Unmounten mobiler Drawer hinweg über `useMenuFolds` / `useSettingsFolds` erhalten und klappt übergeordnete Einträge des aktiven Menüpunkts automatisch auf.

### Arbeitsbereich-Seitenleisten und Primäraktionen

Innerhalb von `defineAppRoutes()` können **sowohl Seiten als auch reine Gruppen `sidebar` deklarieren** (erfordert `auth: 'required'`, `layout !== 'none'` und kein übergeordnetes `sidebar`):

```ts
{
  name: 'approvals',
  path: '/approvals',
  auth: 'required',
  navigation: { title: 'nav.approvals', icon: 'stamp' },
  sidebar: {
    backLabel: 'nav.backToWorkspace',
    primaryAction: {
      title: 'approvals.initiate',
      icon: 'plus',
      // routeId (reiner Name, <pkg>:<name> oder app:<name>) oder direktes useAction verwenden
      useAction: () => ({ onSelect: () => openInitiateModal() }),
    },
    footerItems: [{ routeId: 'approvals.settings' }],
    contentLoader: () => import('./pages/approvals/sidebar-content.js'),
  },
  children: [/* ... */],
}
```

- Eine reine Gruppe mit `sidebar` klappt im Hauptmenü zu einem einzelnen Link zusammen, der zur ersten erlaubten Unterseite navigiert.
- Reine Schlüssel in `sidebarMenus` greifen ausschließlich auf Anwendungsrouten (`source === 'application'`); Plugin-Seitenleisten müssen `<packageName>:<routeName>` verwenden.
- `useSidebarReturn` verfolgt die Bereichshistorie, sodass der Zurück-Link im Kopf der Seitenleiste in den vorherigen Arbeitsbereich zurückführt.

### Header-Aktionen, Benutzermenü-Einträge, Badges und Layout-Erweiterungen

- **Header-Aktionen (`defineHeaderActions` / `defineHeaderActionOverrides`)**: Unterstützen `name`, `order`, `placement?: 'auto' | 'beforeAccount'`, `component`, `auth?: 'required' | 'optional'`, `routeId?`, `badge?` und `visibility?: 'default' | 'optional'`. Unterhalb von `768px` behalten reguläre Aktionen höchstens 2 Inline-Einträge (überzählige Einträge wandern in ein „Mehr“-Popover, das die Badge-Zahlen der ausgeblendeten Einträge mit der höchsten Dringlichkeitsstufe `danger > attention > default` summiert), während `beforeAccount` inline bleibt.
- **Benutzermenü-Einträge (`defineUserMenuItems` / `defineUserMenuItemOverrides`)**: `component` erhält `{ closeMenu }`; binden Sie modale Dialoge über `overlay?: ComponentType` ein, damit das Schließen des Dropdowns aktive Dialoge nicht unmountet.
- **Badges**: `AppLayout` rendert Haupt-, Arbeitsbereichs- und Einstellungsmenüs über `<ComposedNavigation>` und `<SettingsNavigation>` (`<NavigationMenu>` wird nur für die angepinnte Fußzeilen-Schaltfläche der Systemeinstellungen verwendet). Übergeben Sie dynamische Badges per `<ComposedNavigation badges={...} />` oder `navigation.badge`; **Seiteneinträge in einklappbaren Untermenüs rendern ebenfalls `SubEntryBadge`**.
- **Layout-Erweiterungen (`defineLayoutExtensions`)**: Plugins tragen `{ name, provider?, aside? }` bei, die in `AppLayoutProviders` und `<AppAsideOutlet>` neben `<main>` eingebunden werden (etwa seitliche KI-Panels).

### Dialogmodus für persönliche Einstellungen und Breadcrumbs

- **Dialogmodus für persönliche Einstellungen**: Wird `client.personalSettings.openMode: 'dialog'` (Standard `'page'`) in `config/config.yaml` gesetzt, öffnet `usePersonalSettingsNavigation()` `/me/*` über `?personalSettings=<subpath>` in einem modalen Dialog; die Seite im Hintergrund bleibt dabei gemountet und Verlassens-Guards im Hintergrund werden umgangen.
- **Dynamische Breadcrumbs**: `Breadcrumbs` schließt übergeordnete Menüseiten automatisch ein, stellt die Startebene des Einstellungsbereichs voran und blendet nicht autorisierte übergeordnete Ebenen aus. Hängen Sie dynamische Segmente (wie eine Auftragsnummer) mit `usePageBreadcrumb(levels)` an (Ebenen werden per `JSON.stringify` verglichen und müssen daher JSON-serialisierbar sein).

## Paketübergreifendes Einhängen und Komponenten-Overrides

### Regeln für parent-Einhängung und Arten von Einstellungsgruppen

- **`parent`-Ziele**: Können entweder auf eine reine Gruppe oder auf eine **Layout-Seite mit `children`** verweisen. In Beiträgen zu System- oder persönlichen Einstellungen verweist ein reiner `parent`-Name auf eine gemeinsame Einstellungskategorie (mit Fallback auf `'other'` bzw. `'account'`).
- **Metadaten von Einstellungsgruppen**: Einstellungskategorien auf oberster Ebene setzen `category: true` (nur auf Wurzelebene, optional `submenu?: boolean`); verschachtelte Einstellungsgruppen müssen `kind: 'module' | 'submenu'` angeben (`kind: 'module'` rendert Unterseiten über `SettingsModulePage` als URL-gestützte Tabs und unterstützt `defaultOpen`).

### Plugin-Eject-Overrides und die presentation-Falle

Passen Sie Plugin-Seiten per `pnpm nocobase plugin eject <plugin>` an. Der Befehl schreibt Registrierungen in `client/overrides/index.ts` (bereits über `applyClientRouteComponentOverrides` in `client/runtime.ts` verdrahtet).

**Kritische Falle**: `applyClientRouteComponentOverrides()` **verwirft das ursprüngliche `presentation` der Route standardmäßig**. Wenn Sie eine Plugin-Route vom Typ `dialog`, `drawer` oder `child-page` überschreiben, **setzen Sie explizit `presentation: 'inherit'`** (oder geben Sie ein eigenes `presentation`-Objekt an) – andernfalls wird die Seite inline gerendert:

```ts
// client/overrides/index.ts
import { defineClientRouteComponentOverrides } from '@nocobase/app-client/plugins';

export default defineClientRouteComponentOverrides([
  {
    packageName: '@nocobase/app-plugin-users',
    routeName: 'users.create',
    componentLoader: () => import('./users/create-dialog.js'),
    presentation: 'inherit', // erhält den Host für Dialog / Drawer / Unterseite
  },
]);
```

## Referenz der Routenkonfiguration

| Feld | Gilt für | Standard / Regeln |
| --- | --- | --- |
| `name` | Seite / Gruppe | Erforderlich, eindeutig innerhalb des Pakets; bildet zusammen mit dem Paketnamen die `routeId` |
| `path` | Seite / pfadbesitzende Gruppe | Statische, relative oder `:param`-Segmente; widersprüchliche Geschwisterrouten werden abgewiesen |
| `componentLoader` | Seite | `() => import('./page.js')`; wird in `<NamespaceScope ns={route.packageName}>` umschlossen |
| `defaultChild` | Seite / pfadbesitzende Gruppe | Name einer untergeordneten Seite mit statischem Pfad für automatische `index`-Weiterleitung |
| `auth` | Seite / Gruppe | `'required'` (Standard), `'guest'`, `'optional'`; bei untergeordneten Routen unveränderlich |
| `authz` | Seite / Gruppe | `'skip'`, `'unrestricted'`, einzelne Prüfung oder nicht-leeres ODER-Array; Standard für persönliche Einstellungen ist `'skip'` |
| `layout` | Seite / Gruppe | `'fullWidth' | 'none'`; erfordert `auth: 'required'`; Systemeinstellungen erlauben nur `'fullWidth'`; persönliche Einstellungen untersagen `layout` |
| `presentation` | Unterseite | `{ kind: 'content' | 'child-page' | 'dialog' | 'drawer', title?, namespace? }` |
| `sidebar` | App-Seite / reine Gruppe | `true` oder `{ primaryAction?, footerItems?, backLabel?, contentLoader? }`; nicht verschachtelbar |
| `navigation` | Seite / Gruppe | `{ title, icon?, order?, badge?, hidden? }` |
| `parent` | Paketübergreifendes Einhängen | Ziel-`routeId` einer Gruppe oder Layout-Seite (reine Namen adressieren gemeinsame Einstellungskategorien) |
| `category` / `kind` / `submenu` / `defaultOpen` | Reine Einstellungsgruppe | Kategorien auf oberster Ebene nutzen `category: true`; Untergruppen erfordern `kind: 'module' | 'submenu'` |

## Weiterführende Dokumentation

- Seiten nach shadcn-Konventionen und mit NocoBase UI Library-Blöcken bauen: [Frontend-Komponenten](components.md)
- Routen mit `auth`- und `authz`-Guards schützen und Berechtigungen in der UI prüfen: [Authentifizierung und Autorisierung](auth.md)
- Navigationstitel, Breadcrumbs und Seitentexte übersetzen: [Internationalisierung](i18n.md)
- Handbuch zu den Standard-Layoutbereichen und der Menüstruktur: [Handbuch › Seiten und Menüs](../../../manual/foundation/pages-and-menus.md)
