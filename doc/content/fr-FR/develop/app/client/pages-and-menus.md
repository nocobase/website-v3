---
title: Pages et menus
metaDescription: "Déclarez les routes client NocoBase 3 avec defineAppRoutes, les routes de paramètres système et personnels, defaultChild, les overlays de route avec DiscardScope automatique, les barres latérales d'espace de travail, les menus déclaratifs, le mode boîte de dialogue des paramètres personnels et les surcharges d'éjection de plugin."
---

NocoBase 3 s'appuie sur des définitions de routes déclaratives pour décrire les URL, les chargeurs de pages différés (lazy), les hôtes de présentation, les règles d'authentification et d'autorisation, les barres latérales d'espace de travail ainsi que le fil d'Ariane, tout en conservant le regroupement et l'ordre des menus dans des fichiers de configuration dédiés.

## Enregistrement des routes et trois surfaces

### defineAppRoutes, paramètres système et paramètres personnels

`@nocobase/app-client/plugins` (ainsi que `@nocobase/app-client`) exporte trois fonctions utilitaires dédiées à chaque surface :

| Utilitaire | Préfixe de montage | Surface et catégories intégrées |
| --- | --- | --- |
| `defineAppRoutes(routes, options?)` | `/` | Routes de l'espace de travail principal ; `options` accepte `{ layout?: 'none' \| 'fullWidth'; disabled?: boolean }` |
| `defineSystemSettingsRoutes(routes, options?)` | `/settings` (`SYSTEM_SETTINGS_ROUTE_PATH`) | Paramètres système ; `SYSTEM_SETTINGS_CATEGORIES` (`account`, sous-menu `ai` par défaut, `messages`, `automation`, `data`, `application`, `system`, repli `other`) |
| `definePersonalSettingsRoutes(routes, options?)` | `/me` (`PERSONAL_SETTINGS_ROUTE_PATH`) | Paramètres personnels ; `PERSONAL_SETTINGS_CATEGORIES` (repli `account`, `integrations` ; les alias historiques `preferences`/`messages`/`other` pointent vers `account`) |

Déclarez les routes de votre application dans `client/routes.ts` et branchez-les dans `client/runtime.ts` :

```ts
// client/routes.ts
import {
  actionAccess,
  defineAppRoutes,
  pageAccess,
} from '@nocobase/app-client/plugins';

export default defineAppRoutes([
  {
    name: 'orders',
    path: '/orders',
    componentLoader: () => import('./pages/orders/list.js'),
    auth: 'required',
    authz: pageAccess('orders'),
    navigation: { title: 'nav.orders', icon: 'shopping-bag', order: 10 },
    children: [
      {
        name: 'orders.new',
        path: 'new',
        componentLoader: () => import('./pages/orders/create-dialog.js'),
        authz: actionAccess('orders', 'create'),
        presentation: { kind: 'dialog', title: 'orders.newTitle' },
      },
      {
        name: 'orders.detail',
        path: ':id',
        componentLoader: () => import('./pages/orders/detail.js'),
        presentation: { kind: 'child-page' },
      },
    ],
  },
]);
```

### Routes enfants par défaut et exclusion à l'exécution

- **`defaultChild` intégré** : les pages ou les groupes portant un chemin qui possèdent des enfants peuvent définir `defaultChild: '<childName>'`. La validation au démarrage vérifie que la cible est une page descendante à chemin statique et monte automatiquement `<Route index element={<Navigate replace to={route.defaultChild.path} />} />` sans nécessiter de code `matchPath` / `<Navigate>` manuel.
- **Désactivation et exclusion de routes** : chaque contribution de route accepte `{ disabled: true }` ; le runtime hôte peut également désactiver des zones entières ou des identifiants précis dans `client/runtime.ts` via `defineAppRuntime({ excludedRouteIds, systemSettingsRoutes: false, personalSettingsRoutes: false })`.
- **Point d'attention sur `client.systemSettings.enabled`** : définir `client.systemSettings.enabled: false` dans le fichier statique `config.yaml` démonte `/settings` dans `AppRouter`, mais `server/config/client.ts` ne marque pas cette clé comme `writable`, si bien qu'elle ne peut pas être modifiée via `nocobase config set`.

