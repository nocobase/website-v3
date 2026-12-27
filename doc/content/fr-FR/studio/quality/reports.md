---
title: Rapports de test
metaDescription: Interprétez les rapports de livraison qualité et les preuves par dimension, validez les exécutions de test, gérez les tâches de suivi jusqu'à la revérification et suivez les tendances qualité.
---

À l'issue de chaque test qualité, le serveur Studio compile directement les sorties brutes des outils en un rapport de livraison global et des rapports détaillés par dimension, puis regroupe automatiquement les constats par cause racine dans des tâches de suivi afin de boucler le cycle entre vérification et correction.

## Conclusions du rapport de livraison

Ouvrez n'importe quelle exécution terminée dans **Quality › Testing issues** pour consulter le rapport de livraison en haut de la tâche. Vérifiez le périmètre testé, le commit évalué et les dimensions exécutées, puis examinez la conclusion globale de chaque dimension :

![Examinez le rapport de livraison puis validez le test ou demandez des ajustements](https://static-docs.nocobase.com/studio-en-quality-report-20261111-normal-2x.webp)

| Conclusion de dimension | Signification |
| --- | --- |
| Passed | Toutes les vérifications ont été exécutées et respectent leurs critères de réussite |
| Issues found | Au moins une vérification n'a pas satisfait son standard |
| Partially unverified | Aucun échec n'a été relevé, mais certaines vérifications n'ont pas pu aboutir faute d'environnement, de jeu de données ou de sortie d'outil |
| Unverified | Aucun résultat de test exploitable n'a été produit pour cette dimension |

L'absence de résultat ne signifie jamais l'absence de défaut. Ni les éléments **Unverified** ni les éléments **Not applicable** ne sont comptabilisés comme réussis.

## Détails et preuves par dimension

Cliquez sur n'importe quelle dimension dans le rapport de livraison pour consulter son rapport détaillé et ses pièces jointes de preuves brutes :

| Dimension | Contenu du rapport détaillé |
| --- | --- |
| Fonctionnel (Functional) | Résultats de vérification des tâches, résultats des scénarios clés, résultats des tests automatisés et analyse de cause racine des échecs (en distinguant la couverture par tests automatisés de la vérification directe par agent) |
| Permissions (Permissions) | Constats d'accès non autorisés, preuves requête/réponse, vérifications non effectuées avec leur motif, couverture par rôle/identité et comparaison avec l'exécution précédente |
| Sécurité (Security) | Audit de dépendances et avis de sécurité, détections de secrets exposés, anomalies issues de la revue sécurité du code source et alertes d'analyse passive OWASP ZAP |
| Performances (Performance) | Mesures de chargement de page, latences et tailles de réponses API, nombre et durées des requêtes en base de données, et éléments dépassant le budget |
| Qualité du code (Code quality) | Nombre total de constats et répartition par catégorie, ainsi que problèmes nouvellement introduits et résolus par rapport au commit de référence |
| Expérience utilisateur (User experience) | Nombre de pages réussies, en échec et non vérifiées ; dépliez n'importe quelle page pour voir les règles enfreintes, les valeurs mesurées, les captures annotées et les pistes de correction |

Les rapports incluent également une ventilation des temps par étape, les principaux goulots d'étranglement et des recommandations étayées par les mesures pour accélérer les prochaines exécutions. Pour les tests Projet et les tests Personnalisés couvrant toute la base de code, l'onglet **Scenarios** du rapport Fonctionnel recense les scénarios clés ajoutés, modifiés ou supprimés durant cette exécution (ou l'inventaire initial lors du premier test).

![Consultez les constats détaillés par dimension et les preuves brutes de test](https://static-docs.nocobase.com/studio-en-quality-dimension-20261111-normal-2x.webp)

Dépliez n'importe quel scénario ou point de contrôle pour consulter son résultat individuel :

- **Passed** : les preuves mesurées confirment le comportement attendu.
- **Failed** : le comportement observé s'écarte de l'attendu, avec une description et des preuves de reproduction.
- **Unverified** : un environnement, un compte de test ou des données préalables manquants ont empêché la vérification.
- **Not applicable** : hors périmètre de cette exécution ; compté ni comme réussi ni comme échoué.

## Valider les résultats de test

Une fois que vous avez vérifié que le périmètre testé est complet, que les preuves clés sont vérifiables et que chaque constat est suivi par une tâche dédiée, cliquez sur **Accept** sur la tâche de test. Si des scénarios importants ou des preuves manquent, demandez des modifications en précisant ce qui doit être complété.

Valider une tâche de test confirme que vous approuvez les constats de l'exécution — cela ne signifie pas que les tâches de suivi associées sont déjà résolues.

<span id="follow-ups"></span>

## Tâches de suivi et revérification

Les constats sont regroupés par cause racine et enregistrés automatiquement comme tâches de suivi reliées au test et à la dimension d'origine, puis centralisés dans **Quality › Follow-ups**. Les nouvelles tâches de suivi sont automatiquement affectées au responsable de la tâche de test afin d'intégrer immédiatement le workflow habituel de développement et de revue.

![Tâches de suivi reliées à leurs tests et dimensions d'origine](https://static-docs.nocobase.com/studio-en-quality-follow-ups-20261111-normal-2x.webp)

| Type de suivi | Ce qu'il suit |
| --- | --- |
| Defect | Échec fonctionnel confirmé, accès non autorisé, risque de sécurité ou violation d'une règle UX obligatoire, avec preuves de reproduction |
| Question | Règle métier ambiguë ou comportement attendu nécessitant un arbitrage humain |
| Test data | Comptes, rôles ou enregistrements métier manquants afin que les contrôles non vérifiés puissent s'exécuter la prochaine fois |
| Code cleanup | Fonctions à forte complexité, code dupliqué, code inutilisé et dépendances circulaires (nouveaux ou préexistants) |
| Performance | Pages, endpoints ou requêtes SQL lentes dépassant le budget, regroupés par cause commune |
| Dependencies | Paquets vulnérables regroupés par dépendance en vue d'une mise à jour ou d'un remplacement |

Si une tâche de suivi ouverte couvre déjà la même cause racine, Studio la réutilise au lieu de créer un doublon. Si l'équipe décide qu'un constat ne justifie pas de modification, annulez sa tâche de suivi avec une justification claire : le rapport de test affiche alors l'élément séparément avec son motif d'annulation et l'exclut du décompte des échecs.

Cycle correction et revérification :

1. Implémentez, relisez et fusionnez le correctif sur la tâche de suivi.
2. Lancez un test Release, Project ou Custom couvrant le périmètre concerné.
3. Vérifiez dans les résultats de la nouvelle exécution que le scénario ou constat initial passe désormais.

La clôture ou l'annulation d'une tâche de suivi ne modifie jamais les rapports historiques ; les rapports passés conservent leurs preuves mesurées d'origine, tandis que les corrections apparaissent dans les exécutions suivantes.

<span id="metrics"></span>

## Métriques et tendances

Ouvrez **Quality › Metrics** et filtrez par type de test pour suivre l'évolution des métriques clés des six dimensions sur les exécutions récentes. Cliquez sur n'importe quelle métrique pour descendre jusqu'aux tâches de test, scénarios ou constats de suivi sous-jacents.

![Visualisez les métriques et tendances par dimension sur les dix dernières exécutions filtrées par type de test](https://static-docs.nocobase.com/studio-en-qualitymetrics-20261218-814c3d81ee.webp)
