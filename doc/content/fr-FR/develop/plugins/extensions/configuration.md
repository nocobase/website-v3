---
title: Extensions de configuration
metaDescription: "Maîtrisez tout le cycle de vie de la configuration des plugins NocoBase 3 : choisissez le bon point d'entrée grâce à trois frontières physiques, livrez des configurations serveur et client sans modèle via defineServerPlugin({ config }) et defineClientPlugin({ config }), prenez en charge les surcharges hôtes, la reprise avec replaces, les variantes dynamiques et les migrations du store de configuration."
---

Lors du développement d'un plugin réutilisable, un dilemme concret se pose : le code du plugin ne peut pas connaître à l'avance les identifiants externes, les délais d'expiration ou les besoins de personnalisation UI de chaque application hôte ; en même temps, un plugin ne doit jamais lire ni écrire directement le fichier `config.yml` de l'hôte, ni obliger les hôtes à maintenir des fichiers de configuration répétitifs pour chaque plugin installé.

Pour répondre à ce besoin, NocoBase 3 conçoit la configuration des plugins autour d'un modèle symétrique des deux côtés, **sans modèle (zero-template)** : **les plugins livrent leurs valeurs par défaut intégrées, et les hôtes ne les surchargent qu'en cas de besoin** :

- Un plugin déclare sa section de configuration serveur directement dans `defineServerPlugin({ config })` (et de façon symétrique dans `defineClientPlugin({ config })` lorsque des hooks de code propres au navigateur sont nécessaires), **sans copier aucun fichier modèle dans le dépôt de l'hôte**.
- L'hôte n'a qu'à enregistrer le plugin dans `server/plugins.ts` et `client/plugins.ts` pour qu'il fonctionne immédiatement : `config check`, `config env` et `config manifest` le reconnaissent automatiquement.
- Ce n'est que lorsque l'hôte a réellement besoin de personnaliser des valeurs par défaut, d'ajuster des règles ou de remplacer des callbacks frontend qu'il surcharge la section de même nom sous son propre répertoire `server/config/` ou `client/config/`.

Pour les bases côté application de `defineAppConfig()`, `writable`, `sectionSettings()` et du double canal navigateur, consultez [Configuration serveur](../../app/server/configuration.md) et [Configuration client](../../app/client/configuration.md). Ci-dessous, nous utilisons le plugin de référence neutre officiel **`@nocobase/app-plugin-config-example` (section `example`)** pour parcourir étape par étape des extensions de configuration exécutables des deux côtés, l'intégration sans modèle, les variantes dynamiques, la reprise commerciale et les migrations de mise à niveau.

## Choisir le bon point d'entrée grâce à trois frontières

Avant d'ajouter des paramètres ou des hooks de personnalisation à un plugin, choisissez le bon emplacement grâce à trois frontières disjointes :

| Besoin | Propriétaire unique | Comment l'hôte le modifie / le lit au runtime |
| --- | --- | --- |
| **Paramètres modifiés par les exploitants ou administrateurs** (nécessitant `config.yml`, des variables d'environnement, `secret`, une validation ou une sauvegarde en ligne, qu'ils soient utilisés côté serveur ou client) | `defineServerPlugin({ config })` (marquez `public: true` sur les champs lisibles par le navigateur) | Les hôtes configurent via `config.yml` / `.env` / l'interface Paramètres, ou surchargent `server/config/<name>.ts` à la demande ; le serveur lit `app.config.get()`, le client lit `app.config.public.get()` |
| **Valeurs par défaut d'exécution propres au navigateur ou hooks non sérialisables** (callbacks, instances de classe, tableaux de plugins client) | `defineClientPlugin({ config })` (optionnel ; omettez-le s'il n'est pas utilisé) | Les hôtes surchargent `client/config/<name>.ts` à la demande ; le client lit `app.config.get()` |
| **Interrupteurs structurels au moment de la composition** (contrôlant quelles routes ou quels providers un plugin enregistre) | Paramètre `options` de `defineClientPlugin<TOptions>()` | Les hôtes transmettent des options dans `client/plugins.ts`, par exemple `configExample({ ... })` |

