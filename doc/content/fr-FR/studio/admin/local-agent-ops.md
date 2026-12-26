---
title: Exploiter Studio avec un agent local
metaDescription: Connectez un agent de code local à NocoBase Studio et à tous vos hôtes Runner en SSH pour automatiser le provisionnement, les contrôles de flotte, l'analyse de journaux, l'optimisation et la réponse aux incidents.
---

À mesure que votre équipe ajoute des projets et des hôtes Runner à NocoBase Studio, trois irritants opérationnels apparaissent rapidement :

- Une tâche se bloque ou échoue sans qu'il soit immédiatement évident si elle attend dans la file, subit une limite de débit du modèle, échoue sur un contrôle de code ou déclenche un OOM kill sur un hôte Runner.
- Vérifier l'état de connexion, la charge de concurrence, l'espace disque disponible, l'authentification des outils et les journaux d'erreurs sur plusieurs hôtes Runner demande des manipulations répétitives.
- Provisionner un nouveau Runner, nettoyer les espaces de travail sur disque ou déployer une optimisation système oblige à basculer sans cesse entre l'interface web de Studio et des terminaux SSH — une démarche lente et sujette aux erreurs.

La méthode la plus efficace pour administrer Studio ne consiste pas à mémoriser des options CLI. Connectez plutôt **votre agent de code local (Claude Code, Codex, OpenCode ou équivalent) à la fois à NocoBase Studio et à chaque hôte Runner** depuis votre poste de travail, afin qu'il prenne en charge le provisionnement, les bilans de flotte, le traçage des journaux, le réglage système et la remédiation rapide depuis un point unique.

Si vous êtes membre de l'équipe et souhaitez simplement consulter vos tâches assignées, soumettre des demandes et suivre leur avancement depuis votre terminal local, consultez [Utiliser Studio dans un agent de code local](../join/local-agent.md).

## Mettre en place votre console d'exploitation locale en trois étapes

Trois étapes suffisent pour confier à votre agent de code local l'essentiel de l'administration quotidienne :

1. **Connecter NocoBase Studio** : cliquez sur votre avatar en haut à droite dans Studio, sélectionnez **Use Studio in an agent**, puis transmettez la commande générée à votre agent de code local. Celui-ci installe la CLI `nb-studio` correspondante, effectue la connexion dans le navigateur et installe le Skill officiel `nb-studio-cli`.
2. **Connecter tous les hôtes Runner** : fournissez à votre agent local les adresses SSH, noms d'utilisateur, ports et chemins de clés de vos hôtes Runner (y compris les machines vierges). Demandez-lui d'organiser `~/.ssh/config` avec des alias courts identiques aux noms des runtimes dans Studio (comme `runner-1`, `runner-2`, `runner-3`) et de vérifier la connexion SSH sans mot de passe vers chaque hôte.
3. **Lancer un contrôle initial ou provisionner de nouveaux hôtes** : partagez cette page ainsi que [Optimisation des runtimes](../configure/runtime-tuning.md) à votre agent local et demandez un contrôle de flotte en lecture seule ou la configuration d'un nouvel hôte :

```prompt
Je suis connecté à Studio. Lis https://docs.nocobase.com/fr-FR/studio/admin/local-agent-ops/, configure l'accès SSH vers nos hôtes Runner et effectue un contrôle initial :
1. Mets à jour ~/.ssh/config avec des alias correspondant aux noms de nos runtimes Studio (par exemple runner-1, runner-2, runner-3) et teste le SSH sans mot de passe vers chaque hôte : <adresses d'hôtes, utilisateurs et chemins de clés>.
2. Si un hôte n'est pas encore initialisé, attends ma commande d'installation de runtime et ma liste d'outils afin de les installer, me guider pour la connexion et enregistrer le runner à distance.
3. Une fois tous les hôtes joignables, exécute un contrôle de flotte en lecture seule résumant l'état en ligne, la charge de concurrence, les ressources système, l'authentification des outils et les journaux d'erreurs récents.
Reste strictement en lecture seule dans un premier temps. Avant d'installer des paquets, de redémarrer des services, de supprimer des données ou de modifier la configuration système, présente ton plan et attends ma confirmation.
```

## Relier Studio et les hôtes Runner dans un même contexte

Un agent de code local peut remonter d'un symptôme à la cause racine car il dispose de l'accès à Studio et à chaque hôte Runner au sein d'une même conversation :

::figure studio-local-ops-console | Un agent de code local se connecte à Studio via la CLI nb-studio et à tous les hôtes Runner directement en SSH

