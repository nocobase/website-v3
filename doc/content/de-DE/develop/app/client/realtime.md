---
title: Echtzeit-Abonnements
metaDescription: "Nutzen Sie useRealtimeRefresh, refreshRealtimeQueries, useRealtimeReadiness, useRealtimeTopic und realtimeClientToken im NocoBase-3-Client Schritt für Schritt: Live-Aktualisierungen von Seiten, Vermeidung von Race-Conditions beim Erstladen, Wiederverwendung in Services außerhalb von React, Client-Konfiguration, Hintergrund-Pausierung und Resync-Wiederherstellung."
---

Echtzeit-Abonnements im NocoBase-3-Client folgen dem Modell **leichtgewichtige Server-Push-Invalidierung mit authentifiziertem HTTP-Refetch**. Der Client bietet keine `publish()`-Methode. Der Anwendungscontainer registriert standardmäßig das verzögert verbundene globale Singleton `realtimeClientToken` – inklusive automatischer Wiederverbindung bei Sitzungswechseln, Live-Berechtigungsinvalidierung und einem Offline-Statusbanner –, sodass Seiten WebSockets niemals manuell verwalten müssen.

> [!TIP]
> Alle fachlichen Schreibvorgänge und verbindlichen Snapshot-Lesezugriffe laufen weiterhin über [API-Anfragen](api-requests.md). Wie Sie Topics auf dem Server deklarieren, ressourcenbezogene Neuautorisierung durchsetzen und Signale nach Transaktions-Commits veröffentlichen, erfahren Sie unter [Realtime](../server/realtime.md).

## Schnellstart: Ansichten mit `useRealtimeRefresh` aktualisieren

Für die meisten Geschäftsseiten genügt zum Einrichten von Live-Aktualisierungen die Kombination aus `useRealtimeRefresh` und `refreshRealtimeQueries` aus `@nocobase/app-client`:

```tsx
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  refreshRealtimeQueries,
  useApiClient,
  useRealtimeRefresh,
} from '@nocobase/app-client';

export function OrdersListPage() {
  const api = useApiClient();
  const queryClient = useQueryClient();

  const ordersQuery = useQuery({
    queryKey: ['orders', 'list'],
    queryFn: () =>
      api
        .repository<Order>('orders')
        .findMany({ sort: (s) => s.field('createdAt').desc() }),
  });

  const realtime = useRealtimeRefresh(
    'orders:list',
    (signal) =>
      refreshRealtimeQueries(queryClient, { queryKey: ['orders', 'list'] }, signal),
    { delayMs: 150 },
  );

  return (
    <div>
      {realtime.status === 'failed' && (
        <button type="button" onClick={realtime.retry}>
          Live-Aktualisierungen erneut versuchen
        </button>
      )}
      {/* ordersQuery.data rendern */}
    </div>
  );
}
```

### Drei zentrale Regeln

1. **Kombinieren Sie TanStack Query immer mit `refreshRealtimeQueries` statt mit reinem `invalidateQueries`**: Trifft eine Invalidierung ein, während noch eine ältere HTTP-Anfrage läuft, wartet `refreshRealtimeQueries()` auf den Abschluss der laufenden `query.promise` (unter Beachtung des eigenen `signal`, ohne andere Beobachter abrupt abzubrechen), bevor ein exakter Refetch ausgelöst wird – so können veraltete Antworten keinen neueren Zustand überschreiben. Liefert der Refetch einen `ApiClientError` mit `401` oder `403`, werden sensible Daten im Cache sofort geleert und der Fehler weitergeworfen.
2. **`refresh(signal)` muss das echte Request-`Promise` zurückgeben und darf Fehler nicht verschlucken**: Inline-Callbacks werden intern über `callbacksRef` stabil gehalten und lösen kein unnötiges Neu-Abonnieren aus. Ein synchroner Auslöser ohne zurückgegebenes `Promise` (etwa `useListData().reload` aus der Standardvorlage) oder das Abfangen von Fehlern zu `undefined` verhindert jedoch, dass der Scheduler überlappende Läufe serialisiert, den Fehlerzustand verfolgt oder automatisch wiederholt.
3. **Automatische initiale `onReady`-Kalibrierung**: Nach dem Mounten von `useRealtimeRefresh` löst die erste `subscribed`-Bestätigung des Servers eine einmalige Kalibrierungs-Aktualisierung aus, um die Lücke zwischen dem ersten HTTP-Lesevorgang und dem Aktivwerden des Abonnements zu schließen. Wie Sie doppelte Initial-Abrufe vollständig vermeiden, zeigt `useRealtimeReadiness` weiter unten.

### Debounce-Zusammenfassung, Hintergrund-Pausierung und Wiederholungsoptionen

