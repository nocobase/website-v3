---
title: Créer votre premier portail
metaDescription: "Construisez un portail Inventory de bout en bout dans une application NocoBase 3 Enterprise existante : générez la structure avec @nocobase/create-portal, déclarez une ressource métier sur la surface du portail, ajoutez une route API protégée et une page TanStack Query, installez, autorisez et lancez les vérifications."
---

Ce guide pas à pas construit un portail `inventory` complet dans une application NocoBase 3 Enterprise existante. Vous allez générer l'ossature du portail, déclarer une ressource métier sur sa surface d'autorisation, ajouter une route API protégée, raccorder une page Materials avec TanStack Query et ses traductions, puis vérifier l'installation, les permissions et les contrôles statiques.

Pour rester concentré sur les contrats de portail, l'API renvoie d'abord des articles d'exemple statiques. Lorsque vous serez prêt à persister les enregistrements dans une collection en base de données, poursuivez avec [Extensions base de données](../extensions/database.md).

## 1. Vérifier les prérequis et générer la structure du portail

Confirmez que votre projet cible est une application NocoBase 3 Enterprise installée dans laquelle `@nocobase/app-plugin-multi-portal` est déclaré dans les `dependencies` du `package.json` racine et enregistré dans `client/plugins.ts` ainsi que dans `server/plugins.ts`. Si vous ne disposez pas encore d'une application Enterprise prête, commencez par [Créer et démarrer une application](../../../manual/start/create-and-start.md) et le [guide Multi-portal](../../../manual/platform/multi-portal.md).

**Exécutez toutes les commandes ci-dessous depuis la racine de l'application ; tous les chemins de fichiers sont relatifs à cette racine.** Prévisualisez d'abord le manifeste, les fichiers générés et les modifications à la racine avec `--dry-run --json`, puis lancez la commande sans `--dry-run` pour créer le portail :

```bash
# Prévisualiser le plan sans écrire sur le disque
pnpm create @nocobase/portal@beta inventory \
  --title 'en-US=Inventory' --title 'zh-CN=库存管理' \
  --description 'en-US=Manage materials and stock.' \
  --description 'zh-CN=管理物料与库存。' \
  --icon Warehouse --tone 1 \
  --dry-run --json

# Créer les fichiers, installer les dépendances et enregistrer les points d'entrée Client/Serveur
pnpm create @nocobase/portal@beta inventory \
  --title 'en-US=Inventory' --title 'zh-CN=库存管理' \
  --description 'en-US=Manage materials and stock.' \
  --description 'zh-CN=管理物料与库存。' \
  --icon Warehouse --tone 1
```

Par défaut, `@nocobase/create-portal` exécute automatiquement cinq étapes :

- Génère `packages/app-portal-inventory/` (`@nocobase/app-portal-inventory`) à partir du modèle `minimal`, incluant une page d'aperçu initiale (`client/pages/overview.tsx`), une route d'exemple fonctionnelle (`GET /api/portals/inventory/summary`) et le seed d'installation unique `database/main/seeds/portal_inventory_installation.ts` (qui appelle `seedPortalInstallation(context, manifest, false)` afin que le portail démarre non installé).
- Ajoute `packages/*` à `pnpm-workspace.yaml` et `"@nocobase/app-portal-inventory": "workspace:*"` au `package.json` racine de l'application.
- Exécute `pnpm install` à la racine de l'application.
- Exécute `pnpm nocobase plugin register @nocobase/app-portal-inventory --no-install --json`, ajoutant `./client` à `client/plugins.ts` et `./server` à `server/plugins.ts` (après `@nocobase/app-plugin-multi-portal`).
- Formate le paquet généré avec `pnpm --filter @nocobase/app-portal-inventory format`.

Passez `--no-install` si vous souhaitez uniquement générer les fichiers sources et exécuter vous-même les commandes `pnpm install`, `plugin register` et `check` affichées. Consultez la [référence CLI](../../reference/cli.md) pour tous les drapeaux du générateur.

## 2. Déclarer une ressource métier sur la surface du portail

Modifiez `packages/app-portal-inventory/server/access.ts` pour conserver les constantes générées `PORTAL_ID` et `OVERVIEW` tout en ajoutant `MATERIALS_RESOURCE` et `MATERIALS` :

