---
title: Extensions base de données
metaDescription: "Déclarez des connexions de base de données nommées dans server/plugin.ts d'un portail NocoBase 3, appliquez les règles d'immutabilité des migrations, de nocobase-db-manifests et des seeds d'installation, et maîtrisez l'exécution base de données sur tout le cycle de vie du portail ainsi que la propriété unique des tables partagées."
---

Les portails réutilisent le runtime standard de migrations, de données initiales (seeds) et de connexions multiples des plugins serveur NocoBase 3, tout en ajoutant des conventions propres aux portails pour la déclaration des connexions nommées, les seeds d'installation uniques, la sémantique d'exécution au fil du cycle de vie et la propriété des tables partagées. Pour les constructeurs de schémas, les requêtes et la configuration générale des connexions, consultez [Extensions base de données](../../plugins/extensions/database.md) et [Connexions et dialectes](../../app/database/connections-and-dialects.md) ; pour les routes et services serveur, consultez [Extensions serveur](server.md) ; pour la machine à états complète d'installation, consultez [Cycle de vie et hôte](../lifecycle-and-host.md).

## Déclarer des connexions de base de données nommées dans `server/plugin.ts`

Déclarez les sources de tâches de base de données d'un portail sous `database.connections` dans `server/plugin.ts` à l'aide de `defineServerPlugin` :

```ts
// server/plugin.ts
import path from 'node:path';
import {
  defineServerPlugin,
  type AppServerPlugin,
} from '@nocobase/app-server/plugins';
import serviceProviders from './providers/index.js';
import routes from './routes.js';

const plugin: AppServerPlugin = defineServerPlugin({
  packageName: '@nocobase/app-portal-inventory',
  baseDir: path.resolve(import.meta.dirname, '..'),
  serviceProviders,
  routes: [routes],
  database: {
    connections: {
      main: {},
    },
  },
});

export default plugin;
```

- `packageName` est propriétaire des tâches de base de données et doit correspondre au champ `name` de `package.json`.
- `baseDir` est la racine absolue utilisée pour résoudre les répertoires relatifs : elle pointe vers la racine du paquet en mode source et vers `dist/` dans le fichier compilé `dist/server/plugin.js`.
- N'exécutez jamais de modifications de schéma ni d'écritures de données comme effets de bord à l'import d'un module ; exprimez toute évolution de schéma et toute initialisation par des migrations et des seeds.

### Pourquoi `main: {}` est intentionnel

`main: {}` sous `database.connections` n'est **ni** une chaîne de connexion, **ni** un emplacement vide pour des identifiants, **ni** une demande de provisionnement d'une nouvelle base de données. Il déclare que ce portail contribue des tâches de base de données à la connexion nommée `main` appartenant à l'hôte, en utilisant les dossiers conventionnels relatifs à `baseDir` :

```text
database/main/migrations/
database/main/seeds/
```

Plus généralement, un objet vide pour n'importe quelle connexion nommée `<conn>` pointe par défaut vers `database/<conn>/migrations/` et `database/<conn>/seeds/`. L'application hôte détient la définition de la connexion, le pilote de base de données, les identifiants et les paramètres d'exécution des tâches (voir [Extensions base de données](../../plugins/extensions/database.md) et [Connexions et dialectes](../../app/database/connections-and-dialects.md)). Pour préserver un répertoire plat existant ou une organisation historique, précisez explicitement les chemins relatifs sur l'entrée de connexion :

```ts
database: {
  connections: {
    main: {
      migrations: './database/migrations',
      seeds: './database/seeds',
    },
  },
},
```

Ne déplacez ni ne renommez jamais des migrations ou des seeds déjà exécutés dans le seul but d'adopter la structure par défaut, car cela invaliderait l'historique enregistré des tâches ainsi que les sommes de contrôle des sources.

### Déclarer des connexions nommées supplémentaires

