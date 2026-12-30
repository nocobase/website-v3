---
title: CLI applicative
metaDescription: "Livrez une CLI autonome à votre marque pour les applications NocoBase 3 avec OpenAPI, cliRoute() et @nocobase/app-cli-client : gouvernance d'exécution de la CLI, empaquetage multiplateforme, distribution et dépannage."
---

Chaque application NocoBase 3 peut publier un client CLI autonome à sa marque (par exemple `my-app`) afin que les utilisateurs et les agents de code externes (tels que Claude Code, Codex ou T3 Code) puissent se connecter localement et exécuter des actions métier via HTTP sans accès au code source ni aux identifiants de base de données.

Contrairement aux commandes de maintenance locales sous `pnpm nocobase app ...` (voir [Écrire des commandes d'application](app-commands.md)), la CLI applicative dérive dynamiquement ses commandes métier à partir du manifeste OpenAPI du serveur. Toute la logique métier, la validation des entrées, les politiques par ligne et les contrôles d'accès s'exécutent côté serveur. Pour les instructions d'administration dans l'interface, voir [CLI et MCP](../../../manual/foundation/cli-and-mcp.md).

## Architecture et dérivation des commandes

Côté serveur, `CliService` (`cliToken` depuis `@nocobase/app-server/router`) publie le catalogue des commandes ; côté client, `@nocobase/app-cli-client` embarque les commandes intégrées d'authentification et utilitaires puis monte dynamiquement les commandes métier exposées par le serveur.

### D'OpenAPI à /api/cli/manifest et llms.txt

Le serveur inspecte chaque route enregistrée avec `describeRoute()` et expose deux endpoints de découverte :

- **`GET /api/cli/manifest`** : renvoie le manifeste de commandes en version 4 (`CLI_MANIFEST_VERSION = 4`) avec mise en cache `ETag` / `304 Not Modified`. La charge utile comprend l'`identity` de l'appelant, les `commands` disponibles et les entrées `withheld` regroupées par motif (`identity` ou `action`).
- **`GET /api/cli/llms.txt`** : génère une référence Markdown compacte des commandes conçue pour les agents de code externes, extensible avec des consignes propres à l'application via `cli.describe()`.

`@nocobase/app-cli-client` intègre les sous-commandes suivantes en plus des commandes métier montées dynamiquement :

| Sous-commande intégrée | Rôle |
| --- | --- |
| `login` / `logout` / `whoami` | Effectuer la connexion par autorisation d'appareil, révoquer la session ou consulter l'utilisateur et le serveur actifs |
| `profile` | Gérer plusieurs profils de serveurs et le profil par défaut |
| `docs` | Récupérer l'aide des commandes et la référence serveur `llms.txt` |
| `skills` | Installer et mettre à jour les Agent Skills empaquetés avec la CLI |
| `completion` / `logs` / `acp` | Générer la complétion shell, consulter les journaux locaux ou exécuter l'intégration ACP |
| `update` | Mettre à jour la CLI automatiquement et appliquer les renommages de binaire à chaud configurés par un administrateur |

### Personnaliser les arguments, readBinding et les clés d'idempotence avec cliRoute

Décomposez `...cliRoute(options)` dans le `describeRoute()` d'une route pour façonner sa présentation dans la CLI, ou passez `...cliRoute(false)` pour l'omettre du manifeste :

```ts
import {
  apiErrorResponses,
  apiValidator,
  cliRoute,
  dataResponse,
  describeRoute,
} from '@nocobase/app-server/router';

router.post(
  '/orders/:id/approve',
  authz.guard(ORDERS_APPROVE),
  describeRoute({
    tags: ['Orders'],
    operationId: 'approveOrder',
    summary: 'Approuver ou renvoyer une commande commerciale',
    security: [{ cookieAuth: [] }, { apiKeyAuth: [] }, { runToken: [] }],
    ...cliRoute({
      command: 'orders approve',
      action: 'orders/approve',
      args: [{ name: 'id', from: 'path', param: 'id', description: 'Identifiant de la commande' }],
      flags: {
        decision: { name: 'decision', alias: 'd', description: 'approved ou draft' },
      },
      confirm: 'Approuver cette commande commerciale ?',
      examples: ['orders approve ord_123 --decision approved'],
    }),
    responses: { 200: dataResponse(OrderSchema), ...apiErrorResponses },
  }),
  apiValidator('json', ApproveBody),
  handler,
);
```

En plus de `command`, `args`, `flags` (`alias`, `contentFile`, `contentFileNonEmpty`, `prompt`, `fromEnv`, `env`, `hidden`), `columns`, `confirm`, `identities`, `examples`, `action`, `requiresAll`, `requiresAny` et `hidden`, `cliRoute()` prend en charge trois capacités avancées :

- **Fichiers et téléversements** : déclarez les entrées de fichiers et les flux de téléversement avec `bodyFile`, `uploads`, `ticketUpload` et `changedFiles`.
- **`readBinding` (lecture automatique avant écriture)** : pour les mutations protégées par verrouillage optimiste de version ou par en-têtes `ETag`, `readBinding` demande à la CLI de récupérer automatiquement la ressource courante et d'injecter sa version avant d'exécuter la mutation.
- **Clés d'idempotence automatiques (`x-idempotency: true`)** : lorsqu'une route qui n'est pas en lecture seule marque un schéma d'en-tête requis avec `x-idempotency: true`, `CliService` dérive une option `--operation-key` (format `timestamp.UUID` de 50 caractères). Ce marqueur est interdit sur `GET`, `HEAD` et `OPTIONS`, et ne peut pas être combiné avec des flux multi-requêtes (`readBinding`, `uploads`, `ticketUpload` ou `changedFiles`).

Voir [Routes HTTP](../server/routes.md) et [Authentification](../server/authentication.md).

## Activer et gouverner l'accès CLI externe

La gouvernance d'exécution pour l'accès CLI externe est assurée par `@nocobase/app-plugin-agents`. Les cinq paramètres prennent effet immédiatement (`apply: 'live'`, `liveMode: 'read-on-use'`) sans redémarrer le serveur.

### Activation, mode lecture seule et modules exclus dans System settings

> **Désactivé par défaut** : `agents.cli.enabled` vaut `false` par défaut. Tant qu'un administrateur ne l'a pas activé, la découverte du manifeste et le téléchargement du script d'installation sont refusés et les utilisateurs standards ne voient pas l'entrée CLI dans leur menu de compte.

Les administrateurs configurent l'accès CLI externe dans **System settings > AI > CLI** (`/settings/cli`, API `GET / PATCH /api/agents/cli/settings`, permissions `agents.cliAccess/read` et permission à haut risque `agents.cliAccess/manage`) :

| Paramètre | Valeur par défaut | Comportement |
| --- | --- | --- |
| `agents.cli.enabled` | `false` | Interrupteur principal autorisant la connexion CLI externe, le téléchargement d'installation et les appels API |
| `agents.cli.readOnly` | `false` | Masque les commandes d'écriture dans le manifeste et bloque les requêtes d'écriture au runtime |
| `agents.cli.bin` | `''` | Nom de commande personnalisé à chaud surchargeant la valeur empaquetée par défaut de `package.json` |
| `agents.cli.displayName` | `''` | Nom d'affichage de la CLI ; se replie sur `client.app.title` en direct, puis sur le `displayName` empaqueté |
| `agents.cli.excludedModules` | `[]` | Liste d'identifiants de modules (le premier mot d'un identifiant de commande, par ex. `users`, `orders`) bloqués pour l'accès CLI |

### Renommage de commande à chaud et codes de refus de défense en profondeur

- **Validation du nom de commande à chaud** : `agents.cli.bin` doit comporter de 2 à 32 lettres minuscules, chiffres ou tirets (`/^[a-z][a-z0-9-]{1,31}$/`) et ne peut pas entrer en collision avec plus de 37 noms de binaires réservés (tels que `node`, `npm`, `pnpm`, `git`, `sh`, `bash`, `sudo` ou `nocobase`). Le renommage à chaud est désactivé en mode de distribution npm, car le paquet publié fixe déjà le nom du binaire.
- **Application en défense en profondeur** : les règles d'accès s'appliquent à la fois aux endpoints de découverte (`/api/cli/manifest`, `/api/cli/llms.txt`) et aux appels directs `/api/*` portant un token de connexion d'appareil `Authorization: Bearer` ou un en-tête `X-Nocobase-Client: cli` via `createCliAccessMiddleware`. Les tokens de runners hébergés, les agents en ligne, les cookies de navigateur, le trafic MCP et les clés API non marquées ne sont pas affectés.

Les requêtes bloquées reçoivent une erreur `403` accompagnée d'un des codes de motif suivants :

| Code de refus | Cause |
| --- | --- |
| `CLI_DISABLED` | `agents.cli.enabled` vaut `false` |
| `CLI_FORBIDDEN` | L'appelant ne détient pas la permission sensible `agents.cli/use` |
| `CLI_MODULE_CLOSED` | Le module de la commande cible figure dans `agents.cli.excludedModules` |
| `CLI_READ_ONLY` | `agents.cli.readOnly` vaut `true` et la requête effectue une mutation |

Voir [Autorisation](../server/authorization.md) et [Clés API](../../../manual/foundation/api-keys.md).

## Personnalisation de marque, empaquetage et distribution

Les valeurs de marque par défaut sont déclarées dans le `package.json` racine, empaquetées pendant `cli build` ou `pnpm build`, et distribuées via le script d'installation du serveur ou un paquet npm.

### Configuration de marque sous nocobase.cli dans package.json

Configurez les métadonnées CLI par défaut dans le `package.json` racine sous `nocobase.cli` et ajoutez `@nocobase/app-cli-client` dans `devDependencies` :

```json
{
  "nocobase": {
    "cli": {
      "bin": "my-app",
      "displayName": "My App",
      "description": "Ligne de commande pour My App",
      "stateDir": ".my-app",
      "homeEnv": "MY_APP_HOME",
      "envPrefix": "MY_APP",
      "keychainEnv": "MY_APP_KEYCHAIN",
      "keychainService": "my-app-cli",
      "runCredentialsFile": "credentials.json",
      "exampleServer": "https://app.example.com",
      "auth": {
        "clientId": "my-app-cli",
        "basePath": "/api/auth"
      },
      "manifestPath": "/api/cli/manifest",
      "skills": "ai/skills"
    }
  }
}
```

`stateDir`, `homeEnv`, `envPrefix`, `keychainEnv`, `keychainService` et `runCredentialsFile` maintiennent l'isolation des identifiants lorsqu'un utilisateur se connecte à plusieurs applications NocoBase. `skills` pointe vers le répertoire `ai/skills/` empaqueté avec la CLI.

### Construire des bundles multiplateformes avec cli build et installScript

- **Hook de build automatique** : pendant `pnpm build`, le hook `afterServerBuild` de `@nocobase/app-plugin-agents/cli` génère l'artefact CLI universel dans `dist/runners/` accompagné de `dist/runners/runner-npm.json`. Définissez `NOCOBASE_SKIP_CLI_BUILD=1` pour ignorer cette étape lorsque les artefacts de distribution CLI ne sont pas nécessaires.
- **Empaquetage manuel et cibles** : exécutez `pnpm nocobase cli build` pour générer des bundles universels ou des archives plateformes autonomes intégrant un runtime Node embarqué :

```bash
# Construire un bundle universel léger nécessitant Node.js 24+ sur les machines cibles
pnpm nocobase cli build --universal

# Construire des bundles par plateforme (cibles par défaut : darwin-arm64,darwin-x64,linux-x64,linux-arm64 ; Windows natif n'est pas pris en charge, utilisez WSL)
pnpm nocobase cli build --targets darwin-arm64,linux-x64 --node-version 24
```

Les options supplémentaires incluent `--host-node`, `--runner`, `--package <pkg>`, `--out`, `--channel`, `--version` et `--skip-build`. Au runtime, le serveur sert d'abord les artefacts présents dans `storage/runners/dist/` puis se replie sur `dist/runners/`.

- **Installation en une ligne via `installScript`** : l'endpoint public `GET /api/agents/dist/installScript` sert un script shell multiplateforme qui extrait la CLI dans `~/.local/share/<cli>`, crée le lien `~/.local/bin/<bin>` et écrit `brand.json`. Il accepte `--token`, `--runner`, `--prefix`, `--bin-dir` et `--dry-run`. Lorsque `agents.cli.enabled` vaut `false`, les téléchargements sont bloqués sauf si `--runner` est explicitement demandé pour un runner hébergé.

### Entrée du menu du compte et mode de distribution npm

- **Visibilité dans le menu du compte** : l'utilitaire client `offersCli()` affiche l'entrée d'installation de la CLI uniquement lorsque l'utilisateur connecté possède `agents.cli/use` ET que soit (1) `enabled` vaut `true` avec des artefacts disponibles (ou que l'utilisateur peut gérer les paramètres CLI), soit (2) `enabled` vaut `false` et l'utilisateur détient `agents.cliAccess/manage` afin que les administrateurs puissent accéder directement à la configuration.
- **Mode de distribution npm** : au lieu d'héberger directement des archives sur le serveur, vous pouvez fixer une version exacte de paquet npm via `agents.dist.npm` (négociée avec `accept=npm`). En mode npm, la fenêtre d'installation affiche les commandes d'installation npm et le renommage à chaud de `agents.cli.bin` est désactivé.

## Vérification locale, mise à jour automatique et dépannage

Pour vérifier localement les routes nouvellement ajoutées via la CLI à votre marque :

1. Démarrez le serveur de développement (`pnpm dev`), connectez-vous en tant qu'administrateur et activez l'accès CLI externe dans **System settings > AI > CLI** (`agents.cli.enabled = true`).
2. Exécutez `pnpm nocobase openapi check` pour confirmer que chaque route comportant `{ runToken: [] }` déclare `cliRoute({ action: '...' })`.
3. Vérifiez que le bundle existe (`pnpm nocobase cli build --universal` ou `pnpm build`), installez-le via l'extrait du menu du compte et testez les commandes :

```bash
my-app login --server http://127.0.0.1:13000/main
my-app whoami
my-app docs --json
my-app orders approve ord_123 --decision approved --json
```

Lorsqu'un administrateur renomme `agents.cli.bin` (par exemple de `my-app` en `sales-cli`) ou publie un build plus récent, les utilisateurs existants exécutent :

```bash
my-app update
```

`update` lit le fichier `brand.json` local, installe le dernier paquet, recrée le lien du binaire sous le nouveau nom de commande et conserve les identifiants de connexion ainsi que les profils existants.

Vérifications de dépannage courantes :

| Symptôme | Cause et résolution |
| --- | --- |
| `403 CLI_DISABLED` sur `/api/cli/manifest` ou les appels API | `agents.cli.enabled` vaut `false` par défaut ; activez-le dans **System settings > AI > CLI** |
| L'entrée d'installation CLI n'apparaît pas dans le menu du compte | Vérifiez que l'utilisateur détient `agents.cli/use`, que l'accès CLI est activé et que `dist/runners` ou `storage/runners/dist` contient les artefacts compilés |
| Une nouvelle route n'apparaît pas dans `my-app --help` | Vérifiez `describeRoute()` et assurez-vous que `cliRoute(false)` n'est pas défini, confirmez les permissions de l'utilisateur et vérifiez `excludedModules` ainsi que `readOnly` |
| `pnpm nocobase openapi check` signale une action CLI manquante | Ajoutez `...cliRoute({ action: '<resource>/<action>' })` à chaque route déclarant `{ runToken: [] }` |
| Le build ou le script d'installation échoue sous Windows natif | Les cibles prises en charge sont macOS et Linux (`darwin-*`, `linux-*`) ; exécutez dans WSL sous Windows |

## Documentation associée

- Écrire des commandes d’exploitation et de maintenance sous `cli/commands/` : [Écrire des commandes d'application](app-commands.md)
- Déclarer `describeRoute`, `cliRoute` et `credentialRouteSecurity` sur les routes API : [Routes](../server/routes.md), [Authentification](../server/authentication.md)
- Empaqueter les artefacts CLI autonomes lors de `pnpm build` : [Build](../build.md)
- Guide admin pour activer l’App CLI, l’accès MCP et la connexion client : [Manuel › CLI et MCP](../../../manual/foundation/cli-and-mcp.md)
