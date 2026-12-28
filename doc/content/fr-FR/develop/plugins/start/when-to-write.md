---
title: Quand écrire un plugin
metaDescription: "Déterminez quand extraire une fonctionnalité NocoBase 3 dans un plugin pour la réutiliser entre plusieurs applications ou modulariser une seule application, et comprenez le développement local de plugins dans le workspace d'une application."
---

Dans NocoBase 3, un plugin empaquette une fonctionnalité sous forme de module indépendant qu'une application adopte à la demande. Deux raisons principales justifient l'écriture d'un plugin : la **réutilisation du code** entre plusieurs applications et l'**organisation modulaire** au sein d'une même application. Une seule de ces deux raisons suffit à justifier un plugin.

## 1. Réutilisation du code

Lorsque plusieurs applications partagent une même capacité, extrayez la partie commune dans un plugin au lieu de copier du code d'un dépôt à l'autre.

Par exemple, si plusieurs applications métier s'intègrent au même fournisseur de SMS, encapsulez l'envoi des messages, la configuration du fournisseur et la gestion des erreurs dans un seul plugin. Chaque application décide quand déclencher les notifications (commandes, validations, alertes) tout en partageant une implémentation unique et maintenue.

Les corrections de bugs et les améliorations restent centralisées dans le plugin, et chaque application effectue ses mises à jour à son propre rythme. Les plugins exposent des contrats publics stables ; chaque application conserve la responsabilité de son câblage métier et de sa configuration.

Avant de construire un nouveau plugin, vérifiez si un plugin intégré ou communautaire couvre déjà la capacité souhaitée (voir [Build et publication](../delivery/build-and-publish.md)).

## 2. Organisation modulaire du code

Même dans le cadre d'une seule application, les plugins permettent de séparer proprement des domaines métier qui prennent de l'ampleur. Regrouper les pages, routes, services et migrations de base de données d'un même domaine au sein d'un paquet clarifie les frontières et facilite la responsabilité d'équipe ainsi que les montées de version.

Par exemple, une application gérant des commandes, des stocks et des rapports peut organiser chaque domaine sous `packages/` :

```text
my-app/
├── client/                        # Composition UI et points d'entrée de l'application
├── server/                        # Composition serveur et points d'entrée de l'application
├── packages/
│   ├── app-plugin-orders/         # Module des commandes
│   ├── app-plugin-inventory/      # Module des stocks
│   └── app-plugin-reports/        # Module des rapports
├── package.json
└── pnpm-workspace.yaml
```

Chaque plugin maintient sa propre implémentation, ses points d'entrée publics, sa configuration et ses tests, tandis que l'application décide quels plugins enregistrer et comment les composer. Lorsque des plugins collaborent (par exemple les rapports lisant des données de commandes), faites-les communiquer via des `ServiceToken` exportés ou des endpoints HTTP documentés plutôt qu'en important des fichiers sources privés.

## Développer des plugins dans une application

Commencez par créer et installer une application (voir [Créer et démarrer une application](../../../manual/start/create-and-start.md)). Les applications prennent en charge les workspaces pnpm nativement : les plugins locaux vivent sous `packages/`, se lient via `workspace:*`, et se développent, se testent et se compilent conjointement avec l'application, sans avoir besoin de cloner le dépôt du framework NocoBase.

**Un plugin local peut servir uniquement l'application courante sans jamais être publié sur npm.** Ne le publiez que lorsque plusieurs dépôts nécessitent une gestion de versions et une distribution indépendantes. Le périmètre d'un plugin correspond à sa fonctionnalité : il peut livrer une simple commande CLI ou des composants réutilisables, ou combiner des pages client, des API serveur, des tâches et des migrations de base de données.

## Choisir la bonne structure

Les plugins constituent un outil d'organisation parmi d'autres. Des pages et workflows simples propres à une application ont directement leur place dans l'application ; des fonctions utilitaires pures ou des types partagés fonctionnent très bien sous forme de modules classiques ou de paquets utilitaires partagés. Choisissez un plugin lorsque vous recherchez une capacité autonome et activable à la demande, dotée de frontières d'exécution claires ou destinée à être réutilisée entre plusieurs applications.

- Ensuite, suivez [Écrire votre premier plugin](first-plugin.md) pour générer le squelette d'un plugin et parcourir de bout en bout les routes API, les pages, les menus, les tests et l'enregistrement dans l'application.
- Une fois votre premier plugin en fonctionnement, consultez [Structure d'un plugin](plugin-structure.md) pour obtenir l'arborescence complète, la correspondance des capacités, les règles de dépendances et les frontières de build.
- Lorsque vous serez prêt à partager et versionner un plugin entre plusieurs applications, lisez [Build et publication](../delivery/build-and-publish.md).