Lorsqu'un portail stocke des données dans une base de données distincte configurée par l'hôte (par exemple une connexion nommée `warehouse`), ajoutez cette clé sous `database.connections` :

```ts
database: {
  connections: {
    main: {},
    warehouse: {},
  },
},
```

Gardez ces règles à l'esprit pour toute connexion nommée supplémentaire :

- **L'hôte doit d'abord configurer la connexion et le pilote** : déclarer une clé de connexion ne provisionne jamais une base de données. L'application hôte doit définir la connexion dans sa configuration et installer le pilote du dialecte correspondant.
- **`autoRun` au démarrage ou plan de tâches complet** : l'installation d'un portail vérifie et exécute les migrations et seeds en attente sur chaque connexion déclarée. Activez `autoRun` sur les migrations et seeds de la connexion pour une exécution au démarrage, ou exécutez un plan complet de tâches de base de données couvrant toutes les connexions requises.
- **Aucune transaction inter-bases** : les transactions ne s'étendent pas sur plusieurs connexions nommées. Si une tâche échoue sur l'une des connexions, le portail reste indisponible tandis que chaque connexion conserve son historique d'exécution afin que les nouvelles tentatives reprennent sûrement après correction de la cause (voir [Cycle de vie et hôte](../lifecycle-and-host.md)).

## Migrations, seeds métier et `nocobase-db-manifests`

### Règles d'immutabilité et génération des manifestes

Les migrations et les données initiales d'un portail suivent les mêmes garanties d'immutabilité et d'ordre global que les autres plugins (voir [Migrations de base de données](../../app/database/migrations.md) et [Données initiales et jeux d'exemple](../../app/database/seeds.md)) :

- **Ne modifiez ni ne supprimez jamais des migrations ou des seeds déjà exécutés** : conservez leurs fichiers sources intacts dans le paquet même lorsqu'un portail est désactivé ou désinstallé. Les mises à niveau, la réinstallation et la validation au démarrage vérifient toutes les noms de tâches et les sommes de contrôle SHA-256 des sources par rapport à ces fichiers.
- **Conservez `nocobase-db-manifests` dans le script `build`** : le `package.json` généré exécute `nocobase-db-manifests` immédiatement après la compilation TypeScript afin que les sorties compilées `dist/` préservent les identités des tâches sources et leurs sommes de contrôle. Ne le retirez pas :

```json
{
  "scripts": {
    "build": "tsc -p tsconfig.json && nocobase-db-manifests"
  }
}
```

### Seed d'installation vs seeds métier

Le générateur de portail crée `database/main/seeds/portal_<id>_installation.ts`, qui appelle `seedPortalInstallation` depuis `@nocobase/app-plugin-multi-portal/server` :

```ts
// database/main/seeds/portal_inventory_installation.ts
import { defineSeed, type SeedDefinition } from '@nocobase/db';
import { seedPortalInstallation } from '@nocobase/app-plugin-multi-portal/server';
import manifest from '../../../package.json' with { type: 'json' };

const seed: SeedDefinition = defineSeed({
  name: 'portal_inventory_installation',
  async run(context) {
    await seedPortalInstallation(context, manifest, false);
  },
});

export default seed;
```

- **Initialisation unique et idempotente** : `seedPortalInstallation(context, manifest, false)` crée une ligne dans `portalInstallations` (`installed: false`) uniquement si elle est absente et n'écrase jamais un état d'installation ou d'activation existant.
- **Ne le modifiez pas pour forcer l'installation au démarrage** : n'éditez jamais un seed d'installation déjà exécuté pour réinitialiser un portail ou forcer son installation à chaque redémarrage. Les hôtes autonomes qui préinstallent des portails sur une base de données vierge doivent piloter cela via un seed d'initialisation détenu par l'hôte (voir [Cycle de vie et hôte](../lifecycle-and-host.md)).
- **Séparez les seeds métier obligatoires des données de démonstration** : les seeds métier doivent contenir uniquement les données de référence stables nécessaires au fonctionnement du portail et doivent être idempotents. Placez les jeux de démonstration ou d'exemple dans un flux d'initialisation de démo explicite ou des fixtures de test plutôt que dans des seeds de production inconditionnels.

