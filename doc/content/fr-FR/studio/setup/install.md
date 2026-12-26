---
title: Déploiement en production
metaDescription: Déployer NocoBase Studio sur le serveur de votre équipe à l'aide d'un agent de code local ou de Docker Compose, configurer un proxy inverse HTTPS et vérifier la première connexion.
---

Pour un usage en équipe, déployez le serveur Studio et les hôtes Runner sur des machines distinctes derrière un proxy inverse HTTPS. Vous pouvez confier l'installation et la vérification à un agent de code local via SSH, ou déployer manuellement avec Docker Compose.

Si vous souhaitez simplement évaluer Studio sur votre poste personnel avant de passer en serveur, consultez [Essai local rapide](quick-try.md). Les membres d'équipe ayant déjà reçu une invitation peuvent ignorer le déploiement et consulter directement [Membres et rôles](../admin/members-and-roles.md).

## Prérequis

- **Dimensionnement serveur** : démarrez avec au moins 4 vCPU, 16 Go de RAM et 100 Go+ de disque pour le serveur Studio, et 16 vCPU, 32 Go de RAM et 200 Go+ de disque pour chaque hôte Runner. Voir [Dimensionnement matériel et capacité](hardware.md).
- **Socle logiciel** : Docker et Docker Compose installés sur le serveur cible. Les images prennent en charge Linux `amd64` et `arm64`, et une instance unique ne requiert pas Redis. Vous pouvez réutiliser une instance PostgreSQL, un proxy inverse, un stockage objet ou un service d'e-mail existants.
- **Domaine et HTTPS** : un nom de domaine pour votre équipe et un proxy inverse assurant le relais WebSocket.
- **Image par défaut** : l'édition Community utilise `nocobase/studio-ce:latest` (en environnement hors ligne, chargez d'abord l'archive de l'image avec `docker load -i <archive>`).

<span id="start-the-services"></span>

## Installer et démarrer

Choisissez entre le déploiement automatisé par un agent de code local ou la mise en place manuelle avec Docker Compose.

### Déployer avec un agent de code local (recommandé)

Si votre agent de code local peut joindre le serveur cible en SSH, confiez-lui directement le déploiement :

```prompt
Lis https://docs.nocobase.com/fr-FR/studio/setup/install/ et déploie NocoBase Studio sur le serveur <alias SSH ou hôte> avec Docker Compose :
1. Vérifie Docker et Compose, crée le répertoire de déploiement et extrais le modèle config.yml.
2. Génère une clé de chiffrement aléatoire et un mot de passe de base de données, désactive le JIT PostgreSQL comme documenté et applique les permissions de fichiers pour UID 1000.
3. Configure un proxy inverse HTTPS avec prise en charge WebSocket pour https://<votre-domaine>.
4. Démarre les services, puis vérifie le point de contrôle de santé et la page de connexion. Présente-moi le résumé de configuration prévu pour validation avant d'appliquer les modifications.
```

### Déployer manuellement avec Docker Compose

L'exemple ci-dessous déploie Studio Community Edition avec un nouveau conteneur PostgreSQL.

**1. Préparer les répertoires et la configuration**

```bash
mkdir -p studio/storage
cd studio

docker run --rm --entrypoint cat nocobase/studio-ce:latest \
  /app/config.example.yml > config.yml

openssl rand -hex 32
```

Éditez `config.yml` et fusionnez les sections suivantes dans les blocs correspondants du modèle extrait (sans dupliquer de clés de premier niveau et en conservant les autres valeurs par défaut) :

```yaml
app:
  publicOrigin: http://localhost:13000
  sampleData: false

i18n:
  defaultLocale: en-US

users:
  initialAdmin:
    username: admin
    email: admin@example.com
    password: replace-with-admin-password

secrets:
  keys:
    - version: 1
      key: replace-with-generated-key

auth:
  passwordReset:
    enabled: false
  emailAndPassword:
    enabled: true
    autoSignIn: false
    disableSignUp: true

database:
  default: main
  connections:
    main:
      dialect: postgres
      host: postgres
      port: 5432
      database: replace-with-database-name
      username: replace-with-database-user
      password: replace-with-database-password
      schemaManagement: managed
      migrations:
        autoRun: true
      seeds:
        autoRun: true
```

- Définissez `app.publicOrigin` avec le schéma, l'hôte et le port utilisés par les navigateurs pour accéder à Studio (sans `/main` final).
- `users.initialAdmin` n'est pris en compte que lors du premier démarrage sur une base de données vide.
- Pour connecter une instance PostgreSQL existante, mettez à jour `database.connections.main` et retirez le service `postgres`, `depends_on` et le volume correspondant dans le fichier Compose ci-dessous.

> [!NOTE] Sauvegardez votre clé de chiffrement
> `secrets.keys` chiffre les identifiants enregistrés dans Studio. Conservez cette clé au fil des mises à jour et migrations, et sauvegardez-la au même titre que votre base de données.

Le stockage local fonctionne immédiatement avec une limite par défaut de 20 Mio par fichier. Pour basculer vers Amazon S3 ou un stockage objet compatible S3, consultez [Configuration du stockage](../reference/storage.md). Pour les e-mails d'invitation et de réinitialisation de mot de passe, voir [Notifications et push](../admin/notifications.md#invitation-email). Pour l'ensemble des options disponibles, consultez la [Référence de configuration](../reference/config.md).

