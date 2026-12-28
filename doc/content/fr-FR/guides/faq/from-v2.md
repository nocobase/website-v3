---
title: NocoBase 2 et NocoBase 3
deprecated: true
---

## Produits et approches de développement

NocoBase 2 gère principalement des pages no-code, des définitions de collections, des permissions et des workflows via la configuration de la plateforme. Une application NocoBase 3 Core maintient les pages, les API, la logique métier et les migrations de base de données sous forme de code source applicatif. Core fournit le runtime, les bibliothèques fondamentales et les plugins sous forme de paquets npm, accompagnés de Skills qui guident les agents dans leur utilisation.

Les agents comme les humains peuvent maintenir le code de l'application. Les modifications passent par des branches, des revues de code, des tests et des déploiements. Les données d'administration courantes, telles que les utilisateurs et l'attribution des rôles, peuvent toujours résider en base de données et être gérées depuis les pages connectées par l'application ; ces changements ne nécessitent pas toujours d'éditer le code. Voir [Ce que fournit Core](core-capabilities.md) pour la frontière entre capacités du socle et développement métier.

## AI Portal et applications Core

[AI Portal](https://nocode.docs.nocobase.com/ai-builder/ai-portal/) construit des interfaces personnalisées au-dessus des données, de l'authentification, des permissions et des API fournis par la plateforme no-code. Le projet portail se compose principalement de code client. Son agent compagnon peut également utiliser les outils de la plateforme pour créer des collections et configurer des permissions.

Une application V3 Core conserve son client, ses API serveur, ses services métier et ses migrations de base de données dans son propre dépôt, en réutilisant les capacités de Core. La différence tient à la structure de l'application et à la manière dont le back-end est maintenu, et non au simple fait que l'IA écrive du code. La V3 ne reprend pas les interfaces no-code de création de pages et de modélisation de données de la V2. Voir [Tables et initialisation des données](../../core/developing-apps/data-models-and-migrations.md) pour les évolutions de schéma.

## Correspondance des fonctionnalités

| NocoBase 2 | NocoBase 3 | Remarques |
| --- | --- | --- |
| Utilisateurs, rôles et permissions | Les plugins d'authentification, d'utilisateurs et d'autorisation, plus trois plugins dédiés aux périmètres de données par défaut, aux règles de partage et aux règles de restriction | Le modèle par défaut enregistre les plugins concernés ; connectez les pages d'administration selon vos besoins et définissez les opérations métier et périmètres de données |
| Sources de données et collections | La bibliothèque fondamentale de base de données et les migrations ; une base de données externe est raccordée en tant que seconde connexion | Prend en charge SQLite, PostgreSQL, MySQL, SQL Server et Oracle ; Dameng, KingbaseES et OceanBase sont disponibles dans les éditions commerciales |
| Gestionnaire de fichiers | Le plugin de fichiers et la bibliothèque fondamentale de stockage | Stockage local, stockage compatible S3 et Alibaba Cloud OSS |
| Workflows | Le cycle de vie des enregistrements (bibliothèque fondamentale) et le plugin de tâches planifiées | La structure des processus s'écrit en code, sans concepteur en glisser-déposer |
| Validations | Le plugin de validation <span class="tag pro">Commercial</span> | Multi-niveaux, validation unanime, validation par n'importe quel intervenant, ajout de valideur, transfert et renvoi |
| Notifications et messages intégrés | Les plugins de notifications, de messages intégrés et de canaux de notification | Messages dans l'application ; e-mail (SMTP, Resend) ; bots de groupe Feishu et DingTalk |
| Gestion des e-mails | Le plugin de messagerie | Relie des boîtes aux lettres personnelles pour envoyer, recevoir et synchroniser les e-mails |
| Employés IA et base de connaissances IA | Le plugin Agents et le plugin Base de connaissances | Les dépendances sont incluses dans le modèle par défaut ; enregistrez les plugins, connectez les interfaces et configurez les modèles ou sources de connaissances au besoin |
| Localisation et thèmes | Le plugin de localisation ; les thèmes sont intégrés dans le modèle | |
| Clés API | Le plugin Clés API | Activé dans le modèle par défaut |
| Impression de modèles | Le pack de Skills d'impression de modèles | Guidage destiné aux agents uniquement. L'agent l'implémente dans l'application |
| Graphiques, import/export et autres blocs | Implémentés dans l'application par les agents | La bibliothèque UI fournit des composants tels que des tableaux de données et des tableaux de bord |
| Journaux d'audit | Pas encore disponible | L'élément d'audit dans **App foundation** indique qu'aucun fournisseur n'a encore été détecté |
| LDAP, SAML, DingTalk, WeCom, Feishu, Slack et autres méthodes de connexion | Plugin d'authentification | Étendez Better Auth pour le fournisseur et le protocole visés, avec configuration ou développement et vérification de la correspondance des comptes et des callbacks ; toutes les méthodes ne sont pas prêtes à l'emploi |

Voir [Gérer les plugins](../../core/developing-apps/manage-plugins.md) pour inspecter, enregistrer, mettre à jour ou supprimer les plugins utilisés par une application.

## NocoBase 2 continuera-t-il à recevoir des mises à jour ?

Oui. NocoBase 2 et NocoBase 3 sont maintenus en parallèle. L'arrivée de la V3 n'impose pas de migrer les applications V2 existantes. Consultez les [informations officielles pour les partenaires](https://www.nocobase.com/partner/) concernant cette politique ainsi que la [chronologie des versions de NocoBase 2](https://nocode.nocobase.com/en/blog/timeline) pour les fonctionnalités, améliorations et correctifs. Comme leurs architectures et leurs approches de développement diffèrent, la maintenance en parallèle ne signifie pas que chaque fonctionnalité sera livrée dans les deux versions.

## NocoBase 3 nécessite-t-il l'installation de NocoBase 2 ?

Non. Une application V3 Core possède son propre runtime, sa propre base de données et ses propres capacités fondamentales. Elle peut être développée, déployée et exécutée de manière autonome sans installer la V2.

Si vous disposez déjà d'un système V2, vous pouvez l'intégrer à la nouvelle application via des API ou d'autres interfaces adaptées. Il s'agit d'une intégration optionnelle et non d'une dépendance d'exécution de la V3. Définissez les frontières d'identité, de données et de permissions comme décrit dans [Intégration avec les systèmes existants](existing-systems.md).

## Migrer des applications existantes

Les structures applicatives diffèrent. Changer un numéro de version ou une image ne permet pas de mettre à niveau directement une application V2 vers une application V3 Core. Une migration implique généralement de reconstruire les pages, les API, les structures de données et les permissions à partir des besoins métier d'origine, puis d'importer les données métier.

Recensez les tables et relations, les rôles et périmètres de données, les workflows, les pièces jointes et les intégrations externes avant toute migration. Vérifiez ensuite les correspondances de données et les opérations métier réelles. Ne partez pas du principe que la configuration no-code, les paramètres de plugins ou les configurations d'employés IA peuvent être réutilisés directement. Voir [Ajouter de l'IA métier](business-ai.md) pour l'intégration IA et [Sauvegarde, restauration et migration](backup-and-migration.md) pour le transfert des données.

Le [guide de mise à niveau de Core](../../core/developing-apps/upgrade-nocobase-core.md) met à jour les dépendances du framework et les modèles au sein des applications V3. Ce n'est pas un outil de migration automatique de la V2 vers la V3.