## Paramètres de chemin, imbrication et présentations

### Chemins statiques, paramètres dynamiques et état dans l'URL

- Les segments statiques (`orders/new`) et les paramètres dynamiques (`orders/:id`) coexistent proprement ; les chemins canoniques en doublon ou les noms de paramètres conflictuels au même niveau (`:id` contre `:orderId`) font échouer la validation au démarrage.
- Persistez les filtres, le tri et la pagination des listes dans les paramètres de requête de l'URL à l'aide de `useListLocation` et `useTableUrlState`, présentés dans [Requêtes API](api-requests.md). Vérifiez si une route cible optionnelle est enregistrée à l'aide de `useHasRoute(routeId)`.

### Pages enfants, dialogues de route et tiroirs de route

Les routes enfants déclarent leur mode de rendu par-dessus leur parent via `presentation` (`AppClientRoutePresentation`) :

| `presentation.kind` | Comportement et composant conteneur |
| --- | --- |
| `'content'` | S'affiche en ligne à l'intérieur du `<Outlet />` du parent |
| `'child-page'` | Recouvre la zone de contenu principale du parent tout en préservant l'état de ce dernier ; enveloppez l'enfant dans `<RouteChildPage>` (`#components/route-child-page`) |
| `'dialog'` | Ouvre une boîte de dialogue modale par-dessus le parent (requiert `presentation.title`, `namespace` optionnel) ; enveloppez l'enfant dans `<RouteDialog>` (`#components/route-overlay`) |
| `'drawer'` | Ouvre un tiroir latéral par-dessus le parent (requiert `presentation.title`, `namespace` optionnel) ; enveloppez l'enfant dans `<RouteDrawer>` |

`@nocobase/app-client/route-containers` partage `RouteOverlayContext`, `RouteOverlayHostContext` et `RouteChildPageHostContext` afin que les overlays des plugins et ceux de l'application réutilisent un même panneau hôte.

### Retour au parent, DiscardScope automatique et gardes de navigation

- **Retour avec filtres préservés** : utilisez `<BackButton>` (`#components/back-button`) ou `useAncestorSearch(pathname, publicKeys)` pour revenir à la liste parente en conservant ses paramètres de recherche intacts.
- **Protection automatique contre la perte de modifications non enregistrées (`DiscardScope`)** : `<RouteDialog>`, `<RouteDrawer>` et `<RouteChildPage>` **enveloppent automatiquement leurs enfants dans `DiscardScope`**. Passez `values` et `savedValues` à `<FeedbackForm>` (`#components/feedback-form`), ou fournissez une prop optionnelle `dirty` sur l'overlay, pour obtenir une confirmation d'abandon cohérente lors d'un clic sur l'arrière-plan, de l'appui sur `Esc`, du bouton Retour du navigateur ou d'une transition de route. **N'ajoutez jamais un second `AlertDialog` manuel ni un `useNavigationGuard` à l'intérieur d'un `RouteDialog`.**
- **Signature de garde personnalisée** : pour des vérifications de sortie hors formulaire, passez `(attempt: NavigationAttempt) => boolean | Promise<boolean>` à `useNavigationGuard`, où `attempt` fournit `{ action: 'push' | 'replace' | 'pop'; destination?: Partial<Path> }`. Les changements de profondeur d'overlay sur une même URL déclenchés sur mobile par `useOverlayBackDismiss` contournent automatiquement les gardes de page.

## Authentification, permissions et contraintes de mise en page

### Redirections d'authentification, héritage d'authz et valeurs par défaut des paramètres personnels

