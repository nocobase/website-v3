---
title: "Les applications développées peuvent-elles être déployées et exécutées de manière autonome ?"
deprecated: true
---

Oui. Une application métier construite sur Core peut s'exécuter sur vos propres serveurs après déploiement. Les requêtes métier quotidiennes ne transitent pas par Studio. Utiliser Studio pour le développement n'impose pas d'exécuter l'application de production dans Studio.

## Déploiement avec Docker et PM2

Construisez une image Docker à partir du code source de votre application, ou installez une archive de déploiement avec `app-installer` et gérez le processus Node.js avec PM2. Choisissez en fonction des pratiques d'exploitation de conteneurs ou de serveurs de votre équipe ; voir [Choisir une méthode de déploiement](../../core/deployment/choose-a-deployment-method.md).

Les deux approches couvrent le premier déploiement comme les mises à jour : [Déployer avec Docker](../../core/tutorials/deploy-with-docker.md) et [Déployer avec PM2](../../core/tutorials/deploy-with-app-installer.md). Les environnements de build et d'exécution doivent respecter les prérequis de version, de système d'exploitation et d'architecture CPU de l'application.

## Configuration de production et données persistantes

Préparez séparément une configuration de production, une base de données, des clés stables et un stockage de fichiers. Les artefacts de build n'embarquent pas automatiquement la base de données de développement, les fichiers téléversés ni les secrets d'exécution. Transférez séparément les données dont vous avez besoin. Les données métier placées sur un stockage persistant doivent rester utilisables après la recréation d'un conteneur ou le remplacement de l'application.

Les services externes nécessitent également une configuration de production. L'IA métier, par exemple, a besoin d'un service de modèles disponible et d'identifiants d'accès. Un fonctionnement autonome ne signifie pas que chaque fonctionnalité est dépourvue de dépendances externes.

## Mises à jour et maintenance

Après avoir modifié et testé le code source, recompilez et mettez à jour avec la méthode de déploiement initiale. Sauvegardez les données avant la mise en ligne, puis vérifiez les données existantes, les permissions utilisateur et les opérations métier clés. Voir [Publier une nouvelle version de l'application](../../core/deployment/publish-app-release.md).

Revenir à une version antérieure de l'application n'annule pas automatiquement les modifications apportées à la base de données. Voir [Sauvegarde, restauration et migration de données](backup-and-migration.md) pour le périmètre de sauvegarde et les exigences de restauration.
