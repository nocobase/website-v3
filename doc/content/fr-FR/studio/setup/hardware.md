---
title: Dimensionnement matériel et capacité
metaDescription: Dimensionner le CPU, la RAM et le disque du serveur Studio et des hôtes Runner pour un essai local ou un déploiement d'équipe multi-hôtes, y compris les sessions concurrentes et les applications d'aperçu.
---

Un dimensionnement adapté du CPU, de la mémoire et du disque pour votre serveur Studio et vos hôtes Runner évite que les builds parallèles ne saturent les ressources, que les sessions concurrentes n'atteignent les limites mémoire ou que les applications d'aperçu ne s'arrêtent brusquement. La charge de Studio se concentre sur deux types de traitements : le développement et les builds en parallèle sur les hôtes Runner, et l'hébergement des applications d'aperçu et de test sur le serveur Studio.

## Dimensionnement pour un essai local

L'[essai local rapide](quick-try.md) exécute Studio, PostgreSQL, un serveur Git local (Gitea) et un Runner personnel sur une même machine.

- **Point de départ recommandé** : réglez **Max concurrency** du Runner sur **2** et réservez au moins **8 Go** de RAM disponible pour les sessions concurrentes.
- **Marge système** : prévoyez de la mémoire supplémentaire au-delà de ces sessions pour le système d'exploitation, les conteneurs Docker et les applications d'aperçu que vous ouvrez.
- **Mesurer avant d'augmenter** : exécutez une tâche de développement représentative et ouvrez son aperçu avant d'augmenter la concurrence, en contrôlant d'abord la mémoire libre restante et la charge CPU.

## Déploiement d'équipe multi-hôtes

Pour un usage d'équipe en production, déployez le serveur Studio et les hôtes Runner sur des machines distinctes ou des VM isolées afin que les compilations et les tests ne dégradent jamais la réactivité de la plateforme :

| Rôle de l'hôte | CPU de départ recommandé | RAM de départ recommandée | Disque de départ recommandé |
| --- | --- | --- | --- |
| Serveur Studio | 4 vCPU | 16 Go | 100 Go+ |
| Hôte Runner (chacun) | 16 vCPU | 32 Go | 200 Go+ |

### Dimensionnement du serveur Studio

Studio assure l'interface web, l'orchestration des tâches, le stockage des artefacts de build et l'hébergement des applications d'aperçu :

- **Mémoire** : réservez suffisamment de capacité pour le pic simultané d'applications d'aperçu et de test actives. Si PostgreSQL tourne sur le même hôte, prévoyez un budget mémoire distinct pour le cache de la base de données.
- **Disque** : tenez compte des artefacts de build conservés, des répertoires de travail des aperçus, des pièces jointes téléversées et des journaux. À mesure que l'équipe grandit, déportez les pièces jointes et les artefacts vers un stockage objet — voir [Stockage des fichiers et artefacts](../reference/storage.md).

<span id="runner-hardware-and-concurrent-sessions"></span>

### Planification de la concurrence des Runners

Les Runners exécutent les outils de code, installent les dépendances, compilent les projets et lancent les tests automatisés : ils absorbent l'essentiel de la charge de calcul :

- **Configuration de départ et ratio mémoire** : démarrez chaque hôte Runner partagé avec **16 vCPU, 32 Go de RAM et un SSD de 200 Go+**, en comptant **4 Go de RAM par session concurrente** tout en conservant 3 à 6 Go libres pour le système d'exploitation et les services système.
- **Disque et réutilisation des caches** : les builds parallèles entre projets partagent un cache de dépôts Git nus et un `.pnpm-store` par liens physiques, tandis que le nettoyage planifié intégré purge les artefacts expirés. Un SSD de 200 à 300 Go couvre une exploitation d'équipe soutenue. Les Runners prennent également en charge la [mise en pause automatique en cas de surcharge](../configure/runtimes.md#resource-overload) selon des seuils CPU, mémoire et disque.
- **Optimisation au niveau du système** : sur les runners Linux partagés de production, configurez les garde-fous mémoire cgroup, `OOMPolicy=continue`, ZRAM et les limites de threads — voir [Optimisation des runtimes](../configure/runtime-tuning.md).

## Surcoût des applications d'aperçu et de test

Lorsque vous hébergez des aperçus de PR ou des environnements de test sur le serveur Studio, ajoutez la mémoire d'exécution applicative à votre socle de base :

- **Applications d'aperçu de PR** : prévoyez **environ 500 Mo de RAM par aperçu actif** (la consommation réelle dépend des modules de l'application et du volume de données). Huit aperçus simultanés consomment à eux seuls près de 4 Go de RAM.
- **Aperçus arrêtés et espace disque** : l'arrêt d'un aperçu inactif libère immédiatement la mémoire du processus, tandis que les artefacts de build conservés et les fichiers de travail restent sur le disque.
- **Environnements de test** : si le même serveur héberge les environnements de test de vos projets, prévoyez une marge distincte pour le pic mémoire lors des campagnes de test. Vous pouvez ajuster les limites de concurrence et les délais d'inactivité — ou déplacer les applications de test dans des conteneurs Docker dédiés — dans [Environnements hébergés](../admin/environments.md).
