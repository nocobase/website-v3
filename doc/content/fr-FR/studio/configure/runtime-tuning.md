---
title: Optimisation des runtimes
metaDescription: Dimensionnez le matériel et les emplacements de concurrence des Runners Linux en production, configurez systemd, les garde-fous mémoire cgroup, ZRAM et les limites de threads, et co-localisez plusieurs outils de code sur un même hôte.
---

En production, le réglage de vos hôtes Runner conditionne directement le débit de concurrence, la stabilité et l'efficacité matérielle. L'optimisation repose sur deux piliers :

1. **Optimisation du système d'exploitation et du service Runner** : relever les limites de threads, de descripteurs de fichiers et de tas Node.js, et associer les garde-fous mémoire cgroup à `OOMPolicy=continue` afin qu'une tâche incontrôlée ne fasse jamais tomber les autres exécutions de l'hôte.
2. **Co-localisation de plusieurs outils sur un même runtime** : installer sur le même hôte les outils de code et modèles utilisés pour la coordination, le développement et la revue croisée indépendante afin qu'une tâche réutilise du début à la fin le même clone Git, la même arborescence de dépendances et le même cache de build, sans démarrages à froid répétés sur plusieurs machines.

Ce guide cible les Runners partagés hébergés sur des VM ou serveurs Linux dédiés. Pour la mise en route et les contrôles d'interface, consultez [Runtimes](runtimes.md) ; pour les commandes CLI, consultez [Commandes nocobase-runner](../reference/runner.md).

## Automatiser l'optimisation avec un agent de code local

Vous n'avez pas besoin de vous connecter en SSH à chaque hôte pour éditer les fichiers manuellement. Mettez d'abord en place [Exploiter Studio avec un agent local](../admin/local-agent-ops.md) (connecté à Studio et prêt en SSH vers vos hôtes Runner), puis confiez ce guide à votre agent de code local afin qu'il audite chaque hôte en lecture seule, vous présente le diff, puis applique et vérifie les changements après votre validation :

```prompt
Lis https://docs.nocobase.com/fr-FR/studio/configure/runtime-tuning/ et audite/optimise ces runtimes (<runner-1, runner-2>) :
1. Inspecte en lecture seule sur chaque hôte : CPU, RAM, disque, Swap/ZRAM, paramètres sysctl (vm.swappiness, vm.page-cluster, kernel.threads-max), drop-ins systemd (MemoryHigh, MemoryMax, MemorySwapMax, OOMPolicy, LimitNPROC, TasksMax, NODE_OPTIONS), statut linger, min-free-disk, ainsi que l'état d'installation et de connexion de nos outils de code (<lister les outils>), de la CLI Git et de nocobase-runner.
2. Si un outil de code est manquant ou déconnecté, ou si un hôte n'est pas encore enregistré, guide-moi d'abord pour l'installer, le connecter et l'enregistrer.
3. Produis un plan d'optimisation par hôte et le contenu exact des fichiers selon les règles de dimensionnement du guide. Attends ma confirmation avant d'appliquer les modifications, de recharger les services et de vérifier avec systemctl --user show, swapon --show et nb-studio runtime list.
```

Les sections suivantes détaillent les principes et valeurs de référence pour les contrôles manuels comme pour l'exécution par un agent.

## Dimensionnement matériel et emplacements de concurrence

### Isolation des hôtes et spécifications de base

- **Isoler les Runners de Studio** : déployez les Runners sur des VM Linux dédiées (Ubuntu 24.04 LTS recommandé) ou des hôtes distincts afin que les builds et tests en parallèle n'affectent jamais la réactivité de l'interface web de Studio.
- **Éviter le sur-découpage des hôtes** : chaque Runner partagé exécute plusieurs sessions simultanées ainsi que des builds locaux, des vérifications de types et des tests E2E. Démarrez vos Runners de production à **16 vCPU, 32 Go de RAM et 200 Go+ de disque** (voir [Matériel et planification de capacité](../setup/hardware.md)). Sur des serveurs physiques de 64 Go+ de RAM, découpez les VM avec un minimum de 16 vCPU / 32 Go de RAM en laissant 6 à 8 Go à l'hyperviseur.
- **Dimensionnement disque** : un **SSD de 300 Go** absorbe aisément une charge de production soutenue grâce au cache Git nu partagé, à la réutilisation par liens durs de `.pnpm-store` et au nettoyage automatique intégré. Les essais locaux sur ordinateur portable visent une concurrence de 2 et 8 Go de RAM.

