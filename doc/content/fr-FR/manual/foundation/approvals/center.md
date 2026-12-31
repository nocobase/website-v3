---
title: Centre de validation
description: "Initier des validations, suivre l'avancement, retirer ou annuler des demandes, traiter des tâches, configurer la délégation, consulter les copies, ainsi qu'imprimer et exporter des demandes dans le centre de validation."
---

Cliquez sur **Approvals** dans le menu principal pour ouvrir le centre de validation. Chaque utilisateur connecté y a accès et ne voit que les demandes qui le concernent. Le centre de validation adopte un espace de travail à deux volets — une barre latérale, la liste des demandes et le document sélectionné juste à côté — qui vous permet de parcourir les éléments avec les touches `J` et `K`. Les badges du menu et de la barre latérale signalent les tâches en attente, les demandes renvoyées et les copies non lues.

| Liste | Contenu |
| --- | --- |
| Waiting for me | Demandes en attente de votre traitement (y compris les tâches qui vous ont été déléguées, accompagnées du nom du délégant) |
| Started by me | Demandes que vous avez soumises, vos brouillons, ainsi que les demandes renvoyées ou retirées dans l'onglet **Returned** |
| Handled by me | Demandes que vous avez déjà traitées |
| Copied to me | Demandes qui vous ont été transmises en copie |
| Delegated by me (Pro) | Demandes traitées par vos délégataires, réparties dans les onglets **Needs assignee**, **Pending** et **Handled** |

## Initier une validation

1. Cliquez sur **Start an approval**, puis recherchez le circuit de validation ou parcourez les catégories.
2. Remplissez le formulaire et vérifiez les étapes et intervenants affichés à côté.
3. Cliquez sur **Submit**.

