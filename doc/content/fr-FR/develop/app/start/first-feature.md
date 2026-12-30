---
title: Anatomie de votre première fonctionnalité
metaDescription: "Explorez de bout en bout une fonctionnalité de commandes commerciales dans NocoBase 3 : migration de base de données, autorisation des ressources et portées d'enregistrements, routes protégées OpenAPI et cliRoute, notifications transactionnelles, interface client et contrôles qualité."
---

Dans [Développer votre première fonctionnalité métier](../../../manual/start/first-feature.md), une fonctionnalité de **commandes commerciales** (`orders`) est construite à partir des besoins métier puis vérifiée dans l'interface. Ce guide décortique le code source applicatif sous-jacent couche par couche — modèle de données, autorisation, routes serveur et notifications, interface client et contrôles qualité — afin de montrer comment s'articule une fonctionnalité qui passe `pnpm check`.

## Périmètre et organisation des fichiers

Selon les conventions de répertoires et d'enregistrement décrites dans [Structure du projet](project-structure.md), le module de commandes commerciales couvre les fichiers suivants :

| Couche | Fichier métier | Point d'enregistrement | Responsabilité |
| --- | --- | --- | --- |
| **Migration de base de données** | `database/main/migrations/202612180001_create_orders.ts` | Chargé par `pnpm nocobase db apply` | Déclare les colonnes d'`orders`, les valeurs par défaut, la contrainte d'unicité et les index |
| **Constantes d'accès partagées** | `shared/access.ts` | Importé par le client et le serveur | Définit une seule fois les descripteurs `pageAccess` et `actionAccess` |
| **Provider serveur** | `server/providers/orders.ts` | `server/providers/index.ts` | Enregistre les ressources d'autorisation et le type de notification d'approbation de commande dans `boot()` |
| **Routes serveur** | `server/routes/orders.ts` | `server/routes/index.ts` | Applique les gardes d'authentification et d'autorisation, les métadonnées OpenAPI et `cliRoute`, les mises à jour transactionnelles et les notifications post-commit |
| **Route et page client** | `client/pages/orders/index.tsx` | `client/routes.ts` | Ajoute l'entrée de navigation, conditionne les actions avec `useCan()`, appelle les API et affiche les retours via toast |
| **Locales et tests** | `client/locales/{en-US,zh-CN}.ts`, `tests/server/orders.test.ts` | Chargé automatiquement par le modèle, `pnpm test` | Fournit les traductions et teste les rôles non-root sur une base de données réelle |

Une requête d'approbation traverse la pile de bout en bout de la manière suivante :

```text
L'utilisateur clique sur Approuver (client/pages/orders/index.tsx)
  -> POST /api/orders/:id/approve (server/routes/orders.ts)
  -> auth.required({ scopedKeys: true }) + authz.guard(ORDERS_APPROVE)
  -> apiValidator('json', ApproveBody) valide la charge utile
  -> c.var.authz.policy(ORDERS_APPROVE) résout la RepositoryPolicy mono-table
  -> db.transaction() met à jour conditionnellement via tx.repository('orders').withPolicy(policy)
  -> tx.afterCommit() appelle notification.notify('orders.approved', ...) de manière asynchrone
```

## Modèle de données et migrations

Dans NocoBase 3, les migrations immuables placées sous `database/<connection>/migrations/` constituent la source de vérité unique pour la définition du schéma ; il n'existe pas de fichiers Model séparés à côté des migrations :

```ts
// database/main/migrations/202612180001_create_orders.ts
import { defineMigration } from '@nocobase/db';

export default defineMigration({
  name: '202612180001_create_orders',
  async up({ builder }) {
    await builder.createCollection('orders', (collection) => {
      collection.string('id', { length: 64 }).primary().notNull();
      collection.string('orderNo', { length: 32 }).notNull();
      collection.string('customerName', { length: 120 }).notNull();
      collection.decimal('amount', { precision: 12, scale: 2 }).notNull();
      collection.decimal('discount', { precision: 5, scale: 2 }).notNull().defaultTo(0);
      collection.string('status', { length: 24 }).notNull().defaultTo('draft');
      collection.string('ownerId', { length: 64 }).notNull();
      collection.string('branch', { length: 64 }).notNull();
      collection.date('orderDate').notNull();
      collection.unique('orderNo');
      collection.index(['status', 'branch']);
      collection.index('ownerId');
    });
  },
  async down({ builder }) {
    await builder.dropCollection('orders');
  },
});
```

