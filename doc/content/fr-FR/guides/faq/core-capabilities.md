---
title: "NocoBase 3 se limite-t-il à des Skills ? Dois-je développer moi-même les utilisateurs, les organisations et les permissions ?"
deprecated: true
---

NocoBase Core fournit le runtime applicatif, les bibliothèques fondamentales telles que la couche de base de données, ainsi que des plugins pour l'authentification, les utilisateurs, l'autorisation, les fichiers et les notifications. Les Skills guident l'agent dans l'utilisation de ces capacités. L'application en cours d'exécution repose toujours sur Core ; il ne s'agit pas d'un simple ensemble de prompts.

Le modèle par défaut enregistre les plugins d'authentification, d'utilisateurs et d'autorisation et inclut des modules prêts à l'emploi d'administration des utilisateurs et des rôles. Connectez ces pages d'administration au fil du développement de votre application. Vous n'avez pas à reconstruire la connexion ni l'autorisation, mais vous devez définir les opérations métier et les périmètres de données, puis les appliquer dans vos API. Par exemple, la règle « les commerciaux ne peuvent modifier que leurs propres clients » doit restreindre l'accès aux données côté serveur, et non se contenter de masquer des boutons. Voir [Authentification, permissions et périmètres de données](../../core/developing-apps/authentication-and-permissions.md).

Les utilisateurs et les rôles ne constituent pas à eux seuls une structure organisationnelle complète. Modélisez les départements, les postes, la collaboration interdépartements et leurs périmètres de données selon votre métier, ou intégrez un système d'organisation existant. Ne supposez pas qu'une nouvelle application inclut les mêmes fonctionnalités de gestion des départements que NocoBase 2.

Consultez l'[index des plugins](../../core/reference/plugins.md) et [Gérer les plugins](../../core/developing-apps/manage-plugins.md) pour connaître les capacités disponibles et la façon de les activer.