- **Redirection automatique après connexion** : `auth` accepte `'required'` (par défaut), `'guest'` ou `'optional'`. Les visites non authentifiées sur des routes `auth: 'required'` redirigent vers `/login?redirect=<encodedPath>`, et `GuestAuthentication` renvoie l'utilisateur vers ce chemin interne validé après connexion.
- **Vérifications `authz` et tableaux OU** : accepte `'skip'`, `'unrestricted'`, une vérification unique (`pageAccess`, `actionAccess`) ou un tableau non vide de vérifications (sémantique OU). Lorsqu'elle est omise, une route enfant hérite de la règle `authz` de son plus proche ancêtre.
- **Valeurs par défaut au premier niveau** :
  - Les pages de premier niveau avec `auth: 'required'` dans `defineAppRoutes` et `defineSystemSettingsRoutes` prennent `'unrestricted'` par défaut lorsque `authz` est omis (avec un avertissement en développement).
  - **Exception `definePersonalSettingsRoutes`** : omettre `authz` sur des pages de paramètres personnels avec `auth: 'required'` applique **`'skip'`** par défaut afin que chaque utilisateur connecté puisse gérer son propre compte.
  - Les routes avec `auth: 'guest'` et `'optional'` prennent `'skip'` par défaut.

### Règles de mise en page, préservation des brouillons lors de la revérification des permissions et reprises de chargement

- **Matrice `layout`** : accepte `'fullWidth'` ou `'none'` et impose `auth: 'required'`. `defineSystemSettingsRoutes()` autorise **uniquement `'fullWidth'`** ; `definePersonalSettingsRoutes()` **interdit `layout`** ; les routes descendantes ne peuvent pas surcharger le `layout` d'une page ancêtre.
- **Revérification des permissions avec préservation des brouillons** : lorsqu'une invalidation de permissions en temps réel déclenche une revérification sur une page montée, `ClientRoute` masque l'arbre dans `<Activity mode="hidden">` de React 19 tout en bloquant la navigation via `useNavigationGuard` et `beforeunload`. Si l'accès reste autorisé, les brouillons non enregistrés sont conservés intacts ; si l'accès est révoqué, la page est démontée au profit de la vue d'accès refusé.
- **Reprise en deux étapes sur échec de chargement de chunk** : les échecs d'import différé affichent d'abord un bouton **Retry** (Réessayer), puis ajoutent une action **Reload page** (Recharger la page) si la nouvelle tentative échoue encore (afin de contourner les cartes de modules obsolètes du navigateur).

## Composition des menus, barres latérales d'espace de travail et extensions d'en-tête

### Menus déclaratifs d'application et de paramètres

La structure des menus réside dans `client/config/` et utilise les primitives de `@nocobase/app-client/menu` (`item`, `submenu`, `group`, `divider`, `hide`, `remaining`) :

