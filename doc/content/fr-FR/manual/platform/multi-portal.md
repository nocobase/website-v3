---
title: Multi-portal
metaDescription: "Organisez plusieurs portails métier au sein d'une même application NocoBase Enterprise : périmètre fonctionnel, cycle de vie et désinstallation sûre, sélecteur My portals, permissions par rôle et clé API sur trois niveaux, et prompts pour agent de code."
minimumEdition: enterprise
---

Utilisez **Multi-portal** lorsqu'une même application NocoBase 3 dessert plusieurs lignes métier — par exemple Inventory, Orders et Assets — et que chacune nécessite sa propre marque, sa page d'accueil et sa navigation, tout en continuant à partager un annuaire d'utilisateurs, un runtime et un calendrier de release communs.

## Périmètre fonctionnel

Ouvrir un portail bascule le cadre de l'interface sur la mise en page, le logo et le menu de navigation propres à ce portail, tout en conservant les actions partagées en haut à droite de l'application (boîte de réception, Business Agent et menu du compte) :

::figure architecture-style+architecture-portals | Plusieurs portails métier s'exécutent dans une même application en partageant l'authentification et le runtime.

- **Identité et releases partagées** : tous les portails partagent les utilisateurs, les rôles, la configuration et le runtime ; ils se compilent, se déploient et se mettent à niveau ensemble avec l'application.
- **Pas de cloisonnement multi-tenant** : les portails structurent des espaces métier au sein d'une seule application ; l'accès aux données reste régi par les permissions de rôles et les périmètres de données (votre application peut toujours se connecter à plusieurs [bases de données](../foundation/database.md)). Si vous avez besoin de bases de code, de bases de données et de cycles de release distincts, utilisez [Multi-app](multi-app.md) ou [Multi-tenant](multi-tenant/overview.md).

## Activer Multi-portal et gérer le cycle de vie

Multi-portal est une fonctionnalité Enterprise (obtenez une licence commerciale via le portail client NocoBase). Démarrez un nouveau projet à partir du modèle Multi-portal, ou demandez à votre agent de code dans une application Enterprise existante d'activer Multi-portal et de générer la structure des portails métier dont vous avez besoin.

**Settings › Portals** administre tous les portails déclarés dans le code source de l'application (les portails sont livrés avec votre application plutôt que téléchargés dynamiquement depuis un store externe) :

