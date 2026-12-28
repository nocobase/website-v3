---
title: Plugins
metaDescription: Comprenez comment NocoBase fournit ses capacités intégrées et commerciales sous forme de plugins suivis dans le code source, comment les activer, mettre à jour et désactiver, et comment contrôler leur état dans System settings › Plugins.
---

Les capacités intégrées et les extensions commerciales de NocoBase (comme les Validations, la Base de connaissances, l'Impression de modèles, les Journaux d'audit ou le Multi-tenant) sont livrées sous forme de **plugins**. Contrairement aux systèmes de chargement dynamique à chaud, **les plugins NocoBase font partie intégrante du code source et des dépendances de votre application** : activer un plugin l'ajoute à `package.json` et enregistre statiquement ses points d'entrée client, serveur ou CLI afin que tout reste versionné sous Git, vérifié par le typage, testé et compilé.

## Activer, mettre à jour et désactiver des plugins

Au quotidien, vous n'avez pas besoin de mémoriser les noms de paquets ni les commandes CLI : décrivez simplement la capacité métier souhaitée à votre agent de code, qui vérifie et active le bon plugin pour vous. Pour exécuter les commandes manuellement depuis votre **répertoire source applicatif** :

- **Activer** : exécutez `pnpm nocobase plugin register <name>` (les prérequis manquants sont enregistrés dans l'ordre). Redémarrez `pnpm dev` en local, ou recompilez et redéployez pour la production.
- **Mettre à jour** : exécutez `pnpm nocobase plugin update <name>` ; les Skills embarquées se synchronisent automatiquement.
- **Désactiver ou supprimer** : exécutez `pnpm nocobase plugin unregister <name>` pour retirer l'enregistrement au runtime, ou `pnpm nocobase plugin remove <name>` pour supprimer également la dépendance et ses Skills.

Trois garde-fous protègent chaque opération sur les plugins :

- **Contrôle des dépendances** : si un autre plugin activé ou votre code métier importe encore le plugin, sa désactivation est bloquée avec la liste exacte des plugins ou fichiers à nettoyer d'abord.
- **Préservation des données historiques** : désactiver ou supprimer un plugin ne supprime jamais automatiquement les tables ou enregistrements existants en base de données.
- **Production en lecture seule** : les artefacts déployés n'incluent pas les fichiers sources. Modifiez toujours les plugins dans le dépôt source, validez votre commit et redéployez.

## Extensions et éjection partielle

Lorsqu'un plugin intégré doit être adapté à un besoin métier précis, progressez du plus léger au plus profond :

- **Points d'extension d'abord** : la plupart des adaptations (surcharges de libellés, champs supplémentaires, hooks de cycle de vie, fournisseurs personnalisés) passent par les options du plugin et les API de service sans impacter les futures mises à jour.
- **Éjection partielle du code source (`plugin eject`)** : pour personnaliser une seule page ou route d'un plugin (par exemple ajouter des colonnes propres à votre entreprise à l'écran Utilisateurs), n'éjectez que cette unité dans votre projet tandis que le reste du plugin continue d'être mis à jour normalement. Après une mise à jour, `pnpm nocobase plugin eject --status` liste les unités éjectées dont la version amont a évolué.
- **Plugins internes inter-projets** : packager des modules métier partagés (comme un moteur de contrats commun ou un connecteur ERP) sous forme de plugins internes permet à chaque projet de figer et de mettre à jour ses versions de façon indépendante.

## Consulter l'état dans System settings

Ouvrez **System settings › Plugins** (`/main/settings/plugins`) pour auditer chaque plugin activé, préinstallé ou mal configuré et copier des commandes prêtes à l'emploi d'enregistrement, de réparation, de mise à jour ou de désactivation (les plugins commerciaux affichent un badge **Professional** ou **Enterprise**, et les éléments nécessitant une intervention remontent en haut de liste) :

![System settings › Plugins affichant les statuts activé, préinstallé et à vérifier](https://static-docs.nocobase.com/v3/manual/foundation/plugins-overview-v2.webp)

| Statut | Signification |
| --- | --- |
| **Enabled** | Déclaré dans `dependencies` et tous les points d'entrée requis sont enregistrés |
| **Not enabled (preinstalled)** | Inclus dans `devDependencies` par le modèle pour une activation locale rapide, exclu des builds de production |
| **Needs attention** | Point d'entrée manquant (client, serveur ou CLI) ou dépendance requise absente ; ouvrez **Commands** pour lancer **Repair** ou demandez à votre agent de code de corriger le problème |

## Documentation associée

- Vérifier comment les Coding Agents réutilisent et personnalisent localement les capacités intégrées : [Réutiliser et personnaliser les capacités intégrées](../agent/built-in-capabilities.md)
- Mettre à niveau NocoBase ou passer à Professional et Enterprise : [Mise à niveau de version](../operations/upgrade.md)
- Référence développeur pour concevoir des plugins réutilisables et des unités éjectables : [Développer › Quand écrire un plugin](../../develop/plugins/start/when-to-write.md), [Personnalisation du code source](../../develop/plugins/delivery/source-customization.md)
