---
title: "Autorisierung"
metaDescription: "Deklarieren Sie einheitliche Ressourcen- und Aktionsberechtigungen in NocoBase 3 mit @nocobase/app-plugin-authorization, binden Sie Ein- und Mehrtabellen-Repository-Policies, konfigurieren Sie vierschichtige Datenregeln, steuern Sie API-Schlüssel- und Agent-Zugriffe und erweitern Sie Rollen, Subjekte sowie statische Prüfungen."
---

NocoBase 3 trennt innerhalb eines einheitlichen Autorisierungsmodells klar zwischen „darf eine Seite öffnen“ und „darf einen Endpoint aufrufen sowie bestimmte Zeilen und Felder bearbeiten“. Die Berechtigungsauswertung übernehmen `@nocobase/authorization` und `@nocobase/app-plugin-authorization`, während zeilenbasierte Datenregeln im Zusammenspiel dreier vorinstallierter Datenregel-Plugins greifen.

> [!TIP]
> Zur Pflege von Rollen, Berechtigungssätzen und Datenregeln in der Admin-Oberfläche siehe [Rollen und Berechtigungen](../../../manual/foundation/roles-and-permissions.md). Zur serverseitigen Identitätsprüfung und zu vierstufigen Anmelde-Guards siehe [Authentifizierung](authentication.md). Zu Frontend-Route-Guards und der Sichtbarkeit von Schaltflächen über `useCan()` siehe [Authentifizierung und Autorisierung](../client/auth.md).

## Kernmodell und Konfigurationsverdrahtung

### Seitenzugriff, Aktionszugriff und vier Aufrufer-Identitäten

Die Autorisierung basiert auf zwei Referenztypen (aus `@nocobase/authorization/core`):

- **Seitenzugriff (`pageAccess('<key>')`)**: Steuert die Menüsichtbarkeit und den Einstieg in Frontend-Routen (`page:<key>/access`) und **gewährt niemals Berechtigungen für Backend-Daten-APIs**.
- **Aktionszugriff (`actionAccess('<resource>', '<action>')`)**: Steuert serverseitige Geschäftsaktionen, les- und schreibbare Datentabellen, zulässige Feld-Allowlists sowie zeilenbasierte Datenbereiche.

Jede Aktionsdeklaration wird entlang dreier Dimensionen ausgewertet: Zugehörigkeitsbereich (`surface`: `app`, `settings` oder Portal `portalSurface(id)`), Datentabellen-Bindung (`collection` / `collections`) und Risikostufe (`risk`: `normal`, `sensitive`, `high`). Die effektiven Berechtigungen der vier Aufrufer-Identitäten werden wie folgt ermittelt:

| Identitätstyp | Regel zur Berechtigungsauswertung | Wichtige Grenze |
| --- | --- | --- |
| **Menschliche Anmeldesitzung** | Vereinigung aller zugewiesenen Rollen-Berechtigungssätze plus vierschichtige Datenregeln | Die geschützte Rolle `root` umgeht die vier Datenregelschichten (bleibt aber `surface.beforeAuthorize` unterworfen) |
| **Bereichsbegrenzter persönlicher API-Schlüssel** | Aktuelle Berechtigungen des Aufrufers ∩ am Schlüssel gewählte Aktionen und Objektbereiche | Darf nur Endpoints aufrufen, die sich explizit per `auth.required({ scopedKeys: true })` öffnen |
| **System-API-Schlüssel (Dienstkonto)** | An den Systemschlüssel gebundene Berechtigungssätze | Unterstützt nur `allRecords` oder explizite `records`-Objektlisten; keine persönlichen Bereiche wie „Eigene Datensätze“ |
| **In-App-Agent (`runToken`)** | Standardmäßig dem Aufrufer folgend (`caller_business`) oder Modus `custom` | Im Modus `caller_business` sind `normal`- und **`sensitive`**-Aktionen außerhalb von `settings` standardmäßig enthalten; ausgeschlossen sind nur `surface === 'settings'`, `risk === 'high'` und `humanOnly`. Der Modus `custom` folgt expliziten Auswahlen und `agentDefault` |

### Datenregel-Plugins in server/config/authorization.ts aktivieren

Die drei Datenregel-Plugins (`app-plugin-authz-default-access`, `app-plugin-authz-sharing-rules`, `app-plugin-authz-restriction-rules`) sind in der Standardvorlage vorinstalliert und in `server/plugins.ts` registriert, doch **das Registrieren der Plugins allein aktiviert sie noch nicht**; Sie müssen sie zusätzlich im Array `plugins` in `server/config/authorization.ts` zusammenführen:

```ts
// server/config/authorization.ts
import { defaultAccess } from '@nocobase/app-plugin-authz-default-access/server';
import { restrictionRules } from '@nocobase/app-plugin-authz-restriction-rules/server';
import { sharingRules } from '@nocobase/app-plugin-authz-sharing-rules/server';
import { type AuthorizationConfig } from '@nocobase/app-plugin-authorization/server';
import {
  defineAppConfig,
  type AppConfigFactory,
} from '@nocobase/app-server/config';

const authorization: AppConfigFactory<AuthorizationConfig> = defineAppConfig(
  (_runtime) => ({
    permissionSets: { rootSet: 'root', defaultSet: 'member' },
    plugins: [defaultAccess(), sharingRules(), restrictionRules()],
  }),
);

export default authorization;
```

- `rootSet: 'root'` kennzeichnet den geschützten Superadministrator-Berechtigungssatz (kann nicht auf `'member'` gesetzt werden).
- Steht `defaultSet` auf `'member'`, behandelt das System ihn nicht als globalen impliziten Fallback; stattdessen weist `auth.addUserInitializer` jedem neu erstellten menschlichen Benutzer automatisch die Rolle `member` zu (Dienstkonten mit `user.kind === 'service'` werden übersprungen).

## Ressourcen, Aktionen und Relationsregeln deklarieren

### Gemeinsame Zugriffskonstanten und Migration älterer Berechtigungen

Erstellen Sie ein nebenwirkungsfreies gemeinsames Modul in Ihrer Anwendung (z. B. `shared/access.ts`), um Seiten- und Aktionskonstanten zentral für Frontend- und Backend-Routen, Guards und Seeds zu exportieren:

```ts
// shared/access.ts
import { actionAccess, pageAccess } from '@nocobase/authorization/core';

export const ORDERS_PAGE = pageAccess('sales.orders');
export const ORDERS_VIEW = actionAccess('orders', 'view');
export const ORDERS_CREATE = actionAccess('orders', 'create');
export const ORDERS_UPDATE = actionAccess('orders', 'update');
export const ORDERS_APPROVE = actionAccess('orders', 'approve');
export const QUOTES_SUBMIT = actionAccess('sales.quotes', 'submit');
```

Wenn Sie ältere Aktionen umbenennen oder bestehende Berechtigungen aktualisieren, deklarieren Sie `legacyAliases` in der Ressourcendefinition und kombinieren Sie dies mit `defineAuthorizationMigrationV1` aus `@nocobase/app-plugin-authorization/server`, um gespeicherte Rollenfreigaben zu migrieren, ohne bestehenden Rollen Rechte zu entziehen.

### Drei Stufen der Ressourcendeklaration

Lösen Sie `authorizationToken` (`@nocobase/app-plugin-authorization/server`) im `boot()` eines Server-Providers auf und wählen Sie in `authz.resources.define(...)` anhand der Komplexität der Datenbindung eine der drei Deklarationsstufen:

| Deklarationsstufe | Bindungssyntax | Am besten geeignet für und Grenzen |
| --- | --- | --- |
| **Tabellenloser Funktionsschalter** | `collection` und `collections` weglassen; nur `actions` deklarieren | Reine Befehle, Index-Neuaufbauten oder globale Konfigurationsschalter |
| **Kurzschreibweise für einzelne Collection** | Top-Level `collection: '<tableName>'`; Aktionen werden automatisch per Namen zugeordnet oder über `on` überschrieben | Einfache Einzeltabellen-Ressourcen; erlaubt standardmäßig alle Felder (`fields: '*'`) und deaktiviert verschachtelte Relationsschreibvorgänge (`relations: false`); `fields`, `relations` oder `scopes` **dürfen nicht** direkt an Aktionen geschrieben werden |
| **Benannte Slots und feingranulare Steuerung** | Top-Level `collections: { <slot>: '<tableName>' }` mit aktionsbezogenen `scopes: [...]`-Arrays | Tabellenübergreifende Aktionen **oder Einzeltabellen-Aktionen, die explizite `fields`-Allowlists und verschachtelte `relations`-Schreibzugriffe erfordern**; darf nicht mit `collection` gemischt werden |

**Beispiel für die Kurzschreibweise einer einzelnen Collection** (`view` / `read` bilden automatisch auf `read` ab, `create` / `delete` auf die jeweilige Operation, und andere Fachverben standardmäßig auf `update` oder lassen sich explizit per `on` festlegen):

