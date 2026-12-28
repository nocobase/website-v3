---
title: Extensions client
metaDescription: "Construisez des plugins client NocoBase 3 autour de defineClientPlugin, en couvrant les routes métier et de paramètres, les barres latérales d'espace de travail, les actions d'en-tête, les éléments du menu utilisateur, les extensions de mise en page, les surcharges de composants de route, les providers client et les pages éjectables."
---

Un plugin expose ses capacités navigateur via `./client` à l'aide de **`defineClientPlugin()`**, qui renvoie une fonction fabrique appelée par l'application hôte dans `client/plugins.ts`. Les concepts généraux de routage, de composants et de conteneur sont détaillés dans [Pages et menus](../../app/client/pages-and-menus.md) et [Services client et conteneur](../../app/client/services-and-container.md) ; ce guide couvre **chaque point de contribution de `defineClientPlugin()` et les frontières inter-paquets propres aux plugins**.

## Vue d'ensemble de `defineClientPlugin` et points de contribution

Contrairement à `defineServerPlugin()`, `defineClientPlugin<TOptions>()` renvoie une **fabrique d'enregistrement** `AppClientPluginFactory<TOptions>`. Presque chaque champ accepte soit une valeur statique, soit un résolveur `(options) => ...` :

```ts
// client/plugin.ts
import {
  defineClientPlugin,
  type AppClientPluginFactory,
} from '@nocobase/app-client/plugins';

import headerActions from './header-actions.js';
import locales from './locales/index.js';
import serviceProviders from './providers/index.js';
import reactProviders from './react-providers/index.js';
import routes from './routes.js';

export interface HelpCenterOptions {
  readonly enabled?: boolean;
}

const helpCenter: AppClientPluginFactory<HelpCenterOptions> =
  defineClientPlugin<HelpCenterOptions>({
    packageName: '@nocobase/app-plugin-help-center',
    serviceProviders,
    reactProviders,
    routes: (options) =>
      options.enabled === false ? routes.map((r) => ({ ...r, disabled: true })) : routes,
    locales,
    headerActions,
  });

export default helpCenter;
```