Trois bonnes pratiques de modélisation ressortent ici :

- **Invariants appliqués par la base de données** : l'unicité sur `orderNo`, la valeur par défaut `'draft'` pour `status` et la valeur par défaut `0` pour `discount` vivent dans le schéma de base de données afin que les écritures concurrentes restent cohérentes.
- **Noms logiques découplés des colonnes physiques** : le code applicatif utilise toujours des noms logiques en camelCase (`orderNo`, `ownerId`), tandis que le dialecte mappe et protège les identifiants physiques.
- **Colonne de propriété pour la sécurité au niveau des lignes** : stocker l'identifiant utilisateur du commercial responsable dans `ownerId` active la portée intégrée `recordsIOwn` sans résolveur de filtre personnalisé.

L'exécution de `pnpm nocobase db apply` crée la table et actualise le cache de métadonnées de collections sous `database/main/collections/`. Voir [Migrations](../database/migrations.md).

## Permissions de ressources et portées d'enregistrements

Déclarez une seule fois les descripteurs d'accès aux pages et aux actions dans `shared/access.ts` afin que le client et le serveur référencent exactement les mêmes clés :

```ts
// shared/access.ts
import { actionAccess, pageAccess } from '@nocobase/authorization/core';

export const ORDERS_PAGE = pageAccess('sales.orders');
export const ORDERS_VIEW = actionAccess('orders', 'view');
export const ORDERS_CREATE = actionAccess('orders', 'create');
export const ORDERS_EDIT = actionAccess('orders', 'edit');
export const ORDERS_APPROVE = actionAccess('orders', 'approve');
```

Enregistrez à la fois la ressource d'autorisation et le type de notification destiné aux utilisateurs dans `server/providers/orders.ts` (`boot()`), puis ajoutez `OrdersProvider` au tableau exporté par `server/providers/index.ts` :

```ts
// server/providers/orders.ts
import { authorizationToken } from '@nocobase/app-plugin-authorization/server';
import { notificationTemplateRegistryToken } from '@nocobase/app-plugin-notification/server';
import type { Application } from '@nocobase/app-server/application';
import { ServiceProvider } from '@nocobase/service-provider';

// ns doit correspondre à package.json#name à la racine et exister dans client/locales/{en-US,zh-CN}.ts
const label = (key: string) => ({ key, ns: 'my-app' });

export default class OrdersProvider extends ServiceProvider<Application> {
  readonly name = 'app.orders';

  override async boot(): Promise<void> {
    const authz = this.app.container.resolve(authorizationToken);
    authz.resources.define({
      id: 'orders',
      title: label('orders.title'),
      usedOn: ['sales.orders'],
      collection: 'orders',
      recordAccess: ['recordsIOwn', 'allRecords', 'customFilter'],
      actions: {
        view: { title: label('orders.actions.view'), defaultFor: ['sales.orders'], agentDefault: true },
        create: { title: label('orders.actions.create'), requires: ['view'] },
        edit: { title: label('orders.actions.edit'), requires: ['view'] },
        approve: {
          title: label('orders.actions.approve'),
          requires: ['view'],
          on: 'update',
          risk: 'sensitive',
        },
      },
    });

    if (this.app.container.has(notificationTemplateRegistryToken)) {
      const templates = this.app.container.resolve(notificationTemplateRegistryToken);
      templates.register({
        id: 'orders.approved',
        contributor: 'my-app',
        category: 'Commandes',
        name: "Résultat d'approbation de commande",
        trigger: "Lorsqu'une commande commerciale en attente est approuvée ou renvoyée",
        recipients: 'Le commercial responsable de la commande',
        businessRule: 'Envoyée après la validation transactionnelle du changement de statut',
        locales: ['en-US', 'zh-CN'],
        languagePolicy: "Utilise la préférence de chaque destinataire, avec repli sur la langue par défaut de l'application",
        variables: [
          { name: 'orderNo', description: 'Numéro de commande commerciale' },
          { name: 'decision', description: "Décision d'approbation (approved ou draft)" },
        ],
        channels: { 'in-app': 'required', email: 'on' },
        content: ({ locale, data }) => {
          const orderNo = String(data.orderNo ?? '');
          const decision = String(data.decision ?? '');
          if (locale === 'zh-CN') {
            return {
              title: `订单 ${orderNo} 审批结果更新`,
              body: `订单 ${orderNo} 状态已变更为 ${decision}。`,
            };
          }
          return {
            title: `Order ${orderNo} ${decision}`,
            body: `Order ${orderNo} status changed to ${decision}.`,
          };
        },
        sample: { orderNo: 'SO-2026-0001', decision: 'approved' },
      });
    }
  }
}
```

