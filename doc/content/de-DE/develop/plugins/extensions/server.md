---
title: Server-Erweiterungen
metaDescription: "Entwickeln Sie NocoBase-3-Server-Plugins rund um defineServerPlugin – mit ServiceTokens, ServiceProvider-Lifecycle, eigenständigen Routen und Berechtigungen, Hintergrundjobs, Queues, transaktionalen Nachrichten und Tests."
---

Ein Plugin stellt seine Server-Fähigkeiten über `./server` mithilfe von **`defineServerPlugin()`** bereit; die Host-Anwendung registriert diesen Einstiegspunkt explizit in `server/plugins.ts`. Allgemeine Server-APIs für Container, Routen, Autorisierung und asynchrone Laufzeiten sind unter „Anwendungen entwickeln › Server“ beschrieben. Diese Anleitung konzentriert sich auf den **`defineServerPlugin()`-Vertrag und plugin-spezifische Paketgrenzen**.

## `defineServerPlugin`-Überblick und Beitrags-Slots

Deklarieren Sie alle Server-Beiträge statisch in `server/plugin.ts` und re-exportieren Sie die Definition zusammen mit gezielten öffentlichen Verträgen aus `server/index.ts`:

```ts
// server/plugin.ts
import path from 'node:path';
import {
  defineServerPlugin,
  type AppServerPlugin,
} from '@nocobase/app-server/plugins';

import locales from './locales/index.js';
import serviceProviders from './providers/index.js';
import routes from './routes/index.js';

const plugin: AppServerPlugin = defineServerPlugin({
  packageName: '@nocobase/app-plugin-announcements',
  baseDir: path.resolve(import.meta.dirname, '..'),
  requiredConfigSections: ['announcements'],
  serviceProviders,
  routes,
  database: {
    migrations: './database/migrations',
    seeds: './database/seeds',
  },
  locales,
});

export default plugin;
```

| Feld | Erforderlich | Zuständigkeit und weiterführende Hinweise |
| --- | --- | --- |
| `packageName` | Ja | Paketname mit Scope, identisch zu `package.json#name`; verhindert doppelte Registrierungen und legt Standard-Namespaces fest |
| `baseDir` | Ja | Absolutes Basisverzeichnis (`path.resolve(import.meta.dirname, '..')`); zeigt im Quellcode auf das Paketstammverzeichnis und im Build auf `dist/` |
| `serviceProviders` | Nein | Array aus `ServiceProvider`-Konstruktoren für Services, Berechtigungskataloge, Jobs, Queue-Consumer und Bereinigung |
| `routes` | Nein | Routenbeiträge aus `defineApiRoutes()`, `defineRootRoutes()` und `defineRepositoryApiRoutes()` |
| `database` | Nein | Verzeichnisse für Migrationen und Seeds (Standardverbindung und benannte `connections`); siehe [Datenbank-Erweiterungen](database.md) |
| `locales` | Nein | Lazy-geladenes Server-Sprachmanifest für 12 Sprachen; siehe [Internationalisierungserweiterungen](i18n.md) |
| `requiredConfigSections` / `configVariants` | Nein | Benötigte Konfigurationsabschnitte und dynamische Eintragsvarianten; siehe [Konfigurationserweiterungen](configuration.md) |

> [!NOTE]
> Das ältere Feld `queue: { jobs }` ist veraltet und wird beim Start ignoriert. Registrieren Sie Hintergrundjobs, Queue-Consumer und Message-Broker-Handler innerhalb von `serviceProviders`.

## Service-Verträge, ServiceTokens und Lifecycle

### Originale Tokens und HTTP-freie Services exportieren

Wenn eine Plugin-Funktion von Host-Routen, CLI-Befehlen oder anderen Plugins genutzt wird, deklarieren Sie das Interface und das originale `ServiceToken` in `server/tokens.ts` und exportieren Sie beide aus `server/index.ts` (belassen Sie `@nocobase/service-provider` und `@nocobase/app-server` in `peerDependencies`):

