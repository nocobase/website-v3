---
title: API-Anfragen
metaDescription: "Rufen Sie in NocoBase 3 benutzerdefinierte Endpunkte, Streaming-Endpunkte und Repository-Endpunkte mit useApiClient auf, kombinieren Sie TanStack Query, das Vorlagen-Hook useListData und resolveListState mit URL-synchronisierten Tabellen und erstellen Sie idempotente Formularübermittlungen mit useSubmission, FeedbackForm, useToaster, createUuid und copyText."
---

Der NocoBase-3-Client kombiniert `@nocobase/api-client`, integriertes TanStack Query, URL-synchronisierte Listen-Hooks und idempotente Übermittlungs-Controller, sodass Datenladen, ansichtsübergreifende Aktualisierungen, Schutz vor doppeltem Absenden und Fehler-Feedback einem einheitlichen Vertrag folgen.

## Anfragen mit dem API-Client ausführen

### Benutzerdefinierte Endpunkte, Streaming-Antworten und Repository-Aktionen

Lösen Sie das globale `apiClientToken`-Singleton in Komponenten über `useApiClient()` aus `@nocobase/app-client` auf. Es verwendet standardmäßig `baseURL = config.get('api.baseURL') ?? resolveAppUrl('/api')` sowie `credentials: 'include'` und sendet bei jeder Anfrage dynamisch `Accept-Language: i18n.getLocale()`.

`ApiClient` bietet drei Anfrage-Schnittstellen:

```ts
import { useApiClient } from '@nocobase/app-client';

const api = useApiClient();

// 1. Benutzerdefinierte HTTP-Route (Standard: GET und Accept: application/json; setzt Content-Type für json)
const summary = await api.request<{ data: { totalCents: number } }>({
  path: '/orders/summary',
  query: { status: 'paid' },
  signal,
});

// 2. Streaming-Antwort (Standard: Accept: text/event-stream; wirft ApiClientError bei Nicht-OK, 204 oder fehlendem Body)
const stream = await api.stream({
  method: 'POST',
  path: '/orders/export-stream',
  json: { status: 'paid' },
  signal,
});

// 3. Repository-API (POST /<collection>/<action>, entpackt response.data automatisch)
const orders = api.repository<Order, CreateOrderInput, UpdateOrderInput>('orders');

// findMany liefert ein RemoteRepositoryQuery, das sowohl PromiseLike<Order[]> als auch NDJSON AsyncIterable<Order> implementiert
const list = await orders.findMany({
  filter: { status: 'pending' },
  sort: ['-createdAt'],
  limit: 20,
  signal,
});

// Streaming-NDJSON-Lesevorgang (Accept: application/x-ndjson); niemals await und for await mischen oder zweimal iterieren (wirft QUERY_ALREADY_CONSUMED)
for await (const row of orders.findMany({ filter: { status: 'paid' }, signal })) {
  processRow(row);
}

// Schreibvorgänge akzeptieren idempotencyKey (Idempotency-Key-Header) und ifVersion für optimistische Nebenläufigkeitskontrolle
const { record } = await orders.updateOne({
  filterByTk: orderId,
  values: { note: 'Prioritätsversand' },
  ifVersion: currentVersion,
  idempotencyKey,
  signal,
});
```

`RemoteRepository` unterstützt alle 9 Aktionen (`findMany`, `findOne`, `aggregate`, `groupBy`, `count`, `exists`, `createOne`, `updateOne`, `deleteOne`) und lässt sich mit den Buildern aus `@nocobase/repository-input` kombinieren (`buildFilter`, `buildSelect`, `buildSort`, `buildAggregate`, `buildCreateValues`, `buildUpdateValues`).

### ApiClientError, Toast-Feedback und URL-Hilfsfunktionen

- **Eigenschaften von `ApiClientError`**: Antworten außerhalb von 2xx werfen einen `ApiClientError` mit `status`, `payload`, `reason` (`payload.error.reason`), `domain`, `requestId` (`x-request-id` oder `payload.error.requestId`) und `retryAfter` (`retry-after`).
- **Standard-Toast-Feedback**: Rufen Sie `useToaster()` auf, das **ausschließlich `show(options)` und `close(id)`** bereitstellt (es gibt keine Kurzformen wie `toaster.success()` oder `toaster.error()`). Kombinieren Sie Fehler-Toasts mit `errorToastOptions(error)`, um `requestId` automatisch anzuhängen:

