---
title: Performances de recherche
description: Analysez les requêtes, les pages et les positions de votre site dans la recherche Google, repérez les requêtes proches de la première page et vérifiez l’indexation et les sitemaps.
---

Cette page montre les clics, les impressions, le taux de clics et la position de votre site dans les résultats de Google, ainsi que les pages qui ne sont pas encore indexées. Les données viennent de Search Console : [connectez d’abord Google](google.md).

![La page des performances de recherche, avec l’évolution des clics et la répartition par pays/région et appareil](https://static-docs.nocobase.com/v3/apps/reach/en/search-performance.webp)

## Requêtes et pages

L’onglet **Performances** présente les données par requête, page, pays/région, appareil et apparence dans la recherche, comparées à la période précédente de même durée. **En hausse** et **En baisse** répertorient les requêtes et les pages qui ont le plus varié.

Filtrez par requête, adresse ou pays/région, par exemple uniquement les pages dont l’adresse contient `/docs/`. Cliquez sur une requête pour voir vers quelles pages elle mène, ou sur une page pour voir quelles requêtes lui apportent des clics.

Les données de Google apparaissent en général avec 2 à 3 jours de retard. Les chiffres non définitifs sont signalés comme provisoires et exclus des totaux et des comparaisons. Google ne communique pas non plus les requêtes très peu recherchées ; la somme des requêtes peut donc être inférieure au total.

## Proche de la première page

**Proche de la première page** répertorie les requêtes en position 5 à 20, classées par impressions. Elles sont déjà positionnées : améliorer leurs pages est le moyen le plus probable d’atteindre le haut des résultats.

Cochez-les pour les confier à un agent, qui examine les pages et améliore leurs titres, leurs descriptions ou leur texte. Vous pouvez aussi enregistrer ces requêtes dans [Mots-clés](keywords.md#saved-keywords-and-tags).

## Indexation et sitemaps

L’onglet **Indexation** montre les pages que Google a indexées. Les autres sont regroupées selon la raison donnée par Search Console, par exemple « Explorée, actuellement non indexée ». NocoReach vérifie un lot de pages toutes les 10 minutes, en commençant par celles dont la vérification est la plus ancienne ; un grand site demande donc quelques jours.

![L’onglet Indexation, avec les pages indexées et non indexées et les raisons](https://static-docs.nocobase.com/v3/apps/reach/en/indexing.webp)

L’onglet **Sitemaps** répertorie les sitemaps que vous avez envoyés, leur dernière lecture par Google, le nombre d’adresses qu’ils contiennent et les erreurs ou avertissements de lecture. Un sitemap présent sur votre site mais jamais envoyé dans Search Console est signalé comme non envoyé.

![L’onglet Sitemaps, avec le nombre d’adresses et l’état de lecture de chaque sitemap](https://static-docs.nocobase.com/v3/apps/reach/en/sitemaps.webp)
