---
title: CLI
metaDescription: "Installation et enregistrement manuels des plugins de validation, périmètre de l'App CLI, commandes locales pnpm nocobase approvals, synchronisation de versions, configuration config.yml et codes d'erreur."
---

Référence pour l'installation et l'enregistrement manuels des plugins de validation, le périmètre d'exploitation de l'App CLI, les commandes d'ingénierie locales `pnpm nocobase approvals`, la configuration bas niveau dans `config.yml` et les codes d'erreur de développement.

## Installation et enregistrement manuels

En règle générale, vous pouvez demander à votre Coding Agent d'activer le plugin. Pour enregistrer Community manuellement depuis la racine de l'application :

```bash
pnpm nocobase plugin register approvals
```

Cette commande enregistre le plugin dans `server/plugins.ts`, `client/plugins.ts` et `cli/plugins.ts` (l'enregistrement CLI se branche sur `pnpm build` afin d'inclure les définitions de validation dans les artefacts de build), crée et enregistre `server/config/approvals.ts` (avec `defineApprovalsConfig()`), et synchronise le Skill des validations.

Pour les capacités Pro (concepteur, Agent en ligne, pages de formulaire personnalisées, réécriture en base externe), configurez d'abord l'accès au registre commercial (voir [Mise à niveau de version](../../../manual/operations/upgrade.md)), puis enregistrez les deux plugins ensemble en plaçant Community en premier (ce qui bascule la configuration vers `defineApprovalsProConfig()` ; le concepteur n'a plus besoin de `@codemirror/*` ni de `@lezer/highlight`, les applications qui ne les avaient installés que pour le concepteur peuvent donc les retirer) :

```bash
pnpm nocobase plugin register approvals approvals-pro
```

Redémarrez l'application après l'enregistrement. `@nocobase/app-plugin-agents` et `@nocobase/app-plugin-template-print` sont des dépendances pairs facultatives de Pro : omettre l'un ou l'autre laisse le reste de Pro (concepteur, validations parallèles, sous-flux, délégation, ajout de signataires et impression du document standard) fonctionner normalement tout en masquant les entrées Agent ou en désactivant les modèles d'impression Word. Pour la liste complète des tokens de services publics des validations, consultez [Service tokens](../../reference/service-tokens.md#agents-validations-et-base-de-connaissances).

> [!NOTE]
> `@nocobase/app-plugin-approvals` ne partage aucune table, route ni identifiant global avec les plugins obsolètes `@nocobase/app-plugin-approval` ou `@nocobase/app-plugin-task-center`, et ne lit ni ne migre leurs données.

## Périmètre d'exploitation de l'App CLI

Les administrateurs d'exploitation ou les Agents locaux autorisés connectés à l'[App CLI](../cli/app-cli.md) peuvent interroger et gérer les validations sur une application en cours d'exécution via `nocobase-app approvals` (exécutez `nocobase-app approvals --help` pour voir les commandes accessibles à votre compte) :

- **Contrôle selon vos permissions** : chaque commande s'exécute avec l'identité de l'utilisateur connecté et les mêmes permissions que l'interface d'administration. Les Agents sont contrôlés de la même façon : avec `documents/view`, par exemple, un Agent peut consulter les demandes d'autres personnes.
- **Commandes à confirmer** : les commandes marquées ✓ dans la colonne « Confirmation » demandent d'abord votre accord sur votre poste, et nécessitent `--yes` en mode non interactif. L'Agent en ligne ne peut pas les exécuter : il reçoit `CONFIRMATION_REQUIRED`, même avec `--yes`, et une personne doit terminer l'action.
- **Usages opérationnels typiques** : dupliquer une version utilisée et affecter des intervenants dans les environnements cibles Community (`versions copy` + `versions env set`), vérifier ses tâches personnelles en attente (`tasks list --box pending`), consulter le `retryId` des synchronisations externes en échec et gérer les sous-flux Pro avec `approvals subflows options / issues / source / sources / retry / reassign / continue`.

### Commandes distantes

L'accès CLI est désactivé par défaut ; un administrateur doit d'abord [l'activer](../../../manual/foundation/cli-and-mcp.md). Toutes les commandes ci-dessous commencent par `nocobase-app approvals` et seules les options obligatoires sont indiquées. Pour la liste complète, exécutez `nocobase-app approvals <commande> --help`.

La colonne des permissions omet le préfixe `approvalFlows.` ; lorsque des permissions sont séparées par `/`, une seule suffit. `versions copy` et les commandes qui exigent une permission de gestion, de configuration, de publication, de suppression ou de passation nécessitent aussi la permission de consultation du même groupe (`flows/view` ou `documents/view`).

| Commande | Édition | Permission | Confirmation | Rôle |
| --- | --- | --- | --- | --- |
| `list` | Community | `flows/view` | | Lister les validations |
| `get <key>` | Community | `flows/view` | | Afficher l'aperçu d'une validation, dont `settingsRevision` et la version actuelle |
| `functions list` | Community | `flows/view` | | Lister les fonctions enregistrées que les hooks peuvent appeler |
| `roles list` | Community | `flows/view` | | Lister les rôles utilisables comme demandeurs ou intervenants |
| `people list` | Community | `flows/configure` / `documents/manage` / `documents/handover` | | Rechercher des personnes et leur identifiant utilisateur |
| `deliveries list <key>` | Community | `flows/view` | | Afficher l'historique d'importation et de livraison d'une validation |
| `settings update <key> --revision --enabled` | Community | `flows/publish` | ✓ | Ouvrir ou fermer les soumissions |
| `delete <key>` | Community | `flows/delete` | ✓ | Supprimer une validation sans demande |
| `versions list <key>` | Community | `flows/view` | | Lister les versions |
| `versions get <key> <no>` | Community | `flows/view` | | Afficher les personnes, les éléments manquants et les fichiers d'une version |
| `versions copy <key> <no>` | Community | `flows/configure` / `flows/manage` | | Copier une version, personnes comprises, en nouvelle version candidate |
| `versions env set <key> <no>` | Community | `flows/configure` | | Définir les intervenants de cet environnement |
| `versions enable <key> <no> --revision` | Community | `flows/publish` | ✓ | Utiliser une version |
| `versions delete <key> <no>` | Community | `flows/delete` | ✓ | Supprimer une version inutilisée |
| `tasks list` | Community | — | | Lister vos tâches en attente, traitées et reçues en copie |
| `documents list` | Community | `documents/view` | | Lister toutes les demandes |
| `documents get <id>` | Community | `documents/view` | | Afficher le détail d'une demande |
| `documents events list <id>` | Community | `documents/view` | | Afficher l'activité d'une demande |
| `documents terminate <id> --request-id --reason` | Community | `documents/manage` | ✓ | Interrompre une demande |
| `options` | Pro | `flows/view` | | Lister les nœuds, actions, rôles et tables disponibles à la conception |
| `data options` | Pro | `flows/view` | | Lister les connexions, tables et champs accessibles aux hooks |
| `create` | Pro | `flows/manage` | | Créer une validation |
| `import` | Pro | `flows/manage` | ✓ | Importer des paquets de validation comme versions candidates |
| `export <key> --version` | Pro | `flows/view` | | Exporter une version au format ZIP |
| `versions create <key>` | Pro | `flows/manage` | | Créer une version candidate modifiable |
| `versions editor <key> <no>` | Pro | `flows/view` | | Afficher les fichiers, les diagnostics et les auteurs des modifications d'une version |
| `versions edit <key> <no>` | Pro | `flows/manage` | | Modifier plusieurs fichiers d'une version |
| `versions file get <key> <no> <path>` | Pro | `flows/view` | | Lire un fichier |
| `versions file put <key> <no> <path>` | Pro | `flows/manage` | | Écrire un fichier |
| `versions file delete <key> <no> <path> --revision` | Pro | `flows/manage` | | Supprimer un fichier |
| `check <key> <no>` | Pro | `flows/view` | | Vérifier une version |
| `diff <key> <no>` | Pro | `flows/view` | | Comparer deux versions |
| `simulate <key> <no>` | Pro | `flows/view` | | Simuler le parcours pour un jeu de valeurs |
| `test run <key>` | Pro | `flows/manage` | | Exécuter les cas de test |
| `test get <runId>` | Pro | `flows/view` | | Afficher les résultats d'un test |
| `test cancel <runId>` | Pro | `flows/manage` | | Annuler un test |
| `preview-handover` | Pro | `documents/handover` | | Prévisualiser les tâches concernées par une passation |
| `handover` | Pro | `documents/handover` | ✓ | Exécuter une passation de tâches |
| `documents retry-external-sync <id> <effectId>` | Pro | `documents/manage` | ✓ | Relancer une synchronisation externe en échec |
| `subflows options` | Pro | `flows/view` | | Lister les validations utilisables comme sous-flux et leurs champs |
| `subflows issues` | Pro | `documents/view` | | Lister les incidents de sous-flux à traiter |
| `subflows source <id>` | Pro | `documents/view` | | Afficher l'origine d'une demande de sous-flux |
| `subflows sources --document-ids` | Pro | `documents/view` | | Afficher l'origine de plusieurs demandes de sous-flux que vous devez soumettre |
| `subflows retry <nodeRunId> --attempt` | Pro | `documents/manage` | ✓ | Relancer une étape de sous-flux en échec |
| `subflows reassign <nodeRunId> --attempt --initiator-id` | Pro | `documents/manage` | ✓ | Changer le demandeur d'un sous-flux |
| `subflows continue <nodeRunId> --attempt` | Pro | `documents/manage` | ✓ | Continuer sans enregistrer les résultats |

Points d'attention :

- **`settings update`** : ouvrez ou fermez les soumissions avec `--enabled=true` ou `--enabled=false`. Indiquez dans `--revision` la valeur `settingsRevision` renvoyée par `approvals get <key>`. Si les réglages ont changé entre-temps, vous obtenez `SETTINGS_CHANGED` ; relisez-les puis réessayez.
- **`versions enable`** : ouvre aussi les soumissions par défaut ; ajoutez `--enable-flow=false` pour conserver l'état actuel.
- **`test run`** : répond immédiatement par défaut, tandis que les tests se poursuivent en arrière-plan. Ajoutez `--wait-ms <millisecondes>` (6000 au maximum) pour attendre les résultats ; s'ils ne sont pas prêts à temps, utilisez `test get <runId>`.
- **`diff`** : avec `--summary-only`, chaque fichier n'indique que son chemin et le type de changement, sans contenu.
- **`versions get`** : `--names-only` liste uniquement les chemins des fichiers ; `--paths` sélectionne les fichiers à lire.
- **`check`** : renvoie `valid`, `errors` (nombre d'erreurs), `warnings` (nombre d'avertissements) et `problems` (détails). La commande réussit même si elle trouve des erreurs ; dans un script, vérifiez `valid`.
- **Fichiers de code** : importer ou modifier du code, comme des hooks ou des pages de formulaire personnalisées, nécessite aussi `flows/code` ; modifier la version en cours d'utilisation nécessite aussi `flows/publish`.
- **Conditions d'utilisation** : `tasks list` nécessite une connexion personnelle ou une clé API personnelle ; `export` télécharge un fichier et n'est donc pas utilisable par l'Agent en ligne.

## Commandes d'ingénierie locales et vérification de build

Exécutez `pnpm nocobase approvals <command>` depuis la racine du dépôt de l'application pour agir sur les répertoires locaux de validation et la base de données locale sans connexion ni vérification des permissions de validation (ajoutez `--json` pour une sortie structurée : `result` en cas de succès, `error.code` et `error.details` en cas d'échec ; les paquets de déploiement compilés n'incluent que `check`). Les commandes Pro nécessitent l'enregistrement des deux plugins de validation dans `cli/plugins.ts`.

| Commande | Édition | Où elle s'exécute | Rôle |
| --- | --- | --- | --- |
| `check [dir]` | Community | Répertoire source, déploiement | Valider un ou tous les répertoires de validation sans importer (`--offline` charge les extensions enregistrées et les conditions de département ; `--version <no>` vérifie par rapport aux intervenants enregistrés d'une version). Termine avec le code 1 en cas d'erreur |
| `list` / `versions list <key>` | Community | Répertoire source | Lister les validations et les versions dans la base de développement locale sans redémarrer |
| `import <dir>` / `enable <key>` / `disable <key>` | Community | Répertoire source | Importer une version candidate (modèles Word inclus) ou activer/désactiver une validation en développement local ; prend en charge `--dry-run` (développement uniquement, contourne les permissions de l'application) |
| `test [dir]` | Community | Répertoire source | Exécuter les cas `tests/` sur une base SQLite temporaire (`--only <id>`, `--tag <tag>`). Termine avec le code 1 en cas d'échec |
| `build` | Community | Répertoire source | Valider toutes les validations, les copier dans `dist/approvals/` et générer `manifest.json` (s'exécute automatiquement lors de `pnpm build`) |
| `verify <dir>` | Community | Répertoire source | Vérifier qu'un paquet de déploiement décompressé correspond à l'extraction courante et à `manifest.json` |
| `simulate <key> <no>` | Pro | Répertoire source | Simuler le parcours, les intervenants et les événements via `--file <json>` ou directement avec `--applicant` / `--values` / `--action-steps` (`--path-only` ignore les transactions de hooks), sans créer de demande |
| `diff <key> <no>` | Pro | Répertoire source | Comparer avec le parent, une autre version (`--against <no>`) ou un répertoire local (`--dir <path>`) ; `--summary-only` omet le contenu des fichiers |
| `sync pull` / `sync status` / `sync push` | Pro | Répertoire source | Synchroniser les fichiers locaux avec les versions liées dans la base de données locale |

En CI ou avant une mise en ligne manuelle, exécutez depuis la racine de l'application :

```bash
pnpm nocobase approvals check approvals/expense-claim --offline
pnpm nocobase approvals check approvals/expense-claim
pnpm nocobase approvals test approvals/expense-claim
pnpm build
```

Vous pouvez exécuter `sh .agents/skills/nocobase-app-plugin-approvals/scripts/verify-build.sh` dans une extraction propre afin de confirmer que le paquet décompressé correspond bien aux sources.

## Synchroniser les fichiers locaux avec une version

<span class="edition-badge professional" title="Disponible dans les éditions Professional et Enterprise">Professional+</span>

Ces commandes opèrent uniquement sur les fichiers du dépôt local et sur la base de développement locale (jamais en production), et n'écrivent jamais dans les fichiers d'intervenants :

| Commande | Rôle |
| --- | --- |
| `pnpm nocobase approvals sync pull <key> --version <no>` | Rapatrier une version dans `approvals/<key>/` et la lier (`--current` sélectionne la version active, `--dir <path>` indique le répertoire) |
| `pnpm nocobase approvals sync pull <key> --version <no> --bind` | Lier sans écraser les fichiers locaux existants |
| `pnpm nocobase approvals sync status <key>` | Comparer les changements locaux par rapport à la version liée |
| `pnpm nocobase approvals sync push <key>` | Réécrire les fichiers locaux vers une version candidate liée non utilisée en conservant les intervenants d'environnement |

Si les deux côtés ont évolué, sauvegardez vos modifications locales, rapatriez la version cible dans un répertoire temporaire pour fusionner, puis rétablissez le lien avec `sync pull --version <no> --bind`. Pour livrer une nouvelle version candidate indépendante, exécutez `pnpm nocobase approvals import <dir>`.

## Configuration et variables d'environnement

Les paramètres d'exécution bas niveau se trouvent sous `approvals` dans `config.yml` et prennent effet après le redémarrage de l'application. Les variables d'environnement prévalent sur `config.yml` ; **une variable `APPROVALS_*` définie mais vide empêche le démarrage de l'application**. Les options indiquées Pro ci-dessous s'appliquent lorsque `@nocobase/app-plugin-approvals-pro` est enregistré ; omettez-les si Pro n'est pas activé.

| Réglage | Édition | Valeurs | Défaut | Variable d'environnement | Description |
| --- | --- | --- | --- | --- | --- |
| `dir` | Community | Chemin | `approvals/` (`dist/approvals/` en déploiement) | `APPROVALS_DIR` | Chemin du répertoire de validations, résolu relativement à la racine de l'application |
| `timeZone` | Community | Fuseau horaire IANA | Fuseau horaire du serveur | `APPROVALS_TIME_ZONE` | Fuseau horaire utilisé pour calculer les segments de date des numéros de document sur toutes les validations (ex. : `Asia/Shanghai`) |
| `agentMaxSteps` | Pro | Entier positif | `200` | `APPROVALS_AGENT_MAX_STEPS` | Nombre maximal d'étapes de modèle par tour pour les nouvelles sessions de validation en ligne |
| `env.file` | Pro | Nom | Non défini (lit `env.json`) | `APPROVALS_ENV_FILE` | Ex. : `prod` lit `env.prod.json` et ne se replie pas sur `env.json` s'il est absent |
| `ui.packages` | Pro | Liste de noms de paquets npm | `[]` | `APPROVALS_UI_PACKAGES` (séparés par des virgules) | Paquets npm tiers supplémentaires autorisés dans les pages de formulaire personnalisées (doivent être installés dans les `dependencies` de l'application) |

`approvals.agent` est obsolète et ignoré ; l'accès à l'édition par l'Agent en ligne est entièrement régi par les permissions sur les flux de validation.

## Codes d'erreur de développement et de compilation

Les codes ci-dessous surviennent lors de la rédaction d'un paquet de validation, du contrôle de types des hooks ou de la compilation d'une page de formulaire personnalisée :

| Code d'erreur | Signification et action |
| --- | --- |
| `LOCALE_KEY_MISSING` | Une clé de traduction référencée manque dans la langue par défaut ; ajoutez-la avant d'importer |
| `DRAFT_HAS_ERRORS` / `DRAFT_CHANGED` | La version comporte des erreurs de validation et ne peut ni être simulée ni être activée, ou la `revision` est obsolète et doit être rechargée |
| `HOOKS_SHAPE`, `HOOKS_METADATA_REQUIRED`, `HOOKS_DUPLICATE_ID`, `HOOKS_WHEN_INVALID` | Chemin de hook, export, métadonnées (`id`/`title`/`description`/`kind`) ou filtre `when` invalides |
| `HOOKS_TYPE`, `HOOKS_UNKNOWN_FUNCTION`, `HOOKS_FUNCTION_NOT_READONLY`, `HOOKS_DATA_NOT_ALLOWED` | Erreur de type dans un hook, fonction non enregistrée dans `register()`, fonction d'écriture appelée dans un hook d'interception ou accès interdit à une table de validation |
| `UI_COMPILE`, `UI_IMPORT` | Erreur de compilation d'une page de formulaire personnalisée ou importation npm non autorisée |
| `PARALLEL_INVALID` / `SUBFLOW_INVALID` / `NUMBERING_INVALID` | Moins de deux branches parallèles, cible/demandeur/correspondance de sous-flux invalide ou format de numéro de document invalide |
| `PEOPLE_NOT_PORTABLE` / `REFERENCE_NOT_FOUND` | Avertissement lorsque `flow.json` nomme directement des identifiants d'utilisateur ou de département (privilégiez `env` ou les rôles) ; ou département/rôle introuvable dans l'environnement cible bloquant l'activation |
| `INVALID_PACKAGE` | L'archive ZIP de validation téléversée présente une structure ou un format invalide |