![Le formulaire d'initiation, affichant à droite le circuit de validation attendu avec les étapes numérotées](https://static-docs.nocobase.com/v3/manual/foundation/approvals/start-form-20261225.webp)

Vous n'avez pas terminé ? Cliquez sur **Save draft** pour reprendre ou supprimer votre brouillon plus tard dans **Started by me › Drafts**. Lorsqu'un flux (tel qu'une étape manuelle de [Sous-flux](nodes.md#sous-flux)) crée un brouillon que vous devez compléter, celui-ci apparaît dans **Started by me › Drafts** avec l'étiquette **To submit**, un compteur rouge sur l'onglet et un lien vers la demande parente.

## Suivre l'avancement

Ouvrez la demande dans **Started by me**. La barre de progression indique l'étape en cours et la personne attendue, tandis que la section **Activity** consigne les commentaires et l'horodatage de chaque intervenant.

- **Relancer l'intervenant** (Pro) : cliquez sur **Remind**, au maximum une fois par heure par demande.
- **Corriger une demande renvoyée** : ouvrez-la dans l'onglet **Returned** de **Started by me**, effectuez vos modifications puis cliquez sur **Resubmit**. Le circuit redémarre depuis le début.
- **Avancement de la validation parallèle et des sous-flux** (Pro) : pour une [Validation parallèle](nodes.md#validation-parallèle), **Progress** et **Activity** regroupent chaque branche avec son statut, ses commentaires et son état de clôture anticipée ; pour un [Sous-flux](nodes.md#sous-flux), **Activity** affiche le statut de la validation enfant, les résultats retournés ainsi qu'un lien direct si vous disposez de l'accès pour l'ouvrir. Annuler, interrompre ou supprimer une demande enfant liée à un sous-flux explique d'abord les conséquences sur la demande parente.

Vous recevez une notification lorsque votre demande est approuvée, rejetée ou renvoyée pour correction.

![L'activité de la demande parente dans le centre de validation à deux volets : en attente sur l'étape de sous-flux Advance petty cash et affichant le statut de la demande Petty cash liée](https://static-docs.nocobase.com/v3/manual/foundation/approvals/center-subflow-activity-20261231.webp)

![Une demande renvoyée dans l'espace de travail à deux volets : sélectionnée sous Started by me › Returned, avec en haut l'auteur du renvoi et son commentaire](https://static-docs.nocobase.com/v3/manual/foundation/approvals/document-returned-20261225.webp)

<span id="withdraw-or-cancel"></span>
### Retirer ou annuler une demande

**Withdraw** (retirer) récupère une demande en cours afin de la modifier. **Cancel request** (annuler la demande) y met fin définitivement. Pour abandonner une demande en cours, retirez-la d'abord, puis annulez-la.

| | Withdraw (Retirer) | Cancel request (Annuler la demande) |
| --- | --- | --- |
| Quand l'utiliser | Pendant que la demande est en cours | Après un retrait ou un renvoi |
| Suite | Modifier et soumettre à nouveau | Terminée, ne peut plus être resoumise |
| Quota métier réservé | Toujours réservé | Libéré |

- Par défaut, vous ne pouvez retirer une demande qu'avant qu'une première personne ne l'ait traitée (un transfert ou l'ajout d'un signataire compte également comme un traitement). Si le retrait est impossible, survolez le bouton pour en connaître la raison.
- La dernière ligne concerne les validations qui réservent un quota (budget, solde de congés, etc.) dès la soumission ; le comportement exact dépend du paramétrage du circuit. Si vous ne comptez pas soumettre à nouveau la demande, annulez-la afin de libérer le quota.

![Une demande retirée par le demandeur sous Started by me › Returned : elle peut être modifiée et resoumise, ou annulée](https://static-docs.nocobase.com/v3/manual/foundation/approvals/document-withdrawn-20261225.webp)

## Traiter des tâches

1. Sélectionnez une demande dans **Waiting for me** et consultez son contenu sur le volet de droite.
2. Saisissez votre **Approval comment**.
3. Choisissez une action et confirmez ; la liste passe automatiquement à la tâche suivante, ou utilisez `J` et `K` pour naviguer entre les éléments.

![Une demande ouverte par le responsable dans le centre de validation à deux volets : liste Waiting for me à gauche, zone de commentaire et boutons Approve, Reject et Return à droite](https://static-docs.nocobase.com/v3/manual/foundation/approvals/document-handler-20261225.webp)

Lorsque vous détenez des tâches dans plusieurs branches parallèles — ou à la fois votre propre rôle et une tâche déléguée ou d'ajout de signataire — des onglets apparaissent en haut de la carte de tâche afin que vous puissiez passer de l'une à l'autre et soumettre chaque décision indépendamment.

![Tâches parallèles multibranches dans le centre de validation à deux volets : un même valideur détient les tâches Legal review et Finance review et bascule entre elles via les onglets de la carte de tâche](https://static-docs.nocobase.com/v3/manual/foundation/approvals/center-parallel-tasks-20261231.webp)

Les actions disponibles dépendent du type de nœud et des réglages du circuit :

**Actions d'un nœud de validation**

| Action | Effet | Commentaire |
| --- | --- | --- |
| Approve | Fait avancer la demande, ou attend les autres valideurs | Facultatif par défaut (configurable) |
| Reject | Met fin à la demande | Obligatoire par défaut (configurable ou désactivable) |
| Return | Renvoie la demande au demandeur, à l'étape précédente ou à une étape déjà traversée | Toujours obligatoire |

En cas de vote par ratio ou par nombre de voix, un rejet compte comme une voix contre et ne met pas immédiatement fin à la demande. L'application peut également proposer des [actions personnalisées](../../../develop/app/approvals/extensions.md#actions-de-validation-personnalisées), comme **Ask for feedback** dans la capture ci-dessous, qui permet de poser une question à un réviseur précédent.

**Action d'un nœud de traitement**

Un nœud de traitement sert à renseigner des informations ou à accomplir une opération plutôt qu'à voter pour approuver ou rejeter. Une fois les champs requis remplis, cliquez sur **Complete** (commentaire facultatif par défaut) pour faire passer la demande à l'étape suivante.

**Action générale**

**Comment** peut être utilisé à tout moment pour laisser un message (commentaire obligatoire) sans modifier le routage du circuit.

### Transférer et ajouter des signataires

<span class="edition-badge professional" title="Disponible dans les éditions Professional et Enterprise">Professional+</span>

Ces deux actions figurent sous **More** sur la carte de tâche (commentaire facultatif) :

- **Transfer** : confier le traitement de cette étape à une autre personne. Choisissez le destinataire et précisez le motif.
- **Add signer** : fonctionne selon l'un des deux modes configurés sur le nœud — soit **poursuivre vers l'avant** (le signataire ajouté approuve, rejette, renvoie ou termine l'étape exactement comme l'intervenant initial), soit **renvoyer pour décision** (le signataire ajouté soumet **Agree** ou **Disagree** — commentaire obligatoire en cas de désaccord — sans rejeter la demande, et l'intervenant initial prend la décision finale).

Lorsqu'un périmètre des personnes est configuré pour la validation ou l'étape, le sélecteur ne propose que les personnes autorisées dans ce périmètre.

![La carte de tâche Pro : le menu More regroupe Transfer et les autres actions de collaboration, tandis que l'action personnalisée Ask for feedback s'affiche dans la barre d'actions](https://static-docs.nocobase.com/v3/manual/foundation/approvals/task-more-menu-20261225.webp)

## Copies

Les demandes en copie sont purement informatives et n'appellent aucune décision de validation. Sélectionnez-les dans **Copied to me** pour les consulter ou les commenter. Cliquez sur **Mark as read** après lecture : la simple ouverture d'une demande ne la marque pas comme lue.

![La liste à deux volets Copied to me, répartissant les demandes dans les onglets All, Unread et Read](https://static-docs.nocobase.com/v3/manual/foundation/approvals/center-cc-20261225.webp)

## Délégation de validation

<span class="edition-badge professional" title="Disponible dans les éditions Professional et Enterprise">Professional+</span>

Avant un déplacement ou un congé, vous pouvez confier à un collègue les validations qui arriveront pendant votre absence. La délégation repose sur deux entrées dans le centre de validation : **Delegation rules** en bas de la barre latérale permet de gérer vos règles, et **Delegated by me** liste les demandes déléguées à côté de chaque document.

### Règles de délégation

Ouvrez **Delegation rules** en bas de la barre latérale ; la vue comporte deux onglets :

- **My delegations** : cliquez sur **New delegation**, choisissez le délégataire ainsi que les dates de début et de fin (les deux jours sont inclus), puis enregistrez.
  - Seules les validations reçues pendant la période active sont redirigées vers le délégataire ; les tâches déjà assignées restent chez l'intervenant initial.
  - Les étapes qui interdisent la délégation restent assignées à l'intervenant initial, et un délégataire ne statue jamais sur sa propre demande.
  - La délégation ne s'applique que sur un seul niveau : les validations qu'un collègue vous a déléguées ne sont pas transférées à votre propre délégataire.
  - Vous pouvez modifier ou annuler une délégation qui n'a pas encore débuté. Pour une délégation déjà en cours, utilisez **Change end date** ou **End now**.
- **Delegated to me** : répertorie les délégations que d'autres utilisateurs vous ont attribuées. Les demandes déléguées apparaissent directement dans **Waiting for me**, accompagnées du nom de la personne pour laquelle vous intervenez, et le journal d'activité indique au nom de qui l'action a été effectuée.

![Panneau Nouvelle délégation : choix du délégataire, des dates et du fuseau horaire, avec aperçu de la période ci-dessous](https://static-docs.nocobase.com/v3/manual/foundation/approvals/delegation-new-20261225.webp)

### Déléguées par moi et rappel

Ouvrez **Delegated by me** dans la barre latérale du centre de validation pour suivre les demandes déléguées à côté de chaque document, sous les onglets **All**, **Needs assignee**, **Pending** et **Handled**. À la fin d'une délégation, les demandes que le délégataire n'a pas encore traitées ne vous reviennent pas automatiquement :

- **Vous les reprenez** : sélectionnez la demande dans **Delegated by me** et cliquez sur **Recall** dans l'en-tête pour la traiter vous-même.
- **Le délégataire les restitue** : le délégataire clique sur **Give back** sous **More** sur la carte de tâche.

Si le compte d'un délégataire est désactivé ou si le délégataire est lui-même le demandeur, la délégation ne s'applique pas et la demande apparaît dans **Needs assignee** avec un badge rouge. Ouvrez-la et cliquez sur **Choose an assignee** pour vous l'attribuer ou la confier à une autre personne.

![La liste à deux volets Delegated by me, avec les onglets All, Needs assignee, Pending et Handled, ainsi que le bouton Choose an assignee à droite](https://static-docs.nocobase.com/v3/manual/foundation/approvals/delegated-list-20261225.webp)

## Impression et export

<span class="edition-badge professional" title="Disponible dans les éditions Professional et Enterprise">Professional+</span>

Ouvrez une demande soumise, cliquez sur **Print** dans l'en-tête et choisissez un modèle :

- **Standard document** : sélectionnez les éléments à imprimer, vérifiez l'aperçu puis cliquez sur **Print**. Pour enregistrer un PDF, choisissez « Enregistrer au format PDF » dans la boîte d'impression du navigateur.
- **Word template** : prévisualisez le rendu et cliquez sur **Download Word** pour obtenir un fichier `.docx` prérempli, puis imprimez-le depuis Word.

Le document standard propose deux présentations des résultats de validation : **Results of each step** n'affiche que la dernière soumission, tandis que **Full process** retrace chaque soumission, y compris les renvois et les transferts.

![Aperçu avant impression du document standard, avec les modèles et le contenu à gauche et la prévisualisation à droite](https://static-docs.nocobase.com/v3/manual/foundation/approvals/print-dialog-20261225.webp)

Pour exploiter l'historique des validations dans un tableur, cliquez sur **More actions › Export approval record (CSV)**.