Conventions essentielles lors de la définition de ressources :

- **Espace de noms et libellés d'actions** : définissez `ns` à l'identique de `package.json#name` à la racine et fournissez les traductions dans `client/locales/en-US.ts` et `client/locales/zh-CN.ts`. Limitez les libellés d'actions à des verbes génériques courts (`View`, `Create`, `Edit`, `Approve`) sans répéter le nom de la ressource.
- **Portées d'enregistrements automatiques** : associer `collection: 'orders'` permet aux administrateurs d'affecter `recordsIOwn` aux commerciaux et `allRecords` aux responsables commerciaux dans **System settings > Roles & permissions**.
- **Isolation des actions sensibles** : marquer `approve` avec `on: 'update'` et `risk: 'sensitive'` affiche un badge sensible dans l'éditeur de rôles et empêche les modèles de sélection globale de l'accorder par inadvertance.

Voir [Autorisation](../server/authorization.md) et [Notifications](../server/notifications.md).

## Routes serveur, OpenAPI et actions métier

`server/routes/orders.ts` enregistre les endpoints `/api/orders` à l'aide de `defineApiRoutes()` et est ajouté dans `server/routes/index.ts`.

### Déclarer des routes protégées de liste et d'approbation

Chaque route doit combiner authentification, autorisation, métadonnées OpenAPI et métadonnées CLI. En particulier, toute route déclarant `{ runToken: [] }` dans `security` doit inclure `...cliRoute({ action: '...' })`, faute de quoi `pnpm nocobase openapi check` échoue :

