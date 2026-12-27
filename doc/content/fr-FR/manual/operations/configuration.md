---
title: Configuration de l'application
metaDescription: "Partez du fichier config.yml généré à l'installation, comprenez le store de configuration dynamique (config.store.type=database), découvrez les réglages modifiables en ligne ainsi que le modèle en quatre couches, les verrous, la CLI et la rotation de secrets.keys."
---

La configuration de l'application pilote le fonctionnement de NocoBase 3 : connexions aux bases de données, clés maîtresses de chiffrement, stockage de fichiers, apparence, méthodes de connexion et canaux de notification. Ce guide suit l'ordre dans lequel vous y êtes confronté après l'installation d'une application.

## Installation et fichier config.yml

Lorsque vous créez et initialisez une application, NocoBase génère un fichier `config.yml` à la racine du projet (accompagné du modèle commenté de référence `config.example.yml`). S'il est absent, exécutez `pnpm nocobase config init` pour le créer.

Les sections que vous modifiez le plus souvent dans `config.yml` sont :

| Section | Rôle |
| --- | --- |
| `app.publicOrigin` | Schéma, hôte et port publics utilisés par les navigateurs (sans chemin de montage tel que `/main`), utilisés pour les callbacks et liens |
| `database` | Dialecte et connexion par défaut à la base de données (SQLite, PostgreSQL, MySQL, etc.) ; requis avant le premier démarrage |
| `secrets.keys` | Clés maîtresses servant à dériver les secrets de session et à chiffrer les paramètres sensibles stockés |
| `users.initialAdmin` | Compte administrateur initial créé uniquement lors de l'initialisation d'une table utilisateurs vide (le modifier ensuite ne réinitialise pas les comptes existants) |
| `drive` | Disques de stockage de fichiers — dossier local `storage/` par défaut, ou S3 / Alibaba Cloud OSS en production (voir [Stockage de fichiers](../foundation/file-storage.md)) |
| `logging` / `api` | Niveaux et rotation des journaux, limites de taille de requête, délais d'expiration et limitation de débit |
| `config` | Store de configuration dynamique, verrous en lecture seule `config.locked` et synchronisation multi-instances |

Gardez trois règles à l'esprit lorsque vous éditez `config.yml` :

- **Ne le commitez jamais dans Git** : `config.yml` contient généralement des mots de passe de base de données et des clés maîtresses ; conservez-le uniquement sur l'environnement cible.
- **YAML ne développe pas `${VAR}`** : écrire `${DB_PASSWORD}` dans `config.yml` enregistre littéralement cette chaîne. Pour injecter des valeurs depuis l'environnement, définissez directement la variable d'environnement déclarée (lancez `pnpm nocobase config env` pour lister les noms pris en charge).
- **Validez avant de redémarrer** : les changements de démarrage nécessitent un redémarrage ; exécutez d'abord `pnpm nocobase config check` pour vérifier la syntaxe, les règles et la connectivité à la base de données.

## Activer le store de configuration dynamique

Avec `config.yml` seul, modifier le titre de l'application, les options de connexion ou les canaux e-mail impose d'éditer un fichier sur le serveur puis de redémarrer. Pour permettre aux administrateurs de **modifier des réglages en ligne** — conservés après redémarrage et synchronisés entre instances — NocoBase utilise un store de configuration dynamique.

Les modèles officiels enregistrent `@nocobase/app-plugin-config` avec une connexion de base de données par défaut ; le mode **`database` est donc activé par défaut**. Dans une configuration personnalisée ou pour le déclarer explicitement, renseignez `config.yml` :

```yaml
config:
  store:
    type: database # Activé par défaut ; définir à none pour désactiver l'édition en ligne
```

Vous pouvez également le basculer via `APP_CONFIG_STORE=database` ou `APP_CONFIG_STORE=none`. Points clés :

- **Chiffrement automatique des secrets** : les valeurs sensibles enregistrées en ligne (mots de passe SMTP, secrets OAuth, clés privées web-push) sont scellées avec `secrets.keys` avant écriture en base et masquées dans l'interface comme dans la CLI ; configurez et sauvegardez donc soigneusement `secrets.keys`.
- **Synchronisation multi-instances** : lorsqu'une instance enregistre une modification, les autres récupèrent la nouvelle révision par interrogation toutes les 30 secondes par défaut (`config.sync.pollIntervalMs`), ou immédiatement lorsqu'un adaptateur de notification partagé (`config.notifier.adapter`) est configuré.
- **Centres de configuration externes** : au-delà du store `database` intégré, des plugins peuvent enregistrer des backends externes tels que Nacos ou Consul.
- **La désactivation conserve les données enregistrées** : passer `config.store.type` à `none` met en pause les surcharges en ligne et revient à `config.yml` sans supprimer les lignes en base — la réactivation les remet en service. Exécutez `pnpm nocobase config store clear` pour les purger définitivement.

