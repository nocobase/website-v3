---
title: Authentification
metaDescription: "Intégrez des gardes d'authentification à quatre niveaux, des auth.authenticators déclaratifs rechargeables à chaud (incluant la 2FA intégrée, le plugin de passkeys et les plugins Professional pour Feishu, DingTalk et WeCom), des clés API et comptes de service, la gestion des utilisateurs et le sélecteur de périmètre utilisateur, ainsi que LDAP, les codes de vérification et le SSO de plateforme Enterprise dans NocoBase 3."
---

Le modèle par défaut de NocoBase 3 répartit l'authentification, les clés API et la gestion des membres en trois plugins principaux préinstallés et activés qui répondent aux questions « qui effectue la requête » et « quel identifiant utilise-t-il ». Après la connexion, l'entrée sur les pages, les actions et les frontières de données par ligne sont gérées par [Autorisation](authorization.md).

> [!TIP]
> Pour les procédures administrateur dans l'interface permettant de configurer les méthodes d'authentification et de gérer les membres, consultez [Authentification](../../../manual/foundation/authentication.md) et [Utilisateurs](../../../manual/foundation/users.md). Pour lire les sessions, appeler les hooks d'action de connexion et configurer les gardes de routes client sur le frontend, consultez [Authentification et autorisation](../client/auth.md).

## Plugins principaux et frontières de responsabilité

| Plugin préinstallé | Responsabilités du plugin | Responsabilités de l'application |
| --- | --- | --- |
| `@nocobase/app-plugin-authentication` | Moteur Better Auth ; migrations `user`, `session`, `account`, `verification`, `deviceCode` et `twoFactor` ; `/api/auth/*` et `/api/authentication/*` ; pages éjectables `/settings/authentication` et `/me/security` ; hooks client de session et de connexion | `server/config/auth.ts`, `client/config/auth.ts`, pages invitées (`/login`, `/register`, `/forgot-password`, `/reset-password`, `/device`), `secrets.keys` et migrations des plugins Better Auth additionnels |
| `@nocobase/app-plugin-api-keys` | Migration de la table `apikey`, endpoints de clés API personnelles et système, `/settings/api-keys` et panneau des clés personnelles, `requireSignInSession()` et tokens de services de clés | `server/config/api-keys.ts`, réglage des politiques d'expiration et de désactivation pour inactivité, et nettoyage des clés associées lors de la suppression physique d'utilisateurs |
| `@nocobase/app-plugin-users` | `/api/users/*`, `/api/users/invitations/*`, `/api/users/me/preferences/*`, `/api/users/scopes/*`, pages éjectables `/settings/users` et `/invite/:token`, et portée de rôle `app` par défaut | `server/config/users.ts`, `UserRoleScope` personnalisée (y compris le nettoyage à la suppression), tables de profils métier liées par `userId` et comptes de démonstration |

## Protéger les routes et lire les sessions

### Gardes d'authentification à quatre niveaux

Monter une route sous `/api` n'authentifie pas automatiquement les requêtes, et les gardes de routes frontend servent uniquement à l'ergonomie de navigation. Chaque endpoint serveur protégé doit monter explicitement le niveau de middleware d'authentification approprié :

| Combinaison de gardes | Types d'identifiants autorisés | Code de rejet et cas d'usage |
| --- | --- | --- |
| `auth.required({ scopedKeys: true })` | Cookie navigateur, Bearer CLI, clés API à portée limitée/système autorisées, `runToken` d'agent | API métier standard ; omettre `scopedKeys` renvoie `403 SCOPED_KEY_FORBIDDEN` |
| `auth.required()` | Cookie navigateur, Bearer CLI, clé personnelle sans portée limitée (uniquement si `allowSameAsMe` est activé) | Rejette toutes les clés à portée limitée, toutes les clés de compte de service et le `runToken` d'agent (`403 SCOPED_KEY_FORBIDDEN`) |
| `auth.required()` + `requireSignInSession()` (`@nocobase/app-plugin-api-keys/server`) | Cookie navigateur, Bearer CLI | Rejette toutes les clés API (y compris les clés personnelles sans portée limitée, en renvoyant `403 API_KEY_SESSION_FORBIDDEN`) ; adapté aux endpoints de préférences personnelles et de paramètres de sécurité |
| `auth.required()` + `requireBrowserSession(auth)` (`@nocobase/app-plugin-authentication/server/route-kit`) | Sessions par cookie navigateur uniquement | Rejette les clés API, les tokens Bearer et les identifiants émis (`403 AUTHENTICATION_BROWSER_SESSION_REQUIRED`) ; adapté aux étapes interactives de protocole dans le navigateur |

