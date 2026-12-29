---
title: Mise à niveau et sauvegarde
metaDescription: Sauvegardez la base de données, la configuration, les clés de chiffrement et les fichiers de stockage de Studio, mettez à niveau le serveur, les runners et la CLI en toute sécurité, et vérifiez vos retours arrière.
---

Des sauvegardes cohérentes et une procédure de mise à niveau rigoureuse vous permettent d'adopter les nouvelles fonctionnalités et correctifs de sécurité de Studio tout en garantissant la récupération complète de vos tâches, identifiants chiffrés et artefacts de build. Réalisez systématiquement une sauvegarde cohérente avant toute mise à niveau.

## Stratégie de sauvegarde

Une sauvegarde complète doit impérativement couvrir quatre composantes indissociables :

| Composante | Périmètre | Remarques |
| --- | --- | --- |
| Base de données | Dump PostgreSQL ou instantané de base managée | Contient les projets, tâches, permissions, historiques d'exécution et métadonnées |
| Configuration | `config.yml`, fichiers Compose et configurations de proxy inverse | Restaure les réglages d'exécution et les points d'entrée d'intégration |
| Clés de chiffrement | `secrets.keys` et `push.privateKey` issus de `config.yml` | La perte de ces clés empêche de déchiffrer les identifiants stockés et invalide les abonnements push |
| Fichiers et artefacts | Répertoire local `storage`, ou pièces jointes, Skills et artefacts sur S3 / OSS | Sauvegardez séparément les bases de données de vos applications métier selon leur propre plan de sauvegarde |

En reprenant le déploiement Docker Compose et PostgreSQL présenté dans [Déployer Studio](../setup/install.md), exécutez un dump logique de la base depuis votre répertoire de déploiement :

```bash
mkdir -p backup
BACKUP_FILE="backup/studio-$(date +%F-%H%M%S).dump"
docker compose exec -T postgres pg_dump -U studio -Fc studio > "$BACKUP_FILE"
printf '%s\n' "$BACKUP_FILE"
```

Adaptez le nom d'utilisateur et le nom de la base de données à votre environnement. Pour garantir la cohérence entre la base de données et les fichiers stockés, suspendez les écritures pendant la fenêtre de sauvegarde ou utilisez un service de stockage prenant en charge les instantanés cohérents.

## Mettre à niveau Studio

Le fichier Compose utilise par défaut le tag `latest` (voir [Déployer Studio](../setup/install.md)) : pour mettre à niveau, il suffit de récupérer de nouveau l'image.

1. Réalisez une sauvegarde complète de la base de données, de la configuration, des clés de chiffrement et des fichiers persistants, et notez la version actuelle de Studio en cas de retour arrière.
2. Vérifiez que `services.studio.image` utilise le tag `latest` dans votre fichier Compose. N'utilisez un tag de version que si vous avez besoin d'une version précise, par exemple lorsque la période de mises à jour de votre licence commerciale est terminée.
3. Téléchargez la nouvelle image et recréez le conteneur Studio :

```bash
docker compose pull studio
docker compose up -d studio
docker compose ps
docker compose logs --tail=100 studio
```

Studio applique automatiquement les migrations de base de données requises au démarrage. Une fois le conteneur sain, vérifiez la connexion, les listes de tâches des projets, le téléchargement des pièces jointes, les connexions Git et l'état en ligne des runtimes.

## Mettre à jour les runners et la CLI

Après une mise à niveau du serveur Studio, les runners comme la CLI locale téléchargent les versions correspondantes directement depuis votre instance Studio connectée, sans dépendre de registres externes :

- **Runners (`nocobase-runner`)** : les runners installés via le script de configuration activent par défaut la mise à jour automatique et se mettent à niveau entre deux tâches. Vous pouvez également déclencher une mise à jour manuelle sur le runner via `nocobase-runner update` (ajoutez `--server` lorsqu'il est relié à plusieurs instances Studio). Voir la [référence CLI nocobase-runner](../reference/runner.md).
- **CLI locale (`nb-studio`)** : exécutez `nb-studio update` pour mettre à niveau la CLI et actualiser automatiquement les Skills enregistrés dans vos outils de code locaux. Voir la [référence CLI nb-studio](../reference/cli.md).

Lorsqu'une version de runner ou de CLI devient incompatible avec le serveur, la page Runtimes de Studio ainsi que la sortie du terminal CLI vous invitent à effectuer la mise à niveau.

## Retour arrière et vérification

Si une mise à niveau provoque un comportement inattendu ou en cas de reprise après sinistre, revenez strictement à un même point de sauvegarde cohérent :

1. Arrêtez le service Studio actuel et conservez une copie isolée de son état courant.
2. Restaurez `config.yml` (en particulier l'intégralité de `secrets.keys` et `push.privateKey`), les fichiers stockés et la base de données issus du même horodatage de sauvegarde.
3. Démarrez la version d'image Studio correspondant à ce point de sauvegarde.
4. Vérifiez la connexion, le détail des tâches, le téléchargement des pièces jointes, la connectivité Git et les heartbeats des runners.

Pour un dump logique PostgreSQL, restaurez dans une **base de données vide** (remplacez le chemin de sauvegarde, l'utilisateur et le nom de la base par les vôtres) :

```bash
BACKUP_FILE="backup/studio-2026-12-18-093000.dump"
docker compose exec -T postgres pg_restore -U studio -d studio < "$BACKUP_FILE"
```

> [!WARNING] Contraintes de retour arrière et de migration
> - Ne restaurez jamais directement dans une base contenant déjà des données. Videz-la ou basculez vers une base vide dédiée selon la procédure de reprise de votre équipe afin d'éviter tout conflit d'enregistrements.
> - Si une version plus récente a exécuté des migrations de schéma ou de données irréversibles, ne revenez pas simplement au tag d'image précédent : restaurez d'abord la base de données et les fichiers antérieurs à la mise à niveau, puis démarrez l'ancienne image correspondante.
> - Conservez toujours les clés `secrets.keys` d'origine lors d'une reprise — sans elles, les identifiants Git chiffrés, variables de runtime et abonnements push ne peuvent plus être déchiffrés.
