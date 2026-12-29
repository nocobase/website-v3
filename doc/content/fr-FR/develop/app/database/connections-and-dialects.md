---
title: Connexions et dialectes de base de données
metaDescription: "Configurer ou changer la base de données principale d'une application NocoBase 3 : présentation des 8 moteurs open source et commerciaux, dépendances de pilotes, paramètres config.yml et variables d'environnement, différences de champs selon les dialectes, limites de version et dépannage de connexion."
---

Ce guide présente les bases de données prises en charge par NocoBase 3, explique comment configurer ou changer la **base de données principale** d'une application (`database.connections.main`), et détaille les dépendances de pilotes, les champs propres à chaque dialecte ainsi que les limites de version de chaque moteur.

Le modèle d'application par défaut utilise SQLite en local afin que vous puissiez développer sans installer de serveur de base de données distinct. Lors du passage au travail en équipe ou en production, vous pouvez basculer à tout moment vers PostgreSQL, MySQL, MariaDB, SQL Server, Oracle ou une base de données commerciale prise en charge. Pour vous connecter simultanément à plusieurs bases ou lire des tables métier externes existantes, consultez [Connecter des bases de données externes](external-databases.md).

## Bases de données prises en charge

Spécifiez le type de base de données dans la configuration de connexion via le champ `dialect` (par exemple `postgres` ou `mysql`). Une fois le paquet du pilote correspondant installé dans les `dependencies` de production de l'application, celle-ci charge automatiquement le pilote au démarrage selon `dialect`, sans enregistrement manuel.

### Bases de données open source

| Base de données | `dialect` | Paquet pilote | Port par défaut | Champs de connexion clés |
| --- | --- | --- | --- | --- |
| SQLite | `sqlite` | `@nocobase/db-sqlite` | Aucun | `database` (les chemins relatifs sont résolus sous `storage/`) |
| PostgreSQL | `postgres` | `@nocobase/db-postgres` | 5432 | `database`, `schema` (`public` par défaut), `ssl` |
| MySQL, MariaDB | `mysql` | `@nocobase/db-mysql` | 3306 | `database`, `charset` (`utf8mb4` par défaut), `ssl` ou `socketPath` |
| Microsoft SQL Server | `mssql` | `@nocobase/db-mssql` | 1433 | `database`, `encrypt`, `trustServerCertificate` |
| Oracle Database | `oracle` | `@nocobase/db-oracle` | 1521 | `serviceName` (par exemple `FREEPDB1` ; les objets sont stockés dans le schéma du compte) |

*(MariaDB partage à la fois le paquet pilote et `dialect: mysql` avec MySQL.)*

### Bases de données commerciales

| Base de données | `dialect` | Paquet pilote | Port par défaut | Prérequis et champs clés |
| --- | --- | --- | --- | --- |
| Dameng<br><span class="edition-badge professional" title="Disponible dans les éditions Professional et Enterprise">Professional+</span> | `dameng` | `@nocobase/db-dameng` | 5236 | Pilote expérimental ; vérifiez-le avec votre version cible. Utilise `schema` (prend aussi en charge `connectString`) |
| KingbaseES<br><span class="edition-badge professional" title="Disponible dans les éditions Professional et Enterprise">Professional+</span> | `kingbase` | `@nocobase/db-kingbase` | 54321 | Nécessite le mode compatible PostgreSQL (`DB_MODE=pg`) ; utilise `database` et `schema` |
| OceanBase CE<br><span class="edition-badge professional" title="Disponible dans les éditions Professional et Enterprise">Professional+</span> | `oceanbase` | `@nocobase/db-oceanbase` | 2881 | Nécessite un tenant compatible MySQL ; le nom d'utilisateur inclut les informations du tenant ; prend en charge `socketPath` |

Ces trois pilotes sont des paquets commerciaux. Avant de les installer, connectez-vous au **Portail client NocoBase** (NocoBase Customer Portal) pour obtenir une licence commerciale et configurer l'accès au registre privé.

## Configurer ou changer la base de données principale