```ts
import { actionAccess, type AccessCheck } from '@nocobase/authorization/core';
import { portalFromPackage } from '@nocobase/app-plugin-multi-portal/shared';
import manifest from '../package.json' with { type: 'json' };

export const PORTAL_ID: string = portalFromPackage(manifest).id;

export const OVERVIEW_RESOURCE = 'inventory.overview';
export const OVERVIEW: { readonly view: AccessCheck<'resource'> } = {
  view: actionAccess(OVERVIEW_RESOURCE, 'view'),
};

export const MATERIALS_RESOURCE = 'inventory.materials';
export const MATERIALS: { readonly view: AccessCheck<'resource'> } = {
  view: actionAccess(MATERIALS_RESOURCE, 'view'),
};
```

Ensuite, mettez à jour `packages/app-portal-inventory/server/providers/portal-provider.ts` pour définir `MATERIALS_RESOURCE` sur `portalSurface(PORTAL_ID)` dans `boot()` :

```ts
import { ServiceProvider } from '@nocobase/service-provider';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { authorizationToken } from '@nocobase/app-plugin-authorization/server';
import { portalCenterServiceToken } from '@nocobase/app-plugin-multi-portal/server';
import {
  portalFromPackage,
  portalSurface,
} from '@nocobase/app-plugin-multi-portal/shared';
import manifest from '../../package.json' with { type: 'json' };
import { MATERIALS_RESOURCE, OVERVIEW_RESOURCE, PORTAL_ID } from '../access.js';

export class PortalProvider extends ServiceProvider<AppPluginApplication> {
  public readonly name: string = '@nocobase/app-portal-inventory';

  public override register(): void {
    this.app.container
      .resolve(portalCenterServiceToken)
      .register({ ...portalFromPackage(manifest), defaultInstalled: false });
  }

  public override async boot(): Promise<void> {
    const authz = this.app.container.resolve(authorizationToken);
    const surface = portalSurface(PORTAL_ID);

    authz.resources.define({
      id: OVERVIEW_RESOURCE,
      surface,
      title: 'Overview',
      description: 'The portal summary.',
      actions: { view: { title: 'View' } },
    });

    authz.resources.define({
      id: MATERIALS_RESOURCE,
      surface,
      title: 'Materials',
      usedOn: [`portal:${PORTAL_ID}/materials`],
      actions: { view: { title: 'View' } },
    });
  }
}
```

- Appeler `register({ ...portalFromPackage(manifest), defaultInstalled: false })` sur `portalCenterServiceToken` dans `register()` enregistre automatiquement la surface d'autorisation du portail `portalSurface(PORTAL_ID)` (`portal:@nocobase/app-portal-inventory`).
- Chaque action définie sur cette surface vérifie automatiquement que le portail est habilité, installé et activé, et que l'appelant détient l'interrupteur principal `portalAccess(PORTAL_ID)`, aussi bien pour les utilisateurs interactifs que pour les clés API et les agents.
- `usedOn` relie la ressource à l'identifiant de page qualifié `` `portal:${PORTAL_ID}/materials` `` afin que l'onglet **Portals** de l'éditeur de rôles signale les permissions de consultation manquantes lorsqu'un rôle ouvre la page sans l'opération correspondante.

## 3. Ajouter une route API métier protégée

Mettez à jour `packages/app-portal-inventory/server/routes.ts` pour ajouter `GET /materials` dans `definePortalApiRoutes` (servie sur `/api/portals/inventory/materials`) :

