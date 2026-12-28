---
title: Services und Container
metaDescription: "Registrieren und lösen Sie Client-Service-Tokens in NocoBase 3 auf, implementieren Sie ServiceProvider-Klassen, abonnieren Sie gemeinsamen Zustand, unterscheiden Sie app.config.get von app.config.public.get und verstehen Sie den fünfstufigen Start-Lebenszyklus sowie dreischichtige React Provider."
---

Client-Services teilen Geschäftsoperationen, ansichtsübergreifenden Zustand oder anwendungsweite Ressourcen über Seiten und Komponenten hinweg, ohne sie an den React-Komponentenbaum zu koppeln. `ServiceProvider`-Klassen registrieren Services im Dependency-Injection-Container von `ClientApplication`, und React-Komponenten lösen sie über Hooks auf.

Framework-übergreifende Konzepte zu Container und Lebenszyklus finden Sie unter [Dependency Injection und Service-Container](../../framework/dependency-injection.md) und [Start und Lebenszyklus](../../framework/startup-lifecycle.md).

## Wann Services eingesetzt werden und integrierte Tokens

Lagern Sie Logik in einen Client-Service aus – statt in lokalen Komponentenzustand oder Ad-hoc-React-Contexts –, wenn:

- mehrere Seiten Zustand, Caches oder Abonnements teilen (etwa den Echtzeit-Verbindungszustand, Autorisierungs-Snapshots oder den globalen Toast-Controller),
- Logik beim Start `apiClientToken`, `realtimeClientToken` oder Plugin-Services benötigt und beim Rollback oder Test-Teardown deterministisch aufgeräumt werden muss,
- sowohl React-Komponenten als auch `ServiceProvider`-Hooks anderer Plugins dasselbe Modul nutzen sollen.

Automatisch beim Start registrierte Kern- und Standardvorlagen-Client-Tokens:

| Service-Token | Quellpaket | Registriert durch | Verantwortung |
| --- | --- | --- | --- |
| `apiClientToken` | `@nocobase/app-client` | `CoreClientServiceProvider` | HTTP- und Repository-Client-Singleton; hängt `Accept-Language` automatisch an |
| `realtimeClientToken` | `@nocobase/app-client` | `CoreClientServiceProvider` | Verzögert verbundenes WebSocket-Realtime-Client-Singleton; wird bei `shutdown()` automatisch geschlossen |
| `toasterToken` | `@nocobase/app-client` | Vorlagen-Provider `DefaultClientServiceProvider` | Globaler Toast-Controller (`show` / `close`) |
| `authenticationClientToken` | `@nocobase/app-plugin-authentication/client` | Client-Plugin für Authentifizierung | Better-Auth-Browser-Client-Singleton |
| `authorizationClientToken` | `@nocobase/app-plugin-authorization/client` | Client-Plugin für Autorisierung | Client für Frontend-Berechtigungs-Snapshots und Echtzeit-Invalidierung |

## Client-Services schreiben und registrieren

### Tokens definieren und ServiceProvider implementieren

Erzeugen Sie ein eingefrorenes Objekt-Identitätstoken mit `createServiceToken<T>(name)` aus `@nocobase/service-provider` (zwei Aufrufe mit demselben Namen erzeugen unterschiedliche Tokens – exportieren und verwenden Sie immer genau ein Token).

In `ClientApplication` erhalten Provider-Konstruktoren zusätzlich ein optionales zweites Argument `context` (`{ packageName, source, options }`), um Plugin-Optionen auszulesen:

```ts
// client/services/order-draft-service.ts
import type { ApiClient } from '@nocobase/app-client';
import { createServiceToken } from '@nocobase/service-provider';

export interface OrderDraftSnapshot {
  readonly count: number;
  readonly syncing: boolean;
}

export class OrderDraftService {
  private snapshot: OrderDraftSnapshot = { count: 0, syncing: false };
  private readonly listeners = new Set<() => void>();

  public constructor(private readonly api: ApiClient) {}

  public getSnapshot = (): OrderDraftSnapshot => this.snapshot;

  public subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  public async refreshCount(signal?: AbortSignal): Promise<void> {
    this.update({ ...this.snapshot, syncing: true });
    try {
      const count = await this.api.repository('orders').count({
        filter: { status: 'draft' },
        signal,
      });
      this.update({ count, syncing: false });
    } catch (error) {
      this.update({ ...this.snapshot, syncing: false });
      throw error;
    }
  }

  public dispose(): void {
    this.listeners.clear();
  }

  private update(next: OrderDraftSnapshot): void {
    this.snapshot = next;
    for (const listener of this.listeners) listener();
  }
}

export const orderDraftServiceToken =
  createServiceToken<OrderDraftService>('app/order-draft-service');
```

Registrieren Sie den Service in `client/service-provider.ts` (oder registrieren Sie einen weiteren Provider in `client/runtime.ts`):

