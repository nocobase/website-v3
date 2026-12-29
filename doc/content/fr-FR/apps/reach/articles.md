---
title: Articles
description: Modifiez directement les articles de l’agent pendant leur relecture, faites réécrire un passage par l’IA, gérez versions et traductions, et publiez dans un CMS ou un dépôt.
---

Dans les tâches qui consistent à rédiger un article de blog ou de la documentation, ou à modifier un article existant, l’agent livre le premier jet ; vous le modifiez, le faites traduire et le publiez depuis la page de la tâche, sans copier de texte d’un outil à l’autre.

![Une tâche d’article, avec le brouillon enregistré dans le CMS et un aperçu de l’article](https://static-docs.nocobase.com/v3/apps/reach/en/article-cms.webp)

## Modification et réécriture avec l’IA

Une fois la tâche en relecture, vous pouvez modifier directement le titre, le résumé, l’adresse et le corps de l’article ; vos changements sont enregistrés automatiquement. Vous pouvez insérer des images, des tableaux et des liens. Une seule personne modifie à la fois, les autres peuvent lire.

Pour changer un passage, sélectionnez-le, cliquez sur **Réécrire avec l’IA** et dites comment, par exemple « plus concis ». L’IA ne réécrit que la sélection ; vous pouvez utiliser le résultat, continuer à l’ajuster ou l’abandonner.

Pour viser d’autres lecteurs ou réorganiser l’article, cliquez sur **Demander des modifications** et confiez l’ensemble à l’agent. Vos propres modifications sont d’abord enregistrées comme version, et l’agent repart de là.

## Historique des versions

Une version est conservée chaque fois que l’agent livre et chaque fois que vous demandez des modifications. Cliquez sur **Voir toutes les versions** pour consulter chacune et restaurer celle de votre choix. La restauration crée une nouvelle version et la précédente reste dans l’historique : vous pouvez donc revenir en arrière.

## Traductions

Un article est d’abord rédigé dans sa langue principale. Une fois cette version approuvée, l’agent la traduit dans les autres langues que vous avez cochées, puis vous les relisez et les publiez ensemble. Vous pouvez changer la langue principale jusqu’à l’approbation de l’article.

Lorsqu’un article existant est modifié, l’agent met à jour ses traductions selon les changements de la langue principale et laisse le reste tel quel. Les langues que l’article n’a pas encore sont traduites en entier.

Si vous n’avez besoin que de traductions, créez une tâche avec la procédure **Traduire dans d’autres langues**, puis choisissez l’article et les langues. L’agent n’écrit que les langues cochées et ne touche pas à l’original.

## Publier

Une fois approuvé, un article est publié selon sa [destination de publication](publishing-targets.md) :

- **Nouvel article** : enregistré comme brouillon dans le CMS, sans être rendu public. Vous y ajoutez la couverture, vérifiez la mise en page et le publiez. NocoReach vérifie toutes les 30 minutes et commence à suivre les résultats dès que l’article est publié.
- **Article existant** : mis à jour directement dans le CMS.
- **Fichiers Git** : validés dans le dépôt et mis en ligne par le processus propre à votre site.

Avant d’écrire, NocoReach relit l’article dans la destination. Si quelqu’un l’a modifié entre-temps, il s’arrête et affiche les différences des deux côtés, et vous décidez de la version à garder.
