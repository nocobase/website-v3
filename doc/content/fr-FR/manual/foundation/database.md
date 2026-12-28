---
title: Base de données
metaDescription: Découvrez les 8 moteurs de base de données pris en charge par NocoBase, le fonctionnement des connexions multi-bases et des bases externes existantes, l'évolution de schéma par migrations versionnées et l'inspection en lecture seule dans System settings.
---

NocoBase vous affranchit de tout enfermement technologique côté base de données : la plateforme prend officiellement en charge 8 moteurs open source et commerciaux, permet à une même application de se connecter à plusieurs bases ou à des bases ERP/CRM existantes sans altérer leur schéma, gère l'évolution de schéma par migrations versionnées dans le code et intègre un explorateur en lecture seule pour vos contrôles et diagnostics.

## Bases prises en charge et modes de connexion

Le développement local démarre directement sur SQLite ; pour passer à un autre moteur, il suffit de le demander à votre agent de code :

- **Open source (5)** : SQLite, PostgreSQL, MySQL / MariaDB, SQL Server et Oracle.
- **Commerciaux (3, Pro+)** : Dameng, KingbaseES et OceanBase.

Une application peut se connecter simultanément à plusieurs bases de données, chacune configurée selon l'un des deux modes de gouvernance du schéma :

| Mode | Schéma maintenu par | Usage type |
| --- | --- | --- |
| **Géré (`managed`)** | Cette application, via des migrations versionnées et des jeux d'amorçage (seeds) | Base principale de l'application ou base analytique dédiée |
| **Externe (`external`)** | Un ERP, CRM ou système amont existant | Connexion à une base existante sans exécuter ni migrations ni DDL |

Le mode **External** définit uniquement qui possède le schéma, et non un accès aux données en lecture seule : la capacité du code métier à lire ou écrire des lignes dépend toujours des privilèges du compte de base de données et des permissions de l'application.

## Gérer les bases de données avec votre agent de code

La création de tables, les évolutions de colonnes et les index vivent sous forme de migrations versionnées dans votre dépôt — relues dans Git, testées et déployées proprement plutôt que modifiées à chaud dans le navigateur. Les migrations s'exécutent sous **verrou de migration** (une seule exécution à la fois) avec **vérification d'empreinte (checksum)** qui rejette automatiquement tout historique altéré. Vous pouvez également empaqueter vos bases gérées et vos fichiers dans une **archive de sauvegarde vérifiée par SHA-256** : toute restauration capture d'abord un instantané de l'état courant, rejette les archives incompatibles et revient automatiquement en arrière en cas d'échec :

```prompt
Conçois deux tables, Contrats et Paiements : les contrats ont un numéro de contrat unique, un client, un montant total, une date de signature et un statut. Les paiements référencent les contrats, la suppression d'un contrat ayant déjà des paiements doit être bloquée, et ajoute un index sur contrat + date de paiement. Écris et exécute la migration.
```

```prompt
Connecte une base client PostgreSQL externe en lecture seule nommée externalCrm. N'exécute aucune migration ni aucun DDL dessus, et branche ses paramètres de connexion via un préfixe dédié de variables d'environnement.
```

## Inspecter les schémas en lecture seule dans System settings

Ouvrez **System settings › Database** (`/main/settings/database-explorer`), choisissez une connexion et une table, puis basculez entre **Logical definition** et **Physical structure** pour vérifier vos modèles ou inspecter des schémas de production (cliquez sur **Refresh** après une migration ou un changement amont pour recharger les métadonnées sans redémarrer) :

- **Logical definition (par défaut)** : présente le modèle analysé par NocoBase — noms logique et physique de la table, types et attributs des champs (clé primaire, longueur, précision, valeurs par défaut, unicité, énumérations), relations, index logiques et SQL des vues.

![Vue Logical definition de la table orders affichant la clé primaire, la contrainte d'unicité, les valeurs par défaut et les types de champs](https://static-docs.nocobase.com/v3/manual/start/first-feature-db-v2.webp)

- **Physical structure (à la demande)** : interroge directement la base sous-jacente lors du basculement pour afficher les véritables **colonnes physiques**, les **clés étrangères** (avec les règles `ON DELETE` / `ON UPDATE`), les **index physiques** et les contraintes.

![Vue Physical structure de la table orders présentant les colonnes natives, les index et les contraintes](https://static-docs.nocobase.com/v3/manual/foundation/database-physical-v2.webp)

## Limites de sécurité et permissions

- **Métadonnées assainies uniquement** : les points de terminaison renvoient les noms de connexion, dialectes, modes de gouvernance et schémas — jamais les hôtes, ports, identifiants, chemins SQLite, certificats TLS ni paramètres de pool. Lister les connexions n'ouvre aucune connexion réseau, de sorte qu'une base externe injoignable ne bloque jamais l'inspection des autres.
- **Strictement en lecture seule** : aucun point de terminaison d'écriture, de migration ou de lecture de lignes n'est exposé. Les connexions externes ne lisent que les métadonnées catalogue et ne créent jamais de tables dans les bases externes.
- **Permissions séparées** : [Rôles et permissions](roles-and-permissions.md) distingue **Database** (accès à la page) et **Database explorer › View** (`databaseExplorer`) ; la consultation dans le navigateur requiert les deux, tandis qu'une [clé API](api-keys.md) à portée limitée n'a besoin que de **View**.

## Documentation associée

- Attribuer les permissions d'accès et de consultation de l'explorateur de base : [Rôles et permissions](roles-and-permissions.md)
- Gérer les couches de connexion `config.yml` et les variables d’environnement de base : [Configuration de l'application](../operations/configuration.md)
- Configuration multi-bases : [Développer › Connexions et dialectes de base de données](../../develop/app/database/connections-and-dialects.md), [Connecter des bases de données externes](../../develop/app/database/external-databases.md)
- Migrations versionnées et amorçage : [Développer › Migrations de base de données](../../develop/app/database/migrations.md)