**2. Créer le fichier Compose et démarrer Studio**

Créez `docker-compose.yml` dans `studio/` avec des identifiants de base de données identiques à ceux de `config.yml` :

```yaml
services:
  studio:
    image: nocobase/studio-ce:latest
    init: true
    restart: unless-stopped
    depends_on:
      postgres:
        condition: service_healthy
    ports:
      - "127.0.0.1:13000:13000"
    volumes:
      - ./config.yml:/app/config.yml:ro
      - ./storage:/app/storage

  postgres:
    image: postgres:16
    command: ["postgres", "-c", "jit=off"]
    restart: unless-stopped
    environment:
      POSTGRES_DB: replace-with-database-name
      POSTGRES_USER: replace-with-database-user
      POSTGRES_PASSWORD: replace-with-database-password
    volumes:
      - postgres-data:/var/lib/postgresql/data
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U $$POSTGRES_USER -d $$POSTGRES_DB"]
      interval: 5s
      timeout: 5s
      retries: 10

volumes:
  postgres-data:
```

> [!TIP] Désactiver le JIT PostgreSQL
> Studio exécute de nombreuses requêtes courtes pour lesquelles la compilation JIT de PostgreSQL ajoute de la latence au lieu d'accélérer l'exécution. L'option `command` ci-dessus désactive le JIT sur le conteneur fourni. Si vous utilisez une base PostgreSQL externe, exécutez `ALTER DATABASE "your_studio_database" SET jit = off;`, reconnectez-vous et vérifiez que `SHOW jit;` renvoie `off`.

Le conteneur Studio s'exécute sous l'**UID 1000**. Définissez la propriété et les permissions avant de démarrer, puis contrôlez le point de contrôle de santé :

```bash
sudo chown 1000:1000 config.yml storage
sudo chmod 600 config.yml

docker compose config --quiet
docker compose up -d
docker compose ps
curl -fsS http://localhost:13000/main/api/healthz
```

Attendez que le conteneur passe à l'état `healthy` et que le point de contrôle renvoie `"ok": true`.

## Proxy inverse et HTTPS

Le mappage de ports ci-dessus expose le port `13000` uniquement sur `localhost`. Pour l'accès de l'équipe, placez Studio derrière un proxy inverse HTTPS avec relais **WebSocket** (et relevez la limite de taille de requête du proxy si vous augmentez la taille maximale des pièces jointes dans Studio). Avec Caddy sur le même hôte :

```text
studio.example.com {
    reverse_proxy 127.0.0.1:13000
}
```

Une fois votre domaine en place, mettez à jour `app.publicOrigin` dans `config.yml` avec `https://studio.example.com` puis recréez le conteneur :

```bash
docker compose up -d --force-recreate studio
```

## Vérifier la première connexion

Ouvrez `https://<votre-domaine>/main/` et connectez-vous avec les identifiants `users.initialAdmin`.

![Connexion à Studio avec le compte administrateur initial](https://static-docs.nocobase.com/studio-en-login-20261111-normal-2x.webp)

Vous devez arriver sur une liste de projets vide, et la page de connexion ne doit afficher aucun lien d'inscription publique. Lorsque vous connecterez ensuite des runners et la CLI `nb-studio`, indiquez toujours l'URL complète incluant `/main`.

![Liste de projets vide après la première connexion](https://static-docs.nocobase.com/studio-en-ce-empty-projects-20261119-7bcc68297d.webp)

Avant d'inviter le reste de votre équipe, effectuez un rapide contrôle de bon fonctionnement :

- Téléversez une pièce jointe dans une tâche ou un commentaire, actualisez la page et téléchargez-la.
- Si la messagerie est configurée, envoyez une invitation de test et ouvrez le lien reçu.
- Si la réinitialisation de mot de passe est activée, vérifiez le parcours **Forgot password**.

Ensuite, configurez [Exploiter Studio avec un agent local](../admin/local-agent-ops.md), puis poursuivez avec [Préparer votre premier projet](new-project.md) pour connecter un fournisseur Git, mettre en ligne un runtime partagé et initialiser votre premier projet (ou connectez directement GitHub, GitLab, Gitea ou Gitee dans [Intégrations de plateformes Git](../configure/git.md)). Pour l'exploitation courante, consultez [Mise à jour et sauvegarde](../admin/upgrade-and-backup.md).

## Dépannage

| Symptôme | Points à vérifier |
| --- | --- |
| Le téléchargement de l'image expire ou renvoie une erreur d'autorisation | Vérifiez les paramètres de proxy Docker, l'accès réseau sortant et les identifiants de registre. |
| Le conteneur redémarre en boucle | Exécutez `docker compose logs --tail=100 studio` pour vérifier la connectivité à la base de données et la syntaxe YAML. |
| Configuration illisible ou répertoire de stockage non inscriptible | Vérifiez que `./config.yml` est bien un fichier (et non un répertoire créé automatiquement) et exécutez `sudo chown 1000:1000 config.yml storage`. |
| La page ne charge pas ou le callback de connexion échoue | Vérifiez que l'URL inclut `/main/`, que `app.publicOrigin` correspond à l'adresse du navigateur et que votre proxy inverse relaie bien les WebSockets. |