```ts
// client/service-provider.ts
import {
  apiClientToken,
  type ClientApplication,
} from '@nocobase/app-client';
import type { ClientServiceProviderContext } from '@nocobase/app-client/plugins';
import { ServiceProvider } from '@nocobase/service-provider';
import {
  OrderDraftService,
  orderDraftServiceToken,
} from './services/order-draft-service.js';

export class OrdersClientServiceProvider extends ServiceProvider<ClientApplication> {
  public readonly name = 'app/orders-client';

  public constructor(
    app: ClientApplication,
    private readonly context?: ClientServiceProviderContext,
  ) {
    super(app);
  }

  public override register(): void {
    this.app.container.singleton(orderDraftServiceToken, (resolver) => {
      return new OrderDraftService(resolver.resolve(apiClientToken));
    });
  }

  public override shutdown(): void {
    // Immer resolveIfCreated nutzen, damit shutdown niemals ein ungenutztes Singleton verzögert instanziiert
    this.app.container.resolveIfCreated(orderDraftServiceToken)?.dispose();
  }
}
```

### singleton, instance und Container-Regeln

Der Client-Container erzwingt strikte Invarianten:

- **`singleton(token, factory)`**: Instanziiert verzögert beim ersten `resolve(token)`, cacht sowohl die aufgelöste Instanz als auch eventuelle Factory-Fehler (`state: 'failed'`) und erkennt zyklische Abhängigkeiten (`A -> B -> A`).
- **`instance(token, value)`**: Bindet ein vorhandenes Objekt sofort (wird in der Standardvorlage für `toasterToken` verwendet).
- **Keine doppelten Tokens oder Provider-Namen**: Das doppelte Registrieren desselben `ServiceToken` oder zweier Provider mit demselben `name` wirft beim Start einen Fehler.
- **Schreibgeschütztes `app.services`**: Übergeben Sie bevorzugt `ServiceResolver` (`has`, `resolve`, `resolveIfCreated`), wenn Aufrufer Services ausschließlich lesen.

## Services in Komponenten und Tests verwenden

### useService, useClientApplication und Zustandsabonnements verwenden

`@nocobase/app-client` exportiert vier Container-Hooks:

- `useService(token)`: Löst ein Token aus der aktiven `ClientApplication` auf; wirft außerhalb von `AppClientRoot` / `AppClientProviders` einen Fehler.
- `useClientApplication()`: Liefert die aktive `ClientApplication` (`app.config`, `app.runtime`, `app.services`).
- `useApiClient()`: Kurzform zum Auflösen von `apiClientToken`.
- `useToaster()`: Löst `toasterToken` auf und fällt außerhalb einer App oder vor der Registrierung auf eine sichere Konsolen-Ausgabe zurück, statt einen Fehler zu werfen.

Abonnieren Sie veränderlichen Service-Zustand in Komponenten über Reacts `useSyncExternalStore`:

```tsx
import { useEffect, useSyncExternalStore } from 'react';
import { useService } from '@nocobase/app-client';
import { orderDraftServiceToken } from '../services/order-draft-service.js';

export function DraftOrdersBadge() {
  const drafts = useService(orderDraftServiceToken);
  const { count } = useSyncExternalStore(drafts.subscribe, drafts.getSnapshot);

  useEffect(() => {
    const controller = new AbortController();
    void drafts.refreshCount(controller.signal).catch(() => {});
    return () => controller.abort();
  }, [drafts]);

  return <span>{count}</span>;
}
```

### Abbruch von Anfragen und Unit-Tests mit AppClientProviders

- **Abbruch beim Unmount**: Nehmen Sie bei asynchronen Service-Methoden ein optionales `AbortSignal` entgegen und brechen Sie es beim Aufräumen der Komponente ab. Für von Benutzern abgeschickte Schreibformulare kombinieren Sie Service-Aufrufe mit `useSubmission` unter [API-Anfragen](api-requests.md), um Idempotenzschlüssel durchzusetzen und doppelte Übermittlungen zu verhindern.
- **Einbindung in Unit-Tests**: Browser-Einstiegspunkte rendern `<AppClientRoot app={app} />` (das `<BrowserRouter basename>` verwaltet). Umschließen Sie in Vitest- / Testing-Library-Tests `<AppClientProviders app={app}>` mit einem eigenen `<MemoryRouter>` und rufen Sie in `afterEach` `await app.shutdown()` auf.

## Client-Konfiguration und vom Server veröffentlichte öffentliche Konfiguration

Browser-Code greift über `app.config` auf zwei strikt getrennte Konfigurations-Namespaces zu: `app.config.get(path)` liest Standardwerte aus `client/config/index.ts`, überlagert von serverseitigen `client.*`-Overrides, während `app.config.public.get(path)` schreibgeschützte Werte liest, die explizit über serverseitige `public`-Freigabelisten veröffentlicht wurden (eine Vermischung beider Kanäle wirft in der Entwicklung einen Fehler oder protokolliert eine Warnung).

