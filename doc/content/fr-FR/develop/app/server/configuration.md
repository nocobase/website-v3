---
title: Configuration
metaDescription: "Maîtrisez étape par étape la configuration serveur de NocoBase 3 : distinguer AppConfig des tables métier, déclarer une configuration statique groupée par champs sous server/config/, exposer des clés au navigateur en toute sécurité via public et activer les mises à jour à chaud avec les endpoints sectionSettings()."
---

Lors du développement d'un serveur applicatif, vous vous retrouvez toujours avec des paramètres qui ne doivent pas être codés en dur dans les fichiers sources, sans pour autant justifier des tables métier en base de données : délais d'expiration et secrets de signature de services externes, indicateurs de fonctionnalités par module, tailles de page par défaut, URL de callback tierces, etc. Lire directement `process.env` un peu partout dans le code rend difficile l'audit des variables manquantes avant le lancement et expose au risque de divulguer des secrets dans les journaux ou les réponses d'erreur.

Le système de configuration de NocoBase 3 (`AppConfig`) rassemble ces paramètres en une déclaration unique : **déclarez une section de configuration une seule fois** sous `server/config/` et vous bénéficiez automatiquement des valeurs par défaut, des correspondances explicites vers `config.yml` et les variables d'environnement, de la validation avant démarrage (`config check`) et du masquage automatique des secrets. Dès que nécessaire, il suffit d'ajouter une seule propriété pour exposer des champs sûrs au navigateur ou permettre aux administrateurs de modifier des valeurs en ligne avec synchronisation à chaud entre instances.

> [!TIP]
> Si vous avez uniquement besoin d'éditer `config.yml` et `.env` lors du déploiement, consultez [Manuel › Configuration](../../../manual/operations/configuration.md). Si vous développez un plugin réutilisable, consultez [Développer des plugins › Extensions de configuration](../../plugins/extensions/configuration.md). Pour approfondir la fusion en cinq couches, le moteur de réconciliation et le stockage chiffré interne, consultez [Chargement de la configuration](../../framework/configuration-loading.md).

## Choisir d'abord le bon emplacement : ce qui relève d'AppConfig

Tous les paramètres ajustables n'ont pas leur place dans `AppConfig`. Avant de déclarer une section, choisissez la frontière de stockage adaptée aux caractéristiques de vos données :

| Caractéristiques des données | Emplacement recommandé | Exemples courants |
| --- | --- | --- |
| Varie selon l'environnement, requis avant la connexion à la base de données ou géré par les exploitants dans `config.yml` / variables d'environnement | **Configuration statique (`AppConfig` en lecture seule)** | Délais d'expiration de services externes, interrupteurs de fonctionnalités en lecture seule, paramètres de connexion de déploiement |
| Paramètres globaux de l'application avec une base définie par les exploitants et des modifications occasionnelles en ligne par l'administrateur synchronisées entre instances | **Configuration modifiable (`AppConfig` `writable`)** | Interrupteurs de modules, tailles de page par défaut, identifiants d'intégrations externes, collections de services nommés (`dynamicEntries`) |
| Enregistrements fréquemment créés/supprimés, cloisonnés par département/utilisateur/projet ou nécessitant pagination et clés étrangères | **Tables métier en base de données (`@nocobase/db`)** | Référentiels de valeurs, modèles de circuits de validation, plans tarifaires, modèles d'export |
| Préférences personnelles propres à chaque utilisateur final | **Préférences utilisateur (`userPreferences`)** | Langue personnelle, jeu de couleurs, préréglage de thème, largeurs de colonnes de tableaux |

Le store de configuration à l'exécution est conçu pour des paramètres applicatifs modifiés peu fréquemment (plafonné à `2000` entrées au total et `64 KiB` par valeur). Dès que des données requièrent une recherche paginée, des relations avec des tables métier ou peuvent atteindre plusieurs centaines de lignes, créez directement une table métier en base de données.

## Étape 1 : Déclarer et lire une configuration statique en lecture seule

