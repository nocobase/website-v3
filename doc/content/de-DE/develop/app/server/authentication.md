---
title: "Authentifizierung"
metaDescription: "Integrieren Sie vierstufige Routen-Authentifizierungs-Guards, deklarative Live-Reload-auth.authenticators (inklusive integrierter Zwei-Faktor-Authentifizierung, Passkey-Plugin und der Professional-Plugins für Feishu, DingTalk und WeCom), API-Schlüssel und Dienstkonten, Benutzerverwaltung und User-Scope-Picker sowie LDAP, Verifizierungscodes und Enterprise-Plattform-SSO in NocoBase 3."
---

Die Standardvorlage von NocoBase 3 teilt Authentifizierung, API-Schlüssel und Mitgliederverwaltung auf drei vorinstallierte, aktivierte Kern-Plugins auf, die beantworten, „wer den Request sendet“ und „welches Credential dabei verwendet wird“. Nach der Anmeldung regelt die [Autorisierung](authorization.md) den Seitenzugriff, die zulässigen Aktionen sowie zeilenbasierte Datengrenzen.

> [!TIP]
> Abläufe in der Admin-Oberfläche zum Konfigurieren von Anmeldemethoden und Verwalten von Mitgliedern finden Sie unter [Authentifizierung](../../../manual/foundation/authentication.md) und [Benutzer](../../../manual/foundation/users.md). Zum Auslesen von Sessions, Aufrufen von Anmelde-Action-Hooks und Einrichten von Client-Route-Guards im Frontend siehe [Authentifizierung und Autorisierung](../client/auth.md).

## Kern-Plugins und Verantwortlichkeitsgrenzen

| Vorinstalliertes Plugin | Zuständigkeit des Plugins | Zuständigkeit der Anwendung |
| --- | --- | --- |
| `@nocobase/app-plugin-authentication` | Better-Auth-Laufzeit; Migrationen für `user`, `session`, `account`, `verification`, `deviceCode` und `twoFactor`; `/api/auth/*` und `/api/authentication/*`; ejectbare Seiten `/settings/authentication` und `/me/security`; Client-Session- und Sign-in-Hooks | `server/config/auth.ts`, `client/config/auth.ts`, Gastseiten (`/login`, `/register`, `/forgot-password`, `/reset-password`, `/device`), `secrets.keys` sowie Migrationen für zusätzliche Better-Auth-Plugins |
| `@nocobase/app-plugin-api-keys` | Migration der Tabelle `apikey`, Endpoints für persönliche und System-API-Schlüssel, `/settings/api-keys` und persönliches Schlüsselpanel, `requireSignInSession()` sowie Schlüssel-Service-Tokens | `server/config/api-keys.ts`, Anpassen von Ablauf- und Inaktivitätsrichtlinien sowie Bereinigung zugehöriger Schlüssel beim physischen Löschen von Benutzern |
| `@nocobase/app-plugin-users` | `/api/users/*`, `/api/users/invitations/*`, `/api/users/me/preferences/*`, `/api/users/scopes/*`, ejectbare Seiten `/settings/users` und `/invite/:token` sowie Standard-Rollenscope `app` | `server/config/users.ts`, eigene `UserRoleScope`-Implementierungen (inklusive Bereinigung beim Löschen), über `userId` verknüpfte Geschäftsprofiltabellen und Demo-Konten |

## Routen schützen und Sessions lesen

### Vierstufige Authentifizierungs-Guards

Das Einbinden unter `/api` authentifiziert Requests nicht automatisch, und Frontend-Route-Guards dienen ausschließlich der Navigations-UX. Jeder geschützte Server-Endpoint muss explizit die passende Stufe der Authentifizierungs-Middleware einbinden:

| Guard-Kombination | Zulässige Credential-Typen | Ablehnungs-Statuscode und Einsatzbereiche |
| --- | --- | --- |
| `auth.required({ scopedKeys: true })` | Browser-Cookie, CLI-Bearer, autorisierte bereichsbegrenzte / System-API-Schlüssel, Agent-`runToken` | Standard-Business-APIs; ohne `scopedKeys` wird `403 SCOPED_KEY_FORBIDDEN` zurückgegeben |
| `auth.required()` | Browser-Cookie, CLI-Bearer, unbegrenzter persönlicher Schlüssel (nur wenn `allowSameAsMe` aktiviert ist) | Lehnt alle bereichsbegrenzten Schlüssel, alle Dienstkonto-Schlüssel und Agent-`runToken` ab (`403 SCOPED_KEY_FORBIDDEN`) |
| `auth.required()` + `requireSignInSession()` (`@nocobase/app-plugin-api-keys/server`) | Browser-Cookie, CLI-Bearer | Lehnt sämtliche API-Schlüssel ab (einschließlich unbegrenzter persönlicher Schlüssel, mit `403 API_KEY_SESSION_FORBIDDEN`); geeignet für persönliche Einstellungen und Sicherheitseinstellungen |
| `auth.required()` + `requireBrowserSession(auth)` (`@nocobase/app-plugin-authentication/server/route-kit`) | Ausschließlich Browser-Cookie-Sessions | Lehnt API-Schlüssel, Bearer-Tokens und ausgestellte Credentials ab (`403 AUTHENTICATION_BROWSER_SESSION_REQUIRED`); geeignet für interaktive Browser-Protokollschritte |