`useRealtimeRefresh(topic, refresh, options?)` unterstützt folgende gängige Optionen:

| Option | Standard | Beschreibung |
| --- | --- | --- |
| `enabled` | `true` | `false` oder ein leeres `topic` (`null` / `undefined`) pausiert und beendet das Abonnement |
| `delayMs` | `100` | Debounce-Zeitfenster (ms) zum Zusammenfassen kurz aufeinanderfolgender Ereignisse |
| `retries` / `retryDelayMs` / `retryMaxDelayMs` | `3` / `1000` / `30000` | Wiederholungen mit exponentiellem Backoff nach vorübergehenden Aktualisierungsfehlern (mit `0.5..1.0x`-Jitter) |
| `shouldRetry` | `isTransientRefreshError` | Wiederholt standardmäßig Netzwerkfehler, Nicht-`ApiClientError`, `<400`, `>=500`, `408` und `429`; bricht bei `401`, `403`, `404` und anderen 4xx-Fehlern sofort ab |
| `refreshIntervalMs` | Deaktiviert | Optionales niederfrequentes periodisches Kalibrierungs-Polling (je nach Wiederherstellungsanforderung aktivieren) |
| `onError` / `onStateChange` | — | Callbacks für Aktualisierungsfehler und Zustandswechsel des Schedulers |
| `onSubscriptionError` / `onSubscriptionStateChange` | — | Callbacks für Autorisierungsfehler beim Abonnement und Zustandswechsel des Abonnements (unabhängig von Aktualisierungsfehlern) |

Im zurückgegebenen Objekt `{ status, stale, failures, error, lastSuccessfulRefresh, retry }` nimmt `status` einen der Werte `'idle' | 'pending' | 'refreshing' | 'retrying' | 'failed' | 'closed'` an, und `retry()` startet sowohl das zugrunde liegende Abonnement als auch den Aktualisierungs-Scheduler neu. Solange die Seite in einem Hintergrund-Tab liegt, markieren eingehende Ereignisse den Zustand lediglich als veraltet, ohne HTTP-Anfragen zu senden; beim Zurückkehren in den Vordergrund (`visibilitychange`) wird nur dann eine zusammengefasste Aktualisierung ausgelöst, wenn während des Ausblendens Ereignisse oder ein wiederholbarer Fehler auftraten, während das Wiederherstellen der Netzwerkverbindung (`online`) proaktiv einmal abgleicht. Sobald der Zustand `'failed'` erreicht ist, heben normale eingehende Ereignisse den Fehlerzustand nicht automatisch auf: Die Wiederherstellung erfolgt über den Aufruf von `retry()`, das erneute Erreichen von `onReady` für das Topic oder durch automatisches Wiederholen eines vorübergehenden Fehlers bei Rückkehr in den Vordergrund bzw. ins Netz.

## Fortgeschrittene Nutzung: Race-Conditions beim Erstladen, Rohereignisse und Code außerhalb von React

### Race-Conditions beim Erstladen mit `useRealtimeReadiness` ausschließen

Auf besonders zeitkritischen Seiten (wie der Berechtigungsverwaltung oder Ticket-Übernahme-Pools) verzögern Sie den initialen HTTP-Snapshot mit `useRealtimeReadiness(topics, onRecovery?)`, sodass die erste Abfrage erst startet, nachdem alle Topics Bereitschaft bestätigt haben:

```tsx
import { useCallback } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  refreshRealtimeQueries,
  useApiClient,
  useRealtimeReadiness,
  useRealtimeTopic,
} from '@nocobase/app-client';

const TOPICS = ['orders:list'] as const;

export function LiveOrdersBoard() {
  const api = useApiClient();
  const queryClient = useQueryClient();

  const refresh = useCallback(() => {
    void refreshRealtimeQueries(queryClient, {
      queryKey: ['orders', 'list'],
    }).catch((error) => {
      console.error('Aktualisieren der Aufträge fehlgeschlagen.', error);
    });
  }, [queryClient]);

  // Auf Abonnement-Bestätigungen warten; nach 1 s (FALLBACK_MS) oder bei Verbindungsproblemen auf HTTP zurückfallen und bei Wiederherstellung refresh ausführen
  const ready = useRealtimeReadiness(TOPICS, refresh);

  useRealtimeTopic('orders:list', refresh);

  const ordersQuery = useQuery({
    queryKey: ['orders', 'list'],
    enabled: ready,
    queryFn: () =>
      api
        .repository<Order>('orders')
        .findMany({ sort: (s) => s.field('createdAt').desc() }),
  });

  return <OrdersTable data={ordersQuery.data} loading={ordersQuery.isPending} />;
}
```

