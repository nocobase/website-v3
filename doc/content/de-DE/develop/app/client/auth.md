---
title: Authentifizierung und Autorisierung
metaDescription: "Lesen Sie Sitzungszustand, Auth-Fähigkeits-Hooks und Headless-Aktionen im NocoBase-3-Client, deklarieren Sie Routen-Guards mit pageAccess und actionAccess, steuern Sie UI-Sichtbarkeit mit useCan und erweitern Sie Rollen- und API-Schlüssel-Editoren."
---

Clientseitige Authentifizierung und Autorisierung werden von `@nocobase/app-plugin-authentication/client` und `@nocobase/app-plugin-authorization/client` bereitgestellt. Frontend-Guards und bedingte Steuerelemente verbessern die Benutzerführung und blenden unzulässige Menüpunkte aus, während jeder Lese- und Schreibzugriff auf Daten weiterhin unabhängig auf dem Server durchgesetzt werden muss – siehe [Server-Authentifizierung](../server/authentication.md) und [Server-Autorisierung](../server/authorization.md).

## Sitzungszustand, Fähigkeiten und Headless-Auth-Hooks

### useAuthentication, signedOut und Sitzungsidentität

Lesen Sie den Sitzungszustand aus und lösen Sie Abmeldungen über Hooks aus `@nocobase/app-plugin-authentication/client` aus:

```tsx
import {
  useAuthentication,
  useAuthenticationClient,
  useSessionIdentity,
} from '@nocobase/app-plugin-authentication/client';

export function AccountMenuFooter() {
  const { session, isPending, refresh, signedOut } = useAuthentication();
  const authClient = useAuthenticationClient();
  // Liefert "${userId}:${sessionId}" oder null (einen String-Schlüssel, kein Objekt)
  const sessionKey = useSessionIdentity();

  const handleSignOut = async () => {
    await authClient.signOut();
    // Nach bestätigter Abmeldung immer signedOut() aufrufen – niemals refresh()
    signedOut();
  };

  if (isPending || !session) return null;
  return (
    <button type="button" data-session={sessionKey ?? ''} onClick={handleSignOut}>
      Abmelden ({session.user.name})
    </button>
  );
}
```

Drei entscheidende Verhaltensweisen:

1. **`signedOut()` vs. `refresh()`**: `refresh()` löscht `session` nur bei `401` oder `data: null`. Bei `5xx`, `429` oder Netzwerkfehlern **behält `refresh()` die bestehende `session` bei** und wirft `SessionReadError`. Rufen Sie nach einer bestätigten Abmeldung daher immer `signedOut()` auf.
2. **`useSessionIdentity()` liefert einen zusammengesetzten String**: Im Format `${session.user.id}:${session.session.id}` oder `null`, geeignet als Cache- oder React-`key`, nicht als strukturiertes Objekt.
3. **`adoptSession(token)`**: Übernimmt ein ausstehendes Sitzungs-Token (zusammen mit `pendingSessionToken`) in mehrstufigen Anmelde- oder Gerätefreigabe-Abläufen.

### Registrierungsverfügbarkeit, Passwort-Reset-Fähigkeit und Aktions-Hooks

Aktions-Hooks werden sowohl aus `@nocobase/app-plugin-authentication/client` als auch aus `@nocobase/app-plugin-authentication/client/actions` exportiert:

```tsx
import {
  usePasswordResetCapability,
  usePasswordSignInAvailable,
  useSignUpAvailable,
} from '@nocobase/app-plugin-authentication/client';
import {
  useAuthenticationErrorResolver,
  usePasswordLogin,
} from '@nocobase/app-plugin-authentication/client/actions';

const passwordSignInAvailable = usePasswordSignInAvailable(); // Boolean, folgt dem Online-Schalter
const signUpAvailable = useSignUpAvailable(); // Boolean aus config.public
const resetCapability = usePasswordResetCapability(); // Query-Objekt, KEIN Boolean!
const canResetPassword = resetCapability.data?.passwordResetAvailable === true;

const login = usePasswordLogin(); // leitet '@' an signIn.email, sonst an signIn.username weiter
const resolveAuthError = useAuthenticationErrorResolver();
```