## Paramètres modifiables en ligne

Lorsque le store est activé, chaque fonctionnalité gère ses propres réglages modifiables dans sa page dédiée de **System settings**, sous ses propres permissions d'accès :

| Page System settings | Modifiable en ligne | Application des changements |
| --- | --- | --- |
| [Apparence](../foundation/appearance.md) (`/settings/appearance`) | Titre de l'application, langue par défaut, logos / favicon / filigrane, jeu de couleurs et thème par défaut, disposition du menu latéral et pied de page | À chaud |
| [Authentification](../foundation/authentication.md) (`/settings/authentication`) | Activation de l'inscription/connexion e-mail + mot de passe, réinitialisation du mot de passe, authentificateurs OAuth / SSO / LDAP | Options courantes à chaud ; options bas niveau au redémarrage |
| [Clés API](../foundation/api-keys.md) (`/settings/api-keys`) | Durée maximale/par défaut des clés personnelles, option « mêmes permissions que moi », désactivation automatique après inactivité | À chaud |
| [Notifications](../foundation/notifications.md) (`/settings/notifications`) | Boîte de réception intégrée, canaux e-mail et serveurs d'envoi, webhooks, SMS et web-push | À chaud |
| [Messagerie](../foundation/mail.md) (`/settings/mail`) | Fournisseurs mail (OAuth / IMAP / SMTP), intervalle de synchronisation et taille de lot | À chaud |
| [Tâches planifiées](../foundation/schedules.md) (`/settings/automation/schedules`) | Durée de rétention de l'historique et nombre maximal d'exécutions par planification | À chaud (un changement de backend nécessite un redémarrage) |
| [CLI et MCP](../foundation/cli-and-mcp.md) (`/settings/mcp`) | Exposition de l'application comme serveur MCP, limites de requêtes et outils autorisés | À chaud |
| [Journaux d'audit](../foundation/audit-logs.md) (`/settings/system/audit-logs`, Enterprise) | Durée de rétention des journaux d'audit | À chaud |

Quelques réglages modifiables sans page dédiée (tels que `logging.level` ou `concurrency.default`) peuvent aussi être ajustés en ligne avec `pnpm nocobase config set`. Toute surcharge en ligne peut être annulée à tout moment via **Reset to default** dans l'interface ou `pnpm nocobase config unset <path>` — **n'essayez pas d'effacer une surcharge en enregistrant une chaîne vide**.

## Couches de configuration et ordre de priorité

Lorsque les valeurs par défaut du code, `config.yml`, le Store dynamique et les variables d'environnement coexistent, le schéma ci-dessous illustre leur empilement et quelle couche l'emporte :

::figure config-layers | Couches de configuration et responsabilités dans NocoBase 3

### Quatre couches et trois niveaux de permission

Les couches fusionnent **de gauche à droite (de la priorité la plus faible à la plus élevée)**, chaque couche suivante surchargeant les précédentes :

1. **Valeurs par défaut du code (`server/config/*.ts`)** : définit les valeurs intégrées et classe chaque paramètre dans l'un des trois niveaux (les opérateurs peuvent restreindre les permissions, jamais les assouplir) :
   - **Bootstrap** : requis avant la connexion à la base de données (`database`, `secrets`, `server`, `config`, `snowflake`) — **jamais modifiable en ligne** ;
   - **Read-only (par défaut)** : paramètres statiques de déploiement (`app.publicOrigin`, `drive`, `api`) — configurables uniquement dans `config.yml` ou par variables d'environnement ;
   - **Writable** : explicitement autorisé à évoluer à chaud via l'interface ou la CLI lorsqu'un Store est actif.
2. **`config.yml`** : la base de référence de déploiement gérée par l'exploitation. Contient les clés bootstrap et en lecture seule, ainsi que d'éventuelles valeurs de base pour les clés modifiables.
3. **Store (`database` par défaut, ou backend de plugin externe)** : couche dynamique ne stockant **que les clés modifiables effectivement changées en ligne**. Une réinitialisation ou un `unset` revient à `config.yml` ou aux valeurs par défaut du code.
4. **Variables d'environnement (`ENV`)** : priorité maximale — surcharge à la fois `config.yml` et le Store (idéal pour injecter les secrets conteneur ou appliquer une surcharge d'urgence). Seuls les noms de variables explicitement déclarés sont lus, et les champs surchargés apparaissent en lecture seule dans l'interface.

*(Remarque : les commandes CLI hors ligne peuvent aussi appliquer une surcharge `runtime` transitoire, limitée au processus courant et jamais écrite sur disque.)*

### Deux modes de déploiement : mixte vs statique

