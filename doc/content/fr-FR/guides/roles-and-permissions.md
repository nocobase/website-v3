---
title: Rôles et permissions
metaDescription: "Connectez-vous avec chacun des trois comptes et vérifiez chaque point au regard de la matrice de permissions du document de conception, afin que les employés ne voient que leurs propres données, que les boutons s'adaptent au rôle et que l'API refuse tout dépassement de droits."
deprecated: true
---

Ce chapitre vérifie chaque point de la matrice de permissions figurant à la section 6 du [document de conception](https://github.com/nocobase/docs-examples-v3/blob/main/apps/itam-lite/docs/design.md), en changeant de compte, puis fait corriger par l'agent les écarts constatés.

## 1. Vérifier avec chaque compte

Connectez-vous tour à tour en tant qu'Alice (Employé), Ben (Support IT) et Cathy (Gestionnaire d'actifs), puis comparez avec le tableau ci-dessous :

| Point vérifié | Résultat attendu | Résultat observé |
| --- | --- | --- |
| **Device requests** d'Alice | Uniquement les demandes d'Alice | Alice voit les demandes de tout le monde |
| **Devices** d'Alice | Uniquement les équipements attribués à Alice | Alice voit tous les équipements |
| Ben ouvre une demande en attente d'approbation | Aucun bouton **Approve** ni **Reject** | **Approve** est visible ; cliquer dessus indique que Ben n'a pas la permission |
| Cathy ouvre une demande prête pour remise | Aucun bouton **Issue** | **Issue** est visible ; cliquer dessus indique que Cathy n'a pas la permission |
| L'administrateur système ouvre le rôle Employé dans **Permission management** | Chaque opération métier et son périmètre de données | Uniquement l'accès aux pages |

![Le support IT voit le bouton Approve et se voit refuser l'action après avoir cliqué dessus](https://static-docs.nocobase.com/20261030-itam-lite-roles-it-support-approve-denied.webp)

Lorsque Ben clique sur **Approve**, l'action est refusée : le contrôle de permissions côté serveur fonctionne donc déjà correctement.

## 2. Demander les corrections

```prompt
Corrige les permissions conformément à la matrice de permissions dans docs/design.md :
1. Les employés ne peuvent consulter et retirer que leurs propres demandes, et ne voir dans le registre que les équipements qui leur sont attribués.
2. Le détail d'une demande n'affiche que les actions autorisées pour le rôle courant.
3. Chaque action et chaque périmètre de données pour les équipements et les demandes d'équipement doivent pouvoir être configurés dans Permission management.
```

Comment l'agent a corrigé ces points :

| Problème | Correctif |
| --- | --- |
| Les employés voient tout | De nouvelles données initiales (seed) qui limitent la consultation et le retrait du rôle Employé à « Demandes que j'ai soumises » et les équipements à « Équipements qui me sont attribués » ; le seed ne met à jour le rôle que tant qu'il conserve sa configuration initiale |
| Les boutons ne reflètent pas le rôle | L'API de détail d'une demande renvoie les actions autorisées pour le rôle courant, et la page n'affiche que les boutons permis à la fois par le workflow et par le rôle |
| Les opérations métier manquent dans Permission management | Déclaration des deux groupes d'opérations métier et des paramètres de gestion des workflows dans l'éditeur de permissions |
| Dépassement de droits côté API | Nouveaux tests de permissions appelant directement l'API avec les trois comptes standards, couvrant tous les critères d'acceptation ci-dessus |

L'agent applique le seed sur la base de données active en exécutant `pnpm nocobase db apply`.

## 3. Vérifier à nouveau

Alice ne voit plus que les trois demandes qu'elle a soumises et les deux équipements qui lui sont attribués ; lorsque Ben ouvre une demande en attente d'approbation, la page indique uniquement « Nothing for you to do on this request now. ». Si Alice envoie directement une requête d'approbation sans passer par l'interface, celle-ci reste refusée.

![L'employé ne voit que ses propres demandes](https://static-docs.nocobase.com/20261030-itam-lite-roles-employee-own-requests.webp)

Lorsque l'administrateur système modifie le rôle Employé dans **System settings › Permission management**, **Business operations** liste chaque opération ainsi que son périmètre de données, qui peuvent désormais être ajustés directement depuis cet écran.

![Les opérations métier et les périmètres de données d'un rôle](https://static-docs.nocobase.com/20261030-itam-lite-roles-business-operations.webp)

Pour savoir comment déclarer, contrôler et vérifier les permissions, consultez [Authentification, permissions et périmètres de données](../core/developing-apps/authentication-and-permissions.md) ; pour la page de gestion des permissions, consultez [Gestion des permissions](../core/using-plugins/authorization/permissions.md).

**Terminé lorsque** : ce que chacun des trois comptes voit et peut faire correspond à la matrice de permissions ; dans les tests de permissions, tout appel API dépassant les droits d'un compte standard est refusé ; **Permission management** affiche chaque opération métier et chaque périmètre de données et permet de les ajuster.