- **Behandeln Sie `usePasswordResetCapability()` nicht als Boolean**: Der Hook fragt `GET authentication/capabilities` ab (60-Sekunden-WeakMap-Cache pro `ApiClient`) und gibt `{ data?: { passwordResetAvailable: boolean }, isPending, isError, refetch }` zurück. Prüfen Sie immer `resetCapability.data?.passwordResetAvailable === true`.
- Ist die Passwort-Anmeldung online ausgeschaltet, gibt `usePasswordSignInAvailable()` `false` zurück; eigene Anmeldeseiten sollten das Passwortformular dann ausblenden. Den Status der integrierten Zwei-Faktor-Abfrage lesen Sie mit `useTwoFactorChallenge()`. Weitere Aktions-Hooks sind `usePasswordRegistration()`, `usePasswordResetRequest()` und `usePasswordReset()`.

### Dynamische Anmeldemethoden, Authentifikatoren und Plugin-Erweiterungen

Die Standard-Anmeldeseite (`client/pages/auth/login.tsx`) ruft über `useAuthenticatorSignInMethods()` und `useAuthenticatorSignInButtons()` die aktiven Server-Authentifikatoren ab (`GET authentication/signIn`), zeigt OAuth-Callback-Fehler aus `?error=...` als Toast an und stößt In-App-SSO an (`inApp.match()` / `inApp.signIn()`).

- **Wann `authentication({ signInButtons, signInMethods })` übergeben werden sollte**: Lassen Sie beide Parameter weg, wenn Sie die dynamischen Login-Hooks verwenden, damit in den Systemeinstellungen aktivierte Authentifikatoren automatisch erscheinen. Übergeben Sie sie nur, wenn eine Anwendung eine fest kodierte Liste auf der Anmeldeseite führt.
- **Eigene Authentifikatoren, Platzhalter und Better-Auth-Client-Plugins registrieren**: Plugins registrieren ihre Authentifikator-Typen während `boot()` in `clientAuthenticatorTypesToken` (`clientPlugin`, `signInForm`, `onSignInClick`, `inApp`, `accountSecurityPanel`, `settingsForm`) und erweitern die Typisierung von `AuthClient`. Für Plugins, die vorinstalliert, aber standardmäßig nicht registriert sind (etwa Passkeys und die Professional-Plugins für Arbeitsplattformen), kann `authenticatorPlaceholdersToken` im Menü `+` unter **System settings › Authentication** einen einzeiligen Aktivierungsbefehl zum Kopieren anbieten; nach der Registrierung des Server-Plugins erscheint stattdessen das vollständige Formular:

```ts
declare module '@nocobase/app-plugin-authentication/client' {
  interface AuthClientPluginRegistry {
    customSso: ReturnType<typeof customSsoClientPlugin>;
  }
}
```

`<AuthenticatorSecurityPanels />` rendert Verknüpfungs-Panels der Authentifikatoren unter **Konto & Sicherheit**, während `AuthenticationGuard`, `RequiredAuthentication` und `GuestAuthentication` die Weiterleitung über `/login?redirect=<encodedPath>` und die anschließende Rückkehr steuern.

## Frontend-Routen-Guards und Seitenberechtigungen

### Sechs Routenkategorien und reservierte Pfade

`pageAccess` und `actionAccess` werden aus **`@nocobase/app-client/plugins`** exportiert (nicht aus dem Root-Export `@nocobase/app-client`). `definePortalRoutes` stammt aus dem Enterprise-Plugin **`@nocobase/app-plugin-multi-portal/client/routes`**.

| Routenkategorie | Hilfsfunktion | `auth` | Empfohlenes `authz` |
| --- | --- | --- | --- |
| Gästeseiten (Anmeldung, Registrierung, Passwort-Reset) | `defineAppRoutes` | `'guest'` (für reservierte Pfade vorgeschrieben) | Weglassen (Standard `'skip'`) |
| Öffentliche / halböffentliche Seiten (z. B. `/device`) | `defineAppRoutes` | `'optional'` | Weglassen (Standard `'skip'`) |
| Seiten des Hauptarbeitsbereichs | `defineAppRoutes` | `'required'` | `pageAccess('orders')` |
| Seiten der Systemeinstellungen | `defineSystemSettingsRoutes` | `'required'` | `pageAccess('settings.orders')` |
| Seiten der persönlichen Einstellungen (`/me/*`) | `definePersonalSettingsRoutes` | `'required'` | Weglassen (Standard `'skip'`) |
| Portalseiten (Enterprise) | `definePortalRoutes` | Fest `'required'` (durch Portal-Root erzwungen; auf Unterseiten weggelassen) | Portal-Berechtigungsregeln (`pageAccess('<key>')`, `actionAccess(...)` oder `'skip'`) |

