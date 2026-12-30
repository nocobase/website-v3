---
title: Permissions et limites
metaDescription: "Mettez en œuvre le contrôle d'accès des portails sur le moteur d'autorisation unifié de NocoBase 3 : modèle en cinq couches, application automatique de l'interrupteur principal portalAccess, droits de pages definePortalRoutes, ressources portalSurface et politiques par ligne, limites des clés API et des agents, et frontières d'isolation."
---

Multi-portal s'appuie directement sur les comptes, les rôles et le moteur d'autorisation unifié de l'application : aucun système d'identité distinct n'est nécessaire. Au-dessus du modèle **accès aux pages × opérations métier** de l'application, chaque portail ajoute un unique **interrupteur principal** et isole l'ensemble de ses opérations métier sur une `surface` d'autorisation dédiée. Pour les concepts fondamentaux d'autorisation, consultez [Autorisation](../app/server/authorization.md) et [Authentification et autorisation](../app/client/auth.md) ; pour le raccordement des endpoints, consultez [Extensions serveur](extensions/server.md).

## Modèle d'accès en cinq couches et interrupteur principal

L'accès aux portails est appliqué sur cinq couches distinctes :

| Couche | Identifiant et mécanisme | Responsabilité |
| --- | --- | --- |
| **Administration des portails** | `pageAccess('settings.portals')` et `multiPortal.management` (`read`, `install`, `uninstall`) | Contrôle la consultation, l'installation (`risk: 'sensitive'`), l'activation/désactivation et la désinstallation (`risk: 'high'`) des portails dans **System settings › Portals** |
| **Interrupteur principal du portail** | `portalAccess(portalId)` | Lorsqu'il est désactivé, masque le portail et bloque toutes ses pages et opérations métier — pour les personnes, les clés API et les agents |
| **Accès aux pages côté client** | `pageAccess('<key>')` dans `definePortalRoutes`, ou `portalAllPagesAccess(portalId)` attribué à un rôle | Contrôle la navigation dans le navigateur et l'accès par URL (réservé aux humains ; jamais détenu par les clés API ni les agents) |
| **Opérations métier** | `authz.resources.define({ surface: portalSurface(portalId), ... })` | Contrôle les endpoints serveur et la visibilité des actions côté client dans le portail |
| **Politique de données par ligne** | `c.var.authz.policy(action)` → `db.repository(...).withPolicy(policy)` | Restreint les enregistrements et champs autorisés même lorsque plusieurs portails partagent un service ou une base de données |

Lorsque `portalCenterService.register(...)` enregistre un portail côté serveur, Multi-portal enregistre automatiquement sa surface d'autorisation `portalSurface(portalId)` (`portal:<portalId>`) et applique les vérifications d'interrupteur principal et de disponibilité à quatre endroits — les développeurs de portails n'écrivent aucun contrôle manuel d'interrupteur :

1. **Route racine du portail** (`/portals/<key>`) : `PortalGate` bloque l'accès dès que le portail n'est pas installé ou activé, que l'appelant ne détient pas l'interrupteur principal ou qu'il ne peut ouvrir aucune page.
2. **Liste My portals** (`GET /api/portalCenter/myPortals`) : le serveur ne renvoie que les portails installés, activés et habilités pour lesquels l'appelant détient l'interrupteur principal, et le navigateur filtre ensuite les portails offrant au moins une page autorisée.
3. **Dispatcher API** (`/api/portals/<key>/*`) : vérifie l'authentification, l'installation, l'interrupteur principal, l'état d'activation et l'habilitation hôte avant de transmettre la requête aux gestionnaires de routes du portail.
4. **Hook `beforeAuthorize` de la surface** : s'exécute avant toute vérification d'action sur `portalSurface(portalId)` depuis n'importe quel point d'entrée — routes HTTP dans ou hors `/api/portals/<key>`, clés API, agents intégrés, tâches d'arrière-plan ou `snapshot()` — pour contrôler l'habilitation hôte, l'installation, l'état d'activation et `portalAccess(portalId)`. Lorsqu'un portail est désactivé, désinstallé ou non habilité, l'accès est refusé même aux administrateurs sans restriction (`root`).

## Déclarer les droits d'accès aux pages côté client

Importez `definePortalRoutes`, `pageAccess` et `actionAccess` depuis `@nocobase/app-plugin-multi-portal/client/routes` dans `client/routes.ts` et passez `{ manifest, layout?, routes }` :

