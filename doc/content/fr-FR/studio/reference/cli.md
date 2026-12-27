---
title: Référence CLI nb-studio
metaDescription: Installer et se connecter à la CLI nb-studio, gérer les profils multiserveurs et les variables d'environnement CI, découvrir les commandes dynamiques et synchroniser les Skills locales d'agent de code.
---

`nb-studio` est l'interface en ligne de commande officielle de Studio, conçue pour les agents de code locaux, les terminaux de développement, les scripts et les pipelines CI. Les commandes métier sont exposées dynamiquement par l'instance Studio connectée et s'adaptent automatiquement à la version du serveur ainsi qu'aux autorisations de l'appelant. Pour l'enregistrement d'un runner et la gestion du service, consultez la [référence CLI nocobase-runner](runner.md).

## Installer et se connecter

`nb-studio` nécessite **Node.js 24 ou une version ultérieure** sur votre machine. Le moyen le plus simple de l'installer consiste à passer par Studio : ouvrez le menu de votre avatar en haut à droite, cliquez sur **Use Studio in your agent**, puis collez les instructions générées dans votre agent de code local afin qu'il installe et autorise la CLI automatiquement. Consultez [Utiliser dans un agent de code local](../join/local-agent.md) et [Exploiter Studio avec un agent local](../admin/local-agent-ops.md).

