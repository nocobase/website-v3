---
title: Konfigurationserweiterungen
metaDescription: "Lernen Sie die portalspezifischen Konfigurationskonventionen in NocoBase 3: Trennung statischer Metadaten in package.json#nocobase.portal von der Laufzeitkonfiguration, Registrierung von Portalen mit vollständigem Paketnamen, Lesen pro Anfrage in definePortalApiRoutes sowie Beibehaltung der Konfiguration bei Deaktivierung und Deinstallation."
---

Als eigenständiger Fachbereich innerhalb einer Host-Anwendung muss ein Enterprise-Portal ebenfalls Laufzeiteinstellungen wie externe Zugangsdaten, Timeout-Schwellenwerte und Feature-Schalter verwalten. Portale teilen exakt dieselbe `AppConfig`-Infrastruktur wie Standard-Plugins – einschließlich Konfigurations-Factories, vorlagenfreiem Einbinden, `sectionSettings()`, dynamischen Varianten und Migrationen des Konfigurationsspeichers (siehe [Plugin-Entwicklung > Konfigurationserweiterungen](../../plugins/extensions/configuration.md) und [Server-Konfiguration](../../app/server/configuration.md)).

Portale unterscheiden sich jedoch in drei Punkten leicht von regulären Plugins: bei Identitätsmetadaten, Paketregistrierung und dem Deaktivierungs- bzw. Deinstallationslebenszyklus. Diese Seite konzentriert sich auf genau diese drei portalspezifischen Konventionen, sodass Sie die Unterschiede nach der Plugin-Konfiguration direkt übertragen können.

## 1. Statische `nocobase.portal`-Metadaten von Laufzeitkonfiguration trennen

Portale besitzen eine zusätzliche Schicht statischer Identitätsmetadaten, die beim Start eingefroren wird. Verwechseln Sie diese nicht mit Laufzeitkonfiguration:

| Konfigurationstyp | Eigentümer und Einstiegspunkt | Am besten geeignet für |
| --- | --- | --- |
| **Statische Portal-Identitätsmetadaten** | `nocobase.title`, `nocobase.description` und `nocobase.portal` in `package.json` | Portalname, Kurzbeschreibung, URL-`key`, `icon` und `tone` (siehe [Portal-Struktur](../start/portal-structure.md)) |
| **Laufzeitkonfiguration für Server und Client** | `defineServerPlugin({ config })` (im Browser lesbare Felder mit `public: true` markieren) und optional `defineClientPlugin({ config })` | Deployment-Parameter, externe Zugangsdaten, im Betrieb änderbare Schwellenwerte und rein browserseitige Code-Hooks |
| **Fachliche Portaltabellen** | `database/main/migrations/` | Geschäftsregeln mit mehreren Datensätzen, Vorlagen und rollenbezogene Daten (siehe [Datenbankerweiterungen](database.md)) |

Name, Beschreibung, Icon und Farbton eines Portals in **System settings › Portals** stammen aus den statischen Identitätsmetadaten in `package.json` und nicht aus der Laufzeit-`AppConfig`:

