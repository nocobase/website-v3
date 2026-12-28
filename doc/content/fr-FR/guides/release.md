---
title: Mettre en production
metaDescription: "En prenant le lancement de l'inventaire des équipements comme exemple, déployez sur l'environnement de staging hébergé par Studio après fusion pour que l'équipe teste d'abord, sélectionnez les tâches de cette version parmi celles en attente de publication et créez le tag dans le dépôt, puis déployez sur votre propre serveur avec le guide de déploiement de Studio et consignez la version en production."
deprecated: true
---

Maintenant que le projet est dans Studio, chaque étape de mise en ligne apparaît sur la page **Releases** du projet : dans quel environnement se trouve une évolution, quelles tâches composent cette version et quelle version tourne en production.

Studio héberge uniquement les environnements d'aperçu (Preview) et de préproduction (Staging). La production s'exécute sur votre propre serveur. Studio ne s'y connecte pas : il fournit simplement un guide de déploiement et enregistre la version déployée en production.

| Étape | Où elle s'exécute | Moment de mise à jour |
| --- | --- | --- |
| Preview | Hébergé par Studio | À chaque PR, déjà configuré dans [Intégrer le projet dans Studio](bring-into-studio.md) |
| Staging | Hébergé par Studio | Après chaque fusion, construit et déployé par la CI |
| Release | Le dépôt de code | Lorsque vous créez dans le dépôt un tag correspondant à une ligne de version |
| Production | Votre serveur | Déployez à l'aide du guide de déploiement, puis enregistrez la version dans Studio |

![La page Releases du projet : les étapes Preview, Staging, Release et Production, avec les tâches en attente de publication en dessous](https://static-docs.nocobase.com/20261030-studio-project-releases.webp)

## 1. Déployer en staging après fusion

L'environnement de staging permet à l'équipe de tester les évolutions avant la mise en production. Un administrateur ajoute des environnements hébergés dans **Hosted environments**. Consultez [Environnements de déploiement](../studio/admin/environments.md).

Ouvrez la page **Releases** du projet `itam-lite` et cliquez sur **Deployment guide** dans la colonne **Staging**. Saisissez `itam-lite-staging` comme identifiant d'application, choisissez l'environnement de staging, puis cliquez sur **Connect CI** sur la ligne **Connect CI**. Dès lors, la CI du dépôt construit et téléverse un artefact après chaque fusion et le déploie sur staging.

![Déploiement sur staging : confier l'opération à un agent, connecter la CI ou exécuter les commandes soi-même](https://static-docs.nocobase.com/20261030-studio-staging-deploy.webp)

Une fois la CI connectée, fusionnez une autre PR pour voir staging se mettre à jour. Demandez à Xu Ning (collègue métier) de dérouler le processus réel sur staging : lancer un inventaire sur un emplacement, demander au support IT de vérifier quelques équipements, clôturer l'inventaire et examiner le bilan ainsi que la liste des écarts. Si quelque chose ne va pas, créez une nouvelle tâche dans Studio.

**Terminé lorsque** : la colonne **Staging** de la page **Releases** affiche la version en cours d'exécution sur staging et Xu Ning a mené un inventaire complet sur staging.

## 2. Examiner les tâches en attente de publication

La section **Pending release** en bas de la page **Releases** liste les tâches terminées mais pas encore publiées, et la colonne **Where it is** précise si chacune est **In staging** ou **Not deployed yet**. Avant de publier une version, consultez cette liste pour savoir exactement ce qui partira en production. Elle affiche actuellement les tâches d'inventaire et de mise au rebut des équipements.

## 3. Configurer une ligne de version

Une ligne de version (release line) détermine quels tags correspondent à une version publiée, par exemple `v*`. Ouvrez **Settings › Code repositories** dans le projet, modifiez **Release lines** pour `itam-lite` et saisissez `v*`. Sans ligne de version, la colonne **Release** vous demande d'en configurer une au préalable.

## 4. Créer le tag et publier la version

Dans la colonne **Release**, cliquez sur **How to publish** :

1. Choisissez le dépôt `itam-lite` et la ligne de version `v*`.
2. Sous **Based on staging environment**, choisissez l'environnement de staging que vous venez de configurer. Le commit cible correspond alors à celui qui tourne sur staging.
3. Vous pouvez modifier le **Suggested tag**, par exemple en `v1.1.0`.
4. Vérifiez **Included issues** ainsi que les tâches non incluses, et confirmez que l'inventaire et la mise au rebut des équipements figurent bien dans la version.
5. Cliquez sur **Copy commands** et exécutez les commandes dans le dépôt `itam-lite`.

![Publication d'une version : choisir la ligne de version et l'environnement de staging, vérifier les tâches incluses et copier les commandes de tag](https://static-docs.nocobase.com/20261030-studio-publish-pending.webp)

Une fois le tag poussé, Studio le détecte et met à jour les tâches incluses.

**Terminé lorsque** : le dépôt possède le tag `v1.1.0`, la colonne **Release** affiche cette version, et les tâches d'inventaire et de mise au rebut n'apparaissent plus sous **Pending release**.

## 5. Déployer sur votre serveur

Dans la colonne **Production**, cliquez sur **Deployment guide**, sélectionnez la version `v1.1.0`, puis choisissez **Docker** ou **Installer** selon votre serveur. La Partie 1 utilisait Docker : choisissez donc Docker.

Nous recommandons **Let your agent deploy it** : copiez le prompt dans votre agent de code. Celui-ci doit disposer d'un accès SSH au serveur. Il télécharge l'artefact, construit l'image, génère la configuration, sauvegarde la base de données avant la mise à niveau, puis vérifie que l'application répond correctement.

![Le guide de déploiement : choisir la version et la méthode, puis transmettre le prompt à votre agent](https://static-docs.nocobase.com/20261030-studio-deploy-guide.webp)

Une fois le déploiement terminé, cliquez sur **I have deployed it — record as v1.1.0**. La colonne **Production** affiche désormais la version exécutée en production ainsi que son éventuel retard par rapport à la dernière version.

> [!NOTE] Votre première mise en production dans Studio
> Tant qu'aucune version n'est enregistrée en production, le guide de déploiement fournit les commandes d'une première installation. Comme `itam-lite` a déjà été déployé dans la Partie 1, ajoutez cette précision dans le prompt transmis à votre agent de code : `itam-lite` tourne déjà sur le serveur, traite donc l'opération comme une mise à niveau, sauvegarde d'abord la base de données et conserve la configuration ainsi que les données existantes.

Seul le responsable de projet peut consulter le guide de déploiement et enregistrer la version déployée.

**Terminé lorsque** : la production d'`itam-lite` exécute `v1.1.0`, la colonne **Production** consigne cette même version et le gestionnaire d'actifs peut lancer le premier inventaire trimestriel en production.