```ts
import {
  apiErrorResponses,
  dataResponse,
  describeRoute,
  listResponse,
  type AppApiRouteContribution,
} from '@nocobase/app-server/router';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { authorizationToken } from '@nocobase/app-plugin-authorization/server';
import {
  definePortalApiRoutes,
  type PortalApiEnv,
} from '@nocobase/app-plugin-multi-portal/server/http';
import { Hono } from 'hono';
import { z } from 'zod';
import manifest from '../package.json' with { type: 'json' };
import {
  MATERIALS,
  MATERIALS_RESOURCE,
  OVERVIEW,
  OVERVIEW_RESOURCE,
} from './access.js';

const summarySchema = z.object({
  portal: z.string().meta({ description: 'Identifiant du portail.' }),
});

const materialSchema = z.object({
  id: z.string().meta({ description: 'Identifiant du matériel.' }),
  sku: z.string().meta({ description: 'Référence SKU du matériel.' }),
  name: z.string().meta({ description: 'Nom du matériel.' }),
  quantity: z.number().int().meta({ description: 'Quantité en stock.' }),
});

const sampleMaterials = [
  { id: 'mat-1', sku: 'SKU-1001', name: 'Aluminum Plate', quantity: 120 },
  { id: 'mat-2', sku: 'SKU-1002', name: 'Steel Bolt M8', quantity: 540 },
] as const;

const routes: AppApiRouteContribution<AppPluginApplication> =
  definePortalApiRoutes({
    manifest,
    createRouter: ({ container }) => {
      const authz = container.resolve(authorizationToken);
      return new Hono<PortalApiEnv>()
        .get(
          '/summary',
          authz.guard(OVERVIEW.view),
          describeRoute({
            tags: ['Inventory'],
            operationId: 'inventoryGetSummary',
            summary: 'Obtenir le résumé du portail',
            description: `Nécessite l'action view sur ${OVERVIEW_RESOURCE}.`,
            responses: {
              200: dataResponse(summarySchema),
              ...apiErrorResponses,
            },
          }),
          (c) => c.json({ data: { portal: c.var.portal.id } }),
        )
        .get(
          '/materials',
          authz.guard(MATERIALS.view),
          describeRoute({
            tags: ['Inventory'],
            operationId: 'inventoryListMaterials',
            summary: 'Lister les matériels',
            description: `Nécessite l'action view sur ${MATERIALS_RESOURCE}.`,
            responses: {
              200: listResponse(materialSchema),
              ...apiErrorResponses,
            },
          }),
          (c) =>
            c.json({
              data: sampleMaterials,
              meta: { total: sampleMaterials.length },
            }),
        );
    },
  });

export default routes;
```

- Écrivez des chemins relatifs à `/api/portals/inventory` (`/materials`, jamais `/inventory/materials` ni `/api/...`).
- Avant de transmettre la requête, le dispatcher Multi-portal vérifie l'authentification (`401`), l'installation du portail (`404`), son état d'activation, l'habilitation hôte et l'interrupteur principal du portail (`403`), puis place le descripteur du portail courant dans `c.var.portal`.
- Chaque endpoint métier protège néanmoins sa propre action métier avec `authz.guard(...)` plutôt que de vérifier un droit d'accès à une page. Lors d'une lecture dans une collection en base de données, appliquez les politiques d'enregistrements via `const policy = await c.var.authz.policy(MATERIALS.view)` et `repository.withPolicy(policy)`.
- Le démarrage vérifie que chaque `operationId` commence par la clé du portail en camelCase suivie d'un verbe débutant par une majuscule (`inventoryListMaterials`).

## 4. Ajouter la page Materials, sa route et ses traductions

La liste de cette page utilise `DataTable`, le composant que la vérification du portail exige pour les listes d'enregistrements. Un portail n'importe des composants que depuis son propre paquet : copiez donc `DataTable` et les composants dont il dépend depuis l'application :

```bash
mkdir -p packages/app-portal-inventory/client/components/ui
cp -R client/components/data-table packages/app-portal-inventory/client/components/
cp client/components/{brand-loading-mark.tsx,brand-mark-geometry.ts,list-feedback.tsx,loading.tsx,pending-button.tsx} \
  packages/app-portal-inventory/client/components/
cp client/components/ui/{alert,button,drawer,dropdown-menu,empty,input-group,input,popover,select,table,textarea}.tsx \
  packages/app-portal-inventory/client/components/ui/
```

Les composants copiés sont des fichiers source shadcn/ui : ils exportent des variantes à côté des composants et n'indiquent pas explicitement les types de retour. Autorisez ces deux points dans le paquet du portail. Remplacez `packages/app-portal-inventory/oxlint.config.ts` par le contenu suivant, qui applique les mêmes exceptions que l'application :

```ts
import {
  createClientLibraryConfig,
  createShadcnRegistryConfig,
} from '@nocobase/dev-config/oxlint';

