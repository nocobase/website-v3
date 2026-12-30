---
title: "Rôles et permissions"
description: "Les rôles intégrés de NocoCRM, ce que chaque rôle peut consulter et faire, et comment un administrateur attribue et ajuste les rôles."
---

Ce qu'un utilisateur peut consulter et faire dans NocoCRM dépend de ses rôles. Une même personne peut cumuler plusieurs rôles, dont les permissions s'additionnent.

## Rôles intégrés

| Rôle | Fiches | Capacités commerciales |
| --- | --- | --- |
| **Salesperson** | Consulte toutes les fiches, crée des fiches et modifie les fiches dont il est responsable. Peut supprimer uniquement ses propres brouillons de validation et ses demandes retirées. | **Send WhatsApp messages** |
| **Sales manager** | Consulte et modifie toutes les fiches. Supprime les fiches qu'il a créées. | **Assign records to others**, **Decide approvals**, **Export records**, **Send WhatsApp messages** |
| **System administrator** | Accès complet, y compris à l'ensemble des paramètres. | Toutes |

**Records** recouvre la consultation, la création, la modification et la suppression des leads, opportunités, entreprises, contacts, tâches et validations ; **Sales capabilities** regroupe les opérations accordées indépendamment des fiches.

Les deux rôles commerciaux peuvent ouvrir toutes les pages du CRM, la messagerie et WhatsApp, mais pas **System settings**. Un utilisateur sans rôle commercial peut se connecter, mais ne voit aucune donnée du CRM.

Quel que soit le rôle, l'analyse de l'Approval review Agent n'est affichée qu'aux valideurs destinataires de la demande, et la préparation de tâche uniquement au responsable et aux participants de la tâche.

<span id="add-members-and-assign-roles"></span>
## Ajouter des membres et attribuer des rôles

1. Ouvrez **System settings › Users** et sélectionnez **New user**, ou sélectionnez **Invite users** pour envoyer un lien d'invitation valable 7 jours.
2. Choisissez les rôles de la personne dans le formulaire utilisateur.

Les utilisateurs ne peuvent pas s'inscrire eux-mêmes. Une personne qui reste responsable de fiches CRM, en a créé ou doit en valider ne peut pas être supprimée : désactivez plutôt son compte.

![La page Users affichant l'équipe de démonstration et ses rôles](https://static-docs.nocobase.com/v3/apps/crm/users.webp)

## Modifier les permissions d'un rôle

Ouvrez **System settings › Roles & permissions** et sélectionnez un rôle. **Page access** définit les pages qu'il peut ouvrir. **Business operations** définit les actions autorisées sur **Leads**, **Opportunities**, **Companies**, **Contacts**, **Tasks** et **Approvals** : **View**, **Create**, **Edit** et **Delete**. **View**, **Edit** et **Delete** peuvent chacun être réglés sur **All Records**, **Records I Own** ou **Records I Created**. **Sales capabilities**, situé au même endroit, regroupe les quatre capacités listées dans le tableau ci-dessus.

Les modifications prennent effet immédiatement.

![La page Roles & permissions avec le rôle Salesperson sélectionné](https://static-docs.nocobase.com/v3/apps/crm/roles.webp)

**Permission check** indique ce qu'une personne peut faire et pourquoi.

Les rôles commerciaux ne sont créés qu'une seule fois, lors de l'installation de NocoCRM. Vous pouvez les modifier ou les supprimer ; un rôle supprimé n'est pas recréé automatiquement.

## Responsables et valideurs

- Le responsable d'une nouvelle fiche est la personne qui l'a créée. Pour désigner quelqu'un d'autre comme responsable, vous devez disposer de la capacité **Assign records to others**, et le responsable doit être un utilisateur commercial actif.
- Toute personne disposant du rôle **Sales manager** est valideur, et n'importe lequel d'entre eux peut trancher ; consultez [Qui peut valider](approvals.md#who-can-approve). Un administrateur qui ne possède pas le rôle **Sales manager** n'est pas sollicité.
