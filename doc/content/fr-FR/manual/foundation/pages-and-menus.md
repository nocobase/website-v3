---
title: Pages et menus
metaDescription: Comprenez les quatre zones d'interface par défaut livrées avec les modèles de démarrage NocoBase, montez vos pages métier ou des barres latérales dédiées, composez vos menus librement et demandez à votre agent de code d'adapter la mise en page ou le thème.
---

Les quatre zones présentées dans [Interface de l'application](../start/app-interface.md) — **Menu principal, Barre supérieure, Paramètres système (System settings) et Paramètres personnels (Personal settings)** — forment la **mise en page par défaut livrée avec le modèle de démarrage NocoBase**. Les plugins intégrés et les modules métier générés par votre agent de code viennent s'y greffer directement sans modification du framework.

> [!TIP] La mise en page par défaut vous appartient
> Cette structure en quatre zones est un point de départ, pas un carcan. Si vous préférez une navigation horizontale en haut, une disposition en portail, une coque applicative sur mesure ou un thème radicalement différent, indiquez-le simplement à votre agent de code.

## Monter des pages intégrées et métier

Les plugins intégrés comme vos pages métier sur mesure se branchent dans les mêmes quatre zones :

- **Pages métier standard** : les modules comme Clients, Commandes ou Tableaux de bord se montent dans le **menu principal** ; leurs écrans de règles associés se placent dans **System settings** ; les actions transverses vont dans la **barre supérieure** ; les options en libre-service se rangent dans **Personal settings**.
- **Barres latérales d'espace de travail dédiées pour les modules riches** : des modules complets comme **Approvals** ou **Mailboxes** peuvent n'occuper qu'une seule entrée dans le menu principal et basculer la barre latérale gauche sur une navigation d'espace dédiée dès que l'utilisateur y entre — ce qui garde le menu principal lisible sans imbriquer deux barres latérales.

![Barre latérale d'espace de travail dédiée aux validations remplaçant la barre principale par des vues propres au module et des compteurs de badges](https://static-docs.nocobase.com/v3/manual/foundation/pages-and-menus-workspace-v2.webp)

## Composer les menus librement

La définition des pages et le placement dans les menus sont découplés sous `client/config/` : réorganiser la navigation ne touche donc jamais au code des pages ni aux futures mises à jour :

- **Réorganiser le menu principal** : réordonnez, regroupez, créez des sous-menus repliables, ajoutez des séparateurs, personnalisez les titres/icônes ou masquez certaines entrées.
- **Déplacer d'une zone à l'autre** : promouvez des pages d'administration fréquentes (comme **Users** ou **Roles & permissions**) directement dans le menu principal, ou ajoutez **My chats** et **Inbox** dans la barre latérale.
- **Adapter la barre supérieure et les paramètres** : réordonnez System/Personal settings, masquez les sélecteurs de langue ou de thème lorsqu'ils sont figés, ou ajoutez des raccourcis dans la barre supérieure.

## Permissions de pages et de menus

La navigation reste automatiquement synchronisée avec [Rôles et permissions](roles-and-permissions.md) :

- Les administrateurs accordent la visibilité des pages dans **Roles & permissions › Page access** (les pages métier et d'administration non attribuées restent réservées aux administrateurs par défaut ; **Personal settings** demeure toujours accessible aux utilisateurs connectés pour leurs propres données).
- Les entrées non autorisées disparaissent automatiquement des menus, de la barre supérieure et du fil d'Ariane, les groupes vides se replient et l'accès direct par URL est bloqué.
- **Frontière importante** : masquer une entrée de menu ne révoque pas une permission, et l'accès à une page contrôle uniquement l'ouverture de l'écran — les lectures, écritures et périmètres de lignes côté API sont appliqués indépendamment par les permissions d'opérations métier.

## Demander à votre agent de code d'ajuster pages, menus ou mise en page

```prompt
Place Clients et Commandes dans un sous-menu repliable « Ventes » du menu principal, et ajoute une page « Règles de numérotation des commandes » sous System settings. Autorise les rôles commerciaux à ouvrir Clients et Commandes, et garde les règles de numérotation réservées aux administrateurs.
```

```prompt
Déplace Utilisateurs et Rôles et permissions dans un groupe « Équipe » du menu principal, masque les sélecteurs de langue et de thème dans le menu du compte, et ajoute un lien « Centre d'aide » dans la barre supérieure.
```

```prompt
Remplace la barre latérale gauche par défaut par une barre de navigation horizontale en haut avec une mise en page de tableau de bord large et une esthétique entreprise bleu marine profond. Partage d'abord un plan avant d'éditer.
```

## Documentation associée

- Découvrir les quatre zones par défaut : [Interface de l'application](../start/app-interface.md)
- Image de marque, thèmes par défaut et styles de barre latérale : [Apparence](appearance.md)
- Permissions de pages et d'opérations métier : [Rôles et permissions](roles-and-permissions.md)
- Explorer les blocs métier, formulaires et composants de tableau intégrés : [Bibliothèque de composants UI](ui-components.md)
- Référence développeur : [Développer › Pages et menus](../../develop/app/client/pages-and-menus.md)
