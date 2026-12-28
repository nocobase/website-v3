---
title: Journaux d'audit
metaDescription: Comparez l'audit sur fichiers open source et la console Enterprise Audit logs, recherchez et filtrez les événements, inspectez les instantanés masqués, exportez des rapports Excel et gérez la rétention.
minimumEdition: enterprise
---

Les **journaux d'audit** conservent une piste immuable des opérations critiques de votre application : qui a fait quoi, quand, depuis où, sur quels enregistrements et avec quel résultat. Les entrées ne peuvent être ni modifiées ni supprimées via l'interface ou l'API.

- **Accès administrateur** : **System settings › Audit logs** (`/main/settings/system/audit-logs`)

## Audit sur fichiers open source et console Enterprise

L'audit sur fichiers open source et la console d'audit Enterprise partagent le même moteur de collecte et de masquage et peuvent être configurés séparément ou conjointement sous `audit.transports` dans `config.yml` :

| Capacité | Modèle open source | Plugin Enterprise |
| --- | --- | --- |
| **Cible de stockage** | Fichiers locaux `.jsonl` avec rotation (`driver: file`) | Base de données de l'application (`driver: database`, combinable avec `file`) |
| **Interface et export** | Aucune : transférez les fichiers vers des collecteurs de logs externes | Console de recherche et filtrage, tiroir de détail, export Excel en arrière-plan, rétention configurable en ligne |

> [!NOTE]
> Aucun événement d'audit n'est enregistré tant que `audit.transports` n'est pas configuré. La console Enterprise nécessite d'activer le plugin Audit Logs, d'exécuter sa migration et de configurer un transport `driver: database`.

L'authentification, les utilisateurs, les permissions, les clés API, les changements de configuration, les tâches planifiées, les notifications, la messagerie, les validations, les fichiers, les exécutions d'agents, les exports d'audit ainsi que les mutations de données standards sont audités automatiquement (les simples requêtes de lecture sont exclues). Les événements distinguent quatre types d'acteurs (**User, API key, Agent run, Anonymous**) et trois issues (**Succeeded, Failed, Denied**), avec une écriture non bloquante afin qu'une erreur d'audit ne perturbe jamais le trafic métier.

## Recherche, instantanés masqués et export Excel

![System settings › Audit logs permettant de filtrer les opérations par plage horaire, action, ressource, type d'acteur et résultat](https://static-docs.nocobase.com/v3/manual/foundation/audit-logs-list.webp)

- **Filtrage, diff avant/après et corrélation de requêtes** : filtrez par période, action, ressource, résultat, type d'acteur (avec enregistrement conjoint de l'**acteur et du délégant** lorsqu'un agent ou une clé API agit au nom d'un utilisateur), identifiant utilisateur, adresse IP ou identifiant de requête (jusqu'à `10 000` lignes parcourables dans la liste ; affinez les filtres ou lancez un export pour l'historique plus ancien). Ouvrez n'importe quelle ligne pour inspecter les tables touchées, les clés et le **diff avant/après champ par champ**, et accéder à tous les événements partageant le même `requestId`.
- **Masquage automatique** : la capture des corps de requêtes et de réponses est désactivée par défaut ; lorsqu'elle est activée, les mots de passe, jetons, secrets, JWT et identifiants de webhooks sont remplacés par `******` avant stockage (et tronqués au-delà de `16 Ko`).
- **Export Excel en arrière-plan** : les utilisateurs dotés de la permission **Export logs** peuvent exporter l'ensemble des lignes filtrées au format `.xlsx` (sans limite de 10 000 lignes, sans instantanés de corps et protégé contre l'injection de formules). Un lien de téléchargement valable 24 heures est livré dans la [boîte de réception](notifications.md), réservé au demandeur et stocké sur un disque privé du [Stockage de fichiers](file-storage.md).

## Rétention, permissions et déploiement en cluster

- **Rétention** : ajustez en ligne la durée de conservation en base sous **Settings** (de `7` à `3 650` jours, `180` par défaut) ; une [tâche planifiée](schedules.md) intégrée purge chaque jour à `03:00 UTC` les enregistrements et exports expirés.
- **Séparation des tâches** : [Rôles et permissions](roles-and-permissions.md) distingue l'accès à la page des permissions **View logs**, **Export logs** (sensible) et **Configure audit logs** (à haut risque, réservée aux sessions navigateur humaines).
- **Déploiements en cluster** : utilisez `driver: database` (ou des agents externes de collecte de logs), un bucket privé S3/OSS partagé pour les exports et une file de tâches Redis partagée pour les exports et le nettoyage quotidien.

## Demander à votre agent de code d'auditer des actions métier personnalisées

```prompt
Ajoute la journalisation d'audit sur Clients et Commandes : enregistre les modifications de plafond de crédit, les annulations de commande et les remboursements avec l'acteur, le numéro d'enregistrement et le résultat afin de pouvoir les filtrer dans Audit logs. Ignore les simples requêtes de liste et n'écris jamais les numéros de téléphone, pièces d'identité ou clés de paiement des clients dans les journaux.
```

## Documentation associée

- Attribuer les permissions de consultation, d'export et de configuration : [Rôles et permissions](roles-and-permissions.md)
- Disque privé pour les exports d'audit : [Stockage de fichiers](file-storage.md)
- Configuration du cluster et des files de tâches : [Configuration de l'application](../operations/configuration.md), [Vue d'ensemble du déploiement en cluster](../operations/cluster/overview.md)
- Référence développeur : [Développer › Journaux d'audit](../../develop/app/server/audit-logs.md)
