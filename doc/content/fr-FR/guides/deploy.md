---
title: Déployer l'application
metaDescription: "Demandez à l'agent de construire une image itam-lite à partir du Dockerfile de l'application et de la lancer sur un serveur avec Docker Compose ; configuration, données et image restent séparées, et une fois en ligne l'application fonctionne en toute autonomie."
---

Pendant le développement, itam-lite tourne avec `pnpm dev` sur la base de données de développement. Ce chapitre la déploie sur un serveur avec Docker, où elle s'exécute en toute autonomie. L'application embarque un `Dockerfile` et la Skill de déploiement `nocobase-deployment`, que l'agent suit automatiquement. Pour choisir entre Docker et PM2, consultez [Choisir une méthode de déploiement](../core/deployment/choose-a-deployment-method.md).

## 1. Préparer le serveur

Vous avez besoin d'un serveur Linux doté de Docker et du plugin Docker Compose, accessible en SSH depuis votre poste de développement. Définissez le répertoire de déploiement, l'URL publique et le mot de passe administrateur. Les noms de domaine, le HTTPS et le proxy inverse se configurent sur le serveur.

## 2. Demander à l'agent de déployer

Ouvrez une nouvelle session dans le répertoire `itam-lite` et remplacez les éléments entre chevrons :

```prompt
Déploie cette application avec Docker sur le serveur <utilisateur>@<adresse-du-serveur>, dans <chemin>/itam-lite, à l'adresse https://<domaine>/itam/, avec une nouvelle base de données vide.
Conserve la configuration et les données dans le répertoire de déploiement afin que la recréation du conteneur ne perde rien. Je te communiquerai le mot de passe administrateur séparément ; ne l'écris ni dans le code ni dans le rapport.
Après le déploiement, connecte-toi, crée un équipement, recrée le conteneur et confirme que l'équipement est toujours présent. Enfin, indique-moi ce qu'il reste à configurer, par exemple HTTPS.
```

Ce que l'agent a effectué :

| Étape | Action réalisée |
| --- | --- |
| Build | Compile `dist/` sur le poste de développement pour l'architecture du serveur, l'empaquette dans l'image `itam-lite:1` avec le `Dockerfile` et la transfère sur le serveur |
| Configuration | Dans le répertoire de déploiement, génère `config/config.yml` (y compris la clé secrète de l'application) via une commande de l'image, puis définit le mot de passe administrateur |
| Exécution | Écrit `compose.yml` : la configuration est montée en lecture seule sur `/app/config.yml`, `storage/` est monté sur `/app/storage` et `APP_BASE_PATH` est défini à `/itam` |
| Vérification | `config check --connect` contrôle la configuration et la connexion à la base de données, puis `up -d --wait` attend que le contrôle de santé réussisse |

Pour consulter chaque commande et le fichier Compose complet, voir [Déployer avec Docker](../core/tutorials/deploy-with-docker.md#manual-deployment).

## 3. Séparer la configuration, les données et l'image

| | Emplacement | Bonnes pratiques de conservation |
| --- | --- | --- |
| Image | `itam-lite:1` sur le serveur ou dans un registre d'images | Un tag par version ; elle peut être reconstruite à tout moment depuis le code |
| Configuration | `config/config.yml` dans le répertoire de déploiement | Contient des secrets : ne va donc ni dans le dépôt de code ni dans l'image ; sauvegardez-la avec la base de données et ne la regénérez pas |
| Données | `storage/` dans le répertoire de déploiement : base de données SQLite et fichiers téléversés | Sauvegardez-les régulièrement, et systématiquement avant chaque mise à niveau |

La nouvelle base de données contient uniquement les tables créées par les migrations, le compte administrateur initial et les trois rôles. Alice, Ben, Cathy ainsi que les équipements et demandes créés pendant le développement ne sont pas repris ; une fois en production, créez les véritables utilisateurs dans **System settings › Users** et attribuez-leur leurs rôles.

## 4. Vérifier

Ouvrez `https://<domaine>/itam/`, connectez-vous en tant qu'administrateur et créez un équipement :

![Le registre des équipements après déploiement](https://static-docs.nocobase.com/20261030-itam-lite-deploy-docker-devices.webp)

Après la recréation du conteneur par l'agent, l'équipement est toujours présent, tout comme la session de connexion.

Pour déployer une nouvelle version, construisez une image avec un nouveau tag, sauvegardez d'abord le répertoire de déploiement, puis remplacez l'image tout en conservant la configuration et les données existantes ; consultez [Publier une nouvelle version](../core/tutorials/deploy-with-docker.md#deploy-a-new-version-manually).

## 5. Consigner le déploiement

Le déploiement ne modifie aucun fichier de code. Demandez à l'agent de consigner la procédure de déploiement et les résultats de vérification dans le README.

**Terminé lorsque** : l'URL s'ouvre et l'administrateur peut se connecter ; un équipement créé avant la recréation du conteneur est toujours présent après ; `config.yml` et la base de données résident dans le répertoire de déploiement sur le serveur, et non dans l'image ni dans le dépôt de code.
