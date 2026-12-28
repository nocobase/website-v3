---
title: Générateur d'identifiants
metaDescription: "Guide pas à pas de @nocobase/snowflake et idGeneratorToken sur le serveur NocoBase 3 pour générer des identifiants distribués entiers sûrs sur 53 bits en JavaScript : utilisation prête à l'emploi, réutilisation dans les migrations et analyse, limites de débordement et de retour d'horloge, configuration manuelle multi-instances et attribution automatique de worker ID Enterprise."
---

NocoBase 3 utilise `@nocobase/snowflake` pour générer des identifiants distribués entiers sur 53 bits sûrs en JavaScript (dans la limite de `Number.MAX_SAFE_INTEGER`) à tendance croissante, conciliant localité d'index des clés primaires en base de données, transport JSON sans perte de précision et génération multi-instances sans coordinateur.

Le modèle par défaut enregistre déjà `IdGeneratorProvider` dans `server/app.ts` et préconfigure `workerId: 0` dans `server/config/snowflake.ts`. **En développement mono-instance, aucune configuration n'est requise : résolvez `idGeneratorToken` et générez immédiatement vos identifiants.**

> [!TIP]
> Les déploiements multi-instances doivent attribuer à chaque instance concurrente un `workerId` unique (`0..31`) : affectez manuellement vos réplicas statiques via `SNOWFLAKE_WORKER_ID`, ou utilisez le plugin Enterprise d'attribution automatique ci-dessous pour l'orchestration de conteneurs et la mise à l'échelle automatique. Pour l'architecture multi-instances, consultez [Présentation du déploiement en cluster](../../../manual/operations/cluster/overview.md) et [Cluster PM2 et Docker Compose](../../../manual/operations/cluster/pm2-and-docker.md).

## Démarrage rapide : générer et analyser des identifiants

### Générer des identifiants dans les services et les routes

Résolvez `idGeneratorToken` depuis `@nocobase/app-server/id-generator`, puis appelez de façon synchrone `generate()` (retourne un `number` entier sûr sur 53 bits) ou `generateString()` (retourne sa représentation décimale en chaîne de caractères) :

```ts
// Dans un gestionnaire de route ou une méthode de service métier
import { idGeneratorToken } from '@nocobase/app-server/id-generator';

const idGenerator = app.container.resolve(idGeneratorToken);

const orderId = idGenerator.generate(); // nombre entier sûr sur 53 bits
const orderIdStr = idGenerator.generateString(); // forme chaîne décimale
```

Lorsque vous stockez des identifiants Snowflake numériques en base de données, la colonne doit être de type `bigInt` (un `integer` 32 bits déborde immédiatement ; consultez [Collections et champs](../database/collections.md)). Utilisez une colonne `string` lorsque vous stockez des valeurs issues de `generateString()`.

### Réutiliser le générateur dans les migrations et données initiales

Le `container` passé aux callbacks de migrations et de données initiales (seeds) est un résolveur à liste blanche qui relie automatiquement le `idGeneratorToken` applicatif (consultez [Migrations de base de données](../database/migrations.md)). Même lorsque l'attribution automatique de créneaux Enterprise est activée, le framework acquiert un `workerId` avant d'exécuter les tâches de migration, garantissant que le code métier et les migrations partagent toujours le même générateur :

```ts
import { idGeneratorToken } from '@nocobase/app-server/id-generator';
import { defineMigration } from '@nocobase/db';

export default defineMigration({
  name: '202612100001_backfill_order_numbers',
  async up({ query, container }) {
    const idGenerator = container.resolve(idGeneratorToken);
    const rows = await query
      .selectFrom('orders')
      .select(['id'])
      .where('orderNumber', 'is', null)
      .execute();

    for (const row of rows) {
      await query
        .updateTable('orders')
        .set({ orderNumber: idGenerator.generateString() })
        .where('id', '=', row.id)
        .execute();
    }
  },
  irreversible: true,
});
```

### Analyser les composants d'un identifiant pour le diagnostic

`IdGeneratorService` n'expose que `generate()` et `generateString()`. Pour inspecter l'horodatage, l'identifiant de worker et la séquence intégrés dans un ID lors d'un diagnostic ou d'un audit, instanciez `SnowflakeIdGenerator` avec le même `epoch` et appelez sa méthode d'instance `parse()` (ce n'est pas une méthode statique, et elle accepte aussi bien `number` qu'une chaîne décimale `string`) :