![Liste Settings › Portals filtrant les portails All, Enabled, Disabled et Not installed, avec Inventory et Orders activés et Assets non installé](https://static-docs.nocobase.com/v3/manual/platform/multi-portal-settings.webp)

Utilisez le menu d'actions de chaque ligne pour piloter le cycle de vie d'un portail :

| Statut | Actions disponibles | Comportement et garanties |
| --- | --- | --- |
| **Not installed** | Install | Vérifie les dépendances et exécute les tâches d'initialisation de base de données, puis active automatiquement le portail |
| **Enabled** | Open, Disable, Uninstall | **Disable** bloque immédiatement l'accès pour tous les membres, clés API et agents tout en conservant les données et les attributions de rôles pour une réactivation instantanée |
| **Disabled** | Enable, Uninstall | Rétablit l'accès en conservant intactes toutes les permissions de rôles et de clés API précédentes |
| **Failed** | Retry | Reprend la récupération à l'étape en échec une fois les problèmes de dépendances ou de base de données corrigés |

> [!NOTE] La désinstallation préserve les données métier
> **Désinstaller un portail** ferme son point d'entrée et arrête ses ressources d'exécution tout en **conservant l'intégralité des données métier, de la configuration et de l'historique des migrations**, afin qu'il puisse être réinstallé ultérieurement. Si un autre portail installé en dépend, la plateforme bloque la désinstallation tant que les portails dépendants n'ont pas été retirés.

## Ouvrir un portail et basculer depuis My portals

Les membres connectés ouvrent **My portals** depuis la barre latérale principale pour voir les cartes de chaque portail activé auquel ils sont autorisés à accéder ; les administrateurs disposent en outre d'un raccourci **Portals** en haut à droite vers la page de gestion :

![Page My portals affichant les cartes des portails activés Inventory et Orders accessibles au membre connecté](https://static-docs.nocobase.com/v3/manual/platform/multi-portal-my-portals.webp)

Cliquez sur une carte pour entrer dans l'espace dédié de ce portail :

![Espace de travail du portail Inventory avec son propre logo, le sélecteur de portail, les pages autorisées dans la barre latérale et les commandes partagées dans l'en-tête](https://static-docs.nocobase.com/v3/manual/platform/multi-portal-workspace.webp)

- Le coin supérieur gauche affiche la marque du portail et le **sélecteur de portail**, permettant aux membres de passer directement d'un portail autorisé à un autre ou de revenir à **My portals**.
- La barre latérale masque automatiquement les pages auxquelles le membre n'a pas accès. Si toutes les pages autorisées attendent un paramètre d'enregistrement précis, le portail ouvre une vue d'accueil guidant les utilisateurs vers leurs liens d'enregistrements.
- Le coin supérieur droit conserve les commandes partagées de l'application : notifications, messagerie, Business Agent et paramètres personnels.

## Permissions des portails

Les portails réutilisent les [Rôles et permissions](../foundation/roles-and-permissions.md) existants de l'application — aucun compte séparé n'est nécessaire. Par défaut, un portail nouvellement installé est **visible uniquement par les administrateurs système** jusqu'à attribution explicite.

Dans **Settings › Roles & permissions**, sélectionnez un rôle, ouvrez l'onglet **Portals** puis choisissez un portail en haut pour configurer son **interrupteur principal et ses deux sous-onglets** :

1. **Interrupteur principal (Master switch)** : détermine si le rôle peut entrer dans ce portail. Le désactiver masque le portail dans **My portals** et dans le sélecteur et bloque toutes les pages et routes API, tout en **conservant les cases cochées** en cas de réactivation ultérieure.
2. **Page access** : définit les pages que le rôle peut ouvrir. Cochez des pages individuellement ou activez **All pages** (qui couvre automatiquement les futures pages ajoutées à ce portail). Activer l'interrupteur principal sans accorder au moins une page empêche tout de même l'entrée.

![Roles & permissions › Portals › Page access montrant les pastilles de sélection de portail, l'interrupteur principal d'Inventory, All pages et les cases par page](https://static-docs.nocobase.com/v3/manual/platform/multi-portal-role-pages.webp)

3. **Business operations** : contrôle les actions de ressources déclarées côté serveur (consultation, création, modification, suppression, etc.) et les périmètres de données dans le portail. Si un rôle reçoit accès à une page sans l'action de consultation correspondante, l'interface signale l'écart pour vous permettre de le corriger proprement.

![Roles & permissions › Portals › Business operations présentant les actions de ressources dans le portail Inventory](https://static-docs.nocobase.com/v3/manual/platform/multi-portal-role-operations-v2.webp)

- **Accès administration vs métier** : les droits permettant d'installer, désactiver ou désinstaller des portails relèvent des permissions **System settings** du rôle et sont réservés aux sessions utilisateur interactives.
- **Permissions de portail pour les clés API** : les [clés API](../foundation/api-keys.md) à périmètre restreint peuvent recevoir l'**interrupteur principal** et les **opérations métier** d'un portail (jamais l'accès aux pages ni la gestion des portails). Une clé ne dépasse jamais les droits de son créateur et est contrôlée en temps réel à chaque requête selon le statut du portail et les permissions du créateur.

## Compiler et mettre à niveau avec l'application

Les portails sont livrés et mis à niveau en même temps que l'application hôte, sans versionnage séparé. Lors d'une mise à niveau de la base de données de l'application, seuls les portails **installés** exécutent leurs migrations incrémentales ; les portails non installés restent intacts. Conservez le code source et les migrations des portails désactivés ou désinstallés afin que les futurs contrôles et réinstallations se déroulent sans accroc.

## Demander à votre agent de code d'ajouter et d'étendre des portails

Décrivez votre espace métier en langage naturel et laissez votre agent de code générer la structure du portail, les pages et les permissions :

```prompt
Active Multi-portal dans cette application Enterprise et ajoute un portail « Inventory » :
- Inclus les pages Overview, Materials et Warehouses en suivant les modèles standards de tableaux et de tiroirs de notre application ;
- Sépare les opérations « View materials », « Create stock-in » et « Manage warehouses » afin que les magasiniers puissent consulter et enregistrer des entrées en stock tandis que la finance dispose d'un accès en lecture seule.
```

## Documentation associée

- Comparer Multi-portal, Multi-app et Multi-tenant : [Vue d'ensemble de la plateforme](overview.md)
- Séparer des applications indépendantes ou des instances clients : [Multi-app](multi-app.md) · [Multi-tenant](multi-tenant/overview.md)
- Configurer les attributions de rôles et les clés API : [Rôles et permissions](../foundation/roles-and-permissions.md) · [Clés API](../foundation/api-keys.md)
- Référence de développement des portails : [Vue d'ensemble du développement d'applications](../../core/developing-apps/overview.md)