```ts
// client/routes.ts
import {
  actionAccess,
  definePortalRoutes,
  pageAccess,
} from '@nocobase/app-plugin-multi-portal/client/routes';
import { AlertTriangle, Boxes, LayoutDashboard, LifeBuoy } from 'lucide-react';
import manifest from '../package.json' with { type: 'json' };

export default definePortalRoutes({
  manifest,
  layout: () => import('./layout.js'),
  routes: [
    {
      name: 'overview',
      path: '',
      authz: pageAccess('overview'),
      navigation: { title: 'nav.overview', icon: LayoutDashboard, order: 10 },
      componentLoader: () => import('./pages/overview.js'),
    },
    {
      name: 'materials',
      path: 'materials',
      authz: pageAccess('materials'),
      navigation: { title: 'nav.materials', icon: Boxes, order: 20 },
      componentLoader: () => import('./pages/materials/list.js'),
      children: [
        {
          // Omettre authz hérite du pageAccess('materials') de la route parente
          name: 'materialDetail',
          path: ':id',
          componentLoader: () => import('./pages/materials/detail.js'),
        },
        {
          // Une sous-page pilotée par action réutilise une action métier sans ajouter de case de page
          name: 'materialCreate',
          path: 'create',
          authz: actionAccess('inventory.materials', 'create'),
          componentLoader: () => import('./pages/materials/create.js'),
        },
      ],
    },
    {
      // Partage la clé de page 'materials' afin que les deux pages utilisent une seule case dans le rôle
      name: 'materialAlerts',
      path: 'material-alerts',
      authz: pageAccess('materials'),
      navigation: { title: 'nav.materialAlerts', icon: AlertTriangle, order: 30 },
      componentLoader: () => import('./pages/materials/alerts.js'),
    },
    {
      // Ouverte à toute personne autorisée à entrer dans le portail (toujours soumise à l'interrupteur principal)
      name: 'help',
      path: 'help',
      authz: 'skip',
      navigation: { title: 'nav.help', icon: LifeBuoy, order: 90 },
      componentLoader: () => import('./pages/help.js'),
    },
  ],
});
```

Règles de compilation et d'héritage :