Lorsqu'un endpoint s'ouvre aux clés à portée limitée ou à la CLI via `auth.required({ scopedKeys: true })`, associez-le à `authz.guard(...)` et déclarez `security: credentialRouteSecurity` ainsi que `cliRoute({ action })` dans `describeRoute()` (l'absence de déclaration de schéma d'identifiant renvoie `403 CREDENTIAL_NOT_ACCEPTED`) :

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
      summary: 'Lister les commandes',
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

### Frontières de sécurité à l'exécution et opérations serveur de confiance

Gardez deux règles d'exécution à l'esprit lorsque vous écrivez des routes ou des tâches en arrière-plan liées à l'authentification :

- **Validation CSRF sur les écritures avec cookies** : `auth.required()` comme `auth.optional()` appliquent la validation de l'en-tête `Origin` sur chaque méthode HTTP non sûre transportant des cookies (avant même d'évaluer `skip`), et renvoient `403 INVALID_CSRF_ORIGIN` en cas d'écart.
- **Vérification en direct du statut du compte et contrôles d'action dynamiques** : `Auth.getSession()` contourne toujours le cache de cookie et vérifie en direct `disabledAt` / `deletedAt` ; dès qu'un compte est désactivé, ses sessions HTTP, ses clés API et ses connexions temps réel sont immédiatement invalidées. Pour vérifier un identifiant émis par rapport à une action dynamique, appelez `credentialHolds(auth, action)`.

`@nocobase/app-plugin-authentication/server` exporte également ces points d'entrée serveur de confiance :

- `userAdministrationServiceToken` : opérations bas niveau sur le cycle de vie des comptes (`create`, `disable`, `enable`, `resetPassword`, `revokeSessions`, `remove`, `findPeopleByIds`).
- `beforeUserRemovalToken` : enregistre des hooks de nettoyage exécutés dans la même transaction de base de données avant une suppression bas niveau d'utilisateur.
- `signInMethodsToken` : permet aux plugins d'enregistrer des lignes de méthodes de connexion supplémentaires sur la page des paramètres d'authentification ou de masquer des entrées par défaut.
- `Auth.withTransaction(tx, work)`, `Auth.pluginApi(pluginId)` et `Auth.signInUser(...)` : exécutent des opérations typées sur les comptes ou une connexion de confiance à l'intérieur d'une transaction gérée par l'appelant.

L'état de session frontend, les vérifications des capacités d'inscription et de réinitialisation de mot de passe ainsi que les hooks d'action de connexion sans interface résident sous `@nocobase/app-plugin-authentication/client` et `@nocobase/app-plugin-authentication/client/actions` ; consultez [Authentification et autorisation](../client/auth.md) pour leur utilisation et les pièges courants.

## Configurer les méthodes d'authentification et les frontières de sécurité

### `auth.authenticators` déclaratifs et rechargement à chaud

Le fichier `server/config/auth.ts` du modèle par défaut utilise `defineAuthConfig()` pour déclarer `defaults.authenticators` sous forme de données simples, tandis que `client/config/auth.ts` reste un objet vide `defineAppConfig((_runtime) => ({}))` car les plugins enregistrent automatiquement les capacités d'authentificateurs côté client sans nécessiter de maintenir manuellement un tableau `plugins` :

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
      description: "Nom d'un expéditeur e-mail applicatif.",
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
        clientIds: ['nocobase-cli'], // Le modèle par défaut fusionne également nocobase.cli.auth.clientId issu de package.json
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

Comportements fondamentaux des authentificateurs déclaratifs :

