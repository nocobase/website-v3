---
title: Impliquer les collègues métier
metaDescription: "Invitez le gestionnaire d'actifs dans Studio, où il formule ses demandes en langage métier dans My sessions, puis répond aux questions, tranche les décisions et valide les livraisons dans My issues, sans installer d'agent."
deprecated: true
---

La demande d'inventaire des équipements provenait du gestionnaire d'actifs, mais c'est vous qui l'avez relayée, avez répondu aux questions et avez réceptionné le résultat. Cette page invite Xu Ning, le gestionnaire d'actifs (collègue métier), à rejoindre directement le projet `itam-lite` : il formule ses demandes dans l'interface web de Studio, répond aux questions métier des agents et valide lui-même les livraisons, sans écrire de code ni installer d'agent.

## 1. Inviter Xu Ning

Ouvrez **Settings › Members**, cliquez sur **Invite members**, saisissez l'adresse e-mail de Xu Ning, sélectionnez `itam-lite` sous **Projects**, puis cliquez sur **Send invitations**. Consultez [Inviter des membres](../studio/admin/members-and-roles.md).

![Inviter des membres](https://static-docs.nocobase.com/20261030155133745.png)

Xu Ning ouvre le lien d'invitation, renseigne son nom et son mot de passe, puis clique sur **Create account and join**. Consultez [Connexion et paramètres personnels](../studio/admin/members-and-roles.md).

**Terminé lorsque** : Xu Ning apparaît dans la liste sous **Settings › Members**.

## 2. Xu Ning formule une demande

Xu Ning souhaite gérer la mise au rebut des équipements. Dans Studio, Xu Ning ouvre **My sessions**, clique sur **New session**, choisit le mode **Runner Agent** et sélectionne `itam-lite` comme projet :

```prompt
Lorsqu'un équipement est hors service ou trop ancien, il est mis au rebut. Aujourd'hui, nous le supprimons simplement du registre sans garder aucune trace. Voici ce que je souhaite :
- Lorsque le support IT constate qu'un équipement doit être mis au rebut, il soumet une demande de mise au rebut avec le motif et des photos.
- Le gestionnaire d'actifs l'approuve. Une fois approuvée, le statut de l'équipement passe à Mis au rebut et il n'apparaît plus parmi les équipements disponibles à la demande.
- Pour un équipement mis au rebut, on doit pouvoir consulter qui a soumis la demande, qui l'a approuvée et pour quel motif.
Pose-moi d'abord des questions sur tout point incertain.
```

L'agent pose des questions de clarification et Xu Ning répond selon la politique de l'entreprise : les ordinateurs portables peuvent être mis au rebut au bout de 4 ans et les écrans au bout de 5 ans ; avant cette échéance, les dommages doivent être décrits ; un équipement encore en possession d'un employé doit d'abord être retourné ; le gestionnaire d'actifs donne son approbation. Xu Ning répond « crée la tâche », puis clique sur **Start**. Xu Ning est le responsable de la tâche : toutes les questions et la réception lui seront donc adressées directement. Consultez [Mes sessions](../studio/join/runner-agent.md).

<!-- TODO screenshot (English interface, browser width 1440): Xu Ning discussing device retirement in the Runner Agent mode of My sessions, with the created issue and Start listed on the right of the session -->

**Terminé lorsque** : le projet `itam-lite` comporte une tâche « Device retirement », Xu Ning en est le responsable et elle est à **In progress**.

## 3. Xu Ning répond aux questions

En cours de développement, l'agent demande : les équipements mis au rebut doivent-ils continuer d'apparaître dans le registre ? Dans **My issues**, Xu Ning voit la tâche marquée **Needs your reply** et clique sur **Reply** :

```text
N'affiche pas les équipements mis au rebut par défaut dans le registre, mais permets de filtrer par statut pour les consulter. Les audits ont besoin de conserver l'historique.
```

<!-- TODO screenshot (English interface, browser width 1440): Xu Ning's My issues, with the device retirement issue marked Needs your reply in the Waiting for you group -->

## 4. Xu Ning valide le résultat

Une fois la tâche passée à **In review**, Xu Ning lit le rapport de livraison et les captures d'écran, puis teste dans l'aperçu : soumettre une demande de mise au rebut pour un équipement encore attribué à un employé et vérifier qu'elle est bloquée ; après retour de l'équipement, soumettre à nouveau la demande et, une fois approuvée, vérifier que l'équipement n'apparaît plus parmi les équipements disponibles à la demande. Si tout fonctionne comme attendu, Xu Ning clique sur **Merge**. Consultez [Valider une tâche](../studio/use/accept.md).

**Terminé lorsque** : la tâche « Device retirement » est à **Done** et Xu Ning a répondu directement à chaque question métier.
