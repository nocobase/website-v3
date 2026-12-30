---
title: Vue d’ensemble des sources de données
description: Découvrez les sources de données que NocoReach peut connecter, leur coût et leurs limites, et vérifiez leur synchronisation dans État des données.
---

L’analyse de NocoReach repose sur les données que vous connectez. Les sources de données se connectent projet par projet, et les données synchronisées sont enregistrées dans votre propre base : plus le système fonctionne longtemps, plus vous avez d’historique à comparer. Le menu d’une source non connectée n’est pas affiché.

![La page Sources de données, avec les sources connectées et disponibles par catégorie](https://static-docs.nocobase.com/v3/apps/reach/en/connections.webp)

## Les sources de données en un coup d’œil

| Source de données | Ce qu’elle fournit | Ce qu’elle demande |
| --- | --- | --- |
| [Google (GA4, Search Console)](google.md) | Trafic, événements et performances de recherche | L’autorisation d’un compte Google |
| [Contenu du site](other-sources.md#website-content) | Liste des pages et audit du site | L’adresse de votre site |
| [DataForSEO](dataforseo.md) | Mots-clés, concurrents, recherche IA et backlinks, ainsi que Reddit, YouTube et Google Trends | Un compte API, payé à l’usage |
| [Dépôt GitHub](other-sources.md#github-and-packages) | Étoiles, issues, versions, trafic et discussions | L’adresse d’un dépôt public ; un jeton en lecture seule pour le trafic et les discussions |
| [npm, PyPI, Docker Hub](other-sources.md#github-and-packages) | Téléchargements | Les noms des paquets |
| [Forum, Hacker News](other-sources.md#community-platforms) | Sujets, publications et commentaires | L’adresse du forum ou le nom de votre produit |
| [X, Discord, Slack](other-sources.md#community-platforms) | Mentions, messages et questions | Votre propre jeton |
| [Bilibili, Xiaohongshu](other-sources.md#your-own-collector) | Vidéos et notes | Un collecteur que vous déployez vous-même |
| Concurrents | Nouvelles pages et nouvelles versions | Les adresses des sites et dépôts des concurrents |

Le code source du site et le CMS du blog, qui servent à publier les modifications des agents, se connectent aussi sur cette page ; consultez [Destinations de publication](publishing-targets.md).

Si vous préférez ne pas les connecter une par une, NocoReach peut les rechercher sur votre site, ou vous pouvez confier ce travail à un agent sur votre ordinateur ; consultez [Prise en main](get-started.md#connect-your-first-data-source).

<span id="costs-and-quotas"></span>
## Coûts et quotas

La plupart des sources de données sont gratuites. Celles-ci sont facturées à l’usage, et vous payez directement le fournisseur :

- **DataForSEO** : facturé à chaque recherche. Vous pouvez fixer un budget mensuel ; les recherches s’arrêtent une fois celui-ci épuisé ;
- **API X** : facturée selon le nombre de publications lues, environ 0,005 $ chacune. Vous pouvez fixer une limite mensuelle ;
- **Modèles d’IA** : facturés au token ; consultez [Utilisation](agents.md#usage).

Vos dépenses du mois sont affichées dans le panneau de chaque source de données.

<span id="data-health"></span>
## État des données

**État des données** indique pour chaque source sa fréquence de mise à jour, son état, sa dernière synchronisation réussie, la date jusqu’à laquelle vont ses données et sa prochaine synchronisation.

![La page État des données, avec l’état et la dernière synchronisation de chaque source](https://static-docs.nocobase.com/v3/apps/reach/en/data-health.webp)

Une synchronisation en échec est relancée automatiquement. Lorsqu’une source échoue depuis plus d’un jour, ses données peuvent manquer dans les opportunités et les variations en observation. Suivez les instructions affichées, comme autoriser de nouveau ou remplacer le jeton, puis réessayez.
