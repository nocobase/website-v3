---
title: Extensions serveur
metaDescription: "Développez des paquets serveur de portail NocoBase 3 autour de defineServerPlugin, enregistrez les portails et leurs ressources d'autorisation dans PortalProvider, exposez des API métier sous /api/portals/<key> avec definePortalApiRoutes et collaborez entre portails via des ServiceToken et dépendances de cycle de vie."
---

La couche serveur d'un portail réutilise le conteneur, le routage et le runtime asynchrone standards des plugins serveur NocoBase 3, tout en ajoutant les contrats propres aux portails : enregistrement auprès du Portal Center, espace de noms de routage `/api/portals/<key>`, surfaces d'autorisation et collaboration inter-portails. Pour les capacités générales des plugins serveur, consultez [Extensions serveur](../../plugins/extensions/server.md), [Routes et API](../../app/server/routes.md) et la [référence de l'API HTTP](../../reference/http-api.md) ; pour les permissions, les tâches de base de données et les appels côté navigateur, consultez [Permissions](../permissions-and-isolation.md), [Extensions base de données](database.md) et [Extensions client](client.md).

## Point d'entrée serveur du portail et enregistrement

### Définition du point d'entrée `server/plugin.ts`

Déclarez statiquement les contributions serveur du portail dans `server/plugin.ts` avec `defineServerPlugin`, puis réexportez cette définition par défaut depuis `server/index.ts` :

```ts
// server/plugin.ts
import path from 'node:path';
import {
  defineServerPlugin,
  type AppServerPlugin,
} from '@nocobase/app-server/plugins';
import serviceProviders from './providers/index.js';
import routes from './routes.js';

const plugin: AppServerPlugin = defineServerPlugin({
  packageName: '@nocobase/app-portal-inventory',
  baseDir: path.resolve(import.meta.dirname, '..'),
  serviceProviders,
  routes: [routes],
  database: {
    connections: {
      main: {},
    },
  },
});

export default plugin;
```

- `packageName` doit correspondre au champ `name` de `package.json` et identifie à la fois le portail et le propriétaire de ses ressources runtime.
- `baseDir` utilise toujours `path.resolve(import.meta.dirname, '..')`, qui pointe vers la racine du paquet en mode source et vers `dist/` dans le fichier compilé `dist/server/plugin.js`.
- Au-delà de l'enregistrement et des routes du portail, un portail peut réutiliser toutes les fonctionnalités standards d'un plugin serveur, y compris le conteneur d'injection de dépendances, les tâches en arrière-plan et consommateurs de Queue enregistrés via `serviceProviders`, les `locales` serveur et les déclarations de sections de configuration (voir [Extensions serveur](../../plugins/extensions/server.md), [Extensions base de données](database.md), [Extensions configuration](configuration.md) et [Extensions d'internationalisation](i18n.md)).
- Dans `server/plugins.ts` de l'application hôte, enregistrez toujours les paquets de portails **après** `@nocobase/app-plugin-multi-portal/server` ; sinon la résolution de `portalCenterServiceToken` échoue au démarrage.

### Enregistrer le portail et ses ressources métier dans `PortalProvider`

Dans `server/providers/portal-provider.ts`, `PortalProvider` enregistre la définition du portail de manière synchrone pendant `register()` et déclare ses ressources d'autorisation métier pendant `boot()` :

```ts
// server/providers/portal-provider.ts
import { authorizationToken } from '@nocobase/app-plugin-authorization/server';
import { portalCenterServiceToken } from '@nocobase/app-plugin-multi-portal/server';
import {
  portalFromPackage,
  portalSurface,
} from '@nocobase/app-plugin-multi-portal/shared';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { ServiceProvider } from '@nocobase/service-provider';
import manifest from '../../package.json' with { type: 'json' };
import { MATERIALS_RESOURCE, PORTAL_ID } from '../access.js';

export class PortalProvider extends ServiceProvider<AppPluginApplication> {
  public readonly name: string = manifest.name;

  public override register(): void {
    this.app.container.resolve(portalCenterServiceToken).register({
      ...portalFromPackage(manifest),
      defaultInstalled: false,
      // Optionnel : dependencies: ['@nocobase/app-portal-shared'],
      // Optionnel : async start(onStop) { ... },
    });
  }

  public override async boot(): Promise<void> {
    this.app.container.resolve(authorizationToken).resources.define({
      id: MATERIALS_RESOURCE,
      surface: portalSurface(PORTAL_ID),
      title: { key: 'operations.materials', ns: PORTAL_ID },
      collection: 'invMaterials',
      recordAccess: ['allRecords', 'customFilter'],
      usedOn: [`portal:${PORTAL_ID}/materials`],
      actions: {
        view: {
          title: { key: 'actions.view', ns: PORTAL_ID },
          agentDefault: true,
        },
        create: {
          title: { key: 'actions.create', ns: PORTAL_ID },
          requires: ['view'],
        },
        update: {
          title: { key: 'actions.update', ns: PORTAL_ID },
          requires: ['view'],
        },
      },
    });
  }
}
```

