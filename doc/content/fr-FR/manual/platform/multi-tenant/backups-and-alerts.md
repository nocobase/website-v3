---
title: Sauvegardes et alertes
metaDescription: "Protégez la durabilité des données et la fiabilité sur la Multi-tenant Platform NocoBase : sauvegardes plateforme et restauration hors ligne, sauvegardes automatiques des locataires avec copie distante, outils de sauvegarde de base de données, enregistrement des sauvegardes externes, et alertes regroupées par cause racine avec mises en silence."
minimumEdition: enterprise
---

Les équipes d'exploitation assurent la durabilité des données et la disponibilité du service grâce aux **sauvegardes à deux niveaux** et aux **alertes regroupées par cause racine**. Toutes les sauvegardes planifiées suivent le **fuseau horaire de la plateforme** défini sous **System settings › Basic info**.

## Sauvegardes à deux niveaux et restauration

Les sauvegardes se répartissent en deux couches distinctes et sans recouvrement : les **sauvegardes plateforme** protègent l'inventaire des locataires, les licences, les comptes et les paramètres du plan de contrôle (hors paquets de versions et données métier clients) ; les **sauvegardes locataires** protègent la base de données et les fichiers téléversés de chaque locataire hébergé.

### Sauvegardes de la plateforme

- Listez les disques de sauvegarde privés autorisés sous `platformBackup.disks` dans `config.yml` (en référençant `drive.disks`), puis activez **Daily automatic platform backup** sous **System settings › Backup** avec un horaire en heures creuses, une durée de rétention (`1–365` jours) et un disque cible ; déclenchez **Back up now** ou téléchargez les archives à tout moment.
- **Détection des sauvegardes interrompues** : une sauvegarde en cours émet un signal de vie chaque minute ; si un incident interrompt une exécution pendant plus de 30 minutes, la plateforme la marque comme interrompue, libère le verrou et déclenche une alerte afin que vous puissiez relancer immédiatement.
- **Restauration hors ligne** : pour restaurer la plateforme, arrêtez tous les processus de la plateforme et suivez les instructions **Offline CLI restore** de la page afin de vérifier puis restaurer l'archive avant de redémarrer.

### Sauvegardes des locataires et outils de sauvegarde

| Type de locataire | Comportement de sauvegarde | Notes d'exploitation |
| --- | --- | --- |
| **Locataires hébergés pris en charge par la plateforme** (SQLite, PostgreSQL, KingbaseES ou MySQL sur nœuds locaux ou distants) | Sauvegarde quotidienne automatique à `03:00` (rétention de 30 jours), plus sauvegardes automatiques avant mise à niveau et avant restauration, et restauration automatique en cas d'échec de mise à niveau | Requiert les outils CLI de base de données correspondants sur le nœud (ci-dessous) ; les sauvegardes des nœuds distants sont synchronisées par défaut vers le stockage de la plateforme pour téléchargement ou reprise hors ligne ; personnalisez la planification, la rétention (`1–365` jours), lancez **Back up now** ou **Restore** (effectue d'abord une sauvegarde de sécurité) sous **Backup & restore** |
| **Autres locataires hébergés sur base externe** (SQL Server, Oracle, Dameng, OceanBase, etc.) | Pas de sauvegarde automatique par la plateforme et pas de restauration automatique en cas d'échec de mise à niveau | Gérez les sauvegardes en externe côté base de données et **enregistrez les sauvegardes externes** avant les mises à niveau |
| **Locataires en déploiement privé** | Gérés par le client sur ses propres serveurs | Non stockés sur la plateforme |

Lorsqu'un nœud de déploiement (local ou distant) héberge des locataires PostgreSQL, KingbaseES ou MySQL, installez les outils CLI correspondants sur le nœud (les outils manquants sont signalés dans le tableau **Deployment nodes**) :
- **PostgreSQL / KingbaseES** : `pg_dump`, `pg_restore`, `psql`
- **MySQL** : `mysqldump`, `mysql`

<span id="record-external-backups"></span>

### Enregistrer des sauvegardes externes

Pour les locataires hébergés utilisant d'autres bases externes (telles que SQL Server, Oracle, Dameng ou OceanBase), ouvrez **Backup & restore** après avoir réalisé une sauvegarde externe puis cliquez sur **Record external backup** en précisant l'horodatage et des notes (consignés dans Activity log). L'absence d'enregistrement depuis la dernière mise à niveau est signalée sur la page ainsi que lors des vérifications préalables à la mise à niveau.

## Alertes regroupées par cause racine et mises en silence

La plateforme contrôle chaque minute les nœuds, les instances, les ressources, la synchronisation des licences et les sauvegardes, et remonte les anomalies sous **Operations monitor › Alerts**. Les symptômes liés sont automatiquement regroupés par **cause racine** — un seul nœud hors ligne génère un unique incident regroupé au lieu d'envoyer des dizaines d'alertes locataires redondantes :

![Page Operations monitor › Alerts présentant à gauche les synthèses regroupées par cause racine et la liste détaillée des alertes, et à droite les destinataires, l'escalade, les seuils par défaut et les mises en silence actives](https://static-docs.nocobase.com/v3/manual/platform/multi-tenant-alerts.webp)

### Règles d'alerte principales et seuils par défaut

| Catégorie | Éléments surveillés | Déclencheur par défaut |
| --- | --- | --- |
| **Locataires et instances** | Instance hors ligne / Échec de mise à niveau / Licence non synchronisée | Hors ligne > 5 min / Immédiat / Non synchronisée > 7 jours |
| **Nœuds de déploiement** | Contrôle déconnecté / Nœud indisponible / Limites de ressources | CPU > 85 % (critique 95 %), mémoire > 90 % (critique 95 %) pendant 5 min ; disque > 85 % ou saturation prévue sous 14 jours (critique 95 %) |
| **Stockage et sauvegardes** | Base locataire trop volumineuse / Espace disque plateforme faible / Anomalie de sauvegarde plateforme | Base d'un seul locataire > 20 Go ; espace libre plateforme < 15 % (critique 5 %) ; sauvegarde interrompue > 30 min ou > 2 jours sans sauvegarde réussie |

- **Destinataires, escalade et mises en silence** : cliquez sur **Edit** à droite pour choisir les destinataires de notification (dans l'application + e-mail), personnaliser les seuils et activer l'**escalade** (relance d'un responsable d'escalade lorsqu'une alerte critique reste non traitée au-delà de 30 minutes). En plus des mises en silence automatiques liées à la maintenance, créez des mises en silence manuelles de `1 / 4 / 24` heures ciblant la plateforme, un nœud ou un locataire précis. Personnalisez le libellé des alertes sous **System settings › Notifications**.
- **En cas d'arrêt de l'inspection des alertes** : si le contrôleur d'alertes s'arrête pendant plus de 5 minutes, un bandeau d'avertissement rouge s'affiche pour les administrateurs sur **Overview** et **Operations monitor** ; inspectez les journaux de la plateforme et associez une supervision externe sur `/main/api/platformHealth` (voir [Déploiement et configuration initiale](deploy.md#two-health-endpoints-do-not-mix-them)).

## Documentation associée

- Attribuer les rôles SRE et exploitation pour les sauvegardes, restaurations et alertes : [Sécurité et permissions](security-and-permissions.md)
- Configurer les sondes externes (`/main/api/platformHealth`) et les mises à niveau de plateforme : [Déploiement et configuration initiale](deploy.md)
- Utiliser le mode maintenance des nœuds pour suspendre les alertes lors des mises à jour : [Nœuds de déploiement](nodes.md)