export default createClientLibraryConfig({
  overrides: createShadcnRegistryConfig(),
});
```

Ajoutez ensuite `isolatedDeclarations` aux `compilerOptions` de `packages/app-portal-inventory/tsconfig.json`, en conservant les autres options :

```json
{
  "compilerOptions": {
    "isolatedDeclarations": false
  }
}
```

Déclarez ensuite les paquets client importés par la page et ces composants. Dans `packages/app-portal-inventory/package.json`, ajoutez `@base-ui/react`, `@tanstack/react-query`, `@tanstack/react-table`, `class-variance-authority`, `cn`, `lucide-react`, `react` et `react-router` à `peerDependencies`, en reprenant chaque plage de versions du `package.json` racine de l'application. Exécutez enfin `pnpm install` à la racine de l'application.

Créez `packages/app-portal-inventory/client/pages/materials.tsx` en utilisant `usePortalApi()` et `api.portalQueryKey('materials')` avec TanStack Query :

```tsx
import type { ReactElement } from 'react';
import type { ColumnDef } from '@tanstack/react-table';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from '@nocobase/i18n/client';
import {
  usePortal,
  usePortalApi,
} from '@nocobase/app-plugin-multi-portal/client/layout';
import { PortalPage } from '@nocobase/app-plugin-multi-portal/client/page';
import { DataTable } from '#components/data-table/data-table';

interface Material {
  readonly id: string;
  readonly sku: string;
  readonly name: string;
  readonly quantity: number;
}

export default function MaterialsPage(): ReactElement | null {
  const { t } = useTranslation('@nocobase/app-portal-inventory');
  const portal = usePortal()?.portal;
  const api = usePortalApi();

  const { data, isPending, isError } = useQuery({
    queryKey: api.portalQueryKey('materials'),
    queryFn: ({ signal }) =>
      api.request<{ data: Material[]; meta: { total: number } }>({
        path: 'materials',
        signal,
      }),
  });

  if (!portal) return null;

  const columns: ColumnDef<Material>[] = [
    { accessorKey: 'name', header: t('name') },
    { accessorKey: 'sku', header: t('sku') },
    {
      accessorKey: 'quantity',
      header: t('quantity'),
      cell: ({ row }) => (
        <span className='tabular-nums'>{row.original.quantity}</span>
      ),
    },
  ];

  return (
    <PortalPage portal={portal} title={t('materials')}>
      {isPending ? (
        <p role='status' className='text-sm text-muted-foreground'>
          {t('loading')}
        </p>
      ) : isError ? (
        <p role='alert' className='text-sm text-destructive'>
          {t('loadFailed')}
        </p>
      ) : (
        <DataTable
          columns={columns}
          data={data.data}
          getRowId={(item) => item.id}
          pagination={false}
        />
      )}
    </PortalPage>
  );
}
```

Raccordez la nouvelle route dans `packages/app-portal-inventory/client/routes.ts` avec `definePortalRoutes` et `pageAccess('materials')` :

```ts
import type { AppClientRouteContribution } from '@nocobase/app-client/plugins';
import { ChartNoAxesCombined, Package } from 'lucide-react';
import {
  definePortalRoutes,
  pageAccess,
} from '@nocobase/app-plugin-multi-portal/client/routes';
import manifest from '../package.json' with { type: 'json' };

const routes: AppClientRouteContribution = definePortalRoutes({
  manifest,
  layout: () => import('./layout.js'),
  routes: [
    {
      name: 'overview',
      path: '',
      authz: pageAccess('overview'),
      navigation: { title: 'overview', icon: ChartNoAxesCombined },
      breadcrumb: { title: 'overview' },
      componentLoader: () => import('./pages/overview.js'),
    },
    {
      name: 'materials',
      path: 'materials',
      authz: pageAccess('materials'),
      navigation: { title: 'materials', icon: Package },
      breadcrumb: { title: 'materials' },
      componentLoader: () => import('./pages/materials.js'),
    },
  ],
});

export default routes;
```

Mettez à jour `packages/app-portal-inventory/client/locales/index.ts` pour ajouter les traductions du titre de la page, des états de chargement et des en-têtes de colonnes tout en conservant les 12 clés de locales prises en charge enregistrées pour `locales check` (complétez les locales restantes avant la mise en production) :

```ts
import type { LocaleLoaders } from '@nocobase/i18n';