## Exécution base de données au fil du cycle de vie et propriété des tables

### Sémantique d'installation, de mise à niveau et de désinstallation

Les tâches de base de données d'un portail s'exécutent sous le verrou de cycle de vie Multi-portal et suivent l'état d'installation du portail (voir [Cycle de vie et hôte](../lifecycle-and-host.md) pour la machine à six états complète et les détails de reprise) :

| Phase du cycle de vie | Comportement d'exécution en base de données |
| --- | --- |
| **Installation** | Vérifie que chaque portail prérequis dans `dependencies` est installé, puis applique toutes les migrations et seeds en attente sur chaque connexion nommée déclarée avant d'invoquer `start(onStop)` |
| **Mise à niveau** | Au redémarrage de l'application, applique les migrations et seeds incrémentaux nouvellement ajoutés **uniquement** pour les portails déjà à l'état `installed` ; les portails non installés ne sont jamais installés automatiquement par une mise à jour du code |
| **Désinstallation** | Arrête les ressources d'exécution et définit `installed: false`, tout en **conservant l'intégralité des données métier, des enregistrements de configuration et de l'historique d'exécution des migrations et seeds** sans supprimer de tables ni annuler le schéma |
| **Échec et reprise** | Toute tâche en échec sur une connexion place le portail à l'état `failed` (`errorStep: 'database'`) tout en préservant l'historique des tâches achevées sur chaque connexion ; corrigez la connexion ou le script puis relancez via les flux de reprise pris en charge |

> [!WARNING]
> Ne modifiez jamais manuellement les tables internes `portal*`, ne supprimez jamais de lignes d'historique de tâches et ne réécrivez jamais les sommes de contrôle pour contourner un état `failed`.

### Règle du propriétaire unique pour les tables partagées

Lorsque plusieurs portails partagent une base de données hôte et référencent des données maîtres communes (par exemple, un portail Orders consultant des matériels gérés par un portail Inventory), appliquez une propriété stricte des schémas :

- **Un seul propriétaire par table partagée** : un unique portail fournisseur possède chaque table partagée et toutes ses migrations. Les portails consommateurs ne doivent jamais dupliquer de migrations de schéma ni importer des fichiers internes privés du fournisseur.
- **Collaborer via des contrats publics** : les portails consommateurs accèdent aux données partagées via le `ServiceToken` exporté publiquement par le fournisseur ou via son API HTTP authentifiée, et déclarent les identifiants des portails prérequis dans `dependencies` au sein de `PortalProvider.register()` (en complément des dépendances de paquets npm dans `package.json`) ; voir [Extensions serveur](server.md) et [Cycle de vie et hôte](../lifecycle-and-host.md).
- **Partager une base de données ne contourne jamais l'autorisation** : même lorsque deux portails partagent une même connexion nommée, chaque lecture et écriture doit appliquer les permissions de l'appelant et les périmètres de données via `c.var.authz.policy(...)` et `repository.withPolicy(policy)`. Déclarer `dependencies` n'accorde jamais d'accès aux données.

Une fois les migrations et la persistance implémentées, vérifiez l'application/annulation des migrations, les flux de création et de lecture ainsi que les refus d'accès non autorisés sur une véritable base de données de test (voir [Tests](../delivery/testing.md)).

## Documentation associée

- Consommer les tables partagées entre portails via `ServiceToken` et `dependencies` : [Extensions serveur](server.md)
- Cycle de vie en six états, reprises après échec et conservation des données : [Cycle de vie et hôte](../lifecycle-and-host.md)
- Tester les migrations de portail, la réexécution de seeds et les limites de persistance : [Tests](../delivery/testing.md)
- Modèles généraux de migration et tests `describeMigration()` : [Migrations de base de données](../../app/database/migrations.md)