Préparez une base de données ou un schéma vide dédié à l'application, et vérifiez que le compte dispose des permissions nécessaires pour se connecter, lire et écrire des données, ainsi que créer et modifier des tables et des index. Exécutez toutes les commandes ci-dessous depuis la racine du projet applicatif.

### Étape 1 : Préparer le pilote et initialiser la configuration

- **Première initialisation sur un nouveau projet (bases open source)** : le modèle par défaut préinstalle déjà les cinq pilotes open source dans `devDependencies`. Lancez la commande d'initialisation et la CLI promeut automatiquement le pilote choisi dans les `dependencies` de production, met à jour le fichier de verrouillage et génère `config.yml` ainsi que la clé de chiffrement principale initiale dans `secrets.keys` :

```bash
# Choisir une base de données de façon interactive, renseigner les paramètres et tester la connectivité
pnpm nocobase config init

# Ou spécifier directement le dialecte (sqlite / postgres / mysql / mssql / oracle)
pnpm nocobase config init --dialect postgres
```

- **Changer de base avec un `config.yml` existant, ou utiliser une base commerciale** : installez d'abord le pilote cible dans les `dependencies` de production (`pnpm build` n'embarque que les pilotes listés dans `dependencies`), puis modifiez directement la section `database` de votre `config.yml` existant en **conservant vos `secrets.keys` existantes** (changer les paramètres de connexion ne migre pas les données de la base précédente) :

```bash
# Par exemple, installer un pilote commercial ou ajouter un autre pilote dans dependencies
pnpm add @nocobase/db-kingbase
```

### Étape 2 : Renseigner les paramètres de connexion (`config.yml` ou variables d'environnement)

Renseignez `database.connections.main` dans `config.yml` selon le format correspondant de la section suivante (conservez `secrets` et les autres sections du fichier au lieu de l'écraser entièrement).

- **Ne commitez pas `config.yml` dans Git** et **n'écrivez pas `${DB_PASSWORD}` dans le YAML** (le YAML n'expanse pas les variables, et `config check` avertit sur les espaces réservés littéraux).
- Il est recommandé de surcharger les paramètres de la connexion principale via des variables d'environnement : `DB_DIALECT`, `DB_HOST`, `DB_PORT`, `DB_DATABASE`, `DB_USERNAME`, `DB_PASSWORD`, `DB_SSL` et `DB_FILENAME` (ou d'écrire les valeurs de manière sûre via la CLI pour éviter que les mots de passe n'apparaissent dans l'historique du shell) :

```bash
pnpm nocobase config set database.connections.main.host=db.example.com database.connections.main.username=app_user
pnpm nocobase config set --from-env database.connections.main.password=DB_PASSWORD
```

### Étape 3 : Vérifier la connectivité et démarrer

```bash
pnpm nocobase config check --connect
pnpm dev
```

Par défaut, `pnpm nocobase config check` vérifie la connectivité des bases non-SQLite ; passez `--connect` pour vérifier SQLite également, `--no-connect` pour valider uniquement le format et les dépendances hors ligne, ou `--strict` pour traiter les avertissements comme des erreurs. Le premier démarrage de l'application sur une base vide exécute automatiquement les migrations et l'initialisation.

## Exemples de `config.yml` par base de données

Remplacez l'hôte, le port, le nom de base, le nom d'utilisateur et le mot de passe dans les exemples ci-dessous par les valeurs de votre environnement.

### SQLite

```yaml
database:
  default: main
  connections:
    main:
      dialect: sqlite
      database: database.sqlite
```

- En YAML, utilisez `database` pour indiquer le chemin du fichier ; les chemins relatifs sont résolus sous `storage/` (les chemins absolus et `:memory:` sont également pris en charge). Assurez-vous que `storage/` existe et est accessible en écriture par le processus applicatif avant le démarrage, et veillez à conserver ce fichier d'un redéploiement à l'autre.

### PostgreSQL

```yaml
database:
  default: main
  connections:
    main:
      dialect: postgres
      host: db.example.com
      port: 5432
      database: my_app
      schema: public
      username: app_user
      password: "remplacez-par-votre-mot-de-passe"
      ssl: true
```

