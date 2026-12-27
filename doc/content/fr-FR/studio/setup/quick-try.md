---
title: Essai local rapide
metaDescription: Démarrez en quelques minutes un environnement local NocoBase Studio Community Edition sur votre ordinateur avec un agent de code ou une seule commande, puis exécutez votre première tâche.
---

Démarrez un environnement d'essai local de NocoBase Studio Community Edition sur votre propre machine en quelques minutes — sans serveur ni nom de domaine. Pour une installation en production sur des serveurs dédiés, consultez [Déploiement en production](install.md).

## Installer et démarrer

Avant de commencer, assurez-vous que Docker (avec Compose v2) fonctionne sur votre machine, que **Node.js 24+**, **Git** et **curl** sont installés, et qu'au moins un agent de code (Claude Code, Codex, OpenCode ou Pi) est connecté. Sous Windows, exécutez l'installation dans WSL.

### Installer avec un agent de code (recommandé)

Ouvrez votre agent de code local et envoyez-lui ce prompt pour vérifier les prérequis, lancer le script d'installation et confirmer que Studio démarre correctement :

```prompt
Lis https://docs.nocobase.com/fr-FR/studio/setup/quick-try/, vérifie Docker, Node.js 24, Git et les agents de code connectés sur ma machine, exécute le script d'installation en une commande, confirme que Studio démarre proprement et retourne l'URL de connexion, l'adresse e-mail administrateur ainsi que le mot de passe initial.
```

### Installer depuis le terminal

Vous pouvez également lancer le script d'installation directement dans votre terminal :

```bash
curl -fsSL https://get.nocobase.com/studio | sh
```

<span id="install-options"></span>

Options courantes du script d'installation :

| Option | Effet |
| --- | --- |
| `--lang <locale>` | Définit la langue par défaut de l'installeur et de Studio : `en-US` (par défaut), `zh-CN`, `zh-TW`, `ja-JP`, `ko-KR`, `es-ES`, `fr-FR`, `de-DE`, `pt-BR`, `ru-RU`, `id-ID` ou `vi-VN` |
| `--mirror <registry>` | Télécharge les images de conteneur depuis un registre miroir au lieu de Docker Hub (par exemple `registry.cn-shanghai.aliyuncs.com`) |
| `--npm-registry <url>` | Définit le registre npm utilisé pour initialiser le premier projet (par exemple `https://registry.npmmirror.com/`) |
| `--dry-run` | Prévisualise les actions sans modifier votre système |
| `--uninstall` | Supprime les conteneurs, le runner et `nb-studio` tout en conservant les données dans `~/.nocobase-studio/` |
| `--purge` | Utilisé avec `--uninstall` pour supprimer intégralement `~/.nocobase-studio/` |

## Se connecter et essayer votre première tâche

Lors de la première exécution, le script génère un mot de passe administrateur aléatoire. Conservez l'URL, l'e-mail administrateur et le mot de passe initial affichés dans votre terminal (ou retournés par votre agent de code).

1. Ouvrez l'URL affichée dans votre navigateur (par défaut `http://localhost:13000/main/` — **conservez le `/main/` final**).
2. Connectez-vous avec l'adresse e-mail administrateur et le mot de passe initial.

![Connexion à Studio avec le compte administrateur initial](https://static-docs.nocobase.com/studio-en-login-20261111-normal-2x.webp)

3. Une fois connecté, Studio ouvre la session initiale présentant le plan de l'agent pour **My first project** ainsi qu'une carte de tâche suggérée dotée d'un bouton **Start**. Votre essai local est prêt.
4. Cliquez sur **Start** pour observer l'Agent coordinateur orchestrer l'implémentation, les vérifications automatisées, la revue indépendante et la livraison pour réception.

> [!TIP] Modifiez le mot de passe initial après connexion
> Cliquez sur votre avatar en haut à droite puis accédez à **Account settings › Account and security** pour changer votre mot de passe. La modification du mot de passe Studio ne modifie pas celui du serveur Gitea local.

## Ce que le script installe

Le script crée un environnement d'essai local autonome sous `~/.nocobase-studio/` :

- **Studio et base de données** : Studio Community Edition et PostgreSQL exécutés via Docker Compose.
- **Serveur Git local (Gitea)** : héberge les dépôts de vos projets d'essai, initialisé avec le même e-mail administrateur et le même mot de passe initial que Studio.
- **Runtime local** : enregistre votre ordinateur comme [runtime](../configure/runtimes.md) personnel et installe `nocobase-runner` ainsi que la CLI `nb-studio`. Sur un ordinateur portable, maintenez la concurrence à **2** ou moins pour éviter de saturer la mémoire — voir [Dimensionnement matériel et capacité](hardware.md).
- **Projet d'exemple et session initiale** : précrée **My first project** avec une application NocoBase ainsi qu'une session initiale contenant une tâche prête à démarrer.

## Configuration, mises à jour et désinstallation

| Fichier dans `~/.nocobase-studio/` | Rôle | Appliquer les modifications avec |
| --- | --- | --- |
| `config/config.yml` | Paramètres principaux de Studio (base de données, messagerie, stockage de fichiers, etc.) | `docker compose -f ~/.nocobase-studio/compose.yml restart studio` |
| `.env` | Références d'images, ports, langue par défaut, administrateur initial, `SECRETS_KEYS` et `POSTGRES_PASSWORD` | `docker compose -f ~/.nocobase-studio/compose.yml up -d` |

Relancer le script d'installation préserve vos modifications. Les variables correspondantes dans `.env` prévalent sur `config.yml`. Sauvegardez soigneusement `SECRETS_KEYS` — sans cette clé, Studio ne peut plus déchiffrer les identifiants enregistrés.

<span id="upgrade-stop-uninstall"></span>

Pour mettre à jour Studio, relancez simplement le script d'installation en une commande. Il conserve votre configuration et sauvegarde `data/` dans `backups/` avant de basculer vers les nouvelles images.

```bash
# Arrêter et redémarrer
docker compose -f ~/.nocobase-studio/compose.yml down
docker compose -f ~/.nocobase-studio/compose.yml up -d

# Désinstaller tout en conservant les données (ajoutez --purge pour supprimer aussi les données)
curl -fsSL https://get.nocobase.com/studio | sh -s -- --uninstall
```

## Dépannage

| Symptôme | Points à vérifier |
| --- | --- |
| L'installeur s'arrête pour dépendances manquantes | Installez les outils indiqués dans la sortie du terminal puis relancez le script. |
| Le runtime signale qu'aucun outil de code n'est connecté | Connectez-vous d'abord à votre outil de code dans le terminal. Pour Claude Code, déplacez les variables `ANTHROPIC_*` de votre profil shell vers `env` dans `~/.claude/settings.json`, puis cliquez sur **Recheck** sous **Agent Management › Runtimes**. |
| Le téléchargement d'image expire | Vérifiez les paramètres de proxy Docker ou l'accès réseau, ou passez `--mirror` pour utiliser un registre miroir. |
| Le conteneur redémarre en boucle | Exécutez `docker compose -f ~/.nocobase-studio/compose.yml logs --tail=100 studio` pour repérer une erreur de configuration ou un conflit de port. |
| La page de connexion ne charge pas | Vérifiez que l'URL inclut bien `/main/` et que le port `13000` n'est pas déjà occupé par un autre processus. |

Une fois votre première tâche testée, explorez [Mes sessions](../join/runner-agent.md) et [Soumettre une demande](../use/raise-a-request.md). Lorsque vous êtes prêt à passer en production, poursuivez avec [Déploiement en production](install.md).
