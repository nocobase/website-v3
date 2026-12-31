---
title: Délégation de validation
minimumEdition: professional
description: "Configurer les règles personnelles de délégation dans NocoBase 3 Pro pour rediriger les nouvelles demandes pendant vos absences et suivre, reprendre ou réaffecter les tâches déléguées."
---

Avant un déplacement ou un congé, vous pouvez confier à un collègue les validations qui arriveront pendant votre absence. La délégation repose sur deux entrées dans le centre de validation : **Delegation rules** en bas de la barre latérale permet de gérer vos règles, et **Delegated by me** liste les demandes déléguées à côté de chaque document.

## Règles de délégation

Ouvrez **Delegation rules** en bas de la barre latérale ; la vue comporte deux onglets :

- **My delegations** : cliquez sur **New delegation**, choisissez le délégataire ainsi que les dates de début et de fin (les deux jours sont inclus), puis enregistrez.
  - Seules les validations reçues pendant la période active sont redirigées vers le délégataire ; les tâches déjà assignées restent chez l'intervenant initial.
  - Les étapes qui interdisent la délégation restent assignées à l'intervenant initial, et un délégataire ne statue jamais sur sa propre demande.
  - La délégation ne s'applique que sur un seul niveau : les validations qu'un collègue vous a déléguées ne sont pas transférées à votre propre délégataire.
  - Vous pouvez modifier ou annuler une délégation qui n'a pas encore débuté. Pour une délégation déjà en cours, utilisez **Change end date** ou **End now**.
- **Delegated to me** : répertorie les délégations que d'autres utilisateurs vous ont attribuées. Les demandes déléguées apparaissent directement dans **Waiting for me**, accompagnées du nom de la personne pour laquelle vous intervenez, et le journal d'activité indique au nom de qui l'action a été effectuée.

![Panneau Nouvelle délégation : choix du délégataire, des dates et du fuseau horaire, avec aperçu de la période ci-dessous](https://static-docs.nocobase.com/v3/manual/foundation/approvals/delegation-new-20261225.webp)

## Déléguées par moi et rappel

Ouvrez **Delegated by me** dans la barre latérale du centre de validation pour suivre les demandes déléguées à côté de chaque document, sous les onglets **All**, **Needs assignee**, **Pending** et **Handled**. À la fin d'une délégation, les demandes que le délégataire n'a pas encore traitées ne vous reviennent pas automatiquement :

- **Vous les reprenez** : sélectionnez la demande dans **Delegated by me** et cliquez sur **Recall** dans l'en-tête pour la traiter vous-même.
- **Le délégataire les restitue** : le délégataire clique sur **Give back** sous **More** sur la carte de tâche.

Si le compte d'un délégataire est désactivé ou si le délégataire est lui-même le demandeur, la délégation ne s'applique pas et la demande apparaît dans **Needs assignee** avec un badge rouge. Ouvrez-la et cliquez sur **Choose an assignee** pour vous l'attribuer ou la confier à une autre personne.

![La liste à deux volets Delegated by me, avec les onglets All, Needs assignee, Pending et Handled, ainsi que le bouton Choose an assignee à droite](https://static-docs.nocobase.com/v3/manual/foundation/approvals/delegated-list-20261225.webp)