```ts
import { errorToastOptions, useToaster } from '@nocobase/app-client';

const toaster = useToaster();

// Erfolgs-Feedback
toaster.show({ type: 'success', title: t('orders.saved') });

// Fehler-Feedback
toaster.show({
  type: 'error',
  title: t('orders.saveFailed'),
  ...errorToastOptions(error),
});
```

- **URL-Auflösung**: `@nocobase/app-client` exportiert `resolveAppBase()` (liest `app.basePath` aus `<script id="nocobase-runtime-config">`), `resolveAppUrl(path)` und `resolveAssetUrl(path)` (berücksichtigt eine absolute CDN-`BASE_URL`).

## Daten abfragen, Listenzustand und URL-Persistenz

### TanStack Query und ansichtsübergreifende Aktualisierung mit useListData

`<AppClientProviders>` bindet `<QueryClientProvider>` ganz innen um die Routen mit `APP_QUERY_DEFAULTS` (`{ queries: { refetchOnWindowFocus: false, placeholderData: keepPreviousData } }`) ein und setzt ihn bei jedem Wechsel der aktiven Sitzung sauber zurück. Kombinieren Sie `useQuery` und `useApiClient` mit `refreshRealtimeQueries` unter [Echtzeit-Abonnements](realtime.md).

Die Standardvorlage stellt außerdem `#hooks/use-list-data` und `#hooks/use-data-changes` mit integrierter **ansichtsübergreifender Synchronisierung** bereit (und ersetzt manuelles Verdrahten über `<Outlet context={{ reload }} />`):

```tsx
import { announceDataChange } from '#hooks/use-data-changes';
import { useListData } from '#hooks/use-list-data';

// Listen- und Detailseiten teilen sich Scopes
const request = useListData<OrdersPage>(`/orders?${params.toString()}`, {
  active,
  keepPreviousData: true,
  scopes: ['orders'],
});

// Änderungen nach dem Speichern ankündigen: Ansichten mit einem einzelnen Scope übernehmen results direkt; überlappende Ansichten führen Daten zusammen oder laden neu (verzögert, solange inaktiv)
announceDataChange({
  scopes: ['orders', `orders:${updated.id}`],
  results: { [`orders:${updated.id}`]: { data: updated } },
});
```

`useListData` leert zwischengespeicherte `data` bei `401`-, `403`- und `404`-Antworten, sodass veraltete oder nicht autorisierte Datensätze niemals auf dem Bildschirm stehen bleiben.

### Vollständigen Listenzustand mit resolveListState abbilden

`resolveListState(snapshot, rowCount, filtered)` aus `@nocobase/app-client` reduziert den Abfragezustand auf 8 deterministische Werte (`'loading' | 'empty' | 'no-results' | 'unauthenticated' | 'forbidden' | 'failed' | 'refresh-failed' | 'ready'`), kombiniert mit `listStateShowsData(state)` und `<ListFeedback>` (`#components/list-feedback`).

**Unterschied in der Snapshot-Struktur**: `resolveListState` erwartet `ListSnapshot` (`{ data?, error?, isPending?, isFetching?, isPlaceholderData? }`). Übergeben Sie TanStack-Query-Ergebnisse direkt und **bilden Sie `isPending` explizit ab**, wenn Sie das Vorlagen-Hook `useListData` verwenden (das `{ data, loading, error }` zurückgibt):

```ts
import { resolveListState } from '@nocobase/app-client';

// Mit TanStack Query
const queryState = resolveListState(ordersQuery, rows.length, hasFilters);

// Mit dem Vorlagen-Hook useListData
const listState = resolveListState(
  {
    data: request.data,
    error: request.error,
    isPending: request.loading && !request.data,
  },
  rows.length,
  hasFilters,
);
```

### Filter, Paginierung und Sortierung in der URL speichern

Die Standardvorlage stellt `#hooks/use-list-location` (`{ params, setParams, active }` auf Basis von `useRouteSearches()`) sowie `#hooks/use-table-url-state` bereit:

- `useTableUrlState` synchronisiert `TABLE_URL_KEYS` (`['page', 'pageSize', 'sort', 'order', 'orderBy']`) und unterstützt `sortFormat: 'sort-order' | 'orderBy'` sowie `defaultSorting`.
- Seitennummern außerhalb des gültigen Bereichs (etwa nach dem Löschen der letzten Zeile auf der letzten Seite) korrigieren sich unter Beibehaltung der Filter automatisch, begrenzt auf 2 Versuche pro Kontext, bevor `ListRecoveryError` gemeldet wird.
- Untergeordnete Detailseiten verwenden `useAncestorSearch(pathname, publicKeys)`, um mit unveränderten Query-Parametern zur übergeordneten Liste zurückzukehren.

## Sichere Formularübermittlungen und interaktives Feedback

### Doppelte Übermittlungen mit useSubmission und Idempotency-Key verhindern

Verwenden Sie `useSubmission({ scope, timeoutMs? })` (Standard `30_000` ms) aus `@nocobase/app-client` für Schreibformulare. Der Hook erzeugt HTTP-sichere Operationsschlüssel über `createOperationKey()` sowie SHA-256-Eingabe-Fingerprints über `@noble/hashes/sha2.js` (um das HTTPS-abhängige `crypto.subtle` zu vermeiden) und speichert ausschließlich `{ key, digest }` in `sessionStorage`:

```tsx
import { useApiClient, useSubmission } from '@nocobase/app-client';

const api = useApiClient();
const submission = useSubmission({ scope: `orders:edit:${orderId}` });

const handleSubmit = async (values: UpdateOrderInput) => {
  // Clientseitige Validierung IMMER VOR dem Aufruf von submission.run() ausführen!
  if (!validateLocally(values)) return;

  await submission.run(
    values,
    async (idempotencyKey, signal, snapshot, recovering) => {
      const { record } = await api.repository<Order>('orders').updateOne({
        filterByTk: orderId,
        values: snapshot,
        idempotencyKey,
        signal,
      });
      return record;
    },
  );
};
```

In der Standardvorlage verdrahtet `server/providers/submission.ts` das `repositoryIdempotencyToken` (`required: true`) und bereinigt abgelaufene Mutationsquittungen stündlich. Mehrstufige Mutationen können über `deriveSubmissionKey(key, label)` deterministische Schlüssel pro Schritt ableiten.

### Wiederherstellungssemantik, Entwurfserhalt und Ergebnisbestätigung

Beachten Sie bei `useSubmission` drei Regeln:

1. **Vor `run()` validieren**: Kehrt `execute` regulär zurück (einschließlich `return undefined`), wird `pending` sofort geleert und der Eintrag in `sessionStorage` gelöscht. Platzieren Sie clientseitige Validierung mit frühem `return` niemals innerhalb von `execute`, da ein Wiederherstellungsversuch sonst den gespeicherten Idempotenzschlüssel verwerfen könnte.
2. **`recovering` und Ausnahmen beim Zurücksetzen von 4xx-Fehlern**: Der 4. Callback-Parameter `recovering: boolean` gibt an, ob ein zuvor unklarer Vorgang wiederholt wird. Bei einem `ApiClientError` wird `pending` automatisch **nur dann zurückgesetzt, wenn `!recovering` UND `400 <= status < 500` UND `reason` nicht in `['OPERATION_EXPIRED', 'OPERATION_CONFLICT', 'REQUEST_TIMEOUT']` enthalten ist**. Alle übrigen Fehler (`SubmissionTimeoutError`, 5xx, Netzwerkfehler oder 4xx während der Wiederherstellung) bewahren `pending` und den Formularentwurf, bis ein erneuter Versuch erfolgt oder der Zustand per `submission.acknowledgeOutcome('committed' | 'not-committed')` geklärt wird.
3. **Konfliktschutz**: Werden Eingaben geändert, solange ein `pending`-Ergebnis ungeklärt ist, wird `PendingSubmissionError` geworfen, bis die vorherige Übermittlung abgeschlossen ist.

