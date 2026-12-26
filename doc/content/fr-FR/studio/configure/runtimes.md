---
title: Runtimes
metaDescription: Connectez et gérez des hôtes Runner partagés ou personnels, configurez 22 outils de code, les limites de concurrence et de quotas, les vérifications de CLI Git, la pause automatique sur surcharge, les variables d'environnement et les règles d'ordonnancement.
---

Un runtime (hôte Runner) est la machine sur laquelle les agents exécutent réellement les outils de code, utilisent les sessions de modèles et mènent les opérations de développement, de build et de test. Studio prend en charge 22 outils de code répartis entre runtimes partagés gérés par l'équipe et machines personnelles, tout en assurant une exécution stable grâce aux plafonds de concurrence, seuils de quota et protections contre la surcharge matérielle.

> [!WARNING]
> Exécutez toujours chaque Runner — partagé ou personnel — dans une machine virtuelle ou un environnement isolé. Les agents s'exécutent avec l'ensemble des droits de l'utilisateur sur l'hôte : un runtime n'est pas un bac à sable.

![Liste des Runtimes montrant build-01 mis en pause pour les nouvelles tâches en raison d'une charge CPU élevée](https://static-docs.nocobase.com/studio-en-runtimes-20261220-cd700c43ab.webp)

Pour l'utilisation de la CLI du runner (enregistrement, journaux, mises à jour et désinstallation), consultez [Commandes nocobase-runner](../reference/runner.md). Pour le réglage systemd, cgroup et mémoire sous Linux en production, consultez [Optimisation des runtimes](runtime-tuning.md).

## Runtimes partagés et runtimes personnels

Un runtime peut avoir deux portées : **Shared** (partagé) et **Personal** (personnel) :

| Portée | Qui peut l'ajouter | Travaux éligibles | Variables et confidentialité |
| --- | --- | --- | --- |
| Shared | Membres disposant du droit de gestion des runtimes | Exécute des tâches pour n'importe quel membre en injectant les variables et secrets de ce demandeur | Reçoit les variables partagées ; idéal pour la capacité de build et les modèles mutualisés de l'équipe |
| Personal | Tout membre connecté | Exécute uniquement les étapes de tâches et sessions Runner Agent lancées au nom de son propriétaire | Les variables marquées **Shared runtimes only** ne sont jamais transmises aux runtimes personnels ; si un autre membre souhaite qu'une étape de votre tâche utilise votre runtime personnel, votre confirmation est requise |

Seul le **propriétaire** d'un runtime peut modifier son nom, sa limite de concurrence, ses outils activés, sa politique locale ou sa portée (les autres utilisateurs voient un bandeau indiquant que seul le propriétaire peut effectuer ces modifications).

Lorsque plusieurs runtimes exposent le même outil de code et le même modèle, la page **Agents** les regroupe en une seule entrée. Pour savoir quel hôte a réellement exécuté une étape, consultez l'onglet **Run history** de la tâche.

## Installer et connecter un runtime

### Prérequis de l'hôte

| Prérequis | Détails |
| --- | --- |
| Matériel | Démarrez vos hôtes Runner dédiés avec 16 vCPU, 32 Go de RAM et 200 Go+ de disque (SSD 300 Go recommandé en production), en prévoyant 4 Go de RAM par session concurrente. Pour un essai local, comptez une concurrence de 2 et 8 Go de RAM. Voir [Matériel et planification de capacité](../setup/hardware.md). |
| Système d'exploitation | macOS ou Linux (utilisez WSL sous Windows). |
| Outils de base | Node.js 24+, Git et pnpm 11 (`npm install -g pnpm@11`) pour les applications NocoBase. |
| Outils de code | Installez au moins un outil de code pris en charge, connectez-vous sous l'utilisateur système qui fait tourner le service en arrière-plan et vérifiez qu'il répond normalement. |
| Réseau et navigateur | Accès réseau vers Studio, votre hébergeur Git, les points de terminaison des modèles et les registres de paquets. Les tâches nécessitant une vérification d'interface exigent également Chromium et ses dépendances système. |

### Ajouter et installer

1. Ouvrez **Agent Management › Runtimes** et cliquez sur **Add runtime**.
2. Choisissez la portée **Shared** ou **Personal**, puis sélectionnez les outils de code installés sur la machine.
3. Définissez **Max concurrency** (3 par défaut ; commencez à 1 sur un hôte neuf puis augmentez après avoir vérifié sa stabilité).
4. Cliquez sur **Generate install command** et choisissez le système d'exploitation de l'hôte.

![Sélectionner la portée partagée, les outils de code installés et la concurrence maximale](https://static-docs.nocobase.com/studio-en-runtime-connect-20261111-normal-2x.webp)

Procédez à l'installation sur l'hôte cible selon l'une des deux méthodes :

- **Déléguer à un agent local** : copiez le prompt d'installation depuis la fenêtre et remettez-le à un agent de code présent sur la machine.
- **Exécuter manuellement** : copiez la commande shell et lancez-la sous l'utilisateur système connecté à vos outils de code.

La commande télécharge `nocobase-runner` et la CLI `nb-studio` depuis votre serveur Studio, enregistre l'hôte et installe le service en arrière-plan. Elle embarque un jeton à usage unique de courte durée : régénérez-la s'il expire, et ne collez jamais la commande complète dans une documentation, une capture d'écran ou un salon public.

### Vérifier la connexion

Revenez dans **Runtimes** et attendez que l'hôte passe à l'état **Online**. Ouvrez sa fiche détaillée pour contrôler le statut de chaque outil :

| Statut de l'outil | Action |
| --- | --- |
| Signed in | Prêt à accepter des tâches. |
| Sign-in required | Connectez-vous à l'outil sur l'hôte en tant qu'utilisateur du service, puis cliquez sur **Recheck**. |
| Not installed | Installez l'outil et vérifiez qu'il figure dans le `PATH` du service en arrière-plan. |

Dès que vos outils affichent **Signed in**, poursuivez dans [Configurer l'équipe d'agents](agents.md) pour activer les agents correspondants.

![Runtime partagé en ligne avec Claude Code et Codex connectés](https://static-docs.nocobase.com/studio-en-runtimes-20261220-cd700c43ab.webp)

## Outils de code pris en charge

Studio permet de connecter et de combiner **22 outils de code** sur un même runtime :

- Claude Code, Codex, OpenCode, Pi, Antigravity CLI, DeepSeek Harness
- GitHub Copilot, Cursor, Qwen Code, Kimi CLI, CodeBuddy Code, Qoder CLI
- Goose, Auggie, Factory Droid, Kilo Code, Cline, Amp
- Mistral Vibe, Command Code, Gemini CLI, TRAE CLI

Le propriétaire du runtime peut activer ou désactiver individuellement chaque outil à tout moment depuis la fiche du runtime. Si un outil affiche **Model unavailable**, dépliez le dernier échec pour examiner l'erreur et le journal d'exécution. Une fois le problème de compte ou de modèle résolu, le propriétaire clique sur **Restore model**.

> [!TIP] Co-localisez les outils d'au moins deux fournisseurs sur le même runtime
> Évitez de dédier des machines séparées à des outils distincts. Installer les outils nécessaires à la coordination, l'implémentation et la revue croisée indépendante sur un même hôte Runner permet à chaque étape d'une tâche de réutiliser le même checkout Git, les mêmes dépendances et les mêmes artefacts de build — économisant du temps d'attente et des ressources de calcul. Voir [Co-localiser plusieurs outils sur un même runtime](runtime-tuning.md#multi-tool-same-host).

## Limites de concurrence et de quotas

### Limites de concurrence

Dans la fiche du runtime, le propriétaire définit la limite globale **Max concurrency** (3 par défaut) ainsi que des limites optionnelles **Advanced: per-tool limits**. Un plafond par outil empêche un abonnement ou un outil local d'occuper tous les emplacements même lorsqu'il reste de la capacité sur l'hôte.

Avant d'augmenter la concurrence, vérifiez la mémoire disponible au regard de [Matériel et planification de capacité](../setup/hardware.md) (4 Go par session concurrente), en tenant compte de la charge des builds et des quotas de modèles. Pour le dimensionnement des emplacements et l'optimisation OS sous Linux en production, consultez [Optimisation des runtimes](runtime-tuning.md).

### Quotas d'outils et seuils de mise en pause

Cliquez sur un indicateur de quota dans la liste des runtimes — ou ouvrez les détails du runtime — pour consulter la consommation et l'horaire de réinitialisation de chaque outil de code.

Chaque ligne d'outil propose un **Pause threshold (%)** : lorsque l'utilisation atteint ce pourcentage, le runner cesse de prendre de nouvelles tâches pour cet outil sans interrompre les étapes en cours, puis reprend automatiquement dès la réinitialisation du quota.

## Vérification des CLI des plateformes Git

La fiche du runtime affiche la disponibilité des **Git platform tools** en vérifiant que la CLI correspondant à chaque hébergeur Git connecté est installée et à jour sur l'hôte. Si une CLI est absente ou obsolète, Studio vous invite à l'installer ou à la mettre à niveau.

Exécutez la commande de contrôle correspondante sous l'utilisateur système du service runner — l'affichage d'un numéro de version confirme que le service peut l'invoquer :

| Plateforme Git | Guide d'installation officiel | Commande de vérification |
| --- | --- | --- |
| GitHub | [GitHub CLI](https://cli.github.com/) | `gh --version` |
| GitLab | [GitLab CLI](https://docs.gitlab.com/cli/) | `glab --version` |
| Gitea | [Gitea CLI](https://docs.gitea.com/cli/installation/) | `gt --version` |
| Gitee | [Gitee CLI](https://gitee.com/oschina/gitee-cli) | `gitee --version` |

Il suffit d'installer la CLI correspondante sur le runner : ne vous connectez pas manuellement à Git sur la machine. Studio injecte automatiquement les identifiants pour les dépôts connectés (autorisation Git personnelle en priorité, puis connexion d'équipe). Les identifiants Git locaux du runner ne sont utilisés que pour les dépôts non connectés ou les sessions sans projet ; voir [Ordre des identifiants Git](git.md#git-credential-order).

<span id="resource-overload"></span>
<span id="set-resource-thresholds"></span>

## Mise en pause automatique en cas de surcharge

Ouvrez l'onglet **System resources** dans les détails d'un runtime pour observer en temps réel l'utilisation CPU, la charge moyenne (*load average*), la mémoire disponible et l'espace libre du disque des workspaces (le repère orange sur la barre disque indique la réserve minimale libre). L'affichage de cet onglet requiert la permission de consultation des runtimes ; mettez à niveau les anciens runners s'ils ne remontent pas encore ces métriques.

![Ressources système affichant une charge CPU élevée et les conditions de reprise automatique](https://static-docs.nocobase.com/studio-en-resources-20261220-c0677c94a7.webp)

Lorsque la mémoire devient faible, que le CPU sature ou que l'espace disque passe sous la réserve, le runner suspend automatiquement la prise de nouvelles tâches et de nouveaux builds tout en laissant les travaux en cours se terminer. Il reprend automatiquement dès que les métriques reviennent dans une zone sûre.

Les propriétaires peuvent activer ou désactiver chaque contrôle et ajuster ses seuils dans **System resources › Thresholds for new work**, vérifier les conditions de reprise calculées affichées juste en dessous, puis cliquer sur **Save thresholds** (**Restore defaults** réinitialise tous les contrôles et revient au réglage local `min-free-disk` de l'hôte) :

| Contrôle | Condition de pause par défaut | Condition de reprise par défaut |
| --- | --- | --- |
| Pause sur surcharge mémoire (activée par défaut sous Linux uniquement) | Mémoire disponible < 2 Gio, ou mémoire utilisée ≥ 90 % | Mémoire disponible ≥ 3,0 Gio et mémoire utilisée ≤ 85 % |
| Pause sur surcharge CPU | Charge sur 1 minute par cœur ≥ 1,5 et utilisation CPU ≥ 85 % (ou utilisation CPU ≥ 90 % sur deux relevés consécutifs si la charge est indisponible) | Charge par cœur ≤ 1,0, ou utilisation CPU ≤ 75 % |
| Pause sur espace disque faible | Espace disque libre du workspace inférieur au minimum (configurable en Gio ou en %) | L'espace libre repasse au-dessus du minimum |

![Définir la mémoire disponible minimale à 4 Gio et vérifier les conditions de reprise avant d'enregistrer](https://static-docs.nocobase.com/studio-en-thresholds-20261220-3601cb3acd.webp)

Lorsque le runtime d'origine d'une tâche est en pause pour surcharge, l'étape attend en file jusqu'à **90 secondes** avant que Studio ne la réoriente vers un autre runtime éligible.

## Variables d'environnement

Sous **Local variables** dans les détails du runtime, Studio n'affiche que les noms des variables : leurs valeurs restent sur l'hôte Runner et ne sont jamais téléversées vers Studio.

Pour ajouter, supprimer ou transmettre des variables d'environnement hôte sur le runner, utilisez `nocobase-runner env set NAME` ou `--pass-env NAME`. Consultez [Variables d'environnement nocobase-runner](../reference/runner.md#environment-variables) pour la syntaxe complète et les règles de priorité.

## Politique locale et maintenance

Les détails du runtime affichent en lecture seule la politique locale active du runner (telle que `min-free-disk`) ; modifiez ces réglages directement en CLI sur l'hôte.

### Gestion des espaces de travail

Utilisez l'onglet **Workspaces** pour filtrer les répertoires de tâches par statut. Vérifiez systématiquement que toutes les modifications à conserver ont été poussées sur le dépôt distant avant de supprimer manuellement un workspace.

<span id="inspect-and-maintain"></span>

### Maintenance courante et suppression

Vérifiez l'état du service, démarrez/arrêtez ou mettez à jour directement sur l'hôte (notez que `stop` interrompt les exécutions en cours) :

```bash
nocobase-runner status
nocobase-runner stop
nocobase-runner start
nocobase-runner update
```

Si un outil de code fonctionne dans votre shell interactif mais apparaît comme **Not installed** dans Studio, réinstallez le service en arrière-plan depuis ce même shell afin qu'il capture l'environnement et le `PATH` corrects :

```bash
nocobase-runner service install
```

Lorsqu'un runtime affiche **Paused**, vérifiez l'étiquette de motif à côté de son statut et inspectez **System resources** pour contrôler les marges mémoire, CPU et disque.

Pour retirer un runtime, révoquez son identifiant dans Studio avant de supprimer l'entrée du runtime (l'historique des exécutions est conservé), puis exécutez `nocobase-runner uninstall` sur l'hôte pour supprimer le service et le binaire. Enregistrez toujours un hôte de remplacement avec un nouvel identifiant — ne copiez jamais les identifiants d'une autre machine.

<span id="runtime-selection"></span>

## Règles d'ordonnancement

Studio sélectionne un runtime pour chaque étape selon l'ordre suivant :

- **Affectation initiale** : au démarrage d'une tâche, Studio filtre les runtimes accessibles au responsable du développement de la tâche qui prennent en charge l'outil et le modèle requis et disposent d'un emplacement libre.
- **Préférence personnelle** : dans **Account settings › Agent › Runtime preference**, choisissez **Automatic**, **Personal runtimes first** ou **Shared runtimes first**. Définir une préférence fait généralement patienter d'une seconde supplémentaire le type de runtime non prioritaire avant la prise en charge.
- **Équilibrage de charge automatique** : en mode **Automatic**, Studio évalue les runtimes candidats selon leurs emplacements libres, le quota d'outil restant, la mémoire disponible, l'espace disque libre et le CPU disponible, afin de privilégier les hôtes les moins chargés disposant de la meilleure marge.
- **Affinité d'étape** : une tâche ne tourne jamais simultanément sur deux runtimes. Les étapes suivantes privilégient le runtime d'origine pour réutiliser son répertoire de travail et son cache de build. Si le runtime d'origine est saturé, à court de mémoire ou en surcharge CPU, Studio attend jusqu'à **90 secondes** avant de basculer d'hôte. S'il est hors ligne, à court d'espace disque, sans quota d'outil ou dépourvu de l'outil ou du modèle requis, un autre runtime éligible prend immédiatement le relais.