```ts
// server/routes/orders.ts
import { authenticationToken, type AuthEnv } from '@nocobase/app-plugin-authentication/server';
import { authorizationToken, type AuthorizationEnv } from '@nocobase/app-plugin-authorization/server';
import { notificationServiceToken } from '@nocobase/app-plugin-notification/server';
import type { Application } from '@nocobase/app-server/application';
import {
  ApiError,
  apiErrorHandler,
  apiErrorResponses,
  apiValidator,
  cliRoute,
  dataResponse,
  defineApiRoutes,
  describeRoute,
  listResponse,
  type AppApiRouteContribution,
} from '@nocobase/app-server/router';
import { databaseManagerToken, isDatabaseError, type FilterBuilder } from '@nocobase/db';
import { Hono } from 'hono';
import { z } from 'zod';
import { ORDERS_APPROVE, ORDERS_VIEW } from '../../shared/access.js';

const OrderSchema = z
  .object({
    id: z.string(),
    orderNo: z.string(),
    customerName: z.string(),
    amount: z.union([z.number(), z.string()]),
    discount: z.union([z.number(), z.string()]),
    status: z.enum(['draft', 'pending', 'approved', 'shipped', 'completed']),
    ownerId: z.string(),
    branch: z.string(),
    orderDate: z.string(),
  })
  .meta({ ref: 'Order' });

const ListQuery = z.object({
  status: z.enum(['draft', 'pending', 'approved', 'shipped', 'completed']).optional(),
  branch: z.string().trim().max(64).optional(),
  q: z.string().trim().max(100).optional(),
});

const ApproveBody = z.strictObject({
  decision: z.enum(['approved', 'draft']),
});

const ORDER_SECURITY = [{ cookieAuth: [] }, { apiKeyAuth: [] }, { runToken: [] }];

export const orderRoutes: AppApiRouteContribution<Application> = defineApiRoutes((app) => {
  const router = new Hono<AuthEnv & AuthorizationEnv>();
  router.onError(apiErrorHandler);

  const db = app.container.resolve(databaseManagerToken);
  const auth = app.container.resolve(authenticationToken);
  const authz = app.container.resolve(authorizationToken);
  const notification = app.container.resolve(notificationServiceToken);

  // Limite le middleware d'authentification à ce module plutôt qu'au joker '*'
  router.use('/orders', auth.required({ scopedKeys: true }));
  router.use('/orders/*', auth.required({ scopedKeys: true }));

  router.get(
    '/orders',
    authz.guard(ORDERS_VIEW),
    describeRoute({
      tags: ['Orders'],
      operationId: 'listOrders',
      summary: 'Lister les commandes commerciales',
      security: ORDER_SECURITY,
      ...cliRoute({ action: 'orders/view' }),
      responses: { 200: listResponse(OrderSchema), ...apiErrorResponses },
    }),
    apiValidator('query', ListQuery),
    async (c) => {
      const policy = await c.var.authz.policy(ORDERS_VIEW);
      const { status, branch, q } = c.req.valid('query');
      const repo = db.repository('orders').withPolicy(policy);
      const criteria = {
        filter: (f: FilterBuilder) =>
          f.and([
            ...(status ? [f.string('status').eq(status)] : []),
            ...(branch ? [f.string('branch').eq(branch)] : []),
            ...(q
              ? [f.or([f.string('orderNo').includes(q), f.string('customerName').includes(q)])]
              : []),
          ]),
      };
      const [rows, total] = await Promise.all([
        repo.findMany({ ...criteria, limit: 100 }),
        repo.count(criteria),
      ]);
      return c.json({ data: rows, meta: { total } });
    },
  );
```

- **Importez l'authentification serveur depuis `@nocobase/app-plugin-authentication/server`** : limitez toujours les imports serveur au sous-chemin `/server`.
- **Nommez les schémas de réponse avec `.meta({ ref: 'Order' })`** : génère des schémas de composants OpenAPI réutilisables plutôt que des blocs `z.record(...)` non typés.
- **Résolvez les services une seule fois à l'initialisation** : `db`, `auth`, `authz` et `notification` sont résolus une fois dans la fabrique de routes, et `findMany()` comme `count()` partagent la même `policy`.

### Mises à jour transactionnelles, contrôle de concurrence et notifications

Les mutations d'approbation associent préconditions d'état, gestion de la concurrence et notifications post-commit. Transmettez toujours la propriété obligatoire `domain` à `new ApiError(...)`, et traduisez `RECORD_NOT_FOUND` issu d'un `updateOne({ filter: { id, status: 'pending' } })` conditionnel en `400 FAILED_PRECONDITION` afin que deux approbations simultanées signalent un conflit de précondition plutôt qu'une erreur `404` :

