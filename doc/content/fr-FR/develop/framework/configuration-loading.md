---
title: Chargement de la configuration
metaDescription: "Comprendre l'architecture de configuration de NocoBase 3 : fusion en couches et modes de fonctionnement, démarrage en deux phases et contraintes de lecture précoce, mises à jour à chaud sécurisées et stockage chiffré, synchronisation multi-instances, isolation navigateur double canal et points d'extension pour stores et notifiers personnalisés."
---

Le système de configuration de NocoBase 3 repose sur quatre couches collaboratives : `@nocobase/config` (moteur de fusion en couches, chargement des sources et abstraction de store), `@nocobase/app-server/config` (règles de déclaration, moteur de réconciliation, masquage et points d'extension), `@nocobase/app-plugin-config` (store base de données par défaut et synchronisation multi-instances) et `@nocobase/app-client` (isolation double canal côté navigateur).

> [!TIP]
> Cette page s'adresse aux développeurs qui souhaitent comprendre les mécanismes internes ou concevoir des stores de configuration et des adaptateurs de notifier personnalisés. Pour déclarer une configuration dans une application ou un plugin, consultez [Configuration serveur](../app/server/configuration.md) et [Extensions de configuration](../plugins/extensions/configuration.md). Pour l'exploitation lors du déploiement, consultez [Configuration de l'application](../../manual/operations/configuration.md). Pour les sections intégrées, les limites de capacité et les codes d'erreur, consultez [Référence de configuration](../reference/configuration.md).

## Modèle en couches et modes de fonctionnement

Le système de configuration sépare les règles définies dans le code, le socle de déploiement, les surcharges à l'exécution et les reprises par variables d'environnement en couches distinctes, les déclarations de code fixant d'emblée la frontière de permission de chaque chemin (les exploitants peuvent durcir les restrictions via les variables d'environnement ou `config.locked`, mais jamais les assouplir) :

::figure config-layers | Couches de configuration et responsabilités dans NocoBase 3

### Trois niveaux de permission de chemin et deux modes de fonctionnement

- **Trois niveaux de permission de chemin** (cartes de gauche du schéma) :
  - **Bootstrap (`bootstrap: true`)** : paramètres fondamentaux requis avant toute connexion à la base de données (`config`, `database`, `secrets`, `server`, `snowflake`) ; **toujours en lecture seule**, fournis uniquement par les fichiers de déploiement ou les variables d'environnement ;
  - **Standard (lecture seule par défaut)** : paramètres ordinaires de déploiement qui n'entrent jamais dans le store runtime ;
  - **Modifiable (`writable`)** : paramètres que les administrateurs peuvent modifier en ligne dans l'interface d'administration ou via la CLI et persister dans le store runtime.
- **Deux modes de fonctionnement** (bas du schéma) :
  - **Mode mixte dynamique/statique (`config.store.type: database` par défaut)** : les équipes Ops gèrent le socle et les paramètres bootstrap dans `config.yml` et par variables d'environnement, tandis que les paramètres modifiables édités en ligne par les administrateurs sont stockés en base de données et synchronisés entre instances ; réinitialiser aux valeurs par défaut ou exécuter `unset` revient automatiquement aux couches inférieures ;
  - **Mode statique seul (`config.store.type: none`)** : désactive le store runtime et passe toutes les pages de paramètres d'administration en lecture seule, conservant l'intégralité de la configuration dans les fichiers de déploiement et les variables d'environnement (idéal pour un GitOps strict).

### Ordre et règles de fusion sur cinq couches

En plus des quatre couches de déploiement standard illustrées dans le schéma, le framework fournit une cinquième couche `runtime` en mémoire (`overrideRuntimeValues()`) réservée aux hôtes embarqués et aux tests. Les cinq couches fusionnent de la priorité la plus faible à la plus élevée, chaque couche supérieure surchargeant les précédentes :

| Couche | Source | Périmètre |
| --- | --- | --- |
| **1. `defaults`** | `defineServerPlugin({ config })` des plugins et `server/config/*.ts` de l'hôte | Valeurs par défaut de fabrique et règles dans le code |
| **2. `deployment`** | `config.{yml,yaml,toml,json}`, `APP_CONFIG_FILE` et sources `loadDeployment` personnalisées | Socle de déploiement statique |
| **3. `store`** | Store de configuration runtime (`database` par défaut, remplaçable par un centre de configuration externe) | Surcharges modifiables enregistrées en ligne |
| **4. `env`** | Variables d'environnement explicitement mappées dans l'option `env` de chaque section | Priorité persistante la plus élevée ; l'interface passe en lecture seule en cas de reprise |
| **5. `runtime`** | Valeurs en mémoire injectées via `app.config.overrideRuntimeValues()` avant le démarrage | Actif uniquement dans le processus courant ; jamais écrit sur disque |

La fusion obéit à trois règles fondamentales :

- **Les objets simples fusionnent récursivement ; les scalaires et les tableaux se remplacent entièrement** : surcharger des clés imbriquées dans un objet conserve les valeurs par défaut voisines, tandis que surcharger un tableau remplace l'intégralité du tableau.
- **Les variables d'environnement ne s'appliquent que lorsqu'elles sont explicitement mappées** : seules les variables déclarées dans la table `env` d'une section sont lues ; `${VAR}` dans un fichier YAML, TOML ou JSON est toujours traité comme une chaîne littérale sans interpolation automatique (`config check` émet un avertissement).
- **Détection automatique des fichiers et de `.env`** : en mode autonome, les variables d'environnement sont chargées automatiquement dans l'ordre `.env < .env.local < process.env` (avec expansion interne `${VAR}` dans `.env`), et les fichiers de configuration sont recherchés via `APP_CONFIG_FILE` ou dans l'ordre `config.yml`, `config.yaml`, `config.toml`, `config.json` ; les hôtes embarqués ne consomment que les variables `env` et sources de déploiement explicitement fournies par l'hôte.

## Démarrage en deux phases et limites de lecture précoce

Parce que le store de configuration par défaut réside dans la base de données applicative, le chargement de la configuration se coordonne en deux phases avec les barrières décrites dans [Cycle de vie du démarrage](startup-lifecycle.md) :

1. **Phase 1 (pré-base de données, configuration bootstrap prête)** : charge la couche `deployment` et enregistre automatiquement la section `bootstrap` `config` → résout les configurations `config` des plugins (y compris `replaces`), les surcharges hôtes `server/config` et `configVariants` → résout la couche `env` à partir des mappages explicites → exécute la validation bootstrap (seules les erreurs de sections `bootstrap` bloquent le démarrage) → exécute tous les hooks `ServiceProvider.register()`.
2. **Phase 2 (post-migration, attachement du store et réconciliation complète)** : le provider de base de données exécute `boot()` en premier et termine les migrations (garantissant l'existence de `configEntries` / `configMeta` / `configNodes`) → le slot `afterFirst` attache le store de configuration runtime, charge l'instantané complet et exécute la validation complète → émet des avertissements de lecture précoce si `register()` a lu une section modifiable → initialise tous les providers restants, assemble les routes et effectue la vérification des abonnements.

Les développeurs consommant la configuration doivent retenir deux lignes rouges :

1. **Ne lisez jamais de sections modifiables dans `ServiceProvider.register()`** : le store en base de données n'est pas encore attaché ; une lecture précoce renvoie donc des valeurs obsolètes sans les surcharges en ligne et déclenche un avertissement `CONFIG_READ_BEFORE_STORE` lors de l'attachement ; lisez toujours les configurations modifiables dans `boot()` ou pendant le traitement des requêtes.
2. **`liveMode` vaut `'read-on-use'` par défaut** : lorsque le code métier lit `app.config.get()` à la demande, les mises à jour à chaud prennent effet automatiquement sans code d'abonnement supplémentaire. Ne déclarez `liveMode: 'subscribe'` — en vous abonnant dans `boot()` et en vous désabonnant dans `shutdown()` — que lorsqu'un service met en cache des connexions persistantes, des instances clientes ou des timers en mémoire ; la vérification de démarrage n'émet un avertissement que pour les sections déclarant explicitement `'subscribe'` sans aucun écouteur enregistré.

## Mises à jour à chaud, sécurité du store et synchronisation multi-instances

### Réconciliation en trois étapes et protection contre les pannes

Toutes les écritures au runtime et les rechargements distants passent par une file sérielle suivant un pipeline atomique **Compose → Diff → Reconcile** :

1. **Compose (construction de la vue candidate)** : fusionne les cinq couches en une vue candidate. Si le store contient un chemin obsolète ou une entrée impossible à déchiffrer suite à un changement de clé, le moteur ne bloque jamais le démarrage ; il journalise `CONFIG_STORE_ORPHAN` / `CONFIG_STORE_UNSEALABLE` et bascule en toute sécurité sur la couche inférieure.
2. **Diff (classement par politique d'application)** : répartit les changements selon la règle `apply` de chaque chemin entre `applied` (effectif immédiatement), `pendingRestart` (redémarrage du nœud) et `pendingRestartAll` (redémarrage de tout le cluster) ; les chemins `bootstrap`, les dérives de variables d'environnement post-démarrage ou les bascules structurelles entre objet et scalaire sont toujours forcés en redémarrage différé.
3. **Reconcile (bascule atomique et notification)** : remplace atomiquement l'instantané actif et déclenche les écouteurs `subscribe()` uniquement pour les espaces de noms modifiés (il est interdit aux écouteurs d'appeler `update()` ou `reload()` de manière réentrante afin d'éviter tout interblocage).

Deux garde-fous protègent les instances en cours d'exécution contre des éditions en ligne défectueuses :

- **Double validation de l'état transitoire** : avant de valider une écriture, le moteur vérifie non seulement la vue cible finale, mais également l'état transitoire combinant les éditions `live` appliquées immédiatement et les anciennes valeurs `restart` non encore redémarrées, afin d'empêcher tout état intermédiaire invalide.
- **Isolation des entrées dynamiques défectueuses** : lorsqu'un groupe d'entrées nommées active `dynamicEntries.isolated: true` (comme plusieurs fournisseurs d'authentification ou d'envoi de mail), les erreurs de validation sur un enregistrement déjà corrompu sont rétrogradées en avertissements afin de ne bloquer ni le démarrage ni la correction d'autres entrées saines, tandis que toute nouvelle écriture invalide reste strictement rejetée.

### Masquage automatique et stockage chiffré

- **Masquage en profondeur** : dans les réponses API, les sorties CLI et les erreurs de validation, le système masque automatiquement trois catégories de données sensibles — les champs marqués explicitement `secret: true`, les chemins correspondant à des noms sensibles (tels que `password`, `secret`, `token`, `apiKey`, avec exemptions automatiques pour `publicKey`, `*Tokens` et les chemins marqués `secret: false`), ainsi que les identifiants dans les chaînes de connexion base de données / URL — tout en nettoyant les valeurs sensibles des messages d'erreur de validation.
- **Chiffrement en base de données et verrouillage optimiste** : `@nocobase/app-plugin-config` persiste la configuration runtime dans trois tables internes :

| Table | Rôle |
| --- | --- |
| `configEntries` | Stocke les surcharges feuilles par chemin pointé (texte en clair dans `value`, texte chiffré dans `sealedValue`) ainsi que l'auteur de la mise à jour |
| `configMeta` | Ligne unique maintenant la `revision` globalement monotone, verrouillée en ligne dans les transactions pour sérialiser les écritures |
| `configNodes` | Suit les battements de cœur multi-instances, la `storeRevision` appliquée, les empreintes de configuration statique et les éléments en attente de redémarrage |

Avant d'être stockés en base de données, les chemins sensibles sont chiffrés à l'aide de la clé maîtresse de l'application (`secrets.keys`) en **AES-256-GCM lié au chemin complet de configuration**, empêchant toute transplantation de texte chiffré d'un chemin à un autre. Chaque écriture exige un verrou optimiste `expectedRevision` et renvoie `CONFIG_REVISION_CONFLICT` en cas de conflit concurrent. Consultez [Référence de configuration](../reference/configuration.md) pour les limites strictes de capacité et la liste complète des codes d'erreur.

### Synchronisation multi-instances et coordination des redémarrages

- **Diffusion légère avec interrogation de secours** : après validation d'une écriture, un nœud publie uniquement un événement léger `{ revision, nodeId }` via le notifier (**sans transporter aucune valeur de configuration**), invitant les nœuds pairs à appeler `reload()` pour récupérer le dernier instantané. Par défaut, le notifier local intégré `inProcess` fonctionne de concert avec une interrogation de secours toutes les 30 secondes (`config.sync.pollIntervalMs`) ; les déploiements en cluster peuvent brancher un adaptateur de notifier partagé pour une propagation de l'ordre de la seconde.
- **Détection de dérive et orchestration des redémarrages** : les nœuds remontent périodiquement leur battement de cœur accompagné des empreintes `deployment` / `env` (hors identifiants de nœud) afin que les exploitants repèrent immédiatement toute dérive de fichier statique ou d'environnement via `pnpm nocobase config status`. Lorsqu'un orchestrateur de redémarrage est branché, `app.config.requestRestart({ scope: 'auto' })` choisit automatiquement entre un redémarrage progressif (rolling) et un redémarrage complet selon l'état des nœuds en ligne.

## Isolation côté navigateur et points d'extension personnalisés

### Injection runtime navigateur et isolation double canal

Lorsqu'il sert le HTML d'entrée de la SPA, le serveur écrit la configuration runtime échappée contre les attaques XSS dans `<script id="nocobase-runtime-config" type="application/json">` (sans jamais attacher d'objet global à `window`), strictement isolée en deux canaux :

- **Canal `config` (configuration shell)** : transporte les surcharges de mise en page et d'apparence provenant de `server/config/client.ts` ainsi que `app.basePath` et `api.baseURL` dérivés au runtime — permettant de **déployer exactement le même build `dist/` sous n'importe quel `APP_BASE_PATH` sans recompiler**. Dans le navigateur, `app.config.get()` fusionne `config client des plugins < client/config/ de l'hôte < client.* du serveur` (avec sûreté de typage `ClientAppConfig`).
- **Canal `public` (liste autorisée publique serveur)** : ne contient que les chemins sûrs explicitement autorisés par `public: true` sur les champs serveur (ou dans la liste racine `public`), ainsi que `i18n.defaultLocale`, `app.displayName` et `app.version` ; mutuellement exclusif avec `secret: true` à la compilation comme au runtime. Le navigateur ne peut lire ces clés que via `app.config.public.get(path, defaultValue?)` ; interroger par erreur un chemin public via `app.config.get()` lève directement une exception en mode développement.

Consultez [Configuration client](../app/client/configuration.md) pour le format JSON injecté complet et son utilisation côté front-end.

### Stores, notifiers et orchestrateurs de redémarrage personnalisés

Lors de l'intégration d'un centre de configuration externe (tel que Nacos ou Consul) ou de l'orchestrateur de redémarrage d'une plateforme d'hébergement, les règles de couche supérieure, le masquage et le moteur de réconciliation ne nécessitent aucune modification — enregistrez simplement votre implémentation dans le `ServiceProvider.register()` d'un plugin serveur à l'aide des tokens de conteneur suivants :

| Token de conteneur | Rôle d'extension | Clé de configuration correspondante |
| --- | --- | --- |
| `configStoreRegistryToken` | Enregistrer une fabrique de backend `ConfigStore` personnalisé (`read` / `write` / `supportsSecrets` / `shutdown`) | `config.store.type` |
| `configNotifierRegistryToken` | Enregistrer un adaptateur de notifier de changement inter-instances (déclarant `{ sharing: 'shared' }`) | `config.notifier.adapter` |
| `restartOrchestratorToken` | Intégrer l'orchestration de redémarrage d'un gestionnaire de processus ou de Kubernetes | Invoqué par `app.config.requestRestart()` |
| `configNodeStatusReaderToken` | Lié automatiquement aux côtés du store actif pour les requêtes hors ligne `config status` | Suit `config.store.type` |

Squelette minimal enregistrant un store personnalisé et un notifier partagé :

```ts
import {
  configNotifierRegistryToken,
  configStoreRegistryToken,
} from '@nocobase/app-server/config';
import { ServiceProvider } from '@nocobase/service-provider';

export class ExternalConfigProvider extends ServiceProvider {
  override register(): void {
    this.app.container.resolve(configStoreRegistryToken).register(
      'nacos',
      ({ settings }) => createNacosStore(settings.store), // Implémente ConfigStore
      { requiresDatabase: false },
    );

    this.app.container.resolve(configNotifierRegistryToken).register(
      'nacos',
      ({ namespace, config }) => createNacosNotifier(namespace, config),
      { sharing: 'shared' },
    );
  }
}
```

Définissez ensuite `config.store.type` et `config.notifier.adapter` sur `'nacos'` dans `config.yml` pour basculer.

## Documentation associée

- Déclarer et lire la configuration dans les applications : [Serveur › Configuration](../app/server/configuration.md), [Client › Configuration](../app/client/configuration.md)
- Configuration de plugin sans modèle, variantes dynamiques et migrations : [Développer des plugins › Extensions de configuration](../plugins/extensions/configuration.md)
- Configuration `config.yml` en production et rotation des clés maîtresses : [Manuel › Configuration de l'application](../../manual/operations/configuration.md)
- Les 29 sections du modèle par défaut, limites de capacité et codes d'erreur : [Référence de configuration](../reference/configuration.md)
- Démarrage serveur en deux temps et barrières de phase : [Cycle de vie du démarrage](startup-lifecycle.md)
- Configuration des plugins sur trois runtimes et assemblage des contributions : [Assemblage des plugins](plugin-assembly.md)
- Publication en ligne avec pré-vérification de configuration en hébergement managé : [Architecture App Host](app-host.md)