Die Startvalidierung erzwingt drei Regeln: Die reservierten Pfade `/login`, `/register`, `/forgot-password` und `/reset-password` erfordern `auth: 'guest'`; Unterrouten können ein geerbtes `auth` nicht ändern; und das entfernte Feld `access` löst sofort einen Fehler aus.

### Aktions-Unterrouten, ODER-Arrays und Fallback-Standards

- Verwenden Sie `actionAccess('orders', 'create')` für Aktions-Dialoge, Drawer oder Unterseiten oder übergeben Sie ein nicht-leeres Array `[actionAccess('orders', 'update'), actionAccess('orders', 'approve')]` für eine ODER-Prüfung.
- Unterrouten erben das `authz` des nächsten übergeordneten Knotens, wenn es weggelassen wird. Bei Top-Level-Routen mit `auth: 'required'` gilt ohne `authz` standardmäßig `'unrestricted'` (mit einer Entwicklerwarnung) in `defineAppRoutes` und `defineSystemSettingsRoutes`, in `definePersonalSettingsRoutes` jedoch **`'skip'`**.

### Zurücksetzen des Sitzungs-Caches und Echtzeit-Berechtigungsinvalidierung

- **Topologische Reihenfolge und Query-Reset**: `AuthorizationProvider` deklariert `after: ['@nocobase/app-plugin-authentication:authentication']`. Sobald sich `sessionKey` ändert, ruft er `authz.resetSession()` auf und mountet `<Fragment key={sessionKey}>` neu, wodurch der innerste TanStack-Query-Cache in `RoutesQueryClientProvider` zurückgesetzt wird und keine kontofremden Daten durchsickern können.
- **Echtzeit-Invalidierung mit Entwurfserhalt**: `AuthorizationServiceProvider` abonniert über [Echtzeit-Abonnements](realtime.md) die Topics `authorization:permissions-changed` und `authorization:permissions-changed:global`. Während einer Live-Nachprüfung verbirgt `ClientRoute` die gemountete Seite in React 19 `<Activity mode="hidden">`, sodass ungespeicherte Formularentwürfe erhalten bleiben, falls der Zugriff weiterhin zulässig ist, und baut die Seite nur bei entzogenem Zugriff zugunsten der Zugriffsverweigerungs-Ansicht ab.

## Schaltflächen-Sichtbarkeit und zeilenbezogene Fähigkeiten

### useCan, useRolePermission und AuthorizationClient verwenden

Verwenden Sie Hooks aus `@nocobase/app-plugin-authorization/client`, um interaktive Steuerelemente abzusichern:

```tsx
import { actionAccess } from '@nocobase/app-client/plugins';
import {
  useAuthorizationClient,
  useCan,
  useRolePermission,
} from '@nocobase/app-plugin-authorization/client';

export function OrderToolbar({ orderId }: { orderId: string }) {
  // Fail-closed: can ist false, solange die Prüfung läuft oder fehlgeschlagen ist; unterstützt { enabled } und retry()
  const { can: canApprove, isPending } = useCan(
    actionAccess('orders', 'approve'),
    { enabled: Boolean(orderId) },
  );
  const { can: canEditRoles } = useRolePermission('edit');
  const authzClient = useAuthorizationClient();

  if (isPending) return null;
  return (
    <div>
      {canApprove && <button type="button">Freigeben</button>}
      {canEditRoles && (
        <button type="button" onClick={() => void authzClient.invalidate()}>
          Berechtigungen aktualisieren
        </button>
      )}
    </div>
  );
}
```

- `useCan(check, { enabled? })` vergleicht `check` per `JSON.stringify`, arbeitet nach dem Fail-Closed-Prinzip und liefert `{ can, isPending, error, retry }`.
- `useAuthorizationRevision()` verfolgt Snapshot-Revisionen; Services außerhalb von React lösen `authorizationClientToken` (`can`, `snapshot`, `revision`, `invalidate`, `onInvalidated`) auf.

### Serverseitig berechnete zeilenbezogene Fähigkeiten kombinieren

`useCan()` prüft ausschließlich grobe Seiten- oder Aktionsfreigaben, niemals Datensatz-Eigentümerschaft, Freigaberegeln oder State-Machine-Beschränkungen. Steuern Sie zeilenbezogene Schaltflächen über vom Server gelieferte Fähigkeits-Flags (etwa `record.permissions?.canEdit` oder `availableTransitions` eines Lebenszyklus), geschnitten mit `useCan()`.

