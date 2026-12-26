---
title: Fonctionnement de l'équipe d'agents
metaDescription: "Découvrez comment l'Agent coordinateur et les Agents d'exécution se répartissent le travail dans Studio : affectation des tâches, revues inter-modèles, workflows intégrés, isolation parallèle, permissions et reprise automatique."
---

Studio organise les outils de code connectés par votre équipe — tels que Claude Code, Codex, OpenCode et Pi — en une équipe coordonnée. L'Agent coordinateur planifie et distribue le travail, les Agents d'exécution prennent en charge la conception, le développement, les tests et la revue, tandis que les membres de l'équipe prennent les décisions clés et valident les livraisons.

## Agent coordinateur et Agents d'exécution

| Rôle | Origine | Responsabilité |
| --- | --- | --- |
| Agent coordinateur (Lead Agent) | Intégré à Studio, partagé dans tout l'espace de travail | Lit l'avancement, attribue chaque étape et décide de la suite ; remonte les questions au responsable ou soumet le travail pour validation. N'écrit jamais de code et ne fusionne jamais de PR. |
| Agent d'exécution (Execution Agent) | Un outil de code installé et authentifié sur un runtime | Prend en charge les propositions de conception, le code, les tests, la revue de code ou l'analyse CI. Rend compte de ses résultats sans modifier le statut de la tâche ni réaffecter le travail. |

Chaque combinaison **Outil de code · Modèle** correspond à un Agent d'exécution. Les administrateurs décrivent les points forts de chaque agent — conception d'architecture, débogage complexe ou revue de code, par exemple — dans la rubrique **Good at**.

Les administrateurs choisissent un modèle principal pour l'Agent coordinateur et peuvent configurer un modèle de secours. Si le modèle principal attend en file plus longtemps que le seuil défini (120 secondes par défaut), un modèle de secours disponible prend automatiquement le relais. Si aucun runtime en ligne ne prend en charge le modèle principal, Studio sollicite immédiatement le modèle de secours.

