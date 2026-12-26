---
title: Préparer votre premier projet
metaDescription: Connectez un fournisseur Git, ajoutez un runtime partagé, configurez l'Agent coordinateur et initialisez votre premier projet après le déploiement de Studio.
---

Après avoir terminé [Déploiement en production](install.md) et configuré [Exploiter Studio avec un agent local](../admin/local-agent-ops.md), suivez ces quatre étapes pour connecter un fournisseur Git, mettre en ligne un runtime partagé, vérifier l'Agent coordinateur et initialiser votre premier projet.

![Gérez vos applications métier, suivez l'avancement des tâches et créez de nouveaux projets depuis la liste des projets](https://static-docs.nocobase.com/v3/studio/projects-list-en-20261225.webp)

## Exécuter la configuration avec votre agent de code local (recommandé)

Votre agent de code local peut piloter ces quatre étapes via `nb-studio` et SSH : connecter Git (GitHub, GitLab, Gitea ou Gitee), installer et régler votre Runner partagé, contrôler les paramètres de l'Agent coordinateur, puis créer et suivre le premier projet. Vous n'intervenez que pour les étapes d'autorisation, comme l'installation d'une GitHub App (ou la fourniture d'un jeton) et la première connexion aux outils de code sur le Runner.

```prompt
Lis https://docs.nocobase.com/fr-FR/studio/setup/new-project/ et aide-moi à préparer mon premier projet Studio :
1. Vérifie ou crée ma connexion Git avec nb-studio (<GitHub / GitLab / Gitea / Gitee, compte ou URL>) et confirme l'accès aux dépôts.
2. Inspecte et connecte mon hôte de runtime partagé <runner-1> en SSH, en vérifiant que les outils de code requis sont connectés et que le runtime est en ligne.
3. Vérifie les modèles de premier choix et de secours de l'Agent coordinateur.
4. Crée mon premier projet <nom-du-projet>, suis la tâche Initialize project jusqu'à son terme et confirme les réglages des contrôles et des aperçus de PR.
```

Les sections suivantes détaillent chaque étape dans l'interface afin que vous puissiez les réaliser manuellement ou vérifier le travail de l'agent.

## Intégrations de plateformes Git

Pour les fournisseurs par jeton (GitLab, Gitea, Gitee ou jeton GitHub), votre agent de code local peut créer et tester la connexion directement avec `nb-studio git connection create`. Pour la configurer depuis l'interface, ouvrez **Settings › Integrations › Git**, cliquez sur **Add connection** puis sélectionnez **GitHub** (pour GitLab, Gitee ou Gitea, consultez [Intégrations de plateformes Git](../configure/git.md)) :

1. Choisissez **My account** ou l'**Organization** cible. Si Studio fonctionne sur un réseau interne ou en localhost inaccessible aux webhooks publics, désactivez les webhooks et appuyez-vous sur l'interrogation planifiée (polling).
2. Cliquez sur **Create on GitHub**, suivez les étapes pour créer et installer la GitHub App, puis accordez **All repositories** sous **Repository access** afin que Studio puisse créer et consulter automatiquement les nouveaux dépôts.
3. Revenez dans Studio et vérifiez que la carte de connexion affiche **Connected** ainsi que le nombre de dépôts accessibles.

## Connecter un runtime partagé

Préparez un hôte Linux ou macOS dédié (nous recommandons 16 vCPU, 32 Go de RAM et 200 Go+ de disque — voir [Dimensionnement matériel et capacité](hardware.md) ; utilisez WSL sous Windows). Sous l'utilisateur non-root chargé d'exécuter le service en arrière-plan, installez **Node.js 24+**, **pnpm 11.11+**, **Git**, la CLI de votre plateforme Git (par exemple `gh`) ainsi qu'au moins un outil de code (Claude Code, Codex, OpenCode ou Pi).

Dans Studio, ouvrez **Agent Management › Runtimes** :