- **Compilation par page et All pages** : `definePortalRoutes` compile `pageAccess('<key>')` en `[pageAccess('portal:<portalId>/<key>'), portalAllPagesAccess(portalId)]`, où `portalAllPagesAccess(portalId)` vaut `pageAccess('portal:<portalId>/*')`. Les rôles peuvent ainsi accorder des pages individuellement ou activer **All pages** (ce qui couvre automatiquement les pages ajoutées dans des versions ultérieures).
- **Clés de pages partagées** : plusieurs pages déclarant la même clé `pageAccess('<key>')` se regroupent en une seule case à cocher dans l'éditeur de rôles.
- **Pages pilotées par action** : les dialogues ou sous-pages de création et d'édition réutilisent directement `actionAccess('<resource>', '<action>')` au lieu d'inventer des droits de pages séparés.
- **Héritage et valeur par défaut au premier niveau** : une route enfant sans `authz` hérite des vérifications de son parent (chaque ancêtre sur la branche de route doit être satisfait). Une route de premier niveau sans `authz` prend par défaut `pageAccess('<name>')`.
- **Pages ouvertes et tableaux OU** : `authz: 'skip'` ouvre la page à toute personne autorisée à entrer dans le portail (toujours conditionnée par l'interrupteur principal, affichée cochée et verrouillée dans l'éditeur de rôles lorsqu'elle figure dans la navigation). Un tableau `[checkA, checkB]` ouvre la page dès qu'au moins une des vérifications réussit.

> [!WARNING]
> Traitez les clés `pageAccess('<key>')` publiées comme des identifiants stables. Renommer une clé de page fait perdre les autorisations déjà attribuées aux rôles existants pour cette page.

Dans les composants de page, utilisez `useCan(MATERIALS.create)` pour contrôler la visibilité des boutons tout en vous reposant sur les endpoints serveur pour l'application effective des droits.

## Déclarer les ressources métier serveur et les politiques de données

### Constantes d'accès partagées et enregistrement des ressources

Définissez une seule fois l'interrupteur principal du portail, sa surface d'autorisation et ses actions métier dans `shared/access.ts` afin que le client et le serveur importent exactement les mêmes identifiants :

```ts
// shared/access.ts
import {
  portalAccess,
  portalSurface,
} from '@nocobase/app-plugin-multi-portal/shared';
import { actionAccess } from '@nocobase/authorization/core';
import manifest from '../package.json' with { type: 'json' };

export const PORTAL_ID = manifest.name;
export const INVENTORY_PORTAL = portalAccess(PORTAL_ID);
export const INVENTORY_SURFACE = portalSurface(PORTAL_ID);

export const MATERIALS = {
  view: actionAccess('inventory.materials', 'view'),
  create: actionAccess('inventory.materials', 'create'),
  update: actionAccess('inventory.materials', 'update'),
} as const;
```

Dans `server/providers/portal-provider.ts` lors de `boot()`, enregistrez le portail (ce qui crée automatiquement `portalSurface(PORTAL_ID)`) et définissez les ressources métier sur cette surface. Passez des identifiants de pages de portail qualifiés (`portal:<portalId>/<key>`) dans `usedOn` afin que l'éditeur de rôles signale les écarts lorsqu'une opération est activée sans sa page :

```ts
// server/providers/portal-provider.ts
import { authorizationToken } from '@nocobase/app-plugin-authorization/server';
import { portalCenterServiceToken } from '@nocobase/app-plugin-multi-portal/server';
import { portalFromPackage } from '@nocobase/app-plugin-multi-portal/shared';
import { ServiceProvider } from '@nocobase/service-provider';
import manifest from '../../package.json' with { type: 'json' };
import { INVENTORY_SURFACE, PORTAL_ID } from '../../shared/access.js';

export class PortalProvider extends ServiceProvider {
  override async boot(): Promise<void> {
    const portals = this.container.resolve(portalCenterServiceToken);
    const authz = this.container.resolve(authorizationToken);

    portals.register({
      ...portalFromPackage(manifest),
      defaultInstalled: false,
    });

    authz.resources.define({
      id: 'inventory.materials',
      surface: INVENTORY_SURFACE,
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

### Gardes de routes et politiques de données par ligne

Dans `server/routes.ts`, une fois que le dispatcher a terminé les vérifications au niveau du portail, protégez chaque endpoint avec `authz.guard(...)` et associez `c.var.authz.policy(...)` au Repository :

```ts
// server/routes.ts (extrait)
router.get('/materials', authz.guard(MATERIALS.view), async (c) => {
  const policy = await c.var.authz.policy(MATERIALS.view);
  const repository = db
    .repository<MaterialRow>('invMaterials')
    .withPolicy(policy);
  const [data, total] = await Promise.all([
    repository.findMany({ limit: 50 }),
    repository.count({}),
  ]);
  return c.json({ data, meta: { total } });
});
```

Les endpoints serveur ne vérifient jamais `type: 'page'`. Les endpoints d'administration destinés à gérer le cycle de vie d'un portail ou des paramètres système doivent être déclarés sur `surface: 'settings'`, séparément de la surface des opérations métier du portail.

### Rendu automatique dans Roles and permissions

Une fois enregistré, **Roles and permissions › Portals** affiche automatiquement un sélecteur de portail, l'interrupteur principal du portail et deux sous-onglets — **Page access** et **Business operations** — sans qu'aucun enregistrement client supplémentaire ne soit nécessaire pour les opérations métier (pour l'utilisation côté administrateur, voir le [manuel Multi-portal](../../manual/platform/multi-portal.md)) :

- **Conservation des sélections lors de la désactivation** : désactiver l'interrupteur principal bloque immédiatement l'accès tout en conservant les cases de pages et d'opérations grisées et intactes afin qu'une réactivation les restaure.
- **Périmètres d'enregistrements par action** : les opérations métier s'affichent dans le même format tabulaire que l'application principale. Chaque action conserve son propre périmètre d'enregistrements limité aux clés listées dans `recordAccess` et prises en charge par sa collection ; les filtres personnalisés enregistrés restent intacts, et les opérations multi-périmètres dont les portées divergent s'affichent en lecture seule et sont sauvegardées à l'identique afin qu'un contrôle unique n'élargisse jamais l'accès d'une autre table.
- **Isolation de l'état des portails non actifs** : les portails qui ne sont pas en cours d'exécution (désactivés, désinstallés, en cours d'installation, de mise à niveau, de désinstallation ou en échec) apparaissent dans le sélecteur uniquement avec leur nom et leur état de cycle de vie — sans exposer leurs pages ni leurs ressources (`GET /api/portalCenter/module-options` renvoie uniquement le nom et le statut aux éditeurs de rôles et de clés API). Les droits existants sont préservés, et les droits obsolètes signalés par l'hôte restent listés en bas pour suppression.

## Clés API à périmètre restreint, agents intégrés et endpoints hors préfixe

Les appelants non humains obéissent à des limites strictes d'autorisation sur les portails :

- **Clés API à périmètre restreint** : l'éditeur de clés API n'expose que l'interrupteur principal du portail et **Business operations** — jamais les droits de pages et jamais `multiPortal.management` dans le cadre de la politique unifiée. Chaque requête évalue l'intersection en temps réel avec les droits actuels du créateur ; le périmètre d'enregistrements par ressource suit celui du créateur ou sélectionne explicitement jusqu'à `100` enregistrements parmi ceux visibles par le créateur.
- **Agents intégrés à l'application** : les agents ne détiennent jamais de droits de pages et n'héritent jamais d'actions sur `surface: 'settings'`. En mode personnalisé, ils reçoivent par défaut les actions marquées `agentDefault: true`, et chaque appel d'outil passe toujours par le hook `beforeAuthorize` de la surface du portail, qui impose la disponibilité du portail et l'interrupteur principal.
- **Actions sensibles et à haut risque** : les actions marquées `risk: 'sensitive'` ou `risk: 'high'` sont exclues des cases « tout sélectionner » et doivent être accordées explicitement. L'installation et la désinstallation de portails (`multiPortal.management`) sont entièrement séparées de `portalAccess`.
- **Endpoints et outils Agent hors `/api/portals/<key>`** : toute route ou outil Agent vérifiant une action définie sur `portalSurface(portalId)` hérite automatiquement des contrôles d'habilitation, d'installation/activation et d'interrupteur principal grâce au hook `beforeAuthorize` de la surface — aucun Middleware de portail supplémentaire n'est nécessaire. Pour autoriser des clés API à périmètre restreint à appeler un endpoint situé en dehors de `/api/portals/<key>`, configurez explicitement `authenticationToken.required({ scopedKeys: true })` ; sinon les clés restreintes sont rejetées avec `403 SCOPED_KEY_FORBIDDEN`.

## Isolation à l'exécution et frontières de sécurité architecturales

Les portails s'exécutent dans un seul processus applicatif NocoBase et partagent le runtime, le système d'authentification, les rôles et (par défaut) la connexion de base de données principale (voir [Quand créer un portail](start/when-to-write.md) pour le choix d'architecture) :

- **Isolation des données dans l'application** : appliquez l'isolation par ligne et par champ via `c.var.authz.policy(...)` et `.withPolicy(policy)`, et configurez une connexion de base de données dédiée lorsqu'une séparation de schéma ou d'identifiants est requise (voir [Extensions base de données](extensions/database.md) et [Cycle de vie et hôte](lifecycle-and-host.md)).
- **Exigences d'isolation stricte** : lorsque vos exigences imposent une isolation par processus, des annuaires d'utilisateurs séparés, des déploiements indépendants ou un cloisonnement multi-tenant strict, utilisez [Multi-app](../../manual/platform/multi-app.md) ou [Multi-tenant](../../manual/platform/multi-tenant/overview.md) à la place de Multi-portal.

Avant livraison, effectuez les vérifications suivantes avec un rôle métier ordinaire (jamais `root`) :

1. Avec `portalAccess` désactivé, le portail disparaît de **My portals**, et l'accès direct à `/portals/<key>` ainsi qu'à `/api/portals/<key>/*` est refusé ; le réactiver restaure les sélections précédentes de pages et d'opérations.
2. Avec `portalAccess` activé et aucune page accordée, l'ouverture de `/portals/<key>` est refusée.
3. Avec l'accès aux pages seul, la page s'ouvre tandis que les requêtes API retournent `403` ; avec les actions métier seules, la page ne peut pas s'ouvrir tandis que les requêtes API continuent de respecter les politiques par ligne.
4. Après désactivation ou désinstallation du portail, toute requête — y compris celles des administrateurs sans restriction et des clés API existantes — est immédiatement rejetée.

## Documentation associée

- Appliquer les gardes de portail et politiques de données dans les routes et services : [Extensions serveur](extensions/server.md), [Extensions client](extensions/client.md)
- Machine à états d’installation, activation/désactivation et intégration hôte : [Cycle de vie et hôte](lifecycle-and-host.md)
- Comparer les frontières d’isolation entre Multi-portal, Multi-app et Multi-tenant : [Quand créer un portail](start/when-to-write.md), [Manuel › Multi-portal](../../manual/platform/multi-portal.md)