- **Types intégrés et rechargement à chaud** : la prise en charge intégrée couvre `username`, `two-factor` (authentification à deux facteurs TOTP, livrée avec la migration de la table `twoFactor`, désactivée par défaut et activable dans **System settings › Authentication**), `device-authorization` (pour la connexion CLI via `/device`, activée par défaut avec ses migrations), `bearer`, `social` (`github`, `google`, `microsoft`, `apple`, `gitlab`, `discord`, `slack`, `wechat`, `line`), `oidc` et `api-key` enregistré par `@nocobase/app-plugin-api-keys`. Toute modification de `auth.authenticators.*`, ou l'activation et la désactivation de `auth.emailAndPassword.enabled`, dans `config.yml`, par variables d'environnement ou sur la page à deux volets **System settings › Authentication** (**Authenticators** / **Sessions & security**), déclenche `Auth.reconfigure()` à chaud sans redémarrage. Désactiver ou supprimer la dernière méthode permettant à elle seule de se connecter est refusé avec `400 AUTHENTICATION_LAST_SIGN_IN_METHOD`.
- **Priorité et isolation des pannes** : `auth.plugins` et `auth.socialProviders` définis dans le code priment toujours sur les entrées déclaratives portant le même identifiant. Si un authentificateur déclaratif unique possède une configuration invalide, cette entrée défectueuse est isolée et ignorée sans perturber la connexion par mot de passe.
- **Association contrôlée des comptes** : les authentificateurs sociaux et OIDC gérés ne fusionnent jamais automatiquement des comptes existants sur la seule base de l'adresse e-mail lors de la connexion ; l'association n'est créée que lorsqu'un utilisateur déjà connecté lie explicitement un compte dans `/me/security`.

### Configuration clé de déploiement et mise en cache des sessions multi-instances

| Chemin de configuration / variable d'environnement | Rôle et points de vigilance |
| --- | --- |
| `secrets.keys` / `SECRETS_KEYS` | Trousseau persistant à partir duquel Better Auth dérive des clés de signature versionnées (`auth.secret` n'est qu'un repli hérité) ; persistez-le toujours en production afin que les redémarrages n'invalident pas toutes les sessions |
| `app.publicOrigin` / `APP_PUBLIC_ORIGIN` | Origine publique complète (schéma et port, **sans chemin de base**), utilisée pour les liens de réinitialisation de mot de passe, les callbacks OAuth et la validation `Origin` |
| `auth.emailAndPassword.enabled` / `disableSignUp` | Contrôle la connexion par e-mail/mot de passe et la désactivation de l'auto-inscription (définissez `disableSignUp` à `true` pour les applications sur invitation uniquement) |
| `auth.passwordReset.enabled` / `mailer` / `template` | Active la réinitialisation automatique du mot de passe, choisit un nom d'expéditeur partagé de l'application (référençant la section `mailers`) et définit le modèle ; les callbacks d'envoi personnalisés vont sur `auth.emailAndPassword.sendResetPassword` |
| `users.initialAdmin` | Compte administrateur initial configuré avant le premier jeu de données initiales (Seed) ; doit être configuré explicitement en production sans mot de passe factice |

Dans les déploiements multi-instances, dès que [Cache](cache.md) est configuré avec un pilote partagé (comme Redis Enterprise où `caching.describe().sharing === 'shared'`), `AuthenticationProvider` rattache automatiquement `secondaryStorage` à Better Auth, et les préfixes de cookies sont automatiquement isolés par nom d'application, chemin de base et port. N'installez jamais le plugin `openAPI()` de Better Auth côté serveur, car il expose `/api/auth/reference` sans authentification.

### Étendre avec des authentificateurs personnalisés, les passkeys et des plugins Better Auth natifs

