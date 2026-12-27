---
title: Bibliothèque de composants UI
metaDescription: "Découvrez la NocoBase UI Library et son lien avec le modèle par défaut : des composants source et blocs métier distribués via un registre shadcn que les agents de code découvrent, installent, assemblent et personnalisent automatiquement."
---

La **[NocoBase UI Library](https://ui.nocobase.com/)** met à disposition des composants React open source et des blocs métier pour applications d'entreprise, distribués via un **shadcn Registry**. Plutôt que de vous enfermer dans des paquets opaques, l'installation d'un composant copie son **code source lisible et modifiable** directement dans votre application, permettant à votre agent de code d'assembler rapidement les pages et d'en personnaliser librement chaque détail.

- **Aperçu en direct** : parcourez **[ui.nocobase.com](https://ui.nocobase.com/)** pour tester chaque composant et bloc métier sur ordinateur, tablette et mobile, en thème clair comme en thème sombre.

![Aperçu de NocoBase UI Library affichant les catégories de composants métier à gauche, le canevas de prévisualisation en direct et la commande d'installation copiable ainsi que les sélecteurs de taille d'écran en haut](https://static-docs.nocobase.com/v3/manual/foundation/ui-library-overview.webp)

## Lien avec le modèle par défaut

La mise en page par défaut présentée dans [Interface de l'application](../start/app-interface.md) et [Pages et menus](pages-and-menus.md) est directement assemblée à partir de cette bibliothèque. Chaque nouvelle application embarque :

- **Coque applicative et gabarits de pages** : la structure en quatre zones (menu principal, menu supérieur, paramètres système, paramètres personnels) ainsi que les conteneurs de pages, en-têtes, tableaux de données, boîtes de dialogue, tiroirs et sous-pages.
- **Blocs métier courants** : formulaires de connexion, mises en page de connexion scindées, approbation d'appareils, ainsi que contrôles de téléversement, liste et aperçu de fichiers.
- **Primitives et jetons de thème** : primitives shadcn UI standard reliées aux variables de thèmes clair et sombre pilotées par [Apparence](appearance.md).
- **Registre et MCP préconfigurés** : le registre officiel `@nocobase`, les Skills et le serveur MCP shadcn sont prêts à l'emploi afin que votre agent de code recherche et installe automatiquement des blocs supplémentaires.

![Page Commandes clients assemblée avec le modèle par défaut et les composants NocoBase UI, combinant navigation, filtres, tableau de données, badges de statut et actions](https://static-docs.nocobase.com/v3/manual/start/first-feature-orders-v2.webp)

Parce que la coque, les gabarits et les blocs résident sous forme de fichiers sources standard dans votre dépôt, la mise en page par défaut n'est qu'un point de départ : demandez à tout moment à votre agent de code d'ajuster le style, de passer en navigation horizontale ou de reconstruire des écrans à partir d'un prototype HTML.

## Composants et blocs inclus

Au-delà des primitives shadcn standard, [NocoBase UI Library](https://ui.nocobase.com/) fournit des composants métier de plus haut niveau pour les scénarios d'entreprise courants :

| Catégorie | Éléments représentatifs | Usages types |
| --- | --- | --- |
| **Gabarits de pages et affichage de données** | Conteneur de page, en-tête de page, tableau de données, dialogue de route, tiroir de route, lien d'enregistrement | Vues listes homogènes, barres de filtres, éditeurs en tiroir/modale et pages de détail |
| **Interface d'agents métier** | Chat d'agent, file d'agents, historique d'exécution, compositeur, sélecteur d'agent | Intégrer des panneaux de discussion, files d'agents en direct, historiques ou saisies personnalisées dans des espaces de travail |
| **Validations et cycles de vie** | Progression de validation, chronologie, barre d'actions, barres de statut de cycle de vie | Afficher les étapes de validation, l'historique des transitions et les barres d'actions sur les enregistrements métier |
| **Authentification et autorisation** | Formulaires de connexion, méthodes d'authentification, écrans de connexion centrés/scindés, approbation d'appareil, éditeur de permissions, liste des rôles | Personnaliser les parcours de connexion ou réutiliser les écrans de rôles et permissions dans des modules métier |
| **Fichiers, boîte de réception et centre de tâches** | Téléversement et aperçu de fichiers, boîte de réception in-app, journaux de notifications, centre de tâches | Joindre des aperçus de documents aux contrats ou afficher les alertes et tâches asynchrones partout dans l'application |

## Comment votre agent de code les utilise

Vous n'avez pas besoin de mémoriser les noms de composants ni d'exécuter manuellement les commandes d'installation :

1. **Réutiliser d'abord les composants déjà présents dans l'application** : garantit la cohérence des tableaux, en-têtes, modales et thèmes clair/sombre d'un écran à l'autre.
2. **Installer les blocs officiels à la demande** : interroge le registre `@nocobase` via MCP dès qu'une fonctionnalité requiert des blocs comme une chronologie de validation, un aperçu de fichier ou une file d'agents, puis copie le code source et branche les routes ainsi que les traductions.
3. **Connecter de vraies API et personnaliser librement** : les blocs UI assurent uniquement la présentation et l'interaction (masquer un bouton ne remplace jamais l'autorisation côté serveur). Votre agent de code les raccorde aux API réelles et aux [rôles et permissions](roles-and-permissions.md) et adapte le code source à votre flux métier.

## Demander à votre agent de code de composer ou personnaliser des composants UI

```prompt
Ajoute une barre de progression de validation, une chronologie de validation et une section de téléversement/aperçu de fichiers sur la page de détail Contrat d'achat. Réutilise les composants existants de l'application ainsi que les blocs de validation et de fichiers de NocoBase UI Library, connecte-les à nos API de validation de contrats et de stockage de fichiers, et assure la compatibilité avec les thèmes clair et sombre.
```

```prompt
Je préfère une mise en page de tableau plus dense : réduis la hauteur par défaut des lignes dans les listes, rends les en-têtes fixes au défilement et ajoute une barre de filtres supérieure homogène sur toutes les pages listes. Mets d'abord à jour la page Commandes pour que je puisse la valider.
```

## Documentation associée

- Coque par défaut en quatre zones et organisation des menus : [Pages et menus](pages-and-menus.md)
- Image de marque en direct, thème par défaut et styles de barre latérale : [Apparence](appearance.md)
- Prototyper des écrans en HTML avant l'implémentation : [Développement continu](../agent/workflow.md)
- Référence développeur sur les conventions de composants et mises en page : [Développer › Composants UI et interactions](../../core/developing-apps/pages-and-interactions.md) · [Développer › Mises en page](../../core/developing-apps/page-layouts.md)