| Cible | Mécanisme | Capacités |
| --- | --- | --- |
| Serveur Studio | CLI `nb-studio` + Skill officiel `nb-studio-cli` | Inspecter l'avancement des tâches, le routage de l'Agent coordinateur et des Agents d'exécution, l'état en ligne des runtimes, les emplacements de concurrence, l'authentification des outils et l'espace disque ; exporter des journaux de diagnostic fusionnés ; lever les blocages de quota ou de modèle indisponible ; créer des tâches de bug et publier des commentaires. |
| Hôtes Runner | SSH sans mot de passe avec `~/.ssh/config` standardisé (via VPN, Tailscale ou WireGuard sur réseau privé) | Lire les journaux du démon Runner, les journaux par exécution, les pics mémoire `journalctl`, les événements OOM du noyau, l'arborescence des processus actifs et les espaces de travail ; appliquer les réglages OS, arrêter des processus orphelins ou libérer de l'espace disque après confirmation. |

## Se connecter à Studio

Assurez-vous que **Node.js 24+**, **npm** et au moins un agent de code local sont installés sur votre poste de travail.

1. Connectez-vous à Studio, cliquez sur votre avatar en haut à droite et sélectionnez **Use Studio in an agent**.
2. Copiez l'instruction d'installation sur une ligne et collez-la dans votre agent de code local.
3. L'agent télécharge la CLI `nb-studio` adaptée à votre instance Studio et ouvre une page d'autorisation dans le navigateur. Vérifiez le code et approuvez l'accès ; l'agent exécute ensuite `whoami` pour contrôler votre identité et installe le Skill `nb-studio-cli`.

