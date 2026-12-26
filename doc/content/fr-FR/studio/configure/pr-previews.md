---
title: Prévisualisations de PR
metaDescription: Configurez la création des builds de prévisualisation de PR par agents ou via la CI, ouvrez et relancez les déploiements de prévisualisation, et ignorez les prévisualisations lorsqu'elles sont inutiles.
---

Lorsque les prévisualisations de PR sont activées, Studio déploie automatiquement une application de prévisualisation fonctionnelle et accessible pour chaque pull request ouverte, puis affiche le lien de prévisualisation et les identifiants initiaux directement sur la page de la tâche. Chefs de produit, parties prenantes et ingénieurs peuvent ainsi tester le comportement réel avant la fusion. La méthode de build des prévisualisations de chaque dépôt est indépendante de sa source de [Vérifications](checks.md).

![Ouvrir une prévisualisation de PR depuis une tâche ou copier les identifiants du compte initial](https://static-docs.nocobase.com/studio-en-preview-20261218-4281944573.webp)

## Choisir une méthode de build

Ouvrez **Settings › Code repositories** dans votre projet, cliquez sur **Edit** sur la ligne **Preview environment** du dépôt cible, sélectionnez une méthode de build, puis enregistrez :

| Méthode de build | Idéale pour | Publication des prévisualisations |
| --- | --- | --- |
| Build par agent | Projets sans CI ou équipes souhaitant que l'Agent d'exécution vérifie lui-même la prévisualisation | L'agent empaquette l'application selon le répertoire, la commande de build et le chemin d'artefact décrits dans le `README` ou `AGENTS.md` du dépôt, puis publie via `nb-studio deploy --preview --file <package-path>` |
| Build CI | Dépôts exécutant déjà GitHub Actions, Jenkins ou un autre pipeline CI | La CI construit le paquet de déploiement pour chaque PR et le publie via la CLI à l'aide d'une clé CI de dépôt (qui peut réutiliser votre clé de vérification CI externe) |
| Ne pas construire | Bibliothèques, scripts ou dépôts ne nécessitant pas d'application de prévisualisation dédiée | Studio ne crée pas d'application de prévisualisation pour ce dépôt |

![Choisir indépendamment la méthode de build sous Preview environment](https://static-docs.nocobase.com/studio-guide-en-preview-20261127-ad12d3e0f876.webp)

Lorsqu'une tâche crée une application de prévisualisation pour la première fois en mode **Agent build**, l'initiateur de la tâche doit disposer du droit de création d'applications. Si l'environnement hébergé de prévisualisation cible déclare sa plateforme d'exécution et sa version de Node.js, Studio génère automatiquement les commandes de build adaptées à cette architecture cible — conservez les options `--target` et `--node-version` même si votre exécuteur CI tourne sur un autre système d'exploitation ou une autre architecture.

## Publier des prévisualisations depuis la CI

### GitHub Actions

1. Sélectionnez **CI build** et passez sur **GitHub Actions workflow**. Choisissez les événements déclencheurs de PR et l'environnement hébergé de prévisualisation cible, renseignez le répertoire de l'application (`.` pour la racine du dépôt, ou un chemin relatif comme `apps/shop`), puis confirmez l'identifiant d'application.
2. Confiez le prompt généré à un agent de code ayant accès en écriture au dépôt, ou dépliez la procédure manuelle pour ajouter le fichier de workflow sous `.github/workflows/`. Enregistrez la clé CI du dépôt sous le nom `NB_STUDIO_API_KEY` dans les secrets Actions du dépôt.
3. Ouvrez ou mettez à jour une PR. Une fois le build publié, vérifiez l'application déployée et le commit dans l'onglet **Build history** du dépôt.

![Consulter la clé CI du dépôt et la configuration du pipeline sous CI build](https://static-docs.nocobase.com/studio-guide-en-ci-build-20261127-a2f2cc4abfa1.webp)

### Jenkins ou autre CI

1. Passez sur l'onglet **Other CI** et copiez l'extrait de build et de publication dans votre pipeline de PR. Configurez `NB_STUDIO_URL` et `NB_STUDIO_API_KEY`, installez `nb-studio` sur l'exécuteur, puis authentifiez-vous :

   ```sh
   printf '%s' "$NB_STUDIO_API_KEY" | nb-studio login --server "$NB_STUDIO_URL" --api-key-stdin
   ```

2. Définissez respectivement `PR`, `SHA` et `CI_RUN_URL` avec le numéro de la pull request, le SHA du dernier commit et l'URL du journal de build. Le script signale d'abord l'état du build et vérifie auprès de Studio si la PR nécessite réellement une prévisualisation.
3. Placez la commande de build de votre projet dans la branche conditionnelle (par exemple `pnpm build --target linux-arm64-musl --node-version 24 --tar` pour un hôte de prévisualisation Alpine Linux ARM64 sous Node.js 24, en faisant pointer `--file` vers `storage/exports/dist.tar.gz`). Conservez intacte la vérification conditionnelle afin que la CI ignore la construction et le déploiement lorsque Studio indique que la prévisualisation est ignorée.

<span id="pr-previews"></span>

## Ouvrir et relancer des prévisualisations

**Vérifier dans une prévisualisation en direct** :

1. Ouvrez l'onglet **Code & previews** de la tâche et repérez la PR concernée.
2. Vérifiez que le commit de la prévisualisation déployée correspond bien au dernier commit de la PR ; si de nouveaux commits ont été poussés, attendez le build actualisé avant de tester.
3. Ouvrez l'application de prévisualisation. Si une authentification est requise, les membres disposant du droit d'édition sur la tâche peuvent cliquer sur **Account** sur la ligne de la PR en haut de la tâche pour copier les identifiants administrateur initiaux.

Parcourez le rapport de livraison dans l'application de prévisualisation, puis retournez sur [Réceptionner et fusionner](../use/accept.md) pour approuver ou demander des modifications. En mode **Agent build**, lorsqu'une tâche nécessite une prévisualisation, l'agent empaquette les plugins et données d'exemple vérifiés localement, déploie la prévisualisation et s'y connecte pour la contrôler. Studio exige que chaque PR ouverte liée à la tâche dispose d'une prévisualisation à jour pour son dernier commit avant que la tâche puisse être soumise à réception.

**Mise en veille et nettoyage automatique** : les applications de prévisualisation inactives s'arrêtent ou passent automatiquement en veille prolongée pour libérer la mémoire de l'hôte et se réveillent à la visite suivante (le réveil après veille prolongée prend légèrement plus de temps car les fichiers extraits sont préparés à nouveau). Dès qu'une PR est fusionnée ou fermée, son application de prévisualisation est nettoyée automatiquement — consultez [Environnements](../admin/environments.md#preview-lifecycle) pour les règles de cycle de vie.

**Dépanner et relancer un déploiement** : en cas d'échec de déploiement d'une prévisualisation, ouvrez **Code & previews** pour consulter l'erreur. S'il manque une variable d'environnement, ajoutez-la puis relancez. Si vous venez de changer de méthode de build, téléversez un nouveau paquet via la nouvelle méthode. En mode **Agent build**, vous pouvez aussi communiquer l'identifiant de la tâche à un agent en session privée pour publier ou relancer, ou exécuter `nb-studio preview status` et `nb-studio preview retry` depuis la CLI (voir [CLI nb-studio](../reference/cli.md)).

## Ignorer les prévisualisations

Pour les modifications de documentation, refactorisations internes ou autres changements ne nécessitant pas d'application de prévisualisation active, ignorez la prévisualisation au niveau de la tâche ou de la PR :

- **Ignorer par tâche** : tout membre disposant du droit d'édition de tâche peut activer **No preview required** dans les propriétés de la tâche (toute prévisualisation existante reste accessible). En mode **Agent build**, la soumission à réception n'exige plus de prévisualisation à jour. En mode **CI build**, le workflow généré saute automatiquement le build et le déploiement au déclenchement suivant (si une même PR est liée à plusieurs tâches, activer cette option sur l'une d'elles suffit pour que la CI ignore le build).
- **Ignorer par PR** : ajoutez l'étiquette `no-preview` à la pull request sur votre plateforme Git ; le pipeline CI ignorera également la construction d'une prévisualisation pour cette PR.
