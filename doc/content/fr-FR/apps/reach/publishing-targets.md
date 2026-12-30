---
title: Destinations de publication
description: Connectez le dépôt du code source de votre site et le CMS du blog, décidez où sont publiés les modifications et les articles des agents, et définissez une destination par procédure.
---

Les destinations de publication déterminent où va le travail approuvé : les modifications du site sont envoyées à un dépôt de code sous forme de PR, et les articles sont écrits dans un CMS ou dans des fichiers d’un dépôt. Les agents ne peuvent écrire que dans les destinations que vous connectez, et seulement après approbation.

## Dépôts de code

Ouvrez **Code source du site (dépôt Git)** dans **Paramètres › Sources de données**, et saisissez le dépôt GitHub qui contient le code source de votre site ainsi que l’adresse correspondante. Les agents n’ouvrent des PR que dans ces dépôts et n’envoient jamais rien à un dépôt en amont.

Un projet peut connecter plusieurs dépôts, par exemple un pour le site et un pour la documentation. Chaque adresse appartient à un seul dépôt. Pour que les agents ne modifient qu’une partie du contenu, limitez les répertoires.

L’[environnement d’exécution](agents.md#runtimes) qui réalise la tâche doit être connecté à un compte GitHub autorisé à écrire dans le dépôt.

<span id="blog-cms"></span>
## CMS du blog

Ouvrez **CMS du blog**, cliquez sur **Nouvelle destination de publication** et choisissez un type :

| Type | Convient à | Nouveaux articles |
| --- | --- | --- |
| **API d’articles** | Tout CMS qui fournit une API d’articles [conforme à cette description](https://github.com/nocobase/NocoReach/blob/main/docs/ARTICLE-API.md) | Enregistrés comme brouillons |
| **Fichiers Git** | Des articles conservés sous forme de fichiers Markdown dans un dépôt | Validés dans le dépôt |

Saisissez le nom, l’adresse et la clé. La correspondance des champs se règle dans **Paramètres avancés** (JSON). Après l’enregistrement, cliquez sur **Vérifier à nouveau** pour confirmer la lecture et l’écriture.

Créez pour NocoReach une clé distincte qui ne peut que lire et écrire des articles ; n’utilisez pas celle d’un administrateur.

Avant de publier, NocoReach vérifie si quelqu’un d’autre a modifié l’article dans la destination, et celle-ci contrôle une nouvelle fois la version au moment de l’écriture : les modifications des autres ne sont donc pas écrasées.

## Définir une destination par procédure

Si vous avez plusieurs destinations, définissez la plus courante par défaut, puis utilisez **Destination de publication par procédure** pour en choisir d’autres au besoin : par exemple, les articles de blog vers le CMS du site et les notes de version vers le dépôt de documentation. Vous pouvez encore la changer avant le démarrage d’une tâche.

![Destination de publication par procédure, où chaque procédure peut avoir sa propre destination](https://static-docs.nocobase.com/v3/apps/reach/en/publishing-target.webp)

Une tâche peut avoir jusqu’à 5 destinations. Le même article est écrit dans chacune, et chaque résultat est enregistré séparément.