Wenn ein Endpoint über `auth.required({ scopedKeys: true })` für bereichsbegrenzte Schlüssel oder die CLI geöffnet wird, kombinieren Sie ihn mit `authz.guard(...)` und deklarieren Sie `security: credentialRouteSecurity` sowie `cliRoute({ action })` in `describeRoute()` (fehlende Credential-Schema-Deklarationen liefern `403 CREDENTIAL_NOT_ACCEPTED`):

```ts
// server/routes/orders.ts
import type { Application } from '@nocobase/app-server/application';
import {
  authenticationToken,
  credentialRouteSecurity,
  type AuthEnv,
} from '@nocobase/app-plugin-authentication/server';
import {
  authorizationToken,
  type AuthorizationEnv,
} from '@nocobase/app-plugin-authorization/server';
import {
  apiErrorResponses,
  cliRoute,
  defineApiRoutes,
  describeRoute,
  listResponse,
} from '@nocobase/app-server/router';
import { actionAccess } from '@nocobase/authorization/core';
import { Hono } from 'hono';
import { z } from 'zod';

const ORDERS_VIEW = actionAccess('orders', 'view');

const OrderSummarySchema = z.object({
  id: z.string(),
  viewerId: z.string(),
});

export const orderRoutes = defineApiRoutes<Application>((app) => {
  const auth = app.container.resolve(authenticationToken);
  const authz = app.container.resolve(authorizationToken);
  const router = new Hono<AuthEnv & AuthorizationEnv>();

  router.get(
    '/orders',
    auth.required({ scopedKeys: true }),
    authz.guard(ORDERS_VIEW),
    describeRoute({
      tags: ['Orders'],
      operationId: 'listOrders',
      summary: 'List orders',
      security: credentialRouteSecurity,
      ...cliRoute({ action: 'orders/view' }),
      responses: {
        200: listResponse(OrderSummarySchema),
        ...apiErrorResponses,
      },
    }),
    async (c) => {
      const { user } = c.get('auth')!;
      return c.json({
        data: [{ id: 'ord_001', viewerId: user.id }],
        meta: { page: 1, pageSize: 20, total: 1 },
      });
    },
  );

  return router;
});
```

### Sicherheitsgrenzen zur Laufzeit und vertrauenswürdige Serveroperationen

Beachten Sie beim Entwickeln authentifizierungsnaher Routen oder Hintergrundjobs zwei Laufzeitregeln:

- **CSRF-Prüfung bei schreibenden Cookie-Requests**: Sowohl `auth.required()` als auch `auth.optional()` erzwingen eine `Origin`-Validierung bei jeder unsicheren HTTP-Methode, die Cookies mitführt (noch vor dem Auswerten von `skip`), und liefern bei Abweichung `403 INVALID_CSRF_ORIGIN`.
- **Live-Kontostatus und dynamische Aktionsprüfungen**: `Auth.getSession()` umgeht das Cookie-Caching stets und prüft `disabledAt` / `deletedAt` live; sobald ein Konto deaktiviert wird, werden HTTP-Sessions, API-Schlüssel und Realtime-Verbindungen sofort ungültig. Um ein ausgestelltes Credential gegen eine dynamische Aktion zu prüfen, rufen Sie `credentialHolds(auth, action)` auf.

`@nocobase/app-plugin-authentication/server` exportiert außerdem folgende vertrauenswürdige Server-Einstiegspunkte:

