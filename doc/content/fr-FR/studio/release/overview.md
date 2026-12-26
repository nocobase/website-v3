---
title: Versions et livraisons
metaDescription: Suivre les aperçus de PR, les déploiements de test, les pistes de versions par tags Git et les artefacts de build sur la page Releases, obtenir les guides de déploiement en production, enregistrer les versions en ligne et gérer les retours arrière.
---

La page **Releases** du projet regroupe toute la chaîne de livraison post-fusion en un seul endroit. Consultez les aperçus de PR, ce qui tourne actuellement dans les environnements de test, les pistes de versions issues des tags Git et les artefacts de build — puis enregistrez votre version en production une fois déployée sur votre propre infrastructure afin que chacun sache quelles tâches terminées sont déjà en ligne et lesquelles restent en attente de mise en production.

![Suivre les aperçus de PR, les déploiements de test et la livraison des versions d'un projet](https://static-docs.nocobase.com/studio-en-project-releases-20261111-normal-2x.webp)

## Chaîne de livraison

Ouvrez **Releases** depuis la barre latérale et sélectionnez un projet pour suivre la livraison sur quatre étapes :

| Étape | Ce qu'elle affiche | Action principale |
| --- | --- | --- |
| Preview | Applications d'aperçu isolées et état du build pour chaque PR | Vérifier les modifications avant fusion ; voir [Aperçus de PR](../configure/pr-previews.md) |
| Test | Le commit ou la version actuellement exécuté dans chaque application de test | Valider les changements intégrés après fusion ; voir [Environnements](../admin/environments.md) |
| Release | Versions issues des tags Git regroupées par piste de version, avec leurs artefacts déployables | Générer les commandes de publication, télécharger les artefacts ou déployer en test |
| Production | La version en production déclarée par votre équipe | Obtenir les guides de déploiement et [enregistrer la version en production](#record-a-production-version) après déploiement |

Studio héberge les applications d'aperçu et de test, tandis que **la production tourne sur vos propres serveurs — Studio se contente d'enregistrer la version active**. Les responsables de projet reçoivent des rappels concernant les changements en attente, tandis que les échecs de déploiement et les validations d'environnements protégés arrivent dans la [Boîte de réception](../use/my-tasks.md#inbox).

## Configurer les pistes de versions

Studio détecte automatiquement les versions à partir des tags Git et calcule quelles tâches chaque version embarque. Les pistes de versions (*version tracks*) définissent quels tags appartiennent à une même lignée de versions.

![Inspecter les versions, les tâches incluses et les artefacts de build déployables](https://static-docs.nocobase.com/studio-en-versions-20261111-normal-2x.webp)

1. Ouvrez **Project Settings › Code repositories** et modifiez **Version tracks**.
2. Choisissez un préfixe suggéré d'après les tags existants de votre dépôt, ou saisissez un motif générique se terminant par `*` (par exemple `v*` ou `release-beta/*`).
3. Un dépôt peut comporter plusieurs pistes de versions tant que leurs motifs ne se chevauchent pas. Activez le masquage de préfixe pour obtenir des libellés plus lisibles (par exemple afficher `release-beta/1.2.0` sous la forme `1.2.0`).

Si votre dépôt ne contient encore aucun tag, poussez votre premier tag de version pour lancer le suivi. Toute modification ultérieure des règles de piste recalcule automatiquement l'appartenance des tâches aux versions, tout en préservant les artefacts existants et l'historique des déploiements.

## Créer des versions et associer des artefacts

### Créer et pousser un tag de version

1. Sélectionnez votre projet sur la page **Releases** et cliquez sur **How to release**.
2. Choisissez la piste de version, la branche cible et le commit à publier (vous pouvez sélectionner le commit exécuté dans une application de test ou coller un SHA de commit complet).
3. Passez en revue la liste des tâches incluses dans cette version ainsi que les tâches terminées qui n'y figurent pas encore.
4. Confirmez le numéro de version, copiez les commandes Git générées, puis créez et poussez le tag dans votre dépôt.

Studio détecte les nouveaux tags poussés via les webhooks et la synchronisation planifiée. Avant de publier une version, vous pouvez lancer un [test de version](../quality/runs.md) sur les tâches en attente et examiner son rapport ainsi que les anomalies ouvertes avant la mise en ligne.

### Associer les artefacts de build et suivre les éléments en attente

Chaque version peut être liée à une archive applicative (*tarball*) ou à une image de conteneur :

- **Archive applicative** : compilée avec `pnpm build --tar` pour les applications NocoBase — idéale pour un déploiement sur l'hôte applicatif partagé de Studio ou pour une installation sur un serveur de production avec l'installeur.
- **Image de conteneur** : construite et poussée vers un registre par votre pipeline CI ou un agent de code — idéale pour les environnements de test Docker ou les plateformes de conteneurs en production.

Ouvrez n'importe quelle version pour consulter les artefacts liés, télécharger les archives ou déclencher un déploiement de test. La vue **Pending release** recense les tâches terminées qui n'ont pas encore atteint la production et indique si chacune est déjà déployée dans un environnement de test.

## Guide de déploiement en production

Sélectionnez un projet dans **Releases** et ouvrez **Deployment guide** depuis la carte Production. Les responsables de projet choisissent une version disposant d'un artefact disponible pour générer les commandes de première installation ou de mise à jour — ou copier un prompt prêt à l'emploi destiné à un agent de code local :

![Obtenir les instructions de déploiement en production et enregistrer la version en ligne](https://static-docs.nocobase.com/studio-en-production-guide-20261111-normal-2x.webp)

| Méthode | Environnement cible | Action effectuée |
| --- | --- | --- |
| Docker | Docker et Compose | Construit une image à partir de l'artefact ou récupère une image enregistrée, puis démarre l'application |
| Installer | Node.js 24 et PM2 | Installe ou met à jour l'application à l'aide de `@nocobase/app-installer` |

Nous vous recommandons de construire les images et d'exécuter les déploiements au sein de votre propre infrastructure afin que la configuration de production, les bases de données et les secrets restent entièrement sous votre contrôle. Sauvegardez toujours votre base de données de production avant une mise à jour, puis vérifiez la connexion et les parcours métier critiques après déploiement.

Pour automatiser l'exécution, confiez le guide de déploiement à un agent de code local ayant accès à votre serveur de production. Studio lui-même ne déploie jamais directement en production.

<span id="record-a-production-version"></span>

## Enregistrer une version en production

Une fois votre environnement de production déployé et vérifié, enregistrez la version déployée en bas du guide de déploiement — ou choisissez **Record as production version** dans le menu d'actions supplémentaires de la version.

Studio calcule quelles tâches terminées sont présentes dans ce commit Git et les marque comme actives en production. Cet enregistrement consigne simplement la version de production confirmée par l'équipe et ne déclenche aucun déploiement.

## Recalcul lors d'un retour arrière en production

Si vous devez revenir à une version antérieure en production, procédez dans l'ordre suivant :

1. Restaurez l'image de conteneur précédente sur votre serveur de production, ou revenez à la version cible à l'aide de l'installeur.
2. Si la mise à jour comportait des migrations de base de données, restaurez également votre sauvegarde de base de données antérieure à la mise à jour.
3. Une fois la production vérifiée et rétablie, enregistrez le numéro de version restauré dans Studio.

Studio recalcule immédiatement la filiation des commits par rapport à la version enregistrée en production : les changements qui ne figurent plus dans la version active perdent leur marqueur de production et reviennent dans **Pending release**, tandis que le statut **Done** de chaque tâche reste inchangé.