### FeedbackForm und usePendingFeedback verwenden

- **`<FeedbackForm>` (`#components/feedback-form`)**: Umschließt `FormFeedback` und `formFeedbackErrors`, ordnet serverseitige `error.payload.error.fieldViolations` barrierefrei unveränderten Steuerelementen zu, fokussiert das erste ungültige Feld in DOM-Reihenfolge (unter Aufruf von `field.reveal?.()`), verbindet `values` und `savedValues` mit der automatischen Verwerfen-Bestätigung von `RouteOverlay` und sendet `nocobase:form-submit`, um das Schließen von Overlays während einer laufenden Anfrage zu verhindern.
- **`usePendingFeedback(busy, identity?)` und `<PendingButton>`**: Verzögert die Anzeige des Spinners um `300 ms`, um Flackern zu vermeiden, setzt nach `10.000 ms` `longWaiting: true` und setzt sich synchron zurück, sobald sich `busy` oder `identity` ändert.

## HTTP- und LAN-sichere Browser-Hilfsfunktionen

Die Browser-APIs `crypto.randomUUID()` und `navigator.clipboard.writeText()` erfordern einen sicheren Kontext (HTTPS oder `localhost`) und schlagen unter LAN-HTTP-Adressen fehl. Verwenden Sie stattdessen die sicheren Hilfsfunktionen aus `@nocobase/app-client`.

### UUIDs mit createUuid erzeugen

```ts
import { createUuid } from '@nocobase/app-client';

const draftId = createUuid(); // basiert auf crypto.getRandomValues, funktioniert auch über unverschlüsseltes HTTP
```

### Text sicher mit copyText kopieren

`copyText(text, { container? })` bevorzugt `navigator.clipboard.writeText` und fällt über HTTP synchron auf ein verborgenes `<textarea>` + `document.execCommand('copy')` innerhalb des aktiven Dialogs (oder `container`) zurück, wobei Fokus und Auswahl wiederhergestellt werden:

```tsx
import { copyText, useToaster } from '@nocobase/app-client';

const toaster = useToaster();

const handleCopy = async (orderNo: string) => {
  const copied = await copyText(orderNo);
  toaster.show({
    type: copied ? 'success' : 'error',
    title: copied ? t('actions.copied') : t('actions.copyFailed'),
  });
};
```

## Verifizierung und Tests

Decken Sie in Integrations- und Unit-Tests vier Prüfpunkte ab:

1. **URL-Zustands-Roundtrip**: Filter, Sortierung und Seitennummern bleiben in URL-Suchparametern erhalten, überstehen die Navigation zur Detailseite und zurück und korrigieren sich sauber beim Löschen des letzten Eintrags auf der letzten Seite.
2. **Listenzustände**: Prüfen Sie, dass `401`, `403`, `500`, leere Listen und Filter ohne Treffer auf die erwartete Ausgabe von `resolveListState` abgebildet werden und veraltete Daten bei `401`/`403` geleert werden.
3. **Idempotente Übermittlung & Wiederherstellung**: Simulieren Sie `503 REQUEST_TIMEOUT` oder eine abgebrochene Antwort, um sicherzustellen, dass Entwürfe und `pending` erhalten bleiben, Wiederholungen exakt denselben `Idempotency-Key` nutzen und ein Erfolg `sessionStorage` bereinigt.
4. **Kompatibilität mit unverschlüsseltem HTTP**: Prüfen Sie, dass `createUuid()` und der Fallback von `copyText()` außerhalb sicherer Kontexte funktionieren und Rückmeldung über `toaster.show(...)` geben.

## Weiterführende Dokumentation

- Server-Routen, Zod-Validierung und `executeIdempotentMutation` implementieren: [Routen](../server/routes.md)
- Antwort-Envelopes, Fehlercodes, Paginierung und `Idempotency-Key`-Header: [HTTP-API-Spezifikation](../../reference/http-api.md)
- TanStack-Query-Caches automatisch über WebSocket-Ereignisse aktualisieren: [Echtzeit-Abonnements](realtime.md)
- Client-Session-Status und Berechtigungsprüfungen rund um API-Aufrufe: [Authentifizierung und Autorisierung](auth.md)