- **Enregistrer le portail et sa surface de façon synchrone dans `register()`** : l'appel à `portalCenterServiceToken.register(...)` valide les métadonnées `package.json` et enregistre automatiquement la surface d'autorisation du portail `portalSurface(PORTAL_ID)` (`portal:<portalId>`). Maintenez `register()` exempt d'entrées/sorties réseau, d'écritures en base de données, de minuteries ou d'abonnements.
- **Déclarer les ressources métier dans `boot()`** : définissez chaque ressource métier via `authz.resources.define(...)` sur `portalSurface(PORTAL_ID)`. Tout contrôle sur ces actions — qu'il provienne de routes de portail, de clés API ou d'agents intégrés — vérifie alors automatiquement l'installation, l'état d'activation, l'habilitation par la politique de l'hôte et l'interrupteur principal du portail (voir [Permissions](../permissions-and-isolation.md)).
- **`dependencies` et `start(onStop)`** : passez en option `dependencies` pour les portails prérequis et `start(onStop)` pour les ressources d'exécution persistantes lors de l'appel à `register(...)` ; consultez [Cycle de vie et hôte](../lifecycle-and-host.md) pour les verrous de cycle de vie et l'ordre de libération.

## API métier sous `/api/portals/<key>`

### L'espace de noms de routage `/api/portals/<key>`

Multi-portal possède l'espace de noms de routage `/api/portals/*` (`portalApiPrefix = '/api/portals'`), tandis que ses propres endpoints d'administration (catalogue de portails, installation, activation/désactivation et My portals) résident sous `/api/portalCenter/*` :

- **Réservé face aux autres plugins** : au démarrage, Multi-portal inspecte toutes les contributions de routes et fait échouer le démarrage — en nommant le plugin fautif — si un autre plugin enregistre une route sur `/api/portals` ou sous `/api/portals/*` en dehors de `definePortalApiRoutes`.
- **Les préfixes nus ne servent rien** : les requêtes vers `/api/portals` ou `/api/portals/<key>` sans sous-chemin renvoient `404`. Les endpoints d'un portail doivent se situer sur des sous-chemins sous `/api/portals/<key>/...`.
- **Conserver `nocobase.portal.key` stable** : `nocobase.portal.key` dans `package.json` contrôle `/portals/<key>`, `/api/portals/<key>/*` et le préfixe `operationId` en camelCase. Le modifier après publication déplace tous les endpoints API ainsi que les favoris de pages enregistrés.

### Définir des routes de portail avec `definePortalApiRoutes`

Déclarez les endpoints du portail dans `server/routes.ts` à l'aide de `definePortalApiRoutes` importé depuis `@nocobase/app-plugin-multi-portal/server/http`, et enregistrez-les dans `server/plugin.ts` via `routes: [routes]`. Écrivez des chemins relatifs à `/api/portals/<key>` et utilisez `Hono<PortalApiEnv>()` afin que les gestionnaires disposent d'un accès typé à `c.var.portal` (`PortalDefinition`) et `c.var.authz` :