- `client/config/app-menu.ts` : navigation principale (`appMenu`) et barres latérales propres à chaque espace de travail (`sidebarMenus`).
- `client/config/settings-menu.ts` : paramètres système (`systemSettingsMenu`, qui remplace l'ancien `defineSettingsCategories()` déprécié) et paramètres personnels (`personalSettingsMenu`).
- `client/config/header-menu.ts` : actions d'en-tête (`headerActionsMenu`) et menu utilisateur (`userMenu`).

Chacun de ces six exports de configuration accepte soit un **tableau statique d'entrées**, soit une **fonction génératrice `(context) => entries`**. L'état de repli est conservé d'un démontage de tiroir mobile à l'autre via `useMenuFolds` / `useSettingsFolds`, qui déplient automatiquement les ancêtres de l'élément actif.

### Barres latérales d'espace de travail et actions principales

Au sein de `defineAppRoutes()`, **les pages comme les groupes purs peuvent déclarer `sidebar`** (requiert `auth: 'required'`, `layout !== 'none'` et aucun ancêtre déjà muni de `sidebar`) :

```ts
{
  name: 'approvals',
  path: '/approvals',
  auth: 'required',
  navigation: { title: 'nav.approvals', icon: 'stamp' },
  sidebar: {
    backLabel: 'nav.backToWorkspace',
    primaryAction: {
      title: 'approvals.initiate',
      icon: 'plus',
      // Utilisez routeId (nom nu, <pkg>:<name> ou app:<name>) ou useAction en place
      useAction: () => ({ onSelect: () => openInitiateModal() }),
    },
    footerItems: [{ routeId: 'approvals.settings' }],
    contentLoader: () => import('./pages/approvals/sidebar-content.js'),
  },
  children: [/* ... */],
}
```

- Un groupe pur doté de `sidebar` se condense en un seul lien du menu principal redirigeant vers sa première page enfant autorisée.
- Les clés nues dans `sidebarMenus` correspondent uniquement aux routes applicatives (`source === 'application'`) ; les barres latérales de plugins doivent utiliser `<packageName>:<routeName>`.
- `useSidebarReturn` suit l'historique des zones afin que le lien de retour en haut de la barre latérale ramène vers l'espace de travail précédent.

### Actions d'en-tête, éléments du menu utilisateur, badges et extensions de mise en page

- **Actions d'en-tête (`defineHeaderActions` / `defineHeaderActionOverrides`)** : prend en charge `name`, `order`, `placement?: 'auto' | 'beforeAccount'`, `component`, `auth?: 'required' | 'optional'`, `routeId?`, `badge?` et `visibility?: 'default' | 'optional'`. Sous `768px`, les actions ordinaires conservent au plus 2 éléments en ligne (repliant le surplus dans un popover « Plus » qui additionne les compteurs de badges masqués avec le niveau d'urgence le plus élevé `danger > attention > default`), tandis que `beforeAccount` reste en ligne.
- **Éléments du menu utilisateur (`defineUserMenuItems` / `defineUserMenuItemOverrides`)** : `component` reçoit `{ closeMenu }` ; montez les boîtes de dialogue modales via `overlay?: ComponentType` afin que la fermeture du menu déroulant ne démonte pas une boîte de dialogue active.
- **Badges** : `AppLayout` affiche les menus principal, d'espace de travail et de paramètres via `<ComposedNavigation>` et `<SettingsNavigation>` (`<NavigationMenu>` n'est utilisé que pour le bouton épinglé Paramètres système en pied de barre). Passez des badges dynamiques via `<ComposedNavigation badges={...} />` ou `navigation.badge` ; **les entrées de pages situées dans des sous-menus repliables affichent également `SubEntryBadge`**.
- **Extensions de mise en page (`defineLayoutExtensions`)** : les plugins contribuent `{ name, provider?, aside? }`, montés dans `AppLayoutProviders` et `<AppAsideOutlet>` à côté de `<main>` (par exemple pour des panneaux latéraux d'IA).

### Mode boîte de dialogue des paramètres personnels et fil d'Ariane

- **Mode boîte de dialogue des paramètres personnels** : définir `client.personalSettings.openMode: 'dialog'` (`'page'` par défaut) dans `config/config.yaml` amène `usePersonalSettingsNavigation()` à ouvrir `/me/*` dans une boîte de dialogue modale via `?personalSettings=<subpath>`, ce qui garde la page d'arrière-plan montée et contourne les gardes de sortie de celle-ci.
- **Fil d'Ariane dynamique** : `Breadcrumbs` inclut automatiquement les pages de menu ancêtres, préfixe le niveau racine de la zone de paramètres et masque les ancêtres non autorisés. Ajoutez des segments dynamiques (comme un numéro de commande) avec `usePageBreadcrumb(levels)` (les niveaux étant comparés via `JSON.stringify`, veillez à ce qu'ils restent sérialisables en JSON).

## Montage inter-paquets et surcharges de composants

### Règles de montage parent et types de groupes de paramètres

