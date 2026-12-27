---
title: CLI et MCP
metaDescription: "Connectez en toute sécurité vos applications NocoBase 3 actives à Claude Code, Cursor, Codex, OpenCode et vos scripts CI : comparez App CLI et serveur MCP, configurez les interrupteurs MCP, le mode lecture seule et l'accès par module, et installez l'App CLI dynamique."
---

Au-delà des [agents métier](business-agents.md) intégrés à l'interface, vos équipes peuvent connecter directement une application NocoBase 3 en cours d'exécution à des clients IA locaux (Claude Code, Cursor, Codex, OpenCode) et à l'automatisation en ligne de commande. Deux canaux complémentaires sont intégrés : le **serveur MCP** pour un accès sans installation depuis votre client IA, et l'**App CLI** pour le scripting terminal, les transferts de fichiers et le Skill applicatif embarqué. Tous deux appliquent strictement les [rôles et permissions](roles-and-permissions.md) et la portée au niveau des lignes de l'appelant, et n'exposent jamais les actions marquées `humanOnly` ou interdites aux appels externes.

- **Administration MCP** : **System settings › AI › MCP** (`/main/settings/mcp`)
- **Configuration par les membres** : ouvrez le menu du compte en haut à droite et choisissez **Use in MCP client** ou **Use `<App>` in agent**

## Choisir entre MCP et App CLI

| Critère | Serveur MCP (`Use in MCP client`) | App CLI (`Use <App> in agent`) |
| --- | --- | --- |
| **Installation locale** | **Aucune installation** : collez l'URL du point de terminaison et la clé API dans votre client MCP | Installez la CLI de l'application en local (Node.js 24+, macOS / Linux / Windows WSL) |
| **Authentification** | **Clés API uniquement** (`X-API-Key` ou `Bearer`) | Connexion par appareil via navigateur (trousseau OS), clé API ou jeton de runtime |
| **Capacités** | Lecture/écriture JSON pur (pas de téléversement/téléchargement de fichiers), max 50 lignes/page, plafond de `64 Kio` par réponse | Téléversement/téléchargement de fichiers, sortie structurée `--json`, `--dry-run`, clés d'idempotence, Skill embarqué, mise à jour automatique |
| **Contrôles administrateur** | Interrupteur principal (désactivé par défaut), **mode lecture seule global**, liste d'exclusion par module + double contrôle « Use MCP » rôle et clé | Permission de rôle « Use application CLI » + réglages par route `cliRoute` / `humanOnly` |
| **Usage idéal** | Consultation rapide de données et actions légères depuis Cursor, Claude Code ou Codex | Traitements par lots en terminal, pipelines CI, flux avancés d'agents locaux et gestion des pièces jointes |

> [!TIP] App CLI et `pnpm nocobase`
> `pnpm nocobase` est la **CLI de développement du projet**, exécutée dans votre dépôt source (`dev`, `build`, migrations, contrôles de configuration). L'**App CLI** `<bin>` (`nocobase-app` par défaut, automatiquement nommée selon votre application) est distribuée aux membres et aux agents externes pour piloter l'**application en cours d'exécution** via HTTP.

## Activer et contrôler l'accès MCP

Configurez l'interrupteur global, la protection en lecture seule et la liste des modules autorisés dans **System settings › AI › MCP** :