![Liste System settings › Portals: Name, Beschreibung, Icon und Farbton stammen aus statischen Metadaten in package.json#nocobase.portal, entkoppelt von Installationsstatus und Laufzeitkonfiguration](https://static-docs.nocobase.com/v3/manual/platform/multi-portal-settings.webp)

- **Legen Sie niemals veränderliche Laufzeitparameter oder Geheimnisse in `package.json` ab**: `nocobase.portal` wird strikt durch `@nocobase/portal-metadata` validiert; unbekannte Schlüssel lösen `PortalManifestError` aus, und die Metadaten werden zusammen mit den Client-Routenmanifesten gebündelt.
- **Lesen oder schreiben Sie niemals direkt in `config.yml` und greifen Sie nicht ad hoc auf `process.env` zu**: Deklarieren Sie `env`-Zuordnungen in den `fields` von `defineAppConfig()` und lesen Sie Werte über `app.config`.

## 2. Vorlagenfreies Einbinden und Registrierung mit vollständigem Paketnamen

Binden Sie Ihre seiteneffektfreie Konfigurations-Factory direkt über `config` in `server/plugin.ts` des Portals ein. Ein `templates/`-Verzeichnis oder `nocobase.appConfig` im Portal-Paket ist nicht erforderlich (`package.json` enthält nur die Portalidentität unter `nocobase.portal`):

```ts
// packages/app-portal-inventory/server/plugin.ts
import path from 'node:path';
import { defineServerPlugin, type AppServerPlugin } from '@nocobase/app-server/plugins';
import { defineInventoryConfig } from './config.js';
import serviceProviders from './providers/index.js';
import routes from './routes.js';

const plugin: AppServerPlugin = defineServerPlugin({
  packageName: '@nocobase/app-portal-inventory',
  baseDir: path.resolve(import.meta.dirname, '..'),
  config: {
    inventory: defineInventoryConfig(),
  },
  serviceProviders,
  routes: [routes],
  database: { connections: { main: {} } },
});

export default plugin;
```

> [!IMPORTANT]
> Übergeben Sie bei `plugin register` oder `plugin unregister` immer den **vollständigen Paketnamen mit Scope** des Portals (zum Beispiel `@nocobase/app-portal-inventory`). Kurznamen werden zu `@nocobase/app-plugin-*` erweitert und passen nicht auf Portal-Pakete.

Validieren Sie die Konfiguration nach der Registrierung mit den Standard-CLI-Befehlen (`server/config/` und `client/config/` des Hosts erfordern keine Änderungen, sofern der Host keine gleichnamige Abschnittsdatei anlegt, um Standardwerte zu überschreiben):

```bash
pnpm --filter @nocobase/app-portal-inventory check
pnpm nocobase plugin register @nocobase/app-portal-inventory --no-install
pnpm nocobase config check --strict
pnpm nocobase config manifest --section inventory
```

## 3. Sicheres Lesen in Portal-Routen und Erhalt bei Deaktivierung oder Deinstallation

### Pro Anfrage in `definePortalApiRoutes` lesen

`definePortalApiRoutes({ manifest, createRouter: (app) => ... })` erhält `AppPluginApplication`. Rufen Sie `app.config.get()` innerhalb jedes Request-Handlers auf, statt `writable`-Felder im äußeren `createRouter`-Closure zwischenzuspeichern, damit Änderungen mit `apply: 'live'` sofort wirksam werden (`liveMode: 'read-on-use'` ist der Standard und erfordert kein manuelles Abonnement):

```ts
// packages/app-portal-inventory/server/routes.ts
const routes: AppApiRouteContribution<AppPluginApplication> = definePortalApiRoutes({
  manifest,
  createRouter: (app) => {
    const authz = app.container.resolve(authorizationToken);
    return new Hono<PortalApiEnv>().get('/materials', authz.guard(MATERIALS.view), async (c) => {
      // Pro Anfrage lesen, damit Live-Änderungen sofort greifen
      const config = app.config.get<InventoryConfig>('inventory');
      return c.json({
        data: [],
        meta: { pageSize: config?.defaultPageSize ?? 20 },
      });
    });
  },
});
```

Wenn ein Portal eine langlebige Verbindung oder einen geplanten Client betreibt und Konfiguration innerhalb von `start(onStop)` zwischenspeichert, deklarieren Sie `liveMode: 'subscribe'` am Abschnitt, abonnieren Sie Änderungen über `app.config.subscribe()` und melden Sie das Abonnement in `onStop` wieder ab.

### Gespeicherte Konfiguration bei Deaktivierung und Deinstallation bewahren

Wenn Sie ein Portal in der Portalverwaltung deaktivieren oder deinstallieren, stoppt das System dessen langlebige Ressourcen und sperrt jeden Seiten- und API-Zugriff, **löscht jedoch nicht die gespeicherten Konfigurationswerte des Portals**:

![Bestätigungsdialog zum Deinstallieren eines Portals: Geschäftsdaten und Laufzeitkonfiguration bleiben bei der Deinstallation erhalten und werden bei einer Neuinstallation automatisch wiederhergestellt](https://static-docs.nocobase.com/v3/core/multi-portal/manage/uninstall.png)

- Überschreibungsdateien des Hosts, Abschnitte in `config.yml` und von Administratoren gespeicherte `writable`-Überschreibungen in `configEntries` bleiben allesamt unverändert und greifen automatisch wieder, sobald das Portal erneut aktiviert oder installiert wird.
- Wenn eine künftige Version einen beschreibbaren Pfad umbenennt oder entfernt, verwenden Sie die Standard-Migrationshilfen für Plugins aus `@nocobase/app-plugin-config/server/migration`, um gespeicherte Werte und versiegelte Geheimnisse zu migrieren (siehe [Plugin-Entwicklung > Konfigurationserweiterungen](../../plugins/extensions/configuration.md) und [Lebenszyklus und Host](../lifecycle-and-host.md)).

## Weiterführende Dokumentation

- Vorlagenfreie Konfigurations-Factories für Client und Server, Überschreibungsregeln, dynamische Varianten und Upgrade-Migrationen: [Plugins entwickeln › Konfigurationserweiterungen](../../plugins/extensions/configuration.md)
- Grundlagen der Server- und Client-Konfiguration auf Anwendungsebene: [Server › Konfiguration](../../app/server/configuration.md), [Client › Konfiguration](../../app/client/configuration.md)
- Server-Einstiegspunkte und Datenbankerweiterungen eines Portals: [Server-Erweiterungen](server.md), [Datenbankerweiterungen](database.md)