- `userAdministrationServiceToken`: Low-Level-Operationen für den Kontolebenszyklus (`create`, `disable`, `enable`, `resetPassword`, `revokeSessions`, `remove`, `findPeopleByIds`).
- `beforeUserRemovalToken`: Registriert Bereinigungs-Hooks, die vor dem Low-Level-Löschen eines Benutzers innerhalb derselben Datenbanktransaktion ausgeführt werden.
- `signInMethodsToken`: Ermöglicht es Plugins, zusätzliche Anmeldemethoden-Zeilen auf der Authentifizierungs-Einstellungsseite zu registrieren oder Standardeinträge auszublenden.
- `Auth.withTransaction(tx, work)`, `Auth.pluginApi(pluginId)` und `Auth.signInUser(...)`: Führen typisierte Kontooperationen oder vertrauenswürdige Anmeldungen innerhalb einer vom Aufrufer verwalteten Transaktion aus.

Frontend-Session-Zustand, Fähigkeitsprüfungen für Registrierung und Passwort-Reset sowie Headless-Sign-in-Action-Hooks liegen unter `@nocobase/app-plugin-authentication/client` und `@nocobase/app-plugin-authentication/client/actions`; Hinweise zur Verwendung und zu typischen Fallstricken finden Sie unter [Authentifizierung und Autorisierung](../client/auth.md).

## Anmeldemethoden und Sicherheitsgrenzen konfigurieren

### Deklarative auth.authenticators und Live-Reload

Die Datei `server/config/auth.ts` der Standardvorlage verwendet `defineAuthConfig()`, um `defaults.authenticators` als reine Daten zu deklarieren, während `client/config/auth.ts` ein leeres Objekt `defineAppConfig((_runtime) => ({}))` bleibt, da Plugins Client-Authenticator-Fähigkeiten automatisch registrieren, ohne dass ein manuelles `plugins`-Array gepflegt werden muss:

```ts
// server/config/auth.ts
import type { AppConfigFactory } from '@nocobase/app-server/config';
import {
  defineAuthConfig,
  type AuthConfig,
} from '@nocobase/app-plugin-authentication/server';

const auth: AppConfigFactory<AuthConfig> = defineAuthConfig({
  fields: {
    'passwordReset.mailer': {
      type: 'string',
      references: 'mailers',
      description: 'Name eines Anwendungs-Mailers.',
    },
  },
  defaults: {
    authenticators: {
      username: { type: 'username', enabled: true, displayUsername: false },
      'two-factor': {
        type: 'two-factor',
        enabled: false,
        issuer: 'NocoBase',
        trustDeviceDays: 30,
      },
      'api-key': { type: 'api-key', enabled: true },
      device: {
        type: 'device-authorization',
        enabled: true,
        verificationUri: '/device',
        expiresIn: '10m',
        interval: '5s',
        clientIds: ['nocobase-cli'], // Die Standardvorlage führt zusätzlich nocobase.cli.auth.clientId aus package.json zusammen
      },
      bearer: { type: 'bearer', enabled: true },
    },
    emailAndPassword: { enabled: true, autoSignIn: true },
    session: { storeSessionInDatabase: true },
    account: { encryptOAuthTokens: true },
  },
});

export default auth;
```

Kernverhalten deklarativer Authenticatoren:

- **Integrierte Typen und Live-Reload**: Ab Werk unterstützt werden `username`, `two-factor` (TOTP-Zwei-Faktor-Authentifizierung, bringt die Migration der Tabelle `twoFactor` mit, standardmäßig deaktiviert und unter **System settings › Authentication** umschaltbar), `device-authorization` (für die CLI-Anmeldung über `/device`, standardmäßig aktiviert inklusive Migrationen), `bearer`, `social` (`github`, `google`, `microsoft`, `apple`, `gitlab`, `discord`, `slack`, `wechat`, `line`), `oidc` sowie `api-key` aus `@nocobase/app-plugin-api-keys`. Änderungen an `auth.authenticators.*` sowie das Ein- oder Ausschalten von `auth.emailAndPassword.enabled` in `config.yml`, über Umgebungsvariablen oder auf der zweigeteilten Seite **System settings › Authentication** (**Authenticators** / **Sessions & security**) lösen `Auth.reconfigure()` im laufenden Betrieb ohne Neustart aus. Das Ausschalten oder Löschen der letzten eigenständigen Anmeldemethode wird mit `400 AUTHENTICATION_LAST_SIGN_IN_METHOD` abgelehnt.
- **Priorität und Fehlerisolation**: Codebasierte `auth.plugins` und `auth.socialProviders` haben immer Vorrang vor deklarativen Einträgen mit derselben ID. Enthält ein einzelner deklarativer Authenticator eine fehlerhafte Konfiguration, wird dieser defekte Eintrag isoliert und übersprungen, ohne die Passwortanmeldung zu beeinträchtigen.
- **Verwaltete Kontoverknüpfung**: Verwaltete Social- und OIDC-Authenticatoren führen bestehende Konten bei der Anmeldung niemals automatisch allein anhand der E-Mail-Adresse zusammen; eine Verknüpfung entsteht erst, wenn ein bereits angemeldeter Benutzer ein Konto explizit unter `/me/security` verbindet.

