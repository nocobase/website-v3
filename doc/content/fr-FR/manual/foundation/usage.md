---
title: Consommation et tarification
metaDescription: "Suivez la consommation d'IA de toute votre équipe sur les Chat Agents, les agents de code et les appels de modèles en arrière-plan/base de connaissances dans NocoBase 3 : analyses multidimensionnelles, exports CSV/JSON, tarification dynamique multidevise et règles d'abonnement forfaitaire."
---

**Consommation et tarification** (**Usage and pricing**) est le registre unifié de consommation d'IA pour votre équipe. Que l'usage provienne des **Chat Agents** adossés aux [Services de modèles](models.md), des **agents de code** adossés aux [Runtimes](runtimes.md), ou encore de l'indexation de la base de connaissances et de l'inférence en arrière-plan, chaque exécution enregistre automatiquement ses tours, jetons (tokens), taux de cache, durée et coût estimé pour faciliter le pilotage budgétaire et le rapprochement financier.

- **Registre d'équipe** : **System settings › AI › Usage** (`/main/settings/usage`, avec les onglets **Usage** et **Prices**)
- **Consommation personnelle** : les membres ordinaires n'ont besoin d'aucun droit d'administration — ils consultent directement leur consommation sur 30 jours sous **Personal settings › Agent** (`/main/me/agent`).

![Tableau de bord System settings › AI › Usage affichant les filtres par période et dimensions, les indicateurs de coût estimé et de taux de cache, la courbe d'évolution quotidienne et la ventilation par agent](https://static-docs.nocobase.com/v3/manual/foundation/agents/usage-dashboard.webp)

## Analyses multidimensionnelles et exports

Dans l'onglet **Usage**, les administrateurs analysent la consommation de l'équipe sous des angles à la fois opérationnels et financiers :

- **Périodes flexibles et 8 dimensions de regroupement** : affiche par défaut les 30 derniers jours (jusqu'à 366 jours en plage personnalisée), filtrable par **type d'agent, agent spécifique, appelant et groupe métier**, et regroupable par **Agent, Caller, Group, Subject, Date, Model, Source ou Agent type**.
- **URL partageables et exports** : les filtres actifs se synchronisent dans l'URL de la page pour les mettre en favori ou les partager avec l'équipe finance, et les rapports s'exportent proprement en **CSV** ou **JSON**.
- **Tableau séparé « Other model use »** : les appels hors agents — tels que les embeddings et le reranking de la base de connaissances ou l'inférence métier en arrière-plan — apparaissent dans une section dédiée sous le résumé principal afin que l'indexation ne brouille jamais les coûts de conversation des agents.

## Tarification dynamique et forfaits d'abonnement

Passez sur l'onglet **Prices** pour maintenir les tarifs par million de jetons (entrée, sortie et jetons en cache) :

- **Recalcul historique en direct** : prend en charge les principales devises (`USD`, `CNY`, `EUR`, `GBP`, `JPY`, `KRW`, `HKD`, `SGD`). Les coûts sont calculés à la lecture plutôt que figés à l'écriture : mettre à jour un tarif recalcule immédiatement les rapports sur toutes les périodes.
- **Isolé par source + modèle** : un même identifiant de modèle est tarifé indépendamment par fournisseur ou outil de code, sans interférence. La suppression d'un ancien service de modèle conserve néanmoins son historique d'utilisation et ses règles tarifaires pour l'audit.
- **Option abonnement `0 $` pour agents de code et jokers** : pour les abonnements forfaitaires d'outils de code (comme les licences Claude Code ou Codex), activez **Subscription (no cost)** sur cet outil afin d'afficher `0 $` tout en conservant toute la télémétrie des exécutions et des jetons. Les outils de code acceptent également les identifiants de modèle exacts ainsi que les jokers `*` (par exemple `claude-sonnet-4*`).

## Permissions et confidentialité

- **Découplé des clés fournisseurs** : **Usage** dispose de ses propres permissions de consultation et de gestion des tarifs, permettant aux équipes finance ou aux responsables de département de suivre les coûts sans accéder aux [Services de modèles](models.md) ni aux clés API.
- **Indicateurs sans exposer les conversations privées** : le tableau de bord d'équipe agrège la consommation et les coûts sans jamais divulguer les titres ni le contenu des conversations privées des autres membres.
- **Modifications exclusivement humaines (`humanOnly`)** : modifier les règles tarifaires ou les options d'abonnement exige une session navigateur interactive et ne peut pas être effectué via des clés API.

## Documentation associée

- Découvrir les assistants en ligne mesurés ici : [Agents métier](business-agents.md)
- Gérer les fournisseurs de modèles alimentant les Chat Agents et la Base de connaissances : [Services de modèles](models.md)
- Gérer les runtimes d'agents de code et la mise en pause automatique par quota : [Runtimes](runtimes.md)
- Comprendre ce qui déclenche les appels d'embedding et de rerank en arrière-plan : [Base de connaissances](knowledge.md)