### Dimensionnement des emplacements de concurrence

Le réglage **Max concurrency** dans **Agent Management › Runtimes** (appelé `slots` en interne et dans la CLI) plafonne le nombre d'instances d'exécution d'agents actives simultanément sur un hôte. Chaque étape — coordination, implémentation, revue ou tour de session — consomme 1 emplacement et le libère à la fin. Lorsque tous les emplacements sont occupés, les nouvelles étapes patientent en file d'attente ou sont orientées vers un autre hôte disponible.

Comme les exécutions d'ingénierie alternent entre l'attente de réponses du modèle et des builds ou tests locaux, prévoyez environ 4 Go de RAM par session concurrente et appuyez-vous sur ces repères pour `slots` et les limites cgroup :

| Configuration hôte | Disque recommandé | `slots` recommandés | `MemoryHigh` | `MemoryMax` | `MemorySwapMax` | Cas d'usage |
| --- | --- | --- | --- | --- | --- | --- |
| 16 vCPU / 32 Go RAM | SSD 200–300 Go | 6–8 (jusqu'à 10–12 après observation de la charge) | `24G` | `26G` | `10G` | Runner partagé de production standard |
| 16–32 vCPU / 64 Go RAM | SSD 300 Go | 12–14 | `50G` | `56G` | `16G` | Runner partagé haute concurrence (ou scindé en deux VM de 32 Go) |

Règles de dimensionnement :

- Réservez au moins **4 à 6 Go de RAM physique** pour le système d'exploitation, SSH et les démons essentiels : ne fixez jamais `MemoryMax` au niveau de la RAM totale de l'hôte. Veillez également à ce que `RAM totale utilisable − MemoryMax` reste confortablement au-dessus du seuil de pause mémoire de Studio (2 Gio par défaut), et prévoyez une marge supplémentaire si l'hôte exécute aussi une base de données locale (comme PostgreSQL) ou d'autres services persistants.
- Démarrez chaque nouvel hôte avec une concurrence prudente, observez les pics mémoire dans `journalctl` et la charge CPU sous trafic réel, puis augmentez progressivement.

## Optimisation OS et systemd

Exécutez `nocobase-runner.service` sous un utilisateur non-root dédié via `systemd --user`, et placez toutes vos surcharges dans des fichiers drop-in sous `~/.config/systemd/user/nocobase-runner.service.d/*.conf`. Les drop-ins résistent aux mises à jour automatiques du runner ainsi qu'à `nocobase-runner service install`.

### Activer linger et les redémarrages auto-réparateurs

Assurez-vous que le service utilisateur démarre au boot et reste actif même sans session interactive ouverte :

```bash
sudo loginctl enable-linger "$USER"
loginctl show-user "$USER" | grep -E 'State|Linger'
# Sortie attendue : State=active / Linger=yes
```

Conservez ces directives essentielles de redémarrage dans l'unité principale :

```ini
[Unit]
Description=NocoBase runner
After=network-online.target
StartLimitIntervalSec=0

[Service]
Restart=always
RestartSec=60
StandardOutput=null
StandardError=journal
KillMode=mixed
```

- `StartLimitIntervalSec=0` combiné à `Restart=always` empêche des pannes transitoires d'atteindre la limite de rafale de redémarrages de systemd et de laisser le service arrêté.
- `KillMode=mixed` arrête proprement le processus principal en premier, puis nettoie les arborescences de processus enfants restantes.
- Dans `~/.nocobase-runner/settings.json`, conservez `"autoUpdate": true` et `"agentTools": "runner"` afin que chaque hôte utilise de manière cohérente la chaîne d'outils Node et pnpm gérée par le runner.

### Garde-fous mémoire cgroup et isolation OOM

Lorsque plusieurs tâches lancent simultanément la compilation TypeScript (`tsc`), le bundling Vite ou des tests navigateur Playwright, un seul processus en dérive peut provoquer un pic mémoire :

- **Sans limites cgroup** : un build victime d'une fuite mémoire peut épuiser toute la RAM de l'hôte, bloquer SSH et faire tomber la VM entière.
- **Avec `MemoryMax` seul (sans `OOMPolicy=continue`)** : systemd applique par défaut `OOMPolicy=stop`, ce qui tue tout `nocobase-runner.service` — et toutes les tâches parallèles saines sur cet hôte — dès qu'un OOM cgroup survient.

Pour un hôte Runner de 32 Go, créez deux fichiers drop-in (adaptez proportionnellement aux autres tailles d'hôtes selon le tableau ci-dessus) :

`~/.config/systemd/user/nocobase-runner.service.d/memory.conf` :

```ini
[Service]
MemoryHigh=24G
MemoryMax=26G
MemorySwapMax=10G
```

`~/.config/systemd/user/nocobase-runner.service.d/oom.conf` :

```ini
# En cas d'OOM, tuer uniquement le processus fautif au lieu d'arrêter tout le service runner
[Service]
OOMPolicy=continue
```

- `MemoryHigh` est le seuil souple qui déclenche une récupération mémoire proactive et une régulation.
- `MemoryMax` est le plafond strict qui maintient le système d'exploitation réactif et joignable en SSH.
- `OOMPolicy=continue` garantit que le noyau ne termine que le processus enfant fautif tandis que le démon Runner et les tâches voisines poursuivent leur exécution.

### Tampon ZRAM et swap disque

Pour absorber en douceur les pics mémoire brefs de TypeScript, Node.js et Vite, combinez un ZRAM haute priorité et un fichier d'échange disque de priorité inférieure :

1. **Activer `zram-tools`** (`/etc/default/zramswap`) :

   ```ini
   ALGO=zstd
   PERCENT=50
   PRIORITY=100
   ```

   Allouer 50 % de la RAM en swap compressé `zstd` avec une priorité `100` compresse efficacement les pages JS/build avec une latence minimale et sans saturation d'I/O disque.

2. **Ajouter un `/swapfile` disque de 4 à 8 Go** à priorité inférieure (par exemple `10` ou `-2`) comme filet de sécurité pour les pics extrêmes avant qu'un OOM strict ne se déclenche.
3. **Régler le swappiness et la lecture anticipée** (`/etc/sysctl.d/99-swappiness.conf`) :

   ```ini
   vm.swappiness = 20
   vm.page-cluster = 0
   ```

   `vm.swappiness = 20` maintient les jeux de données actifs en RAM tant que la pression mémoire reste modérée ; `vm.page-cluster = 0` désactive la lecture anticipée multi-pages, évitant des décompressions inutiles sur les accès aléatoires en ZRAM.

> [!NOTE]
> De nombreuses images cloud et modèles de VM minimaux sont livrés sans aucun swap (`SWAP: 0B`), ce qui rend `MemorySwapMax` inopérant. Après le provisionnement d'un hôte, lancez `swapon --show` pour confirmer que `zram0` et `/swapfile` sont tous deux actifs.

### Limites de threads, processus et surveillance de fichiers

Chaque emplacement actif lance une arborescence complète de processus et de threads (`nb-r-worker`, l'agent de code, `pnpm`, `tsx`, `vite`, plusieurs workers `esbuild`, `tsc` multi-thread et des processus de test). Sur certaines images VM de 28 à 32 Go, Linux fixe par défaut `kernel.threads-max` autour de `6800`, ce qui amène la limite par défaut de 15 % de `TasksMax` dans systemd aux alentours de `1022` — provoquant des erreurs `EAGAIN` sur `fork` ou `pthread_create` sous concurrence.

Relevez à la fois le plafond noyau et le drop-in du service (évitez `systemctl --user set-property` pour `TasksMax`, facilement oublié lors du clonage de VM ou de la synchronisation des répertoires de drop-ins) :

1. Relevez la limite globale de threads du noyau dans `/etc/sysctl.d/99-nocobase-runner-threads.conf`, puis appliquez avec `sudo sysctl --system` :

   ```ini
   kernel.threads-max = 65536
   ```

2. Relevez les limites de processus et de tâches cgroup dans `~/.config/systemd/user/nocobase-runner.service.d/tasks.conf` :

   ```ini
   [Service]
   LimitNPROC=8192
   TasksMax=4096
   ```

Vérifiez également ces valeurs standards :

- `LimitNOFILE=1048576` pour les E/S fichiers parallèles dans les grands dépôts.
- `vm.max_map_count=1048576` pour les grands mappages mémoire utilisés par les bases de données et runtimes.
- Si un hôte exécute fréquemment plusieurs instances de `vite` ou `tsx watch` en parallèle, ajoutez `fs.inotify.max_user_instances = 1024` et `fs.inotify.max_user_watches = 524288` sous `/etc/sysctl.d/`.

### Limite de tas Node.js

Les grands monorepos TypeScript atteignent souvent la limite par défaut d'environ 4 Go du tas Node.js lors des builds complets ou des vérifications de types. Relevez-la via un drop-in :

`~/.config/systemd/user/nocobase-runner.service.d/node-heap.conf` :

```ini
[Service]
Environment="NODE_OPTIONS=--max-old-space-size=8192"
```

Avec les garde-fous externes `MemoryMax` et `OOMPolicy=continue` en place, les étapes de build lourdes disposent de la marge nécessaire pour aboutir sans compromettre la stabilité de l'hôte.

### Recharger et vérifier

Après avoir écrit l'ensemble des drop-ins, rechargez systemd, redémarrez le runner et contrôlez les valeurs effectives :

```bash
systemctl --user daemon-reload
systemctl --user restart nocobase-runner.service
systemctl --user show nocobase-runner.service \
  -p OOMPolicy -p MemoryHigh -p MemoryMax -p MemorySwapMax \
  -p TasksMax -p LimitNPROC -p LimitNOFILE -p KillMode
```

## Mise en cache des dépendances et nettoyage disque

`nocobase-runner` intègre nativement la réutilisation des caches et le nettoyage automatique afin de maintenir une empreinte disque stable dans la durée :

- **Magasin de dépendances partagé (`.pnpm-store`)** : situé dans `~/.nocobase-runner-work/.pnpm-store`, il crée des liens durs vers les paquets entre toutes les tâches de l'hôte pour réduire drastiquement l'espace disque consommé et les temps d'installation.
- **Cache partagé de dépôts nus (`repos`)** : situé dans `~/.nocobase-runner/repos`, il fournit les objets Git localement pour les checkouts et l'initialisation des sous-modules sans retélécharger tout l'historique.
- **Nettoyage automatique planifié (GC)** :
  - Supprime automatiquement les répertoires `.task` et `.manager.task` après la fin des tâches et élague le `.pnpm-store` partagé.
  - Purge les répertoires régénérables (`node_modules`, `.next`, `.turbo`, etc.) des workspaces inactifs au-delà de `artifact-ttl` (24 h par défaut) tout en préservant les fichiers source.
  - Ignore tout workspace contenant des commits non poussés ou des modifications locales afin qu'aucun travail ne soit perdu.
  - Définissez une réserve disque adaptée à la taille de votre SSD — par exemple `nocobase-runner config set min-free-disk 15G` — en complément de la [mise en pause automatique en cas de surcharge](runtimes.md#resource-overload) de Studio.

<span id="multi-tool-same-host"></span>

## Co-localiser plusieurs outils sur un même runtime

L'optimisation OS garantit la stabilité de chaque hôte ; **co-localiser au moins deux outils de code et modèles sur chaque hôte Runner** garantit la rapidité d'exécution au quotidien. Lorsque la coordination, la conception, le développement et la revue croisée indépendante tournent sur le même hôte, chaque étape réutilise le checkout du dépôt, les dépendances installées et les artefacts de build déjà présents — supprimant les démarrages à froid répétés et réduisant aussi bien la latence que le gaspillage de ressources.

### Pourquoi ne pas séparer les hôtes par agent

Spécialiser chaque hôte par outil ou modèle (par exemple un hôte A pour les outils de revue et un hôte B pour les outils de développement) contraint chaque tâche à rebondir d'une machine à l'autre tout au long du workflow standard (coordination → conception → implémentation → revue croisée indépendante → correctifs → tests de réception) :

::figure studio-runtime-co-location | Passages de relais inter-hôtes avec séparation par agent vs co-localisation de plusieurs outils dans un même workspace sur un seul hôte runtime

| Dimension | Hôtes séparés par agent (relais inter-hôtes) | Outils co-localisés sur un hôte (boucle en workspace unique) |
| --- | --- | --- |
| Vitesse | Chaque changement d'hôte démarre à froid : nouveau checkout, init des sous-modules, `pnpm install` et rebuild — ajoutant plusieurs minutes à chaque aller-retour. | L'environnement s'initialise une seule fois ; revues, correctifs et tests réutilisent immédiatement les dépendances et sorties de build existantes. |
| Disque et cache | Une même tâche duplique les workspaces et `node_modules` sur plusieurs machines, fragmentant le taux de succès du cache. | Un seul workspace par tâche, forte réutilisation de `.pnpm-store` et nettoyage propre sur un seul hôte après achèvement. |
| Consommation de tokens | Les sauts entre hôtes et la perte de contexte obligent les agents à réexplorer la structure du dépôt et les scripts de build. | Un routage adapté à chaque étape combiné à la réutilisation de session à chaud limite les relectures redondantes du dépôt. |
| Disponibilité | La perte ou la saturation d'un hôte spécialisé bloque toutes les étapes de revue ou de développement de l'équipe. | Chaque hôte Runner est interchangeable et peut mener une tâche de bout en bout, revue inter-modèles incluse. |

### Bonnes pratiques de routage par étape et de revue croisée

Combinez des outils commerciaux ou open source selon votre budget et votre politique de conformité. L'essentiel consiste à définir des responsabilités claires dans [Configurer l'équipe d'agents](agents.md) et à installer l'ensemble de la panoplie sur chaque hôte :

| Étape | Facteur déterminant | Recommandation de routage |
| --- | --- | --- |
| Coordination | Respect fiable du workflow, lecture précise des retours de revue et des statuts CI | Désignez un Agent coordinateur principal fiable ainsi qu'un second outil/modèle en secours. |
| Conception et débogage approfondi | Fortes capacités de raisonnement et couverture des cas limites | Orientez vers un modèle à fort raisonnement afin de verrouiller le plan avant de coder. |
| Développement courant et refactorisation | Exécution d'ingénierie régulière, gestion des contextes longs, bon rapport coût/vitesse | Orientez vers votre agent d'implémentation principal ; confiez les tâches centrées sur l'UI à un modèle solide en finition frontend. |
| Revue croisée indépendante et réception | Regard neuf, exempt de biais d'implémentation | Ne laissez jamais un modèle relire son propre code : faites intervenir un autre fournisseur ou modèle directement sur place dans le même workspace. |

Exemples d'associations d'outils :

- **Stack multi-fournisseurs commerciale** : installez Claude Code, Codex et Antigravity CLI sur chaque hôte — par exemple Codex pour l'implémentation de grande ampleur et la coordination, Claude Code pour le frontend et les revues critiques, et Antigravity CLI pour l'architecture, le débogage difficile et la revue croisée indépendante.
- **Stack open source ou hybride** : associez OpenCode ou DeepSeek Harness (sur modèles à poids ouverts) à un outil à fort raisonnement sur chaque hôte — les modèles ouverts prennent en charge l'implémentation courante et les tests tandis que le second modèle assure la conception et la revue croisée sur place.

Adoptez ces réflexes de réutilisation de session pour maîtriser la consommation de tokens :

- **Correctifs consécutifs par le même exécutant** : réutilisez la session à chaud dans le même workspace pour traiter les commentaires de revue ou les échecs CI sur la même PR/branche.
- **Première revue indépendante ou nouvelle exigence** : démarrez à neuf avec `--fresh-session` pour éviter l'enflure du contexte et le biais de confirmation.
- **Re-vérification des blocages au sein d'un même cycle de revue** : réutilisez la session de revue initiale uniquement sur les diffs incrémentaux (`old_sha..new_sha`), en plafonnant la réutilisation à 2 tours.

### Vérifier la configuration multi-outils sur chaque hôte

- **Utilisateur OS et `PATH` partagés** : installez tous les outils de code (`claude`, `codex`, `agy`, `opencode`, `dsh`, etc.) sous le même utilisateur système qui exécute `nocobase-runner` et assurez-vous qu'ils figurent dans le `PATH` du service (par exemple `~/.local/bin`).
- **Authentification non interactive** : connectez chaque outil — ou injectez les identifiants via `nocobase-runner env set` ou l'environnement géré de l'hôte — sous cet utilisateur de service. Ne validez jamais d'identifiants dans un dépôt Git.
- **Contrôler l'homogénéité dans Studio** : ouvrez **Agent Management › Runtimes** et vérifiez que chaque hôte partagé active tous les outils du workflow avec le statut **Signed in**.

## Liste de contrôle de mise en service d'un nouveau runtime

Confiez cette liste de contrôle à votre agent de code local ou à votre ingénieur d'exploitation lors de chaque provisionnement d'un nouvel hôte Runner :

- [ ] **Isolation et matériel** : VM Linux dédiée (Ubuntu 24.04 LTS recommandé), séparée de Studio, avec au moins 16 vCPU, 32 Go de RAM et 200 Go+ de disque (SSD 300 Go recommandé).
- [ ] **Utilisateur de service et linger** : utilisateur non-root dédié avec `sudo loginctl enable-linger "$USER"` vérifié (`State=active`, `Linger=yes`).
- [ ] **Tampon mémoire hiérarchisé** : `zramswap` (`ALGO=zstd`, `PERCENT=50`, `PRIORITY=100`), `/swapfile` de 4 à 8 Go, `vm.swappiness=20` et `vm.page-cluster=0` actifs dans `swapon --show`.
- [ ] **Limites noyau de threads et watches** : `/etc/sysctl.d/99-nocobase-runner-threads.conf` (`kernel.threads-max = 65536`) appliqué via `sudo sysctl --system`, ainsi que `fs.inotify.max_user_instances` et `fs.inotify.max_user_watches` relevés si nécessaire.
- [ ] **Tous les outils de code et CLI Git** : chaque outil requis pour la coordination, le développement et la revue ainsi que la CLI Git correspondante (`gh`, `glab`, `gt`, etc.) installés, authentifiés de manière non interactive et présents sur le `PATH` du service.
- [ ] **Enregistrement et configuration de base** : enregistré avec un jeton Studio neuf ; `settings.json` contient `"autoUpdate": true` et `"agentTools": "runner"` ; `nocobase-runner config set min-free-disk 15G` configuré (la valeur par défaut n'est que de `5G`).
- [ ] **Quatre drop-ins systemd** : `memory.conf` (en conservant 4 à 6 Go de marge au-dessus du seuil de pause mémoire de Studio), `oom.conf` (`OOMPolicy=continue`), `tasks.conf` (`LimitNPROC=8192`, `TasksMax=4096`) et `node-heap.conf` (`NODE_OPTIONS=--max-old-space-size=8192`).
- [ ] **Rechargé et vérifié** : `systemctl --user show nocobase-runner.service` confirme l'activation de `OOMPolicy`, `MemoryHigh`, `MemoryMax`, `MemorySwapMax`, `TasksMax` et `LimitNPROC`.
- [ ] **Paramètres Studio** : portée définie sur **Shared**, tous les outils du workflow activés et `slots` adaptés à la RAM de l'hôte.
- [ ] **Test de validation de bout en bout** : `nb-studio runtime list --json` affiche l'hôte en ligne avec `authenticated: true` pour chaque outil, et une tâche de test mène à bien l'implémentation et la revue croisée indépendante au sein d'un seul workspace sur cet hôte.