### Zentrale Deployment-Konfiguration und Multi-Instanz-Session-Caching

| Konfigurationspfad / Umgebungsvariable | Zweck und Hinweise |
| --- | --- |
| `secrets.keys` / `SECRETS_KEYS` | Persistenter Schlüsselring, aus dem Better Auth versionierte Signierschlüssel ableitet (`auth.secret` ist nur ein Legacy-Fallback); im Produktivbetrieb stets dauerhaft speichern, damit Neustarts nicht alle Sessions ungültig machen |
| `app.publicOrigin` / `APP_PUBLIC_ORIGIN` | Vollständige öffentliche Origin (Schema und Port, **ohne Basispfad**), genutzt für Passwort-Reset-Links, OAuth-Callbacks und Origin-Validierung |
| `auth.emailAndPassword.enabled` / `disableSignUp` | Steuert die Anmeldung per E-Mail/Passwort und ob die Selbstregistrierung deaktiviert ist (setzen Sie `disableSignUp` auf `true` für reine Einladungs-Apps) |
| `auth.passwordReset.enabled` / `mailer` / `template` | Aktiviert den automatischen Passwort-Reset, wählt den Namen eines gemeinsamen Anwendungs-Mailers (Verweis auf den Abschnitt `mailers`) und legt die Vorlage fest; eigene Versand-Callbacks gehören an `auth.emailAndPassword.sendResetPassword` |
| `users.initialAdmin` | Initiales Administratorkonto, das vor dem ersten Seed konfiguriert wird; im Produktivbetrieb immer explizit und ohne Platzhalter-Passwort setzen |

In Multi-Instanz-Deployments bindet `AuthenticationProvider` automatisch `secondaryStorage` an Better Auth an, sobald der [Cache](cache.md) mit einem gemeinsamen Treiber konfiguriert ist (z. B. Enterprise Redis, bei dem `caching.describe().sharing === 'shared'` gilt), und Cookie-Präfixe werden automatisch nach Anwendungsname, Basispfad und Port isoliert. Installieren Sie niemals das `openAPI()`-Plugin von Better Auth auf dem Server, da es `/api/auth/reference` ohne Authentifizierung offenlegt.

### Erweiterung um eigene Authenticatoren, Passkeys und native Better-Auth-Plugins

- **Empfohlen: eigene deklarative Authenticator-Typen registrieren**: Plugins deklarieren Konfigurationsvarianten über `defineAuthenticatorVariant()` (aus `@nocobase/app-plugin-authentication/server`), registrieren den Server-Builder in `boot()` mit `authenticatorTypesToken.register(...)` und registrieren den Client-Adapter über `clientAuthenticatorTypesToken`, um sich nahtlos in Live-Reload und die Authentifizierungs-Einstellungsseite einzufügen.
- **Passkey-Plugin (`@nocobase/app-plugin-auth-passkey`)**: Im Standard-Template vorinstalliert, aber nicht registriert (`pluginPolicy: "preinstall-only"`). Führen Sie `pnpm nocobase plugin register auth-passkey` aus, um es in `server/plugins.ts` und `client/plugins.ts` einzutragen, starten Sie neu und prüfen Sie, dass die Migration `202612290002_create_passkey` ausgeführt wurde. Danach fügen Sie unter **System settings › Authentication** über `+` einen Authenticator mit `type: 'passkey'` hinzu oder konfigurieren `rpName`, `rpID` und `origin` unter `auth.authenticators.passkey` in `config.yml`. Über die Seite und die API lässt sich nur `rpName` ändern; `rpID` und `origin` sind reine Deployment-Einstellungen. Passkeys zählen nicht als letzte eigenständige Anmeldemethode, lösen bei der Anmeldung keine 2FA aus und sind für API-Schlüssel gesperrt. Sie müssen in der Anwendung weder `passkey()` aufrufen noch eine Migration schreiben.
- **Nicht integrierte native Better-Auth-Plugins einbinden**: Nur wenn Sie eine offizielle Better-Auth-Erweiterung benötigen, für die es noch kein deklaratives Plugin gibt, konfigurieren Sie sie paarweise in `server/config/auth.ts` (`auth.plugins`) und `client/config/auth.ts` und schreiben Sie explizite Tabellen- oder Spaltenmigrationen unter `database/main/migrations/`. Ändern Sie niemals plugin-eigene Migrationen und lassen Sie Better Auth Tabellen niemals automatisch verändern (Zwei-Faktor-Authentifizierung ist als `type: 'two-factor'` integriert, Passkeys stellt `@nocobase/app-plugin-auth-passkey` bereit).

