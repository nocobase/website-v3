---
title: Extensions client
metaDescription: "Développez des paquets client de portail NocoBase 3 autour de defineClientPlugin, déclarez les routes et la navigation avec definePortalRoutes, personnalisez le cadre avec PortalLayout, appelez les API du portail via usePortalApi() avec caches isolés et reprise unifiée des refus d'accès, et suivez les conventions des pages de portail."
---

Un portail se monte sur son propre chemin racine `/portals/<key>` avec `layout: 'none'`, de sorte que la barre latérale et l'en-tête de l'application hôte n'apparaissent jamais à l'intérieur d'un portail. Côté client, `client/plugin.ts` exporte la fabrique du plugin client, `client/routes.ts` déclare le catalogue complet des pages et permissions du portail via `definePortalRoutes`, `client/layout.tsx` compose `PortalLayout`, et les pages interrogent les API métier du portail avec `usePortalApi()`. Consultez [Structure d'un portail](../start/portal-structure.md) pour l'organisation du paquet, [Extensions client](../../plugins/extensions/client.md) pour les emplacements généraux des plugins client, ainsi que [Extensions serveur](server.md) et [Permissions](../permissions-and-isolation.md) pour les API serveur et l'autorisation.

## Point d'entrée client du portail

Définissez la fabrique du plugin client du portail dans `client/plugin.ts` avec `defineClientPlugin`, puis réexportez-la par défaut depuis `client/index.ts` :

```ts
// client/plugin.ts
import {
  defineClientPlugin,
  type AppClientPluginFactory,
} from '@nocobase/app-client/plugins';
import locales from './locales/index.js';
import routes from './routes.js';

const plugin: AppClientPluginFactory = defineClientPlugin({
  packageName: '@nocobase/app-portal-inventory',
  locales,
  routes,
});

export default plugin;
```

