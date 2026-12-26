---
title: Vérifications
metaDescription: Choisissez la source des vérifications de PR pour chaque dépôt, configurez les règles d'automatisation de branche et remontez les résultats et journaux d'une CI externe dans Studio.
---

Avant toute fusion de code, Studio rassemble directement sur la page de la tâche les résultats des vérifications automatisées et les journaux de build de la pull request associée, afin que le responsable puisse tout contrôler au même endroit. La source de vérifications de chaque dépôt se configure indépendamment de sa méthode de build des [Prévisualisations de PR](pr-previews.md), ce qui vous permet d'associer Studio à l'infrastructure CI déjà utilisée par votre équipe.

## Choisir une source de vérifications

Ouvrez **Settings › Code repositories** dans votre projet, cliquez sur **Edit** sur la ligne **Checks** du dépôt cible, sélectionnez une source de vérifications, puis enregistrez :

| Source de vérifications | Idéale pour | Remontée des résultats dans Studio |
| --- | --- | --- |
| Auto-vérification par agent (par défaut) | Nouveaux dépôts ou projets sans CI dédiée pour le moment | L'Agent d'exécution lance les scripts de contrôle du projet et remonte les résultats via `nb-studio check report` |
| CI de l'hébergeur Git | Dépôts exécutant déjà GitHub Actions, GitLab CI ou un autre pipeline hébergé pris en charge | Studio lit directement les statuts de vérification depuis la PR ou MR associée |
| CI externe | Vérifications exécutées dans un système CI distinct tel que Jenkins | Le pipeline remonte ses statuts et les URL des journaux de build vers Studio au fil de l'exécution |

![Sélectionner GitHub Actions comme source de vérifications sur un dépôt](https://static-docs.nocobase.com/studio-guide-en-checks-20261127-a6340eebb255.webp)

## Règles d'automatisation de branche

Sous **Branch rules** sur la même carte de dépôt, définissez comment Studio réagit automatiquement aux résultats des vérifications et aux conflits de fusion :

- Si l'échec d'une vérification obligatoire réveille automatiquement l'Agent coordinateur pour organiser un correctif.
- Si la réussite de l'ensemble des vérifications fait automatiquement avancer la tâche à l'étape suivante.
- Si les conflits de fusion sur une PR déclenchent automatiquement leur résolution.
- Quelles vérifications sont marquées comme **Advisory** — les échecs d'une vérification consultative ne bloquent pas la fusion normale dans Studio, tandis que toute vérification non déclarée comme consultative est considérée comme obligatoire.

Les règles natives de protection de branche de votre hébergeur Git restent toujours prioritaires. Si vous désactivez le réveil automatique, publiez un commentaire sur la tâche dès que vous souhaitez inviter l'Agent coordinateur à poursuivre.

## Remonter les résultats depuis une CI externe

Après avoir sélectionné **External CI** sous **Checks**, vous pouvez copier le prompt de configuration du panneau pour qu'un agent de code local mette à jour le dépôt automatiquement, ou déplier les étapes de configuration manuelle. Avec Jenkins par exemple :

1. Générez une clé CI de dépôt dans le panneau (affichée une seule fois, valable 90 jours par défaut). Dans Jenkins, créez un identifiant **Secret text** accessible au pipeline avec l'ID `nb-studio-api-key`.
2. Validez le script généré `ci/nb-studio-check.sh` dans le dépôt et intégrez les variables d'environnement ainsi que les étapes de vérification du `Jenkinsfile` généré dans votre pipeline existant : faites pointer `NB_STUDIO_URL` vers une URL Studio joignable par l'exécuteur CI, et chargez `NB_STUDIO_API_KEY` depuis l'identifiant Jenkins créé. Si la CLI est absente de l'exécuteur, le script télécharge et installe automatiquement la version correspondante de `nb-studio` depuis `NB_STUDIO_URL`.
3. Remplacez dans chaque étape la commande de test par celle de votre projet, en donnant un nom distinct à chaque contrôle que vous souhaitez voir apparaître séparément dans Studio. Par exemple, pour remonter une vérification nommée `test` :

```bash
sh ci/nb-studio-check.sh test pnpm test
```

Le script signale l'état `pending` avant d'exécuter la commande, puis remonte le succès ou l'échec selon le code de sortie, accompagné d'un lien vers le journal de build Jenkins. Validez vos modifications, exécutez le pipeline de PR et ouvrez l'onglet **Code & previews** de la tâche pour vérifier que `test` apparaît sur le dernier commit (**Not reported yet** indique que la source configurée n'a pas encore poussé de résultat).

Pour les autres systèmes CI autonomes, basculez le panneau sur **Other CI**, conservez le même script de remontée et transmettez l'URL du journal du job via `BUILD_URL`. Si la CLI ne parvient pas à détecter automatiquement le dépôt ou le commit dans votre environnement CI, passez explicitement `--repository` et `--sha` à `nb-studio check report` dans le script.