Une fois l'installation terminée, connectez-vous depuis votre terminal par autorisation d'appareil via navigateur (en incluant le chemin de l'application, généralement `/main`) :

```bash
nb-studio login --server https://studio.example.com/main
nb-studio whoami
nb-studio skills install
```

- **Autorisation d'appareil via navigateur** : `nb-studio login` affiche un code de vérification à usage unique et ouvre la page de validation `/device` de Studio. Laissez la commande s'exécuter le temps de vérifier le code et de l'approuver dans votre navigateur. Les identifiants sont enregistrés par défaut dans le trousseau du système, restent valides pendant 7 jours et se renouvellent automatiquement en utilisation régulière.
- **Environnements sans interface graphique** : ajoutez `--no-browser` pour afficher l'URL de validation et l'approuver sur un autre appareil déjà connecté à Studio, ou utilisez `--api-key-stdin` pour fournir une clé API via l'entrée standard.
- **Vérifier l'identité et les autorisations** : exécutez `nb-studio whoami` pour consulter l'URL du serveur actif, l'utilisateur, le nom du profil, l'expiration de la session et les autorisations accordées. Exécutez `nb-studio whoami --missing` pour lister les commandes indisponibles regroupées par autorisation manquante lors du diagnostic d'erreurs `403`.
- **Se déconnecter** : exécutez `nb-studio logout` pour effacer les identifiants locaux et révoquer la session d'appareil côté serveur (les clés API fournies manuellement doivent être révoquées séparément dans Studio).

## Configuration multi-environnements

### Gérer les profils

Chaque instance Studio à laquelle vous vous connectez peut être enregistrée sous un profil nommé (le premier porte par défaut le nom `default`) :

```bash
nb-studio login --server https://staging.example.com/main --profile staging
nb-studio profile list
nb-studio profile use default
nb-studio issue search --profile staging --q login
nb-studio profile remove staging
```

En plus de l'option `--profile`, vous pouvez sélectionner un profil pour une exécution donnée à l'aide de la variable d'environnement `NB_STUDIO_PROFILE`.

### Variables d'environnement pour la CI et les scripts

Les pipelines CI et les scripts automatisés n'ont pas besoin de connexion via navigateur : il suffit de les orienter vers Studio à l'aide de variables d'environnement :

```bash
export NB_STUDIO_SERVER=https://studio.example.com/main
export NB_STUDIO_API_KEY="$STUDIO_CI_API_KEY"
nb-studio whoami --json
```

| Variable d'environnement | Description |
| --- | --- |
| `NB_STUDIO_SERVER` | URL du serveur Studio (incluant le chemin applicatif `/main`) |
| `NB_STUDIO_API_KEY` | Clé API pour l'authentification non interactive ; prioritaire sur les profils locaux enregistrés. Stockez une clé d'organisation dans le gestionnaire de secrets de votre CI — voir [Clés API](../admin/api-keys.md) |
| `NB_STUDIO_HOME` | Surcharge facultative du répertoire d'état, de configuration et de cache de la CLI (par défaut `~/.nb-studio`) |

> [!NOTE]
> La variable `NB_STUDIO_URL` présente dans certains exemples de Jenkinsfile ou de modèles CI est une variable propre au script de pipeline, et non une variable d'environnement native lue par `nb-studio`. Utilisez toujours `NB_STUDIO_SERVER` pour transmettre l'URL du serveur à la CLI elle-même.

<span id="common-commands"></span>

## Commandes courantes

Le catalogue des commandes disponibles est récupéré en temps réel pour votre identité actuelle et peut être consulté à tout moment depuis le terminal :

```bash
nb-studio docs                        # Parcourir le catalogue de commandes et les groupes disponibles
nb-studio docs issue comment add      # Inspecter les options, autorisations requises et exemples d'une commande
nb-studio issue --help                # Lister les sous-commandes d'un groupe
```

Parmi les principaux groupes de commandes figurent :

| Groupe de commandes | Rôle |
| --- | --- |
| `issue`, `comment`, `attachment` | Créer et consulter des tâches, ajouter des commentaires et gérer les pièces jointes |
| `project`, `label` | Projets, membres et étiquettes de l'espace de travail |
| `project-manager`, `agent`, `runtime` | État de répartition, configuration des agents et runtimes |
| `skill`, `variable`, `run` | Bibliothèque de Skills, variables d'exécution et historique des exécutions |
| `kb`, `memory` | Lecture/écriture dans la base de connaissances, propositions d'ingestion de pièces jointes (`kb offer`) et mémoire de projet |
| `git`, `pr`, `commit` | Dépôts, PR/MR et état des vérifications |
| `report` | Indicateurs de livraison, répartition sur les runners et statistiques d'utilisation |
| `quality` | Tests qualité, rapports, scénarios clés et métriques — voir [Gestion de la qualité](../quality/overview.md) |
| `app`, `deploy`, `preview`, `env`, `release`, `build` | Applications, remontée de builds, aperçus de PR et versions |
| `conversation` | Gestion des conversations du Runner Agent |
| `logs` | Export des journaux de diagnostic (`logs export`) et fusion locale en chronologie (`logs timeline`) — voir [Journaux de diagnostic](../admin/logs.md) |
| `user`, `access`, `api-key` | Administration des membres, des rôles et des clés API dans la limite de vos autorisations |

### Exemples d'automatisation courants

Vérifier ou relancer l'aperçu de PR d'une tâche, téléverser une archive de build en CI ou activer la complétion shell :

```bash
# Vérifier l'état et relancer l'application d'aperçu d'une tâche
nb-studio preview status --issue PM-12
nb-studio preview retry PM-12 <app-id>

# Publier un aperçu lors d'un build par agent ou d'un téléversement d'artefact CI
nb-studio deploy --preview --issue PM-12 --sha "$PR_HEAD_SHA" --file dist.tar.gz --json

# Activer la complétion shell (exemple zsh)
nb-studio completion zsh > "${fpath[1]}/_nb-studio"
```

## Options globales et codes de sortie

### Options globales

| Option | Description |
| --- | --- |
| `--json` | Émet une unique charge utile JSON structurée (`ok`, `status`, `result` ou `error`) pour l'exploitation par script |
| `--profile <name>` | Surcharge le profil actif uniquement pour cette commande |
| `-y`, `--yes` | Ignore les invites de confirmation interactives ; indispensable dans les environnements CI non interactifs pour les opérations demandant confirmation |
| `--dry-run` | Simule les modifications sans écrire ; renvoie une erreur sans envoyer de requête d'écriture si le point de terminaison ne prend pas en charge le mode simulation |
| `-q`, `--quiet` | Supprime la sortie standard en cas de succès (continue d'afficher le JSON si combiné à `--json`) |
| `--no-color` | Désactive les couleurs dans la sortie du terminal |

### Codes de sortie

Les scripts CI peuvent combiner le code de sortie du processus avec le champ `.error.code` de la sortie `--json` pour gérer les échecs proprement :

| Code de sortie | Signification |
| --- | --- |
| `0` | Succès |
| `1` | Erreur générale ou non classifiée |
| `2` | Erreur de connectivité réseau ou de transport |
| `3` | Non connecté, authentification expirée ou autorisations insuffisantes |
| `4` | Ressource cible introuvable |
| `5` | Arguments invalides ou erreur de validation des entrées (options obligatoires manquantes ou outil de code non détecté, par exemple) |
| `6` | Conflit de ressource ou contention de verrou (expiration d'un verrou lors d'une mise à jour concurrente, par exemple) |

## Mettre à jour la CLI et les Skills

`nb-studio` télécharge les mises à jour compatibles directement depuis votre instance Studio connectée, vérifie leur intégrité et synchronise automatiquement les Skills locales `nb-studio-cli` enregistrées :

```bash
nb-studio update --check   # Vérifier si le serveur propose une version plus récente
nb-studio update           # Mettre à jour la CLI et synchroniser les Skills locales enregistrées
```

### Gérer les Skills locales des outils de code

`nb-studio skills` fonctionne hors ligne sans connexion préalable et permet d'installer et de vérifier la Skill `nb-studio-cli` intégrée pour Claude Code ou Codex :

```bash
nb-studio skills install                          # Détecter automatiquement les outils locaux et installer ou mettre à jour la Skill
nb-studio skills install --tool all               # Installer pour Claude Code et Codex
nb-studio skills install --tool codex --dry-run   # Prévisualiser le plan d'installation sans écrire de fichiers
nb-studio skills status --json                    # Vérifier que les Skills installées correspondent à la version actuelle de la CLI
```

- Chemins d'installation par défaut : `~/.claude/skills/nb-studio-cli` pour Claude Code (respecte `CLAUDE_CONFIG_DIR`) et `~/.agents/skills/nb-studio-cli` pour Codex.
- Les runners injectent automatiquement cette Skill dans les exécutions d'agents distantes ; l'exécution de `skills install` dans un environnement de tâche est donc bloquée (`skills status` reste disponible).
- Si vous remplacez le binaire de la CLI sans passer par `nb-studio update`, exécutez ensuite `nb-studio skills install` pour garder les Skills locales synchronisées.
