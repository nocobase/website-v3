---
title: Suivre l'avancement
metaDescription: Comprenez les statuts des tâches, inspectez la fiche tâche, l'historique des exécutions et la spécification active, ajoutez des précisions en commentaire et gérez les blocages, échecs d'exécution et transferts.
---

Dès qu'une tâche est lancée, sa page de détail indique quel agent travaille sur quel runtime, quelle est la prochaine étape planifiée par l'Agent coordinateur et à quel moment votre intervention est attendue. Vous pouvez préciser des règles, répondre aux questions bloquantes ou intervenir en cas d'échec d'exécution. Lorsque la livraison est prête, passez à [Valider et fusionner](accept.md).

## Statuts des tâches

Studio utilise six statuts de tâche fixes que les projets ne peuvent ni ajouter, ni supprimer, ni renommer :

<div class="states" aria-label="De Backlog à In Progress, aller-retour entre In Progress et In Review, puis Done"><span class="st-pill"><span class="si backlog"></span>Backlog</span><span class="arrow">→</span><span class="st-pill"><span class="si progress"></span>In Progress</span><span class="arrow">⇄</span><span class="st-pill"><span class="si review"></span>In Review</span><span class="arrow">→</span><span class="st-pill"><span class="si done"></span>Done</span></div>
<div class="states" aria-label="Aller-retour entre In Progress et Blocked ; les tâches non terminées peuvent passer à Canceled"><span class="st-pill"><span class="si progress"></span>In Progress</span><span class="arrow">⇄</span><span class="st-pill"><span class="si blocked"></span>Blocked</span><span class="arrow">·</span><span>Tâche non terminée</span><span class="arrow">→</span><span class="st-pill"><span class="si cancel"></span>Canceled</span></div>

| Statut | Signification |
| --- | --- |
| Backlog | Pas encore démarrée ; ne s'exécute pas automatiquement |
| In Progress | L'équipe d'agents travaille activement sur la tâche |
| Blocked | En attente d'une information, d'une décision métier ou d'une condition externe |
| In Review | Livraison soumise, en attente de réception par le responsable |
| Done | Validée, ou toutes les PR liées sont fusionnées |
| Canceled | Abandonnée |

Les membres disposant du droit d'édition sur les tâches peuvent modifier les statuts manuellement. L'Agent coordinateur ne fait évoluer les tâches qu'entre **In Progress**, **Blocked** et **In Review**, et les Agents d'exécution ne modifient jamais les statuts. Une tâche en **Backlog** doit être démarrée explicitement avant que l'Agent coordinateur ne la prenne en charge — mentionner un agent avec `@` dans un commentaire ne remplace pas le démarrage de la tâche. Une fois la tâche à **Done** ou **Canceled**, le responsable peut toujours [la rouvrir](accept.md#reopen) via un commentaire.

## Détails de la tâche

![Le résumé de la tâche indique qui travaille en ce moment et quelle est l'étape suivante](https://static-docs.nocobase.com/v3/studio/task-detail-en-20261225.webp)

| Section | Contenu affiché |
| --- | --- |
| Now | État d'exécution en direct : agent actif, runtime ou motif d'attente actuel |
| Next | Prochaine étape planifiée par l'Agent coordinateur |
| Needs you | Questions, confirmations, échecs d'exécution ou demandes de réception avec boutons d'action |
| Delivery report | Périmètre des modifications, résultats des vérifications et critères d'acceptation |
| Properties | Responsable, exécutant, priorité, libellés, workflow et dates |

**Description** consigne les exigences de la tâche, **Code & previews** regroupe les PR liées, les résultats des contrôles et les liens d'aperçu, et **Activity** affiche par défaut les conversations (basculez sur **All** pour voir l'ensemble des événements système). Si la tâche comporte des sous-tâches, vous suivez le statut de chacune directement depuis la page de détail. Pour la progression à l'échelle du projet, consultez [Gérer les projets](../project/settings.md#project-overview).

## Historique des exécutions

Ouvrez l'onglet **Runs** pour inspecter chaque exécution d'agent — statut, durée, transcription — ainsi que la consommation de tokens et le coût estimé synthétisés par modèle en haut de page :