![Page System settings › AI › MCP avec repères sur l'interrupteur principal et le mode lecture seule, le point de terminaison MCP et le guide de configuration, et l'accès par module avec aperçu des actions](https://static-docs.nocobase.com/v3/manual/foundation/ai-mcp.webp)

1. **Interrupteur principal et mode lecture seule** : désactivé par défaut (`/main/api/mcp` renvoie `404` tant qu'il est coupé) — sélectionnez d'abord vos modules autorisés avant de l'activer. Activer **Read-only operations only** bloque toute écriture côté serveur, ce qui est idéal pour l'analytique ou un premier déploiement.
2. **Point de terminaison MCP et guide de configuration** : expose trois méta-outils dynamiques (`list_modules`, `list_actions`, `invoke_action`) en Streamable HTTP sans état. Cliquez sur **Setup guide** (ou passez par le menu du compte) pour copier l'URL et des extraits prêts à l'emploi pour **Claude Code, Cursor, Codex, OpenCode** ou un prompt universel pour agent.
3. **Accès par module et actions** : les modules métier et système sont regroupés selon un modèle d'exclusion (les nouveaux modules métier sont ouverts tant qu'ils ne sont pas décochés) ; cliquez sur **View actions** sur un module pour auditer chaque action `READ` et `WRITE`.

*(Si le stockage dynamique de configuration est désactivé via `config.store.type: none`, la page passe en lecture seule : configurez `agents.mcp` dans `config.yml` puis redémarrez.)*

### Double contrôle d'authentification MCP

- Les cookies de navigateur et les jetons d'agents en ligne ne peuvent pas appeler `/main/api/mcp` : les requêtes doivent passer par une [clé API](api-keys.md).
- Pour une clé à portée limitée, **le rôle détenteur comme la portée propre de la clé doivent tous deux accorder « MCP client › Use MCP »** en plus de l'action métier ciblée — ne distribuez jamais de clé sans restriction lorsqu'une clé à portée limitée suffit.

## Installer et utiliser l'App CLI

### 1. Accorder l'accès et configurer un agent externe

1. Dans **System settings › Roles and permissions › Business operations**, accordez **Application CLI › Use application CLI** aux rôles cibles (activé par défaut pour les administrateurs, désactivé pour les autres rôles).
2. Les membres autorisés ouvrent le menu du compte › **Use `<App>` in agent**, qui génère un jeton de téléchargement éphémère (**30 minutes, 3 téléchargements maximum**, session navigateur humaine uniquement).
3. Copiez **Prompt for agent** dans Claude Code, Codex ou Cursor pour vérifier automatiquement Node.js 24+, installer `<bin>`, exécuter `<bin> skills install` afin d'enregistrer le Skill applicatif embarqué, lancer la connexion navigateur `/device` et vérifier `whoami`. Pour les jobs CI sans interface, passez sur **Manual setup** et authentifiez-vous avec une clé API à portée limitée :

```bash
export NOCOBASE_APP_SERVER=https://your-app.example.com
export NOCOBASE_APP_API_KEY=<your-api-key>
nocobase-app whoami --json
```

*(Les builds de production `pnpm build` empaquettent automatiquement la CLI universelle ; en mode local `pnpm dev`, un message invite l'administrateur à lancer `pnpm nocobase cli build --universal` si elle n'a pas encore été compilée.)*

### 2. Découverte dynamique des commandes et usage quotidien

L'App CLI découvre dynamiquement les commandes exposées par le serveur actif pour le compte connecté :

```bash
# Inspecter l'identité courante et les actions accordées
nocobase-app whoami --json

# Découvrir les groupes de commandes métier et la documentation par commande
nocobase-app --help
nocobase-app docs orders

# Interroger des enregistrements métier (filtrés selon la portée de l'appelant, en JSON structuré)
nocobase-app orders list --json

# Changer d'environnement ou mettre à jour la CLI et le Skill embarqué après une mise en ligne
nocobase-app profile list
nocobase-app update
```

- **Application identique des permissions** : exécuter `list` en tant qu'administrateur ou en tant que gestionnaire renvoie exactement le même périmètre de lignes que dans le navigateur ; les actions `humanOnly` et celles restreintes à l'usage interne n'apparaissent jamais dans l'arborescence de commandes et sont rejetées côté serveur.
- **Primitives pensées pour le scripting** : `--json` renvoie une enveloppe homogène avec codes de sortie standards (`0` succès, `1` erreur d'exécution/serveur, `2` erreur d'utilisation) ; les commandes d'écriture idempotentes acceptent `--operation-key <key>` et `--dry-run`.

## Demander à votre agent de code d'exposer des commandes métier

```prompt
Expose les opérations list, get, create et update-notes des commandes clients à l'App CLI et aux clients MCP afin que l'équipe puisse consulter les commandes et enregistrer des notes depuis le terminal ou ses outils IA locaux.
Garde « Approuver », « Rejeter » et « Annuler la commande » strictement réservés aux humains dans le navigateur et ne les expose jamais via CLI ou MCP.
```

## Documentation associée

- Créer des clés personnelles ou système selon le principe du moindre privilège : [Clés API](api-keys.md)
- Accorder les permissions « Use MCP » et « Use application CLI » : [Rôles et permissions](roles-and-permissions.md)
- Collaborer avec les agents intégrés dans le navigateur : [Agents métier](business-agents.md)
- Configurer `agents.mcp` dans `config.yml` : [Configuration de l'application](../operations/configuration.md)
- Guide développeur pour personnaliser l'App CLI : [Développer › Client CLI applicatif](../../core/developing-apps/cli-client.md)