*(Si vous devez stocker plusieurs enregistrements métier, paginer ou filtrer des requêtes, ou isoler des données par département/rôle, créez des tables métier dans `database/migrations/` : cela n'a pas sa place dans `AppConfig`.)*

Respectez trois règles impératives :

- **Ne lisez et n'écrivez jamais `config.yml` directement, et ne lisez pas `process.env` de manière ad hoc** : déclarez `env` dans les `fields` de `defineAppConfig()` côté serveur, et lisez les valeurs résolues exclusivement via `app.config`.
- **Ne placez jamais de secrets dans `public`** : les valeurs sensibles restent sur le serveur ; les types TypeScript comme la validation au démarrage rejettent la déclaration simultanée de `public: true` et `secret: true` sur un même champ.
- **Ne supposez jamais que le store de configuration en base de données est activé** : un hôte peut s'exécuter avec `config.store.type: none`.

## Étape 1 : Livrer une configuration serveur intégrée (sans modèle)

### Écrire une fabrique de configuration sans effets de bord

Placez votre fabrique de configuration dans un module autonome `server/config.ts` et exportez-la depuis `./config` et `./server`. L'import de ce fichier ne doit jamais ouvrir de connexion, accéder à la base de données ni lire `process.env` directement :

```ts
// packages/app-plugin-config-example/server/config.ts
import {
  defineAppConfig,
  type AppConfigDefinition,
  type AppConfigFactory,
} from '@nocobase/app-server/config';

export interface ExampleConfig {
  readonly timeoutMs?: number;
  readonly enabled?: boolean;
  readonly pageSize?: number;
  readonly apiSecret?: string;
  readonly defaultProvider?: string;
  readonly providers?: Readonly<Record<string, ExampleProviderConfig>>;
}

export function defineExampleConfig(
  overrides: Partial<AppConfigDefinition<ExampleConfig>> = {},
): AppConfigFactory<ExampleConfig> {
  return defineAppConfig<ExampleConfig>({
    ...overrides,
    fields: {
      timeoutMs: {
        type: 'number',
        default: 3_000,
        apply: 'restart', // Paramètre de déploiement statique ; nécessite un redémarrage et n'est pas modifiable dans l'interface
        env: { name: 'EXAMPLE_TIMEOUT_MS', integer: true },
        description:
          'Request timeout in milliseconds (100-30000). Changing it requires a restart.',
        examples: [1500, 3000, 5000],
      },
      enabled: {
        type: 'boolean',
        default: true,
        writable: true,
        apply: 'live',
        public: true,
        env: 'EXAMPLE_ENABLED',
        description: 'Enable or disable the example feature.',
      },
      pageSize: {
        type: 'number',
        default: 20,
        writable: true,
        apply: 'live',
        public: true,
        env: { name: 'EXAMPLE_PAGE_SIZE', integer: true },
        description: 'Maximum number of items returned per request (1-100).',
        examples: [10, 20, 50],
      },
      apiSecret: {
        type: 'string',
        secret: true, // Automatiquement masqué et chiffré au repos ; env hérite de secret: true et du caractère optionnel
        writable: true,
        apply: 'live',
        env: 'EXAMPLE_API_SECRET',
        description: 'Server-only shared secret sealed in the store.',
      },
      defaultProvider: {
        type: 'string',
        writable: true,
        apply: 'live',
        references: 'example.providers',
        description: 'Default provider name under example.providers.',
      },
      ...overrides.fields,
    },
    validate: [validateExample, ...extraValidators],
  });
}

export const exampleConfig: AppConfigFactory<ExampleConfig> =
  defineExampleConfig();
```

### Attacher à `defineServerPlugin({ config })`

Déclarez la section intégrée du plugin (ainsi que ses variantes dynamiques intégrées dans `configVariants`) directement dans `server/plugin.ts`. Vous n'avez besoin ni d'un dossier `templates/`, ni de `tsconfig.templates.json`, ni d'un manifeste de configuration supplémentaire dans `package.json` :

```ts
// packages/app-plugin-config-example/server/plugin.ts
import path from 'node:path';
import {
  defineServerPlugin,
  type AppServerPlugin,
} from '@nocobase/app-server/plugins';
import {
  exampleConfig,
  httpProviderVariant,
  localProviderVariant,
} from './config.js';
import { ExampleServiceProvider } from './provider.js';
import { settingsRoutes } from './routes.js';

const exampleServerPlugin: AppServerPlugin = defineServerPlugin({
  packageName: '@nocobase/app-plugin-config-example',
  baseDir: path.resolve(import.meta.dirname, '..'),
  // Actif automatiquement dès l'enregistrement par un hôte ; reconnu par config check, config env et config manifest
  config: {
    example: exampleConfig,
  },
  configVariants: [localProviderVariant, httpProviderVariant],
  serviceProviders: [ExampleServiceProvider],
  routes: [settingsRoutes],
  database: {
    migrations: './database/migrations',
  },
});

export default exampleServerPlugin;
```

- Les classes `ServiceProvider` serveur ne doivent jamais lire de sections modifiables en ligne dans `register()` (cela émet `CONFIG_READ_BEFORE_STORE`) ; lisez via `this.app.config.get<ExampleConfig>('example')` dans `boot()` ou au moment de l'utilisation. `liveMode` vaut `'read-on-use'` par défaut et ne nécessite aucun code d'abonnement ; déclarez `liveMode: 'subscribe'` et abonnez-vous dans `boot()` / désabonnez-vous dans `shutdown()` uniquement lorsque des connexions ou caches en mémoire doivent être reconstruits de manière proactive.
- Utilisez `requiredConfigSections` lorsque vous **dépendez d'une section existante appartenant à un autre plugin ou au framework** (par exemple un plugin d'extension dépendant de `example` ou `notification`) ; les sections déclarées via le champ `config` du plugin lui-même sont enregistrées automatiquement.