- **Mode mixte (par défaut, recommandé)** : conservez `config.store.type: database`. L'exploitation gère les bases de données, clés maîtresses, stockages et paramètres de démarrage dans `config.yml` (ou en variables d'environnement conteneur), tandis que les administrateurs ajustent en ligne l'apparence, la connexion, les notifications et la messagerie avec chiffrement automatique et synchronisation multi-instances.
- **Mode purement statique (optionnel)** : définissez `config.store.type: none` (ou `APP_CONFIG_STORE=none`). Idéal pour les workflows GitOps stricts interdisant toute modification à chaud — chaque réglage réside dans `config.yml` et les variables d'environnement, et prend effet au redémarrage sans aucune dérive.

Dans les environnements conteneur ou PaaS minimalistes, vous pouvez également vous passer entièrement de `config.yml` et démarrer uniquement via des variables d'environnement combinées au Store.

### Verrous d'exploitation, surcharges d'environnement et diagnostic

- **Verrouiller des clés modifiables (`config.locked`)** : pour empêcher les administrateurs de modifier en ligne certains paramètres modifiables, listez leurs chemins dans `config.yml` :

```yaml
config:
  locked:
    - audit.retentionDays
    - apiKeys.personalMaxDays
```

Les champs verrouillés deviennent en lecture seule aussi bien dans l'interface que lors des écritures dans le Store.

- **Pourquoi ma modification dans `config.yml` n'a-t-elle pas pris effet ?** Le plus souvent, le Store en base contient une surcharge en ligne ou une variable d'environnement prend le dessus. Lancez une seule vérification `--explain` pour voir la valeur de chaque couche et celle qui l'emporte :

```bash
pnpm nocobase config get logging.level --explain
```

Si le Store masque votre valeur de référence, exécutez `pnpm nocobase config unset logging.level --target store` pour revenir à `config.yml`.

- **Conseil multi-instances** : ne maintenez pas un `config.yml` différent par serveur — partagez un fichier `config.yml` strictement identique (ou un jeu de variables partagé) sur tout le cluster, n'injectez que les variables propres à chaque instance (`APP_CONFIG_NODE_ID`, `SNOWFLAKE_WORKER_ID`) et laissez le Store partagé synchroniser les réglages dynamiques.

## Commandes CLI courantes et rotation des clés

Exécutez `pnpm nocobase ...` dans un projet source (ou `node dist/cli/index.js ...` dans un livrable de production compilé) :

```bash
# 1. Validation avant démarrage (règles de config, champs requis et connectivité BDD)
pnpm nocobase config check

# 2. Inspecter les valeurs/sources effectives et vérifier les variables d'environnement requises
pnpm nocobase config get <path> --explain
pnpm nocobase config env --missing-required

# 3. Modifier ou réinitialiser en sécurité (--target auto route les clés modifiables vers le Store, les autres vers config.yml)
pnpm nocobase config set logging.level=debug --dry-run
pnpm nocobase config set --from-env database.connections.main.password=DB_PASSWORD
pnpm nocobase config unset logging.level

# 4. Inspecter la synchro multi-instances, les redémarrages en attente et les dérives de config
pnpm nocobase config status

# 5. Exporter, importer ou vider le Store dynamique (à vider après clonage d'une BDD vers un autre environnement)
pnpm nocobase config store export --file config-store.json
pnpm nocobase config store import config-store.json --dry-run
pnpm nocobase config store clear
```

> [!IMPORTANT]
> **Rotation de `secrets.keys`** : placez la nouvelle clé de version supérieure (générée via `openssl rand -hex 32`) en premier dans `secrets.keys` tout en **conservant l'ancienne clé** (format variable d'environnement : `SECRETS_KEYS=2:<new>,1:<old>`). Exécutez `pnpm nocobase secrets rotate --dry-run`, puis `pnpm nocobase secrets rotate` pour rechiffrer les secrets stockés, et vérifiez avec `pnpm nocobase secrets status` avant de retirer l'ancienne clé. Changer la clé active invalide les sessions en cours : les utilisateurs devront se reconnecter.

Si la restauration d'une base de données dans un autre environnement journalise `CONFIG_STORE_UNSEALABLE`, les `secrets.keys` de l'environnement cible ne peuvent pas déchiffrer les valeurs scellées ailleurs — restaurez la clé d'origine puis effectuez une rotation, ou remplacez/effacez ces valeurs via `config set --target store --from-env` ou `config store clear`.

## Documentation associée

- Personnaliser la marque et la langue par défaut en ligne : [Apparence](../foundation/appearance.md)
- Configurer les disques locaux et le stockage objet : [Stockage de fichiers](../foundation/file-storage.md)
- Mise en production et déploiement multi-instances : [Déploiement en production](deployment/overview.md) et [Déploiement en cluster](cluster/overview.md)
- Référence complète des champs de configuration, variables d'environnement et commandes CLI : [Référence de configuration](../../core/reference/configuration.md) et [Référence CLI](../../core/reference/cli.md)
- Définir des sections de configuration personnalisées ou des backends Store externes en code : [Développement de la configuration applicative](../../core/developing-apps/configuration-and-settings.md)