```ts
// server/tokens.ts
import {
  createServiceToken,
  type ServiceToken,
} from '@nocobase/service-provider';

export interface AnnouncementPreview {
  readonly text: string;
  readonly length: number;
}

export interface AnnouncementPreviewService {
  preview(text: string): AnnouncementPreview;
}

export const announcementPreviewToken: ServiceToken<AnnouncementPreviewService> =
  createServiceToken<AnnouncementPreviewService>(
    '@nocobase/app-plugin-announcements/preview',
  );
```

Konsumenten müssen das originale Token-Objekt aus dem `./server`-Export des Anbieters importieren – ein erneuter Aufruf von `createServiceToken()` mit demselben String erzeugt eine eigene Identität, die die Bindung nicht auflöst. Legen Sie Fachimplementierungen unter `server/services/` frei von Hono-Kontexten oder HTTP-Statuscodes ab und übergeben Sie Identität, Richtlinien und Transaktionen pro Aufruf als Methodenparameter, statt sie in Singleton-Feldern zu speichern.

### Sicher in ServiceProvidern registrieren, initialisieren und herunterfahren

Implementieren Sie `ServiceProvider<AppPluginApplication>`-Klassen unter `server/providers/` und exportieren Sie Konstruktor-Arrays als Default-Export aus `server/providers/index.ts` (instanziieren Sie Provider niemals direkt im Array):

```ts
// server/providers/preview.ts
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { ServiceProvider } from '@nocobase/service-provider';

import { DefaultAnnouncementPreviewService } from '../services/preview.js';
import { announcementPreviewToken } from '../tokens.js';

export class AnnouncementPreviewProvider extends ServiceProvider<AppPluginApplication> {
  public readonly name: string = '@nocobase/app-plugin-announcements/preview';

  public override register(): void {
    this.app.container.singleton(
      announcementPreviewToken,
      () => new DefaultAnnouncementPreviewService(),
    );
  }

  public override async shutdown(): Promise<void> {
    const service = this.app.container.resolveIfCreated(announcementPreviewToken);
    if (service) {
      // Nur Ressourcen freigeben, die dieser Provider selbst erzeugt und verwaltet
    }
  }
}
```

Halten Sie strikte Zuständigkeitsgrenzen im Host-Lifecycle ein (die vollständige Startabfolge finden Sie unter [Services und Container](../../app/server/services-and-container.md)):

- **`register()` synchron und nebenwirkungsfrei halten**: Binden Sie ausschließlich Singletons/Instanzen oder registrieren Sie Erweiterungs-Factories; führen Sie keine Netzwerk-I/O aus und lesen Sie keine `writable`-Konfigurationsabschnitte (dies löst `CONFIG_READ_BEFORE_STORE` aus).
- **`boot()` für Initialisierung und Deklarationen nutzen**: Lesen Sie schreibbare Konfigurationen, abonnieren Sie Live-Konfigurationsänderungen, definieren Sie Autorisierungsressourcen und registrieren Sie Queue- oder Message-Broker-Consumer.
- **`start()` / `ready()` für aktive Worker nutzen**: Starten Sie plugin-eigene Executoren, Listener oder Timer, ohne während `ready()` davon auszugehen, dass der externe HTTP-Port bereits lauscht.
- **In `shutdown()` niemals über den eigenen Bereich hinausgehen**: Schützen Sie Bereinigungen mit `resolveIfCreated()`, damit das Herunterfahren keine verzögerten Singletons erzeugt, und **fahren Sie niemals** gemeinsam genutzte Host-Services wie `DatabaseManager`, Logging, Caching, Queue- oder Job-Services herunter.

## HTTP-Routen und Sicherheitsgrenzen

### Routen mit `defineApiRoutes` und `defineRootRoutes` beisteuern

Steuern Sie `/api`-Endpoints über `defineApiRoutes()` und Root-Endpoints (wie Webhooks oder Downloads) über `defineRootRoutes()` bei und übergeben Sie diese in `defineServerPlugin({ routes })`. Halten Sie vier paketübergreifende Regeln ein (siehe [Routen](../../app/server/routes.md)):