- **Recommandé : enregistrer des types d'authentificateurs déclaratifs personnalisés** : les plugins déclarent des variantes de configuration via `defineAuthenticatorVariant()` (issu de `@nocobase/app-plugin-authentication/server`), enregistrent le constructeur serveur dans `boot()` via `authenticatorTypesToken.register(...)` et enregistrent l'adaptateur client via `clientAuthenticatorTypesToken` afin de s'intégrer naturellement au rechargement à chaud et à la page des paramètres d'authentification.
- **Plugin de passkeys (`@nocobase/app-plugin-auth-passkey`)** : préinstallé dans le modèle par défaut, mais non enregistré (`pluginPolicy: "preinstall-only"`). Exécutez `pnpm nocobase plugin register auth-passkey` pour l'ajouter à `server/plugins.ts` et `client/plugins.ts`, redémarrez, puis vérifiez que la migration `202612290002_create_passkey` a bien été exécutée. Vous pouvez ensuite ajouter un authentificateur `type: 'passkey'` avec `+` dans **System settings › Authentication**, ou configurer `rpName`, `rpID` et `origin` sous `auth.authenticators.passkey` dans `config.yml`. La page et l'API ne permettent de modifier que `rpName` ; `rpID` et `origin` relèvent uniquement du déploiement. Les passkeys ne comptent pas comme dernière méthode de connexion autonome, ne déclenchent pas la 2FA et sont inaccessibles aux clés API. Il est inutile d'appeler `passkey()` dans l'application ou d'écrire une migration.
- **Intégrer des plugins Better Auth natifs non intégrés** : uniquement si vous avez besoin d'une extension Better Auth officielle qui n'existe pas encore sous forme de plugin déclaratif, configurez-la par paire dans `server/config/auth.ts` (`auth.plugins`) et `client/config/auth.ts`, et écrivez des migrations explicites de tables ou de colonnes dans `database/main/migrations/`. Ne modifiez jamais les migrations appartenant aux plugins et ne laissez jamais Better Auth altérer les tables automatiquement (l'authentification à deux facteurs est intégrée sous `type: 'two-factor'` et les passkeys sont fournies par `@nocobase/app-plugin-auth-passkey`).

## Clés API et comptes de service

### Clés personnelles et comptes de service

`@nocobase/app-plugin-api-keys` distingue deux catégories de clés et deux types de comptes :

- **Clés personnelles à portée limitée** : émises par des utilisateurs humains dans `/me/security` ou la page des clés API et transmises dans l'en-tête `x-api-key` ; l'accès effectif correspond à l'intersection des rôles actuels de l'utilisateur et des portées sélectionnées sur la clé.
- **Clés API système et comptes de service (`user.kind === 'service'`)** : conçus pour les intégrations serveur à serveur et les scripts d'automatisation, identifiés avec `isServiceAccount(user)`. Les comptes de service ne peuvent pas se connecter de façon interactive (toute tentative renvoie `403 SERVICE_ACCOUNT_NO_LOGIN`), ne possèdent ni mot de passe ni liaison OAuth, s'authentifient uniquement par clés API système et ne prennent en charge que des périmètres de données sur toute la table ou sur des listes explicites d'objets.

### Configuration des politiques, points de vigilance sécurité et nettoyage

Le fichier `server/config/api-keys.ts` du modèle par défaut appelle `defineApiKeysConfig()` (issu de `@nocobase/app-plugin-api-keys/config`). Les règles prenant en charge le rechargement à chaud comprennent :

| Paramètre | Par défaut | Description |
| --- | --- | --- |
| `apiKeys.allowSameAsMe` | `false` | Autorise ou non l'émission de clés personnelles sans portée limitée disposant des « mêmes permissions que moi » (laissez `false` en production) |
| `apiKeys.personalMaxDays` | `0` (illimité) | Durée de vie maximale des clés personnelles (`1..365` jours ; `0` et `null` signifient tous deux illimité en configuration et s'affichent comme `null` dans les API et l'interface) |
| `apiKeys.personalDefaultDays` | `90` | Durée de vie par défaut lors de la création d'une clé personnelle (ne doit pas dépasser `personalMaxDays`) |
| `apiKeys.idleDisableDays` | `0` (désactivé) | Nombre de jours d'inactivité avant désactivation automatique (`8..365` jours ; `0` ou `null` désactive la règle) |

Les modifications des interrupteurs de routes tels que `systemApiKeyRoutes`, `keyAdministrationRoutes` et `inboxChannel` nécessitent un redémarrage.

> [!WARNING]
> **N'activez pas `allowSameAsMe: true` à la légère** : les clés API s'authentifient via `x-api-key`, tandis que les sessions CLI `/device` utilisent `Authorization: Bearer`. Lorsque les clés personnelles sans portée limitée sont activées, une telle clé peut appeler `GET /api/auth/list-sessions` pour lire des tokens de session bruts et obtenir une escalade vers une session de connexion complète via `Authorization: Bearer`.

Le code serveur peut résoudre `scopedApiKeysToken`, `systemApiKeysToken`, `memberApiKeysToken` et `idleApiKeysToken` depuis `@nocobase/app-plugin-api-keys/server`. La désactivation d'un utilisateur invalide immédiatement ses clés API grâce aux contrôles d'état en direct ; lors d'une suppression physique d'utilisateur via l'appel bas niveau `userAdministrationService.remove()`, appelez également `removeUserApiKeys(connection, userId, configIds)` dans `beforeUserRemovalToken` pour nettoyer les enregistrements de clés.

## Gestion des utilisateurs, invitations et périmètres utilisateur

### Maintenance des comptes, invitations et frontières

`@nocobase/app-plugin-users` est enregistré après Authentication, Authorization et API Keys dans `server/plugins.ts` et `client/plugins.ts` ; il fournit les pages éjectables `/settings/users`, `/settings/users/create`, `/settings/users/:userId/edit` ainsi que la page publique `/invite/:token`.

| Capacité | Routes HTTP et conditions d'accès | Point d'entrée serveur |
| --- | --- | --- |
| Annuaire et maintenance des comptes | `/api/users/*` (nécessite une authentification et les permissions de ressource `users` correspondantes ; `Idempotency-Key` **obligatoire** en écriture) | `userManagementServiceToken` (`@nocobase/app-plugin-users/server/tokens`) |
| Sauvegarde atomique du profil et des rôles | `PATCH /api/users/:userId` (`Idempotency-Key` requis) | Met à jour le profil et les rôles multi-portées au sein d'une même transaction |
| Création, renvoi et révocation d'invitations | `POST /api/users/invitations`, `POST /api/users/invitations/:invitationId/resend`, `DELETE /api/users/invitations/:invitationId` | `UserManagementService.invite(...)`, `defineUsersConfig()` (`invitations.mailer`) |
| Consultation et acceptation d'invitations | `POST /api/users/invitations/lookup` (public), `POST /api/users/invitations/accept` (`auth.optional()`) | Intègre des utilisateurs nouveaux ou existants via le token d'invitation et attribue les rôles |
| Portées de rôles personnalisées | `GET /api/users/options`, `PUT /api/users/:userId/roleScopes/:scope` | `userRoleScopeRegistryToken` (`assertCanAdminister`, `assertCanDelete`, `onDelete`) |
| Événements de statut de compte | Notification post-commit au mieux (best-effort) | `userAccountEventsToken.subscribe(listener)` avec les types d'événements `'disabled' \| 'enabled' \| 'deleted'` |
| Préférences personnelles | `/api/users/me/preferences/*` (`auth.required()` + `requireSignInSession()`, sans permission `users` requise) | `userPreferencesServiceToken`, `resolveUserLocale(...)` |

Trois frontières essentielles en pratique :

- **`Idempotency-Key` obligatoire** : lorsque `repositoryIdempotencyToken` est actif dans le modèle par défaut, les endpoints d'écriture utilisateur standard (création, modification, suppression, désactivation, activation, remplacement des rôles, réinitialisation du mot de passe, révocation des sessions) rejettent les requêtes dépourvues de `Idempotency-Key` avec `400 OPERATION_KEY_REQUIRED`. Les endpoints d'invitation et de préférences personnelles n'exigent pas cet en-tête.
- **Conditions préalables à la suppression de comptes** : la portée de rôle `app` intégrée par défaut n'implémente que `assertCanDelete`, et non `onDelete` pour le nettoyage des tables métier. Par conséquent, appeler `DELETE /api/users/:userId?confirm=true` renvoie `400 USER_DELETION_NOT_CONFIGURED` tant que la portée de rôle de l'application n'implémente pas les deux. Une suppression par administrateur conserve une identité fantôme désactivée (tombstone) afin de préserver les clés étrangères métier, et l'e-mail ainsi que le nom d'utilisateur d'origine ne peuvent pas être réutilisés.
- **Renvoi d'invitation et retour du lien** : les e-mails d'invitation privilégient les `mailers` partagés de l'application ; lors d'un appel à `resend`, seul l'auteur initial de l'invitation reçoit une `inviteUrl` partageable, et uniquement lorsque `invitation.data` est vide.

> [!IMPORTANT]
> **Ne modifiez jamais directement le schéma des tables appartenant aux plugins d'authentification** : dès que votre logique métier nécessite des attributs de membre supplémentaires (tels qu'un matricule, un intitulé de poste ou des préférences de validation), créez une table métier distincte reliée via `userId`. Pour personnaliser les pages de gestion des membres ou le comportement des endpoints, éjectez l'unité correspondante via [Personnalisation du code source](../../plugins/delivery/source-customization.md).

