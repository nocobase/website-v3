---
title: "Évaluations"
description: "NocoSupport vérifie les performances de chaque skill de l’Agent sur des cas réels à l’aide de jeux d’évaluation fixes : consultez les résultats sur la page Evaluations, comparez-les avec l’évaluation précédente et lancez des évaluations depuis l’interface ou en ligne de commande."
---

Avant et après avoir modifié un skill ou changé de modèle, vous pouvez vérifier le comportement de l’Agent avec **Evaluations**. Chaque skill dispose d’un **Eval set** fixe composé de cas tirés de tickets réels : par exemple quels tags le tri doit ajouter, quelles questions la réponse automatique doit transmettre à un humain, ou quelles sources l’investigation doit trouver. Les jeux d’évaluation se trouvent dans `ai/evals/` dans le dépôt de code.

## La page Evaluations

Accédez-y depuis **System settings › AI › Evaluations**. Chaque jeu d’évaluation affiche ce qu’il vérifie, ses cas de test et les résultats de chaque évaluation :

- **Pass rate** : la part de cas jugés corrects à chaque passe. Une évaluation n’est réussie que lorsqu’elle atteint le seuil fixé (par exemple 90 %).
- **Single-attempt pass rate** : la part de passes jugées correctes, en cumulant toutes les passes de tous les cas.
- **Size** : le nombre de cas et le nombre de passes exécutées pour chaque cas.
- Versions du **Model** et du **Skill** : le modèle et la version du skill utilisés lors de l’évaluation.

Ouvrez une évaluation pour voir le résultat de chaque passe pour chaque cas, ainsi que la section **Against the evaluation before** : lorsque le modèle, la version du skill ou le jeu d’évaluation diffère de l’exécution précédente, la différence est signalée pour vous aider à identifier l’origine d’une évolution.

Lorsque le modèle est indisponible (problème de configuration, de clé ou de quota), l’évaluation est marquée **Unverified** et n’affiche aucun score.

![La page Evaluations, affichant le dernier taux de réussite de chaque skill ainsi que les évaluations précédentes](https://static-docs.nocobase.com/v3/apps/support/evaluations.webp)

## Lancer des évaluations

Les personnes disposant de la permission **Run evaluations** peuvent lancer une évaluation depuis la page **Evaluations** : choisissez un modèle et le nombre de passes à exécuter par cas (de 1 à 10). Par défaut, seuls les superviseurs disposent de cette permission.

Les développeurs peuvent également lancer une évaluation en ligne de commande, par exemple :

```bash
pnpm nocobase app eval-triage --runs 3
```

Chaque skill possède sa propre commande : `eval-triage`, `eval-auto-reply`, `eval-grouping`, `eval-group-brief`, `eval-insight`, `eval-translation`, `eval-brief`, `eval-reply-draft`, `eval-assistant` et `eval-investigation`. Les résultats apparaissent également sur la page **Evaluations**.

Les évaluations appellent le modèle réel et sont facturées à l’usage.

## Quand lancer une évaluation

- **Avant et après la modification d’un skill** : lancez une évaluation avant de modifier un skill dans **System settings › AI › Skills**, puis une autre après pour comparer.
- **Avant et après un changement de modèle** : avant de changer de modèle sur la [page Agent](agents.md#basics), lancez une évaluation avec le nouveau modèle.
- **Après avoir repéré un problème** : les développeurs peuvent transformer une erreur signalée par les utilisateurs en un nouveau cas dans le jeu d’évaluation afin qu’elle ne se reproduise plus.