## API-Schlüssel und Dienstkonten

### Persönliche Schlüssel und Dienstkonten

`@nocobase/app-plugin-api-keys` unterscheidet zwei Schlüsselklassen und zwei Kontoarten:

- **Bereichsbegrenzte persönliche Schlüssel**: Werden von menschlichen Benutzern unter `/me/security` oder auf der API-Schlüssel-Seite ausgestellt und im Header `x-api-key` gesendet; der effektive Zugriff ergibt sich als Schnittmenge der aktuellen Rollen des Benutzers und der für den Schlüssel gewählten Scopes.
- **System-API-Schlüssel und Dienstkonten (`user.kind === 'service'`)**: Gedacht für Server-zu-Server-Integrationen und Automatisierungsskripte, erkennbar über `isServiceAccount(user)`. Dienstkonten können sich nicht interaktiv anmelden (Versuche liefern `403 SERVICE_ACCOUNT_NO_LOGIN`), besitzen weder Passwort noch OAuth-Verknüpfungen, authentifizieren sich ausschließlich über System-API-Schlüssel und unterstützen nur tabellenweite Datenbereiche oder explizite Objektlisten.

### Richtlinienkonfiguration, Sicherheitshinweise und Bereinigung

Die Datei `server/config/api-keys.ts` der Standardvorlage ruft `defineApiKeysConfig()` (aus `@nocobase/app-plugin-api-keys/config`) auf. Regeln mit Live-Reload-Unterstützung umfassen:

| Einstellung | Standard | Beschreibung |
| --- | --- | --- |
| `apiKeys.allowSameAsMe` | `false` | Ob das Ausstellen unbegrenzter persönlicher Schlüssel mit „gleichen Berechtigungen wie ich“ erlaubt ist (im Produktivbetrieb auf `false` belassen) |
| `apiKeys.personalMaxDays` | `0` (unbegrenzt) | Maximale Gültigkeitsdauer persönlicher Schlüssel (`1..365` Tage; sowohl `0` als auch `null` in der Konfiguration bedeuten unbegrenzt und erscheinen in APIs und Oberfläche als `null`) |
| `apiKeys.personalDefaultDays` | `90` | Standard-Gültigkeitsdauer beim Erstellen eines persönlichen Schlüssels (darf `personalMaxDays` nicht überschreiten) |
| `apiKeys.idleDisableDays` | `0` (aus) | Tage der Inaktivität bis zur automatischen Deaktivierung (`8..365` Tage; `0` oder `null` deaktiviert die Regel) |

Änderungen an Routenschaltern wie `systemApiKeyRoutes`, `keyAdministrationRoutes` und `inboxChannel` erfordern einen Neustart.

> [!WARNING]
> **Aktivieren Sie `allowSameAsMe: true` nicht leichtfertig**: API-Schlüssel authentifizieren über `x-api-key`, während CLI-`/device`-Sessions `Authorization: Bearer` nutzen. Sind unbegrenzte persönliche Schlüssel erlaubt, kann ein solcher Schlüssel `GET /api/auth/list-sessions` aufrufen, rohe Session-Tokens auslesen und sich über `Authorization: Bearer` zu einer vollständigen Anmeldesitzung hochstufen.

Serverseitiger Code kann `scopedApiKeysToken`, `systemApiKeysToken`, `memberApiKeysToken` und `idleApiKeysToken` aus `@nocobase/app-plugin-api-keys/server` auflösen. Das Deaktivieren eines Benutzers macht dessen API-Schlüssel durch die Live-Statusprüfung sofort ungültig; wenn Sie einen Benutzer über das Low-Level-`userAdministrationService.remove()` physisch löschen, rufen Sie zusätzlich `removeUserApiKeys(connection, userId, configIds)` innerhalb von `beforeUserRemovalToken` auf, um die Schlüsseldatensätze zu bereinigen.

## Benutzerverwaltung, Einladungen und Benutzer-Scopes

### Kontopflege, Einladungen und Grenzen

`@nocobase/app-plugin-users` wird in `server/plugins.ts` und `client/plugins.ts` nach Authentication, Authorization und API Keys registriert und liefert ejectbare Seiten `/settings/users`, `/settings/users/create`, `/settings/users/:userId/edit` sowie die öffentliche Seite `/invite/:token` mit.