```ts
// server/routes.ts
import { authorizationToken } from '@nocobase/app-plugin-authorization/server';
import {
  definePortalApiRoutes,
  type PortalApiEnv,
} from '@nocobase/app-plugin-multi-portal/server/http';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  apiErrorResponses,
  apiValidator,
  describeRoute,
  listResponse,
  type AppApiRouteContribution,
} from '@nocobase/app-server/router';
import { databaseManagerToken } from '@nocobase/db';
import { Hono } from 'hono';
import { z } from 'zod';
import manifest from '../package.json' with { type: 'json' };
import { MATERIALS } from './access.js';

interface MaterialRow {
  id: string;
  code: string;
  name: string;
  stock: number;
}

const listQuery = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});

const materialSchema = z.object({
  id: z.string(),
  code: z.string(),
  name: z.string(),
  stock: z.number(),
});

const routes: AppApiRouteContribution<AppPluginApplication> =
  definePortalApiRoutes({
    manifest,
    createRouter: ({ container }) => {
      const authz = container.resolve(authorizationToken);
      const db = container.resolve(databaseManagerToken);

      return new Hono<PortalApiEnv>().get(
        '/materials', // Montée sur GET /api/portals/inventory/materials
        authz.guard(MATERIALS.view),
        describeRoute({
          tags: ['Inventory'],
          operationId: 'inventoryListMaterials',
          summary: 'Lister les matériels',
          description: "Nécessite l'action view sur inventory.materials.",
          responses: {
            200: listResponse(materialSchema),
            ...apiErrorResponses,
          },
        }),
        apiValidator('query', listQuery),
        async (c) => {
          // Résoudre les politiques de lignes et de champs pour cet appelant (rôle, clé API ou Agent)
          const policy = await c.var.authz.policy(MATERIALS.view);
          const repository = db
            .repository<MaterialRow>('invMaterials')
            .withPolicy(policy);
          const { page, pageSize } = c.req.valid('query');
          const [data, total] = await Promise.all([
            repository.findMany({
              limit: pageSize,
              offset: (page - 1) * pageSize,
            }),
            repository.count({}),
          ]);
          return c.json({
            data,
            meta: { total, portalId: c.var.portal.id },
          });
        },
      );
    },
  });

export default routes;
```

### Validation des routes au démarrage et contrat OpenAPI

À l'intérieur de `/api/portals/<key>`, appliquez la [référence de l'API HTTP](../../reference/http-api.md) de l'application comme si ce préfixe était le propre `/api` du portail :

- **Pas d'espace de noms redondant** : utilisez `/materials`, et non `/inventory/materials`.
- **Nommage et ordre** : utilisez des segments de chemin en camelCase et des noms de ressources au pluriel ; déclarez les chemins fixes avant les chemins `:id` ; exprimez les actions sur un enregistrement sous la forme `POST /materials/:id/approve` et les calculs hors ressource sous la forme `/calculateStock`.
- **Enveloppes et validation** : retournez `{ data }` pour un élément unique et `{ data, meta }` pour une liste, validez les entrées avec `apiValidator` et levez `ApiError` en cas d'échec.
- **OpenAPI et préfixe `operationId`** : annotez chaque route avec `describeRoute`, en indiquant le nom du portail dans `tags` et la permission requise dans `description`. Chaque `operationId` doit commencer par la clé du portail en camelCase suivie d'un verbe débutant par une majuscule (`^<camelCaseKey>[A-Z][a-zA-Z0-9]*$`, par exemple `inventory` -> `inventoryListMaterials`, `sales-crm` -> `salesCrmGetOrder`) et être unique dans toute l'application.
- **Enregistrement OpenAPI automatique** : `definePortalApiRoutes` enregistre le routeur via `apiDocsToken.addApiRouter(...)`, rendant les routes visibles dans la documentation OpenAPI et Swagger et vérifiables avec `pnpm nocobase openapi check --all` et `findUndeclaredApiRoutes(app)`.

Le démarrage échoue immédiatement — en nommant le paquet de portail concerné — si l'une de ces vérifications échoue :

1. L'application hôte n'a pas enregistré le plugin serveur Multi-portal (`portalCenterServiceToken`).
2. Deux portails utilisent la même clé d'API de portail, ou deux clés distinctes se réduisent au même préfixe `operationId` en camelCase (comme `sales-1` et `sales1`).
3. Une route est enregistrée directement sur le préfixe nu `/api/portals/<key>`.
4. Une route déclarée non masquée a un préfixe `operationId` manquant ou invalide, ou entre en collision avec un `operationId` ailleurs dans l'application.
5. La même combinaison méthode HTTP et signature de chemin est enregistrée deux fois au sein du portail (même avec des noms de paramètres différents).

## Pipeline de pré-vérification du dispatcher et domaines d'erreur

### Pipeline de pré-vérification en quatre étapes

Avant de transmettre une requête au routeur Hono du portail, le dispatcher `/api/portals/:key/*` exécute quatre vérifications dans l'ordre tout en préservant les segments d'URL encodés et l'en-tête `X-Request-Id` :

