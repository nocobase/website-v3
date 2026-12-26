---
title: "Rôles et permissions"
description: "Ce que permettent les deux rôles de NocoSupport, Agent et Supervisor, comment attribuer des rôles aux membres, en quoi les comptes du portail client diffèrent des comptes de votre équipe, et comment désactiver ou supprimer un compte."
---

NocoSupport est livré avec deux rôles métier : **Agent** travaille sur les tickets et les clients, tandis que **Supervisor** peut également gérer les paramètres, la page Agent et **Insights**. Les nouveaux membres ne reçoivent aucun rôle automatiquement ; un administrateur doit leur en attribuer un explicitement.

## Les deux rôles

| Ce qu'ils peuvent faire | Agent | Supervisor |
| --- | --- | --- |
| Consulter, créer et traiter tous les tickets ; répondre, rédiger des notes, fusionner des tickets | ✓ | ✓ |
| Attribuer des tickets à d'autres membres | | ✓ |
| Supprimer des tickets (uniquement ceux saisis par l'équipe et sans validation) | | ✓ |
| Consulter, créer et modifier des entreprises et des contacts ; donner aux contacts l'accès au portail | ✓ | ✓ |
| Supprimer des entreprises et des contacts | | ✓ |
| Consulter les services souscrits par une entreprise | ✓ | ✓ |
| Ajouter, modifier et supprimer les services souscrits par une entreprise | | ✓ |
| Créer des tâches ; travailler sur les tâches dont ils sont responsables ou créateurs | ✓ | ✓ |
| Travailler sur toutes les tâches et les supprimer | | ✓ |
| Demander des validations ; supprimer leurs propres brouillons | ✓ | ✓ |
| Consulter et trancher toutes les validations | | ✓ |
| Traiter les e-mails en attente et les demandes issues du formulaire | ✓ | ✓ |
| Consulter la base de connaissances et proposer des modifications | ✓ | ✓ |
| Modifier et gérer la base de connaissances, gérer External documents et le Help center | | ✓ |
| [Insights](insights.md), la [page Agent](agents.md), lancer des évaluations | | ✓ |
| [Paramètres système](settings.md) : catalogue de services, tags, règles d'attribution, connexions, Ticket push | | ✓ |
| [Règles de tickets](ticket-rules.md) | | ✓ |

L'association de groupes de messagerie relève du travail quotidien et peut être accordée séparément au rôle **Agent**, sans lui donner la permission de configurer les connexions.

<span id="assign-roles"></span>
## Attribuer des rôles

NocoSupport ne propose pas d'auto-inscription. Les administrateurs créent les comptes ou envoient des invitations dans **System settings › Users**, puis attribuent à chaque personne le rôle **Agent** ou **Supervisor**. La page répertorie les comptes de l'équipe et les comptes clients dans des onglets distincts. Une même personne peut cumuler plusieurs rôles, dont les permissions s'additionnent.

Pour modifier ce qu'un rôle peut faire ou créer un nouveau rôle, accédez à **System settings › Roles & permissions**. L'éditeur de rôles liste les actions et les portées d'accès aux données pour chaque objet métier (tickets, entreprises, tâches, etc.), ainsi que les pages que chaque rôle peut ouvrir.

> [!NOTE]
> N'attribuez pas de rôles métier à « tous les utilisateurs connectés » et n'élargissez pas le rôle membre intégré à la plateforme. Décocher une permission dans un rôle ne retire pas cette même permission si elle est accordée par un autre rôle.

## Comptes clients

Les contacts clients se connectent au [portail client](customer-portal.md). Votre équipe ouvre leur compte directement depuis la fiche contact, et ces comptes ne disposent d'aucune permission interne : ils ne voient que leurs propres tickets, ainsi que ceux de leurs collègues lorsque leur entreprise active « Share tickets ». Un compte client ne peut pas ouvrir les pages de votre équipe, et un compte membre qui ouvre le portail voit uniquement le message « This page is for customers ».

Le compte portail d'un client ne peut pas être supprimé ; vous pouvez uniquement désactiver **Portal sign-in** sur sa fiche contact.

## Désactiver et supprimer des comptes membres

Lorsqu'un membre quitte l'équipe, désactivez son compte dans **System settings › Users**.

Pour supprimer un compte, choisissez **Delete** dans le menu de sa ligne. La suppression est refusée tant que la personne conserve des éléments à son nom — tickets ouverts, tâches non terminées, entreprises, contacts ou validations en attente : transférez-les d'abord à quelqu'un d'autre.
