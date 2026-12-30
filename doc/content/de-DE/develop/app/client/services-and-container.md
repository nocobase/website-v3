---
title: Services und Container
metaDescription: "Lernen Sie clientseitige Geschäftsservices und Dependency Injection in NocoBase 3 Schritt für Schritt kennen: vier Kernkonzepte, den ersten Client-Service in vier Schritten erstellen und abonnieren, häufige integrierte Tokens und Hooks, Registrierungsreihenfolge, Lebenszyklus-Fallstricke sowie Tests."
---

Seitenübergreifenden geteilten Zustand, Polling oder Echtzeit-Abonnements direkt in React-Komponenten zu schreiben, erschwert rasch die Synchronisierung zwischen Ansichten. Objekte einfach an globale Modulvariablen zu hängen, verhindert wiederum den Zugriff auf erst zur Laufzeit verdrahtete `ApiClient`-, Konfigurations- und Plugin-Services, führt zu gegenseitiger Beeinflussung paralleler Tests und erlaubt keine geordnete Ressourcenfreigabe bei einem Start-Rollback oder beim Entladen.

Nicht jede Frontend-Logik gehört in den Service-Container:

- **Reine Hilfsfunktionen** (wie Formatierung oder zustandslose Validierung) importieren Sie einfach über normale TypeScript-`export`s.
- **Laden und Cachen von Serverdaten** sollten vorrangig über TanStack Query erfolgen (siehe [API-Anfragen](api-requests.md)).
- **UI-Kontexte und globale Wrapper-Komponenten** im React-Baum (wie Themes und der Toast-Host) gehören in `client/react-providers.ts` (siehe [Frontend-Komponenten › Globale React Provider](components.md#globale-react-provider)).

Wenn eine Funktion von `apiClientToken`, `realtimeClientToken` oder anderen Plugin-Services abhängt, veränderlichen Zustand und Operationen seitenübergreifend teilt oder langlebige Ressourcen über Start und Stopp hinweg verwaltet, kapseln Sie sie als Client-Service über `@nocobase/service-provider`. Jede `ClientApplication` pflegt außerhalb des React-Komponentenbaums einen eigenen Lazy-Singleton-`ServiceContainer`, und Komponenten lösen Services bei Bedarf über React Hooks auf.

> [!TIP]
> Diese Seite konzentriert sich auf die praktische Client-Anwendungsentwicklung. Tiefere Einblicke in den Vier-Zustands-Automaten des Containers, Token-Identität über Paketgrenzen hinweg und die Startreihenfolge aller drei Laufzeiten finden Sie unter [Dependency-Injection-Container](../../framework/dependency-injection.md) und [Start-Lebenszyklus](../../framework/startup-lifecycle.md).

## Vier Kernkonzepte

Klären Sie vor dem Schreiben von Code die Rollenverteilung der vier Konzepte im Client:

| Konzept | Rolle | Typisches Muster |
| --- | --- | --- |
| **Service (Client-Service)** | Normale TypeScript-Klasse für ansichtsübergreifende Operationen, externen Zustand oder langlebige Ressourcen | `class OrderDraftService { ... }` |
| **ServiceToken** | Streng typisierter Schlüssel, der per Objektreferenz verglichen wird und vollständige Typen erhält | `createServiceToken<OrderDraftService>('app/order-draft-service')` |
| **ServiceContainer** | Anwendungsweiter Singleton-Container für Instanzen und Abhängigkeitsauflösung (schreibgeschützte Sicht: `app.services`) | `container.singleton(...)` / `app.services.resolve(...)` |
| **ServiceProvider** | Registriert Services außerhalb des React-Baums im Container und klinkt sich in Start- und Stopp-Phasen ein | `class OrdersClientProvider extends ServiceProvider<ClientApplication>` |

Der gesamte Ablauf umfasst nur vier Schritte: **Service und Token definieren -> in `register()` des Providers im Container registrieren -> Provider an `client/service-provider.ts` anhängen -> in Komponenten über `useService(token)` auflösen und abonnieren**.

## Schnellstart: ersten Client-Service anlegen und aufrufen

Das folgende Minimalbeispiel verdrahtet einen vollständigen Client-Service, der die Anzahl der Bestellentwürfe seitenübergreifend teilt, beim Mounten lädt und laufende Anfragen beim Unmounten abbricht.

### Schritt 1: Service-Klasse und Token erstellen

Legen Sie `client/services/order-draft-service.ts` an, nehmen Sie Abhängigkeiten (wie `ApiClient`) über den Konstruktor entgegen und exportieren Sie das zugehörige `ServiceToken` aus demselben Modul:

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

  constructor(private readonly api: ApiClient) {}

  getSnapshot = (): OrderDraftSnapshot => this.snapshot;

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  async refreshCount(signal?: AbortSignal): Promise<void> {
    this.update({ ...this.snapshot, syncing: true });
    try {
      const response = await this.api.request<{ data: { count: number } }>({
        path: '/orders/draft-summary',
        signal,
      });
      this.update({ count: response.data.count, syncing: false });
    } catch (error) {
      this.update({ ...this.snapshot, syncing: false });
      throw error;
    }
  }

  dispose(): void {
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

### Schritt 2: ServiceProvider schreiben und im Container registrieren

Legen Sie `client/providers/orders.ts` an, registrieren Sie `OrderDraftService` in der synchronen Methode `register()` als Lazy-Singleton (der Factory-Parameter `resolver` ist eine schreibgeschützte Sicht zur Auflösung weiterer integrierter oder eigener Tokens) und geben Sie eigene Ressourcen in `shutdown()` frei:

```ts
// client/providers/orders.ts
import {
  apiClientToken,
  type ClientApplication,
} from '@nocobase/app-client';
import { ServiceProvider } from '@nocobase/service-provider';
import {
  OrderDraftService,
  orderDraftServiceToken,
} from '../services/order-draft-service.js';

export default class OrdersClientProvider extends ServiceProvider<ClientApplication> {
  readonly name = 'app/orders-client';

  override register(): void {
    this.app.container.singleton(
      orderDraftServiceToken,
      (resolver) => new OrderDraftService(resolver.resolve(apiClientToken)),
    );
  }

  override shutdown(): void {
    // Immer resolveIfCreated nutzen, damit beim Herunterfahren kein ungenutztes Lazy-Singleton erzeugt wird
    this.app.container.resolveIfCreated(orderDraftServiceToken)?.dispose();
  }
}
```

Jeder Provider-`name` muss anwendungsweit eindeutig sein, sonst schlägt die Registrierung sofort fehl. Wenn Services voneinander abhängen, rufen Sie in der Factory einfach `resolver.resolve(otherToken)` auf. In eigenständigen Plugins können Sie zusätzlich über den zweiten Konstruktorparameter `context` auf Plugin-Optionen zugreifen (siehe [Client-Erweiterungen](../../plugins/extensions/client.md)).

### Schritt 3: Provider in die Anwendungsliste aufnehmen

Hängen Sie `OrdersClientProvider` an das Standardexport-Array in `client/service-provider.ts` an (`client/runtime.ts` importiert diesen Standardexport automatisch, sodass `runtime.ts` unverändert bleibt):

```ts
// client/service-provider.ts
import { ClientApplication, toasterToken } from '@nocobase/app-client';
import type { ClientServiceProviderConstructor } from '@nocobase/app-client/plugins';
import { ServiceProvider } from '@nocobase/service-provider';

import { createToaster } from './lib/toaster.js';
import OrdersClientProvider from './providers/orders.js';

export class DefaultClientServiceProvider extends ServiceProvider<ClientApplication> {
  readonly name = '@nocobase/app-template-default/client';
  // ... ursprüngliche register- / boot- / shutdown-Implementierung der Vorlage beibehalten
}

const serviceProviders: readonly ClientServiceProviderConstructor[] = [
  DefaultClientServiceProvider,
  OrdersClientProvider,
];

export default serviceProviders;
```

> [!IMPORTANT]
> Behalten Sie beim Hinzufügen eigener Provider immer den vorinstallierten `DefaultClientServiceProvider` bei: Er registriert `toasterToken` (Grundlage für `useToaster()` in der gesamten Anwendung) und synchronisiert beim Start `document.title`. Ein Entfernen deaktiviert globale Toast-Meldungen.

### Schritt 4: Service in einer Komponente auflösen und abonnieren

Rufen Sie in einer Seite oder geteilten Komponente `useService(orderDraftServiceToken)` auf, um das Service-Singleton zu erhalten, und abonnieren Sie Zustandsänderungen mit Reacts `useSyncExternalStore`:

```tsx
// client/components/draft-orders-badge.tsx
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

`useService()` gibt lediglich die Service-Referenz aus dem Container synchron zurück; interne Feldänderungen werden nicht beobachtet und lösen kein erneutes Rendern aus. Jeder veränderliche Zustand, der die Oberfläche steuert, muss über `useSyncExternalStore` angebunden werden.

## Häufige integrierte Service-Tokens und Lebenszyklus-Fallstricke

### Häufig verwendete Client-Tokens und Zugriffs-Hooks

In Client-`ServiceProvider`-Factories, Geschäftsservices und Komponenten kommen vor allem folgende integrierte Tokens zum Einsatz (vollständige Übersicht unter [Service-Tokens](../../reference/service-tokens.md)):

| Token | Importpfad | Zweck und Kurz-Hook |
| --- | --- | --- |
| `apiClientToken` | `@nocobase/app-client` | HTTP-, Streaming- und Remote-Repository-Client, sendet automatisch `Accept-Language` (`useApiClient()` in Komponenten) |
| `realtimeClientToken` | `@nocobase/app-client` | Lazy-WebSocket-Echtzeit-Client, schließt beim Herunterfahren automatisch (für Seitenaktualisierungen vorrangig die Hooks unter [Echtzeit-Abonnements](realtime.md) nutzen) |
| `toasterToken` | `@nocobase/app-client` | Globaler Toast-Benachrichtigungsservice (`useToaster()` in Komponenten, `resolveToaster(app.services)` außerhalb von React) |
| `authenticationClientToken` | `@nocobase/app-plugin-authentication/client` | Better-Auth-Browser-Client-Singleton (in Komponenten vorrangig `useAuthentication()` nutzen) |
| `authorizationClientToken` | `@nocobase/app-plugin-authorization/client` | Frontend-Berechtigungs-Snapshot und Zugriffs-Client (in Komponenten vorrangig `useCan()` nutzen) |

`@nocobase/app-client` exportiert folgende Container-Zugriffshilfen:

- **`useService(token)`**: Löst das angegebene Token aus der aktuellen `ClientApplication` auf; wirft außerhalb von `<AppClientRoot>` / `<AppClientProviders>` einen Fehler.
- **`useClientApplication()`**: Gibt die aktuelle `ClientApplication`-Instanz für den Zugriff auf das schreibgeschützte `app.services`, `app.runtime` sowie das zweikanalige `app.config` zurück (zu den Regeln für `app.config.get()` und `app.config.public.get()` siehe [Client › Konfiguration](configuration.md)).
- **`useApiClient()`**: Kurzform für `useService(apiClientToken)`.
- **`useToaster()` und `resolveToaster(app.services)`**: Für React-Komponenten beziehungsweise Nicht-React-Servicecode; ist `toasterToken` nicht registriert oder wird außerhalb des App-Baums aufgerufen, fallen beide sicher auf Konsolenausgaben zurück, ohne einen Fehler zu werfen.

### Client-Lebenszyklus und Fallstricke der Registrierungsreihenfolge

Während `ClientApplication.start()` durchlaufen alle Provider gemeinsame Phasenbarrieren in der Reihenfolge `register()` -> `boot()` -> *(Einfrieren von `renderConfig` und Ausführen von `runtime.validate`)* -> `start()` -> `ready()` und übergeben erst im Zustand `'started'` an `<AppClientRoot app={app} />` (vollständiger Zustandsautomat und Fehler-Rollback unter [Start-Lebenszyklus](../../framework/startup-lifecycle.md) und [Dependency-Injection-Container](../../framework/dependency-injection.md)). Achten Sie auf vier clientseitige Stolpersteine:

- **Anwendungs-Provider registrieren vor Plugins (umgekehrt zum Server)**: Die Client-Reihenfolge lautet Kern-Framework -> Anwendung `client/service-provider.ts` -> Plugins `client/plugins.ts` (damit `toasterToken` der Vorlage bereits vor dem Booten der Plugins bereitsteht). Da alle `register()`-Aufrufe abgeschlossen sind, bevor irgendein `boot()` läuft, kann eine Lazy-`singleton()`-Factory der Anwendung problemlos Plugin-Tokens auflösen. Da **Anwendungs-`boot()` jedoch vor Plugin-`boot()` läuft**, gehört Initialisierungslogik, die auf erst im `boot()` eines Plugins eingerichtete Abonnements oder Zustände angewiesen ist, in `start()`, `ready()` oder in den ersten fachlichen Aufruf.
- **`register()` bleibt streng synchron und Tokens werden nach Referenz gesucht**: Rufen Sie in `register()` ausschließlich `singleton()` oder `instance()` auf, ohne Netzwerkanfragen oder asynchrone Arbeit. Exportieren und verwenden Sie jedes Token aus genau einem Modul (zwei Aufrufe von `createServiceToken('gleicher-name')` liefern ungleiche Objekte). Doppelte Bindungen und zyklische Abhängigkeiten werfen sofort einen Fehler, und ein Factory-Fehler wird als fehlgeschlagene Bindung zwischengespeichert.
- **Das Schließen eines Browser-Tabs ruft `shutdown()` nicht auf**: `shutdown()` läuft nur bei einem Start-Rollback, beim Aufräumen von Unit-Tests und beim Entladen eingebetteter Anwendungen in umgekehrter Registrierungsreihenfolge. Halten Sie `shutdown()` idempotent, verwenden Sie `resolveIfCreated()`, um Lazy-Singletons beim Abbau nicht nachträglich zu erzeugen, und geben Sie nur eigene Ressourcen frei — schließen Sie niemals geteilte Framework-Services wie `realtimeClientToken`.
- **Container-Singletons werden beim Kontowechsel nicht automatisch geleert**: Anders als routeninterne TanStack-Query-Caches, die bei Sitzungswechseln neu gemountet und geleert werden, bleiben Container-Services über die gesamte Lebensdauer der Seite bestehen. Wenn ein Service benutzerbezogene Daten oder Abonnements puffert, setzen Sie diese beim Abmelden oder Sitzungswechsel explizit zurück, um kontoübergreifende Datenlecks zu vermeiden.

## Praxisempfehlungen und Tests

### Zuständigkeitsgrenzen zwischen Services und Komponenten

Belassen Sie **ansichtsübergreifenden Zustand und wiederverwendbare Operationen** in Client-Services und **Rendering sowie Interaktions-Lebenszyklen** in Komponenten:

| Schicht | Verantwortlich für | Nicht verantwortlich für |
| --- | --- | --- |
| **Komponenten (Seiten und UI-Komponenten)** | UI-Rendering, Benutzerereignisse, Erzeugen und Abbrechen von `AbortController`, Formularübermittlung und Rückmeldung über `useSubmission` und `useToaster` | Duplizieren seitenübergreifender Zustandssynchronisation, Ablegen geteilter Singletons oder Verbindungen auf Modulebene |
| **Client-Services** | Seitenübergreifender Zustand und Operationsorchestrierung, Kapseln von `ApiClient`- / `RealtimeClient`-Aufrufen, Abonnements und Ressourcenfreigabe | Lokale Formularentwürfe einzelner Komponenten, direkte DOM-Manipulation oder Kopplung an ein bestimmtes Seitenlayout |

### Zustandsabonnements, Anfrageabbruch und Nutzung außerhalb von React

- **Referenzstabile Snapshots für `useSyncExternalStore`**: `getSnapshot()` muss bei unverändertem Zustand dieselbe Objektreferenz zurückgeben und erst bei Änderungen auf ein neues Objekt wechseln (z. B. `this.snapshot = next`). Ein bei jedem Aufruf neu erzeugtes Objektliteral (`() => ({ count: this.count })`) führt zu einer Endlosschleife beim Rendern.
- **Optionales `AbortSignal` bei asynchronen Lesezugriffen**: Lassen Sie die aufrufende Komponente veraltete Anfragen in der `useEffect`-Bereinigung oder bei erneutem Auslösen abbrechen. Für Formularschreibvorgänge empfiehlt sich `useSubmission` aus [API-Anfragen](api-requests.md) für Idempotenzschlüssel und Timeouts.
- **Container-Services und Toasts außerhalb von React nutzen**: Lösen Sie Abhängigkeiten in einem anderen Client-Service oder `ServiceProvider`-Hook über `app.services` beziehungsweise Konstruktorinjektion auf und nutzen Sie `resolveToaster(app.services)` mit `errorToastOptions(error)`, um die Server-`requestId` zu erhalten:

```ts
import { errorToastOptions, resolveToaster } from '@nocobase/app-client';

const toaster = resolveToaster(this.app.services);

try {
  await orderDrafts.refreshCount();
} catch (error) {
  toaster.show({
    type: 'error',
    title: 'Anzahl der Bestellentwürfe konnte nicht aktualisiert werden',
    ...errorToastOptions(error),
  });
}
```

### Services in Unit- und Komponententests injizieren

Da der Container keine doppelten Bindungen für dasselbe Token zulässt, werden Test-Doubles während des Zusammenbaus in drei Stufen injiziert (vollständiger Testleitfaden unter [Testen](../testing.md)):

- **Reine Service-Unit-Tests**: Umgehen Sie den Container und übergeben Sie minimale Fakes direkt an `new OrderDraftService(fakeApi)`, um Zustandsübergänge, Abbruchsignale und Fehlerbehandlung zu prüfen.
- **Komponenten- und Container-Integrationstests (empfohlen)**: Nutzen Sie `renderWithApp()` und `answerApi()` aus `@nocobase/app-testing/client`. Die Hilfsfunktion startet eine Test-`ClientApplication` samt `<MemoryRouter>`, `<AppClientProviders>`, `TestToaster` (auslesbar über `view.toasts()`) und automatischem `app.shutdown()` nach Testende; über den `services`-Callback registrieren Sie Ihren Service oder Test-Doubles beim Start:

```tsx
// tests/client/draft-orders-badge.test.tsx
import { apiClientToken } from '@nocobase/app-client';
import { answerApi, renderWithApp } from '@nocobase/app-testing/client';
import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { DraftOrdersBadge } from '../../client/components/draft-orders-badge.js';
import {
  OrderDraftService,
  orderDraftServiceToken,
} from '../../client/services/order-draft-service.js';

describe('DraftOrdersBadge', () => {
  it('renders draft order count from client service', async () => {
    await renderWithApp(<DraftOrdersBadge />, {
      services: (app) => {
        app.container.singleton(
          orderDraftServiceToken,
          (resolver) =>
            new OrderDraftService(resolver.resolve(apiClientToken)),
        );
      },
      fetch: answerApi((call) => {
        if (call.method === 'GET' && call.path === 'orders/draft-summary') {
          return { data: { count: 3 } };
        }
        throw new Error(`Unexpected request: ${call.method} ${call.path}`);
      }),
    });

    expect(await screen.findByText('3')).toBeVisible();
  });
});
```

- **Tests für benutzerdefinierte Laufzeit-Assemblierung**: Nur wenn Sie die vollständige `client/runtime.ts` oder eine eigene `createRenderConfig` testen, führen Sie `resolveAppRuntime()` -> `createApp()` -> `await app.start()` manuell aus, umschließen `<AppClientProviders app={app}>` mit `<MemoryRouter>` (`<AppClientRoot>` bringt bereits `<BrowserRouter>` mit) und rufen beim Aufräumen `await app.shutdown()` auf.

## Verwandte Dokumente

- Container-Zustandsautomat, Token-Identität und Test-Doubles: [Dependency-Injection-Container](../../framework/dependency-injection.md)
- `ServiceProvider`-Phasenbarrieren und Startreihenfolge der drei Laufzeiten: [Start-Lebenszyklus](../../framework/startup-lifecycle.md)
- Vollständige Übersicht aller Framework- und offiziellen Plugin-Tokens: [Service-Tokens](../../reference/service-tokens.md)
- Serverseitige Service-Registrierung und Wiederverwendung über mehrere Einstiegspunkte: [Server › Services und Container](../server/services-and-container.md)
- Globale React-Context-Wrapper und Ebenenregeln: [Frontend-Komponenten › Globale React Provider](components.md#globale-react-provider), [Plugin-Assemblierung](../../framework/plugin-assembly.md)
- Zweikanalige Browser-Konfiguration, API-Anfragen und Frontend-Tests: [Client › Konfiguration](configuration.md), [API-Anfragen](api-requests.md), [Testen](../testing.md)