- `packageName` doit correspondre au champ `name` de `package.json` et détermine à la fois l'espace de noms de traduction du portail et le préfixe global de ses routes.
- Au-delà de `locales` et `routes`, un portail peut réutiliser les emplacements généraux des plugins client tels que `serviceProviders`, `reactProviders`, les assistants de configuration client et les ressources de traduction (voir [Extensions client](../../plugins/extensions/client.md), [Extensions configuration](configuration.md) et [Extensions d'internationalisation](i18n.md)). Les pages de portail résident toujours dans `definePortalRoutes` plutôt que dans la barre latérale principale de l'application hôte.
- Dans `client/plugins.ts` de l'application hôte, enregistrez toujours les paquets de portails **après** `@nocobase/app-plugin-multi-portal/client` afin que le contexte Multi-portal et les fournisseurs de synchronisation inter-onglets s'initialisent en premier.

## Déclarer les routes et la navigation du portail avec `definePortalRoutes`

### Signature des routes et exemple complet

Importez `definePortalRoutes` depuis `@nocobase/app-plugin-multi-portal/client/routes` (qui réexporte également `pageAccess`, `actionAccess`, `portalAccess`, `portalAllPagesAccess` et `portalSurface`) et appelez `definePortalRoutes({ manifest, layout?, routes })` :

- `manifest` : le `package.json` du paquet de portail, qui fournit l'identifiant du portail, le chemin d'entrée (`/portals/<key>`), l'espace de noms de traduction et les métadonnées d'affichage.
- `layout` (optionnel) : chargeur paresseux `() => import('./layout.js')` renvoyant le composant de mise en page du portail ; omettez-le pour utiliser le `PortalLayout` par défaut avec barre latérale.
- `routes` : les définitions de routes des pages du portail.

`definePortalRoutes` monte automatiquement la route racine authentifiée sur `/portals/<key>` (`name: 'portal'`, `auth: 'required'`, `layout: 'none'`, `authz: 'skip'` à la racine) encapsulée par `PortalGate`. `PortalGate` vérifie l'authentification, l'état d'installation et d'activation, l'interrupteur principal du portail et le fait que le membre puisse ouvrir au moins une page avant de rendre la mise en page du portail et la route enfant correspondante.

```ts
// client/routes.ts
import {
  actionAccess,
  definePortalRoutes,
  pageAccess,
} from '@nocobase/app-plugin-multi-portal/client/routes';
import {
  AlertTriangle,
  Boxes,
  LayoutDashboard,
  LifeBuoy,
  Warehouse,
} from 'lucide-react';
import manifest from '../package.json' with { type: 'json' };

export default definePortalRoutes({
  manifest,
  layout: () => import('./layout.js'),
  routes: [
    {
      // Page d'accueil du portail sur /portals/inventory
      name: 'overview',
      path: '',
      authz: pageAccess('overview'),
      navigation: { title: 'nav.overview', icon: LayoutDashboard, order: 10 },
      breadcrumb: { title: 'nav.overview' },
      componentLoader: () => import('./pages/overview.js'),
    },
    {
      name: 'materials',
      path: 'materials',
      authz: pageAccess('materials'),
      navigation: { title: 'nav.materials', icon: Boxes, order: 20 },
      breadcrumb: { title: 'nav.materials' },
      componentLoader: () => import('./pages/materials/list.js'),
      children: [
        {
          // Omettre authz hérite du pageAccess('materials') de la route parente
          name: 'materialDetail',
          path: ':id',
          breadcrumb: { title: 'materials.detailTitle' },
          componentLoader: () => import('./pages/materials/detail.js'),
        },
        {
          // Une sous-page pilotée par action réutilise une action métier sans ajouter de case de page
          name: 'materialEdit',
          path: ':id/edit',
          authz: actionAccess('inventory.materials', 'update'),
          breadcrumb: { title: 'materials.editTitle' },
          componentLoader: () => import('./pages/materials/edit.js'),
        },
      ],
    },
    {
      // Un paramètre optionnel se déploie en /portals/inventory/stock/:warehouse et /portals/inventory/stock ;
      // la navigation pointe vers l'URL statique
      name: 'stock',
      path: 'stock/:warehouse?',
      authz: pageAccess('stock'),
      navigation: { title: 'nav.stock', icon: Warehouse, order: 30 },
      breadcrumb: { title: 'nav.stock' },
      componentLoader: () => import('./pages/stock/index.js'),
    },
    {
      // Partage pageAccess('stock') afin que les deux pages correspondent à une seule case dans l'éditeur de rôles
      name: 'stockAlerts',
      path: 'stock-alerts',
      authz: pageAccess('stock'),
      navigation: { title: 'nav.stockAlerts', icon: AlertTriangle, order: 35 },
      breadcrumb: { title: 'nav.stockAlerts' },
      componentLoader: () => import('./pages/stock/alerts.js'),
    },
    {
      // Ouverte à toute personne autorisée à entrer dans ce portail (toujours soumise à l'interrupteur principal)
      name: 'help',
      path: 'help',
      authz: 'skip',
      navigation: { title: 'nav.help', icon: LifeBuoy, order: 90 },
      breadcrumb: { title: 'nav.help' },
      componentLoader: () => import('./pages/help.js'),
    },
  ],
});
```

Pour les règles de compilation des droits de pages, le comportement de l'éditeur de rôles et l'application côté serveur des opérations, consultez [Permissions](../permissions-and-isolation.md).

### Règles de validation des routes au démarrage

`definePortalRoutes` valide chaque définition de route dès l'enregistrement et fait échouer immédiatement le démarrage en cas de violation d'une contrainte :

| Règle | Application |
| --- | --- |
| **Noms de routes uniques** | Chaque `name` doit être unique dans le portail et correspondre à `/^[a-z0-9][a-z0-9._-]*$/i`. `'portal'` (`PORTAL_ROOT_ROUTE`) est réservé à la route racine du portail. |
| **Page d'accueil feuille unique** | Une seule page d'accueil de premier niveau `path: ''` est autorisée, et elle ne peut pas déclarer de `children` (attribuez aux sous-pages leurs propres chemins relatifs). |
| **Chemins relatifs uniquement** | Les chemins sont relatifs à `/portals/<key>` (ou à la route parente). Les `/` initiaux, traversées de chemin (`.`, `..`, `%2e`), antislashs `\`, chaînes de requête `?` (hors segments de paramètres optionnels `:param?`), ancres `#` et jokers `*` sont rejetés. |
| **Champs gérés et obsolètes interdits** | `auth`, `layout`, `parent` et `components` sont interdits car `definePortalRoutes` les gère. Les anciens champs supprimés `access` et `group` sont également rejetés : utilisez `authz: pageAccess('<key>')` à la place. |
| **URL statique pour la navigation** | Toute route déclarant `navigation` doit posséder au moins une variante d'URL statique sans paramètres. Les routes comportant des segments optionnels (comme `stock/:warehouse?`) sont automatiquement dépliées en variantes concrètes, et la navigation pointe vers la forme statique. |

### Génération de la navigation et résolution de la page d'atterrissage

Les pages d'un portail n'apparaissent jamais dans le menu de navigation principal de l'application hôte ; elles s'affichent exclusivement dans le cadre propre au portail :

- **Navigation automatique du portail** : les routes déclarant `navigation: { title, icon, order? }` alimentent automatiquement la barre latérale ou la navigation supérieure du portail, triées par `order` au sein du même niveau, avec des titres traduits dans l'espace de noms du portail. Une route comportant un segment optionnel génère un lien unique pointant vers son URL statique.
- **Liens filtrés selon les permissions** : avant d'afficher les liens, `PortalLayout` évalue toute la chaîne de vérifications des routes parentes pour chaque entrée et masque toute page que le membre connecté ne peut pas ouvrir — y compris les éléments personnalisés fournis via `sidebar` ou `topNav`.
- **Résolution de la page d'atterrissage** : lorsqu'un membre ouvre un portail depuis **My portals** (`/portals`) ou `<PortalSwitcher />`, `useMyPortals()` détermine l'URL d'atterrissage dans l'ordre suivant :
  1. Ouvre la page d'accueil du portail (`/portals/<key>`) si elle est autorisée.
  2. Sinon, ouvre la première page statique autorisée (une page sans paramètre de chemin obligatoire).
  3. Si toutes les pages autorisées exigent des paramètres de chemin (tels que `:id`), ouvre `/portals/<key>` et affiche une vue d'accueil guidée intégrée (`landing: true`) invitant le membre à accéder aux pages via des liens d'enregistrements.

> [!NOTE]
> Les routes protégées uniquement par `authz: 'skip'` ne suffisent pas à elles seules à faire apparaître un portail dans **My portals**. En plus de détenir l'interrupteur principal du portail, un membre doit être autorisé à ouvrir au moins une page non-`skip`.

## Façonner la mise en page avec `PortalLayout`

### Props de `PortalLayout`

Importez `PortalLayout` et ses composants associés depuis `@nocobase/app-plugin-multi-portal/client/layout` dans `client/layout.tsx` :

| Prop | Type | Rôle |
| --- | --- | --- |
| `logo` | `ReactNode` | Marque du portail affichée en haut de la barre latérale ou au début de l'en-tête. Une barre latérale repliée conserve les `32px` initiaux, placez donc l'icône/marque en premier. |
| `navigation` | `'sidebar' \| 'top'` | Emplacement des liens générés depuis les définitions `navigation` des routes (`'sidebar'` par défaut ; `'top'` affiche les liens dans l'en-tête). Ignoré lorsque `sidebar` ou `topNav` est fourni. |
| `sidebar` | `readonly PortalNavItem[]` | Liens personnalisés de barre latérale remplaçant les liens générés ; chaque élément suit `{ path, title, icon?, end? }` avec un `title` déjà traduit et une correspondance exacte optionnelle `end`. Reste filtré selon l'accès aux routes. |
| `topNav` | `readonly PortalNavItem[]` | Liens personnalisés affichés dans l'en-tête (sans barre latérale) ; bascule dans le tiroir mobile sur téléphone. |
| `switcher` | `ReactNode` | Généralement `<PortalSwitcher />`, placé sous le logo dans la barre latérale ou dans l'en-tête lorsqu'il n'y a pas de barre latérale. Omettez-le pour les expériences monoportal. |
| `headerActions` | `boolean \| { include?: readonly string[]; exclude?: readonly string[] }` | Actions d'en-tête de l'application hôte : `true` (par défaut) les affiche toutes, `include` ou `exclude` filtre par identifiant d'action et `false` les masque toutes. Respecte les `headerActionOverrides` de l'application et les règles d'accès aux pages. |
| `userMenu` | `ReactNode \| false` | Menu du compte à l'extrémité de l'en-tête ; vaut `<PortalUserMenu />` par défaut, accepte un nœud personnalisé ou `false` pour le masquer. |
| `children` | `ReactNode` | Remplace la zone de contenu principale ; vaut `<PortalOutlet />` par défaut. Encapsulez `<PortalOutlet />` pour styler le conteneur de toutes les pages du portail. |

### Comportements responsives et d'exécution intégrés

`PortalLayout` et `PortalGate` fournissent nativement les comportements responsives et runtime suivants :

- **Barre latérale repliable sur ordinateur** : bascule entre la largeur dépliée (`w-64`) et la largeur icônes seules (`w-16`), en persistant l'état par portail dans `localStorage` (`nocobase:portal-sidebar:collapsed:<portalId>`) et en le synchronisant entre onglets du navigateur.
- **Tiroir mobile (`<= 767px`)** : sur téléphone, les mises en page avec barre latérale comme avec navigation supérieure placent le logo, le sélecteur et les liens de navigation dans un tiroir gauche qui se referme automatiquement après navigation.
- **Débordement d'en-tête sur mobile** : lorsque plus de deux actions d'en-tête sont visibles sur téléphone, les actions excédentaires se regroupent dans un menu contextuel More tandis que le menu du compte reste en dernier.
- **Fournisseurs de mise en page hôtes et panneaux latéraux** : rend `AppLayoutProviders`, `PageBreadcrumbProvider` et `<AppAsideOutlet />` à côté de `<main>`, afin que les panneaux latéraux de l'hôte (comme le panneau de l'agent intégré) s'ouvrent nativement dans les portails ; les actions d'en-tête passent par `useHeaderActions` et respectent `headerActionOverrides`.
- **Espace de noms de traduction automatique et synchronisation de locale** : `PortalGate` et `PortalLayout` enveloppent tous deux leur sous-arbre dans `<NamespaceScope ns={context.portal.namespace}>`, de sorte que `useTranslation()` dans `client/layout.tsx` et dans chaque page du portail lit directement l'espace de noms du portail (voir [Extensions d'internationalisation](i18n.md)) ; `useSyncServerLocale()` maintient les messages d'erreur serveur alignés sur la locale du navigateur.
- **Notifications unifiées de disponibilité et de refus** : `PortalGate` affiche une notice plein écran `PortalNotice` (avec actions de connexion, de nouvelle tentative ou de retour vers My portals) lorsque la session expire, que l'accès est refusé, que le portail est désactivé ou désinstallé, ou qu'aucune page n'est autorisée ; les pages enfants ou d'index non autorisées affichent une notice de refus dans la mise en page.