## Étape 2 : Lectures côté client et configuration de code spécifique au navigateur

### Lire la configuration publiée par le serveur (`app.config.public`)

Étendez `PublicAppConfig` dans un module client (et importez-le depuis `client/plugin.ts`) afin que les hôtes et les plugins en aval bénéficient d'une complétion de types complète :

```ts
// packages/app-plugin-config-example/client/public-config.ts
import type { ClientApplication } from '@nocobase/app-client';

declare module '@nocobase/app-client' {
  interface PublicAppConfig {
    example: {
      enabled?: boolean;
      pageSize?: number;
    };
  }
}

export function readExamplePublic(app: Pick<ClientApplication, 'config'>) {
  return {
    enabled: app.config.public.get('example.enabled', true),
    pageSize: app.config.public.get('example.pageSize', 20),
  };
}
```

### Déclarer à la demande des hooks de code côté navigateur (`defineClientPlugin({ config })`)

Si votre plugin n'a aucun hook de callback propre au navigateur ni tableau de plugins client, ignorez entièrement cette étape. Lorsque vous avez besoin de valeurs par défaut et de callbacks côté navigateur que les hôtes peuvent surcharger à la demande, attachez-les symétriquement à `defineClientPlugin({ config })` :

```ts
// packages/app-plugin-config-example/client/config.ts
import { defineAppConfig, type AppConfigFactory } from '@nocobase/app-client';

export interface ExampleClientItem {
  readonly id: string;
  readonly category: string;
  readonly title: string;
  readonly summary: string;
}

export interface ExampleClientConfig {
  readonly labelPrefix?: string;
  readonly minQueryLength?: number;
  readonly formatTitle?: (item: ExampleClientItem) => string;
}

declare module '@nocobase/app-client' {
  interface ClientAppConfig {
    example: ExampleClientConfig;
  }
}

export function defaultFormatTitle(item: ExampleClientItem): string {
  return item.title.trim();
}

export const defaultExampleClientConfig: AppConfigFactory<ExampleClientConfig> =
  defineAppConfig<ExampleClientConfig>(() => ({
    labelPrefix: 'Example',
    minQueryLength: 2,
    formatTitle: defaultFormatTitle,
  }));

export function defineExampleClientConfig(
  factory: AppConfigFactory<ExampleClientConfig> = defaultExampleClientConfig,
): AppConfigFactory<ExampleClientConfig> {
  return defineAppConfig(factory);
}
```

Enregistrez la configuration client par défaut via `config` dans `client/plugin.ts` et montez la page de paramètres dans la catégorie **System settings › Application** :

