---
title: Configuration
metaDescription: "Maîtrisez les deux canaux de configuration côté navigateur dans NocoBase 3 : lisez la configuration publiée par le serveur via app.config.public.get(), déclarez des hooks de code et valeurs par défaut côté navigateur avec client/config/ et ClientAppConfig, et comprenez la configuration de la coque du modèle par défaut ainsi que les surcharges serveur client.*."
---

Lorsque vous concevez des interfaces navigateur, vous rencontrez généralement deux catégories de paramètres qu'il ne faut pas coder en dur dans les composants :

1. **Des interrupteurs publics ou seuils gérés côté serveur** (par exemple l'activation d'un module dans l'environnement courant ou la taille de page par défaut) : les opérateurs les maintiennent via `config.yml`, les variables d'environnement ou l'interface d'administration. Le frontend a uniquement besoin d'un accès sûr en lecture seule, sans jamais exposer au navigateur les secrets serveur ni les paramètres de connexion internes.
2. **Des réglages de niveau code qui n'existent que dans le navigateur** (tels que des callbacks de formatage de titre, des tableaux de plugins client Better Auth, ou le titre, le logo et la mise en page par défaut de la barre latérale de la coque) : ils peuvent contenir des fonctions ou des instances d'objets impossibles à exprimer en YAML, tout en devant être lus de façon cohérente et surchargés à la demande dans le frontend.

Pour éviter toute fuite de données sensibles tout en maintenant ces deux catégories bien séparées, NocoBase 3 fournit deux canaux de lecture strictement isolés sur `app.config` de `ClientApplication` :

| API | Source et portée | Exemples types |
| --- | --- | --- |
| `app.config.public.get(path, defaultValue?)` | Valeurs en lecture seule explicitement publiées par les sections de configuration serveur via `public: true`, plus les métadonnées d'exécution `i18n.defaultLocale`, `app.displayName` et `app.version` | `feature.enabled`, `feature.pageSize`, `i18n.defaultLocale` |
| `app.config.get(path, defaultValue?)` | Valeurs par défaut côté client (`defineClientPlugin({ config })` des plugins et `client/config/index.ts` de l'hôte), recouvertes par les surcharges de coque issues de `server/config/client.ts` côté serveur | `feature.formatTitle`, `app.title`, `api.baseURL`, `layout.sidebarVariant` |

Le choix du canal repose sur une frontière simple : **tout paramètre géré par les opérateurs ou administrateurs via `config.yml`, des variables d'environnement ou l'interface d'administration (qu'il soit consommé par le serveur ou par le navigateur) appartient à [Serveur > Configuration](../server/configuration.md) avec `public: true`**. Réservez `client/config/` aux hooks de code non sérialisables propres au navigateur et aux valeurs par défaut de la coque applicative.

## Charge utile à double canal injectée dans le HTML initial

Lorsque le serveur rend le HTML d'entrée de la SPA, il sérialise séparément les deux canaux dans `<script id="nocobase-runtime-config" type="application/json">`. Voici une charge utile d'exécution réelle (avec `feature.pageSize` mis à jour en ligne à `25` et le plugin d'exemple `example` installé) :

```json
{
  "version": 1,
  "config": {
    "personalSettings": { "openMode": "page" },
    "app": {
      "title": "NocoBase Configuration Demo App",
      "basePath": "/main"
    },
    "systemSettings": { "entry": "sidebar" },
    "layout": { "sidebarVariant": "sidebar" },
    "api": { "baseURL": "/main/api" }
  },
  "public": {
    "feature": {
      "enabled": true,
      "pageSize": 25
    },
    "example": {
      "enabled": true,
      "pageSize": 4
    },
    "auth": {
      "emailAndPassword": { "enabled": true }
    },
    "i18n": { "defaultLocale": "en-US" },
    "app": {
      "displayName": "Configuration Demo App",
      "version": "3.0.0-beta.15"
    }
  }
}
```

Observez la séparation stricte :

- Le canal `config` ne transporte que les surcharges d'apparence de la coque issues de `client.*` côté serveur ainsi que les chemins de montage dérivés à l'exécution (`app.basePath`, `api.baseURL`), qui fusionnent avec `client/config/` côté navigateur et se lisent via `app.config.get()`.
- Le canal `public` ne transporte que les champs explicitement marqués `public: true` ainsi que les métadonnées publiques de l'application. Les champs non publics tels que `timeoutMs` et les champs `secret: true` tels que `apiSecret` ou `secrets.keys` n'apparaissent jamais dans le HTML.

## Lire la configuration publiée par le serveur (`app.config.public`)

En poursuivant avec la section `feature` de [Serveur > Configuration](../server/configuration.md), après avoir marqué `enabled` et `pageSize` avec `public: true` dans `server/config/feature.ts`, augmentez `PublicAppConfig` côté client (soit dans un fichier dédié `client/config/public.ts`, soit à côté de `ClientAppConfig` dans `client/config/feature.ts`) :

```ts
// client/config/feature.ts (augmentation de module PublicAppConfig)
declare module '@nocobase/app-client' {
  interface PublicAppConfig {
    feature: {
      enabled?: boolean;
      pageSize?: number;
    };
  }
}
```

Lisez ces valeurs dans n'importe quel composant React ou service client via `useClientApplication()` :

```tsx
import { useClientApplication } from '@nocobase/app-client';

export function useFeaturePublicConfig() {
  const app = useClientApplication();
  return {
    // Passer une valeur par défaut sert de repli silencieux si la clé n'est pas publiée, sans avoir besoin d'appeler has()
    enabled: app.config.public.get('feature.enabled', true),
    pageSize: app.config.public.get('feature.pageSize', 20),
  };
}
```

Gardez deux garde-fous à l'esprit :

- **Ne lisez jamais de clés publiées par le serveur avec `app.config.get()`** : appeler `app.config.get()` sur un chemin publié par le serveur lève une erreur en développement pour vous rappeler d'utiliser `app.config.public.get()`, et retourne `undefined` ou la valeur par défaut en production.
- **Omettre une valeur par défaut émet un avertissement en développement** : si vous appelez `app.config.public.get('feature.enabled')` sans second argument et que le serveur n'a pas publié ce chemin, le mode développement journalise un avertissement pour vous aider à repérer un `public: true` manquant.

## Déclarer une configuration code-level réservée au navigateur (`client/config/`)

Lorsque votre application doit gérer une configuration de niveau code propre au navigateur contenant des callbacks, des instances d'objets ou des tableaux de plugins client (comme un formateur de titre personnalisé `formatTitle(item)`), ajoutez un fichier de section sous `client/config/` et augmentez `ClientAppConfig` afin de bénéficier de la même autocomplétion de chemin et de la même sûreté de typage que `PublicAppConfig` :

```ts
// client/config/feature.ts
import { defineAppConfig, type AppConfigFactory } from '@nocobase/app-client';

export interface FeaturePreviewItem {
  readonly id: string;
  readonly title: string;
  readonly summary: string;
}

export interface FeatureClientConfig {
  readonly labelPrefix: string;
  readonly minQueryLength: number;
  readonly formatTitle: (item: FeaturePreviewItem) => string;
}

declare module '@nocobase/app-client' {
  interface ClientAppConfig {
    feature: FeatureClientConfig;
  }

  interface PublicAppConfig {
    feature: {
      enabled?: boolean;
      pageSize?: number;
    };
  }
}

const feature: AppConfigFactory<FeatureClientConfig> = defineAppConfig(() => ({
  labelPrefix: '#',
  minQueryLength: 2,
  formatTitle: (item) => `#${item.id} ${item.title.trim()}`,
}));

