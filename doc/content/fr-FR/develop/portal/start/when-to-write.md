---
title: Quand créer un portail
metaDescription: "Comprenez ce qu'est un portail NocoBase 3 Enterprise, comment il se compare aux pages d'espace de travail, aux plugins, au Multi-app et au Multi-tenant, et comment la documentation des portails s'articule avec les guides de plugins."
---

Dans NocoBase 3 Enterprise, un **portail** est un paquet appartenant à l'application (`packages/app-portal-<name>/`) bâti sur des plugins Client (`defineClientPlugin`) et Serveur (`defineServerPlugin`) standards, et administré par le plugin Enterprise `@nocobase/app-plugin-multi-portal`. Créez un portail lorsqu'une même application dessert plusieurs lignes métier ayant chacune besoin de leur propre identité visuelle, mise en page et navigation, tout en continuant de partager un seul annuaire d'utilisateurs, un même runtime et une cadence de release commune.

## Qu'est-ce qu'un portail

Un portail n'introduit pas un runtime de plugin séparé. Puisque `app-portal-*` partage l'intégralité du contrat de paquet de plugin avec `app-plugin-*` (Serveur, Client, Base de données, CLI, Configuration, i18n, ainsi que les Skills de portail et `plugin eject` en option), un portail superpose des contrats Multi-portal aux capacités standards des plugins :

