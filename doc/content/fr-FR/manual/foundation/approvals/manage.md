---
title: Gestion des validations
description: Configurer les permissions d'administration des validations, consulter toutes les demandes, débloquer les demandes en souffrance, interrompre des demandes, effectuer une passation de tâches et personnaliser les notifications par défaut de l'application.
---

Dans **System settings › Approvals**, les administrateurs de validation ont une vue d'ensemble sur tous les circuits et toutes les demandes de l'application et peuvent débloquer celles qui sont en attente. Si vous n'avez qu'à traiter vos propres demandes, le [centre de validation](center.md) suffit.

<span id="permissions"></span>
## Permissions

Dans l'onglet **System settings** de **System settings › Roles & permissions**, autorisez le rôle à accéder à la page **Approvals**, puis cochez ses permissions. Au moins l'une des deux permissions « View approval flows » ou « View all approvals » est requise pour ouvrir la gestion des validations.

| Action souhaitée | Permissions requises |
| --- | --- |
| Consulter les validations et versions | View approval flows |
| Modifier les flux, activer des versions et des validations | View approval flows, Manage approval flows |
| Choisir les intervenants de cet environnement | View approval flows, Configure approval participants |
| Supprimer des versions ou des validations | View approval flows, Delete approval flows |
| Consulter toutes les demandes | View all approvals |
| Débloquer des demandes, interrompre une demande | View all approvals, Manage approvals |
| Effectuer une passation de tâches (Pro) | View all approvals, Hand over tasks |

- La modification des intervenants de la version active requiert également « Manage approval flows ».
- « Manage approval flows » équivaut à un droit d'administrateur système : réservez-la strictement aux administrateurs système.

## Consulter toutes les demandes

Ouvrez l'onglet **Items** pour parcourir les demandes par statut. Vous pouvez filtrer par circuit de validation ou rechercher par numéro, titre ou demandeur. Triez par **Waiting longest** pour repérer en priorité les demandes les plus anciennes.

Cliquez sur une ligne pour ouvrir la demande et consulter son contenu ainsi que les commentaires de chaque étape.