```ts
import {
  SNOWFLAKE_EPOCH_SECONDS,
  SnowflakeIdGenerator,
} from '@nocobase/snowflake';

// Uniquement pour l'analyse ; epoch doit correspondre à la configuration utilisée lors de la génération (SNOWFLAKE_EPOCH_SECONDS par défaut)
const parser = new SnowflakeIdGenerator({
  workerId: 0,
  epoch: SNOWFLAKE_EPOCH_SECONDS,
});

const parts = parser.parse(orderId);
// -> { id: number, timestamp: number (secondes Unix), workerId: number, sequence: number }
```

> [!IMPORTANT]
> **Moment d'appel dans le cycle de vie** : appeler `resolve(idGeneratorToken)` pendant `ServiceProvider.register()` est sûr (l'hôte retourne une enveloppe de transfert stable), mais **n'appelez jamais `generate()` ni `generateString()` pendant `register()`**. La première génération fige immédiatement l'implémentation sous-jacente ; si elle survient avant l'enregistrement d'un plugin d'extension, l'application bascule définitivement sur le générateur manuel par défaut. L'appel dans `boot()` (après `IdGeneratorProvider`), dans les gestionnaires de routes, les tâches en arrière-plan et les migrations de base de données est toujours sûr.

## Structure, cas limites et configuration manuelle multi-instances

### Disposition sur 53 bits sûrs en JavaScript

Contrairement aux identifiants Snowflake classiques 64 bits à la milliseconde, `@nocobase/snowflake` utilise des **horodatages à la seconde** encodés sous la forme `timestampOffset * 32 * 65536 + workerId * 65536 + sequence`, si bien que chaque identifiant tient nativement dans un `number` JavaScript standard sans perte de précision sur les bits faibles lors de la sérialisation JSON :

