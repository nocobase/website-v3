---
title: Vue d'ensemble du déploiement en production
metaDescription: "Déployez vos applications NocoBase 3 de manière autonome sur vos propres serveurs : comparez Docker et PM2 (app-installer), préparez la configuration et le stockage de production, distinguez premier déploiement et mise à jour, et appliquez les principes de validation et de retour arrière."
---

Une fois votre application construite et testée en local, vous pouvez la déployer de manière autonome sur vos propres serveurs. Une application NocoBase 3 compilée est autoportante — elle ne dépend plus de votre poste de développement et sert l'ensemble du trafic quotidien directement depuis votre infrastructure.

## Choisir une méthode de déploiement

NocoBase 3 propose deux méthodes officielles de déploiement sur serveur unique : **Docker** et **PM2 (`app-installer`)**. Toutes deux peuvent être exécutées **automatiquement par un agent de code local** ou **manuellement en ligne de commande** :

| Méthode | Fonctionnement | Idéale pour | Guide |
| --- | --- | --- | --- |
| **Docker** | Construit une image de production et l'exécute via Docker Compose avec montage de la configuration et du stockage persistant | Équipes utilisant déjà des conteneurs, des registres d'images et une isolation d'environnement stricte | [Déployer avec Docker](docker.md) |
| **PM2 (`app-installer`)** | Empaquette une archive de déploiement (ou installe une app npm publiée) sur Linux ; `app-installer` gère les releases, les sauvegardes et PM2 | Équipes exécutant directement des processus Node.js sur des serveurs Linux sans conteneurs | [Déployer avec PM2 (app-installer)](pm2.md) |

Quelle que soit l'option retenue, placez un nom de domaine, HTTPS et un reverse proxy devant tout déploiement exposé au public (voir [Configurer le reverse proxy et HTTPS](reverse-proxy.md)). Pour monter en charge horizontalement sur plusieurs serveurs ou sur Kubernetes, poursuivez avec [Déploiement en cluster](../cluster/overview.md).

## Avant de déployer

Validez quatre fondamentaux avant la mise en production :

- **Code source compilable et testé** : les tests passent, `pnpm-lock.yaml` est commité et la cible de build (comme `linux-x64` ou `linux-arm64`) correspond à votre serveur. Pour PostgreSQL, MySQL ou toute autre base hors SQLite, ajoutez le pilote dans `dependencies` de production avant de compiler.
- **Plan serveur et point d'entrée** : fixez le répertoire de déploiement, le port d'écoute, le chemin de montage (`/main` par défaut) et l'origine publique (`app.publicOrigin`). Préparez votre nom de domaine, votre certificat TLS et votre reverse proxy avant l'ouverture au public.
- **Configuration et clés dédiées à la production** : initialisez un fichier `config.yml` propre au serveur, protégez les `secrets.keys` générées et ne commitez jamais de fichier contenant des secrets dans Git (voir [Configuration de l'application](../configuration.md)).
- **Stockage persistant et sauvegardes** : identifiez l'emplacement de la base de données et des fichiers téléversés (ou du stockage objet) ainsi que votre procédure de sauvegarde et de restauration.

> [!IMPORTANT]
> **Les artefacts de build ne transportent ni les données ni les secrets de développement** : ni une image Docker ni une archive `dist.tar.gz` n'embarque votre base locale de développement, vos fichiers téléversés ou vos clés de dev. Sur une base neuve, les migrations et seeds indispensables s'exécutent automatiquement, tandis que les enregistrements d'exemple, comptes de test ou rôles personnalisés créés manuellement en développement ne sont pas recopiés.

## Premier déploiement vs publication d'une nouvelle release

Lors des livraisons fonctionnelles suivantes, recompilez et mettez à jour avec la même méthode de déploiement, sans réinitialiser la configuration ni les bases de données :

| Aspect | Premier déploiement | Publication d'une nouvelle release |
| --- | --- | --- |
| **Répertoire et configuration** | Préparez un répertoire vierge ; initialisez `config.yml` et l'administrateur initial | Réutilisez le répertoire, `config.yml` et `secrets.keys` existants ; ne relancez jamais `config init` |
| **Base de données et fichiers** | Exécutez les migrations et seeds requis sur une base neuve ; vérifiez l'accès en écriture au stockage | Sauvegardez d'abord la base, la configuration et les fichiers téléversés ; prévisualisez puis appliquez les nouvelles migrations |
| **Workflow Docker** | Construire et transférer l'image → monter `config.yml` et `storage/` → démarrer Compose | Construire un nouveau tag → sauvegarder → mettre à jour le tag dans Compose et recréer le conteneur |
| **Workflow PM2** | Construire une archive `--tar` (ou utiliser `--app`) → `app-installer install` → `pm2 startup` | Construire et transférer la nouvelle archive → `app-installer upgrade` pour prévisualiser, sauvegarder et basculer de release |

Pour mettre à niveau le framework NocoBase ou des dépendances de plugins officiels, terminez d'abord la mise à niveau des dépendances et les tests de compatibilité dans le code source (voir [Mise à niveau de version](../upgrade.md)), puis déployez selon le workflow de release ci-dessus.

## Principes de vérification et de retour arrière

- **Ne vous fiez jamais aux seules sondes de santé** : un retour `ok: true` sur `/main/api/healthz` confirme uniquement que le processus est démarré. Après chaque premier déploiement ou mise à jour, vérifiez via la véritable URL publique : **connexion et persistance de session au rafraîchissement, lectures/écritures métier clés, permissions d'un utilisateur standard, téléversement/téléchargement de fichiers et persistance des données après redémarrage ou recréation du conteneur**.
- **Revenir sur le code ne revient pas sur les données** : basculer vers une ancienne image ou release restaure uniquement le code applicatif — cela **n'annule pas les migrations déjà appliquées en base et ne préserve pas les écritures postérieures à votre sauvegarde**. Conservez l'image/archive précédente, la configuration associée et des sauvegardes synchronisées de la base et des fichiers avant chaque mise en ligne.

## Documentation associée

- Déploiement par conteneurs : [Déployer avec Docker](docker.md)
- Déploiement de processus Node.js sur Linux : [Déployer avec PM2 (app-installer)](pm2.md)
- Domaine, HTTPS et proxy WebSocket : [Configurer le reverse proxy et HTTPS](reverse-proxy.md)
- Couches de configuration, store dynamique et clés maîtresses : [Configuration de l'application](../configuration.md)
- Mises à niveau du framework et passage à l'échelle : [Mise à niveau de version](../upgrade.md) et [Vue d'ensemble du déploiement en cluster](../cluster/overview.md)