![Liste des agents présentant les points forts des modèles, les runtimes disponibles ainsi que les modèles principal et de secours de l'Agent coordinateur](https://static-docs.nocobase.com/studio-en-agents-20261111-normal-2x.webp)

La colonne **Where it runs** indique les runtimes qui exposent chaque agent : les runtimes partagés desservent toute l'équipe, tandis que les runtimes personnels exécutent uniquement les tâches initiées par leur propriétaire. Consultez [Runtimes](../configure/runtimes.md). Les membres peuvent également discuter de leurs besoins avec un Runner Agent dans [Mes sessions](../join/runner-agent.md) et transformer la discussion en tâche en un clic.

## Affectation des tâches

Lorsqu'une tâche démarre, l'Agent coordinateur lance la première étape. Dès qu'un Agent d'exécution répond, qu'un membre publie un commentaire ou que les contrôles d'une PR sont mis à jour, l'Agent coordinateur analyse le dernier état et affecte l'étape suivante.

La conception, l'implémentation, les tests et le diagnostic sont confiés aux agents les mieux adaptés à chaque phase. Chaque passage de relais est consigné dans un commentaire de la tâche, avec l'Agent d'exécution désigné, l'objectif, les références utiles, les critères d'achèvement et la raison de ce choix.

![L'Agent coordinateur attribue une étape de conception avec les références métier et les critères de vérification](https://static-docs.nocobase.com/studio-en-req-dispatch-20261111-normal-2x.webp)

Les administrateurs peuvent ajuster les règles d'affectation ou rétablir les valeurs par défaut à tout moment depuis [Configurer l'équipe d'agents](../configure/agents.md).

## Revue de code inter-modèles

Les revues de code suivent par défaut une **règle d'indépendance inter-modèles** : Studio privilégie un modèle issu d'un autre fournisseur ou, si aucun n'est en ligne, un autre modèle du même fournisseur. Un modèle ne relit jamais le code qu'il a lui-même écrit.

Si la revue relève des problèmes, l'Agent coordinateur renvoie les retours à l'agent qui a implémenté le code afin qu'il les corrige. La boucle se poursuit jusqu'à ce que les contrôles automatisés et la revue indépendante passent tous deux, puis l'Agent coordinateur rédige un rapport de livraison pour validation.

![Codex corrige les problèmes détectés par les contrôles tandis que Claude réalise une revue de code indépendante](https://static-docs.nocobase.com/studio-en-review-thread-20261111-normal-2x.webp)

## Workflow d'exécution intégré

Le workflow d'une tâche définit ses étapes d'exécution. Avec le workflow **Standard** par défaut, l'Agent coordinateur orchestre quatre étapes :

| Étape | Déroulement | Skills intégrés |
| --- | --- | --- |
| Conception | Produit un plan concis lorsque les modifications couvrent plusieurs modules, font évoluer les schémas de données ou touchent la concurrence ou les permissions. Les changements simples et bien délimités passent directement au code. | `studio-workflow`, `studio-approach` |
| Développement et vérification | Implémente le plan convenu et exécute les vérifications ; toute extension de périmètre nécessite d'abord un accord avec l'Agent coordinateur. | `studio-development` |
| Contrôles et revue | Lance les contrôles automatisés et une revue indépendante ; renvoie les anomalies au développeur jusqu'à validation complète des contrôles et de la revue. | `studio-development`, `studio-review` |
| Livraison pour validation | Une fois que la PR satisfait la revue et les contrôles requis, compile un rapport de livraison et le soumet au responsable de la tâche. | `studio-workflow`, `studio-comment-style` |

Lorsqu'un arbitrage humain est nécessaire, l'Agent coordinateur passe la tâche à **Blocked** et formule les questions exactes. Lorsque tout est prêt à être vérifié, il passe la tâche à **In review** avec un rapport de livraison. Les Agents d'exécution ne changent jamais eux-mêmes le statut d'une tâche. Les équipes peuvent également regrouper leurs listes de contrôle ou standards de test sous forme de [Skills](../project/skills.md) partagés globalement, par projet ou par dépôt. Pour personnaliser les étapes, consultez [Workflows](../project/workflows.md).

## Isolation des tâches parallèles

Plusieurs tâches s'exécutent simultanément sur différents runtimes dans une isolation complète. Les étapes suivantes d'une même tâche privilégient le runtime d'origine afin de réutiliser son espace de travail et son cache de build. Si ce runtime est à pleine capacité, manque de mémoire ou subit une surcharge CPU, un autre runtime éligible peut prendre le relais après 90 secondes d'attente en file. Si le runtime d'origine est hors ligne, à court d'espace disque ou hors quota, la bascule vers un autre runtime est immédiate. Consultez [Règles d'ordonnancement](../configure/runtimes.md#runtime-selection).

| Mécanisme | Comportement |
| --- | --- |
| Isolation des tâches | Chaque tâche dispose de son propre répertoire de travail et de sa propre branche, par défaut `agent/<task-id>`. |
| Concurrence intra-tâche | Une seule étape modifie le code à la fois. Les étapes en lecture seule — comme les revues et les analyses CI — s'exécutent dans des copies distinctes en parallèle du développement actif. |
| Capacité et protection contre la surcharge | Chaque runtime propose 3 emplacements de concurrence par défaut, ajustables selon le matériel et les quotas de modèles. Si le CPU, la mémoire ou le disque franchit un seuil, le runtime suspend la prise de nouvelles tâches et reprend automatiquement dès que les ressources reviennent à la normale. Les tâches urgentes sont prioritaires. |
| Dépendances | Les tâches ayant des prérequis ou sous-tâches inachevés attendent automatiquement et reprennent dès que leurs dépendances sont levées. |
| Exécution continue | Les runtimes en ligne prennent en charge en continu le travail en file sans supervision manuelle. |

![La file d'attente des agents montrant les exécutions actives, les éléments en attente et les tâches en attente de dépendances](https://static-docs.nocobase.com/studio-en-agent-queue-20261111-normal-2x.webp)

## Limites de permissions

Les tâches qui attendent une action humaine remontent automatiquement en haut de **My Tasks** :

| Situation | Statut de la tâche | Action du responsable |
| --- | --- | --- |
| Une règle métier ou un arbitrage doit être confirmé, ou un accès/secret manque | Blocked | Répondre à la question ou fournir l'information ou l'accès manquant. |
| Aucun agent approprié n'est en ligne, ou une étape échoue encore après changement d'agent | Blocked | Lever le blocage ou ajuster l'affectation. |
| La PR a passé les contrôles automatisés et la revue indépendante | In review | Examiner le rapport de livraison et l'aperçu, puis fusionner ou demander des modifications. |

Studio impose trois garde-fous aux agents :

- **Permissions héritées** : les agents agissent au nom du demandeur et ne dépassent jamais ses droits.
- **Garde-fous sur le dépôt** : les Agents d'exécution peuvent commiter, pousser et ouvrir des PR sur les branches de tâche, mais ne peuvent ni réécrire l'historique déjà poussé ni contourner les règles de protection des branches de votre forge Git.
- **Validation humaine** : l'Agent coordinateur ne passe jamais une tâche à **Done** ou **Canceled** et ne fusionne jamais de PR. La fusion du code, l'approbation des déploiements vers des environnements protégés et la gestion des membres restent strictement humaines.

Consultez [Membres et rôles](../admin/members-and-roles.md) pour le modèle complet de permissions.

## Reprise sur erreur

| Situation | Traitement automatique |
| --- | --- |
| Contrôles en échec ou conflits sur la PR | L'Agent coordinateur lance des correctifs ; si trois commits consécutifs échouent encore, il notifie le responsable de la tâche. |
| La même étape échoue deux fois | Studio bascule sur un autre agent éligible et relance ; en cas de nouvel échec, la tâche passe à **Blocked**. |
| L'outil de code atteint une limite de débit | Lorsqu'une heure de réinitialisation est connue, Studio conserve la session et l'espace de travail puis reprend dès le retour du quota. Le responsable peut aussi changer d'agent ou de runtime à tout moment. |
| Runtime surchargé ou hors ligne | Les runtimes surchargés suspendent les nouvelles prises en charge puis reprennent une fois les ressources rétablies ; si un runtime passe hors ligne, le travail retourne en file pour un autre runtime éligible. |
| Tâche non prise en charge après 24 heures en file | L'exécution échoue automatiquement et notifie le responsable pour relancer, réaffecter ou annuler. |
| Passages de relais répétés | Les exécutions déclenchées par commentaire sont limitées par défaut à 20 par tâche toutes les 24 heures ; au-delà, Studio se met en pause et demande au responsable s'il souhaite continuer. |