```ts
  router.post(
    '/orders/:id/approve',
    authz.guard(ORDERS_APPROVE),
    describeRoute({
      tags: ['Orders'],
      operationId: 'approveOrder',
      summary: 'Approuver ou renvoyer une commande commerciale',
      security: ORDER_SECURITY,
      ...cliRoute({ action: 'orders/approve', command: 'orders approve' }),
      responses: { 200: dataResponse(OrderSchema), ...apiErrorResponses },
    }),
    apiValidator('json', ApproveBody),
    async (c) => {
      const policy = await c.var.authz.policy(ORDERS_APPROVE);
      const id = c.req.param('id');
      const { decision: nextStatus } = c.req.valid('json');

      const updated = await db.transaction(async (tx) => {
        const repo = tx.repository('orders').withPolicy(policy);
        const current = await repo.findOne({ filter: { id } });
        if (!current) {
          throw new ApiError({
            status: 'NOT_FOUND',
            domain: 'orders',
            reason: 'ORDER_NOT_FOUND',
            message: 'Commande introuvable.',
          });
        }
        if (current.status !== 'pending') {
          throw new ApiError({
            status: 'FAILED_PRECONDITION',
            domain: 'orders',
            reason: 'ORDER_NOT_PENDING',
            message: 'Seules les commandes en attente peuvent être approuvées.',
          });
        }

        let record: Record<string, unknown>;
        try {
          ({ record } = await repo.updateOne({
            filter: { id, status: 'pending' },
            values: { status: nextStatus },
          }));
        } catch (error) {
          if (isDatabaseError(error, 'RECORD_NOT_FOUND')) {
            throw new ApiError({
              status: 'FAILED_PRECONDITION',
              domain: 'orders',
              reason: 'ORDER_NOT_PENDING',
              message: "Le statut de la commande a changé avant la fin de l'approbation.",
            });
          }
          throw error;
        }

        // Déclenche les notifications dans afterCommit afin qu'une transaction annulée ne notifie jamais
        tx.afterCommit(() =>
          notification.notify('orders.approved', {
            to: [String(current.ownerId)],
            data: { orderNo: String(current.orderNo), decision: nextStatus },
            target: { type: 'route', path: `/orders/${id}` },
            source: { type: 'sales.order', referenceId: id },
            idempotencyKey: `order-approval:${id}:${nextStatus}`,
          }),
        );
        return record;
      });

      return c.json({ data: updated });
    },
  );

  return router;
});
```

Appeler `notification.notify('orders.approved', ...)` plutôt que la méthode bas niveau `notification.send()` respecte les modèles enregistrés, les langues des destinataires et leurs préférences de canal, tandis que `idempotencyKey` évite les envois en double lors d'une nouvelle tentative. Voir [Routes HTTP](../server/routes.md), [Repositories](../database/repositories.md) et [Transactions](../database/transactions.md).

## Routes client, pages et interface sensible aux permissions

Relier la page au shell applicatif et à l'état d'autorisation s'effectue en deux étapes.

### Enregistrer les routes et les entrées de menu

Ajoutez la route des commandes dans `defineAppRoutes([...])` dans `client/routes.ts`, en réutilisant `ORDERS_PAGE` depuis `shared/access.ts` :

```ts
// client/routes.ts
import { ShoppingCart } from 'lucide-react';
import { ORDERS_PAGE } from '../shared/access.js';

{
  name: 'orders',
  path: '/orders',
  auth: 'required',
  authz: ORDERS_PAGE,
  navigation: { title: 'navigation.orders', icon: ShoppingCart },
  componentLoader: () => import('./pages/orders/index.js'),
}
```

- Omettez tout préfixe de chemin de déploiement (comme `/main`) dans `path` ; le runtime client le préfixe automatiquement.
- Définir `authz: ORDERS_PAGE` filtre le menu latéral par utilisateur et expose la page dans **Roles & permissions > Page access**.

### Appeler les API, contrôler l'affichage des boutons et afficher des retours

Dans `client/pages/orders/index.tsx`, appelez les API via `useApiClient()`, déstructurez `can` depuis `useCan()`, protégez les mutations avec `useSubmission()` et signalez les résultats avec `useToaster()` :

```tsx
import { useApiClient, useSubmission, useToaster } from '@nocobase/app-client';
import { useCan } from '@nocobase/app-plugin-authorization/client';
import { ORDERS_APPROVE, ORDERS_CREATE } from '../../shared/access.js';

interface OrderRow {
  id: string;
  orderNo: string;
  customerName: string;
  status: string;
}

const api = useApiClient();
const toaster = useToaster();
const { can: canCreate } = useCan(ORDERS_CREATE);
const { can: canApprove } = useCan(ORDERS_APPROVE);

// ApiClient utilise api.request() avec `query` (et non `params`)
async function fetchOrders(filters: { status?: string; branch?: string; q?: string }, signal?: AbortSignal) {
  return api.request<{ data: OrderRow[]; meta: { total: number } }>({
    path: 'orders',
    query: filters,
    signal,
  });
}

const approveSubmission = useSubmission(async (orderId: string) => {
  await api.request({
    method: 'POST',
    path: `orders/${orderId}/approve`,
    json: { decision: 'approved' },
  });
});

async function handleApprove(order: OrderRow) {
  try {
    await approveSubmission.run(order.id);
    toaster.show({ type: 'success', title: `Commande ${order.orderNo} approuvée.` });
  } catch (error) {
    toaster.show({
      type: 'error',
      title: error instanceof Error ? error.message : "Impossible d'approuver la commande.",
    });
  }
}
```