| Funktion | HTTP-Routen und Zugriffsvoraussetzungen | Server-Einstiegspunkt |
| --- | --- | --- |
| Kontoverzeichnis und -pflege | `/api/users/*` (erfordert Authentifizierung und entsprechende `users`-Ressourcenberechtigungen; `Idempotency-Key` bei Schreibvorgängen **verpflichtend**) | `userManagementServiceToken` (`@nocobase/app-plugin-users/server/tokens`) |
| Atomares Speichern von Profil und Rollen | `PATCH /api/users/:userId` (`Idempotency-Key` erforderlich) | Aktualisiert Profil und rollenbereichsübergreifende Zuweisungen innerhalb einer Transaktion |
| Einladungen erstellen, erneut senden und widerrufen | `POST /api/users/invitations`, `POST /api/users/invitations/:invitationId/resend`, `DELETE /api/users/invitations/:invitationId` | `UserManagementService.invite(...)`, `defineUsersConfig()` (`invitations.mailer`) |
| Einladungen prüfen und annehmen | `POST /api/users/invitations/lookup` (öffentlich), `POST /api/users/invitations/accept` (`auth.optional()`) | Nimmt neue oder bestehende Benutzer per Einladungs-Token auf und weist Rollen zu |
| Eigene Rollenbereiche (Role Scopes) | `GET /api/users/options`, `PUT /api/users/:userId/roleScopes/:scope` | `userRoleScopeRegistryToken` (`assertCanAdminister`, `assertCanDelete`, `onDelete`) |
| Kontostatus-Ereignisse | Best-Effort-Benachrichtigung nach Commit | `userAccountEventsToken.subscribe(listener)` mit den Ereignistypen `'disabled' \| 'enabled' \| 'deleted'` |
| Persönliche Einstellungen | `/api/users/me/preferences/*` (`auth.required()` + `requireSignInSession()`, keine `users`-Berechtigung erforderlich) | `userPreferencesServiceToken`, `resolveUserLocale(...)` |

Drei zentrale Grenzen in der Praxis:

- **Verpflichtender `Idempotency-Key`**: Sobald `repositoryIdempotencyToken` in der Standardvorlage aktiv ist, weisen Standard-Schreib-Endpoints für Benutzer (Erstellen, Bearbeiten, Löschen, Deaktivieren, Aktivieren, Rollen ersetzen, Passwort zurücksetzen, Sessions widerrufen) Requests ohne `Idempotency-Key` mit `400 OPERATION_KEY_REQUIRED` ab. Einladungs- und Benutzereinstellungs-Endpoints benötigen diesen Header nicht.
- **Voraussetzungen zum Löschen von Konten**: Der integrierte Standard-Rollenscope `app` implementiert nur `assertCanDelete`, nicht aber `onDelete` zur Bereinigung von Geschäftstabellen. Daher liefert `DELETE /api/users/:userId?confirm=true` den Fehler `400 USER_DELETION_NOT_CONFIGURED`, solange der Rollenscope der Anwendung nicht beides implementiert. Beim Löschen durch Administratoren bleibt eine deaktivierte Tombstone-Identität erhalten, um geschäftliche Fremdschlüssel zu bewahren; die ursprüngliche E-Mail-Adresse und der Benutzername können nicht erneut vergeben werden.
- **Erneutes Senden von Einladungen und Rückgabe des Links**: Einladungs-E-Mails nutzen bevorzugt gemeinsame Anwendungs-`mailers`; beim Aufruf von `resend` erhält ausschließlich der ursprüngliche Einladende eine teilbare `inviteUrl`, und zwar nur, wenn `invitation.data` leer ist.

> [!IMPORTANT]
> **Ändern Sie niemals direkt das Schema von Tabellen, die Authentifizierungs-Plugins gehören**: Wann immer Ihre Geschäftslogik zusätzliche Mitgliederattribute benötigt (wie Personalnummer, Position oder Freigabeeinstellungen), legen Sie eine separate Geschäftstabelle an, die über `userId` verknüpft ist. Um Seiten oder Endpoint-Verhalten der Mitgliederverwaltung anzupassen, ejecten Sie die entsprechende Einheit über [Quellcode-Anpassung](../../plugins/delivery/source-customization.md).

### Demo-Konten in Beispieldaten initialisieren

Demo-Konten und direkte Rollenzuweisungen sollten innerhalb des `boot()` eines Server-Providers an `sampleDataToken` registriert werden (reguläre Seeds laufen in einem eingeschränkten Datenbankkontext und können keine vollständigen Geschäftsservices aufrufen):