- `schema` vaut `public` par défaut ou peut cibler un schéma dédié autorisé. Définissez `ssl: false` si vous n'utilisez pas TLS. Si vous utilisez une autorité de certification (CA) personnalisée, transformez `ssl` en objet et placez le **contenu du certificat PEM** (et non un chemin de fichier) dans `ssl.ca`.

### MySQL et MariaDB

```yaml
database:
  default: main
  connections:
    main:
      dialect: mysql
      host: db.example.com
      port: 3306
      database: my_app
      username: app_user
      password: "remplacez-par-votre-mot-de-passe"
      charset: utf8mb4
      ssl: true
```

- MariaDB utilise également `dialect: mysql` (n'écrivez pas `mariadb`). Définissez `ssl: false` sans TLS, ou renseignez le contenu du certificat PEM dans `ssl.ca` pour une CA personnalisée. Pour les connexions par socket Unix, utilisez `socketPath` au lieu de `host` et `port`.

### Microsoft SQL Server

```yaml
database:
  default: main
  connections:
    main:
      dialect: mssql
      host: db.example.com
      port: 1433
      database: my_app
      username: app_user
      password: "remplacez-par-votre-mot-de-passe"
      encrypt: true
      trustServerCertificate: false
```

- Les instances nommées exigent également un hôte et un port TCP directement joignables. En environnement de test local avec des certificats auto-signés, vous pouvez définir temporairement `trustServerCertificate` sur `true`, mais les environnements de production doivent le laisser à `false` avec un certificat approuvé.

### Oracle Database

```yaml
database:
  default: main
  connections:
    main:
      dialect: oracle
      host: db.example.com
      port: 1521
      serviceName: FREEPDB1
      username: app_user
      password: "remplacez-par-votre-mot-de-passe"
```

- Oracle utilise `serviceName` (le nom de service de la PDB cible, pas un SID) ; ne renseignez **pas** le champ `database`. Vérifiez que le compte dispose d'un quota de tablespace.

### Dameng (Professional+)

```yaml
database:
  default: main
  connections:
    main:
      dialect: dameng
      host: db.example.com
      port: 5236
      schema: APP_USER
      username: APP_USER
      password: "remplacez-par-votre-mot-de-passe"
```

- Respectez la casse exacte du nom de schéma attribué dans `schema` (vous pouvez aussi utiliser `connectString` au lieu de `host` et `port`) ; ne renseignez **pas** le champ `database`. Ce pilote étant expérimental, testez-le soigneusement avec votre version cible de Dameng avant toute mise en production.

### KingbaseES (Professional+)

```yaml
database:
  default: main
  connections:
    main:
      dialect: kingbase
      host: db.example.com
      port: 54321
      database: my_app
      schema: public
      username: app_user
      password: "remplacez-par-votre-mot-de-passe"
      ssl: true
```

- Nécessite le mode compatible PostgreSQL (`DB_MODE=pg`), tout en installant `@nocobase/db-kingbase` et en définissant `dialect: kingbase`. La configuration TLS est identique à celle de PostgreSQL.

### OceanBase (Professional+)

```yaml
database:
  default: main
  connections:
    main:
      dialect: oceanbase
      host: db.example.com
      port: 2881
      database: my_app
      username: app_user@tenant_name
      password: "remplacez-par-votre-mot-de-passe"
      charset: utf8mb4
      ssl: true
```

- Utilise un tenant compatible MySQL. En cas de connexion via un proxy (OBProxy), utilisez le point de terminaison réel du proxy et fournissez le nom d'utilisateur complet incluant les informations du tenant ; `socketPath` est également pris en charge.

## Limites de version, dépendances natives et builds multiplateformes

- **MySQL et MariaDB** : le filtrage JSON s'appuie sur `JSON_OVERLAPS` (nécessite **MySQL >= 8.0.17** ou **MariaDB >= 10.9**) ; les valeurs par défaut par expression sur `TEXT` nécessitent **MySQL >= 8.0.13** ou **MariaDB >= 10.2.1**.
- **OceanBase** : ne prend pas en charge les valeurs par défaut sur les colonnes `TEXT` ou `JSON` (le pilote ignore automatiquement les valeurs par défaut JSON avec un avertissement lors de la création ou modification de table ; les insertions doivent donc fournir explicitement les valeurs). Lors de l'ajout d'une colonne `NOT NULL` à une table existante, ajoutez-la d'abord comme nullable, complétez les lignes existantes, puis passez-la en `NOT NULL`.
- **Pilotes natifs et déploiement multiplateforme** :
  - `better-sqlite3` (SQLite) utilise des binaires précompilés par défaut sur les plateformes Linux courantes (glibc / musl), macOS et Windows en x64 et arm64 (`allowBuilds` dans `pnpm-workspace.yaml` définit `better-sqlite3: false` par défaut) ; sur d'autres plateformes, préparez une chaîne d'outils C++, passez ce paramètre à `true` et réinstallez.
  - Si le binaire de `oracledb` est manquant, vérifiez `allowBuilds` et exécutez `pnpm rebuild oracledb`.
  - Lors d'un déploiement sur un autre système d'exploitation ou une autre architecture CPU, recompilez pour la plateforme cible depuis le répertoire source (par exemple `pnpm build --target linux-x64`) au lieu de copier votre dossier `node_modules` local (voir [Build](../build.md)).
- **Versions de référence des tests d'intégration officiels** (à titre indicatif uniquement, et non comme liste exhaustive des versions minimales compatibles) : PostgreSQL 16, MySQL 8.4, MariaDB 10.11, SQL Server 2022, Oracle Free 23, Dameng DM8, KingbaseES V9R1C1B30 et OceanBase CE 4.4.2-lts.

## Dépannage courant des connexions

| Symptôme | Points à vérifier |
| --- | --- |
| Pilote de base de données manquant | Vérifiez que le paquet `@nocobase/db-*` correspondant figure bien dans `dependencies` de production (les pilotes commerciaux nécessitent au préalable l'authentification au registre privé), puis relancez `pnpm build` après l'ajout d'un pilote |
| Délai de connexion dépassé ou connexion refusée | Depuis l'hôte de l'application, vérifiez le nom d'hôte, le port, l'adresse d'écoute de la base, les règles de pare-feu et les listes blanches cloud |
| Nom d'utilisateur ou mot de passe invalide | Vérifiez les identifiants du compte et les hôtes source autorisés ; pour OceanBase, vérifiez le nom d'utilisateur complet incluant les informations du tenant |
| Base, schéma ou service introuvable | Vérifiez que la base cible est créée et que les permissions sur le schéma sont accordées ; pour Oracle, vérifiez `serviceName` |
| Erreur TLS ou de certificat | Vérifiez les exigences de chiffrement du serveur, le nom d'hôte du certificat et la confiance CA ; `ssl.ca` doit contenir le texte PEM, et non un chemin de fichier |
| `config check` réussit mais la migration au démarrage échoue | Examinez la première erreur de migration et vérifiez les droits de création et modification de tables et d'index ; pour Oracle, vérifiez également le quota de tablespace |
| Le fichier `config.yml` modifié se connecte toujours à l'ancienne base | Vérifiez si des variables d'environnement comme `DB_DIALECT`, `DB_HOST`, `DB_PORT`, `DB_DATABASE` ne surchargent pas le fichier (inspectez avec `pnpm nocobase config get database --explain`) |
| SQLite ne parvient pas à ouvrir le fichier | Vérifiez que le répertoire parent `storage/` existe et que l'utilisateur d'exécution dispose des droits d'écriture |

## Documentation associée

- Connexions multi-bases et lecture de bases externes existantes : [Connecter des bases de données externes](external-databases.md)
- Modélisation, migrations et données initiales : [Collections et champs](collections.md), [Migrations de base de données](migrations.md), [Données initiales et données d'exemple](seeds.md)
- Ordre complet de priorité de configuration, variables d'environnement et rotation de clés : [Manuel › Configuration de l'application](../../../manual/operations/configuration.md), [Référence de configuration](../../reference/configuration.md)
- Builds multiplateformes et déploiement en production : [Build](../build.md), [Manuel › Vue d'ensemble du déploiement en production](../../../manual/operations/deployment/overview.md)