Attention à trois pièges courants :

- **`ApiClient` n'expose pas de méthodes utilitaires `.get()` ou `.post()`** : utilisez toujours `api.request({ method, path, query, json, signal })` avec des chemins relatifs à `/api`.
- **`useCan()` renvoie `{ can, isPending, error, retry }`** : déstructurez `can` (par exemple `const { can: canApprove } = useCan(ORDERS_APPROVE)`) au lieu de traiter l'objet retourné comme un booléen. `can` vaut `false` par défaut (fermé par défaut) pendant le chargement ou en cas d'erreur.
- **Signalez chaque action soumise via `useToaster()`** : ne créez pas de bannière d'alerte personnalisée et n'ajoutez pas de bordures colorées aux toasts.

Voir [Pages et menus](../client/pages-and-menus.md), [Authentification client](../client/auth.md) et [Requêtes API](../client/api-requests.md).

## Contrôles statiques et tests automatisés

Avant de finaliser une fonctionnalité, ajoutez les traductions, écrivez les tests et lancez les contrôles d'ingénierie :

- **Couverture des locales** : ajoutez `navigation.orders` et les clés d'actions de la ressource dans `client/locales/en-US.ts` et `client/locales/zh-CN.ts` (ne modifiez jamais `client/locales/system/`), puis vérifiez la couverture avec `pnpm test tests/client/app-locale-coverage.test.ts`.
- **Tests d'intégration serveur** : dans `tests/server/orders.test.ts`, utilisez `createAppTest` depuis `@nocobase/app-testing/server` avec des comptes standards **commercial** et **responsable commercial** (et non un administrateur root) pour vérifier quatre parcours : `401` sans authentification, isolation des enregistrements du commercial et `403` sur l'approbation, approbation par le responsable mettant à jour le statut et créant une notification, et double approbation renvoyant `400 FAILED_PRECONDITION`.
- **Garde de sécurité d'attribution** : le modèle par défaut inclut `tests/server/authorization-assignment-safety.test.ts`, qui contrôle les nouvelles ressources et préréglages contre l'élévation de privilèges.
- **Commandes de vérification** :

```bash
pnpm nocobase db apply              # Appliquer les migrations et actualiser les métadonnées des collections
pnpm nocobase authorization check   # Valider les pages, ressources et gardes de routes
pnpm nocobase openapi check         # Valider describeRoute, les schémas et les métadonnées cliRoute
pnpm lint                           # Exécuter ESLint et les contrôles UI scripts/lint-ui.mjs
pnpm test tests/server/orders.test.ts
pnpm check                          # Porte d'ingénierie complète avant commit
```

Pour tous les utilitaires de test et le débogage local, voir [Tests](../testing.md). Pour approfondir chaque couche individuellement, poursuivez avec [Services et conteneur](../server/services-and-container.md), [Routes HTTP](../server/routes.md) et [CLI applicative](../cli/app-cli.md).

## Étapes suivantes

- Approfondir la modélisation des tables, les relations et les migrations versionnées : [Collections et champs](../database/collections.md), [Migrations de base de données](../database/migrations.md)
- Structurer les services métier, les routes HTTP et les gardes d’autorisation : [Services et conteneur](../server/services-and-container.md), [Routes](../server/routes.md), [Autorisation](../server/authorization.md)
- Développer les pages frontend, menus et requêtes API typées : [Pages et menus](../client/pages-and-menus.md), [Requêtes API](../client/api-requests.md)
- Mettre en place les tests d’intégration Vitest isolés et E2E Playwright : [Tests](../testing.md)