![L'onglet Items de la gestion des validations, listant l'ensemble des demandes par statut avec leur étape en cours](https://static-docs.nocobase.com/v3/manual/foundation/approvals/admin-items-20261225.webp)

## Débloquer des demandes en souffrance

### Réaffecter en tant qu'administrateur

<span class="edition-badge professional" title="Disponible dans les éditions Professional et Enterprise">Professional+</span>

Lorsqu'un intervenant est indisponible, ouvrez la demande, cliquez sur **Reassign** dans l'en-tête, puis choisissez la tâche et le nouvel intervenant.

- **Distinct du transfert par un intervenant** : la boîte de dialogue et le journal d'activité l'enregistrent comme une réaffectation administrateur ; si personne n'est encore intervenu sur la demande, la réaffectation n'empêche pas le demandeur de la retirer.
- **Respect du périmètre des personnes** : seules les personnes autorisées par le périmètre de la validation ou de l'étape peuvent être sélectionnées ; si le destinataire possède déjà une tâche ouverte à la même étape, la boîte de dialogue avertit que chaque tâche devra être traitée séparément.

### Assigner un intervenant

Les deux éditions réagissent différemment lorsqu'un poste d'intervenant est vacant :

- **Pro** : par défaut, la demande reste en pause à cette étape et apparaît dans **Needs an assignee**. Ouvrez-la et cliquez sur **Assign**.
- **Community** : la soumission ou le traitement échoue avec un message d'erreur. Ajoutez un intervenant, puis réessayez.

Ajoutez ensuite des membres au rôle concerné ou ajustez l'intervenant de l'étape afin d'éviter que le blocage ne se reproduise.

### Relancer une synchronisation externe

<span class="edition-badge professional" title="Disponible dans les éditions Professional et Enterprise">Professional+</span>

Si l'envoi d'un résultat de validation vers un système externe échoue encore après plusieurs tentatives, le journal d'activité affiche « External sync failed ». Le résultat de la validation lui-même n'est pas affecté.

Une fois le système externe rétabli par son équipe technique, cliquez sur **Retry external sync** dans la demande et vérifiez que le journal affiche « External sync complete ». Si le bouton n'apparaît pas, le message est configuré comme pouvant être ignoré et aucune action n'est nécessaire.

## Interrompre une demande

Ouvrez une demande en cours ou en attente de révision, cliquez sur **More actions › Terminate** et saisissez un motif. La demande prend fin immédiatement, le demandeur est notifié et le motif est conservé dans le journal d'activité.

<span id="task-handover"></span>
## Passation de tâches

<span class="edition-badge professional" title="Disponible dans les éditions Professional et Enterprise">Professional+</span>

Lorsqu'un collaborateur quitte l'entreprise ou change de fonctions, transférez ses tâches en attente à une autre personne :

1. Ouvrez **Task handover** dans l'onglet **Tools**.
2. Sélectionnez la personne qui cède ses tâches et celle qui les reprend. Pour ne transférer que certains circuits de validation, cochez-les.
3. Vérifiez les tâches affichées dans l'aperçu, puis confirmez.
4. Chaque lot transfère jusqu'à 200 tâches. S'il en reste, répétez la confirmation jusqu'à épuisement.

![Passation de tâches : après avoir sélectionné le cédant et le repreneur, les tâches à transférer et tout avertissement de délégation active s'affichent en aperçu](https://static-docs.nocobase.com/v3/manual/foundation/approvals/approvals-delegate-20261225.webp)

Points d'attention :

- Seules les tâches non encore traitées sont transférées. Les demandes en copie restent chez la personne d'origine.
- Si la personne qui cède ses tâches a une délégation active, la page vous en avertit. Cette délégation n'est ni transférée ni clôturée automatiquement : gérez-la séparément.
- Les demandes futures continueront de résoudre les intervenants par rôle ; pensez donc à mettre à jour les rôles du collaborateur sortant.
- Si le repreneur est en dehors du périmètre des personnes d'une étape ou dispose déjà d'une tâche dans la même étape, l'aperçu répertorie ces tâches à part comme ignorées avec le motif correspondant, tandis que les tâches éligibles peuvent tout de même être transférées.

<span id="default-notifications"></span>
## Notifications par défaut

Les éditions Community et Pro utilisent toutes deux les notifications par défaut de l'application, modifiables par langue dans le groupe **Approvals** de **System settings › Notifications › Notification templates**. Les modifications prennent effet immédiatement pour tous les envois ultérieurs, y compris pour les demandes en cours ; le bouton **Restore built-in text** rétablit le texte d'origine.

- **Canaux** : notifications dans l'application, e-mail et web push par défaut ; les copies n'envoient pas d'e-mail par défaut.
- **Surcharges par flux et par nœud (Pro)** : surchargez les modèles par défaut [par flux ou par nœud](designer.md#surcharges-de-notifications) dans le concepteur, les réglages de nœud prévalant sur ceux du flux.

### Événements de notification intégrés

| Notification (clé d'événement) | Moment d'envoi | Destinataires | Surcharge par nœud (Pro) |
| --- | --- | --- | --- |
| New task (`todo`) | Une tâche devient traitable, y compris signataire séquentiel suivant, transfert ou assignation | Intervenant de la tâche | Approbation, Traitement |
| Reminder (`urge`, Pro) | Une relance est enregistrée | Intervenant relancé | Approbation, Traitement |
| Missing assignee (`unassigned`, Pro) | Aucun intervenant trouvé et le flux transmet aux administrateurs | Administrateurs de validation | Approbation, Traitement |
| Copy (`cc`) | Un nœud de copie diffuse les copies | Destinataires en copie | Copie |
| Approved (`approved`) | Demande approuvée | Demandeur | — |
| Rejected (`rejected`) | Demande rejetée | Demandeur | — |
| Returned for changes (`returned`) | Demande renvoyée au demandeur pour correction | Demandeur | — |
| Terminated (`terminated`) | Demande interrompue par un administrateur | Demandeur | — |

- Les retraits et annulations initiés par le demandeur n'envoient aucune notification de résultat.
- Pour ajouter des événements de notification personnalisés (tels que des rappels d'échéance ou des notifications d'actions personnalisées), consultez [Référence développeur › Enregistrer des événements de notification personnalisés](reference/extensions.md#événements-de-notification-personnalisés).

### Variables de modèle et visibilité des champs

Les titres et corps de notification acceptent des variables dynamiques :

- **Métadonnées de la demande et de l'étape** : `{{document.title}}`, `{{approval.name}}`, `{{node.name}}`, `{{action.comment}}`, `{{document.url}}` et `{{actor.nickname}}`.
- **Champs du formulaire** : `{{values.<field>}}`, restreints aux champs visibles par le destinataire à cette étape ; les champs masqués au destinataire n'apparaissent jamais dans la notification.
- **Localisation et clés de traduction** : chaque destinataire reçoit le modèle dans sa langue préférée (enregistrée séparément pour chaque langue) ; conservez les clés de traduction existantes lors du renommage ou du déplacement de nœuds afin que les surcharges de nœud restent rattachées.
