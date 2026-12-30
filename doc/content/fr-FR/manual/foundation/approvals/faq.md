---
title: FAQ
description: Questions fréquentes des demandeurs, des intervenants et des administrateurs de validation, et démarches à suivre.
---

## Demandeurs et intervenants

### Une validation n'apparaît pas dans Start an approval

Le circuit de validation n'est pas encore activé, ou vous ne faites pas partie du périmètre autorisé à initier cette demande. Contactez un administrateur de validation.

### Un brouillon indique que la validation a été mise à jour

Le circuit utilise désormais une nouvelle version. Complétez les nouveaux champs demandés ; les anciennes données mentionnées dans le message ne seront pas soumises.

### Si un enregistrement métier lié change ensuite, les demandes passées changent-elles aussi ?

Non. Au moment de la soumission, la demande enregistre un instantané de l'enregistrement sélectionné, et c'est cet instantané que consultent les intervenants. Toute modification ultérieure de l'enregistrement métier n'altère pas les demandes déjà soumises.

### Pourquoi ne puis-je pas retirer une demande ?

Soit le circuit n'autorise pas le retrait, soit une personne a déjà traité la demande (un transfert ou l'ajout d'un signataire compte également). Survolez le bouton pour en connaître la raison. Pour le détail des règles, consultez [Retirer ou annuler une demande](center.md#withdraw-or-cancel).

### Le bouton de relance (Remind) est indisponible

Les relances font partie de l'édition Pro. Une demande ne peut être relancée qu'une fois par heure, et jamais une fois qu'elle est terminée.

### Un message indique que la demande a été modifiée

Une autre personne a déjà traité la tâche avant vous. Actualisez la page et réessayez ; le commentaire que vous avez saisi est conservé.

### Pourquoi une autre personne a-t-elle traité une demande qui m'était assignée ?

Vous avez peut-être mis en place une délégation, ou un administrateur a transféré cette étape ou effectué une passation de vos tâches en attente. Le journal d'activité de la demande indique l'action exacte.

### Un modèle d'impression de l'entreprise n'apparaît pas

La demande n'est peut-être pas dans un statut autorisé par le modèle, ou vous ne faites pas partie des personnes autorisées à l'imprimer. Demandez à un administrateur de validation de vérifier les [paramètres d'impression](designer.md#basic-information) dans le concepteur.

## Administrateurs de validation

### Approvals n'apparaît pas dans System settings

Votre rôle doit disposer à la fois de l'accès à la page **Approvals** et d'au moins une permission de consultation. Voir [Permissions](manage.md#permissions).

### Le bouton New approval est absent en édition Community

En édition Community, un [Agent local](design-with-agent.md#local-orchestration-and-review) crée et modifie les validations dans le dépôt de l'application. Pour les concevoir directement dans l'interface, [installez Pro](quickstart.md#install-pro-optional).

### Les départements et supérieurs n'apparaissent pas lors du choix des intervenants

Ces options sont fournies par l'édition Pro et nécessitent également le plugin départements. Voir [Règles d'affectation des intervenants](designer.md#handler-rules).

### Une table n'apparaît pas lors de l'importation de champs

Demandez à un développeur d'enregistrer la table et vérifiez que vous disposez bien d'un droit de lecture dessus. Les tables système telles que les utilisateurs et les fichiers ne peuvent pas être importées.

### Pourquoi ne puis-je pas modifier cette version ?

Elle a déjà reçu au moins une demande : toute modification doit donc être apportée dans une nouvelle version. Voir [États d'une version](versions.md#version-states).

### J'ai déployé ou importé une nouvelle version. Pourquoi les nouvelles demandes suivent-elles toujours l'ancienne ?

Lorsqu'une nouvelle version arrive dans un environnement, un utilisateur humain doit toujours l'activer explicitement. Trois actions remplissent chacune un rôle distinct :

- **Déployer le code / importer un paquet de validation** : crée uniquement une version candidate sans toucher à la version active. L'importation de paquet requiert Pro.
- **Use this version** : un administrateur bascule la version active ; les demandes soumises à partir de ce moment la suivent.
- **Activer la validation (Enable)** : autorise les utilisateurs à initier des demandes, mais ne change pas de version.

Vérifiez la version candidate puis cliquez sur **Use this version**. Voir [Basculer et revenir en arrière](versions.md#switch-and-roll-back).

### Comment vérifier quelles données métier une version lit ou écrit avant de l'activer ?

La boîte de confirmation Pro récapitule les accès aux données ajoutés ou supprimés. Si un élément est représenté par un astérisque, demandez à un développeur quelles données exactes il recouvre.

### Après une passation de tâches, l'ancienne personne reçoit encore de nouvelles validations

Une [passation de tâches](manage.md#task-handover) ne déplace que les tâches déjà créées. Mettez également à jour les rôles de la personne et, si un flux la nomme directement, [remplacez-la](designer.md#replace-a-person) dans le flux.
