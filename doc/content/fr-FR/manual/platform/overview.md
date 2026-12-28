---
title: Vue d'ensemble
metaDescription: "Comparez les architectures Multi-portal, Multi-app et Multi-tenant de NocoBase Enterprise : portails par rôle dans une application unique, applications indépendantes avec SSO plateforme et multi-tenant à instances dédiées."
minimumEdition: enterprise
---

À mesure qu'une organisation passe d'une application unique à plusieurs métiers, à des équipes d'ingénierie indépendantes ou à une offre SaaS multi-clients, NocoBase Enterprise propose trois architectures de niveau plateforme — **Multi-portal**, **Multi-app** et **Multi-tenant** — que vous pouvez adopter progressivement ou combiner.

## Comparaison rapide

| Architecture | Ce qu'elle résout | Périmètre d'isolation | Cas d'usage idéal |
| --- | --- | --- | --- |
| **[Multi-portal](multi-portal.md)** | Découper **une même application** en espaces métier distincts avec logos et menus dédiés | Utilisateurs, rôles, runtime et cycle de release partagés | Un système unique couvrant stocks, commandes et actifs avec des entrées par rôle |
| **[Multi-app](multi-app.md)** | Exploiter des **applications distinctes** avec comptes plateforme, SSO et hébergement centralisés | Bases de code, bases de données, configurations et calendriers de release séparés | CRM, entrepôt et finance gérés par des équipes distinctes avec authentification unique entre applications |
| **[Multi-tenant](multi-tenant/overview.md)** | Provisionner une **instance applicative dédiée par client** avec licences par module et exploitation unifiée | Base de données, fichiers et URL physiquement isolés par client ; fenêtres de mise à niveau indépendantes | Éditeur ISV / livraison SaaS ou déploiements multi-filiales pilotés par une équipe opératrice unique |

## Multi-portal : une application, plusieurs espaces métier

Une même application peut héberger plusieurs portails — par exemple Stocks, Commandes et Actifs. Les membres accèdent aux espaces qui leur sont autorisés depuis **My portals**, chacun disposant de sa propre identité visuelle, de sa page d'accueil et de sa navigation latérale, tout en continuant de partager les comptes, notifications et mises à niveau.

::figure architecture-style+architecture-portals | Plusieurs portails métier s'exécutent dans une même application en partageant l'authentification et le runtime.

Les portails organisent les points d'entrée métier au sein d'une application ; ils ne constituent **pas** une frontière d'isolation applicative ou multi-tenant. L'accès aux données reste gouverné par les rôles et les périmètres de données (une même application pouvant par ailleurs se connecter à plusieurs bases de données si nécessaire).

## Multi-app : applications indépendantes, connexion unifiée

Lorsque des systèmes métier exigent des équipes séparées, des bases de données indépendantes et des rythmes de livraison distincts, séparez-les en applications autonomes reliées à une **application principale (Main app)** fournissant les comptes plateforme, le SSO plateforme, le lanceur **My Apps**, l'hébergement centralisé et l'intégration d'applications externes.

::figure architecture-apps | L'application plateforme principale et les applications métier enfants s'exécutent de façon indépendante, reliées par une identité unifiée.

La connexion unifiée prouve uniquement l'identité de l'utilisateur — elle n'octroie jamais automatiquement de permissions métier ou d'administration dans les applications enfants et ne fusionne pas leurs données.

## Multi-tenant : une application dédiée par client

NocoBase met en œuvre le multi-tenant selon un modèle **un locataire, une application** (*one-tenant-one-app*) : le fournisseur opère une console **Multi-tenant Platform** dédiée pour publier les versions de son application locataire, composer des offres de portails, provisionner des instances clients isolées (hébergées sur la plateforme via des nœuds locaux/distants ou auto-hébergées chez le client avec licences hors ligne), et gérer les mises à niveau progressives, la restauration automatique, la supervision et le support audité.

::figure architecture-tenancy | Chaque locataire exécute sa propre instance applicative isolée avec uniquement les portails sous licence activés.

## Combinaisons courantes

- **Multi-app + Multi-portal** : l'application principale héberge plusieurs applications enfants indépendantes, et chaque application enfant utilise Multi-portal en interne pour séparer les espaces par service.
- **Multi-tenant + Multi-portal** : concevez un produit locataire unique dont les fonctionnalités sont empaquetées sous forme de portails ; sélectionnez le pack acheté lors du provisionnement d'un client puis activez des modules complémentaires à chaud par la suite sans redéployer de code.

## Étapes suivantes

- Séparer plusieurs espaces métier et identités visuelles dans une même application : [Multi-portal](multi-portal.md)
- Exploiter des applications indépendantes sous un compte unifié et un SSO commun : [Multi-app](multi-app.md)
- Fournir une instance dédiée par client avec licences par pack et exploitation centralisée : [Multi-tenant](multi-tenant/overview.md)
