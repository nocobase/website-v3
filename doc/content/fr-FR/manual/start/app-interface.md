---
title: Interface de l'application
metaDescription: "Découvrez les quatre zones clés d'une application NocoBase : menu principal et accueil, barre supérieure, System settings et Personal settings."
---

Après connexion, une application NocoBase s'ouvre sur une mise en page en quatre zones dans laquelle les plugins intégrés et les pages métier créées par votre agent de code viennent s'intégrer automatiquement. Il s'agit de l'agencement par défaut fourni par le modèle de démarrage : si vous souhaitez une autre disposition, un autre style de navigation ou un autre thème, il suffit de le demander à votre agent de code.

## Les quatre zones

![Les quatre zones principales d'une application NocoBase : 1 Main menu & Home, 2 Top bar, 3 System settings, 4 Personal settings](https://static-docs.nocobase.com/v3/manual/start/interface-regions-v2.webp)

1. **Menu principal et accueil** (**Main menu & Home**, `/main/`) : destiné à tous les membres, il regroupe la page d'accueil (**Home**), vos pages métier et les espaces intégrés (tels que **Approvals**, **Mailboxes** et **Knowledge**). Les pages métier ajoutées par la suite s'y rattachent automatiquement et respectent les permissions des rôles.
2. **Barre supérieure** (**Top bar**) : accessible à tous les membres, elle offre des raccourcis transversaux tels que la boîte de réception des notifications (**Inbox**), le panneau latéral de l'agent métier (`⌘J` / `Ctrl+J`), ainsi que des entrées rapides supplémentaires (comme les validations ou des actions personnalisées ajoutées par des plugins et modules métier).
3. **Paramètres système** (**System settings**, `/main/settings`) : réservé aux administrateurs, cet espace centralise les utilisateurs, les départements, les permissions, l'authentification, l'IA, les notifications, les validations, le stockage, la base de données, l'apparence et les plugins.
4. **Paramètres personnels** (**Personal settings**, `/main/me`) : accessible à tous les membres en libre-service pour gérer la sécurité du compte, les préférences de langue et de thème, les préférences d'agent, les abonnements aux notifications et les clés API personnelles.

## Barre supérieure

Située en haut à droite, la barre supérieure permet d'effectuer des actions transversales depuis n'importe quel écran sans quitter votre contexte en cours :

- **Boîte de réception et notifications** (**Inbox**) : consultez vos alertes non lues et accédez directement aux validations en attente ou aux enregistrements métier concernés.
- **Panneau latéral de l'agent métier** : cliquez sur l'icône IA (ou appuyez sur `⌘J` / `Ctrl+J`) pour déployer le panneau latéral, interroger vos données ou exécuter des actions dans les limites des permissions de votre propre compte.
- **Raccourcis personnalisés** : les plugins et modules métier (comme **Approvals**) peuvent y ajouter des accès rapides fréquemment utilisés (voir [Pages et menus](../foundation/pages-and-menus.md)).

![Utilisation de la barre supérieure pour les notifications de la boîte de réception et le panneau coulissant de l'agent métier](https://static-docs.nocobase.com/v3/manual/start/agent-panel-v2.webp)

## Paramètres système

`/main/settings` constitue le centre de contrôle des administrateurs. Il n'affiche que les modules que votre compte est autorisé à gérer : utilisateurs, contrôle d'accès, notifications, messagerie, stockage, base de données, IA, apparence et plugins.

![Vue System settings](https://static-docs.nocobase.com/v3/manual/start/system-settings-v2.webp)

## Paramètres personnels

Ouvrez **Personal settings** (`/main/me`) depuis le menu de compte en haut à droite pour gérer la sécurité de votre compte, vos préférences personnelles de langue et de thème, vos préférences d'agent, vos appareils de notification push et vos clés API personnelles.

![Vue Personal settings](https://static-docs.nocobase.com/v3/manual/start/personal-settings-v2.webp)

## Étapes suivantes

- Développez votre premier vrai module métier avec un agent de code : [Développer votre première fonctionnalité métier](first-feature.md)
- Organisez les groupes de navigation et les points d'entrée : [Pages et menus](../foundation/pages-and-menus.md)
