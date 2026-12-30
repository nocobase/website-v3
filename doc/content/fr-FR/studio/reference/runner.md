---
title: Référence CLI nocobase-runner
metaDescription: Installer et administrer le service en arrière-plan nocobase-runner, inspecter les outils et modèles, configurer les variables d'environnement et politiques disque, consulter les journaux et mettre à jour ou désinstaller un runner.
---

`nocobase-runner` est le démon exécuté sur chaque machine runtime. Il reçoit les tâches et sessions réparties par Studio, invoque les outils de code locaux et renvoie en continu l'état d'avancement et les journaux vers le serveur. Utilisez [nb-studio](cli.md) pour gérer vos projets et vos tâches, et `nocobase-runner` pour administrer le runner lui-même.

Exécutez toujours ces commandes sur la machine runner sous **le même utilisateur système que celui qui exécute le service runner**. Toutes les commandes, à l'exception du suivi de journaux en continu, acceptent `--json` pour une sortie structurée, et vous pouvez inspecter l'ensemble des options via `nocobase-runner <subcommand> --help`.

## Installation et gestion du service

### Enregistrement et connexion à plusieurs instances Studio

Pour une première mise en route, ouvrez **Agent management › Runtimes** dans Studio puis cliquez sur **Add runtime** afin de générer la commande d'installation en une ligne. Consultez [Runtimes](../configure/runtimes.md). Un runner d'équipe dédié doit offrir au moins **16 vCPU / 32 Go RAM / 200 Go+ disque** (un essai local peut démarrer à **concurrence 2 / 8 Go RAM** ; voir [Dimensionnement matériel et capacité](../setup/hardware.md)) et tourner dans une machine virtuelle ou un conteneur isolé, car le runner exécute les outils de code avec les droits de l'utilisateur système courant.

Pour raccorder un runner existant à une autre instance Studio, ou le reconnecter après la révocation d'un identifiant, enregistrez-le avec un nouveau jeton à usage unique :

```bash
nocobase-runner register --server https://studio.example.com/main --token '<registration-token>'
```

