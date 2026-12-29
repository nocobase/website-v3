---
title: "Des développeurs peuvent-ils reprendre une application créée avec l'IA ?"
deprecated: true
---

Oui. Les humains et l'IA peuvent également alterner les phases de développement. Les pages, les API, la logique métier et les migrations de base de données d'une application Core résident dans votre dépôt source. Les développeurs peuvent modifier, tester et publier l'application directement, sans convertir le projet dans un autre format.

Transmettez le code source et le lockfile, les instructions d'exécution et de déploiement, les règles métier, les tests ainsi que la procédure de gestion de la configuration et des clés. Consignez les décisions importantes dans la documentation du projet plutôt qu'uniquement dans les conversations avec l'IA. Voir [Structure du projet](../../core/developing-apps/project-structure.md) pour le rôle de chaque répertoire.

Les développeurs humains suivent les mêmes conventions d'autorisation, d'API et de migration de l'application et réutilisent les capacités existantes de Core. Lorsqu'un agent revient sur le projet, demandez-lui de lire le code source actuel et les consignes du projet pour poursuivre à partir de cette implémentation. Vérifiez les modifications grâce aux [tests et à la recette](../../core/developing-apps/testing-and-acceptance.md), puis [publiez une nouvelle version](../../core/deployment/publish-app-release.md).
