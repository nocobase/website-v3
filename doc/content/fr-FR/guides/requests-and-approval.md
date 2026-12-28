---
title: Demandes d'équipement et approbation
metaDescription: "Les employés soumettent des demandes d'équipement, celles qui nécessitent une approbation sont transmises à un gestionnaire d'actifs et le support IT remet l'équipement puis l'enregistre dans le registre ; le workflow et les notifications s'appuient sur les plugins prêts à l'emploi de Core."
deprecated: true
---

Ce chapitre réalise l'étape 2 du [document de conception](https://github.com/nocobase/docs-examples-v3/blob/main/apps/itam-lite/docs/design.md) : les employés soumettent des demandes d'équipement ; les demandes d'ordinateurs portables et de téléphones, ainsi que celles émanant d'une personne ayant déjà atteint le nombre maximal d'équipements, passent en approbation auprès d'un gestionnaire d'actifs ; ensuite, le support IT remet l'équipement et le registre met automatiquement à jour l'utilisateur attribué.

## 1. Formuler la demande

```prompt
Réalise l'étape 2 de docs/design.md : demandes d'équipement et approbation. Notifie les personnes concernées à chaque étape ; les administrateurs doivent pouvoir ajuster les catégories soumises à approbation ainsi que la limite d'équipements par personne.
Crée dès maintenant les rôles Employé, Support IT et Gestionnaire d'actifs ; la visibilité des enregistrements par rôle sera traitée à l'étape 3.
```

Ce que l'agent a construit :

| Partie | Capacité Core utilisée |
| --- | --- |
| Le workflow de demande : Brouillon → En attente d'approbation / Prêt pour remise → Remis, ainsi que Rejetée et Retirée | Workflows (`@nocobase/lifecycle`) : le statut n'évolue que selon les transitions déclarées, chaque étape journalise l'auteur et l'horodatage, et une page obsolète ne peut pas écraser la décision d'un autre utilisateur |
| Règles d'approbation : catégories soumises à approbation et limite d'équipements par personne | Paramètres de workflow, ajustables par les administrateurs dans **System settings › Workflow management** et lus lors de la soumission d'une demande |
| Messages intégrés à l'application : à approuver, prêt pour remise, approuvée, rejetée, remis | Plugins de notification et de messagerie intégrée ; envoyés comme actions consécutives du workflow avec nouvel essai automatique en cas d'échec |
| Les rôles Employé, Support IT et Gestionnaire d'actifs | Plugin de permissions : chaque action constitue une permission métier distincte |
| La page **Device requests**, l'entrée **Inbox** dans la barre latérale et la page **Workflow management** | Composants de diagramme de processus et de gestion des workflows livrés avec le modèle |

Pour la liste complète des capacités, consultez [NocoBase Core](../core/using-plugins/overview.md) ; pour le paquet qui fournit les workflows, consultez l'[index des paquets Core et outils](../core/reference/packages.md) ; pour les notifications, consultez [Notifications](../core/using-plugins/notifications/notification.md). Si vous avez besoin d'approbations multi-niveaux, de cosignatures ou de délégations, utilisez plutôt [Validations](../manual/foundation/approvals/overview.md).

## 2. Préparer trois comptes

```prompt
Crée trois utilisateurs de test : Alice Wang est Employé, Ben Zhou est Support IT et Cathy Liu est Gestionnaire d'actifs. Donne-moi leurs noms d'utilisateur et mots de passe.
```

L'agent crée ces trois comptes :

| Utilisateur | Rôle |
| --- | --- |
| Alice Wang | Employé |
| Ben Zhou | Support IT |
| Cathy Liu | Gestionnaire d'actifs |

## 3. Parcourir le workflow

Connectez-vous avec chacun des trois comptes dans un navigateur distinct (ou une fenêtre de navigation privée) :

1. **Alice** ouvre **Device requests › New request**, choisit un ordinateur portable, précise le motif et soumet la demande. La demande passe à **Pending approval**. Alice soumet ensuite une demande d'écran, qui passe directement à **Ready to issue**.

   ![Soumission d'une demande d'équipement](https://static-docs.nocobase.com/20261030-itam-lite-requests-new-request.webp)

2. **Cathy** ouvre **Inbox**, clique sur le message pour ouvrir la demande et clique sur **Approve**.

   ![Le gestionnaire d'actifs reçoit un message intégré à l'application pour une demande à approuver](https://static-docs.nocobase.com/20261030-itam-lite-requests-inbox-approval.webp)

3. **Ben** ouvre le message « is ready to issue » dans **Inbox**, clique sur **Issue** et choisit un ordinateur portable en stock.

   ![Le support IT choisit un équipement à remettre](https://static-docs.nocobase.com/20261030-itam-lite-requests-issue-device.webp)

4. Ouvrez **Devices** : l'ordinateur portable est désormais **En service** (**In use**) et attribué à Alice. Alice reçoit un message intégré indiquant que son équipement a été remis.

## 4. Ajuster les règles d'approbation

Un administrateur ouvre **System settings › Workflow management** et clique sur **Device requests** : le diagramme de processus s'affiche à gauche et les règles d'approbation à droite. Une fois les ordinateurs de bureau cochés et enregistrés, les nouvelles demandes d'ordinateurs de bureau passent à Pending approval ; les demandes déjà soumises ne sont pas affectées.

![Définition du workflow et règles d'approbation](https://static-docs.nocobase.com/20261030-itam-lite-requests-workflow-definition.webp)

L'onglet **Executions** affiche une entrée par demande, détaillant chaque étape parcourue, l'auteur de l'action et le statut d'envoi de chaque message intégré.

![Journal d'exécution d'une demande](https://static-docs.nocobase.com/20261030-itam-lite-requests-workflow-execution.webp)

**Terminé lorsque** : après l'approbation d'une demande d'ordinateur portable par un gestionnaire d'actifs puis sa remise par le support IT, l'équipement figure dans le registre avec le statut En service et attribué au demandeur ; une demande d'écran passe directement à Prêt pour remise ; Cathy, Ben et Alice reçoivent chacun le message intégré correspondant ; **Workflow management** affiche le diagramme de processus, les règles d'approbation et les exécutions.