![Copier l'instruction de configuration générée par Studio et l'envoyer à votre agent de code local](https://static-docs.nocobase.com/v3/studio/local-agent-connect-en-20261225.webp)

- **Stockage sécurisé des identifiants** : les identifiants sont conservés dans le trousseau du système d'exploitation plutôt que dans des fichiers en clair, et la CLI hérite strictement des autorisations de votre compte.
- **Découverte dynamique des commandes** : les commandes `nb-studio` disponibles s'adaptent à la version du serveur et à vos autorisations. Avec le Skill installé, l'agent consulte d'abord `nb-studio --help` et `nb-studio docs <command>`, puis utilise `--json` pour obtenir une sortie structurée.
- **Environnements multiples et mises à jour** : lorsque vous administrez à la fois des instances Studio de préproduction et de production, changez de profil ou passez explicitement `--profile`, et exécutez `nb-studio update` après chaque mise à niveau de Studio :

```bash
nb-studio profile list
nb-studio profile use <profile-name>
nb-studio --profile <profile-name> runtime list --json
nb-studio update
```

### Commandes d'exploitation `nb-studio` utiles

Vous n'avez pas besoin de les saisir vous-même : connaître leur existence vous permet de formuler des demandes précises à votre agent (consultez la [référence CLI nb-studio](../reference/cli.md) pour la liste complète) :

| Objectif | Commande |
| --- | --- |
| Vérifier l'identité active ainsi que les droits accordés ou manquants | `nb-studio whoami --json`, `nb-studio whoami --missing` |
| Lister tous les runtimes avec statut, emplacements, auth outils et disque | `nb-studio runtime list --json` |
| Consulter les exécutions récentes d'un runtime | `nb-studio runtime runs <runtime-id> --json` |
| Examiner les travaux actifs et l'espace disque des workspaces d'un runtime | `nb-studio runtime work <runtime-id>`, `nb-studio runtime workspaces <runtime-id>` |
| Inspecter le routage des agents et la configuration de l'Agent coordinateur | `nb-studio agent list --json`, `nb-studio project-manager get --json` |
| Lever les indicateurs de quota ou de modèle indisponible après rétablissement | `nb-studio runtime quota clear ...`, `nb-studio runtime model clear ...` |
| Exporter les journaux de diagnostic de Studio et d'un Runner précis | `nb-studio logs export --out diag.tar.gz --days 1 --runner runner-1` |
| Fusionner une archive de diagnostic en chronologie JSONL unifiée | `nb-studio logs timeline diag.tar.gz --request-id <request-id>` |

## Configurer l'accès SSH direct aux hôtes Runner

La vue d'état de Studio ne remonte pas toujours les défaillances au niveau du système d'exploitation, telles que les OOM kills du noyau, les erreurs `EAGAIN` liées aux limites de threads, les serveurs de développement orphelins consommant de la RAM ou les problèmes de permissions de répertoires. L'accès SSH sans mot de passe permet à votre agent local de prolonger le diagnostic directement sur l'hôte.

Appliquez trois conventions lors de la configuration SSH :

- **Reprendre les noms de runtimes Studio** : donnez à chaque hôte dans `~/.ssh/config` exactement le même alias que sous **Agent Management › Runtimes** (par exemple `runner-1`, `runner-2`, `runner-3`), afin que l'agent puisse se connecter immédiatement à l'hôte cité dans une alerte.
- **Clé dédiée et keepalives** : utilisez une clé `ed25519` dédiée, `IdentitiesOnly yes` et `ServerAliveInterval 30` pour éviter les déconnexions inactives pendant les contrôles.
- **Réseau privé** : accédez aux Runners internes ou hébergés au bureau via un VPN d'entreprise, Tailscale ou WireGuard — n'exposez jamais SSH directement sur Internet.

Exemple de fichier `~/.ssh/config` :

```text
Host runner-1
    HostName <runner-1-host-or-ip>
    User <runner-user>
    IdentityFile ~/.ssh/id_ed25519
    IdentitiesOnly yes
    StrictHostKeyChecking accept-new
    ServerAliveInterval 30
    ServerAliveCountMax 6

Host runner-2
    HostName <runner-2-host-or-ip>
    User <runner-user>
    IdentityFile ~/.ssh/id_ed25519
    IdentitiesOnly yes
    StrictHostKeyChecking accept-new
    ServerAliveInterval 30
    ServerAliveCountMax 6

Host runner-3
    HostName <runner-3-host-or-ip>
    User <runner-user>
    IdentityFile ~/.ssh/id_ed25519
    IdentitiesOnly yes
    StrictHostKeyChecking accept-new
    ServerAliveInterval 30
    ServerAliveCountMax 6
```

## Quatre couches de journaux pour le diagnostic

Organiser les journaux Studio et Runner en quatre couches accélère considérablement la recherche de cause racine, autant pour les humains que pour les agents :

| Couche | Mode d'accès | Usage typique |
| --- | --- | --- |
| L1 Chronologie unifiée | `nb-studio logs export` + `nb-studio logs timeline` | Fusionner les journaux serveur Studio et les journaux Runner dans une unique chronologie JSONL afin de suivre une requête ou un passage de relais entre hôtes (voir [Journaux de diagnostic](logs.md)). |
| L2 Journaux du démon Runner | Distant `~/.nocobase-runner/logs/runner.YYYY-MM-DD.000000.log` (ou `nocobase-runner logs`) | Échecs de heartbeat, délais d'attribution dépassés, codes de sortie des workers, nettoyage automatique (GC) et purge du cache. |
| L3 Journaux par exécution | Distant `~/.nocobase-runner/logs/runs/YYYY-MM-DD/<runId>.log` | Extraction du dépôt, branches et sous-modules, injection des identifiants d'outils et erreurs propres à chaque processus d'agent. |
| L4 Journaux OS et noyau | Distant `journalctl --user -u nocobase-runner`, `dmesg` | Pics mémoire et swap des cgroups, interventions de l'OOM killer du noyau, codes de sortie du service et compteurs de redémarrage. |

<span id="common-operations"></span>

## Opérations courantes

Une fois Studio et SSH connectés, vous pouvez confier ces six opérations quotidiennes à votre agent de code local en langage naturel.

### Provisionner un nouveau runtime partagé

```prompt
Configure le nouvel hôte runner-3 comme runtime partagé pour NocoBase Studio :
1. Installe nos outils de code requis (<ex. : Claude Code, Codex, OpenCode, Antigravity CLI>) sous l'utilisateur du service runner et vérifie qu'ils figurent tous dans le PATH du service en arrière-plan.
2. Guide-moi pour la connexion ou la configuration des identifiants de chaque outil — dès qu'une autorisation navigateur ou un code à usage unique est nécessaire, envoie-moi le lien et les étapes.
3. Installe, enregistre et démarre nocobase-runner avec cette commande : <coller la commande d'installation depuis Agent Management › Runtimes › Add runtime>.
4. Applique l'optimisation OS et systemd décrite dans https://docs.nocobase.com/fr-FR/studio/configure/runtime-tuning/ (présente d'abord tous les changements prévus pour validation), puis vérifie avec nb-studio runtime list que runner-3 est en ligne et que tous les outils sont connectés.
```

### Bilan de santé de la flotte

```prompt
Vérifie tous les runtimes partagés en ligne (runner-1, runner-2, runner-3) via nb-studio et SSH :
1. Côté Studio : état en ligne, emplacements de concurrence vs exécutions actives, outils activés et état d'authentification, espace disque libre.
2. Côté hôte : charge CPU, utilisation RAM et Swap/ZRAM, occupation disque, éventuels OOM kills ou redémarrages de service au cours des dernières 24 heures.
3. Dérive de configuration : vérifie que les limites mémoire systemd, OOMPolicy, limites de threads, TasksMax et NODE_OPTIONS sont alignés entre les hôtes.
Produis un tableau de synthèse mettant en évidence les anomalies ou écarts. Strictement en lecture seule — ne modifie rien.
```

### Diagnostiquer une tâche bloquée ou en échec

```prompt
La tâche PM-123 n'avance plus depuis un moment. Enquête en lecture seule sans modifier son état :
1. Utilise nb-studio pour lire les détails de la tâche, les commentaires et les exécutions récentes, et identifie quel runtime l'a traitée.
2. Si nécessaire, exporte les journaux de diagnostic du jour pour ce runtime et filtre-les avec logs timeline.
3. Connecte-toi en SSH sur l'hôte du runtime pour inspecter le journal d'exécution, l'état du workspace et l'arborescence des processus actifs.
Indique-moi si la cause racine vient d'une vérification de code, d'une limite de débit de modèle ou d'une saturation de ressources hôte, et recommande la suite.
```

### Déployer l'optimisation des runtimes sur l'ensemble des hôtes

Appuyez-vous sur [Optimisation des runtimes](../configure/runtime-tuning.md) pour harmoniser les réglages OS et systemd sur toute votre flotte :

```prompt
Compare runner-1, runner-2 et runner-3 avec https://docs.nocobase.com/fr-FR/studio/configure/runtime-tuning/ et signale tous les réglages OS ou systemd manquants pour chaque hôte.
Affiche d'abord le diff par hôte et le contenu exact des fichiers. Après ma confirmation, applique les changements, recharge les services et vérifie que chaque paramètre est bien actif.
```

### Remédiation rapide d'incident

- **Espace disque faible** : demandez à l'agent d'exécuter `nb-studio runtime workspaces <id>` pour repérer les workspaces volumineux ou comportant des commits non poussés, de simuler le nettoyage sur l'hôte avec `nocobase-runner gc`, puis de lancer `nocobase-runner gc --ended --apply` après votre validation.
- **Processus de développement ou de test orphelins** : demandez à l'agent d'inspecter en SSH les processus associés aux workspaces terminés (tels que des processus `vite`, `tsx` ou des lanceurs de tests restés actifs) et d'arrêter uniquement cette arborescence sans perturber les autres exécutions actives sur le même hôte.
- **Levée des blocages de quota ou de modèle** : une fois l'authentification ou le quota rétabli sur l'hôte, faites exécuter `nb-studio runtime quota clear` ou `nb-studio runtime model clear` pour relancer immédiatement l'ordonnancement.

### Ouvrir une tâche de bug à l'issue d'une analyse

Si le diagnostic met au jour un bug dans le code du projet, les scripts de build ou la configuration de la plateforme, créez directement la tâche dans la même conversation :

```prompt
Anonymise les journaux d'erreurs et les étapes de reproduction que nous venons d'identifier, puis utilise nb-studio pour créer une tâche de bug dans le projet concerné (laisse-la en planification — ne la démarre pas encore) afin que l'équipe d'agents de Studio puisse la corriger.
```

## Sécurité et discipline opérationnelle

Respectez quatre garde-fous dès qu'un agent de code local opère sur votre flotte :

1. **Lecture seule d'abord, confirmation avant toute écriture** : les contrôles d'état, exports de journaux et analyses de cause racine peuvent être exécutés sans risque. Exigez toujours un aperçu et une approbation explicite avant de redémarrer `nocobase-runner.service` (ce qui interrompt les exécutions en cours), de lancer `gc --apply`, d'éditer `/etc/sysctl.d`, de modifier la concurrence ou de révoquer des identifiants.
2. **Masquer les secrets** : les variables d'environnement et fichiers de configuration d'un hôte peuvent contenir des identifiants de modèles ou des clés API. Demandez explicitement à l'agent d'occulter jetons, secrets, mots de passe et adresses internes privées avant de résumer une sortie ou de créer une tâche dans Studio.
3. **Vérifier le profil actif** : si votre poste est connecté à la fois à une instance Studio de préproduction et de production, vérifiez `nb-studio whoami` ou passez explicitement `--profile` avant d'exécuter vos commandes.
4. **Ne pas copier d'identifiants personnels sur les hôtes partagés** : votre CLI locale `nb-studio` contient vos identifiants personnels d'administrateur. Gardez-la sur votre poste maîtrisé et ne la copiez jamais sur des hôtes Runner partagés.

Une fois votre console d'exploitation locale opérationnelle, poursuivez avec [Préparer votre premier projet](../setup/new-project.md) pour configurer le premier projet de votre équipe, ou rendez-vous sur [Optimisation des runtimes](../configure/runtime-tuning.md) pour durcir vos hôtes Runner de production et co-localiser plusieurs outils de code.