- **Cibles de `parent`** : peut référencer soit un groupe pur, soit une **page de mise en page déclarant `children`**. Dans les contributions aux paramètres système ou personnels, un `parent` nu cible une catégorie de paramètres partagée (avec repli sur `'other'` / `'account'`).
- **Métadonnées des groupes de paramètres** : les catégories de paramètres de premier niveau définissent `category: true` (racine uniquement, `submenu?: boolean` optionnel) ; les groupes de paramètres imbriqués doivent préciser `kind: 'module' | 'submenu'` (`kind: 'module'` affiche les pages enfants sous forme d'onglets pilotés par l'URL via `SettingsModulePage` et prend en charge `defaultOpen`).

### Surcharges par éjection de plugin et piège lié à presentation

Personnalisez les pages d'un plugin via `pnpm nocobase plugin eject <plugin>`, ce qui écrit les enregistrements dans `client/overrides/index.ts` (déjà relié à `client/runtime.ts` par `applyClientRouteComponentOverrides`).

**Piège critique** : `applyClientRouteComponentOverrides()` **supprime par défaut la propriété `presentation` de la route d'origine**. Lorsque vous surchargez une route de plugin de type `dialog`, `drawer` ou `child-page`, **définissez explicitement `presentation: 'inherit'`** (ou fournissez un objet `presentation` personnalisé), sans quoi la page s'affichera en ligne :

```ts
// client/overrides/index.ts
import { defineClientRouteComponentOverrides } from '@nocobase/app-client/plugins';

export default defineClientRouteComponentOverrides([
  {
    packageName: '@nocobase/app-plugin-users',
    routeName: 'users.create',
    componentLoader: () => import('./users/create-dialog.js'),
    presentation: 'inherit', // préserve l'hôte dialog / drawer / child-page
  },
]);
```

## Référence de configuration des routes

| Champ | S'applique à | Valeur par défaut / règles |
| --- | --- | --- |
| `name` | Page / groupe | Obligatoire, unique au sein du paquet ; combiné avec le nom du paquet pour former `routeId` |
| `path` | Page / groupe portant un chemin | Segments statiques, relatifs ou `:param` ; les routes sœurs conflictuelles sont rejetées |
| `componentLoader` | Page | `() => import('./page.js')` ; enveloppé dans `<NamespaceScope ns={route.packageName}>` |
| `defaultChild` | Page / groupe portant un chemin | Nom d'une page descendante à chemin statique pour une redirection `index` automatique |
| `auth` | Page / groupe | `'required'` (par défaut), `'guest'`, `'optional'` ; immuable sur les descendants |
| `authz` | Page / groupe | `'skip'`, `'unrestricted'`, vérification unique ou tableau OU non vide ; `'skip'` par défaut pour les paramètres personnels |
| `layout` | Page / groupe | `'fullWidth' \| 'none'` ; exige `auth: 'required'` ; les paramètres système n'autorisent que `'fullWidth'` ; les paramètres personnels interdisent `layout` |
| `presentation` | Page enfant | `{ kind: 'content' \| 'child-page' \| 'dialog' \| 'drawer', title?, namespace? }` |
| `sidebar` | Page d'application / groupe pur | `true` ou `{ primaryAction?, footerItems?, backLabel?, contentLoader? }` ; ne peut pas être imbriqué |
| `navigation` | Page / groupe | `{ title, icon?, order?, badge?, hidden? }` |
| `parent` | Montage inter-paquets | `routeId` du groupe ou de la page de mise en page cible (les noms nus ciblent les catégories de paramètres partagées) |
| `category` / `kind` / `submenu` / `defaultOpen` | Groupe pur de paramètres | Les catégories de premier niveau utilisent `category: true` ; les sous-groupes exigent `kind: 'module' \| 'submenu'` |

## Documentation associée

- Construire des pages avec les conventions shadcn et NocoBase UI Library : [Composants frontend](components.md)
- Protéger les routes avec `auth` / `authz` et vérifier les permissions dans l’UI : [Authentification et autorisation](auth.md)
- Traduire les titres de navigation, fils d’Ariane et textes de pages : [Internationalisation](i18n.md)
- Guide utilisateur des zones de mise en page et de l’organisation des menus : [Manuel › Pages et menus](../../../manual/foundation/pages-and-menus.md)