```ts
// server/providers/demo-users.ts
import type { Application } from '@nocobase/app-server/application';
import { sampleDataToken } from '@nocobase/app-server/sample-data';
import { userManagementServiceToken } from '@nocobase/app-plugin-users/server/tokens';
import { ServiceProvider } from '@nocobase/service-provider';

export class DemoUsersProvider extends ServiceProvider<Application> {
  readonly name = 'demo-users';

  boot(): void {
    const container = this.app.container;

    container.resolve(sampleDataToken).register({
      name: 'sales/demo-users',
      packageName: 'my-app', // Paketname aus der package.json der Anwendung
      async run() {
        const users = container.resolve(userManagementServiceToken);
        await users.create({
          name: 'Alice Chen',
          username: 'alice',
          email: 'alice@example.com',
          password: 'demo12345',
          roleScopes: { app: ['sales-engineer'] },
        });
      },
    });
  }
}
```

### Benutzer-Scope-Picker und persönliche Einstellungen

Wenn ein Geschäftsprozess konfigurierbare Freigeber, Benachrichtigungsempfänger oder Mitwirkendenregeln benötigt, speichern Sie das Standard-JSON-Array `[{ type, params }]` direkt und nutzen Sie die User-Scope-Funktionen wieder:

- **Serverseitige Auflösung und Erweiterung**: Lösen Sie `userScopeServiceToken` aus `@nocobase/app-plugin-users/server/tokens` auf, rufen Sie `resolve()`, `validate()` oder `explain()` auf, um effektive Mitglieder-IDs zu berechnen, oder registrieren Sie in Organisations-Plugins per `register()` zusätzliche Bedingungstypen (integriert: `users` und `role`):

```ts
import { userScopeServiceToken } from '@nocobase/app-plugin-users/server/tokens';

// Einen Benutzer-Scope innerhalb eines Server-Services oder Route-Handlers auflösen
const userIds = await container
  .resolve(userScopeServiceToken)
  .resolve(record.approvers, {
    connection: transaction,
    subjectId: requesterId,
  });
```

- **Persönliche Einstellungen und Frontend-Gegenstücke**: Wenn Hintergrundjobs Benachrichtigungen oder E-Mails versenden, lesen Sie die bevorzugte Sprache des Empfängers über `resolveUserLocale(...)` aus `@nocobase/app-plugin-users/server`. Im Frontend verwenden Sie `<UserScopePicker />` aus `@nocobase/app-plugin-users/client` und `useUserPreference(key, { defaultValue })` aus `@nocobase/app-plugin-users/client/preferences`.

## Optionale und Enterprise-Authentifizierungserweiterungen

### Anmeldung und Benachrichtigungen über Arbeitsplattformen in Professional (Feishu / DingTalk / WeCom)

Die App-Templates für Professional und Enterprise bringen `@nocobase/app-plugin-feishu` (`type: 'feishu'`), `@nocobase/app-plugin-dingtalk` (`type: 'dingtalk'`) und `@nocobase/app-plugin-wecom` (`type: 'wecom'`) vorinstalliert mit. Alle drei haben `edition: "pro"` und `pluginPolicy: "preinstall-only"`. Sie legen keine Tabellen an; bis zur Registrierung zeigt `@nocobase/im-platform` ihre Aktivierungsbefehle im Menü `+` der Authentifizierungseinstellungen an.

- **Registrierung und Konfiguration**: Führen Sie `pnpm nocobase plugin register feishu`, `dingtalk` oder `wecom` aus (registriert Server- und Client-Einstieg automatisch) und starten Sie neu. Danach konfigurieren Sie die Plugins online unter **System settings › Authentication**, wo Änderungen sofort wirken, oder deklarieren sie unter `auth.authenticators.<name>` in `config.yml` und übergeben die Secrets (`appSecret` / `clientSecret` / `secret`) mit `defineAuthConfig({ env: ... })` aus Umgebungsvariablen.
- **Mehrere Apps und In-App-Anmeldung**: Jede Plattform unterstützt mehrere Authenticatoren (`multiple: true`), aber nur einer pro Plattform darf Benutzer im Client automatisch anmelden (`inApp.enabled: true` bei Feishu und WeCom, `inApp.mode: 'oauth' | 'microapp'` bei DingTalk). Bei DingTalk ist `corpId` Pflicht, wenn `signUp: 'create'` oder `inApp.mode: 'microapp'` gesetzt ist.
- **Passende Benachrichtigungskanäle**: Jedes Plugin registriert zugleich einen Benachrichtigungskanal desselben Typs (`type` von `notification.channels.<name>` ist `feishu` / `dingtalk` / `wecom`, das Feld `authenticator` nennt den Authenticator). Der Kanal verwendet dessen Zugangsdaten mit; solange ein Kanal darauf verweist, lässt sich der Authenticator nicht löschen.