```ts
// packages/app-plugin-config-example/client/plugin.ts
import {
  defineClientPlugin,
  defineSystemSettingsRoutes,
  SYSTEM_SETTINGS_CATEGORIES,
  type AppClientPluginFactory,
} from '@nocobase/app-client/plugins';
import { SlidersHorizontal } from 'lucide-react';
import { exampleSettingsPageAccess } from '../shared/access.js';
import { defaultExampleClientConfig } from './config.js';
import locales from './locales/index.js';
import './public-config.js';
import serviceProviders from './service-provider.js';

const exampleClientPlugin: AppClientPluginFactory = defineClientPlugin({
  packageName: '@nocobase/app-plugin-config-example',
  locales,
  // Configuration par défaut sans modèle, de priorité inférieure au client/config/index.ts de l'hôte et à client.* côté serveur
  config: {
    example: defaultExampleClientConfig,
  },
  serviceProviders,
  routes: defineSystemSettingsRoutes([
    {
      name: 'exampleSettings',
      parent: SYSTEM_SETTINGS_CATEGORIES.application,
      path: '/example',
      auth: 'required',
      authz: exampleSettingsPageAccess,
      navigation: {
        title: 'navigation.title',
        description: 'navigation.description',
        icon: SlidersHorizontal,
        order: 250,
      },
      breadcrumb: { title: 'navigation.title' },
      componentLoader: () => import('./pages/settings-page.js'),
    },
  ]),
});

export default exampleClientPlugin;
```

## Étape 3 : Vérifier le câblage sans modèle, les surcharges hôtes et la reprise commerciale

### Intégration hôte sans modèle et résultat en direct

Dans l'application hôte, l'enregistrement du point d'entrée du plugin suffit (**aucun fichier modèle `example.ts` n'a besoin d'être ajouté** sous `server/config/` ou `client/config/`) :

```bash
pnpm nocobase plugin register @nocobase/app-plugin-config-example --no-install
pnpm nocobase config check --strict
pnpm nocobase config manifest --section example
pnpm nocobase config env
```

Démarrez l'application et ouvrez **System settings › Config example** pour utiliser immédiatement les paramètres statiques en lecture seule, les mises à jour à chaud en ligne, la rotation de secrets `[redacted]`, la liaison du fournisseur par défaut et le panneau d'aperçu en direct sur la droite :