![Inspecter l'agent, le statut, la durée et la transcription de chaque exécution](https://static-docs.nocobase.com/v3/studio/task-runs-en-20261225.webp)

Lorsque les exigences évoluent au fil des échanges, l'Agent coordinateur consolide les dernières règles confirmées dans **Current spec**, consultable dans **Runs** et vérifiable au moment de la réception.

| Action | Rôle |
| --- | --- |
| View transcript | Lire le détail des étapes d'exécution et les sorties produites |
| View full prompt | Examiner le contexte exact transmis à l'agent |
| Stop | Demander l'arrêt de l'exécution en cours (les modifications de code déjà écrites ne sont pas annulées automatiquement) |
| Retry | Lancer une nouvelle exécution liée automatiquement à l'enregistrement précédent |

En cas de tentatives automatiques successives, ouvrez l'enregistrement d'exécution pour consulter la durée, le résultat et la cause d'échec de chaque tentative ; la durée totale couvre l'ensemble des essais. Pour les dépenses et la consommation de modèles à l'échelle de l'équipe, consultez [Usage](../project/usage.md).

## Commentaires et notes

- **Comment** : ajoutez des précisions, répondez aux questions ou mentionnez (`@`) un agent spécifique. Les commentaires réveillent l'agent mentionné ainsi que l'exécutant de la tâche.
- **Note** : consignez du contexte interne à l'équipe sans réveiller aucun agent.
- **Reply** : poursuivez une discussion en fil sous un commentaire précis pour préserver le contexte.
- **Ask Agent** : cliquer sur **Ask Agent** en haut à droite ouvre une session privée préchargée avec le contexte de la tâche — pratique pour investiguer seul un blocage ou mesurer l'impact d'un changement. Publiez ensuite vos conclusions en commentaire sur la tâche lorsque vous souhaitez les partager avec l'équipe.

```prompt
Après la suspension d'un fournisseur, les commandes existantes doivent rester consultables et permettre la réception de marchandises. Bloque uniquement la création de nouvelles commandes. Merci d'ajuster en conséquence.
```

Toute modification des exigences influe sur la planification et l'implémentation en aval. Si vous souhaitez uniquement discuter des options sans modifier de code pour le moment, précisez-le clairement dans votre commentaire.

<span id="answer-blocking-questions"></span>

## Répondre aux questions bloquantes

Lorsqu'un agent a besoin d'un arbitrage métier ou d'une dépendance externe, la tâche apparaît sous **My Tasks › Waiting for you** avec une carte **Needs you** formulant la question exacte :

1. Lisez la carte **Needs you** ; cliquez sur **View latest Lead Agent note** si vous souhaitez davantage de contexte.
2. Cliquez sur **Reply** et fournissez votre décision métier ou les informations manquantes dans le fil.
3. Dès l'envoi, l'Agent coordinateur reprend automatiquement le développement en s'appuyant sur votre réponse.

![Une tâche bloquée affiche clairement la question métier en attente de réponse du responsable](https://static-docs.nocobase.com/studio-en-req-blocked-20261111-normal-2x.webp)

```prompt
Toutes les commandes passées auprès de fournisseurs de niveau C nécessitent l'approbation du responsable achats, quel que soit le montant. Les autres fournisseurs continuent de suivre le seuil de montant.
```

En cas d'hésitation entre plusieurs options, demandez d'abord à l'agent d'en présenter les alternatives et leurs compromis.

> [!WARNING] Ne collez jamais de secrets ni d'identifiants dans les commentaires
> Lorsqu'une tâche a besoin de clés API, de mots de passe de base de données ou d'autres valeurs sensibles, transmettez-les via les **Agent run variables** du projet ou la configuration d'environnement — jamais dans les commentaires ni dans les notes. Voir [Gérer les projets](../project/settings.md).

<span id="run-failures"></span>

## Gérer les échecs d'exécution

**Échecs d'exécution** : ouvrez **Runs** pour examiner la cause exacte de l'échec (erreur réseau temporaire, quota de modèle épuisé ou runtime hors ligne, par exemple). Une fois les tentatives automatiques épuisées, la carte de décision en haut propose de relancer, de réaffecter ou d'arrêter les tentatives. Rétablissez toute dépendance externe ou tout runtime hors ligne avant de relancer ; lorsque c'est possible, l'Agent coordinateur tente aussi de réaffecter l'étape en échec à un autre agent adapté.

**Plafond d'exécutions déclenchées par commentaire** : par défaut, chaque tâche autorise jusqu'à 20 exécutions d'agent déclenchées par des commentaires sur une fenêtre de 24 heures (les administrateurs peuvent ajuster cette limite dans [Agents](../configure/agents.md)). Une fois ce plafond atteint, Studio suspend les déclenchements automatiques et avertit le responsable. Vérifiez si l'agent tourne en boucle sur le même correctif ; lorsque vous êtes prêt à poursuivre, relancez depuis la page de la tâche ou publiez une nouvelle consigne concrète.

## Transferts et arrêt d'exécutions

**Transfert de responsabilité** : lorsqu'une tâche vous est transférée, l'exécution des agents se met automatiquement en pause jusqu'à votre réponse :

- **Accept** : vous devenez le responsable actuel et poursuivez les réponses aux questions ou la réception.
- **Decline** : la tâche retourne au responsable précédent (si ce compte est désactivé, vous conservez la responsabilité et la tâche reste en pause).

**Demandes sur runtime personnel** : lorsqu'un collègue déclenche sur votre tâche un travail qui sollicite votre runtime personnel, Studio vous demande d'abord confirmation. L'exécution n'entre sur votre machine que si vous acceptez ; un refus annule l'exécution. Consultez [Runtimes](../configure/runtimes.md) pour la visibilité et la portée des runtimes personnels.

**Arrêter une exécution active** : cliquer sur **Stop** dans **Runs** interrompt l'exécution en cours. Examinez d'abord le travail déjà réalisé et les modifications partielles éventuelles, puis publiez un commentaire indiquant à l'agent comment poursuivre.