const supportedLocales = [
  'en-US',
  'zh-CN',
  'zh-TW',
  'ja-JP',
  'de-DE',
  'es-ES',
  'fr-FR',
  'pt-BR',
  'vi-VN',
  'id-ID',
  'ko-KR',
  'ru-RU',
] as const;

const messages: Record<string, Record<string, string>> = {
  'en-US': {
    overview: 'Overview',
    addPages:
      'Add each page of this portal in client/routes.ts, starting from the matching page of the UI reference.',
    materials: 'Materials',
    loading: 'Loading materials…',
    loadFailed: 'Could not load materials. Please try again.',
    name: 'Name',
    sku: 'SKU',
    quantity: 'Quantity',
  },
  'zh-CN': {
    overview: '概览',
    addPages:
      '在 client/routes.ts 中为门户添加页面，每个页面从 UI 参考中对应类型的页面开始。',
    materials: '物料清单',
    loading: '正在加载物料…',
    loadFailed: '物料加载失败，请重试。',
    name: '名称',
    sku: 'SKU',
    quantity: '库存数量',
  },
  'ja-JP': {
    overview: '概要',
    addPages:
      'client/routes.ts でポータルのページを追加します。各ページは、UI リファレンスにある同種のページをもとに作成します。',
    materials: '資材一覧',
    loading: '資材を読み込み中…',
    loadFailed: '資材を読み込めませんでした。再試行してください。',
    name: '名称',
    sku: 'SKU',
    quantity: '在庫数',
  },
};

const locales: LocaleLoaders = Object.fromEntries(
  supportedLocales.map((locale) => [
    locale,
    async () => ({ default: messages[locale] ?? messages['en-US'] }),
  ]),
);

export default locales;
```

## 5. Installer, autoriser et vérifier

Appliquez les tâches de base de données en attente (afin que `portal_inventory_installation` enregistre l'état initial non installé du nouveau portail), puis démarrez ou redémarrez le serveur de développement :

```bash
pnpm nocobase db apply
pnpm dev
```

Vérifiez ensuite le portail dans le navigateur :

1. **Installer le portail** : connectez-vous en tant qu'administrateur, ouvrez **System settings › Portals**, repérez **Inventory** (les nouveaux portails démarrent non installés) et cliquez sur **Install** dans son menu d'actions.
2. **Attribuer les permissions au rôle** : ouvrez **System settings › Roles & permissions**, sélectionnez un rôle, ouvrez l'onglet **Portals** et choisissez **Inventory** :
   - Activez l'**interrupteur principal du portail** ;
   - Sous **Page access**, accordez **Overview** et **Materials** (ou activez **All pages**) ;
   - Sous **Business operations**, accordez **Materials › View** (et **Overview › View** si vous appelez `/summary`).
3. **Ouvrir le portail** : entrez dans **Inventory** depuis **My portals** ou ouvrez `/portals/inventory`, passez sur **Materials** dans la barre latérale du portail et vérifiez que la liste s'affiche à partir de `GET /api/portals/inventory/materials`.

Enfin, exécutez le contrôle du paquet de portail, la vérification statique d'autorisation et le contrôle OpenAPI complet depuis la racine de l'application (`--all` inclut les routes des plugins et portails dans le contrôle OpenAPI) :

```bash
pnpm --filter @nocobase/app-portal-inventory check
pnpm nocobase authorization check
pnpm nocobase openapi check --all
```

La réussite de ces trois contrôles confirme que le lint, les règles de composants UI, le formatage, les déclarations TypeScript, les sorties de build, les liaisons d'autorisation pages/ressources et les déclarations OpenAPI sont tous valides.

## Étapes suivantes

- Consulter l'arborescence complète, les règles de métadonnées `package.json` et les frontières de dépendances : [Structure d'un portail](portal-structure.md)
- Personnaliser la mise en page, la navigation et les appels client `usePortalApi()` : [Extensions client](../extensions/client.md)
- Maîtriser les conventions d'API de portail, les domaines d'erreur et les services serveur : [Extensions serveur](../extensions/server.md)
- Approfondir l'interrupteur principal, les politiques d'enregistrements et les limites des clés API : [Permissions et limites](../permissions-and-isolation.md)