| Segment | Largeur et plage | Description |
| --- | --- | --- |
| `timestampOffset` | Bits de poids fort (jusqu'à 32 bits) | **Secondes Unix** écoulées depuis `epoch` ; vaut par défaut `SNOWFLAKE_EPOCH_SECONDS = 1_605_024_000` (`2020-11-10T16:00:00Z`). Les valeurs en millisecondes supérieures à `1e12` sont divisées automatiquement par `1000` |
| `workerId` | 5 bits (`0..31`) | Identifiant de nœud unique par instance concurrente, plafonné à `SNOWFLAKE_MAX_WORKER_ID = 31` (jusqu'à 32 workers simultanés) |
| `sequence` | 16 bits (`0..65535`) | Compteur incrémental par seconde autorisant jusqu'à `65 536` identifiants par seconde et par worker |

### Comportement en cas de débordement et de retour d'horloge

`@nocobase/snowflake` adopte une stratégie **fail-fast sans attente active** en situation anormale afin de ne jamais bloquer la boucle d'événements Node.js :

- **Épuisement de la séquence par seconde** : générer plus de `65 536` identifiants au cours d'une même seconde Unix sur un worker lève immédiatement `'Snowflake sequence exhausted for the current second.'` au lieu d'attendre activement la seconde suivante.
- **Retour en arrière de l'horloge système** : si l'horloge système recule d'au moins 1 seconde par rapport à la dernière génération (`timestamp < lastTimestamp`), `generate()` lève immédiatement une erreur pour empêcher tout doublon d'identifiant. Les déploiements multi-nœuds en production doivent activer la synchronisation d'horloge NTP.

### Configuration manuelle multi-instances (`workerId` `0..31`)

Le fichier `server/config/snowflake.ts` du modèle par défaut déclare une configuration en lecture seule au démarrage (`bootstrap: true`, nécessitant un redémarrage en cas de modification) avec par défaut `workerId: 0` et `epoch: 1605024000`, surchargeable via la variable d'environnement **`SNOWFLAKE_WORKER_ID`** :

```yaml
# config.yml (à la racine de l'application)
snowflake:
  workerId: 1
  epoch: 1605024000
```

- **`workerId` est strictement limité aux entiers de `0..31`** : ignorez tout commentaire `0 to 1023` pouvant figurer dans d'anciens modèles ; le validateur rejette strictement toute valeur supérieure ou égale à `32`, et le générateur par défaut se construit et se valide paresseusement lors de la première génération d'identifiant.
- **Déploiement multi-instances manuel** : attribuez à chaque instance active simultanément un `workerId` distinct (`0..31`) via `SNOWFLAKE_WORKER_ID` ou un fichier `config.yml` par instance.
- **Ne modifiez jamais `epoch` en cours de vie** : conservez l'epoch par défaut sur toute application possédant déjà des données ; le modifier en cours de route entraîne des collisions d'identifiants ou des horodatages analysés erronés.

## Attribution automatique de worker ID Enterprise

> [!NOTE]
> L'attribution automatique des worker ID est fournie par le plugin Enterprise `@nocobase/app-plugin-snowflake-worker`. Les modèles Community et Professional n'incluent pas ce plugin ; les modèles Enterprise le préinstallent sans l'activer, vous devez donc remplacer explicitement la fabrique de configuration, enregistrer le plugin et définir `mode: auto` dans `config.yml`.

Dans les environnements orchestrés par conteneurs ou à mise à l'échelle automatique, maintenir `SNOWFLAKE_WORKER_ID` à la main provoque facilement des collisions. Avec `@nocobase/app-plugin-snowflake-worker` activé, les instances acquièrent et libèrent automatiquement les créneaux `0..31` via la base de données relationnelle partagée par défaut de l'application, tandis que le code métier continue d'appeler `idGeneratorToken` de façon synchrone sans aucun changement.

### Activer l'attribution automatique en trois étapes

Étape 1 : **remplacez** `server/config/snowflake.ts` dans votre application (remplacez le fichier au lieu d'empiler plusieurs fabriques de configuration ; laissez intacte la position de `IdGeneratorProvider` après `DatabaseProvider` dans `server/app.ts`) :

```ts
// server/config/snowflake.ts
import { defineSnowflakeWorkerConfig } from '@nocobase/app-plugin-snowflake-worker/config';

export default defineSnowflakeWorkerConfig();
```

Étape 2 : enregistrez explicitement les entrées serveur et CLI du plugin dans `server/plugins.ts` et `cli/plugins.ts` :

```ts
// server/plugins.ts
import snowflakeWorker from '@nocobase/app-plugin-snowflake-worker/server';
import {
  defineServerPlugins,
  type AppServerPlugins,
} from '@nocobase/app-server/plugins';

const serverPlugins: AppServerPlugins = defineServerPlugins([
  // ...autres plugins
  snowflakeWorker,
]);

export default serverPlugins;
```

```ts
// cli/plugins.ts
import snowflakeWorkerCli from '@nocobase/app-plugin-snowflake-worker/cli';
import { defineCliPlugins, type AppCliPlugins } from '@nocobase/app-cli';

const cliPlugins: AppCliPlugins = defineCliPlugins([
  // ...autres plugins CLI
  snowflakeWorkerCli,
]);

export default cliPlugins;
```

Pour afficher les **Instances en cours d'exécution** et libérer en toute sécurité les créneaux bloqués en ligne depuis **Paramètres système › Système › Préparation au cluster**, importez également `@nocobase/app-plugin-snowflake-worker/client` dans `client/plugins.ts` et ajoutez `snowflakeWorker()` à `defineClientPlugins([...])` (l'application démarre proprement même si le plugin de préparation au cluster n'est pas installé).

Étape 3 : activez explicitement `mode: auto` dans `config.yml` à la racine de l'application (lorsqu'il est omis ou défini sur `mode: manual`, le mode manuel de l'hôte reste actif sans aucun surcoût en base de données ; changer de mode nécessite un redémarrage) :

```yaml
# config.yml (à la racine de l'application)
snowflake:
  mode: auto
  # Optionnel : restreint les créneaux attribuables à un sous-ensemble de 1..32 entiers distincts dans 0..31 (les 32 par défaut ;
  # utile lors d'une migration progressive du mode manuel vers auto afin d'éviter les ID encore utilisés par les nœuds manuels)
  workerIds: [0, 1, 2, 3, 4, 5, 6, 7]
  releasePolicy:
    # Stratégie sûre par défaut ; passer à heartbeat-timeout exige un timeoutSeconds explicite (>= 86400)
    strategy: manual
```

### Quatre limites d'exécution et de risque en production

1. **Exigences de base de données et portée de configuration** : l'attribution automatique prend en charge la base de données relationnelle partagée par défaut (sans se limiter à PostgreSQL ou MySQL), prépare automatiquement sa table de coordination au démarrage et acquiert un worker ID avant l'exécution des migrations et données initiales. Sur **SQLite**, même avec `mode: auto`, le système bascule automatiquement en mode manuel hôte et journalise un avertissement. Le mode automatique hors SQLite utilise toujours l'epoch standard et ignore `workerId`, `epoch` et `SNOWFLAKE_WORKER_ID`.
2. **Les battements de diagnostic sont isolés de la génération locale** : chaque instance signale un battement toutes les `30` secondes sur un pool dédié à connexion unique (avec temporisation exponentielle jusqu'à `300` secondes en cas d'échec) et exécute un balayage de recyclage environ toutes les `5` minutes. Les coupures ou délais transitoires de la base de données ne font que journaliser des avertissements de diagnostic et **ne bloquent ni n'interrompent jamais** la génération locale d'identifiants sur un nœud déjà détenteur d'un créneau.
3. **Libération propre, délais de refroidissement et risques des politiques de libération** :
   - Lors d'un arrêt propre, une instance désactive d'abord de façon synchrone et définitive la génération locale d'identifiants, puis libère son créneau. **La libération propre comme la libération manuelle appliquent par défaut un délai de refroidissement supplémentaire nul (`0` seconde)**, n'avançant la borne de réutilisation du créneau qu'à la plus haute seconde déjà générée par ce processus afin d'empêcher toute réutilisation dans la même seconde.
   - La stratégie par défaut `strategy: manual` ne récupère jamais automatiquement les créneaux détenus par des instances arrêtées brutalement. `strategy: heartbeat-timeout` impose un `timeoutSeconds` explicite (`86400..2147483647` secondes, soit au moins 24 heures) et applique un refroidissement fixe de `60` secondes lors de la récupération après expiration (si le pool de créneaux est épuisé au démarrage, un balayage de compensation s'exécute également selon la politique enregistrée sur chaque créneau). Les politiques étant stockées sur chaque enregistrement d'attribution de créneau, **modifier `releasePolicy` ne s'applique qu'aux nouveaux créneaux alloués** et ne récupère jamais rétroactivement les créneaux déjà détenus. De plus, **ni le recyclage par délai d'expiration ni le refroidissement ne constituent un mécanisme d'escrime (fencing)** : si un ancien processus injoignable est encore en vie et génère des identifiants, réallouer le même worker ID provoque des doublons d'identifiants. Conservez la stratégie par défaut `manual` dès qu'une sécurité stricte est requise.
4. **Exigence de synchronisation des horloges locales** : l'attribution des créneaux, les vérifications de refroidissement et l'évaluation des expirations s'appuient toutes sur les **horloges locales des nœuds applicatifs et CLI** (et non sur l'heure de la base de données), et un nouveau détenteur vérifie à chaque génération que son horloge locale est strictement supérieure à la borne de réutilisation héritée. Activez la synchronisation NTP sur chaque nœud applicatif et poste d'exploitation.

### Diagnostic opérationnel, commandes CLI et endpoints HTTP

Lorsque vous détectez une instance perdue, utilisez les 4 commandes CLI enregistrées dans `cli/plugins.ts` pour l'inspection hors ligne et la libération sécurisée (les commandes d'administration ne démarrent pas l'application et n'occupent aucun créneau ; `list`, `inspect` et `release` ne créent pas les tables automatiquement, exécutez donc d'abord `prepare` si l'application n'a jamais démarré en `mode: auto` ; les créneaux ayant émis un battement dans les 120 dernières secondes sont rejetés sans reprise forcée) :

```sh
pnpm nocobase snowflake-worker prepare --json             # Créé automatiquement au premier démarrage en mode: auto ; à exécuter d'abord hors ligne
pnpm nocobase snowflake-worker list --status suspect --json
pnpm nocobase snowflake-worker inspect 7 --json
# Après avoir confirmé que l'ancien processus est définitivement arrêté et ne redémarrera pas automatiquement, prévisualisez puis passez --apply (--cooldown-seconds optionnel)
pnpm nocobase snowflake-worker release 7 --expect-owner '<owner>' --confirmed-stopped --reason 'Pod terminated' --json
pnpm nocobase snowflake-worker release 7 --expect-owner '<owner>' --confirmed-stopped --reason 'Pod terminated' --apply --json
```

`@nocobase/app-plugin-snowflake-worker/server` (et `@nocobase/app-plugin-snowflake-worker/server/tokens`) exporte `snowflakeWorkerStoreToken`, et le plugin fournit 3 endpoints HTTP éjectables (toutes les réponses portent `Cache-Control: no-store` et acceptent les clés API dotées des permissions requises) :

| Endpoint HTTP | `operationId` | Permissions et comportement |
| --- | --- | --- |
| `GET /api/snowflakeWorker/workers` | `snowflakeWorkerListWorkers` | `resource:cluster.readiness` `read` ; retourne les créneaux occupés et en refroidissement (à l'exclusion des créneaux libres ; la capacité totale est `capacity: 32`) ; en mode manuel ou sur SQLite, retourne le `workerId` fixe et une liste vide |
| `GET /api/snowflakeWorker/workers/:workerId` | `snowflakeWorkerGetWorker` | `resource:cluster.readiness` `read` (mode automatique hors SQLite uniquement) ; inspecte le statut d'un créneau et ses 20 dernières entrées d'audit de libération |
| `POST /api/snowflakeWorker/workers/:workerId/release` | `snowflakeWorkerReleaseWorker` | Requiert à la fois `resource:cluster.readiness` `read` et `resource:snowflakeWorker` `release` (risque élevé) ; `apply: false` prévisualise uniquement, tandis que `apply: true` exige un en-tête `Idempotency-Key` (format strict `<horodatage ms 13 chiffres>.<UUIDv4>`, en réutilisant la même clé et le même corps lors des reprises), `expectOwner`, `confirmedStopped: true` et `reason` (`cooldownSeconds` optionnel) |

## Implémentations personnalisées et tests unitaires

Pour remplacer l'algorithme Snowflake par défaut ou intégrer un service externe de segments d'identifiants, enregistrez une unique implémentation sur `idGeneratorImplementationToken` (depuis `@nocobase/app-server/id-generator`, implémentant `IdGeneratorImplementation`, qui étend `IdGeneratorService` avec `initialize(): Promise<void>`) lors du `ServiceProvider.register()` d'un plugin personnalisé :

- `IdGeneratorProvider.boot()` attend automatiquement `initialize()` de l'implémentation ; enregistrer plusieurs implémentations lève directement une erreur selon les règles du conteneur.
- L'hôte ne fournit pas de hook de nettoyage d'extension ; le plugin doit donc **désactiver de façon synchrone la génération avant de libérer ses ressources de façon asynchrone** dans son propre `shutdown()`. Ni un échec d'initialisation ni un arrêt ne basculent jamais silencieusement sur le générateur manuel par défaut.

Les tests unitaires peuvent instancier directement `SnowflakeIdGenerator` avec une horloge injectable `clock` afin de vérifier les entiers sûrs, les allers-retours d'analyse, le rejet des `workerId` invalides et la protection contre le retour d'horloge :

```ts
import { describe, expect, it } from 'vitest';
import {
  SNOWFLAKE_EPOCH_SECONDS,
  SnowflakeIdGenerator,
} from '@nocobase/snowflake';

describe('générateur d’identifiants snowflake', () => {
  it('génère des identifiants sûrs en JS, analyse leurs composants et rejette les entrées invalides', () => {
    let now = (SNOWFLAKE_EPOCH_SECONDS + 100) * 1_000;
    const gen = new SnowflakeIdGenerator({
      workerId: 7,
      clock: () => now,
    });

    const id = gen.generate();
    expect(Number.isSafeInteger(id)).toBe(true);
    expect(gen.parse(id)).toEqual({
      id,
      timestamp: SNOWFLAKE_EPOCH_SECONDS + 100,
      workerId: 7,
      sequence: 0,
    });

    // Rejette un workerId hors plage et un retour en arrière d'horloge
    expect(() => new SnowflakeIdGenerator({ workerId: 32 })).toThrow();
    now -= 1_000;
    expect(() => gen.generate()).toThrow('clock moved backwards');
  });
});
```

## Documentation associée

- [Migrations de base de données](../database/migrations.md) : réutilisation de `idGeneratorToken` via le conteneur restreint dans les migrations et rattrapages de données
- [Configuration](configuration.md) : configuration de démarrage en lecture seule (`bootstrap: true`), `config.yml` et correspondances de variables d'environnement
- [Services et conteneur](services-and-container.md) : phases du cycle de vie `ServiceProvider` et enregistrement / résolution des tokens de conteneur
- [Service tokens](../../reference/service-tokens.md) : référence rapide des chemins d'importation des ServiceTokens du cœur et des plugins
- [Présentation du déploiement en cluster](../../../manual/operations/cluster/overview.md) : page de préparation au cluster Enterprise et diagnostics des instances en cours d'exécution
- [Cluster PM2 et Docker Compose](../../../manual/operations/cluster/pm2-and-docker.md) : attribution de `workerId` multi-réplicas et pratiques de déploiement