- **Sicherheitsgrenze jeder Route selbst verantworten**: Verlassen Sie sich niemals auf Middleware oder die Registrierungsreihenfolge eines anderen Plugins. Hängen Sie Authentifizierung (`authenticationToken`) und Autorisierung (`authorizationToken`) explizit an geschützte Routen an oder deklarieren Sie `security: []` und testen Sie den anonymen Zugriff für öffentliche Protokollgrenzen.
- **Benutzerdefinierte Pfade im camelCase mit Namespace strukturieren**: Legen Sie eigene Endpoints unter `/<namespace>/...` an, liefern Sie `{ data }` zurück, werfen Sie `ApiError` mit stabilen `reason`-Codes, validieren Sie Eingaben mit `apiValidator()` und dokumentieren Sie jede Route mit `describeRoute()`. Verwenden Sie `defineRepositoryApiRoutes()` für Collection-CRUD (siehe [Datenbank-Erweiterungen](database.md)).
- **Host-Services in der Routen-Factory auflösen**: Beziehen Sie Tokens über `app.container.resolve()` innerhalb von `defineApiRoutes((app) => ...)`, statt Clients auf Modulebene zu erzeugen.
- **Ejectable-Regeln bei Quellcode-Übernahme einhalten**: Registrieren Sie auslagerbare Routen in `package.json#nocobase.ejectable.server` mit der `operationId` als Schlüssel (siehe [Quellcode-Anpassung](../delivery/source-customization.md)).

### Berechtigungskataloge registrieren und Datenrichtlinien anwenden

Integrieren Sie sich direkt in den Autorisierungsdienst des Hosts, statt eigene Berechtigungstabellen anzulegen (siehe [Autorisierung](../../app/server/authorization.md)):

1. Exportieren Sie gemeinsame `pageAccess(...)`- und `actionAccess(...)`-Konstanten aus `shared/access.ts` über `@nocobase/authorization/core`.
2. Lösen Sie in `ServiceProvider.boot()` das `authorizationToken` auf und rufen Sie `authz.resources.define(...)` auf (lassen Sie `collection` bei reinen Schalterressourcen weg, geben Sie `collection` für Einzeltabellen-Ressourcen an oder `collections` samt `objectSlot` für Mehrtabellen-Ressourcen) – jeweils mit `{ ns: '<packageName>', key }`-Deskriptoren für `title`, `description` und `humanOnly`.
3. Schützen Sie Routen in der Reihenfolge `authentication` → `authz.guard(check)` → `apiValidator()` und setzen Sie anschließend Datenrichtlinien in Handlern über `ctx.require(check)`, `ctx.policy(check)` oder `ctx.policies(check)` durch. Aktivieren Sie `authentication.required({ scopedKeys: true })` nur für Routen, die nicht als `humanOnly` markiert sind.
4. Annotieren Sie zustandsändernde Endpoints mit `describeAudit()` aus `@nocobase/audit` und halten Sie Secrets aus den Audit-Metadaten fern.

## Hintergrundjobs, Queues und transaktionale Nachrichten

Plugins verwenden stets die vom Host verwalteten asynchronen Laufzeiten, die die Anwendung konfiguriert (`memory` / `inMemory` lokal, `redis` / `rabbitmq` in der Produktion), und überschreiben niemals globale Backend-Einstellungen. Die vollständige Laufzeitsemantik finden Sie unter [Hintergrundjobs](../../app/server/jobs.md), [Scheduler](../../app/server/scheduler.md), [Queues](../../app/server/queues.md) und [Message Broker](../../app/server/message-broker.md).

### Lifecycle von `JobExecutor` und `ScheduleExecutor`

Beachten Sie bei der Registrierung einmaliger Jobs (`JobExecutor`) oder wiederkehrender Zeitpläne (`ScheduleExecutor`) diese Zuständigkeitsregeln:

- **Job-Namen und Scopes mit dem Paketnamen versehen**: Verwenden Sie z. B. `static readonly jobName = '@acme/app-plugin-announcements/summary'` und halten Sie `jobName` über Refactorings hinweg stabil, damit eingereihte Jobs Deployments überstehen.
- **Payloads strikt als JSON halten und Services per Closure injizieren**: Übergeben Sie IDs statt laufender Instanzen oder Zugangsdaten, prüfen Sie `context.signal.throwIfAborted()` und gestalten Sie Schreibvorgänge idempotent für At-least-once-Zustellung.
- **Jobs vor `setup()` registrieren, nach `setup()` annehmen, in `shutdown()` zuerst stoppen**: Lösen Sie `jobExecutorServiceToken` in `ServiceProvider.start()` auf, registrieren Sie jede Job-Klasse vor `executor.setup()` und lehnen Sie neue Einreihungen ab, bevor Sie auf `executor.shutdown()` warten. Entfernen Sie persistente Zeitpläne niemals während `shutdown()` und fahren Sie niemals das Host-`jobExecutorServiceToken` herunter.