| Option | Description |
| --- | --- |
| `--server` | URL de Studio incluant son chemin applicatif (généralement `/main`) |
| `--token` | Jeton d'enregistrement à usage unique obtenu depuis **Add runtime** dans Studio |
| `--name` | Nom affiché du runner (par défaut le nom d'hôte de la machine) |
| `--force` | Remplace un enregistrement actif pour la même instance Studio (inutile si l'enregistrement a déjà été révoqué) |

Un même runner peut être enregistré simultanément auprès de plusieurs instances Studio ; les limites de concurrence et les listes d'outils autorisés se configurent indépendamment sur la page Runtimes de chaque Studio. Si le runner est déjà actif, arrêtez-le puis redémarrez-le après l'ajout d'un enregistrement afin qu'il prenne en compte la nouvelle connexion.

### Démarrage, arrêt et service en arrière-plan

Commandes manuelles de cycle de vie :

```bash
nocobase-runner start               # Démarrer en arrière-plan (ajoutez --foreground pour exécuter au premier plan)
nocobase-runner status              # Afficher l'état du processus, les Studios connectés, la concurrence et les exécutions actives
nocobase-runner stop --timeout 60   # Arrêter proprement (délai par défaut : 30s) et prévenir Studio pour reprogrammation
```

Sur les machines de production, installez le runner en tant que service utilisateur système (`launchd` sur macOS, service utilisateur `systemd` sur Linux ; sous Windows, exécutez les commandes Linux dans WSL Ubuntu) :

```bash
nocobase-runner service install --dry-run   # Prévisualiser la configuration que service install va appliquer
nocobase-runner service install             # Installer et démarrer le service utilisateur en arrière-plan
nocobase-runner service uninstall           # Arrêter et supprimer la définition du service (conserve le binaire et les données)
```

Ajoutez `--label` pour personnaliser le nom du service. L'installation du service capture le `PATH` du shell courant, les paramètres de proxy, les certificats CA ainsi que toutes les variables transmises via `--pass-env`. Dès que votre `PATH` ou votre proxy évolue — ou si les outils de code fonctionnent dans votre terminal mais restent introuvables par le service en arrière-plan — relancez `nocobase-runner service install` depuis un terminal fonctionnel pour actualiser l'environnement du service.

## Détection des outils et état

Le runner n'installe ni ne connecte à votre place les outils de code tels que Claude Code ou Codex. En cas d'outils ou de modèles manquants, vérifiez les points suivants sous l'utilisateur système du service :

1. Exécutez `nocobase-runner status` et confirmez que la connexion au Studio cible est en ligne, avec les outils détectés et les quotas de concurrence attendus.
2. Vérifiez que les outils de code et les CLI de plateformes Git requises (`gh`, `glab`, `gt`, `gitee`) sont exécutables dans le `PATH` de l'utilisateur et correctement connectés.
3. Si vous avez modifié les chemins d'outils ou les paramètres de proxy, relancez `nocobase-runner service install` puis contrôlez de nouveau l'état.

### Basculer entre Node.js/pnpm intégrés et ceux du système

Par défaut, le runner fournit aux agents ses propres versions intégrées de Node.js et pnpm. Pour utiliser à la place les versions installées dans le `PATH` de la machine hôte :

```bash
nocobase-runner config set agent-tools system   # Utiliser Node.js / pnpm depuis le PATH de l'hôte
nocobase-runner config set agent-tools runner   # Restaurer les versions intégrées au runner
```

Le changement s'applique aux nouvelles tâches démarrées par la suite.

### Ajuster la liste des modèles déclarés

Les modèles disponibles sont normalement détectés automatiquement auprès de chaque outil de code. Pour ajouter ou retirer manuellement des modèles annoncés à Studio (en prenant `codex` comme exemple — remplacez par le nom de votre outil) :

| Commande | Rôle |
| --- | --- |
| `nocobase-runner config models codex show` | Consulter les surcharges manuelles et la liste de repli intégrée |
| `nocobase-runner config models codex add '<model-id>'` | Ajouter un identifiant de modèle à la liste déclarée |
| `nocobase-runner config models codex remove '<model-id>'` | Retirer un modèle de la liste déclarée |
| `nocobase-runner config models codex reset` | Réinitialiser toutes les surcharges manuelles pour cet outil |

Les mises à jour se synchronisent avec Studio au battement de cœur suivant. L'ajout manuel d'un modèle modifie uniquement la liste annoncée : le compte de l'outil de code doit effectivement disposer de l'accès à ce modèle.

<span id="env-and-policy"></span>
<span id="environment-variables"></span>

## Variables d'environnement et politiques

### Configurer des variables de tâche locales au runner

Stockez localement sur le runner les variables sensibles ou spécifiques à la machine pour les tâches qui les demandent. Les valeurs ne quittent jamais le runner — Studio ne reçoit que les noms de variables, et `env list` masque les valeurs en clair :

```bash
nocobase-runner env set API_BASE_URL https://api.example.com --server https://studio.example.com/main
nocobase-runner env list --server https://studio.example.com/main
nocobase-runner env unset API_BASE_URL --server https://studio.example.com/main
```

Omettre `--server` applique la modification à l'ensemble des connexions Studio enregistrées sur la machine. Transmettez les secrets par l'entrée standard afin d'éviter qu'ils n'apparaissent dans l'historique du shell :

```bash
printf '%s' "$SERVICE_API_KEY" | nocobase-runner env set SERVICE_API_KEY --server https://studio.example.com/main
```

Pour transmettre des variables de shell existantes au processus du runner, répétez `--pass-env NAME` lors de `start` ou de `service install`.

### Variables d'environnement des répertoires du runner

| Variable d'environnement | Description |
| --- | --- |
| `NOCOBASE_RUNNER_HOME` | Répertoire d'état, d'enregistrements, de caches et de journaux du runner (`~/.nocobase-runner` par défaut) |
| `NOCOBASE_RUNNER_WORK_ROOT` | Répertoire racine des dépôts clonés et des espaces de travail d'agents (`~/.nocobase-runner-work` par défaut, ou `<HOME>-work` lorsque `NOCOBASE_RUNNER_HOME` est personnalisé) |

Les répertoires d'état et de travail ne doivent jamais se chevaucher. Conservez exactement les mêmes variables d'environnement de répertoires entre `service install` et toutes les commandes de maintenance ultérieures.

### Seuils disque et nettoyage automatique des artefacts

Configurez la protection locale du disque et le nettoyage des dépendances régénérables avec `nocobase-runner config set <key> <value>` (les modifications prennent effet immédiatement sans redémarrage) :

| Paramètre | Par défaut | Description |
| --- | --- | --- |
| `min-free-disk` | `5G` | Espace disque libre minimal à préserver (accepte une taille comme `20G`, un pourcentage comme `10%` ou `off`). Les nouvelles tâches se mettent en pause si l'espace reste inférieur au seuil après nettoyage |
| `artifact-ttl` | `24h` | Durée d'inactivité d'un espace de travail avant suppression des dépendances régénérables et répertoires de build (accepte `30m`, `2d` ou `off`) |
| `artifact-patterns` | `node_modules,.next,.turbo` | Noms de répertoires séparés par des virgules à nettoyer périodiquement ; définissez `default` pour restaurer la liste par défaut |

Lorsqu'un seuil disque est configuré pour le runtime dans l'interface de Studio (voir [Optimisation des runtimes](../configure/runtime-tuning.md)), le réglage de Studio prévaut sur le paramètre local `min-free-disk`. Cliquer sur **Restore defaults** dans Studio réactive le réglage local.

## Journaux et nettoyage disque

### Consulter les journaux locaux du runner

Le journal principal du runner se trouve par défaut dans `~/.nocobase-runner/logs/runner.log`. Consultez-le en temps réel avec :

| Commande | Rôle |
| --- | --- |
| `nocobase-runner logs` | Afficher les 100 dernières lignes du journal du runner |
| `nocobase-runner logs --lines 200` | Afficher un nombre personnalisé de lignes |
| `nocobase-runner logs --follow` | Suivre les nouvelles entrées en direct |
| `nocobase-runner logs --run '<run-id>'` | Afficher le journal complet d'une exécution précise (obtenez `<run-id>` via `status`) |

Pour corréler l'activité du runner avec les journaux du serveur Studio, exportez plutôt une archive de diagnostic automatiquement anonymisée depuis Studio ; voir [Journaux de diagnostic](../admin/logs.md).

### Nettoyer manuellement les anciens espaces de travail

Lorsque l'espace disque vient à manquer ou que vous souhaitez libérer d'anciens répertoires de travail, prévisualisez toujours avant de supprimer :

```bash
nocobase-runner gc                    # Prévisualiser tous les espaces de travail et les candidats au nettoyage
nocobase-runner gc --ended --apply    # Supprimer les espaces de travail des travaux marqués terminés par Studio
```

Des filtres complémentaires existent, notamment `--older-than 14d` (par durée d'inactivité) et `--subject '<task-key>'` (par clé de tâche). Lorsque plusieurs filtres sont combinés, toutes les conditions doivent être satisfaites.

> [!WARNING] Le nettoyage manuel supprime définitivement les espaces de travail
> Les espaces de travail des travaux terminés sont supprimés même s'ils contiennent des fichiers non validés ou des commits non poussés. Les autres espaces de travail présentant des modifications non poussées exigent `--force`. Les espaces de travail en cours d'utilisation ne sont jamais supprimés. Examinez la sortie de prévisualisation et poussez toute modification à conserver avant d'exécuter `--apply`.

## Mise à jour et désinstallation

### Mettre à jour le runner

Les runners installés via le script d'installation activent les mises à jour automatiques par défaut et se mettent à niveau entre deux tâches pour rester alignés avec le serveur Studio connecté :

```bash
nocobase-runner update --check        # Vérifier si Studio propose une version plus récente
nocobase-runner update                # Mettre à jour et redémarrer immédiatement (ajoutez --server en cas de connexion à plusieurs Studios)
nocobase-runner update --auto off     # Désactiver les mises à jour automatiques (--auto on pour réactiver ; prend effet après redémarrage)
```

Une exécution manuelle de `update` redémarre le démon du runner et peut interrompre les tâches en cours ; privilégiez une fenêtre d'inactivité lorsque c'est possible.

### Désenregistrer et désinstaller

Pour déconnecter le runner d'une seule instance Studio :

```bash
nocobase-runner stop
nocobase-runner unregister --server https://studio.example.com/main
```

`unregister` supprime uniquement les identifiants locaux et n'efface pas l'enregistrement du runtime dans Studio : pensez également à révoquer et supprimer le runtime inutilisé dans Studio. Si le runner dessert encore d'autres instances Studio, lancez `nocobase-runner start` pour reprendre son activité.

Avant de désinstaller complètement le runner, prévisualisez le périmètre de suppression avec `--dry-run` :

```bash
nocobase-runner uninstall --dry-run
nocobase-runner uninstall             # Arrêter le service et supprimer le binaire en conservant enregistrements, journaux et espaces de travail
nocobase-runner uninstall --purge     # Supprimer également la configuration, les caches, les journaux et tous les espaces de travail des agents
```