- **Blockiert das Erstladen niemals unbegrenzt**: Treffen Bestätigungen nicht innerhalb von `1.000 ms` (`FALLBACK_MS`) ein, befindet sich die Verbindung im Zustand `'reconnecting' | 'closed'` oder meldet ein Topic einen Abonnementfehler, gibt `useRealtimeReadiness` sofort `true` zurück, damit das HTTP-Rendering weiterläuft, und ruft anschließend `onRecovery()` auf, sobald die Abonnements später aufgebaut oder wiederhergestellt sind, um verpasste Änderungen nachzuholen. Ein leeres Array liefert sofort `true`.
- **Fehler- und Burst-Behandlung**: Wenn Sie `refreshRealtimeQueries()` direkt aus `useRealtimeTopic` aufrufen, fangen Sie Ablehnungen immer ab (wie oben mit `.catch(...)`); treten auf einer Seite häufige Ereignisspitzen auf und werden Debounce-Zusammenfassung sowie Wiederholungen bei vorübergehenden Fehlern benötigt, kombinieren Sie den Aufruf mit `createRealtimeRefresh` weiter unten.

### Rohereignisse und Verbindungsstatus direkt empfangen

- **`useRealtimeTopic<Payload>(topic, listener, options?)`**: Empfängt rohe Serverereignisse `{ type: 'event', eventId?, topic, payload, publishedAt }`, geeignet für gezielte lokale Zustandsänderungen oder interaktives Feedback; unterstützt `{ enabled?, onReady?, onError?, onStateChange? }` mit stabilen Inline-Callbacks.
- **`useRealtimeConnectionState()`**: Abonniert den globalen Verbindungsstatus `'idle' | 'connecting' | 'open' | 'reconnecting' | 'closed'` über `useSyncExternalStore`.

### Module außerhalb von React und gemeinsame Nutzung durch mehrere Beobachter

Außerhalb des React-Komponentenbaums (etwa in einem Client-`ServiceProvider`, einem In-App-Posteingangsservice oder einem Modul zur Koordination mehrerer Topics) verwenden Sie die frameworkunabhängigen Primitives aus `@nocobase/app-client`:

- Lösen Sie `realtimeClientToken` aus dem Container auf, um den `RealtimeClient` zu erhalten (mit `watch(topic, options)`, `subscribe(topic, listener)`, `reconnect()`, `close()` und Methoden für Status-Listener).
- Nutzen Sie `createRealtimeRefresh(refresh, options?)`, um Ereigniszusammenfassung, Sichtbarkeitserkennung und exponentielle Backoff-Wiederholungen wiederzuverwenden, sowie `watchReadiness(realtime, topics, options?)` zum Koordinieren von Bereitschaftsbarrieren über mehrere Topics hinweg; geben Sie beide Aufräum-Handles beim Herunterfahren des Hosts stets frei.
- **Gemeinsame Nutzung eines einzelnen Abonnements**: Abonnieren mehrere Komponenten oder Services dasselbe Topic, teilt der Client automatisch **ein einziges Server-Abonnement**; später hinzukommende Beobachter für ein bereits bereites oder fehlerhaftes Topic erhalten `onReady` bzw. `onStateChange('error')` / `onError` asynchron über `queueMicrotask`.

## Integrierte Verbindungsverwaltung, Konfiguration und Fehlerbehebung

### Automatische Verdrahtung und integrierte globale Funktionen

- **Verzögerte Verbindung und automatische Freigabe**: Das von `CoreClientServiceProvider` registrierte `realtimeClientToken` leitet die Same-Origin-URL `/ws` standardmäßig aus `api.realtimeURL` oder `api.baseURL` ab (`http:` zu `ws:`, `https:` zu `wss:`). Erst mit dem ersten Abonnement wird ein WebSocket geöffnet; das Beenden des letzten Abonnements gibt den Socket automatisch wieder frei, und `app.shutdown()` räumt ihn auf.
- **Automatische Wiederverbindung bei Identitätswechsel**: `AuthenticationProvider` beobachtet `[session?.user.id, session?.session.id]` und ruft bei Anmeldung, Abmeldung, Kontowechsel oder Sitzungstausch nach Passwort-Reset automatisch `realtime.reconnect()` auf, sofern der Realtime-Client bereits erstellt wurde und aktive Abonnements hält. Das Seiten-Rendering blockiert niemals beim Warten auf einen WebSocket-Handshake.
- **Integrierte Berechtigungsinvalidierung und Netzwerkstatus-Banner**: `AuthorizationServiceProvider` abonniert beim Start über `watchReadiness()` die Topics für Berechtigungsänderungen und aktualisiert zwischengespeicherte Berechtigungen bei Updates oder Wiederverbindungen sofort. In authentifizierten Layouts zeigt `<NetworkStatusBar />` ein nicht blockierendes oberes Banner an, sobald die Verbindung offline ist oder länger als `3.000 ms` (`NETWORK_STATUS_DELAY_MS`) in `'connecting' | 'reconnecting'` verharrt – inklusive manueller Schaltfläche zum erneuten Verbinden (`realtime.reconnect()`) bei instabilen Zuständen.