1. Cliquez sur **Add runtime** et définissez **Scope** sur **Shared**.
2. Sélectionnez les outils de code installés sur cet hôte, commencez avec une valeur prudente pour **Max concurrency** le temps de la vérification initiale, puis cliquez sur **Generate install command**.
3. Confiez la commande générée à votre [agent de code local](../admin/local-agent-ops.md#common-operations) pour l'exécuter en SSH (ou lancez-la directement sur l'hôte), puis attendez que le runtime passe à **Online** et que chaque outil affiche **Signed in**.

> [!TIP] Installez des outils de deux fournisseurs ou plus sur le même runtime
> Regroupez sur le même hôte Runner les outils de code utilisés pour la coordination, l'implémentation et la revue inter-modèles indépendante. Lorsqu'une tâche change de modèle d'une étape à l'autre, chaque étape réutilise le même checkout du dépôt, les mêmes dépendances et les mêmes artefacts de build au lieu de repartir à froid sur une autre machine.

Une fois votre runtime partagé de production en ligne, appliquez les réglages système détaillés dans [Optimisation du runtime](../configure/runtime-tuning.md). Pour l'ensemble des options de runtime, voir [Runtimes](../configure/runtimes.md).

## Configurer l'Agent coordinateur

Lorsqu'un runtime passe en ligne, les couples courants **Outil de code · Modèle** s'enregistrent automatiquement. Ouvrez **Agent Management › Agents** :

1. Vérifiez que **Where it runs** liste bien votre nouveau runtime partagé. Les descriptions de rôle par défaut suffisent pour démarrer.
2. Dans la carte **Lead Agent** en haut de la page, cliquez sur **Settings**, choisissez un modèle solide en raisonnement et planification en **First choice**, ajoutez un modèle **Fallback** si vous en disposez d'un autre, puis enregistrez.

![Configurer les modèles de premier choix et de secours de l'Agent coordinateur](https://static-docs.nocobase.com/studio-en-coordinator-20261111-normal-2x.webp)

Pour personnaliser les responsabilités des modèles et les limites d'exécution, consultez [Configurer l'équipe d'agents](../configure/agents.md).

## Créer votre premier projet

Ouvrez **Development › Projects** et cliquez sur **New project** (le créateur devient chef de projet par défaut) :

1. Saisissez un nom de projet et une description (par exemple **Supplier Management**).
2. Sous **Code location**, sélectionnez **New repository**, choisissez votre compte ou organisation Git connecté, saisissez un nom de dépôt libre et laissez **Private repository** activé.
3. Sélectionnez **NocoBase app** pour l'initialisation, conservez **Default template**, puis cliquez sur **Create**.

![Créer un dépôt privé initialisé avec le modèle d'application NocoBase par défaut](https://static-docs.nocobase.com/studio-en-new-project-20261111-normal-2x.webp)

Studio crée automatiquement une tâche **Initialize project**. L'Agent coordinateur assigne un Agent d'exécution pour générer l'architecture de l'application NocoBase, installer les dépendances et pousser le commit initial sur la branche par défaut. Le projet est prêt lorsque :

- le statut de la tâche **Initialize project** passe à **Done** ;
- la branche par défaut du dépôt contient le code complet de l'application NocoBase ;
- la vue d'ensemble du projet n'affiche plus la bannière **Complete project initialization**.

![Vue d'ensemble du projet affichant l'avancement des tâches et les raccourcis de paramètres](https://static-docs.nocobase.com/studio-en-supplier-overview-20261111-normal-2x.webp)

Pour rattacher un dépôt existant à la place, sélectionnez-le lors de la création du projet en laissant l'initialisation décochée — voir [Gérer les projets](../project/settings.md).

Après l'initialisation, vérifiez deux réglages indépendants sous **Project settings › Repository** :

- **Checks** : réglé par défaut sur **Agent self-check** afin que les tâches exécutent une vérification avant livraison sans CI externe. Si vous utilisez déjà GitHub Actions ou un autre système CI, basculez vers une CI externe — voir [Contrôles du dépôt](../configure/checks.md).
- **Preview environment** : conservez **Agent build** lorsque les relecteurs doivent tester l'interface avant la fusion, ou choisissez **Do not build** pour les dépôts qui n'ont pas besoin d'aperçu — voir [Aperçus de PR](../configure/pr-previews.md).

Une fois l'initialisation terminée, commencez à livrer vos demandes via [Mes sessions](../join/runner-agent.md) ou [Soumettre une demande](../use/raise-a-request.md). Lorsque vous serez prêt à inviter vos collègues, consultez [Membres et rôles](../admin/members-and-roles.md).