En prenant comme exemple une section applicative neutre nommée **`feature`**, commençons par le cas le plus courant : la configuration statique en lecture seule (prenant en charge `config.yml`, le mappage explicite de variables d'environnement, la validation avant démarrage et le masquage automatique, sans aucune dérive à l'exécution).

### 1. Créer un fichier de section sous `server/config/`

Créez `server/config/feature.ts` et déclarez ensemble dans `fields` le type, la valeur par défaut, la variable d'environnement et la politique de masquage de chaque champ :

```ts
// server/config/feature.ts
import {
  defineAppConfig,
  type AppConfigFactory,
} from '@nocobase/app-server/config';

export interface FeatureConfig {
  readonly timeoutMs?: number;
  readonly enabled?: boolean;
  readonly pageSize?: number;
  readonly apiSecret?: string;
}

const feature: AppConfigFactory<FeatureConfig> = defineAppConfig<FeatureConfig>(
  {
    fields: {
      timeoutMs: {
        type: 'number',
        default: 3_000,
        env: { name: 'FEATURE_TIMEOUT_MS', integer: true },
        description:
          'Délai d’expiration de requête en millisecondes (100-30000). Toute modification nécessite un redémarrage.',
        examples: [1500, 3000, 5000],
      },
      enabled: {
        type: 'boolean',
        default: true,
        env: 'FEATURE_ENABLED',
        description: 'Active ou désactive la fonctionnalité applicative.',
      },
      pageSize: {
        type: 'number',
        default: 20,
        env: { name: 'FEATURE_PAGE_SIZE', integer: true },
        description: 'Nombre par défaut d’éléments renvoyés par page (1-100).',
        examples: [10, 20, 50],
      },
      apiSecret: {
        type: 'string',
        secret: true, // Masqué automatiquement en [redacted] ; les contrôles de type interdisent public: true
        env: 'FEATURE_API_SECRET',
        description: 'Secret partagé réservé au serveur et scellé dans le store de configuration.',
      },
    },
    // Validation pure avant démarrage (aucun appel réseau, aucun accès DB, ne jamais inclure de secret dans les erreurs)
    validate(value, context) {
      if (
        value.timeoutMs !== undefined &&
        (!Number.isInteger(value.timeoutMs) ||
          value.timeoutMs < 100 ||
          value.timeoutMs > 30_000)
      ) {
        context.error(
          'timeoutMs',
          'doit être un entier compris entre 100 et 30000 millisecondes.',
        );
      }
      if (
        value.pageSize !== undefined &&
        (!Number.isInteger(value.pageSize) ||
          value.pageSize < 1 ||
          value.pageSize > 100)
      ) {
        context.error('pageSize', 'doit être un entier compris entre 1 et 100.');
      }
    },
  },
);

export default feature;
```

- L'option `env` en ligne déduit automatiquement l'analyseur de variable d'environnement à partir de `type`, hérite de `secret: true` et marque comme facultatifs les champs dotés d'une valeur par défaut. Pour les champs numériques devant être strictement entiers, passez `{ name: '...', integer: true }` afin de rejeter les nombres décimaux dès l'analyse.
- N'écrivez jamais `${VAR}` dans `config.yml` ni dans `config.example.yml` : YAML ne développe pas les variables d'environnement ; déclarez plutôt des mappages explicites via `env`.

### 2. Enregistrer dans `server/config/index.ts`

Conservez toutes les sections intégrées du modèle, montez la nouvelle section dans `defaultAppConfigs({ ... })` (le nom de propriété correspond à la clé racine dans `config.yml`) et ajoutez des exemples commentés dans `config.example.yml` sans aucun secret réel :

```ts
// server/config/index.ts
import { defaultAppConfigs } from '@nocobase/app-server/config';
import feature from './feature.js';
// ... conservez les imports existants du modèle

export default defaultAppConfigs({
  // ... conservez les sections existantes du modèle
  feature,
});
```

Définissez au besoin les valeurs de référence de déploiement dans `config.yml` :