### Initialiser des comptes de démonstration dans les données d'exemple

Les comptes de démonstration et les attributions directes de rôles doivent être enregistrés sur `sampleDataToken` dans `boot()` d'un provider serveur (les données initiales/Seeds ordinaires s'exécutent dans un contexte de base de données restreint et ne peuvent pas invoquer les services métier complets) :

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
      packageName: 'my-app', // Nom du paquet issu du package.json de l'application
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

### Sélecteur de périmètre utilisateur et préférences personnelles

Lorsqu'un workflow métier requiert des valideurs configurables, des destinataires de notifications ou des règles de collaborateurs, stockez directement le tableau JSON standard `[{ type, params }]` et réutilisez les capacités de périmètre utilisateur :

- **Résolution serveur et extension** : résolvez `userScopeServiceToken` depuis `@nocobase/app-plugin-users/server/tokens`, appelez `resolve()`, `validate()` ou `explain()` pour calculer les identifiants de membres effectifs, ou appelez `register()` dans des plugins d'organisation afin d'ajouter des types de conditions (intégrés : `users` et `role`) :

```ts
import { userScopeServiceToken } from '@nocobase/app-plugin-users/server/tokens';

// Résoudre un périmètre utilisateur dans un service serveur ou un gestionnaire de route
const userIds = await container
  .resolve(userScopeServiceToken)
  .resolve(record.approvers, {
    connection: transaction,
    subjectId: requesterId,
  });
```