| Étape | Vérification | Réponse en cas d'échec (statut, `domain`, `reason`) |
| --- | --- | --- |
| 1 | Authentification via `authenticationToken.required({ scopedKeys: true })` (sessions, clés API à périmètre restreint et jetons Agent) | `401`, `portalCenter`, `PORTAL_AUTHENTICATION_REQUIRED` |
| 2 | Enregistrement du routeur de portail, correspondance de définition et installation achevée (`requireInstalled`) | `404`, `portalCenter`, `PORTAL_NOT_AVAILABLE` |
| 3 | Interrupteur principal du portail `c.var.authz.can(portalAccess(portal.id))` (y compris les portées restreintes des clés API) | `403`, `portalCenter`, `PORTAL_ACCESS_DENIED` |
| 4 | État d'activation du portail (`installation.enabled !== false`) et habilitation par la politique hôte (`getPolicy(portal.id).entitled`) | `403`, `portalCenter`, `PORTAL_ACCESS_DENIED` |

Une fois la requête transmise au routeur du portail :

1. **Vérifier l'autorisation métier avant la validation** : placez `authz.guard(...)` avant `apiValidator(...)` afin que les appelants non autorisés ne puissent pas sonder les schémas d'entrée.
2. **Appliquer les politiques de lignes et de champs** : appelez `await c.var.authz.policy(...)` et transmettez la politique à `db.repository(...).withPolicy(policy)`. Ne vérifiez jamais de permissions de page (`pageAccess`) dans les endpoints serveur, car seules les sessions navigateur humaines les détiennent.

### Domaines d'erreur et conventions d'erreurs métier

- **Motifs réservés au dispatcher** : dans le domaine `portalCenter`, les motifs `PORTAL_AUTHENTICATION_REQUIRED` (`401`), `PORTAL_ACCESS_DENIED` (`403`) et `PORTAL_NOT_AVAILABLE` (`404`) sont réservés aux signaux de refus globaux du dispatcher.
- **Erreurs métier définies par le portail** : les erreurs `ApiError` personnalisées levées par les propres routes d'un portail utilisent `domain: 'portalCenter'` avec un préfixe `reason` unique au portail (comme `INVENTORY_MATERIAL_NOT_FOUND` ou `INVENTORY_STOCK_INSUFFICIENT`) qui n'entre en collision ni avec le dispatcher ni avec d'autres portails.
- **Erreurs relayées depuis d'autres plugins** : les erreurs remontées par d'autres plugins ou intégrations externes conservent leur `domain` et leur `reason` d'origine — y compris les erreurs `401` relayées — afin que le client ne les interprète pas à tort comme une session de portail expirée.

## API de collections génériques et limites des routes racine

- **API de collections génériques (`defineRepositoryApiRoutes`)** : le CRUD générique sur les collections reste géré par `defineRepositoryApiRoutes` du framework sous `/api/<collection>/...` (voir [Repositories](../../app/database/repositories.md)). Notez que les routes génériques de collections sont régies par les permissions de collection plutôt que par l'interrupteur principal du portail ; les endpoints qui doivent respecter l'interrupteur principal et les opérations métier du portail doivent être exposés via `definePortalApiRoutes` sous `/api/portals/<key>`.
- **Ne jamais revendiquer `/portals/<key>` dans les routes racine** : les routes non-API enregistrées avec `defineRootRoutes` ne doivent jamais être montées sous `/portals/<key>` ni sur ses sous-chemins, qui sont réservés exclusivement aux pages client du portail.

## Services de portail et collaboration inter-portails

### Organiser les services métier avec `ServiceToken` et `ServiceProvider`

Lorsqu'un portail implémente une logique métier ou une persistance non triviale, séparez la logique métier des gestionnaires de routes HTTP à l'aide des fournisseurs serveur standards (voir [Services et conteneur](../../app/server/services-and-container.md)) :

```text
packages/app-portal-inventory/
└── server/
    ├── index.ts                    # Exporte la définition du plugin serveur et les ServiceToken publics
    ├── plugin.ts                   # Point d'entrée defineServerPlugin
    ├── access.ts                   # PORTAL_ID et contrôles d'actions métier
    ├── routes.ts                   # Routes API du portail (definePortalApiRoutes)
    ├── services/
    │   └── materials.ts            # Service métier et accès Repository (indépendant de HTTP)
    └── providers/
        ├── index.ts                # Exporte tous les constructeurs ServiceProvider
        ├── portal-provider.ts      # Enregistre le portail et ses ressources métier
        └── materials.ts            # Enregistre le service métier et son ServiceToken
```