Den Aufbau von `client/config/`, die Deklaration eigener Client-Abschnitte, Zweikanal-Schutzmechanismen sowie die Modulerweiterung von `PublicAppConfig` finden Sie unter [Client > Konfiguration](configuration.md).

## Start-Lebenszyklus und React-Provider-Schichten

### Fünfstufige Startreihenfolge und Zeitpunkt von shutdown

Der Browser-Einstiegspunkt (`client/index.tsx`) führt `resolveAppRuntime(appRuntime)` -> `createApp(runtime)` -> `await app.start()` -> `root.render(<AppClientRoot app={app} />)` aus und rendert bei Fehlern `<AppStartupError>` samt Bereinigung.

Provider registrieren sich in fester Reihenfolge: `CoreClientServiceProvider` (zuerst) -> `client/service-provider.ts` der Anwendung -> `serviceProviders` der Plugins in der Reihenfolge von `client/plugins.ts`. `app.start()` läuft exakt in dieser Sequenz ab:

1. `register()` (synchrone Token-Registrierung)
2. `await boot()` (asynchrone Initialisierung und pluginübergreifende Verdrahtung)
3. `renderConfig` einfrieren (`createRenderConfig(this)`) und `await runtime.validate?.(this)` ausführen
4. `await start()` (Laufzeit-Listener starten, etwa die Synchronisierung der Dokument-Locale durch `CoreClientServiceProvider`)
5. `await ready()` (abschließende Bereitschaftsarbeiten; schaltet den Zustand auf `'started'` um – ein Lesen von `app.renderConfig` vor diesem Punkt wirft einen Fehler)

Jeder Fehler wechselt in den Zustand `'failed'` und ruft `shutdown()` in umgekehrter Reihenfolge über alle initialisierten Provider auf (`'new'` und `'shutdown'` werden übersprungen, mehrere Fehler in einem `AggregateError` gesammelt). Beachten Sie, dass **das Schließen eines Browser-Tabs `app.shutdown()` nicht aufruft** – `shutdown()` läuft beim Start-Rollback, beim Test-Teardown und beim Unmount eingebetteter Instanzen.

### Dreischichtige React Provider und Platzierung von QueryClient

`<AppClientProviders>` bindet Provider in fester Reihenfolge von außen nach innen ein:

1. `<ClientApplicationContext.Provider>` und `<NavigationGuardProvider>`
2. Feste äußere Vorlagen-Provider (`AppI18nProvider`, `AppSidebarPreferenceProvider`)
3. Nach Schichten sortierte `reactProviders`:
   - **`'root'`-Schicht**: ausschließlich `client/react-providers.ts` der Anwendung (z. B. `theme`)
   - **`'application'`-Schicht**: ausschließlich `client/react-providers.ts` der Anwendung (Standardschicht, z. B. `toaster`)
   - **`'extension'`-Schicht**: ausschließlich Client-Plugins (z. B. `authentication` -> `authorization`)
4. **`<RoutesQueryClientProvider>` (am weitesten innen)** umschließt `<AppRouter>`

Für `reactProviders` gelten drei strenge Regeln:

- **Strikte Schichtenzugehörigkeit**: Das Deklarieren von `layer: 'extension'` im Anwendungscode oder von `layer: 'root' | 'application'` in einem Plugin wirft beim Start einen Fehler.
- **Topologische Reihenfolge innerhalb derselben Schicht**: `before` und `after` erfordern paketqualifizierte IDs (`<packageName>:<name>`), dürfen keine Provider aus einer anderen Schicht referenzieren und weisen Zyklen ab.
- **Innerster `QueryClient`**: Da `<RoutesQueryClientProvider>` die Routen innerhalb aller `reactProviders` umschließt, **können React Provider nicht auf den TanStack-Query-Cache der Routen zugreifen**. Teilen Sie routenübergreifenden Zustand über Client-Services oder innerhalb der Routen eingebundene Komponenten.

## Weiterführende Dokumentation

- Serverseitiger Dependency-Injection-Container und `ServiceProvider`-Lebenszyklus: [Server › Services und Container](../server/services-and-container.md)
- Anwendungsseiten, verschachtelte Routen und Navigationsmenüs deklarieren: [Seiten und Menüs](pages-and-menus.md)
- Container-Zustandsautomat, Token-Identität und Startphasen-Barrieren: [Dependency-Injection-Container](../../framework/dependency-injection.md), [Start-Lebenszyklus](../../framework/startup-lifecycle.md)
- Nachschlagetabelle für integrierte Client- und Server-Service-Tokens: [Service-Tokens](../../reference/service-tokens.md)