- **Préférences personnelles et couplage frontend** : lorsque des tâches en arrière-plan envoient des notifications ou des e-mails, lisez la langue préférée du destinataire via `resolveUserLocale(...)` exporté depuis `@nocobase/app-plugin-users/server`. Côté frontend, utilisez `<UserScopePicker />` depuis `@nocobase/app-plugin-users/client` et `useUserPreference(key, { defaultValue })` depuis `@nocobase/app-plugin-users/client/preferences`.

## Extensions d'authentification optionnelles et Enterprise

### Connexion et notifications via les plateformes de travail en édition Professional (Feishu / DingTalk / WeCom)

Les modèles d'application Professional et Enterprise préinstallent `@nocobase/app-plugin-feishu` (`type: 'feishu'`), `@nocobase/app-plugin-dingtalk` (`type: 'dingtalk'`) et `@nocobase/app-plugin-wecom` (`type: 'wecom'`). Tous trois sont en `edition: "pro"` et `pluginPolicy: "preinstall-only"`. Ils ne créent aucune table ; tant qu'ils ne sont pas enregistrés, `@nocobase/im-platform` affiche leur commande d'activation dans le menu `+` de la page des réglages d'authentification.

- **Enregistrement et configuration** : exécutez `pnpm nocobase plugin register feishu`, `dingtalk` ou `wecom` (les entrées serveur et client sont enregistrées automatiquement), puis redémarrez. Configurez-les ensuite en ligne dans **System settings › Authentication**, avec effet immédiat, ou déclarez-les sous `auth.authenticators.<name>` dans `config.yml` en injectant les secrets (`appSecret` / `clientSecret` / `secret`) depuis des variables d'environnement avec `defineAuthConfig({ env: ... })`.
- **Plusieurs applications et connexion dans le client** : chaque plateforme accepte plusieurs authentificateurs (`multiple: true`), mais un seul par plateforme peut connecter automatiquement les utilisateurs dans le client (`inApp.enabled: true` pour Feishu et WeCom, `inApp.mode: 'oauth' | 'microapp'` pour DingTalk). DingTalk exige `corpId` lorsque `signUp: 'create'` ou `inApp.mode: 'microapp'` est défini.
- **Canaux de notification associés** : chaque plugin enregistre aussi un canal de notification du même type (le `type` de `notification.channels.<name>` vaut `feishu` / `dingtalk` / `wecom`, et le champ `authenticator` désigne l'authentificateur). Le canal réutilise ses identifiants, et un authentificateur ne peut pas être supprimé tant qu'un canal y fait référence.

### LDAP et Active Directory

Pour connecter OpenLDAP ou Active Directory, enregistrez `@nocobase/app-plugin-auth-ldap`, ajoutez `defineLdapConfig()` dans `server/config/ldap.ts` et transformez `defaults` dans `server/config/auth.ts` en fonction afin d'injecter `ldap(runtime)` :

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

- Côté client, passez `authentication({ signInMethods: ['ldap'] })` dans `client/plugins.ts` et câblez `useLdapSignInMethod()` ainsi que `useLdapLogin()` sur votre page de connexion.
- Le transport en clair `ldap://` est refusé par défaut (utilisez `ldaps://` ou StartTLS sauf si `allowInsecureTransport: true` est défini explicitement). Le plugin expose `authLdapServiceToken` (`testConnection`, `onBeforeSignIn`, `onSignIn`) et prend en charge la correspondance entre DN de groupes d'annuaire et jeux de permissions lors de la connexion.

### Codes de vérification et vérification renforcée

Pour les codes de vérification SMS, l'association de numéros de téléphone (`userPhones`) et la vérification renforcée (step-up) sur les opérations sensibles, enregistrez `@nocobase/app-plugin-verification` après les plugins d'authentification, de clés API et de notifications :

- Configurez les canaux SMS et les limites de débit avec `defineVerificationConfig(...)` (associez un [Cache](cache.md) partagé pour le comptage en déploiement multi-instances).
- Résolvez `verificationServiceToken` pour enregistrer des scènes métier (`registerScene`), vérifier les codes (`verify`) ou consommer l'en-tête `X-Verification-Token` via `registerStepUpPurpose` et `consumeStepUp`.
- Le plugin fournit quatre API et des hooks client, sans pages d'interface complètes intégrées ni routes de connexion / réinitialisation de mot de passe par SMS ; les codes de vérification sont toujours expédiés via `sendTransient()` et ne sont jamais persistés en base de données.

### SSO de plateforme Enterprise et fournisseur d'identité

Dans les déploiements multi-applications Enterprise, l'application principale peut activer `@nocobase/app-plugin-identity-provider` (`defineSsoConfig`, `identityAuthPlugins`) comme fournisseur d'identité OIDC interne, tandis que les applications enfants activent `@nocobase/app-plugin-platform-sso` (`platformAuthOptions`, `signInMethodsToken.hideProvider`) pour accepter proprement l'authentification unique de la plateforme. Ces plugins gèrent la connexion unifiée principal/enfant de la plateforme et restent indépendants de l'authentificateur déclaratif générique `oidc` destiné aux fournisseurs d'identité externes.

## Documentation associée

- Permissions de pages et d’actions, règles de données et gardes d’autorisation : [Autorisation](authorization.md)
- Routes API personnalisées, validation, mutations idempotentes et contrats OpenAPI : [Routes](routes.md)
- Hooks de session frontend, actions de connexion et gardes de routes client : [Authentification et autorisation](../client/auth.md)
- Éjecter les pages et endpoints d’authentification ou d’utilisateurs pour personnalisation : [Personnalisation du code source](../../plugins/delivery/source-customization.md)
- Configuration des méthodes de connexion, clés API et comptes dans l’interface admin : [Manuel › Authentification](../../../manual/foundation/authentication.md), [Manuel › Utilisateurs](../../../manual/foundation/users.md)