```yaml
# config.yml
feature:
  timeoutMs: 4500
  pageSize: 30
```

### 3. Lire côté serveur

Lisez systématiquement les valeurs via `app.config.get()` dans les classes `ServiceProvider`, les services métier et les gestionnaires de routes plutôt que d'accéder directement à `process.env` :

```ts
import type { FeatureConfig } from '../config/feature.js';

const timeoutMs = app.config.get<number>('feature.timeoutMs') ?? 3_000;
const feature = app.config.get<FeatureConfig>('feature');
```

Les sections statiques en lecture seule peuvent être lues dès `register()` ou `boot()`. Les paramètres intégrés (tels que `app.publicOrigin` et `i18n.defaultLocale`) reposent exactement sur la même API ; consultez [Référence de configuration](../../reference/configuration.md). Pour lire la configuration à différents niveaux d'amorçage dans les commandes CLI, consultez [Écrire des commandes d'application](../cli/app-commands.md).

## Étape 2 : Publier des champs en toute sécurité vers le navigateur

Lorsque le navigateur doit lire un champ de configuration serveur (comme l'interrupteur `enabled` et la valeur par défaut `pageSize`), ajoutez simplement `public: true` sur les champs concernés :

```ts
// server/config/feature.ts (uniquement les ajouts incrémentaux sur les champs)
fields: {
  timeoutMs: { /* Réservé au serveur ; ne pas ajouter public */ },
  enabled: {
    type: 'boolean',
    default: true,
    public: true, // Injecté dans app.config.public du navigateur via le HTML initial
    env: 'FEATURE_ENABLED',
  },
  pageSize: {
    type: 'number',
    default: 20,
    public: true,
    env: { name: 'FEATURE_PAGE_SIZE', integer: true },
  },
  apiSecret: { /* Marqué secret: true ; TypeScript et la validation au démarrage interdisent public: true */ },
}
```

Pour lire côté navigateur les valeurs publiées par le serveur et déclarer des hooks de code exclusivement côté navigateur, consultez [Client › Configuration](../client/configuration.md).

## Étape 3 : Activer l'édition en ligne et les mises à jour à chaud à la demande

N'activez le mode modifiable que lorsque les administrateurs doivent enregistrer des changements directement depuis l'interface d'administration et les synchroniser automatiquement entre les instances du cluster. Une fois activé, la configuration est résolue selon cinq couches, de la priorité la plus faible à la plus élevée : **valeurs par défaut du code < `config.yml` < store en ligne en base de données < variables d'environnement < surcharges en mémoire dans le processus** (pour le détail complet des couches et de la réconciliation, consultez [Chargement de la configuration](../../framework/configuration-loading.md)).

### Déclarer `writable`, `apply` et s'abonner aux mises à jour à chaud

Dans `server/config/feature.ts`, ajoutez progressivement `writable: true` et `apply: 'live'` aux champs éditables en ligne (si `apply` est omis ou défini à `'restart'`, les changements prennent effet après redémarrage) :

```ts
// server/config/feature.ts (activation incrémentale de l'édition en ligne)
defineAppConfig<FeatureConfig>({
  // Par défaut liveMode vaut 'read-on-use' ; ne déclarez 'subscribe' que si vous mettez en cache des connexions/clients durables :
  // liveMode: 'subscribe',
  fields: {
    timeoutMs: {
      /* Conserver en paramètre statique de déploiement sans writable */
      apply: 'restart',
    },
    enabled: { /* ...déclaration d'origine du champ */, writable: true, apply: 'live' },
    pageSize: { /* ...déclaration d'origine du champ */, writable: true, apply: 'live' },
    apiSecret: {
      /* ...déclaration d'origine du champ (y compris secret: true) */,
      writable: true, // Chiffré au repos automatiquement avec secrets.keys
      apply: 'live',
    },
  },
  validate(value, context) { /* Conserver la validation existante */ },
});
```

Respectez deux règles lorsque vous consommez une configuration modifiable :

1. **Ne lisez jamais une section modifiable dans `ServiceProvider.register()`** : le store de configuration en base de données n'est pas encore rattaché, ce qui déclenche un avertissement `CONFIG_READ_BEFORE_STORE` et renvoie les valeurs antérieures au store. Lisez toujours dans `boot()` ou lors du traitement des requêtes.
2. **`liveMode` vaut `'read-on-use'` par défaut** : tant que votre code appelle `app.config.get()` à la demande, les mises à jour à chaud prennent effet automatiquement sans code d'abonnement supplémentaire. Ne déclarez `liveMode: 'subscribe'` sur la section que lorsqu'un service conserve en mémoire une connexion, une instance de client ou un minuteur, puis abonnez-vous dans `boot()` et désabonnez-vous dans `shutdown()` (n'appelez jamais `update()` ni `reload()` dans le callback) :

```ts
import type { Application } from '@nocobase/app-server/application';
import { ServiceProvider } from '@nocobase/service-provider';
import type { FeatureConfig } from '../config/feature.js';

export class FeatureClientProvider extends ServiceProvider<Application> {
  readonly name = 'app/feature-client';
  private unsubscribe?: () => void;

  override async boot(): Promise<void> {
    this.applyRuntimeConfig(this.app.config.get<FeatureConfig>('feature'));
    this.unsubscribe = this.app.config.subscribe<FeatureConfig>(
      'feature',
      ({ current }) => {
        this.applyRuntimeConfig(current);
      },
    );
  }

  override async shutdown(): Promise<void> {
    this.unsubscribe?.();
    this.unsubscribe = undefined;
  }

  private applyRuntimeConfig(_config: FeatureConfig | undefined): void {
    // Rafraîchir le client en mémoire ou la politique de cache
  }
}
```

> [!NOTE]
> Ne déclarez jamais `bootstrap: true` et `writable` sur une même section : les sections d'amorçage (`bootstrap`) sont lues avant la connexion à la base de données et sont toujours en lecture seule.

### Construire des endpoints de paramètres protégés avec `sectionSettings()`

NocoBase 3 ne fournit volontairement aucun endpoint d'écriture générique `/api/config` qui mélangerait tous les réglages de l'application. Les paramètres modifiables résident dans les routes propres à chaque domaine (par exemple `/api/feature/settings`) et dans les pages de System settings, protégés par l'authentification et les gardes d'autorisation administrateur (voir [Routes](routes.md) et [Autorisation](authorization.md)).

L'assistant `sectionSettings()` de `@nocobase/app-server/config` prend en charge les lectures masquées, le repli en lecture seule sous `config.store.type: none`, le filtrage par liste blanche de champs, l'ignorance des valeurs de remplacement de secrets `[redacted]`, la conversion de `null` ou des valeurs de base en `unset`, le verrouillage optimiste via `expectedRevision` ainsi que la conversion standard en `ApiError` (il appelle `app.config.toApiError()` en interne, ce qui évite toute traduction manuelle dans `onError`) :

```ts
// server/routes/feature-settings.ts
import type { Application } from '@nocobase/app-server/application';
import { sectionSettings } from '@nocobase/app-server/config';
import { apiValidator, defineApiRoutes } from '@nocobase/app-server/router';
import { authenticationToken } from '@nocobase/app-plugin-authentication/server';
import { authorizationToken } from '@nocobase/app-plugin-authorization/server';
import { Hono } from 'hono';
import { z } from 'zod';

const READ_FIELDS = ['timeoutMs', 'enabled', 'pageSize', 'apiSecret'] as const;
const WRITE_FIELDS = ['enabled', 'pageSize', 'apiSecret'] as const;

const PatchInput = z.object({
  revision: z.string().min(1),
  enabled: z.boolean().optional(),
  pageSize: z.number().int().min(1).max(100).optional(),
  apiSecret: z.string().nullable().optional(),
});

// FEATURE_SETTINGS_READ / FEATURE_SETTINGS_MANAGE sont des actions de permission déclarées dans votre module d'autorisation
export const featureSettingsRoutes = defineApiRoutes<Application>((app) => {
  const auth = app.container.resolve(authenticationToken);
  const authz = app.container.resolve(authorizationToken);
  const readFacade = sectionSettings(app.config, 'feature', {
    fields: READ_FIELDS,
  });
  const writeFacade = sectionSettings(app.config, 'feature', {
    fields: WRITE_FIELDS,
  });

  const router = new Hono();

  router.get(
    '/feature/settings',
    auth.required(),
    authz.guard(FEATURE_SETTINGS_READ),
    async (c) => {
      const canManage = await c.var.authz.can(FEATURE_SETTINGS_MANAGE);
      return c.json({ data: readFacade.read({ canUpdate: canManage }) });
    },
  );

  router.patch(
    '/feature/settings',
    auth.required(),
    authz.guard(FEATURE_SETTINGS_MANAGE),
    apiValidator('json', PatchInput),
    async (c) => {
      const { revision, ...values } = c.req.valid('json');
      const result = await writeFacade.update(values, {
        expectedRevision: revision,
        actor: c.var.authz.identity.principal.id,
      });
      return c.json({
        data: {
          ...readFacade.read({ canUpdate: true }),
          takesEffect: result.takesEffect,
          hint: result.hint,
        },
      });
    },
  );

  return router;
});
```

Ajoutez `featureSettingsRoutes` au tableau exporté dans `server/routes/index.ts` pour exposer `/api/feature/settings`. Une fois relié à une page **System settings › Feature configuration** et enregistré, l'interface affiche automatiquement la source active de chaque champ (`deployment`, `defaults`, `store`), les badges de redémarrage, les espaces réservés masqués `[redacted]` pour les secrets et le retour de prise d'effet à chaud :

![System settings › Feature configuration : le panneau de gauche présente les paramètres statiques nécessitant un redémarrage (source : deployment), les interrupteurs et la taille de page modifiables à chaud (source : store) ainsi qu'un secret API masqué ([redacted]) ; le panneau de droite lit à la fois app.config.public et le hook client/config/feature.ts](/assets/develop/configuration/app-server-feature-settings-zh.png)

- Lorsqu'une écriture modifie un champ `apply: 'restart'`, le frontend peut inspecter `takesEffect` (`'restart'` / `'restartAll'`) afin d'inviter les exploitants à redémarrer, ou invoquer `app.config.requestRestart({ scope: 'auto', reason, actor })` lorsque les permissions de redémarrage et un orchestrateur sont disponibles.
- Pour une orchestration d'écriture plus fine, utilisez directement les primitives bas niveau `planLeafPatch()`, `commitNamedEntryChanges()` et `app.config.toApiError()`.

### Gérer les entrées nommées dynamiques (telles que `providers.*`)

Si une section gère des entrées nommées ajoutées et supprimées dynamiquement (par exemple plusieurs connexions à des services externes), combinez `dynamicEntries`, `variants` et `references` dans `defineAppConfig()`, puis utilisez `namedEntryConfig()` et `findConfigReferences()` dans vos routes. Pour une déclaration complète et un exemple opérationnel, consultez [Développer des plugins › Extensions de configuration](../../plugins/extensions/configuration.md).

## Validation en développement et diagnostics CLI

Après avoir ajouté ou mis à jour des fichiers `server/config/*.ts`, utilisez la CLI intégrée pour valider les déclarations, vérifier les clés publiées, inspecter les variables d'environnement et tracer les surcharges entre couches.

### 1. Valider les déclarations et inspecter les clés publiées

```bash
pnpm nocobase config check --strict
```

Exemple de sortie (montrant `feature.enabled` et `feature.pageSize` publiés en toute sécurité dans `config.public`, tandis que `feature.timeoutMs` et `feature.apiSecret` restent côté serveur) :

```text
Checked /path/to/app/config.yml
Published to the browser (config.public):
  auth.emailAndPassword.enabled = true
  feature.enabled = true
  feature.pageSize = 30
No problems found.
```

### 2. Tracer les surcharges couche par couche pour un chemin donné (`--explain`)

Par exemple, avec une valeur par défaut dans le code à `20`, `config.yml` défini à `30` et une sauvegarde en ligne d'administrateur à `25`, passez temporairement `FEATURE_PAGE_SIZE=15` pour vérifier la priorité :

```bash
FEATURE_PAGE_SIZE=15 pnpm nocobase config get feature.pageSize --explain
```

La sortie affiche les quatre couches sources, la valeur effective finale et la raison pour laquelle le champ est en lecture seule du fait de la variable d'environnement (`lockedByEnv`) :

```text
feature.pageSize = 15 (FEATURE_PAGE_SIZE)
feature.pageSize:
  defaults: 20
  deployment (config.yml): 30
  store: 25
  env (FEATURE_PAGE_SIZE): 15
  effective: 15 from FEATURE_PAGE_SIZE (lockedByEnv)
  policy: editable=false, apply=live, recommendedTarget=env
Revisions: file=d7b78bebd9c5083c, store=5
```

### 3. Inspecter les variables d'environnement déclarées et le manifeste de configuration

```bash
# Lister toutes les variables d'environnement déclarées par l'application (les entrées [secret] sont masquées automatiquement)
pnpm nocobase config env

# Exporter toutes les métadonnées de configuration d'une section (writable, public, secret, apply, liveMode, etc.)
pnpm nocobase config manifest --section feature
```

Extrait de la sortie de `config env` pour `feature` :

```text
○ FEATURE_API_SECRET   feature.apiSecret — Server-only shared secret sealed in the config store.  [secret]
○ FEATURE_ENABLED      feature.enabled — Enable or disable the application feature.
○ FEATURE_PAGE_SIZE    feature.pageSize — Default number of items returned per page (1-100).
○ FEATURE_TIMEOUT_MS   feature.timeoutMs — Request timeout in milliseconds (100-30000). Changing it requires a restart.
```

L'exécution de `pnpm build` génère automatiquement `dist/config-manifest.json` et `dist/variables.json` pour les outils de déploiement, sans jamais embarquer les fichiers locaux `.env` ou `config.yml` dans les artefacts de build.

### Liste de contrôle des pièges courants

- **Passez `null` plutôt qu'une chaîne vide `""` pour revenir à la valeur par défaut** : écrire `""` laisse dans `store` une surcharge qui continue de masquer `config.yml`. Passer `null` ou la valeur de référence de déploiement permet à `sectionSettings()` / `planLeafPatch()` de convertir automatiquement le changement en `unset`.
- **Ne versionnez jamais `config.yml` ni `.env` dans Git** : ne versionnez que `config.example.yml` et n'inscrivez jamais de vrais mots de passe ni secrets dans le fichier d'exemple.
- **Déclarez chaque variable d'environnement via `defineAppConfig()`** : contourner `app.config.get()` pour lire directement `process.env` court-circuite `config env`, `dist/variables.json`, le masquage des secrets et la validation de type.

## Documentation associée

- Lectures double canal côté navigateur et configuration client au niveau du code : [Client › Configuration](../client/configuration.md)
- Guide d'exploitation pour `config.yml` et la rotation des clés maîtresses : [Manuel › Configuration de l'application](../../../manual/operations/configuration.md)
- Configuration de plugin bi-côté sans modèle, variantes dynamiques et migrations de mise à niveau : [Développer des plugins › Extensions de configuration](../../plugins/extensions/configuration.md)
- Frontières de configuration des portails et conservation lors de la désinstallation : [Développer des portails › Extensions configuration](../../portal/extensions/configuration.md)
- Chargement en cinq couches, moteur de réconciliation, stockage chiffré et synchronisation multi-instances : [Chargement de la configuration](../../framework/configuration-loading.md)
- Sections intégrées, variables d'environnement et codes d'erreur : [Référence de configuration](../../reference/configuration.md)
- Ensemble des options CLI : [Référence CLI](../../reference/cli.md)