```ts
// server/jobs/provider.ts (zentrales Lifecycle-Grundgerüst)
import { jobExecutorServiceToken } from '@nocobase/app-server/jobs';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import type { JobClass, JobExecutor } from '@nocobase/jobs';
import { ServiceProvider } from '@nocobase/service-provider';

export class AnnouncementJobsProvider extends ServiceProvider<AppPluginApplication> {
  private executor?: JobExecutor;
  private accepting = false;

  public override async start(): Promise<void> {
    const jobs = this.app.container.resolve(jobExecutorServiceToken);
    const SummaryJob: JobClass<{ id: string }> = createSummaryJob(/* Services injizieren */);
    this.executor = jobs.getJobExecutor('@nocobase/app-plugin-announcements');
    // Jede Job-Klasse vor setup() registrieren, damit fortgesetzte Jobs ihren Handler finden
    this.executor.registerJob(SummaryJob);
    await this.executor.setup();
    this.accepting = true;
  }

  public override async shutdown(): Promise<void> {
    this.accepting = false;
    const executor = this.executor;
    this.executor = undefined;
    await executor?.shutdown();
  }
}
```

### Queue-Consumer und transaktionale Outbox / Inbox

- **Queues (`@nocobase/queue`)**: Lösen Sie `queueServiceToken` (`@nocobase/app-server/queue`) in `boot()` auf, registrieren Sie Handler über `queue.consumer('<packageName>/...').consume(withChannel(...))` und warten Sie in `shutdown()` auf die zurückgegebene Unsubscribe-Funktion.
- **Message Broker (`@nocobase/message-broker`)**: Lösen Sie `messageBrokerServiceToken` (`@nocobase/app-server/message-broker`) in `boot()` auf, abonnieren Sie mit `inbox: true` für idempotenten Konsum und melden Sie das Abonnement in `shutdown()` ab. Veröffentlichen Sie innerhalb fachlicher Transaktionen über `publish(message, { transaction })` mit einer stabilen `messageId`.

## Verifizierung und Tests

Testen Sie produktive Server-Exporte mit `@nocobase/app-testing/server`, echten Containern und echten Routenbeiträgen (siehe [Plugin-Tests](../delivery/testing.md)):

- **Container- und Token-Tests**: Prüfen Sie verzögerte Singleton-Erzeugung, geteilte Token-Identität und Bereinigung über `resolveIfCreated()`.
- **Tests produktiver Routen**: Rufen Sie `apiRoutes.createRouter(app)` auf, um unauthentifizierte Anfragen, nicht berechtigte Rollen, erratene IDs, `humanOnly`-Ablehnungen, API-Schlüssel mit eingeschränktem Scope sowie OpenAPI-Validierung (`findUndeclaredApiRoutes()` und `findApiDocumentSchemaProblems()`) abzudecken.
- **Statische Prüfungen und Workspace-Checks**:

```bash
pnpm --filter @nocobase/app-plugin-announcements check
pnpm nocobase authorization check
pnpm nocobase openapi check
```

## Weiterführende Dokumentation

- Zentrale Server-APIs: [Services und Container](../../app/server/services-and-container.md), [Routen](../../app/server/routes.md), [Autorisierung](../../app/server/authorization.md), [Hintergrundjobs](../../app/server/jobs.md)
- Fokussierte Plugin-Erweiterungsanleitungen: [Datenbank-Erweiterungen](database.md), [Konfigurationserweiterungen](configuration.md), [Internationalisierungserweiterungen](i18n.md)
- Struktur und auslagerbare APIs: [Plugin-Struktur](../start/plugin-structure.md), [Quellcode-Anpassung](../delivery/source-customization.md)
