---
title: Authentification et autorisation
metaDescription: "Consultez l'état de session, les hooks de capacités d'authentification et les actions headless dans le client NocoBase 3, déclarez des gardes de route avec pageAccess et actionAccess, contrôlez la visibilité de l'interface avec useCan et étendez les éditeurs de rôles et de clés API."
---

L'authentification et l'autorisation côté client sont fournies par `@nocobase/app-plugin-authentication/client` et `@nocobase/app-plugin-authorization/client`. Les gardes frontend et les contrôles conditionnels améliorent l'expérience utilisateur et filtrent les menus, mais chaque lecture et chaque mutation de données doit impérativement être appliquée de manière indépendante côté serveur : voir [Authentification côté serveur](../server/authentication.md) et [Autorisation côté serveur](../server/authorization.md).

## État de session, capacités et hooks d'authentification headless

### useAuthentication, signedOut et identité de session

Consultez l'état de session et déclenchez la déconnexion à l'aide des hooks de `@nocobase/app-plugin-authentication/client` :

```tsx
import {
  useAuthentication,
  useAuthenticationClient,
  useSessionIdentity,
} from '@nocobase/app-plugin-authentication/client';

export function AccountMenuFooter() {
  const { session, isPending, refresh, signedOut } = useAuthentication();
  const authClient = useAuthenticationClient();
  // Retourne "${userId}:${sessionId}" ou null (une clé textuelle, et non un objet)
  const sessionKey = useSessionIdentity();

  const handleSignOut = async () => {
    await authClient.signOut();
    // Appelez toujours signedOut() après confirmation de la déconnexion, jamais refresh()
    signedOut();
  };

  if (isPending || !session) return null;
  return (
    <button type="button" data-session={sessionKey ?? ''} onClick={handleSignOut}>
      Se déconnecter ({session.user.name})
    </button>
  );
}
```

Trois comportements essentiels à connaître :

1. **`signedOut()` contre `refresh()`** : `refresh()` n'efface `session` qu'en cas de `401` ou de `data: null`. Sur une erreur `5xx`, `429` ou une panne réseau, `refresh()` **conserve la `session` existante** et lève `SessionReadError`. Après une déconnexion confirmée, appelez toujours `signedOut()`.
2. **`useSessionIdentity()` retourne une chaîne composite** : au format `${session.user.id}:${session.session.id}` ou `null`, pensée comme clé de cache ou `key` React, et non comme objet structuré.
3. **`adoptSession(token)`** : adopte un token de session en attente (associé à `pendingSessionToken`) lors de parcours de connexion en plusieurs étapes ou d'approbation d'appareil.

### Disponibilité de l'inscription, capacité de réinitialisation de mot de passe et hooks d'action

Les hooks d'action sont exportés à la fois par `@nocobase/app-plugin-authentication/client` et par `@nocobase/app-plugin-authentication/client/actions` :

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

const passwordSignInAvailable = usePasswordSignInAvailable(); // booléen, suit l'interrupteur en ligne
const signUpAvailable = useSignUpAvailable(); // booléen issu de config.public
const resetCapability = usePasswordResetCapability(); // objet de requête, et NON un booléen !
const canResetPassword = resetCapability.data?.passwordResetAvailable === true;