## Rollen- und API-Schlüssel-Editoren erweitern

### Seitentitel-Zuordnung und Reihenfolge des Einstellungsmenüs

- **Format und Geltungsbereich von `pageTitles`**: `authorization({ pageTitles })` in `client/plugins.ts` (gespeist aus `client/pages/settings/page-permission-titles.ts`) erwartet `Readonly<Record<string, string>>` und ordnet **`name`-Werte von Anwendungsrouten** (nur `route.source === 'application'` – niemals Plugin-Routen) den **i18n-Übersetzungsschlüsseln der Anwendung** zu (keinen `{ en-US, zh-CN }`-Objekten).
- **Menüreihenfolge und verzögertes `loadSettingsMenuSlots()`**: `client/pages/settings/permission-catalog.ts` richtet die Editor-Abschnitte über `permissionSettingsMenu(resolveSettingsMenu(...))` an der Seitenleiste aus. Eigene Editoren, die Menü-Slots benötigen, müssen **`loadSettingsMenuSlots()`** aus `@nocobase/app-plugin-authorization/client/settings` verzögert laden – `useSettingsMenuSlots` wird nicht direkt exportiert.
- `client/pages/settings/permission-workspace.ts` ist als `@deprecated` markiert, da serverseitiges `authz.resources.define` den Rolleneditor jetzt direkt steuert.

### Rollen-Tabs, Datenregeln und Prüfsubjekte erweitern

`authorizationSettingsToken` (`@nocobase/app-plugin-authorization/client/settings`) stellt vier Registries bereit:

| Registry | Zweck |
| --- | --- |
| `pageTabs` | Haupt-Tabs der Berechtigungsverwaltung (`roles`, `dataRules`, `permissionCheck`) |
| `ruleTabs` | Tabs für Datenregeln (Standardzugriff, Einschränkungsregeln, Freigaberegeln) |
| `roleTabs` | Benutzerdefinierte Tabs im Rollen- und API-Schlüssel-Editor |
| `checkSubjects` | Subjektauswahl in der Berechtigungsprüfung (Benutzer, System-API-Schlüssel, persönliche API-Schlüssel) |

**Pflichtfelder für `roleTabs` mit Ziel `'apiKey'`**: Wenn Sie einen Tab mit `targets: ['role', 'apiKey']` registrieren, **müssen Sie ein nicht-leeres `resourceTypes` oder `surfaces`** (sowie optional `ownsResource`) angeben; andernfalls blendet `tabsFor(tabs, 'apiKey')` den Tab im API-Schlüssel-Editor stillschweigend aus. Tab-Komponenten erhalten `AuthorizationRoleTabProps` (`value`, `onChange`, `ceiling`, `lapsed`, `unrestricted`, `onSummary`, `onRisky`).

### Das Client-Plugin für API-Schlüssel integrieren

Das vorinstallierte Plugin `@nocobase/app-plugin-api-keys/client` registriert sich automatisch über `ApiKeysServiceProvider`:

- Fügt `'api-key'` (`apiKeyClient()`) zu `clientAuthenticatorTypesToken` hinzu und aktiviert damit `authClient.apiKey.*`.
- Fügt `'systemKey'` und `'personalKey'` zu `authorizationSettingsToken.checkSubjects` für Simulationen in der Berechtigungsprüfung hinzu.
- Bindet `/me/api-keys` und `/settings/api-keys` ein (`pageAccess('settings.apiKeys')`; das Erstellen nutzt `actionAccess('apiKeys', 'manage')`) und exportiert `API_KEY_ROUTES` sowie Ablauf-Hilfsfunktionen.

## Weiterführende Dokumentation

- Serverseitige Authentifizierungs-Guards, Authentikatoren, API-Schlüssel und Benutzer: [Authentifizierung](../server/authentication.md)
- Serverseitige Berechtigungsdeklarationen, Routen-Guards und Zeilenregeln: [Autorisierung](../server/authorization.md)
- `auth`- und `authz`-Optionen an Seitenrouten und Einstellungs-Tabs binden: [Seiten und Menüs](pages-and-menus.md)
- `401`- / `403`-Antworten und API-Client-Fehler einheitlich behandeln: [API-Anfragen](api-requests.md)
