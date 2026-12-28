---
title: Tâches planifiées
metaDescription: Découvrez ce qu'offrent les tâches planifiées de NocoBase — traitements métier récurrents, protection contre le chevauchement, historique d'exécution assaini, relances manuelles et planification Redis multi-instances — ainsi que leur suivi dans System settings.
---

**Tâches planifiées** (**Scheduled jobs**) exécute de façon fiable vos traitements métier et opérations de maintenance récurrents — rapprochement quotidien des commandes, détection des retards, synchronisations ERP/finance périodiques et tâches intégrées de nettoyage. Les tâches sont déclarées dans le code par les plugins ou par votre agent de code, avec protection intégrée contre les chevauchements, historique assaini, relances manuelles et planification multi-instances, le tout piloté depuis une console d'administration centralisée.

- **Administration** : **System settings › Schedules** (`/main/settings/automation/schedules`)

## Capacités clés et garde-fous par défaut

- **Synchronisation automatique sans bruit** : les tâches métier et de maintenance système visibles par l'administration se synchronisent automatiquement au démarrage, tandis que les tâches internes de polling infra-minute restent masquées.
- **Lecture seule par défaut** : les tâches intégrées de nettoyage et de maintenance ne peuvent pas être mises en pause ni déclenchées par erreur. Les contrôles n'apparaissent que lorsqu'une tâche métier l'autorise explicitement et que l'administrateur possède la permission **Manage** :
  - **Activer / désactiver** : la mise en pause persiste après redémarrage ou redéploiement sans interrompre une exécution déjà en cours ;
  - **Run now** : déclenche immédiatement une exécution manuelle consignée dans les [Journaux d'audit](audit-logs.md), sans décaler le calendrier ni consommer les limites d'exécution.
- **Protection contre les chevauchements et clusters multi-instances** : par défaut, le cycle suivant est **ignoré si l'exécution précédente est encore active**. Le développement local utilise le backend `memory` ; les clusters multi-nœuds basculent sur un backend Redis partagé afin que chaque cycle ne s'exécute que sur une seule instance (veillez à garder les écritures externes et la facturation idempotentes dans votre code métier).

## Supervision et historique d'exécution

Inspectez les tâches métier et de maintenance système, leurs déclencheurs, leurs prochaines échéances et leurs derniers résultats sous **Tasks** (les échecs remontent en tête de liste) :

![System settings › Schedules affichant les tâches métier et de maintenance, les déclencheurs, les prochaines exécutions et les statuts](https://static-docs.nocobase.com/v3/manual/foundation/schedules-tasks-v2.webp)

Passez sur **Run history** pour filtrer les exécutions toutes tâches confondues par statut (**Succeeded / Failed / Skipped / Interrupted / Queued / Running**), source de déclenchement et période, consulter des synthèses JSON assainies (masquant automatiquement les clés telles que `password`, `token`, `secret`, `key`) et lancer **Rerun** sur une exécution échouée ou interrompue autorisée tout en conservant l'entrée d'origine pour l'audit :

![Onglet Run history de Schedules listant l'heure planifiée, la tâche, la source, le statut, la durée et les détails](https://static-docs.nocobase.com/v3/manual/foundation/schedules-runs-v2.webp)

Sous **Runtime configuration**, contrôlez le backend du planificateur, la santé des files métier actives (compteurs en attente, actives, différées et en échec pour les validations, notifications, messagerie et audit) et ajustez en ligne la rétention de l'historique (par défaut **90 jours** et **1 000 exécutions par tâche**, en conservant prioritairement les échecs et interruptions).

## Files d'attente, courtier de messages et verrous

Aux côtés des tâches planifiées récurrentes, NocoBase fournit trois briques complémentaires d'exécution en arrière-plan sur le même socle (câblées dans le code par votre agent de code selon les besoins) :

- **Files de tâches persistantes (`Queue`)** : exécutent des charges asynchrones à la demande (imports massifs, exports, génération de rapports) avec délais, priorités, réessais automatiques et persistance au redémarrage ; les clusters basculent sur une file Redis partagée.
- **Courtier de messages transactionnel (`Message Broker` / RabbitMQ)** : garantit la livraison fiable d'événements inter-modules et d'intégrations externes avec les patrons Outbox / Inbox intégrés (publication uniquement après commit en base et déduplication à la réception). L'édition Enterprise inclut l'intégration RabbitMQ avec confirmations éditeur, reconnexion automatique et files de lettres mortes (dead-letter queues).
- **Verrous de concurrence et limitation de débit (`Concurrency`)** : verrous distribués nommés avec renouvellement automatique (évitant les doubles prélèvements ou conditions de concurrence) et limites de débit à l'échelle du cluster adossées à un Redis partagé.

## Permissions d'administration

Dans [Rôles et permissions](roles-and-permissions.md), Schedules distingue l'accès à la page des droits `scheduler.schedules` **View** et **Manage** (pause, exécution immédiate, relance, rétention — sensible), toutes les actions de gestion étant tracées dans les [Journaux d'audit](audit-logs.md).

## Demander à votre agent de code d'ajouter une tâche planifiée

```prompt
Ajoute une tâche planifiée quotidienne de rapprochement des commandes à 2 h 00 (Asia/Shanghai) :
Compare les commandes payées de la veille aux reçus de paiement, signale les écarts et renvoie un décompte récapitulatif.
Affiche-la comme tâche métier sous Schedules, autorise les administrateurs à la mettre en pause et à l'exécuter manuellement, ignore les exécutions qui se chevauchent, garantis qu'une relance le même jour ne duplique jamais les enregistrements d'écart, et envoie une notification in-app aux administrateurs finance en cas d'échec.
```

## Documentation associée

- Attribuer les permissions des tâches planifiées : [Rôles et permissions](roles-and-permissions.md)
- Auditer les actions sur les tâches planifiées : [Journaux d'audit](audit-logs.md)
- Configuration Redis multi-instances et cluster : [Vue d'ensemble du déploiement en cluster](../operations/cluster/overview.md), [Configuration de l'application](../operations/configuration.md)
- Références développeur : [Développer › Planificateur](../../develop/app/server/scheduler.md), [Tâches en arrière-plan](../../develop/app/server/jobs.md)