```ts
// server/providers/sales-authorization.ts
import type { Application } from '@nocobase/app-server/application';
import { authorizationToken } from '@nocobase/app-plugin-authorization/server';
import { ServiceProvider } from '@nocobase/service-provider';

const label = (key: string) => ({ key, ns: 'sales' });

export class SalesAuthorizationProvider extends ServiceProvider<Application> {
  readonly name = 'sales-authorization';

  boot(): void {
    const authz = this.app.container.resolve(authorizationToken);

    authz.resources.define({
      id: 'orders',
      title: label('authz.orders.title'),
      surface: 'app',
      usedOn: ['sales.orders'],
      collection: 'orders',
      recordAccess: ['recordsIOwn', 'allRecords', 'customFilter'],
      actions: {
        view: {
          title: label('authz.orders.view'),
          defaultFor: ['sales.orders'],
          agentDefault: true,
        },
        create: {
          title: label('authz.orders.create'),
          requires: ['view'], // Aktionsnamen als Strings innerhalb derselben Ressource; keine AccessCheck-Objekte übergeben
        },
        update: {
          title: label('authz.orders.update'),
          requires: ['view'],
        },
        approve: {
          title: label('authz.orders.approve'),
          on: 'update',
          risk: 'sensitive',
          requires: ['view'],
        },
      },
    });
  }
}
```

**Beispiel für benannte Slots sowie feingranulare Feld- und Relationsschreibrechte** (wenn eine einzelne Operation mehrere Tabellen umspannt oder eingeschränkte Schreibfelder sowie verschachtelte Relationen benötigt, verwenden Sie `collections` + Top-Level `objectSlot` + aktionsbezogenes `scopes`-Array):

```ts
authz.resources.define({
  id: 'sales.quotes',
  title: label('authz.quotes.title'),
  surface: 'app',
  collections: {
    quote: 'quotes',
    order: 'orders',
  },
  objectSlot: 'quote', // Top-Level-Deklaration zur Bestimmung des primären Datensatz-Slots für datensatzbezogene API-Schlüssel-Scopes
  actions: {
    submit: {
      title: label('authz.quotes.submit'),
      risk: 'sensitive',
      scopes: [
        { slot: 'quote', on: 'update', fields: ['status'] },
        {
          slot: 'order',
          on: 'create',
          fields: ['quoteId', 'customerId', 'amount'],
          relations: {
            items: { create: { fields: ['sku', 'quantity'] } },
          },
        },
      ],
    },
  },
});
```

Wenn Sie verschachtelte `relations`-Schreibzugriffe in `scopes` freigeben, erlauben Sie nur die tatsächlich benötigten Operationen (z. B. `create` oder `connect: { through: { fields: ['note'] } }`) und vermeiden Sie es, rohe Fremdschlüsselspalten in `fields` freizugeben, die Relationsprüfungen umgehen könnten.

### Surfaces, Risikostufen, vorausgesetzte Aktionen und Namenskonventionen

- **`requires` wird zur Laufzeit durchgesetzt**: `requires` akzeptiert ein Array aus Aktionsnamen-Strings innerhalb derselben Ressource (wie `['view']`, ohne Zyklen); sowohl Vergabeprüfungen als auch die Laufzeit-Autorisierung erzwingen vorausgesetzte Aktionen. `usedOn` und `defaultFor` sind reine Gruppierungs- und Vorauswahlhinweise für die Admin-Oberfläche und gewähren keinerlei Berechtigungen.
- **`risk` und `humanOnly`**: Kennzeichnen Sie sensible oder risikoreiche Operationen mit `risk: 'sensitive'` oder `risk: 'high'` (keine von beiden wird durch „Alle auswählen“ oder Vorlagenstandards aktiviert; `risk: 'high'` erfordert zudem eine Bestätigung und ist im aufruferfolgenden Agent-Modus ausgeschlossen). `humanOnly` gilt ausschließlich für Seitenzugriffe (`page:*`) und wird niemals von einem API-Schlüssel oder Agenten gehalten.
- **`agentDefault` und Benennung von Aktionen**: `agentDefault` legt die empfohlenen Standardaktionen für Agenten im Modus `custom` fest. Bevorzugen Sie klare, modulübergreifend konsistente Verben wie `view`, `create`, `update`, `delete`, `approve`, `export` und `manage`.

## Endpoint-Autorisierung und Repository-Datenrichtlinien

### Route-Guards und Grenzen der Kontextmethoden

Binden Sie `authz.guard(action)` direkt nach der Authentifizierungs-Middleware ein (die Übergabe eines Arrays wertet als ODER aus; mehrere Guards hintereinander als UND), um unbefugte Aufrufer bereits vor der Validierung abzuweisen und den vollständigen Autorisierungskontext unter `c.var.authz` bereitzustellen (Routen ohne `guard` müssen zuvor `authz.middleware()` einbinden):