| Champ | Accepte `(options) =>` | Rôle |
| --- | --- | --- |
| `packageName` | Non | Nom de paquet avec scope correspondant à `package.json#name` ; définit l'espace de noms i18n par défaut et les identifiants globaux de route (`<packageName>:<name>`) |
| `routes` | Oui | Contributions de routes issues de `defineAppRoutes()`, `defineSystemSettingsRoutes()` et `definePersonalSettingsRoutes()` |
| `serviceProviders` | Oui | Constructeurs `ServiceProvider` client recevant `(app, { packageName, source, options })` |
| `reactProviders` | Oui | React Providers de couche `root` ou `application` avec ordonnancement optionnel `before` / `after` |
| `locales` | Non | Manifeste client différé en 12 locales ; voir [Extensions d'internationalisation](i18n.md) |
| `headerActions` | Oui | Boutons d'action situés dans l'en-tête en haut à droite, à gauche du menu de compte |
| `userMenuItems` | Oui | Entrées dans le menu déroulant du compte connecté (avec `overlay` détaché optionnel) |
| `layoutExtensions` | Oui | Wrapper `provider` du shell connecté et panneau latéral droit `aside` (par exemple un panneau d'assistant persistant) |
| `routeComponentOverrides` | Oui | Remplace le composant d'une route existante tout en conservant son chemin, son authentification, son autorisation, son menu et ses routes enfants |

> [!NOTE]
> Il n'existe pas de contribution client `config` dans `defineClientPlugin()` : les valeurs par défaut UI de l'application vivent dans le répertoire `client/config/` de l'hôte, et les paramètres publiés par le serveur se lisent via `app.config.public.get()` (voir [Extensions de configuration](configuration.md)). Tout ce qui est enregistré statiquement au démarrage (providers, actions d'en-tête, extensions de mise en page) est chargé sur chaque page : gardez les wrappers légers et chargez les interfaces lourdes à la demande avec `React.lazy()`.

## Contributions de routes : métier, paramètres système et paramètres personnels

### Trois zones de routes et l'indicateur `disabled`

`client/routes.ts` peut exporter un tableau combinant les trois surfaces :

| Utilitaire | Préfixe de montage | Accès par défaut et cas d'usage |
| --- | --- | --- |
| `defineAppRoutes(routes, options?)` | Racine de l'application | Pages métier et espaces de travail ; déclarez explicitement `auth` et `authz` (par exemple `pageAccess('orders')`) |
| `defineSystemSettingsRoutes(routes, options?)` | `/settings` | Paramètres d'administration ; affectez `parent: SYSTEM_SETTINGS_CATEGORIES.<cat>` (`account`, `ai`, `messages`, `automation`, `data`, `application`, `system`, `other`) ; omettre `authz` restreint l'accès aux administrateurs sans restriction |
| `definePersonalSettingsRoutes(routes, options?)` | `/me` | Pages utilisateur en libre-service (préférences, clés personnelles) ; affectez `parent: PERSONAL_SETTINGS_CATEGORIES.<cat>` (`account` ou `integrations`) ; ouvert par défaut à tous les utilisateurs connectés |

Lorsqu'une option de plugin désactive des pages intégrées (comme `agents({ chatRoutes: false })`), passez `{ disabled: true }` au lieu d'omettre la contribution : cela libère les chemins pour l'application tout en permettant aux surcharges, actions d'en-tête et éléments du menu utilisateur ciblant ces identifiants de route d'être écartés proprement sans lever d'erreur.

```ts
import {
  defineAppRoutes,
  defineSystemSettingsRoutes,
  pageAccess,
  SYSTEM_SETTINGS_CATEGORIES,
  type AppClientRouteContribution,
} from '@nocobase/app-client/plugins';

export function buildRoutes(enablePages = true): readonly AppClientRouteContribution[] {
  return [
    defineAppRoutes(
      [
        {
          name: 'help',
          path: '/help',
          auth: 'required',
          authz: pageAccess('help'),
          navigation: { title: 'navigation.help', order: 100 },
          breadcrumb: { title: 'navigation.help' },
          componentLoader: () => import('./pages/help/index.js'),
        },
      ],
      { disabled: !enablePages },
    ),
    defineSystemSettingsRoutes([
      {
        parent: SYSTEM_SETTINGS_CATEGORIES.application,
        name: 'helpSettings',
        path: '/help', // Résolu en /settings/help
        authz: pageAccess('settings.help'),
        navigation: { title: 'settings.title', order: 100 },
        breadcrumb: { title: 'settings.title' },
        componentLoader: () => import('./pages/help/settings.js'),
      },
    ]),
  ];
}
```

### Montage inter-paquets, barres latérales d'espace de travail et badges

- **Montage inter-paquets (`parent`)** : les entrées racine de `defineAppRoutes()` peuvent spécifier `parent: '<packageName>:<groupName>'` pour se rattacher sous le groupe de navigation ou la route de mise en page d'un autre plugin ; les chemins sont résolus relativement à la cible tandis que les traductions restent dans l'espace de noms du plugin contributeur. Définissez `navigation.visibility: 'optional'` pour les entrées qui restent masquées tant que l'hôte ne les place pas explicitement dans `client/config/app-menu.ts` ou `settings-menu.ts`.
- **Barre latérale d'espace de travail (`route.sidebar`)** : autorisée uniquement sur les routes avec shell ayant `auth: 'required'` dans `defineAppRoutes()` (ne peut être ni imbriquée ni utilisée dans les paramètres). Prend en charge `primaryAction`, `footerItems` et un `contentLoader` différé pour une navigation pilotée par les données ; à l'intérieur des pages, appelez `useRouteSidebarActive()` pour prévoir un repli lorsque des shells personnalisés désactivent la barre latérale.
- **Badges de navigation (`navigation.badge`)** : accepte un Hook React renvoyant `{ count, tone?: 'default' | 'attention' }` ou `undefined` (`0` masque le badge). Lisez les données depuis les caches de requêtes invalidés par des topics temps réel ou des mutations plutôt que de déclencher des appels réseau à chaque rendu.

## Actions d'en-tête, éléments du menu utilisateur et extensions de mise en page

### `headerActions` et `userMenuItems`

Chaque `name` doit être globalement unique dans toute l'application et parmi tous les plugins, car l'hôte masque ou remplace les entrées par leur `name` :

```ts
import {
  defineHeaderActions,
  defineUserMenuItems,
} from '@nocobase/app-client/plugins';

export const headerActions = defineHeaderActions([
  {
    name: 'notificationsInbox',
    order: 20,
    placement: 'beforeAccount', // Garde l'action à côté du menu de compte même sur mobile
    auth: 'required',           // 'required' par défaut ; mettre 'optional' pour les en-têtes déconnectés
    routeId: '@nocobase/app-plugin-notification:inbox', // Se masque automatiquement si la route est exclue ou non autorisée
    component: InboxButton,
  },
]);

export const userMenuItems = defineUserMenuItems([
  {
    name: 'switchWorkspace',
    order: 50,
    component: SwitchWorkspaceMenuItem,
    // Monté hors du menu déroulant afin que les boîtes de dialogue survivent à la fermeture du menu
    overlay: SwitchWorkspaceDialog,
  },
]);
```

Lorsque vous pointez vers la page d'un autre plugin optionnel, omettez `routeId` et protégez l'affichage dans le composant avec `useHasRoute('<packageName>:<routeName>')`.

### `layoutExtensions` et `routeComponentOverrides`

- **`layoutExtensions`** : enveloppe le shell connecté avec un `provider` partagé et/ou affiche un panneau `aside` persistant aux côtés du contenu principal (par exemple un tiroir d'assistant IA), identifié par un `name` unique.
- **`routeComponentOverrides`** : permet aux plugins d'extension ou commerciaux de remplacer le composant d'une route existante tout en préservant son chemin, son authentification, ses permissions et ses routes enfants. Passez toujours **`presentation: 'inherit'`** lorsque vous souhaitez conserver la présentation du conteneur de la route d'origine (boîte de dialogue, tiroir, page enfant) : omettre `presentation` n'entraîne pas d'héritage automatique :

```ts
routeComponentOverrides: () => [
  {
    routeId: '@nocobase/app-plugin-approvals:center',
    componentLoader: () => import('./pages/pro-center.js'),
    presentation: 'inherit',
  },
],
```

## `ServiceProvider` client, React Providers et exports de composants

### Piloter les services et contextes React avec `options`

- **`ServiceProvider` client** : la signature du constructeur est `constructor(app: ClientApplication, context: ClientServiceProviderContext<TOptions>)`, donnant accès à `context.options` dans `register()`, `boot()` et `shutdown()`.
- **`reactProviders`** : déclarez `name`, `component`, `layer` (`'root'` ou `'application'`) ainsi que l'ordonnancement optionnel `before` / `after`. Les mutations de service ne redéclenchent pas automatiquement le rendu React ; relayez les mises à jour par abonnements ou Context.

### Propriété des composants UI du plugin et pages éjectables

- **Propriété des composants et `#imports`** : les primitives shadcn / UI Library NocoBase installées dans un plugin appartiennent à ce plugin sous `client/components/` et se résolvent via `package.json#imports` et `publishConfig.imports` (`#components/*`, `#hooks/*`, `#lib/*`). Conservez les imports de valeurs d'exécution client (`react`, `react-router`, `@base-ui/react`, `cn`, `lucide-react`) dans `peerDependencies`. Les paquets contenant uniquement des composants peuvent exporter des sous-chemins publics sans entrée plugin `./client`, mais les traductions propres au plugin nécessitent tout de même l'enregistrement d'une entrée de locales.
- **Pages éjectables (`nocobase.ejectable.client`)** : les pages déclarées pour `nocobase plugin eject` doivent rester de purs modules de composition, ne contenir aucun import relatif (`./` ou `../`) et appeler explicitement `useTranslation('<packageName>')` dès lors que la page affiche elle-même du texte traduit (voir [Personnalisation du code source](../delivery/source-customization.md)).

## Vérification et tests

Utilisez `@nocobase/app-testing/client` (`renderWithApp`, `answerApi`) pour vérifier l'enregistrement réel du plugin, la navigation entre routes, le masquage selon les permissions et le changement de langue (voir [Tests de plugin](../delivery/testing.md)) :

```bash
pnpm --filter @nocobase/app-plugin-help-center check
```

## Documentation associée

- Guides client principaux : [Pages et menus](../../app/client/pages-and-menus.md), [Client › Services et conteneur](../../app/client/services-and-container.md), [Composants frontend](../../app/client/components.md)
- Extensions de plugin complémentaires : [Extensions serveur](server.md), [Extensions de configuration](configuration.md), [Extensions d'internationalisation](i18n.md)
- Pages éjectables et structure : [Personnalisation du code source](../delivery/source-customization.md), [Structure d'un plugin](../start/plugin-structure.md)