![System settings › Config example (Basic settings) : fonctionne intégralement sans aucun fichier modèle de configuration dans l'hôte ; le panneau de gauche affiche les paramètres serveur en lecture seule et modifiables à chaud, tandis que le panneau de droite prévisualise à la fois la configuration publique du serveur et les hooks de configuration client](/assets/develop/configuration/plugin-example-basic-zh.png)

L'exécution de `pnpm nocobase config manifest --section example` confirme que le système de configuration reconnaît automatiquement chaque champ, chaque entrée du canal public, chaque secret et chaque variante dynamique déclarés par le plugin :

```json
{
  "schemaVersion": 1,
  "sections": {
    "example": {
      "bootstrap": false,
      "writable": ["providers.*.type", "enabled", "pageSize", "apiSecret", "defaultProvider"],
      "liveMode": "read-on-use",
      "secret": ["apiSecret"],
      "public": ["enabled", "pageSize"],
      "variants": {
        "providers.*": {
          "by": "type",
          "fields": {
            "local": ["enabled", "prefix"],
            "http": ["enabled", "endpoint", "apiKey"]
          }
        }
      },
      "dynamicEntries": {
        "providers.*": {
          "keyPattern": "^[a-z][a-z0-9-]*$",
          "reserved": ["default"],
          "isolated": true
        }
      }
    }
  }
}
```

`pnpm nocobase config env` liste également automatiquement toutes les variables d'environnement déclarées par le plugin :

```text
○ EXAMPLE_API_SECRET   example.apiSecret — Server-only shared secret sealed in the store.  [secret]
○ EXAMPLE_ENABLED      example.enabled — Enable or disable the example feature.
○ EXAMPLE_PAGE_SIZE    example.pageSize — Maximum number of items returned per request (1-100).
○ EXAMPLE_TIMEOUT_MS   example.timeoutMs — Request timeout in milliseconds (100-30000). Changing it requires a restart.
```

### Surcharges hôtes à la demande et ordre de priorité de fusion

Ce n'est que lorsqu'un hôte a réellement besoin de personnaliser des valeurs par défaut, des règles ou des hooks frontend qu'il crée manuellement un fichier de section du même nom et l'enregistre dans `index.ts` :

- **Surcharger des hooks de code client (`client/config/example.ts` de l'hôte)** : exportez `defineExampleClientConfig(() => ({ formatTitle: (item) => \`[\${item.id}] \${item.title}\` }))` ; tous les champs non surchargés conservent automatiquement les valeurs par défaut du plugin.
- **Surcharger une section serveur (`server/config/example.ts` de l'hôte)** :
  - Exporter une fabrique légère sans `.rules`, telle que `defineAppConfig(() => ({ pageSize: 50 }))`, fusionne en profondeur les surcharges de valeurs par défaut tout en préservant l'ensemble des règles `fields`, `env`, `public`, `secret`, `writable` et `validate` du plugin ;
  - Exporter une fabrique complète avec `.rules`, telle que `defineExampleConfig({ ... })`, transfère à l'hôte la pleine propriété des règles et validateurs de la section (sans exécuter de validations en double).

Ordre de priorité de fusion (du plus faible au plus élevé) :
- **Serveur** : `config du plugin < server/config/ de l'hôte < config.yml < store en ligne en base de données < variables d'environnement < surcharges mémoire en cours de processus`
- **Client** : `config du plugin < client/config/ de l'hôte < client.* côté serveur (clés de shell déclarées)`

### Protection contre les conflits et reprise commerciale (`replaces`)

Deux plugins ordinaires déclarant le même nom de section échouent immédiatement au démarrage. Lorsqu'un plugin dérivé ou commercial doit reprendre la section d'un plugin de base (par exemple pour ajouter des champs et des validateurs commerciaux), déclarez explicitement `replaces` dans `defineServerPlugin({ config })` (ou symétriquement dans `defineClientPlugin({ config })`) sans toucher aux fichiers de l'hôte :

```ts
// packages/app-plugin-config-example-pro/server/plugin.ts
export default defineServerPlugin({
  packageName: '@acme/app-plugin-config-example-pro',
  baseDir: path.resolve(import.meta.dirname, '..'),
  config: {
    example: {
      factory: defineExampleProConfig(),
      replaces: '@nocobase/app-plugin-config-example',
    },
  },
  serviceProviders,
  routes,
});
```

Quel que soit l'ordre d'enregistrement entre le plugin de base et le plugin d'extension, le plugin de remplacement l'emporte de manière déterministe. La désinstallation de l'extension rétablit automatiquement la section du plugin de base, tandis que les surcharges propres à l'hôte conservent toujours la priorité absolue.

## Pages de paramètres de plugin et contraintes API

Lorsqu'un plugin expose une édition en ligne aux administrateurs, réutilisez `sectionSettings()` issu de [Configuration serveur](../../app/server/configuration.md) (qui gère le masquage, le mode lecture seule sous `config.store.type: none`, la liste blanche de champs, l'ignorance de `[redacted]`, le verrouillage optimiste et la correspondance `ApiError`) et respectez trois frontières propres aux plugins :

- **System settings vs Personal settings** : montez les paramètres modifiables à l'échelle de l'application dans System settings avec `defineSystemSettingsRoutes()` (voir [Extensions client](client.md)) et enregistrez les permissions via `authz.resources.define()` dans le `boot()` serveur ; stockez les préférences personnelles via `definePersonalSettingsRoutes()` dans les préférences utilisateur plutôt que dans `AppConfig`.
- **Retour utilisateur et audit** : signalez le résultat des actions frontend via `useToaster()` (associé à `errorToastOptions(error)` en cas d'échec) ; annotez les routes d'écriture avec `describeAudit(false)` (`@nocobase/audit`) afin d'éviter de dupliquer le journal d'audit masqué produit par le service de configuration lui-même, et marquez éventuellement les routes de lecture avec `'x-agent-read-opt-out'` dans `describeRoute()`.
- **Ne divulguez jamais de secrets en clair** : les charges utiles de réponse doivent toujours provenir des méthodes masquées `settings.read()` / `config.items()` ; n'envoyez jamais `layers({ redacted: false })` au client.

## Entrées nommées dynamiques et extensions de variantes inter-plugins

### Groupes d'entrées dynamiques et protection des références inter-champs

Lorsqu'un plugin gère plusieurs entrées nommées homogènes ou hétérogènes (comme `example.providers.*` dans `@nocobase/app-plugin-config-example`, prenant en charge les variantes `local` et `http`), combinez `dynamicEntries`, `variants`, `defineConfigVariant()` et `references`, puis associez-les à `namedEntryConfig()` et `findConfigReferences()` dans vos routes :

```ts
// packages/app-plugin-config-example/server/config.ts
import {
  defineConfigVariant,
  type NormalizedConfigVariant,
} from '@nocobase/app-server/config';

export const localProviderVariant: NormalizedConfigVariant =
  defineConfigVariant({
    section: 'example',
    group: 'providers.*',
    variant: 'local',
    fields: {
      enabled: { type: 'boolean', writable: true },
      prefix: {
        type: 'string',
        writable: true,
        description: 'Optional key prefix used by the local provider.',
        examples: ['app_', 'demo_'],
      },
    },
  });

export const httpProviderVariant: NormalizedConfigVariant = defineConfigVariant(
  {
    section: 'example',
    group: 'providers.*',
    variant: 'http',
    fields: {
      enabled: { type: 'boolean', writable: true },
      endpoint: {
        type: 'string',
        required: true,
        writable: true,
        description: 'Remote HTTP provider endpoint URL.',
      },
      apiKey: {
        type: 'string',
        secret: true,
        writable: true,
        description: 'API key sent to the remote HTTP provider.',
      },
    },
    validate(entry, context) {
      if (
        typeof entry.endpoint !== 'string' ||
        !/^https?:\/\/\S+$/u.test(entry.endpoint.trim())
      ) {
        context.error('endpoint', 'must be an http:// or https:// URL.');
      }
    },
  },
);
```

Une fois `dynamicEntries`, `variants` et `defaultProvider.references: 'example.providers'` activés dans `defineExampleConfig()`, les administrateurs peuvent créer des entrées en ligne, basculer entre les formulaires de variantes et supprimer des entrées en toute sécurité grâce à la protection de références dans l'onglet **Named providers** :

![System settings › Config example (Named providers) : création en ligne de fournisseurs nommés hétérogènes local (primary) et http (remote, secret configuré), avec findConfigReferences() empêchant la suppression accidentelle du fournisseur par défaut actif](/assets/develop/configuration/plugin-example-providers-zh.png)

> [!TIP]
> Dans les plugins intégrés de production, la gestion multifournisseur comme **System settings › Mail** repose exactement sur le même mécanisme `dynamicEntries` et `variants` :
>
> ![Exemple intégré multivariante : System settings › Mail gère plusieurs fournisseurs de messagerie à l'aide du même mécanisme de groupe dynamique et de validation par variante](https://static-docs.nocobase.com/v3/manual/foundation/mail-settings-v2.webp)

### Étendre des groupes dynamiques de l'hôte entre plugins (`configVariants`)

Pour ajouter une nouvelle variante à un groupe dynamique existant appartenant au framework ou à un autre plugin (comme `example.providers.*`, `auth.authenticators.*` ou `notification.channels.*`), ne dupliquez jamais la section de l'hôte : exportez la variante et attachez-la via `defineServerPlugin({ configVariants })` :

```ts
// packages/app-plugin-config-example-webhook/server/plugin.ts
import path from 'node:path';
import { defineConfigVariant } from '@nocobase/app-server/config';
import { defineServerPlugin } from '@nocobase/app-server/plugins';

export const webhookProviderVariant = defineConfigVariant({
  section: 'example',
  group: 'providers.*',
  variant: 'webhook',
  fields: {
    enabled: { type: 'boolean', default: true, writable: true },
    url: { type: 'string', required: true, writable: true },
    signingSecret: { type: 'string', secret: true, writable: true },
  },
});

export default defineServerPlugin({
  packageName: '@acme/app-plugin-config-example-webhook',
  baseDir: path.resolve(import.meta.dirname, '..'),
  requiredConfigSections: ['example'],
  configVariants: [webhookProviderVariant],
  serviceProviders: [],
});
```

`resolveAppRuntime()` fusionne automatiquement les `configVariants` de tous les plugins avant de charger les variables d'environnement et d'ouvrir le store de configuration. Pour ajouter des méthodes d'authentification, réutilisez `defineAuthenticatorVariant()` depuis `@nocobase/app-plugin-authentication/server`.

## Migrations de mise à niveau pour la configuration modifiable et les secrets

Les valeurs modifiables enregistrées en ligne par les administrateurs sont persistées par chemin complet (tel que `example.pageSize`) dans la table `configEntries`. Lorsqu'une version ultérieure renomme ou supprime un chemin modifiable, ou migre des paramètres existants depuis d'anciennes tables métier vers le store d'exécution, utilisez les utilitaires de migration de `@nocobase/app-plugin-config/server/migration` (et déclarez `@nocobase/app-plugin-config` dans `peerDependencies`).

**Conservez toujours la transaction de migration par défaut (ne définissez pas `transaction: false`)** afin que les mises à jour de données et `configMeta.revision` soient validées de façon atomique ; sur des bases vierges où la table n'existe pas encore, les utilitaires renvoient `'missing'` sans erreur :

```ts
// packages/app-plugin-config-example/database/migrations/202702010001_migrate_example_store.ts
import {
  removeConfigStoreEntry,
  renameConfigStoreEntry,
  seedConfigStoreEntries,
} from '@nocobase/app-plugin-config/server/migration';
import { defineMigration, type MigrationDefinition } from '@nocobase/db';

const migration: MigrationDefinition = defineMigration({
  name: '202702010001_migrate_example_store',
  async up(context) {
    // 1. Renommer un ancien chemin (les valeurs scellées sont déscellées sous l'ancien chemin puis rescellées sous le nouveau ; renvoie 'skipped' si la cible existe)
    if (
      (await renameConfigStoreEntry(
        context,
        'example.limit',
        'example.pageSize',
      )) === 'skipped'
    ) {
      await removeConfigStoreEntry(context, 'example.limit');
    }

    // 2. Supprimer un chemin déprécié
    await removeConfigStoreEntry(context, 'example.legacyFlag');

    // 3. Lors de l'importation de valeurs existantes depuis d'anciennes tables, marquez toujours les chemins sensibles avec secret: true
    await seedConfigStoreEntries(context, [
      { path: 'example.apiSecret', value: legacySecret, secret: true, updatedBy: 'migration' },
    ]);
  },
  irreversible: true,
});

export default migration;
```

- Ne renommez jamais directement un chemin en clair vers un chemin secret (le démarrage échouera avec `CONFIG_STORE_UNSEALABLE`). `seedConfigStoreEntries()` ignore les valeurs `null` / `undefined`, est idempotent par défaut (ignore les clés existantes sauf si `{ overwrite: true }` est passé) et interrompt l'opération avec `CONFIG_SECRET_REQUIRES_SEALED_STORE` si `secret: true` est utilisé alors que `secrets.keys` n'est pas prêt.

## Liste de vérification et documentation associée

Avant de publier un plugin, couvrez trois catégories de tests :

1. **Tests serveur sans modèle et store** : vérifiez que `config check` / `manifest` / `env` fonctionnent automatiquement sans fichiers modèles dans l'hôte, l'ordre de priorité (`env > store d'exécution > fichier de configuration > valeurs par défaut`), l'absence de secrets dans `publicValues()`, le mode lecture seule de `sectionSettings()` sous `config.store.type: none`, la gestion multivariante ainsi que les gardes de suppression `findConfigReferences()`, et les migrations du store de configuration.
2. **Tests de fusion et de sûreté des types côté client** : vérifiez la priorité `config du plugin < client/config/ de l'hôte < client.* côté serveur`, la surcharge du hook `formatTitle`, l'autocomplétion des chemins `ClientAppConfig` et l'isolation de `app.config.public`.
3. **Tests de conflit et de reprise** : vérifiez que le démarrage échoue lorsque deux plugins revendiquent la même section sans `replaces`, que la reprise avec `replaces` est déterministe quel que soit l'ordre d'enregistrement, et que `server/config/` de l'hôte conserve toujours la priorité de surcharge maximale.

Documentation associée :

- Guides de configuration d'application : [Configuration serveur](../../app/server/configuration.md), [Configuration client](../../app/client/configuration.md)
- Points d'entrée serveur et client des plugins : [Extensions serveur](server.md), [Extensions client](client.md)
- Modèle en cinq couches, moteur de réconciliation et synchronisation multi-instances : [Chargement de la configuration](../../framework/configuration-loading.md)
- Sections intégrées et dictionnaire des codes d'erreur : [Référence de configuration](../../reference/configuration.md)
- Spécificités de configuration des portails et sémantique de rétention : [Extensions de configuration des portails](../../portal/extensions/configuration.md)