| Kontextmethode | Einsatzfall und Rückgabewert | Wesentliche Grenzen |
| --- | --- | --- |
| `c.var.authz.can(check)` | Prüft, ob eine Aktion zulässig ist, und liefert `boolean` | Nützlich für bedingte Verzweigungen oder Fähigkeits-Flags in Antworten; ersetzt keine zeilenbasierte Datenprüfung |
| `c.var.authz.require(check)` | **Ausschließlich für tabellenlose Funktionsschalter**; wirft `403` bei Ablehnung | **Wirft immer `403`** bei jeder an `collection` / `collections` gebundenen Aktion (da die Entscheidung `conditional` statt bedingungslos `permit` ist) |
| `c.var.authz.policy(check)` | Einzeltabellen-Aktionen (`collection`); liefert `RepositoryPolicy` | Wirft `403 SINGLE_COLLECTION_REQUIRED` bei Mehrtabellen-`collections`; `on: 'update'` / `'delete'` richten `read` automatisch an demselben Zeilenbereich und **exakt derselben `fields`-Liste** aus; **`on: 'create'` liefert `read: false`** |
| `c.var.authz.policies(check)` | Mehrtabellen- oder Named-Slot-Aktionen (`collections`); liefert eine nach Slots indizierte Policy-Map | Jeder Slot folgt denselben `read`-Ausrichtungsregeln wie `policy()` |
| `c.var.authz.snapshot()` | Liefert den Berechtigungs-Snapshot des aktuellen Aufrufers | Für das Rendern von Menüs und Schaltflächen im Frontend gedacht; niemals als serverseitige Zeilendurchsetzung verwenden |
| `authz.for(identity)` | Hintergrundjobs, CLI oder Nicht-HTTP-Kontexte | Befüllt `authenticated:*` **nicht** automatisch und ruft `subjects.resolveFor(principal)` nicht auf; Aufrufer müssen `subjects` explizit übergeben |

### Policy-Bindung für einzelne und mehrere Tabellen

Bei **Einzeltabellen-Lesezugriffen oder Aktualisierungen ohne eingeschränkte Felder** übergeben Sie `c.var.authz.policy(...)` direkt an `repository.withPolicy(policy)`:

```ts
// Innerhalb eines Hono-Handlers mit eingebundenem auth.required(...) und authz.guard(ORDERS_VIEW)
const policy = await c.var.authz.policy(ORDERS_VIEW);
const rows = await database
  .repository('orders')
  .withPolicy(policy)
  .findMany({ limit: 20 });
```

**Kritischer Fallstrick bei feldeingeschränkten Updates und tabellenübergreifenden Zustandsübergängen**: Wenn ein Slot das Schreiben nur weniger Spalten erlaubt (z. B. `{ slot: 'quote', on: 'update', fields: ['status'] }`), enthält auch das von `c.var.authz.policies()` erzeugte `policies.quote.read.fields` ausschließlich `['status']` (bei `relations: false`). Ein direktes Lesen von `draft.customerId` oder `draft.amount` über `policies.quote` wirft sofort **`FIELD_READ_FORBIDDEN`**.

Das korrekte Muster besteht darin, **ausschließlich für die interne serverseitige Übergangsprüfung eine schreibgeschützte Policy innerhalb von `write.scope` zu konstruieren** (ohne diese Projektion roh an den Client zurückzugeben), während die eigentlichen Schreibvorgänge strikt an die ursprünglichen `policies.quote` und `policies.order` gebunden bleiben. Bei `on: 'create'` (mit `read: false`) setzen Sie explizit eine autorisierte Feldprojektion zusammen, falls `createOne()` den neu erstellten Datensatz zurücklesen soll:

```ts
// Innerhalb eines Handlers mit auth.required({ scopedKeys: true }) und authz.guard(QUOTES_SUBMIT)
const policies = await c.var.authz.policies(QUOTES_SUBMIT);
const quoteWrite = policies.quote.update;
if (!quoteWrite) {
  throw new ApiError({
    status: 'PERMISSION_DENIED',
    reason: 'FORBIDDEN',
    domain: 'quotes',
    message: 'Das Einreichen von Angeboten ist nicht zulässig.',
  });
}

await database.transaction(async (tx) => {
  // 1. Nur die für die interne Übergangsprüfung benötigten Felder innerhalb des Update-Zeilenbereichs lesen (niemals roh an den Aufrufer zurückgeben)
  const quoteCheckRepo = tx.repository('quotes').withPolicy({
    read: {
      scope: quoteWrite === true ? true : quoteWrite.scope,
      fields: ['id', 'status', 'customerId', 'amount'],
      relations: false,
    },
    create: false,
    update: false,
    delete: false,
  });

  const draft = await quoteCheckRepo.findOne({
    filter: { id: quoteId, status: 'draft' },
  });
  if (!draft) {
    throw new ApiError({
      status: 'FAILED_PRECONDITION',
      reason: 'STATE_CONFLICT',
      domain: 'quotes',
      message: 'Angebot fehlt, liegt außerhalb des Zugriffs oder befindet sich nicht im Entwurfsstatus.',
    });
  }

  // 2. Für Schreibvorgänge strikt die ursprüngliche Aktions-Policy binden und den erwarteten Zustand im Filter erneut absichern
  await tx
    .repository('quotes')
    .withPolicy(policies.quote)
    .updateMany({
      filter: { id: quoteId, status: 'draft' },
      values: { status: 'submitted' },
    });

  // 3. Eine Create-Policy hat standardmäßig read: false; beim Zurückgeben des neuen Datensatzes explizit eine kontrollierte Leseprojektion anfügen
  const orderCreatePolicy = {
    ...policies.order,
    read: { scope: true, fields: ['id', 'quoteId', 'customerId', 'amount'] },
  };
  await tx.repository('orders').withPolicy(orderCreatePolicy).createOne({
    values: {
      quoteId: String(draft.id),
      customerId: String(draft.customerId),
      amount: draft.amount,
    },
  });
});
```