const login = usePasswordLogin(); // oriente '@' vers signIn.email, sinon signIn.username
const resolveAuthError = useAuthenticationErrorResolver();
```

- **Ne traitez pas `usePasswordResetCapability()` comme un booléen** : il interroge `GET authentication/capabilities` (cache `WeakMap` de 60 secondes par `ApiClient`) et retourne `{ data?: { passwordResetAvailable: boolean }, isPending, isError, refetch }`. Vérifiez toujours `resetCapability.data?.passwordResetAvailable === true`.
- Lorsque la connexion par mot de passe est désactivée en ligne, `usePasswordSignInAvailable()` renvoie `false` ; une page de connexion personnalisée doit alors masquer le formulaire de mot de passe. L'état de la vérification à deux facteurs intégrée se lit avec `useTwoFactorChallenge()`. Parmi les autres hooks d'action disponibles figurent `usePasswordRegistration()`, `usePasswordResetRequest()` et `usePasswordReset()`.

### Méthodes de connexion dynamiques, authentificateurs et extensions de plugins

La page de connexion par défaut (`client/pages/auth/login.tsx`) utilise `useAuthenticatorSignInMethods()` et `useAuthenticatorSignInButtons()` pour récupérer les authentificateurs actifs sur le serveur (`GET authentication/signIn`), afficher sous forme de toast les erreurs de callback OAuth `?error=...` et déclencher le SSO intégré (`inApp.match()` / `inApp.signIn()`).

- **Quand passer `authentication({ signInButtons, signInMethods })`** : omettez ces deux options lorsque vous utilisez les hooks de connexion dynamiques afin que les authentificateurs activés dans les Paramètres système apparaissent automatiquement. Ne les renseignez que si votre application fige une liste statique sur sa page de connexion.
- **Enregistrer des authentificateurs personnalisés, des emplacements réservés et des plugins client Better Auth** : les plugins enregistrent leurs types d'authentificateurs dans `clientAuthenticatorTypesToken` durant `boot()` (`clientPlugin`, `signInForm`, `onSignInClick`, `inApp`, `accountSecurityPanel`, `settingsForm`) et augmentent le typage de `AuthClient`. Pour les plugins préinstallés mais non enregistrés par défaut, comme les passkeys et les plugins Professional pour plateformes de travail, `authenticatorPlaceholdersToken` permet de proposer une commande d'activation d'une ligne à copier dans le menu `+` de **System settings › Authentication** ; une fois le plugin serveur enregistré, le formulaire complet la remplace :

```ts
declare module '@nocobase/app-plugin-authentication/client' {
  interface AuthClientPluginRegistry {
    customSso: ReturnType<typeof customSsoClientPlugin>;
  }
}
```

`<AuthenticatorSecurityPanels />` affiche les panneaux de liaison d'authentificateurs sur la page Compte et sécurité, tandis que `AuthenticationGuard`, `RequiredAuthentication` et `GuestAuthentication` gèrent l'aller-retour de navigation `/login?redirect=<encodedPath>`.

## Gardes de route frontend et permissions de pages

### Six catégories de routes et chemins réservés

`pageAccess` et `actionAccess` sont exportés par **`@nocobase/app-client/plugins`** (et non par la racine `@nocobase/app-client`). `definePortalRoutes` provient du plugin Enterprise **`@nocobase/app-plugin-multi-portal/client/routes`**.

| Catégorie de route | Utilitaire | `auth` | `authz` recommandé |
| --- | --- | --- | --- |
| Pages invité (connexion, inscription, réinitialisation) | `defineAppRoutes` | `'guest'` (obligatoire pour les chemins réservés) | Omettre (`'skip'` par défaut) |
| Pages publiques / semi-publiques (ex. `/device`) | `defineAppRoutes` | `'optional'` | Omettre (`'skip'` par défaut) |
| Pages de l'espace de travail principal | `defineAppRoutes` | `'required'` | `pageAccess('orders')` |
| Pages des paramètres système | `defineSystemSettingsRoutes` | `'required'` | `pageAccess('settings.orders')` |
| Pages des paramètres personnels (`/me/*`) | `definePersonalSettingsRoutes` | `'required'` | Omettre (`'skip'` par défaut) |
| Pages de portail (Enterprise) | `definePortalRoutes` | Fixé à `'required'` (imposé par la racine du portail ; omis sur les pages enfants) | Règles de permissions du portail (`pageAccess('<key>')`, `actionAccess(...)` ou `'skip'`) |

La validation au démarrage impose trois règles : les chemins réservés `/login`, `/register`, `/forgot-password` et `/reset-password` exigent `auth: 'guest'` ; les routes enfants ne peuvent pas modifier l'`auth` hérité ; et l'ancien champ supprimé `access` lève immédiatement une erreur.

### Sous-routes d'action, tableaux OU et valeurs par défaut de repli

- Utilisez `actionAccess('orders', 'create')` sur les boîtes de dialogue, tiroirs ou pages enfants d'action, ou passez un tableau non vide `[actionAccess('orders', 'update'), actionAccess('orders', 'approve')]` pour une correspondance logique OU.
- Lorsqu'elle est omise, une route enfant hérite de la règle `authz` de son plus proche ancêtre. Sur les routes de premier niveau avec `auth: 'required'`, omettre `authz` applique `'unrestricted'` par défaut (avec un avertissement en développement) dans `defineAppRoutes` et `defineSystemSettingsRoutes`, mais applique **`'skip'`** par défaut dans `definePersonalSettingsRoutes`.

### Réinitialisation du cache de session et invalidation des permissions en temps réel

- **Ordre topologique et réinitialisation des requêtes** : `AuthorizationProvider` déclare `after: ['@nocobase/app-plugin-authentication:authentication']`. Dès que `sessionKey` change, il appelle `authz.resetSession()` et remonte `<Fragment key={sessionKey}>`, réinitialisant ainsi le cache TanStack Query du `RoutesQueryClientProvider` le plus interne afin qu'aucune donnée ne fuite entre comptes.
- **Invalidation en temps réel avec préservation des brouillons** : `AuthorizationServiceProvider` s'abonne via [Abonnements temps réel](realtime.md) aux topics `authorization:permissions-changed` et `authorization:permissions-changed:global`. Durant une revérification en direct, `ClientRoute` masque la page montée dans `<Activity mode="hidden">` de React 19 afin que les brouillons de formulaires non enregistrés survivent si l'accès demeure autorisé, et ne démonte vers la vue d'accès refusé que lorsque l'accès est révoqué.

## Visibilité des boutons et capacités au niveau des lignes

### Utiliser useCan, useRolePermission et AuthorizationClient

Utilisez les hooks de `@nocobase/app-plugin-authorization/client` pour conditionner l'affichage des contrôles interactifs :

```tsx
import { actionAccess } from '@nocobase/app-client/plugins';
import {
  useAuthorizationClient,
  useCan,
  useRolePermission,
} from '@nocobase/app-plugin-authorization/client';

export function OrderToolbar({ orderId }: { orderId: string }) {
  // Fail-closed : can vaut false pendant le chargement ou en cas d'erreur ; prend en charge { enabled } et retry()
  const { can: canApprove, isPending } = useCan(
    actionAccess('orders', 'approve'),
    { enabled: Boolean(orderId) },
  );
  const { can: canEditRoles } = useRolePermission('edit');
  const authzClient = useAuthorizationClient();

  if (isPending) return null;
  return (
    <div>
      {canApprove && <button type="button">Approuver</button>}
      {canEditRoles && (
        <button type="button" onClick={() => void authzClient.invalidate()}>
          Actualiser les permissions
        </button>
      )}
    </div>
  );
}
```

- `useCan(check, { enabled? })` compare `check` à l'aide de `JSON.stringify`, reste sécurisé par défaut (fail-closed) et retourne `{ can, isPending, error, retry }`.
- `useAuthorizationRevision()` suit les révisions de l'instantané de permissions ; les services hors React résolvent `authorizationClientToken` (`can`, `snapshot`, `revision`, `invalidate`, `onInvalidated`).

### Combiner avec les capacités par ligne calculées côté serveur

`useCan()` vérifie uniquement les droits généraux de page ou d'action, jamais la propriété d'un enregistrement, les règles de partage ni les contraintes de machine à états. Pilotez les boutons par ligne à partir d'indicateurs de capacité renvoyés par le serveur (tels que `record.permissions?.canEdit` ou `availableTransitions` d'un cycle de vie) croisés avec `useCan()`.

## Étendre les éditeurs de rôles et de clés API

### Correspondance des titres de pages et ordre du menu des paramètres

- **Format et portée de `pageTitles`** : `authorization({ pageTitles })` dans `client/plugins.ts` (adossé à `client/pages/settings/page-permission-titles.ts`) accepte un `Readonly<Record<string, string>>` qui associe des **`name` de routes applicatives** (`route.source === 'application'` uniquement, jamais des routes de plugins) à des **clés de traduction i18n de l'application** (et non des objets `{ en-US, zh-CN }`).
- **Ordre des menus et chargement différé de `loadSettingsMenuSlots()`** : `client/pages/settings/permission-catalog.ts` aligne les sections de l'éditeur sur la barre latérale via `permissionSettingsMenu(resolveSettingsMenu(...))`. Les éditeurs personnalisés ayant besoin des emplacements de menu doivent charger paresseusement **`loadSettingsMenuSlots()`** depuis `@nocobase/app-plugin-authorization/client/settings` : `useSettingsMenuSlots` n'est pas exporté directement.
- `client/pages/settings/permission-workspace.ts` est marqué `@deprecated` car `authz.resources.define` côté serveur pilote désormais directement l'éditeur de rôles.

### Étendre les onglets de rôle, les règles de données et les sujets de vérification

`authorizationSettingsToken` (`@nocobase/app-plugin-authorization/client/settings`) expose quatre registres :

| Registre | Rôle |
| --- | --- |
| `pageTabs` | Onglets de permissions de premier niveau (`roles`, `dataRules`, `permissionCheck`) |
| `ruleTabs` | Onglets des règles de données (accès par défaut, règles de restriction, règles de partage) |
| `roleTabs` | Onglets personnalisés au sein des éditeurs de rôles et de clés API |
| `checkSubjects` | Sélecteurs de sujet dans la Vérification des permissions (utilisateurs, clés API système, clés API personnelles) |

**Champs obligatoires pour les `roleTabs` ciblant `'apiKey'`** : lorsque vous enregistrez un onglet avec `targets: ['role', 'apiKey']`, vous **devez fournir un `resourceTypes` ou un `surfaces` non vide** (plus un `ownsResource` optionnel) ; sinon `tabsFor(tabs, 'apiKey')` masque silencieusement l'onglet dans l'éditeur de clés API. Les composants d'onglet reçoivent `AuthorizationRoleTabProps` (`value`, `onChange`, `ceiling`, `lapsed`, `unrestricted`, `onSummary`, `onRisky`).

### Intégrer le plugin client des clés API

Le plugin préinstallé `@nocobase/app-plugin-api-keys/client` s'enregistre automatiquement via `ApiKeysServiceProvider` :

- Ajoute `'api-key'` (`apiKeyClient()`) à `clientAuthenticatorTypesToken`, ce qui active `authClient.apiKey.*`.
- Ajoute `'systemKey'` et `'personalKey'` à `authorizationSettingsToken.checkSubjects` pour la simulation dans la Vérification des permissions.
- Monte `/me/api-keys` et `/settings/api-keys` (`pageAccess('settings.apiKeys')` ; la création utilise `actionAccess('apiKeys', 'manage')`) et exporte `API_KEY_ROUTES` ainsi que les utilitaires d'expiration.

## Documentation associée

- Gardes d’authentification, authentificateurs, clés API et utilisateurs côté serveur : [Authentification](../server/authentication.md)
- Déclarations de permissions, gardes de routes et règles de données côté serveur : [Autorisation](../server/authorization.md)
- Configurer `auth` et `authz` sur les routes de pages et onglets de paramètres : [Pages et menus](pages-and-menus.md)
- Gérer uniformément les réponses `401` / `403` et les erreurs client API : [Requêtes API](api-requests.md)