- **Identité visuelle et cadre d'espace de travail dédiés** : chaque portail possède son propre `client/layout.tsx` (construit sur `PortalLayout`), son logo et son arborescence de navigation. `definePortalRoutes` le monte sous `/portals/<key>` sans la barre latérale par défaut de l'application hôte, tout en gardant configurables les actions d'en-tête partagées et le menu du compte.
- **Préfixe d'API métier dédié** : les routes serveur déclarées avec `definePortalApiRoutes` répondent sous `/api/portals/<key>`, derrière le dispatcher Multi-portal qui vérifie l'authentification de session, l'état d'installation et l'interrupteur principal du portail avant de transmettre les requêtes.
- **Interrupteur principal et surface d'autorisation dédiée** : l'enregistrement d'un portail sur `portalCenterServiceToken` enregistre automatiquement sa surface d'autorisation `portalSurface(portalId)`. Les éditeurs de rôles et de clés API exposent au même endroit l'interrupteur principal du portail `portalAccess(portalId)`, l'accès aux pages et les opérations métier.
- **Gestion du cycle de vie dans l'application** : les portails se compilent et se déploient avec l'application hôte, démarrent non installés par défaut, et sont installés, activés, désactivés ou désinstallés par les administrateurs dans **Settings › Portals** (la désinstallation préserve les données métier et l'historique des migrations).

## Comparaison des portails avec les autres options

Avant d'isoler une fonctionnalité dans un portail, comparez les cinq modèles d'organisation proposés par NocoBase 3 :

| Dimension | Pages d'espace de travail de l'application | Plugins réutilisables | Multi-portal (Enterprise) | Multi-app | Multi-tenant |
| --- | --- | --- | --- | --- | --- |
| Unité de propriété | Pages et routes dans le code source de l'application hôte | `packages/app-plugin-*` ou paquet npm publié | Paquet `packages/app-portal-*` appartenant à l'application | Applications déployées indépendamment reliées par une Main app | Une instance applicative dédiée par client |
| Marque et mise en page | Partage la mise en page et la navigation principale de l'application | S'intègre aux menus hôtes ou aux emplacements de composants | Logo, page d'accueil et cadre de navigation indépendants par portail | Frontend, domaine et marque distincts par application | Domaine, marque et instance dédiés par locataire |
| Runtime et base de données | Processus unique et connexions de base de données de l'application | S'exécute dans le processus de l'application hôte | Partage le processus, la configuration et les connexions de base de données configurées de l'application hôte | Processus, configuration et base de données distincts par application | Base de données, fichiers et runtime physiquement isolés par locataire |
| Permissions et cycle de vie | Accès aux pages et opérations métier de l'application | Activé via `plugin register`, sans interrupteur principal de portail | Réutilise les rôles de l'application avec interrupteur principal `portalAccess`, `portalSurface` et cycle de vie installation/activation/désinstallation | Rôles distincts par application enfant ; la Main app fournit uniquement l'identité SSO | La console plateforme contrôle les offres de portails et les opérations d'instance |
| Cas d'usage idéal | Écrans quotidiens au sein d'un même domaine métier | Capacités transversales ou domaines modulaires au sein d'une application | Plusieurs espaces par service au sein d'une même application (Stocks, Commandes, Actifs) | Équipes indépendantes, propriété de données séparée et calendriers de release indépendants | Livraison SaaS / ISV multi-clients ou déploiements de filiales isolés |

## Ce qu'un portail n'est pas

Gardez quatre limites architecturales claires afin de ne pas détourner les portails en couche d'isolation :

- **Pas une frontière d'isolation multi-tenant** : tous les portails s'exécutent dans le même processus applicatif et partagent un unique annuaire d'identités et de rôles. La visibilité des données entre portails est régie par les rôles, les actions métier et les politiques par enregistrement. Lorsque vos clients exigent une isolation physique, utilisez [Multi-tenant](../../../manual/platform/multi-tenant/overview.md).
- **Pas un processus séparé** : les portails démarrent et s'arrêtent avec l'application hôte et partagent son environnement d'exécution ainsi que son magasin de configuration.
- **Pas une base de données séparée en soi** : déclarer `database.connections.main` fait référence à une connexion nommée appartenant à l'application hôte ; cela ne provisionne jamais une base de données automatiquement. Une application peut configurer plusieurs connexions pour différents portails, mais l'hôte en conserve toujours la propriété et la configuration.
- **Pas une unité de release autonome** : les portails se compilent, se packagent, se déploient et se mettent à niveau ensemble avec l'application hôte. Lorsque des lignes métier ont besoin de dépôts, de bases de données et de calendriers de release distincts, séparez-les avec [Multi-app](../../../manual/platform/multi-app.md).

## Prérequis et répartition des responsabilités

Démarrez à partir d'une application Enterprise dans laquelle Multi-portal est activé :

- `@nocobase/app-plugin-multi-portal` doit être installé dans l'application et enregistré à la fois dans `client/plugins.ts` et `server/plugins.ts`.
- Pour créer une application Enterprise, activer Multi-portal et exploiter les portails dans l'interface, consultez [Créer et démarrer une application](../../../manual/start/create-and-start.md) et le [guide Multi-portal](../../../manual/platform/multi-portal.md). Cette section se concentre sur les contrats développeur plutôt que sur l'exploitation ou les mises à niveau.

Utilisez ces guides conjointement avec la documentation sur le développement de plugins :

- **Mécanismes généraux des plugins** : les mécanismes standards Serveur, Client, Base de données, CLI, Configuration, i18n, Skills ainsi que la compilation et les tests figurent dans [Quand créer un plugin](../../plugins/start/when-to-write.md), [Structure d'un plugin](../../plugins/start/plugin-structure.md), [Extensions serveur](../../plugins/extensions/server.md), [Extensions client](../../plugins/extensions/client.md), [Extensions base de données](../../plugins/extensions/database.md), [Extensions CLI](../../plugins/extensions/cli.md), [Extensions configuration](../../plugins/extensions/configuration.md) et [Extensions d'internationalisation](../../plugins/extensions/i18n.md).
- **Contrats propres aux portails** : les métadonnées de portail dans `package.json`, l'enregistrement auprès du Portal Center, `PortalLayout` et `definePortalRoutes`, `definePortalApiRoutes` et `usePortalApi()`, le raccordement des portails pour la CLI, la configuration et l'i18n (voir [Extensions CLI](../extensions/cli.md), [Extensions configuration](../extensions/configuration.md) et [Extensions d'internationalisation](../extensions/i18n.md)), l'interrupteur principal `portalAccess` et `portalSurface`, les dépendances inter-portails ainsi que le cycle de vie d'installation sont détaillés dans cette section.

## Étapes suivantes

- Construire un portail de bout en bout avec permissions métier, route API et page : [Créer votre premier portail](first-portal.md)
- Examiner l'arborescence générée, le schéma de manifeste et les règles de dépendances : [Structure d'un portail](portal-structure.md)
- Personnaliser les pages, la navigation et le cadre de mise en page d'un portail : [Extensions client](../extensions/client.md)
