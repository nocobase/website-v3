---
title: "Comment intégrer des systèmes métier existants en Java, Spring Boot ou autres ?"
deprecated: true
---

Conservez vos systèmes existants et faites appeler leurs API par une application Core afin d'ajouter des pages métier ou de nouvelles fonctionnalités. Par exemple, Spring Boot peut continuer à gérer les services de qualité et d'équipements tandis que l'application NocoBase affiche les données, soumet des opérations et combine les interactions utilisateur. Voir [Services côté serveur](../../core/developing-apps/server-business-services.md) pour savoir où implémenter ces intégrations.

Privilégiez l'API du service d'origine pour les écritures dont il est propriétaire, afin de préserver ses contrôles de validation, ses transactions et ses processus métier. Définissez la correspondance des comptes, les permissions, les nouvelles tentatives et la gestion des soumissions en double entre les systèmes. Une transaction de base de données locale NocoBase ne peut pas englober automatiquement un appel à un service distant.

Pour accéder directement à une base de données existante, utilisez une connexion configurée avec `schemaManagement: 'external'` afin que le système d'origine conserve le contrôle du schéma. Le mode `external` ne signifie pas lecture seule : les identifiants de base de données et les permissions applicatives déterminent toujours les droits d'accès. Voir [Connecter une base de données existante](../../core/developing-apps/existing-databases.md).

Une plateforme d'identité existante peut être intégrée grâce au mécanisme d'extension d'[authentification](../../core/using-plugins/authentication/sign-in.md), en implémentant la connexion et la correspondance des comptes pour son protocole. Une identité partagée ne synchronise pas automatiquement les permissions métier ; définissez la frontière d'autorisation de chaque côté.
