---
title: "Comment sauvegarder, restaurer et migrer les données d'une application ?"
deprecated: true
---

Planifiez ces opérations comme des tâches distinctes. Le code source ou une archive de build ne constituent pas à eux seuls une sauvegarde des données :

- **Sauvegarde et restauration** : utilisez des outils adaptés à votre base de données et à votre stockage de fichiers. Conservez ensemble les données correspondantes de la base, les fichiers téléversés, la version de l'application ainsi que la configuration et les clés nécessaires à la restauration. Choisissez un point de sauvegarde cohérent avec votre charge d'activité, puis testez la connexion, les permissions et les lectures et écritures métier après restauration.
- **Évolutions de schéma** : utilisez des migrations pour les tables, les champs, les index et les mises à jour de données liées aux montées de version, ainsi que des scripts de données initiales (seeds) pour les enregistrements de départ indispensables. Voir [Tables et initialisation des données](../../core/developing-apps/data-models-and-migrations.md).
- **Transfert de données métier** : lors d'un changement de serveur ou de base de données, planifiez l'export, la transformation, l'import et la validation entre la source et la cible. Entre moteurs de base de données différents, vérifiez également les types de champs, les relations, les index et les contraintes. Modifier les paramètres de connexion dans `config.yml` ne migre pas les données existantes.

Les artefacts de build ne contiennent pas automatiquement la base de données de développement, les fichiers téléversés ni les secrets d'exécution. Conservez une sauvegarde restaurable avant chaque mise en ligne. Revenir à une version antérieure de l'application n'annule ni les migrations de base de données ni les écritures métier. Si l'ancienne version de l'application ne peut pas utiliser le nouveau schéma, restaurez les données correspondantes et tenez compte des écritures effectuées depuis la sauvegarde. Voir [Publier une nouvelle version de l'application](../../core/deployment/publish-app-release.md).

Passer de NocoBase 2 à NocoBase 3 nécessite également de reconstruire l'implémentation de l'application, et pas seulement de copier les données. Voir [Migrer des applications existantes](from-v2.md#migrer-des-applications-existantes).
