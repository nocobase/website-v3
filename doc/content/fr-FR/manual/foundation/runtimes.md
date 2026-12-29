---
title: Runtimes
metaDescription: "Connectez des hôtes nocobase-runner pour alimenter vos agents de code en ligne sur 22 outils de développement, avec portées personnelle ou partagée, limites de concurrence, mise en pause automatique sur quota et protection d'espace disque."
---

**Runtimes (`nocobase-runner`)** constitue le **socle d'exécution et d'outils de développement** pour les **agents de code** en ligne — en complément de [Services de modèles](models.md), qui alimente les Chat Agents. En connectant vos propres serveurs, machines virtuelles ou postes de développement, vos agents de code en ligne peuvent piloter des outils de code authentifiés localement pour analyser du code, lancer des tests, invoquer la CLI applicative et mener des tâches d'ingénierie complexes en plusieurs étapes.

Si votre équipe utilise uniquement des [Chat Agents](business-agents.md) adossés à des LLM, vous n'avez besoin d'aucun runtime.

- **Administration** : **System settings › AI › Runtimes** (`/main/settings/runtimes`)
- **Runtimes personnels** : tout membre connecté peut relier son propre poste de travail directement depuis **Personal settings › Agent** (`/main/me/agent`), sans droits d'administration.

![Liste System settings › AI › Runtimes affichant des serveurs partagés et des postes personnels avec leur statut en ligne, la concurrence active, les outils de code connectés, la portée de partage et la version du runtime](https://static-docs.nocobase.com/v3/manual/foundation/ai-runtimes.webp)

## Outils de code pris en charge et portées

Vingt-deux outils de développement majeurs sont pris en charge nativement (dont Claude Code, Codex, OpenCode, Cursor, Gemini CLI, Antigravity CLI, Qwen Code et Kimi CLI, avec Codex et Claude Code sélectionnés par défaut). Chaque runtime déclare une portée explicite :

- **Personal** : n'accepte que les exécutions déclenchées par son propriétaire et ne reçoit que les variables d'environnement de ce propriétaire — idéal pour connecter un poste personnel ou une machine de développement.
- **Shared** : accepte les exécutions de n'importe quel membre de l'équipe. Seuls les administrateurs disposant de la permission de gestion des runtimes peuvent créer des runtimes partagés, ou un propriétaire peut promouvoir un runtime personnel après confirmation de sécurité.

> [!WARNING] Un runtime n'est pas un bac à sable (sandbox)
> Les outils de code s'exécutent avec l'ensemble des permissions locales de l'utilisateur système qui fait tourner `nocobase-runner`. Déployez toujours vos runtimes partagés ou de production dans des VM dédiées, des conteneurs ou des hôtes isolés — jamais sur des postes contenant des fichiers personnels sensibles ni sur des serveurs de base de données de production primaires.

## Connecter un hôte et le mettre en service

1. **Créer le runtime et émettre un jeton à usage unique** : cliquez sur **Add runtime**, choisissez la portée (Personal / Shared), les outils de code autorisés et la concurrence maximale (`3` par défaut, plage `1–64`, avec plafonds optionnels par outil) afin de générer un **jeton d'enregistrement à usage unique valable 10 minutes**.
2. **Installer et enregistrer sur la machine cible** : transmettez le prompt généré à un agent sur l'hôte afin qu'il vérifie **Node.js 24+**, l'authentification des outils et la configuration du démon (`launchd` sur macOS / `systemd` sur Linux), ou exécutez l'installateur en une ligne sur `macOS`, `Linux` ou `Windows (WSL)`.
3. **Activer l'agent de code** : une fois en ligne, l'hôte remonte automatiquement ses outils de code authentifiés et leurs modèles disponibles. Ouvrez **[System settings › AI › Agents](business-agents.md)**, cliquez sur **Add agent**, choisissez **Coding Agent**, puis cochez l'outil et le modèle à exposer.

> [!WARNING] Préparer la CLI applicative
> Un runtime affiché en ligne indique seulement que l'hôte est connecté. Pour traiter une conversation, un agent de code en ligne installe aussi le paquet de la CLI applicative depuis votre application. Si ce paquet manque, la conversation échoue avant toute réponse avec `cliUnavailable`.
>
> - **Production** : `pnpm build` empaquette automatiquement la CLI applicative.
> - **Développement local** : `pnpm dev` ne l'empaquette pas. Exécutez d'abord `pnpm nocobase cli build --universal` à la racine de l'application ; aucun redémarrage de l'application n'est ensuite nécessaire.

## Garde-fous d'exploitation

- **Suivi de quota et mise en pause automatique** : les outils qui exposent leurs fenêtres d'utilisation affichent en direct le taux de consommation et l'heure de réinitialisation ; définissez un seuil **Pause at** (`1–100%`) par outil pour interrompre la prise de nouvelles exécutions jusqu'à la réinitialisation du quota.
- **Protection disque et conservation des espaces de travail** : les hôtes cessent de prendre de nouvelles exécutions dès que l'espace disque libre passe sous le plancher de sécurité (sans interrompre les exécutions en cours) et conservent les espaces de travail comportant des modifications non commitées afin de ne jamais perdre de travail.
- **Politique locale sur l'hôte et mises à jour automatiques** : les dépôts autorisés et les noms de variables d'environnement transmises dans `~/.nocobase-runner/policy.json` sont gérés localement sur l'hôte et affichés en lecture seule dans l'interface (les valeurs secrètes ne sont jamais envoyées au serveur). Les démons se mettent à jour automatiquement entre deux exécutions, ou via `nocobase-runner update`.
- **Révocation et propriété** : un hôte actif doit d'abord être **révoqué** (invalidation des jetons et remise en file des exécutions en attente) avant de pouvoir être supprimé. Le nom, la concurrence et les quotas relèvent du propriétaire ; les administrateurs peuvent activer/désactiver des outils sur les hôtes partagés, lever les blocages de quota ou révoquer n'importe quel hôte en urgence.

## Documentation associée

- Activer les outils de code remontés comme assistants en ligne : [Agents métier](business-agents.md)
- Connecter des LLM cloud et locaux pour les Chat Agents et la Base de connaissances : [Services de modèles](models.md)
- Définir les tarifs ou les règles d'abonnement à `0 $` pour les outils de code : [Consommation et tarification](usage.md)
- Maintenir des procédures (SOP) et règles partagées lues par les agents en ligne : [Skills](skills.md)
- Installer et utiliser la CLI applicative, ou se connecter via MCP : [CLI et MCP](cli-and-mcp.md)
- Guide développeur pour configurer, empaqueter et distribuer la CLI applicative : [Développer › CLI applicative](../../develop/app/cli/app-cli.md)