export default feature;
```

Enregistrez-le dans `defaultAppConfigs({ ... })` au sein de `client/config/index.ts` (en conservant toutes les sections intégrées de la coque) :

```ts
// client/config/index.ts
import { defaultAppConfigs, type AppConfigFactory } from '@nocobase/app-client';
import type { AuthConfig } from '@nocobase/app-plugin-authentication/client';
import api from './api.js';
import app from './app.js';
import auth from './auth.js';
import feature from './feature.js';
import { layout, systemSettings } from './shell.js';

const defaultConfigs: AppConfigFactory<{
  auth: AuthConfig;
  app: ReturnType<typeof app>;
  api: ReturnType<typeof api>;
  feature: ReturnType<typeof feature>;
  systemSettings: ReturnType<typeof systemSettings>;
  layout: ReturnType<typeof layout>;
}> = defaultAppConfigs({
  auth,
  app,
  api,
  feature,
  systemSettings,
  layout,
});

export default defaultConfigs;
```

Vous pouvez ensuite lire la section complète ou des chemins imbriqués avec une sûreté de typage totale dans tout composant ou service client :

```tsx
const app = useClientApplication();
const featureClientConfig = app.config.get('feature');
const labelPrefix = app.config.get('feature.labelPrefix');
```

La fonction client `defineAppConfig((runtime) => ...)` reçoit le contexte d'exécution (ce qui permet à `resolveAppUrl()` de s'adapter à tout sous-chemin de montage) et n'offre pas les capacités serveur `env`, `secret` ni `writable` en base de données. Si votre application installe un plugin client qui embarque sa propre `config`, l'hôte n'a besoin de créer un fichier du même nom que lorsqu'il souhaite surcharger ses hooks ou options par défaut (voir [Développer des plugins > Extensions de configuration](../../plugins/extensions/configuration.md)).

## Structure de `client/config/` dans le modèle par défaut et surcharges serveur

Le répertoire `client/config/` du modèle par défaut contient deux types de fichiers totalement différents, et seul le premier participe à la fusion d'`AppConfig` :

| Catégorie | Fichiers | Responsabilité et comportement à l'exécution |
| --- | --- | --- |
| **Sections de configuration de la coque (dans `defaultAppConfigs`)** | `app.ts`, `api.ts`, `auth.ts`, `shell.ts`, `index.ts` | Déclare la configuration par défaut de la coque (`app`, `api`, `auth`, `systemSettings`, `layout`), dont les clés d'apparence et de mise en page peuvent être surchargées à l'exécution par `server/config/client.ts` côté serveur |
| **Navigation statique et personnalisation des icônes** | `app-menu.ts`, `settings-menu.ts`, `header-menu.ts`, `menu-icons.ts` | Modules de code statiques importés directement par la mise en page frontend pour contrôler la navigation principale, les menus de paramètres, les actions d'en-tête et le mappage personnalisé des icônes ; ne font pas partie d'`AppConfig` (voir [Pages et menus](pages-and-menus.md)) |

Chacune des cinq sections intégrées de la coque possède un périmètre bien défini :

- `app` (`app.ts`) : titre de l'application, variantes de logo (`light`, `dark`, `mark`, `markDark`), `favicon` et filigrane d'arrière-plan.
- `api` (`api.ts`) : URL de base de l'API dérivée via `resolveAppUrl('/api')` pour le préfixe de montage actif.
- `auth` (`auth.ts`) : options client Better Auth et paramètres personnalisés des authentificateurs côté navigateur.
- `systemSettings` (`shell.ts`) : emplacement du point d'entrée des Paramètres système (`sidebar`, `header`, `none`) et interrupteur global (`enabled`).
- `layout` (`shell.ts`) : style de barre latérale (`sidebar`, `floating`, `inset`) et réglages du pied de barre latérale (`sidebarFooter`).

### Surcharges à l'exécution issues de la section serveur `client`

Le modèle par défaut définit la section serveur `client` dans `server/config/client.ts` (chaque champ déclaré est `writable`, `apply: 'live'`, `liveMode: 'read-on-use'`) et injecte les valeurs résolues dans le canal `config` de `<script id="nocobase-runtime-config">` sur les réponses HTML, surchargeant ainsi les valeurs par défaut correspondantes de `client/config/app.ts` et `client/config/shell.ts`.

Lorsque les administrateurs modifient le nom de l'application, les éléments de marque, le schéma de couleurs par défaut ou la mise en page de navigation dans **Paramètres système › Apparence**, l'interface écrit dans `client.*` côté serveur via un endpoint protégé et le changement prend effet immédiatement :

![Paramètres système › Apparence : modifiez en ligne le nom de l'application, la langue par défaut, les ressources de marque et le préréglage de thème ; l'enregistrement écrit dans le stockage d'exécution de server/config/client.ts et surcharge les valeurs par défaut de client/config/ dans le HTML initial](/assets/develop/configuration/app-client-appearance-zh.png)

- **Chemins surchargeables via `config.yml` ou Paramètres système › Apparence** : `app.title`, `app.defaultColorScheme`, `app.defaultTheme`, `app.logo.{light,dark,mark,markDark}`, `app.favicon`, `app.watermark`, `personalSettings.openMode`, `systemSettings.entry` et `layout.sidebarVariant` (les éditions Professional et Enterprise exposent également `layout.sidebarFooter.{title,subtitle,href}`).
- **Frontière d'édition** : l'édition Community ne déclare pas les champs de pied de barre personnalisé dans `server/config/client.ts` et la coque les ignore ; les textes et liens personnalisés de pied de barre latérale sont disponibles dans les éditions Professional et Enterprise.
- **Ne placez jamais de valeurs sensibles ni de configuration métier ou de plugin dans `client.*`** : `client.*` est injecté en clair dans le HTML frontend et est exclusivement destiné à l'apparence et à la mise en page de la coque. Déclarez les paramètres d'exécution métier et de plugins dans leurs propres sections serveur et publiez les champs sûrs via `public: true`.

## Documentation associée

- Déclarations de configuration serveur, variables d'environnement et mises à jour en direct : [Serveur > Configuration](../server/configuration.md)
- Configuration de plugin double côté sans modèle et surcharges : [Développer des plugins > Extensions de configuration](../../plugins/extensions/configuration.md)
- Conteneur client, providers et injection HTML : [Services et conteneur](services-and-container.md), [Chargement de la configuration](../../framework/configuration-loading.md)
- Sections intégrées et dictionnaire `client.*` : [Référence de configuration](../../reference/configuration.md)
