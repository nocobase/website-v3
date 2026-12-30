---
title: Client-Erweiterungen
metaDescription: "Entwickeln Sie NocoBase-3-Client-Plugins rund um defineClientPlugin – mit Geschäfts- und Einstellungsrouten, Workspace-Seitenleisten, Header-Aktionen, Benutzermenüeinträgen, Layout-Erweiterungen, Route-Component-Overrides, Client-Providern und auslagerbaren Seiten."
---

Ein Plugin stellt seine Browser-Fähigkeiten über `./client` mithilfe von **`defineClientPlugin()`** bereit. Die Funktion liefert eine Factory zurück, die die Host-Anwendung in `client/plugins.ts` aufruft. Grundlegende Konzepte zu Routing, Komponenten und Containern sind in [Seiten und Menüs](../../app/client/pages-and-menus.md) und [Client-Services und Container](../../app/client/services-and-container.md) beschrieben; diese Anleitung konzentriert sich auf **jeden `defineClientPlugin()`-Slot und plugin-spezifische Paketgrenzen**.

## `defineClientPlugin`-Überblick und Beitrags-Slots

Anders als `defineServerPlugin()` gibt `defineClientPlugin<TOptions>()` eine **Registrierungs-Factory** `AppClientPluginFactory<TOptions>` zurück. Nahezu jeder Slot akzeptiert entweder einen statischen Wert oder einen `(options) => ...`-Resolver:

```ts
// client/plugin.ts
import {
  defineClientPlugin,
  type AppClientPluginFactory,
} from '@nocobase/app-client/plugins';

import headerActions from './header-actions.js';
import locales from './locales/index.js';
import serviceProviders from './providers/index.js';
import reactProviders from './react-providers/index.js';
import routes from './routes.js';

export interface HelpCenterOptions {
  readonly enabled?: boolean;
}

const helpCenter: AppClientPluginFactory<HelpCenterOptions> =
  defineClientPlugin<HelpCenterOptions>({
    packageName: '@nocobase/app-plugin-help-center',
    serviceProviders,
    reactProviders,
    routes: (options) =>
      options.enabled === false ? routes.map((r) => ({ ...r, disabled: true })) : routes,
    locales,
    headerActions,
  });

export default helpCenter;
```

| Feld | Akzeptiert `(options) =>` | Zweck |
| --- | --- | --- |
| `packageName` | Nein | Paketname mit Scope, identisch zu `package.json#name`; legt den Standard-i18n-Namespace und globale Routen-IDs (`<packageName>:<name>`) fest |
| `routes` | Ja | Routenbeiträge aus `defineAppRoutes()`, `defineSystemSettingsRoutes()` und `definePersonalSettingsRoutes()` |
| `serviceProviders` | Ja | Client-`ServiceProvider`-Konstruktoren mit `(app, { packageName, source, options })` |
| `reactProviders` | Ja | React-Provider auf Ebene `root` oder `application` mit optionaler `before`-/`after`-Reihenfolge |
| `locales` | Nein | Lazy-geladenes Client-Sprachmanifest für 12 Sprachen; siehe [Internationalisierungserweiterungen](i18n.md) |
| `headerActions` | Ja | Aktionsschaltflächen im oberen rechten Header-Bereich links neben dem Kontomenü |
| `userMenuItems` | Ja | Einträge im Dropdown-Menü des angemeldeten Kontos (mit optionalem losgelöstem `overlay`) |
| `layoutExtensions` | Ja | `provider`-Wrapper für die angemeldete Shell und rechtes `aside`-Panel (z. B. dauerhaftes Assistenten-Panel) |
| `routeComponentOverrides` | Ja | Ersetzt die Komponente einer bestehenden Route, während Pfad, Auth, Authz, Menü und Kindrouten erhalten bleiben |

> [!NOTE]
> In `defineClientPlugin()` gibt es keinen Client-`config`-Beitrag: App-UI-Standardwerte liegen unter `client/config/` des Hosts, und serverseitig veröffentlichte Einstellungen werden über `app.config.public.get()` gelesen (siehe [Konfigurationserweiterungen](configuration.md)). Alles, was beim Start statisch registriert wird (Provider, Header-Aktionen, Layout-Erweiterungen), lädt auf jeder Seite – halten Sie Wrapper leichtgewichtig und laden Sie umfangreiche UI-Teile verzögert mit `React.lazy()`.

## Routenbeiträge: Geschäftsbereich, Systemeinstellungen und persönliche Einstellungen

### Drei Routenbereiche und das Flag `disabled`

`client/routes.ts` kann ein Array exportieren, das alle drei Oberflächen kombiniert:

| Hilfsfunktion | Mount-Präfix | Standardzugriff und Einsatzbereich |
| --- | --- | --- |
| `defineAppRoutes(routes, options?)` | App-Stammverzeichnis | Geschäftsseiten und Arbeitsbereiche; `auth` und `authz` explizit deklarieren (z. B. `pageAccess('orders')`) |
| `defineSystemSettingsRoutes(routes, options?)` | `/settings` | Administratoreinstellungen; `parent: SYSTEM_SETTINGS_CATEGORIES.<cat>` zuweisen (`account`, `ai`, `messages`, `automation`, `data`, `application`, `system`, `other`); ohne `authz` auf uneingeschränkte Administratoren beschränkt |
| `definePersonalSettingsRoutes(routes, options?)` | `/me` | Self-Service-Seiten für Benutzer (Präferenzen, persönliche Schlüssel); `parent: PERSONAL_SETTINGS_CATEGORIES.<cat>` zuweisen (`account` oder `integrations`); standardmäßig für alle angemeldeten Benutzer zugänglich |

Wenn eine Plugin-Option integrierte Seiten abschaltet (etwa `agents({ chatRoutes: false })`), übergeben Sie `{ disabled: true }`, statt den Beitrag wegzulassen – dadurch werden die Pfade für die Anwendung frei, während Overrides, Header-Aktionen und Benutzermenüeinträge, die auf diese Routen-IDs verweisen, sauber verworfen werden, ohne Fehler auszulösen.

```ts
import {
  defineAppRoutes,
  defineSystemSettingsRoutes,
  pageAccess,
  SYSTEM_SETTINGS_CATEGORIES,
  type AppClientRouteContribution,
} from '@nocobase/app-client/plugins';

export function buildRoutes(enablePages = true): readonly AppClientRouteContribution[] {
  return [
    defineAppRoutes(
      [
        {
          name: 'help',
          path: '/help',
          auth: 'required',
          authz: pageAccess('help'),
          navigation: { title: 'navigation.help', order: 100 },
          breadcrumb: { title: 'navigation.help' },
          componentLoader: () => import('./pages/help/index.js'),
        },
      ],
      { disabled: !enablePages },
    ),
    defineSystemSettingsRoutes([
      {
        parent: SYSTEM_SETTINGS_CATEGORIES.application,
        name: 'helpSettings',
        path: '/help', // Wird zu /settings/help aufgelöst
        authz: pageAccess('settings.help'),
        navigation: { title: 'settings.title', order: 100 },
        breadcrumb: { title: 'settings.title' },
        componentLoader: () => import('./pages/help/settings.js'),
      },
    ]),
  ];
}
```

### Paketübergreifendes Einhängen, Workspace-Seitenleisten und Badges

- **Paketübergreifendes Einhängen (`parent`)**: Root-Einträge in `defineAppRoutes()` können `parent: '<packageName>:<groupName>'` angeben, um sich unter einer Navigationsgruppe oder Layout-Route eines anderen Plugins einzuhängen. Pfade werden relativ zum Ziel aufgelöst, während Übersetzungen im Namespace des beisteuernden Plugins verbleiben. Setzen Sie `navigation.visibility: 'optional'` für Einträge, die verborgen bleiben sollen, bis der Host sie explizit in `client/config/app-menu.ts` oder `settings-menu.ts` platziert.
- **Workspace-Seitenleiste (`route.sidebar`)**: Nur für `auth: 'required'`-Routen mit Shell in `defineAppRoutes()` erlaubt (weder verschachtelbar noch in Einstellungen zulässig). Unterstützt `primaryAction`, `footerItems` sowie einen verzögerten `contentLoader` für datengetriebene Navigation. Rufen Sie innerhalb von Seiten `useRouteSidebarActive()` auf, um bei benutzerdefinierten Shells ohne Seitenleiste sauber zurückzufallen.
- **Navigations-Badges (`navigation.badge`)**: Akzeptiert einen React-Hook, der `{ count, tone?: 'default' | 'attention' }` oder `undefined` liefert (`0` blendet das Badge aus). Lesen Sie aus Query-Caches, die über Realtime-Topics oder Mutationen invalidiert werden, statt pro Rendervorgang Netzwerkaufrufe auszulösen.

## Header-Aktionen, Benutzermenüeinträge und Layout-Erweiterungen

### `headerActions` und `userMenuItems`

Jeder `name` muss über die Anwendung und alle Plugins hinweg global eindeutig sein, da der Host Einträge anhand von `name` ausblendet oder ersetzt:

```ts
import {
  defineHeaderActions,
  defineUserMenuItems,
} from '@nocobase/app-client/plugins';

export const headerActions = defineHeaderActions([
  {
    name: 'notificationsInbox',
    order: 20,
    placement: 'beforeAccount', // Hält die Aktion auch mobil neben dem Kontomenü
    auth: 'required',           // Standard 'required'; für abgemeldete Header 'optional' setzen
    routeId: '@nocobase/app-plugin-notification:inbox', // Automatisch ausgeblendet bei ausgeschlossener oder nicht berechtigter Route
    component: InboxButton,
  },
]);

export const userMenuItems = defineUserMenuItems([
  {
    name: 'switchWorkspace',
    order: 50,
    component: SwitchWorkspaceMenuItem,
    // Außerhalb des Dropdowns eingehängt, damit Dialoge nach dem Schließen des Menüs erhalten bleiben
    overlay: SwitchWorkspaceDialog,
  },
]);
```

Wenn Sie auf die Seite eines anderen optionalen Plugins verlinken, lassen Sie `routeId` weg und steuern Sie die Darstellung innerhalb der Komponente über `useHasRoute('<packageName>:<routeName>')`.

### `layoutExtensions` und `routeComponentOverrides`

- **`layoutExtensions`**: Umschließt die angemeldete Shell mit einem gemeinsamen `provider` und/oder rendert ein dauerhaftes `aside`-Panel neben dem Hauptinhalt (etwa einen KI-Assistenten-Drawer), identifiziert über einen eindeutigen `name`.
- **`routeComponentOverrides`**: Ermöglicht es Erweiterungs- oder kommerziellen Plugins, die Komponente einer bestehenden Route auszutauschen, während Pfad, Auth, Berechtigungen und Kindrouten erhalten bleiben. Übergeben Sie stets **`presentation: 'inherit'`**, wenn die Container-Darstellung der ursprünglichen Route (Dialog, Drawer, Unterseite) beibehalten werden soll – das Weglassen von `presentation` vererbt sie nicht automatisch:

```ts
routeComponentOverrides: () => [
  {
    routeId: '@nocobase/app-plugin-approvals:center',
    componentLoader: () => import('./pages/pro-center.js'),
    presentation: 'inherit',
  },
],
```

## Client-ServiceProvider, React-Provider und Komponenten-Exporte

### Services und React-Kontexte über `options` steuern

- **Client-`ServiceProvider`**: Die Konstruktor-Signatur lautet `constructor(app: ClientApplication, context: ClientServiceProviderContext<TOptions>)` und stellt `context.options` in `register()`, `boot()` und `shutdown()` bereit.
- **`reactProviders`**: Deklarieren `name`, `component`, `layer` (`'root'` oder `'application'`) sowie optionale `before`-/`after`-Reihenfolge. Änderungen an Services lösen kein automatisches React-Re-Rendering aus; überbrücken Sie Aktualisierungen über Abonnements oder Context.

### Zuständigkeit für Plugin-UI-Komponenten und auslagerbare Seiten

- **Komponentenzuständigkeit und `#imports`**: In ein Plugin installierte shadcn-/NocoBase-UI-Library-Primitives gehören dem Plugin selbst unter `client/components/` und werden über `package.json#imports` und `publishConfig.imports` (`#components/*`, `#hooks/*`, `#lib/*`) aufgelöst. Belassen Sie Client-Laufzeit-Wertimporte (`react`, `react-router`, `@base-ui/react`, `cn`, `lucide-react`) in `peerDependencies`. Reine Komponentenpakete können öffentliche Subpfade ohne `./client`-Plugin-Einstiegspunkt exportieren; für plugin-eigene Übersetzungen muss jedoch weiterhin ein Locales-Einstiegspunkt registriert werden.
- **Auslagerbare Seiten (`nocobase.ejectable.client`)**: Seiten, die für `nocobase plugin eject` registriert sind, müssen reine Kompositionsmodule bleiben, dürfen keinerlei relative Importe (`./` oder `../`) enthalten und müssen explizit `useTranslation('<packageName>')` aufrufen, sobald die Seite selbst übersetzte Texte rendert (siehe [Quellcode-Anpassung](../delivery/source-customization.md)).

## Verifizierung und Tests

Nutzen Sie `@nocobase/app-testing/client` (`renderWithApp`, `answerApi`), um echte Plugin-Registrierung, Routennavigation, berechtigungsbasiertes Ausblenden und Sprachwechsel zu prüfen (siehe [Plugin-Tests](../delivery/testing.md)):

```bash
pnpm --filter @nocobase/app-plugin-help-center check
```

## Weiterführende Dokumentation

- Zentrale Client-Anleitungen: [Seiten und Menüs](../../app/client/pages-and-menus.md), [Client › Services und Container](../../app/client/services-and-container.md), [Frontend-Komponenten](../../app/client/components.md)
- Begleitende Plugin-Erweiterungen: [Server-Erweiterungen](server.md), [Konfigurationserweiterungen](configuration.md), [Internationalisierungserweiterungen](i18n.md)
- Auslagerbare Seiten und Aufbau: [Quellcode-Anpassung](../delivery/source-customization.md), [Plugin-Struktur](../start/plugin-structure.md)
