---
title: Pages et audit du site
description: Consultez au même endroit les données de trafic et de recherche de chaque page, repérez les problèmes techniques de votre site et vérifiez les performances d’une page.
---

Ces pages répondent à deux questions : quelles pages attirent des visites, et lesquelles ont des problèmes à corriger ? Cochez des pages ou des problèmes pour les confier directement à un agent.

## Liste des pages

**Pages** regroupe par adresse les données de GA4 et de Search Console et les compare à la période précédente ; les pages qui perdent des visites se repèrent facilement. Cherchez par adresse, ou filtrez par site ou par répertoire.

![La liste des pages, avec les visites, les clics de recherche et les variations de chacune](https://static-docs.nocobase.com/v3/apps/reach/en/pages.webp)

Cliquez sur une page pour voir son évolution, ses sources, les requêtes qui lui apportent des clics et les tâches qui l’ont modifiée.

## Problèmes de l’audit

**Audit du site** contrôle les pages répertoriées dans [Contenu du site](other-sources.md#website-content) et classe les problèmes en critiques, avertissements et informations. Il recherche :

- les pages qui ne s’ouvrent pas ou redirigent vers un autre domaine ;
- les titres, descriptions ou titres principaux absents, en double ou de longueur inadaptée ;
- les pages en noindex par erreur, ou dont la balise canonical pointe vers une autre page ;
- les textes trop courts, les images sans texte alternatif et les pages vers lesquelles aucune autre ne renvoie.

![La page Audit du site, avec les problèmes par gravité et le nombre de pages touchées](https://static-docs.nocobase.com/v3/apps/reach/en/site-audit.webp)

L’audit utilise des pages déjà lues : il ne coûte rien. Les pages sont relues chaque semaine, et vous pouvez cliquer sur **Relire toutes les pages** à tout moment.

Cochez des problèmes et cliquez sur **Confier à l’agent** : ils deviennent une seule tâche, dans laquelle l’agent modifie le code source du site et ouvre une PR. Une fois la correction en ligne, la lecture suivante vérifie si les problèmes ont disparu.

## Vérification des performances

L’onglet **Performances** exécute Lighthouse sur une page et donne, séparément pour téléphone et ordinateur, des scores de performances, d’accessibilité, de bonnes pratiques et de SEO, avec les améliorations possibles. 90 ou plus est bon, 50–89 est à améliorer, et moins de 50 est faible.

![La page Vérification des performances, avec les scores Lighthouse de chaque page](https://static-docs.nocobase.com/v3/apps/reach/en/performance.webp)

Les vérifications passent par [DataForSEO](dataforseo.md) et sont facturées à l’unité. Cochez un résultat pour confier ses améliorations à un agent.