### LDAP und Active Directory

Um OpenLDAP oder Active Directory anzubinden, registrieren Sie `@nocobase/app-plugin-auth-ldap`, fügen `defineLdapConfig()` in `server/config/ldap.ts` hinzu und ändern `defaults` in `server/config/auth.ts` in eine Funktion, um `ldap(runtime)` einzubinden:

```ts
// server/config/auth.ts
import { defineAuthConfig } from '@nocobase/app-plugin-authentication/server';
import { ldap } from '@nocobase/app-plugin-auth-ldap/server';

export default defineAuthConfig({
  defaults: (runtime) => ({
    authenticators: {
      username: { type: 'username', enabled: true, displayUsername: false },
      'api-key': { type: 'api-key', enabled: true },
      bearer: { type: 'bearer', enabled: true },
    },
    plugins: [ldap(runtime)],
  }),
});
```

- Übergeben Sie auf dem Client `authentication({ signInMethods: ['ldap'] })` in `client/plugins.ts` und binden Sie `useLdapSignInMethod()` sowie `useLdapLogin()` in Ihre Anmeldeseite ein.
- Unverschlüsseltes `ldap://` wird standardmäßig abgelehnt (verwenden Sie `ldaps://` oder StartTLS, sofern nicht explizit `allowInsecureTransport: true` gesetzt ist). Das Plugin stellt `authLdapServiceToken` (`testConnection`, `onBeforeSignIn`, `onSignIn`) bereit und unterstützt das Zuordnen von Verzeichnisgruppen-DNs zu Berechtigungssätzen bei der Anmeldung.

### Verifizierungscodes und Step-up-Verifizierung

Für SMS-Verifizierungscodes, Telefonnummern-Verknüpfungen (`userPhones`) und eine Step-up-Verifizierung bei sensiblen Operationen registrieren Sie `@nocobase/app-plugin-verification` nach den Plugins für Authentifizierung, API-Schlüssel und Benachrichtigungen:

- Konfigurieren Sie SMS-Kanäle und Rate Limits mit `defineVerificationConfig(...)` (kombinieren Sie dies in Multi-Instanz-Deployments mit einem gemeinsamen [Cache](cache.md) zum Zählen).
- Lösen Sie `verificationServiceToken` auf, um Geschäftsszenarien zu registrieren (`registerScene`), Codes zu prüfen (`verify`) oder den Header `X-Verification-Token` über `registerStepUpPurpose` und `consumeStepUp` zu verbrauchen.
- Das Plugin stellt vier APIs und Client-Hooks ohne fertige Vollseiten-UI oder Routen für SMS-Anmeldung / Passwort-Reset bereit; Verifizierungscodes werden stets über `sendTransient()` versendet und niemals in der Datenbank persistiert.

### Enterprise-Plattform-SSO und Identity Provider

In Enterprise-Multi-App-Deployments kann die Hauptanwendung `@nocobase/app-plugin-identity-provider` (`defineSsoConfig`, `identityAuthPlugins`) als internen OIDC-Identity-Provider aktivieren, während Kindanwendungen `@nocobase/app-plugin-platform-sso` (`platformAuthOptions`, `signInMethodsToken.hideProvider`) aktivieren, um Plattform-Single-Sign-on sauber entgegenzunehmen. Diese regeln die einheitliche Anmeldung zwischen Haupt- und Kindanwendungen und sind unabhängig vom generischen deklarativen `oidc`-Authenticator für externe IdPs.

## Weiterführende Dokumentation

- Seiten- und Aktionsberechtigungen, vierschichtige Datenregeln und Routen-Guards: [Autorisierung](authorization.md)
- Eigene API-Routen, Anfragevalidierung, idempotente Schreibvorgänge und OpenAPI: [Routen](routes.md)
- Frontend-Session-Hooks, Headless-Login-Aktionen und Client-Routen-Guards: [Authentifizierung und Autorisierung](../client/auth.md)
- Authentifizierungs- oder Benutzerverwaltungsseiten und Routen per Eject anpassen: [Quellcode-Anpassung](../../plugins/delivery/source-customization.md)
- Verwaltung von Anmeldemethoden, API-Schlüsseln und Benutzerkonten in der Oberfläche: [Handbuch › Authentifizierung](../../../manual/foundation/authentication.md), [Handbuch › Benutzer](../../../manual/foundation/users.md)
