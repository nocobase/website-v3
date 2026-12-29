---
title: Confier une demande à l'équipe d'agents
metaDescription: "En prenant la demande d'inventaire des équipements comme exemple, suivez le cycle complet d'une tâche dans Studio : formulation, démarrage, affectation, réponses aux questions, contrôles et revue, réception et fusion."
deprecated: true
---

Le gestionnaire d'actifs formule un nouveau besoin : les équipements sont inventoriés une fois par trimestre, ce qui oblige aujourd'hui à exporter une feuille de calcul et à pointer les lignes à la main, avec un risque élevé d'oubli. Cette page confie la demande à l'équipe d'agents et la suit de sa formulation jusqu'à sa fusion.

Dans Studio, une demande prend la forme d'une tâche (issue). Seuls deux statuts requièrent une décision humaine : **Blocked** (vous répondez) et **In review** (vous réceptionnez). L'Agent coordinateur fait progresser la tâche sur toutes les autres étapes. Pour connaître la signification de chaque statut, consultez [Statuts des tâches et permissions](../studio/admin/members-and-roles.md).

![Le tableau des tâches : une colonne par statut](https://static-docs.nocobase.com/20261028201236304.png)

## 1. Formuler la demande et la transformer en tâche

Dans **My sessions**, démarrez une [conversation Runner Agent](../studio/join/runner-agent.md), choisissez un agent disponible et sélectionnez `itam-lite` comme projet avant d'envoyer votre premier message :

```prompt
Le gestionnaire d'actifs réalise un inventaire des équipements chaque trimestre. Voici ce que je souhaite :
- Le gestionnaire d'actifs lance un inventaire et choisit quels équipements il couvre.
- Le support IT vérifie chaque équipement : est-il présent, son emplacement est-il exact, son utilisateur attribué est-il exact ? Si ce n'est pas le cas, il consigne la situation réellement constatée.
- À la clôture de l'inventaire, le système produit un bilan : nombre d'équipements vérifiés, nombre d'équipements conformes et liste détaillée de chaque écart constaté.
Pose-moi des questions sur tout ce qui manque de précision avant de créer la tâche.
```

L'agent pose quelques questions. Vous tranchez : le périmètre est sélectionné par emplacement, les demandes d'équipement ne sont pas restreintes pendant un inventaire et les employés ne peuvent pas voir les inventaires. L'agent reporte ces règles dans la description et les scénarios d'acceptation, puis crée `ITAM-12 Device stocktake`.

<!-- TODO screenshot (English interface, browser width 1440): discussing the device stocktake in My sessions; after the agent asks and you answer, the session lists the created ITAM-12 issue and the Start button -->

**Terminé lorsque** : le projet `itam-lite` comporte une tâche « Device stocktake » dont la description contient les règles que vous avez tranchées ainsi que les scénarios d'acceptation.

## 2. Démarrer

Cliquez sur **Start** dans la session. La tâche passe à **In progress**. L'Agent coordinateur charge d'abord un agent de rédiger le plan (deux nouvelles tables pour les inventaires et les lignes d'inventaire, deux statuts et les permissions pour deux rôles), puis confie le développement à un autre agent sur la branche `agent/ITAM-12`, avec écriture des tests, captures d'écran et ouverture d'une PR.

Les encarts **Now** et **Up next** en haut de la page de la tâche indiquent qui travaille actuellement et quelle étape suit, tandis que **Activity** retrace chaque passage de relais. Pour ajouter des exigences, publiez un commentaire sur la tâche. Consultez [Suivre l'avancement](../studio/use/follow-progress.md).

<!-- TODO screenshot (English interface, browser width 1440): the top of the ITAM-12 issue page, with Now showing the developing agent at work and Up next saying that after development it goes to another vendor for review -->

**Terminé lorsque** : la tâche est à **In progress** et son exécutant est l'Agent coordinateur.

## 3. Répondre aux questions

Pendant la rédaction du plan, l'agent rencontre une question métier qui appelle une décision humaine : lorsqu'un inventaire révèle un écart, le registre des équipements doit-il être mis à jour automatiquement ? La tâche passe à **Blocked** et porte la mention **Needs your reply** dans **My issues**.

![Une tâche bloquée : la carte Needs you indique ce que vous devez décider](https://static-docs.nocobase.com/20261028203035957.png)

Ouvrez la tâche et cliquez sur **Reply** :

```text
Ne mets pas le registre à jour automatiquement. À la fin de l'inventaire, liste les écarts, et le gestionnaire d'actifs les confirme un par un. Seuls les écarts confirmés mettent à jour le registre.
```

Consultez [Répondre aux questions des agents](../studio/use/follow-progress.md).

**Terminé lorsque** : la tâche est revenue à **In progress**.

## 4. Contrôles et revue

Une fois la PR ouverte, la CI s'exécute d'abord, puis un agent reposant sur un modèle d'un autre fournisseur procède à la revue. L'agent de développement corrige les éventuels problèmes et la PR est relue à nouveau. Ce n'est qu'une fois l'ensemble validé qu'elle vous est soumise. Consultez [Contrôles et revue](../studio/use/accept.md).

## 5. Valider et fusionner

La tâche passe à **In review** et porte la mention **Needs your acceptance** dans **My issues**. Lisez le rapport de livraison et les captures d'écran, puis ouvrez l'aperçu depuis la page de la tâche et testez la fonctionnalité avec le compte administrateur initial : en tant que gestionnaire d'actifs, lancez un inventaire par emplacement ; passez au rôle support IT et vérifiez quelques équipements en saisissant volontairement un emplacement erroné pour l'un d'eux ; clôturez l'inventaire et vérifiez que le bilan liste bien cet écart et que le registre n'a pas été modifié. Consultez [Valider une tâche](../studio/use/accept.md).

![Le rapport de livraison et les captures d'écran joints par l'agent de développement](https://static-docs.nocobase.com/20261028203712314.png)

![L'aperçu de la PR : la page de la tâche affiche le nom d'utilisateur et le mot de passe du premier administrateur](https://static-docs.nocobase.com/20261028204209835.png)

Si le comportement correspond à vos attentes, cliquez sur **Merge**. Sinon, cliquez sur **Send back for changes** et précisez ce qui doit être corrigé.

![Une tâche en revue : le bouton Merge sur la carte Needs you](https://static-docs.nocobase.com/20261028201509073.png)

Pour les tâches qui vous importent particulièrement, cliquez sur l'étoile en haut à droite pour les suivre : elles apparaîtront tout en haut de **My issues**.

![Suivre une tâche](https://static-docs.nocobase.com/20261029152227386.png)

**Terminé lorsque** : la tâche est à **Done** et l'inventaire des équipements est fusionné dans la branche par défaut d'`itam-lite`.