### Exemples courants de mise en page

Un portail à navigation supérieure destiné à des clients externes, sans actions d'en-tête partagées ni sélecteur :

```tsx
// client/layout.tsx
import { PortalLayout } from '@nocobase/app-plugin-multi-portal/client/layout';
import { useTranslation } from '@nocobase/i18n/client';
import type { ReactElement } from 'react';
import { Logo } from './assets/logo.js';

export default function Layout(): ReactElement {
  const { t } = useTranslation();
  return (
    <PortalLayout
      logo={<Logo title={t('title')} />}
      navigation='top'
      headerActions={false}
    />
  );
}
```

Contenu centré à largeur limitée sur toutes les pages en encapsulant `<PortalOutlet />` :

```tsx
// client/layout.tsx
import {
  PortalLayout,
  PortalOutlet,
  PortalSwitcher,
} from '@nocobase/app-plugin-multi-portal/client/layout';
import { useTranslation } from '@nocobase/i18n/client';
import type { ReactElement } from 'react';
import { Logo } from './assets/logo.js';

export default function Layout(): ReactElement {
  const { t } = useTranslation();
  return (
    <PortalLayout
      logo={<Logo title={t('title')} />}
      switcher={<PortalSwitcher />}
      headerActions={{ exclude: ['agent'] }}
    >
      <div className='mx-auto w-full max-w-5xl'>
        <PortalOutlet />
      </div>
    </PortalLayout>
  );
}
```

