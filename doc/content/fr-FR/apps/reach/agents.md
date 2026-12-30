---
title: Gestion des agents
description: Voyez quel modèle ou agent fait chaque type de travail, connectez Claude Code ou Codex sur votre ordinateur, configurez les services de modèles et consultez l’utilisation.
---

NocoReach utilise deux sortes d’IA. Les modèles cloud se chargent de l’analyse quotidienne, des suggestions de modification et des conversations ; les agents locaux rédigent les articles, modifient le site et ouvrent des PR. **Équipe d’agents IA › Agent** indique qui fait chaque travail, s’il est disponible et que faire en cas de problème.

![La page Agent, avec le modèle de chaque type de travail et l’état des agents locaux](https://static-docs.nocobase.com/v3/apps/reach/en/agents.webp)

| Travail | Réalisé par | En quoi il consiste |
| --- | --- | --- |
| **Analyse quotidienne** | Un modèle cloud | Trouve des opportunités chaque jour et met en ordre les connaissances du projet chaque semaine |
| **Édition et suggestions** | Un modèle cloud, par défaut celui de l’analyse quotidienne | Réécrit le texte sélectionné, organise les nouvelles tâches, suggère des mots-clés et des concurrents |
| **Panneau de conversation** | Un modèle cloud, par défaut celui de l’analyse quotidienne | Répond aux questions |
| **Tâches** | Un agent local | Rédige des articles, prépare des réponses à la communauté, modifie le site et ouvre des PR |

<span id="local-agents"></span>
## Agents locaux

Un agent local utilise Claude Code ou Codex sur votre ordinateur ou votre serveur, et sa consommation est imputée au compte qui y est connecté. Activez un agent local et définissez-le comme agent par défaut du projet : il réalise alors toutes les tâches pour lesquelles aucun autre agent n’est choisi. Vous pouvez aussi changer d’agent dans les **Propriétés** d’une tâche.

Vous pouvez en activer plusieurs, par exemple un qui rédige avec Claude Code et un qui modifie le site avec Codex.

Lorsque des tâches échouent, la raison est affichée ici, comme un outil non connecté, un quota épuisé, un modèle indisponible ou un outil manquant ; consultez [Réessayer après un échec](execution-and-review.md#retry-after-a-failure).

<span id="runtimes"></span>
## Environnements d’exécution

Un environnement d’exécution est un ordinateur ou un serveur où le Runner est installé. Le Runner reçoit les tâches de NocoReach et appelle Claude Code ou Codex sur cette machine.

1. Installez Claude Code ou Codex sur l’ordinateur et connectez-vous. Pour modifier votre site, connectez-vous aussi à un compte GitHub autorisé à écrire dans le dépôt.
2. Sur la page **Agent**, cliquez sur **Ajouter un environnement d’exécution**, copiez la commande affichée et exécutez-la sur cet ordinateur.
3. Lorsque la page affiche **En ligne**, il est prêt.

L’ordinateur doit rester allumé et en ligne. Tant qu’il est hors ligne, les tâches attendent dans la file.

Un environnement d’exécution peut être partagé avec l’équipe ou réservé à son propriétaire. S’il est partagé, les tâches des autres membres utilisent aussi le compte connecté sur cet ordinateur. Pour les autres réglages, consultez [Runtimes](../../manual/foundation/runtimes.md).

<span id="model-services"></span>
## Services de modèles

Dans l’onglet **Services de modèles**, ajoutez un fournisseur, saisissez la clé API et activez les modèles voulus une fois le test réussi. Pour les fournisseurs pris en charge, consultez [Configurer les modèles d’IA](../../manual/foundation/models.md).

L’analyse quotidienne, l’édition et les suggestions, et le panneau de conversation peuvent chacun utiliser un modèle différent. L’analyse quotidienne traite beaucoup de contenu chaque jour, tandis que l’édition et les suggestions sont souvent sollicitées : choisissez chacun selon la qualité et le prix.

<span id="usage"></span>
## Utilisation

L’onglet **Utilisation** montre le nombre d’appels, les tokens et le coût par modèle et par agent. Saisissez les prix unitaires de chaque modèle pour obtenir une estimation des coûts.

Il ne s’agit que de l’utilisation de l’IA. Pour le coût des recherches de données, consultez [Sources de données](connections.md#costs-and-quotas) ; pour en savoir plus, consultez [Consommation et tarification](../../manual/foundation/usage.md).