### Repository-Endpoints autorisieren

Wenn Routen über `defineRepositoryApiRoutes()` Endpoints unter `POST /api/{name}/{action}` bereitstellen, binden Sie auf einem isolierten Sub-Router zuerst die Authentifizierungs-Middleware ein, danach `authz.database.authorizeRepository(...)` und schließlich den erzeugten Repository-Router:

```ts
// Innerhalb von defineApiRoutes<Application>(async (app) => { ... })
const routes = new Hono<AuthEnv & AuthorizationEnv>();
routes.use('*', auth.required({ scopedKeys: true }));
routes.use(
  '*',
  authz.database.authorizeRepository({
    repository: 'orders',
    resource: ORDERS_VIEW.resource, // Entspricht { type: 'resource', id: 'orders' }
    actions: {
      findMany: 'view',
      findOne: 'view',
      count: 'view',
      exists: 'view',
      updateOne: 'update',
      deleteOne: 'delete',
    },
  }),
);
routes.route('/', await orderRepositoryRoutes.createRouter(app));
```

- `authorizeRepository()` setzt voraus, dass die Zielressource eine einzelne Collection (`collection`) ist und jede Aktion die passende Datenbankoperation umfasst; in `actions` ausgelassene Endpoints liefern `403 AUTHORIZATION_DENIED`.
- **Wichtiger Hinweis zu `createOne`**: `authorizeRepository()` ruft für jede Aktion direkt `c.var.authz.policy(...)` auf. Da `on: 'create'` eine Policy mit `read: false` erzeugt, während `DefaultRepository.createOne()` beim Zurücklesen der Rückgabefelder die `read`-Berechtigung prüft, wirft das direkte Binden von `createOne` an eine einfache `create`-Aktion zur Laufzeit **`403 READ_FORBIDDEN`** (und idempotente Replays lösen `403 REPLAY_FORBIDDEN` aus). Für Erstellungs-Endpoints mit komplexer Validierung oder eigenen Rückgabe-Payloads sollten Sie eine dedizierte eigene Route `POST /orders` bevorzugen (siehe [Routen](routes.md#idempotente-schreiboperationen-mit-executeidempotentmutation)).

### Isolationsgrenzen über sieben Backend-Einstiegspunkte hinweg

| Backend-Einstiegspunkt | Anforderungen an Autorisierung und Policies |
| --- | --- |
| Eigene Business-APIs | `auth.required({ scopedKeys: true })` + `authz.guard(...)` + `policy()` / `policies()` |
| Repository-Daten-APIs | Authentifizierungs-Middleware + `authz.database.authorizeRepository(...)` (nur Geschäftstabellen freigeben; niemals Systemtabellen) |
| Realtime-Topics (`@nocobase/realtime`) | Zugriff je Abonnent innerhalb von `authorize()` des Topics oder der Topic-Familie auswerten; siehe [Realtime](realtime.md) |
| Datei-Uploads und private Downloads | Sowohl Metadaten-Routen als auch Inhaltsrouten `<accessPath>/*` unabhängig autorisieren; siehe [Dateispeicher](file-storage.md) |
| App-CLI-Befehle | Lokale Server-Betriebswerkzeuge gelten standardmäßig als vertrauenswürdig; nutzen Sie explizit `authz.for(identity)`, wenn im Namen eines Benutzers gehandelt wird |
| Hintergrund- und geplante Jobs | Keine HTTP-Session; rufen Sie `authz.for(identity)` explizit mit `subjects` auf, wenn im Namen eines Benutzers gehandelt wird |
| Migrationen und Seeds | Schema- und Basis-Initialisierung laufen in einem eingeschränkten Datenbankkontext außerhalb der Benutzer-Autorisierungspipeline |

## Zeilenbasierte Datenbereiche und vierschichtige Datenregeln

### Zusammensetzung der vier Schichten und Semantik leerer Bereiche

Für Aktionen mit Bindung an eine Datentabelle berechnet sich der endgültige zeilenbasierte Lese- und Schreibbereich je Scope-Zweig als:

**Effektiver Bereich = (Rollenbereich ∪ Standardzugriff ∪ Freigaberegeln) ∩ Einschränkungsregeln ∩ Anwendbarer Schlüssel-Objektbereich**

- Der Besitz des Berechtigungssatzes `root` umgeht die vier Datenregelschichten direkt (bleibt jedoch durch `surface.beforeAuthorize` begrenzt).
- **Unterschied zwischen `NO_RECORD_ACCESS` (`403`) und einem leer ausgewerteten Bereich (leere Liste / `404`)**: Konfiguriert keine der drei positiven Schichten einen Datensatzbereich, wirft die Autorisierung `403 NO_RECORD_ACCESS`. Ist hingegen ein Bereich konfiguriert, der für das aktuelle Subjekt leer ausgewertet wird (etwa bei einem Benutzer ohne Abteilungszugehörigkeit), passiert die Autorisierung mit `noRowsScope`: Listen geben `[]` zurück, `count` liefert `0`, und Abfragen nach ID liefern `404`, ohne preiszugeben, ob ein Datensatz existiert.

### Integrierte und benutzerdefinierte Datensatzbereiche

Vier Datensatzbereiche sind integriert: **`allRecords`**, **`recordsIOwn`** (basierend auf `ownerId`), **`recordsICreated`** (basierend auf `createdById`) und **`customFilter`** (skalare Prädikate auf einer Tabelle). Geschäftsmodule können im `boot()` eines Providers eigene Bereiche mit `defineRecordAccess` aus `@nocobase/authorization/core` sowie den Bedingungs-Buildern aus `@nocobase/app-plugin-authorization/server` registrieren:

```ts
import { defineRecordAccess } from '@nocobase/authorization/core';
import {
  anyScope,
  condition,
} from '@nocobase/app-plugin-authorization/server';

authz.recordAccess.define(
  defineRecordAccess('sales.myTeamOrders', (access) =>
    access
      .title({ key: 'authz.scopes.myTeamOrders', ns: 'sales' })
      .personal()
      .collections('orders')
      .resolver(async ({ principal }) => {
        if (principal.type !== 'user') return false;
        const deptIds = await departmentsFor(principal.id);
        return anyScope([
          condition('ownerId', '$eq', principal.id),
          ...(deptIds.length
            ? [condition('departmentId', '$in', deptIds)]
            : []),
        ]);
      }),
  ),
);
```

- Wenn eine Ressource nach der Registrierung eine explizite `recordAccess`-Allowlist deklariert, müssen Sie `'sales.myTeamOrders'` ebenfalls in das `recordAccess`-Array dieser Ressource aufnehmen.
- Kombinieren Sie `condition(field, op, value)`, `anyScope([...])` und `idsScope(ids)`, um Filterbäume aufzubauen.
- **Beschränkung auf direkte skalare Spalten (`assertDatabaseScope`)**: Benutzerdefinierte Datensatzbereiche und `customFilter` dürfen ausschließlich **direkte skalare Spalten** der aktuellen Collection referenzieren (`path.length === 1`), ohne relationsübergreifende Traversierung oder JSON-Operatoren. Per HTTP übergebene `customFilter`-Payloads sind zusätzlich auf höchstens 100 Knoten und Tiefe 8 begrenzt.
- Mit `.personal()` markierte Bereiche hängen von einer menschlichen Identität ab; System-API-Schlüssel (Dienstkonten) erhalten über sie keinen Zeilenzugriff.

### Standardzugriff, Freigaberegeln und Einschränkungsregeln

Die drei in `server/config/authorization.ts` eingebundenen Datenregel-Plugins erzwingen jeweils strenge Invarianten, und jede Regel kann entweder auf `{ type: 'resource', id }` (mit `scopeKey` für einen einzelnen Aktionszweig) oder auf `{ type: 'database.collection', id }` (ohne `scopeKey`, gültig für alle Aktionszweige der Tabelle) zielen:

| Plugin | Verknüpfung | Zentrale Invarianten |
| --- | --- | --- |
| `@nocobase/app-plugin-authz-default-access` | Positive Vereinigung (`expand`) | Nicht subjektbezogen (`bySubject: false`), erlaubt `allRecords`; **höchstens eine Regel pro Ziel** (Duplikate liefern `409 DEFAULT_ACCESS_CONFLICT`) |
| `@nocobase/app-plugin-authz-sharing-rules` | Positive Vereinigung (`expand`) | Subjektbezogen (`bySubject: true`), **verbietet `allRecords`** (`allowAll: false`); das Erstellen per HTTP erfordert mindestens ein durch `SubjectType.filterShareable` validiertes Subjekt |
| `@nocobase/app-plugin-authz-restriction-rules` | Harte Schnittmenge (`restrict`) | Subjektbezogen (`bySubject: true`), erlaubt `allRecords`; der Regelausdruck beschreibt die **positive Allowlist der weiterhin zulässigen Datensätze** (keinen Ausschlussfilter) |

## API-Schlüssel und In-App-Agenten

### Bereichsbegrenzte Schlüssel, Objektbegrenzung und Vorlagen

- **Routen-Opt-in**: Endpoints, die für bereichsbegrenzte Schlüssel oder Agenten offen sind, müssen `auth.required({ scopedKeys: true })` verwenden; persönliche Sicherheits- und Einstellungs-Endpoints kombinieren weiterhin `requireSignInSession()`.
- **Objektbezogene Eingrenzung (`authz.credentials.objectSources.add`)**: Um den Bereich im API-Schlüssel-Editor auf konkrete Datensätze einzuschränken, registrieren Sie eine `CredentialObjectSource` anhand der Ressourcen-ID. Ihre Methode `list({ identity, search?, ids? })` filtert die für den Aussteller sichtbaren Kandidaten über `await authz.for(identity).policy(ORDERS_VIEW)` und liefert ein minimales Array `{ id, title, description? }` (**ohne Paginierungsparameter und ohne `total`**). Mehrtabellen-Ressourcen müssen Top-Level `objectSlot` deklarieren; andernfalls schlägt die Objektbegrenzung sicher geschlossen (fail-closed) fehl.
- **Berechtigungsvorlagen (`authz.credentials.templates.add`)**: Definieren Sie schreibgeschützte oder aktionsbegrenzte Vorlagen für typische Integrationsszenarien vor, um Administratoren das Erstellen von Schlüsseln zu erleichtern.

### Zugriff von In-App-Agenten und OpenAPI-Deklarationen

Schreibgeschützte geschäftliche `GET`-Endpoints sollten `auth.required({ scopedKeys: true })`, `authz.guard(...)`, `security: credentialRouteSecurity` und `...cliRoute({ action })` kombinieren (vollständige Routenbeispiele finden Sie unter [Authentifizierung](authentication.md) und [Routen](routes.md)), damit sie sowohl `pnpm nocobase openapi check` bestehen als auch zur Laufzeit Agent-`runToken`-Credentials korrekt akzeptieren:

- Jeder anwendungseigene `GET`-Endpoint, der nicht für Agenten geöffnet ist (einschließlich `hide: true`), muss in `describeRoute()` ein nicht-leeres `'x-agent-read-opt-out': '<Begründung>'` deklarieren.
- Schreibende Endpoints akzeptieren standardmäßig kein `runToken`; benötigt ein Hochrisiko-Schreibvorgang tatsächlich Agent-Zugriff, markieren Sie die Ressourcenaktion mit `risk: 'high'` und wählen Sie sie explizit in der Berechtigungskonfiguration des Agenten aus.
- Die effektiven Berechtigungen eines Agenten entsprechen „aktuelle Aufrufer-Berechtigungen ∩ Bereich des aufrufenden Schlüssels (falls vorhanden) ∩ Agent-Allowlist“. Berechnen Sie zeilenbasierte Policies pro Session für die aktuelle Identität neu und cachen Sie sie niemals benutzerübergreifend.

## Rollen-Initialisierung und fortgeschrittene Erweiterungen

### Rollendefinitionen, Revisions-Nebenläufigkeit und geschützte Rollen

Verwenden Sie `definePermissionSet()` aus `@nocobase/authorization/permission-sets` innerhalb eines Initialisierungs-Seeds, um Standardrollen nur einzufügen, sofern sie noch nicht existieren (damit Neustarts keine Änderungen aus der Admin-Oberfläche überschreiben):

```ts
import {
  actionAccess,
  pageAccess,
  selection,
} from '@nocobase/authorization/core';
import { definePermissionSet } from '@nocobase/authorization/permission-sets';
import { buildFilter } from '@nocobase/repository-input';

const northOnly = selection.recordAccess('customFilter', {
  filter: buildFilter((f) => f.string('branch').eq('north')).root,
});

const northManager = definePermissionSet('north-sales-manager')
  .title('Vertriebsleitung Nord')
  .grant(pageAccess('sales.orders'))
  .grant(actionAccess('orders', 'view'), { scope: northOnly })
  .grant(actionAccess('orders', 'approve'), { scope: northOnly })
  .build();
```

Bei Ressourcen mit mehreren `scopes`-Slots (wie `submit` auf `sales.quotes`) kann die Ein-Slot-Kurzform `{ scope }` mehrere unabhängige Bereiche nicht ausdrücken; übergeben Sie stattdessen das vollständige Grant-Objekt `{ resource: { type: 'resource', id: 'sales.quotes' }, actions: [{ action: 'submit', policy: { type: 'composite', scopes: { quote: 'recordsIOwn', order: northOnly } } }] }`.

Laufzeit-Sicherheitsregeln für die Pflege von Rollen und Zuweisungen:

- **Erweitern Sie niemals Standardberechtigungen für alle**: Gewähren Sie keine Geschäftsberechtigungen an `authenticated:*` und packen Sie sie nicht in die Standardrolle `member`; weisen Sie sie explizit über die Benutzerverwaltung oder `authz.permissionSets.assign(...)` / `replaceSubjectAssignments(...)` zu.
- **Optimistische Nebenläufigkeitsrevisionen**: Auf Service-Ebene nimmt `permissionSets.update(key, fullInput, expectedRevision)` eine vollständige Definition entgegen, während HTTP `PATCH /api/authorization/permissionSets/:key` partielle Updates unterstützt (wobei `grants` bei Übergabe als Ganzes ersetzt wird). Beide erfordern `expectedRevision` und liefern bei Abweichung `409 PERMISSION_SET_CONFLICT`.
- **Geschützte Rollen und Transaktionskoordination**: Kritische Rollen wie `root` werden durch `authz.permissionSets.protect(...)` abgesichert (stellt sicher, dass mindestens ein aktiver Administrator erhalten bleibt). Beim Deaktivieren oder Löschen eines Kontos rufen Sie `assertSubjectRemovable(subject)` und `notifyAssignmentsChanged(subject)` über `authz.permissionSets.withTransaction(tx)` innerhalb derselben Transaktion auf.

### Benutzerdefinierte Autorisierungssubjekte und Surfaces

- **Benutzerdefinierte Autorisierungssubjekte (Teams / Abteilungen)**: Rufen Sie im `boot()` eines Providers `authz.subjects.add('org.team', { resolveFor, filterActive, filterShareable, administration })` auf und führen Sie den zurückgegebenen Disposer in `shutdown()` aus (`filterActive(ids, tx?)` akzeptiert eine optionale Transaktionsverbindung; rufen Sie `notifyAssignmentsChanged` bei Mitgliedschaftsänderungen innerhalb derselben Transaktion auf).
- **Benutzerdefinierte Surfaces (`surface`)**: Bevor Sie Ressourcen für ein eigenständiges Subsystem oder Portal deklarieren, rufen Sie `authz.surfaces.register({ id, agentDefaultVisible, beforeAuthorize })` auf. Beachten Sie, dass `beforeAuthorize` die gesamte Pipeline über `authorize`, `can`, `policy`, `policies` und `snapshot` hinweg **einschließlich `root`** abfängt; ein erneutes Betreten derselben Surface innerhalb des Callbacks wirft `Circular surface check`.

## Statische Prüfungen und Berechtigungsdiagnose

Führen Sie nach Aktualisierungen an Berechtigungsdeklarationen, Route-Guards oder Rollen-Seeds die integrierten statischen Prüfungen und die Basissicherheitstests der Standardvorlage aus:

```bash
pnpm nocobase authorization check
pnpm nocobase openapi check
pnpm exec vitest run tests/server/authorization-assignment-safety.test.ts tests/server/authorization-rule-audit.test.ts
```

- **Statische Prüfungen**: `authorization check` untersucht Seitenrouten, Ressourcendeklarationen, lokalisierte Beschriftungen und Guard-Bindungen; `openapi check` prüft die Übereinstimmung von `runToken` und `cliRoute`.
- **Strenge Startprüfungen in der Entwicklung**: Wenn `NODE_ENV !== 'production'`, wirft `AuthorizationProvider.start()` bei ungültigen gespeicherten Freigaben oder Workspace-Platzierungsfehlern sofort eine Ausnahme und bricht den Start ab (im Produktivbetrieb werden Warnungen protokolliert).
- **Berechtigungsdiagnose-API**: Administratoren können `/api/authorization/inspector/*` abfragen, um die tatsächlichen Entscheidungsquellen und effektiven Regeln für ein bestimmtes Subjekt, eine Aktion und einen Datensatz zu inspizieren.

## Weiterführende Dokumentation

- [Authentifizierung](authentication.md): Vierstufige Routen-Authentifizierungs-Guards, deklarative Authenticatoren, API-Schlüssel und Benutzerverwaltung
- [Routen](routes.md): Eigene APIs, Einbinden von Repository-Routen und idempotente Schreiboperationen
- [Authentifizierung und Autorisierung](../client/auth.md): Frontend-Session-Hooks, `pageAccess`- / `actionAccess`-Route-Guards und `useCan()`
- [Rollen und Berechtigungen](../../../manual/foundation/roles-and-permissions.md): Administratorhandbuch zum Verwalten von Rollen und Datenregeln in der Oberfläche
- [Service-Tokens](../../reference/service-tokens.md): Schnellreferenz der Importpfade für Kern- und Plugin-Service-Tokens
- [Testen](../testing.md): Isolierte Testumgebungen und Sicherheitstests für Anwendungen organisieren