Si seule une page spécifique nécessite un conteneur plus étroit, placez cette enveloppe dans le composant de cette page plutôt que de modifier la mise en page partagée.

### Exports auxiliaires de mise en page et de portail

En complément de `PortalLayout` et `PortalOutlet`, Multi-portal exporte ces composants et hooks :

| Export | Sous-chemin d'import | Rôle |
| --- | --- | --- |
| `PortalPage` | `@nocobase/app-plugin-multi-portal/client/page` (aussi réexporté depuis `/client/layout`) | Gabarit de page minimal (`PageContainer` et `PageHeader`) qui lit le titre et la description du portail depuis les métadonnées du paquet ou son espace de noms de traduction. |
| `usePortal()` | `@nocobase/app-plugin-multi-portal/client/layout` | Retourne `{ portal, routes, Index?, landing? }` dans un portail, ou `null` à l'extérieur. |
| `usePortalText(portal?)` | `@nocobase/app-plugin-multi-portal/client/layout` | Résout `{ title, description }` localisés depuis les métadonnées du paquet ou l'espace de noms de traduction du portail. |
| `useMyPortals()` | `@nocobase/app-plugin-multi-portal/client/layout` | Retourne `{ portals, status, retry }` pour construire des sélecteurs ou annuaires de portails personnalisés (`status` : `'loading' \| 'ready' \| 'unauthenticated' \| 'denied' \| 'error'`). |
| `usePortalFrame()` | `@nocobase/app-plugin-multi-portal/client/layout` | Retourne `{ collapsed, mobile, closeNavigation }` dans la barre latérale, le tiroir ou l'emplacement sélecteur d'en-tête de `PortalLayout` (`null` à l'extérieur). |
| `MyPortals`, `PortalCard`, `PortalIcon` | `@nocobase/app-plugin-multi-portal/client/layout` | Composants affichant l'annuaire `/portals`, les cartes individuelles de portail et les icônes colorées selon la teinte (`size?: 'xs' \| 'sm' \| 'md'`). |
| `PortalHeaderActions`, `PortalUserMenu`, `PortalSwitcher` | `@nocobase/app-plugin-multi-portal/client/layout` | Briques réutilisables pour les actions d'en-tête, le menu du compte et le sélecteur de portail. |

## Appeler les API du portail avec `usePortalApi()`

### Utilisation avec TanStack Query et isolation du cache

Importez `usePortalApi` depuis `@nocobase/app-plugin-multi-portal/client/layout` et utilisez-le directement avec `useQuery` et `useMutation` de TanStack Query (pour les conventions générales des requêtes client, voir [Requêtes API](../../app/client/api-requests.md)) :

```tsx
// client/pages/materials/list.tsx
import { usePortalApi } from '@nocobase/app-plugin-multi-portal/client/layout';
import { useQuery } from '@tanstack/react-query';

interface Material {
  id: string;
  code: string;
  name: string;
  stock: number;
}

export function useMaterials(page: number) {
  const api = usePortalApi();

  return useQuery({
    queryKey: api.portalQueryKey('materials', { page }),
    queryFn: ({ signal }) =>
      api.request<{ data: Material[]; meta: { total: number } }>({
        path: 'materials',
        query: { page, pageSize: 20 },
        signal,
      }),
  });
}
```

Comportements clés :

- **Contexte automatique dans un portail, manifeste explicite à l'extérieur** : dans le `Layout` et les pages d'un portail, appelez `usePortalApi()` sans argument. À l'extérieur d'un portail (par exemple dans une carte de tableau de bord de l'application principale), passez le manifeste `package.json` du portail via `usePortalApi(manifest)` ; appeler `usePortalApi()` hors d'un portail sans `manifest` lève une erreur.
- **Résolution des chemins relatifs** : `api.request({ path })` et `api.stream({ path })` acceptent tous deux des chemins relatifs à `/api/portals/<key>` ; `'materials'` et `'/materials'` pointent tous deux vers `/api/portals/<key>/materials`.
- **Isolation et nettoyage du cache par portail et par utilisateur** : `api.portalQueryKey(...parts)` retourne `['portal', key, userId, ...parts]`, afin que des portails différents ou des utilisateurs différents n'entrent jamais en collision dans TanStack Query. Comme chaque entrée partage le préfixe `['portal', key]`, Multi-portal peut invalider ou purger d'un seul coup toute la portée de requêtes d'un portail en cas d'échec d'accès, de désactivation, de désinstallation ou de démontage.
- **Pourquoi `usePortalApi().repository()` lève volontairement une erreur** : le CRUD générique sur collections (`/api/<collection>/...`) n'est pas routé sous `/api/portals/<key>` ; appeler `usePortalApi().repository(...)` lève donc une erreur. Utilisez `useApiClient().repository(name)` pour les endpoints génériques de collections régis par les permissions de collection (voir [Repositories](../../app/database/repositories.md) et [Extensions serveur](server.md)).

### Gestion des échecs d'accès et reprise

Deux fonctions exportées depuis `@nocobase/app-plugin-multi-portal/client/layout` distinguent les refus du dispatcher des erreurs métier au niveau de la page :

- `portalAccessFailureKind(error)` : retourne un type d'échec uniquement lorsque `error` est une `ApiClientError` du domaine `portalCenter` correspondant à l'une des trois réponses réservées du dispatcher, et `undefined` sinon :
  - `401` + `PORTAL_AUTHENTICATION_REQUIRED` -> `'unauthenticated'`
  - `403` + `PORTAL_ACCESS_DENIED` -> `'denied'`
  - `404` + `PORTAL_NOT_AVAILABLE` -> `'unavailable'`
- `isPortalAccessFailure(error)` : garde de type retournant `true` lorsque `portalAccessFailureKind(error) !== undefined`.

À l'intérieur d'un portail, dès qu'un appel `usePortalApi()` (`request` ou `stream`) échoue avec un échec d'accès pour le portail courant, `PortalGate` démonte `PortalLayout`, affiche la `PortalNotice` unifiée et invalide `['portals']` ainsi que toute la portée Query du portail, tout en continuant de rejeter la promesse retournée à l'appelant. La notice disparaît automatiquement — remontant la mise en page et relançant le chargement des pages sans rechargement complet du navigateur — dès que l'un des événements suivants survient :

1. La révision d'autorisation de l'utilisateur change (par exemple lorsqu'un administrateur rétablit l'accès).
2. Un autre onglet du navigateur installe, active ou désinstalle un portail (synchronisé via `BroadcastChannel`).
3. L'utilisateur clique sur **Retry** sur l'écran de notice.

Toutes les autres erreurs — notamment les `400` de validation, les `403` d'actions métier, les erreurs métier du portail comme `INVENTORY_MATERIAL_NOT_FOUND` et les `401` relayées d'autres plugins — restent à la charge de la page via `useToaster()` ou un retour en ligne.

## Conventions des pages de portail

Les pages de portail appliquent les mêmes conventions de composants shadcn/ui et d'ergonomie que les pages applicatives (voir [Composants et conventions UI](../../app/client/components.md) et [Internationalisation des plugins](../../plugins/extensions/i18n.md)), avec quelques différences importantes concernant les imports, l'état de requête et les URL.

### `#imports` locaux au paquet et styles

- **Les composants appartiennent au paquet de portail** : les imports tels que `#components/*`, `#hooks/*` et `#lib/*` se résolvent via `package.json#imports` (et `publishConfig.imports`) propres au portail vers son répertoire `client/`, jamais vers celui de l'application hôte. Les imports de répertoires tels que `#components/data-table` nécessitent des entrées exactes dans `imports`.
- **Ne jamais importer de fichiers privés du shell ou du routage de l'application** : ne copiez ni n'importez les composants privés du shell hôte ni les utilitaires de `client/routing/` (`back-button.tsx`, `breadcrumbs.tsx`). Déclarez les bibliothèques client partagées dans `peerDependencies`.
- **Jetons de thème et analyse Tailwind** : privilégiez les jetons de thème de l'hôte (`bg-background`, `text-foreground`, `border-border`, `bg-sidebar`) et les classes utilitaires standards. Lorsqu'un portail introduit des classes utilitaires absentes de l'application hôte, assurez-vous que l'analyse de contenu Tailwind inclut `packages/app-portal-*`.

### Préserver les paramètres de requête de liste et les liens de retour

Les portails ne conservent pas la mémoire de paramètres de route `useRouteSearches()` ni `useAncestorSearch()` de l'application hôte. À la place, l'état de liste (recherche, filtres, tri, pagination) circule dans l'URL via `location.search` :

- **Transmettre `location.search` d'un lien à l'autre** : chaque lien depuis une liste vers un tiroir d'enregistrement, une page de détail, d'édition ou d'impression — ainsi que chaque lien retour — doit passer `{ pathname, search: location.search }` plutôt qu'une simple chaîne de chemin.
- **Afficher des liens de retour explicites** : l'en-tête de `PortalLayout` affiche le titre de la route correspondante la plus imbriquée (`breadcrumb.title ?? navigation.title`) plutôt que les fils d'Ariane définis avec `usePageBreadcrumb`. Affichez un lien de retour explicite au-dessus de `PageHeader` sur les sous-pages :

```tsx
import { useTranslation } from '@nocobase/i18n/client';
import { ArrowLeftIcon } from 'lucide-react';
import { Link, useLocation } from 'react-router';

export function MaterialBackLink() {
  const { t } = useTranslation();
  const { search } = useLocation();

  return (
    <Link
      to={{ pathname: '..', search }}
      className='inline-flex w-fit items-center gap-1 text-sm text-muted-foreground hover:text-foreground'
    >
      <ArrowLeftIcon className='size-4' />
      {t('nav.materials')}
    </Link>
  );
}
```

Lorsque le parent logique d'une sous-page n'est pas sa route parente (par exemple une route d'impression revenant vers une route de détail), ciblez le chemin absolu du portail au lieu de `'..'`, tout en préservant le même `search`.

### Liens absolus du portail et URL de téléchargement de fichiers

- **Liens absolus du routeur** : ne codez jamais `/main` ni un chemin de base de déploiement en dur. Préfixez les chemins absolus du routeur avec `usePortal()?.portal.entry` :

```tsx
import { usePortal } from '@nocobase/app-plugin-multi-portal/client/layout';
import { Link, useLocation } from 'react-router';

const entry = usePortal()?.portal.entry ?? ''; // ex. '/portals/inventory'
const { search } = useLocation();

<Link
  to={{
    pathname: `${entry}/materials/${encodeURIComponent(material.id)}`,
    search,
  }}
>
  {material.name}
</Link>;
```

- **Téléchargements de fichiers et URL directes de ressources** : les liens classiques qui contournent `usePortalApi()` (comme les téléchargements de pièces jointes ou les URL multimédias) doivent construire leur adresse avec `resolveAppUrl` et `api${entry}/...` afin de fonctionner sous n'importe quel chemin de base de déploiement :

```ts
import { resolveAppUrl } from '@nocobase/app-client';

const downloadUrl = resolveAppUrl(
  `api${entry}/materials/${encodeURIComponent(materialId)}/attachments/${encodeURIComponent(fileId)}/file`,
);
```

## Documentation associée

- Routes API, services métier et dépendances inter-portails : [Extensions serveur](server.md)
- Portée des ressources i18n sur 12 langues et vérifications côté hôte : [Extensions d'internationalisation](i18n.md)
- Contrôles d’accès au portail, onglets de rôles et règles d’isolation : [Permissions et limites](../permissions-and-isolation.md)
- Conventions de composants shadcn partagées et NocoBase UI Library : [Composants frontend](../../app/client/components.md)