### Client-Konfiguration, Hintergrund-Pausierung und Fehlercode-Grenzen

1. **Client-Konfigurationsoptionen**: Konfigurieren Sie `realtimeURL` (benutzerdefinierter WebSocket-Endpunkt) und `realtimeHiddenDisconnectMs` (Zeitspanne bis zur Trennung, wenn ein Tab durchgehend verborgen bleibt; Standard `600.000 ms` bzw. 10 Minuten, `0` deaktiviert die Funktion) zur Laufzeit unter `client.api` in `config.yml`. Die Werte werden beim Ausliefern der Seiten live vom Server injiziert, ohne dass das Frontend neu gebaut werden muss. Standardwerte im Frontend-Code können zudem in `client/config/api.ts` angepasst werden (Änderungen am Quellcode erfordern ein erneutes Bauen der Frontend-Assets).
2. **Keepalive im Vordergrund und Pausierung im Hintergrund**: Solange eine Seite sichtbar ist, sendet der Client alle 30 Sekunden ein `ping` auf Anwendungsebene (ein `pong`-Timeout nach 10 Sekunden löst eine Wiederverbindung aus). Im Hintergrund pausiert das browserseitige `ping` (die Verbindung bleibt über den nativen Server-Heartbeat aktiv), bis der Tab ununterbrochen für `realtimeHiddenDisconnectMs` verborgen war; dann trennt der Client in den Zustand `'idle'`, verbindet sich beim Zurückkehren in den Vordergrund oder bei Wiederherstellung der Online-Verbindung automatisch neu und löst `onReady` aus.
3. **Synchrone Topic-Validierung**: `watch()` und `subscribe()` prüfen Topic-Namen synchron gegen `/^[a-z][a-z0-9:-]{0,127}$/`; Großbuchstaben oder Unterstriche **werfen synchron `RealtimeProtocolError('INVALID_TOPIC')`**.
4. **Vorübergehende vs. dauerhafte Abonnementfehler**: Nur `SUBSCRIPTION_TIMEOUT` (Standard 10 Sekunden), `AUTHORIZATION_TIMEOUT`, `AUTHORIZATION_BUSY`, `REALTIME_ERROR` und `SERVICE_CLOSED` werden automatisch mit exponentiellem Backoff wiederholt (Standard 5 Versuche, 1 s bis 30 s mit Jitter); `FORBIDDEN`, `TOPIC_NOT_FOUND`, `TOPIC_CLOSED` und `AUTHENTICATION_REQUIRED` sind dauerhafte Fehler, die im Zustand `'error'` verbleiben, bis explizit `retry()` aufgerufen wird oder ein Sitzungswechsel eine Wiederverbindung auslöst.
5. **Server-`resync`-Wiederherstellung und Unit-Tests**: Sendet der Server einen `{ type: 'resync' }`-Frame (zum Beispiel nachdem sich ein Enterprise-Redis-Broker neu verbunden hat), verwirft der Client automatisch den alten Socket, verbindet sich mit Jitter neu, bestätigt alle Topics erneut und löst `onReady`-Kalibrierungs-Aktualisierungen aus. Lösen Sie in Vitest-Tests `realtimeClientToken` aus dem Test-Anwendungscontainer auf, um `watch` zu stubben, oder erstellen Sie `createRealtimeClient` aus `@nocobase/realtime/client` mit einem Fake-WebSocket, um Debounce-Zusammenfassung, Cache-Bereinigung bei `401`/`403` und den 1-Sekunden-Bereitschafts-Fallback zu testen.

## Weiterführende Dokumentation

- [Realtime](../server/realtime.md): Server-Topic-Deklarationen, ressourcenbezogene Neuautorisierung, Veröffentlichung nach Commit und Enterprise-Redis-Skalierung
- [API-Anfragen](api-requests.md): `useApiClient`, Repository-Anfragen, TanStack Query und Formularübermittlungen
- [Services und Container](services-and-container.md): Client-`ServiceProvider`, Auflösung von Container-Tokens und Start-/Stopp-Lebenszyklus
- [Konfiguration](configuration.md): Standardwerte unter `client/config/` und die Grenze des Abschnitts `client` in `config.yml`
- [Authentifizierung und Autorisierung](auth.md): Überwachung des Frontend-Sitzungszustands und Echtzeit-Aktualisierung von Berechtigungen
- [Service-Tokens](../../reference/service-tokens.md): Schnelle Übersicht der Importpfade für zentrale Client- und Server-Tokens