- Gardez les services métier dans `server/services/` découplés des contextes Hono ; obtenez les Repositories via `databaseManagerToken` et recevez les politiques de l'appelant et les transactions en arguments de méthode.
- Pour les services réutilisables, définissez le `ServiceToken` d'origine dans `server/providers/` ou `server/tokens.ts` et exportez-le depuis `server/index.ts` ; exportez le tableau complet des constructeurs `ServiceProvider` depuis `server/providers/index.ts`.
- Gérez les ressources d'arrière-plan persistantes (minuteries, abonnements ou connexions permanentes) dans `start(onStop)` lors de l'enregistrement du portail plutôt que de déclencher des effets de bord dans `register()` (voir [Cycle de vie et hôte](../lifecycle-and-host.md)).

### Collaboration de services inter-portails et dépendances de cycle de vie

Plusieurs portails au sein d'un même hôte partagent souvent des données de référence — par exemple, un portail Orders consultant des matériels gérés par un portail Inventory. La collaboration inter-portails doit respecter à la fois la propriété des schémas et les frontières d'autorisation :

- **Règle du propriétaire unique pour les tables partagées** : un seul portail fournisseur possède chaque table partagée ainsi que l'ensemble de ses migrations (voir [Extensions base de données](database.md)). Les portails consommateurs ne doivent ni dupliquer les migrations ni importer des fichiers internes privés du fournisseur.
- **Consommer via des contrats publics** : les portails consommateurs résolvent le `ServiceToken` d'origine exporté publiquement par le fournisseur ou appellent son API HTTP authentifiée.
- **Déclarer les dépendances de paquets npm** : lorsqu'un consommateur importe le `ServiceToken` ou des types partagés d'un fournisseur au runtime, déclarez ce paquet dans `peerDependencies` ou `dependencies` de `package.json`.
- **Un même processus n'implique pas une autorisation** : partager un processus ou une base de données ne contourne jamais les contrôles d'accès. Les services et endpoints partagés doivent toujours vérifier l'identité de l'appelant, la disponibilité du portail et le périmètre des données.

Dans `PortalProvider.register()` du portail consommateur, passez les identifiants des portails prérequis (noms complets des paquets) dans `dependencies` :

```ts
// packages/app-portal-orders/server/providers/portal-provider.ts
import { portalCenterServiceToken } from '@nocobase/app-plugin-multi-portal/server';
import { portalFromPackage } from '@nocobase/app-plugin-multi-portal/shared';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { ServiceProvider } from '@nocobase/service-provider';
import manifest from '../../package.json' with { type: 'json' };

export class PortalProvider extends ServiceProvider<AppPluginApplication> {
  public readonly name: string = manifest.name;

  public override register(): void {
    this.app.container.resolve(portalCenterServiceToken).register({
      ...portalFromPackage(manifest),
      defaultInstalled: false,
      dependencies: ['@nocobase/app-portal-inventory'],
    });
  }
}
```

Déclarer `dependencies` impose les règles de cycle de vie suivantes :

| Garantie | Comportement |
| --- | --- |
| Ordre d'installation | Chaque portail prérequis doit déjà être `installed` avant que le portail dépendant puisse être installé |
| Protection à la désinstallation | Un portail prérequis ne peut pas être désinstallé tant qu'un portail dépendant installé en a besoin ; désinstallez d'abord les dépendants |
| Absence de cycles | Les dépendances circulaires entre portails sont rejetées lors de la validation du cycle de vie |

Gardez à l'esprit ce que `dependencies` ne fait **pas** :

- Il n'accorde pas aux appelants l'accès au portail prérequis ni à ses données métier.
- Il ne configure pas de connexions de base de données et ne partage pas de migrations pour le consommateur.
- Il ne remplace pas les déclarations npm `dependencies` ou `peerDependencies` dans `package.json`.

Pour les tests d'intégration serveur couvrant les appelants anonymes, les portails non installés, l'absence d'interrupteur principal, l'absence d'action métier, les appels autorisés et `findUndeclaredApiRoutes(app)`, consultez [Tests](../delivery/testing.md).

## Documentation associée

- Développer les pages, la navigation et les appels `usePortalApi()` du portail : [Extensions client](client.md)
- Migrations du portail, exécution en cycle de vie et propriété unique des tables : [Extensions base de données](database.md)
- Permissions de portail, politiques d’enregistrement et cycle de vie hôte : [Permissions et limites](../permissions-and-isolation.md), [Cycle de vie et hôte](../lifecycle-and-host.md)
- Tester les niveaux d’autorisation du portail et les routes non déclarées : [Tests](../delivery/testing.md)
