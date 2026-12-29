---
title: Tests
metaDescription: "Maîtrisez les contrôles qualité de NocoBase 3 (pnpm check), la configuration Vitest double environnement, le débogage et le mode proxy de pnpm dev, les tests serveur et base de données multi-dialectes, les tests d'intégration renderWithApp, les tests CLI et les tests E2E Playwright."
---

Avant de livrer une fonctionnalité, vérifiez conjointement la logique métier, les frontières de permissions, la portabilité entre dialectes de base de données et les contrats du projet. NocoBase 3 réunit des contrôles statiques complets (`pnpm check`), des diagnostics CLI, le débogage local avec rechargement à chaud et des tests en couches avec `Vitest`, `@nocobase/app-testing` et `Playwright`.

## Contrôles qualité et niveaux de tests

Organisez les tests par environnement d'exécution sous `tests/` plutôt que de placer des fichiers `*.test.ts` à côté du code source ou de surcharger `@vitest-environment` en tête de chaque fichier :

```text
tests/
├── database/     # Migrations, données initiales, contraintes et transactions (Node)
├── server/       # Routes HTTP, services, authentification, autorisation et OpenAPI (Node)
├── client/       # Pages, composants, services client, couverture des locales et intégration en processus (application)
├── cli/          # Tests des commandes CLI de l'application (Node)
├── project/      # Configuration racine, métadonnées des paquets, surcharges de plugins et vérification des artefacts de build (Node)
├── fixtures/     # Jeux de données de test partagés (aucun fichier de test)
├── helpers/      # Utilitaires de test partagés (aucun fichier de test)
├── setup/        # Fichiers d'environnement et d'initialisation globale Vitest
└── playwright/   # Tests de bout en bout en navigateur réel (Playwright)
```

### Contrôles pnpm check et configuration Vitest double environnement

Exécutez `pnpm check` avant un commit ou une release pour dérouler la chaîne complète des contrôles d'ingénierie :

```text
pnpm check
  = pnpm check:packages          # Valide et exécute les scripts check sur ./packages/**
  && pnpm nocobase openapi check # Valide describeRoute, les schémas et les contrats cliRoute
  && pnpm lint                   # ESLint et conventions UI via scripts/lint-ui.mjs
  && pnpm format:check           # Contrôle du formatage Prettier
  && pnpm typecheck              # Vérification des types multi-tsconfig (client, server, tests)
  && pnpm test                   # Suite complète Vitest
  && pnpm build                  # Build complet de production et vérification des dépendances serveur
```

Notez que `pnpm nocobase authorization check` et `pnpm nocobase locales check` ne sont **pas** inclus dans `pnpm check` ; exécutez-les explicitement lorsque vous modifiez des permissions ou des fichiers de traduction.

Le fichier racine `vitest.config.ts` répartit les tests en deux projets Vitest :

| Projet | Motif glob | Runtime et parallélisme |
| --- | --- | --- |
| **`node`** | `tests/{server,database,cli,project}/**/*.test.{ts,tsx}` | Runtime Node ; les fichiers de test s'exécutent **en parallèle** par défaut, `@nocobase/app-testing` provisionnant des répertoires temporaires et des bases de données isolés par application de test |
| **`client`** | `tests/client/**/*.test.{ts,tsx}` | Utilise l'environnement personnalisé `./tests/setup/application-environment.ts` (`name: 'application'`, `viteEnvironment: 'ssr'`, étendant `jsdom`) avec `setupFiles: ['./tests/setup/client-config.ts']` et `server.deps.inline`, prenant en charge aussi bien les tests React simulés que les tests d'intégration réels sur serveur Node en processus |

### Diagnostics CLI et vérification isolée par capture d'écran

Au-delà des suites de tests automatisés, NocoBase 3 intègre des commandes CLI de diagnostic et de vérification visuelle :

| Commande | Portée et points d'attention |
| --- | --- |
| `pnpm nocobase openapi check [--all \| --verbose \| --json]` | Contrôle `describeRoute()`, les schémas nommés et `cliRoute({ action })` sur les routes portant `{ runToken: [] }` |
| `pnpm nocobase authorization check [--dir \| --json]` | Vérifie statiquement l'accès aux pages, les définitions de ressources, les préréglages et les gardes de routes |
| `pnpm nocobase config check [--strict \| --connect \| --no-connect \| --json]` | Valide les schémas de configuration, l'interpolation des variables d'environnement et la connectivité optionnelle aux services |
| `pnpm nocobase collections doctor [--connection \| --all \| --fix \| --json]` | Diagnostique les écarts entre les tables physiques et le cache de métadonnées `database/<conn>/collections/`, avec correction automatique optionnelle |
| `pnpm nocobase locales check [--json]` | Compare **uniquement** les noms de fichiers `*.ts` entre `client/locales/` et `server/locales/` ; ne détecte pas les clés de traduction manquantes (la couverture des clés est vérifiée par `tests/client/app-locale-coverage.test.ts`) |
| `pnpm nocobase plugin eject --status \| --check` | Liste les unités de plugins éjectées et détecte les dérives par rapport aux versions amont |
| `pnpm nocobase commands --json` | Affiche le catalogue des commandes CLI découvertes et leurs sources |
| `pnpm nocobase screenshot` | Démarre une application de développement isolée jetable (`NOCOBASE_DEV_ISOLATED=true`) et réalise des captures selon `--widths`, `--locales`, `--themes`, `--serve`, `--setup`, `--script`, `--sample-data` et `--guest` |

## Serveur de développement local et modes de débogage

Exécutez `pnpm dev` (reposant sur `pnpm nocobase dev`) pour bénéficier du rechargement à chaud full-stack au quotidien. Pour les champs de journaux serveur et la journalisation structurée, voir [Journalisation](server/logging.md).

### Rechargement à chaud full-stack, origines LAN et mode proxy distant

En mode full-stack par défaut, `pnpm dev` coordonne trois composants :

1. **Serveur de développement client Vite** (`127.0.0.1:5173` par défaut) : sert les modules HMR et relaie `/api` et `/ws` vers l'entrée serveur.
2. **Proxy de connexion Hono** (`127.0.0.1:13000` par défaut) : maintient un port stable côté navigateur et met en tampon les connexions pendant les redémarrages du backend.
3. **Worker serveur `tsx watch`** (port interne `14000`) : redémarre lors des modifications dans `server/` et `database/` avec `APP_SHUTDOWN_TIMEOUT_MS=4000` (sous le délai `SIGKILL` de 5 secondes de `tsx watch`) afin que l'arrêt se draine proprement.

Comportements d'exécution clés et indicateurs de débogage :

- **Verrou d'instance unique** : `storage/.dev-server.lock` empêche de lancer accidentellement deux serveurs de développement sur le même répertoire ; définissez `NOCOBASE_DEV_ALLOW_MULTIPLE=true` pour exécuter volontairement une seconde instance.
- **Redémarrages déclenchés par la configuration** : modifier `.env` ou `.env.local` redémarre à la fois Vite et le serveur ; modifier `config.yml`, `package.json` ou le fichier de verrouillage redémarre uniquement le serveur. Contrôlez l'actualisation du cache des collections avec `NOCOBASE_COLLECTIONS_REFRESH`.
- **Origines locales et réseau local (LAN)** : le mode développement ajoute automatiquement `localhost` et `127.0.0.1` à `BETTER_AUTH_TRUSTED_ORIGINS`. Pour prévisualiser depuis un autre appareil du réseau local, liez les adresses d'écoute et définissez explicitement `APP_PUBLIC_ORIGIN` afin d'éviter une erreur `403 INVALID_ORIGIN` :

```bash
APP_VITE_DEV_HOST=0.0.0.0 \
APP_SERVER_HOST=0.0.0.0 \
APP_PUBLIC_ORIGIN=http://192.168.50.145:13000 \
APP_VITE_HMR_HOST=192.168.50.145 \
pnpm dev
```

- **Mode proxy distant (`PROXY_TARGET_URL`)** : définissez `PROXY_TARGET_URL=https://staging.example.com` pour développer le client face à un backend distant. Le mode proxy ignore le serveur local et le verrou de développement, relaie `/api` et `/ws` (WebSockets inclus), réécrit `Origin`, `Referer` ainsi que `Domain`/`Path` des cookies, et charge `#nocobase-runtime-config` depuis le HTML distant.

### Démarrage strict, surveillance par sondage et arrêt sûr des processus

- **Démarrage strict (`NOCOBASE_STRICT_STARTUP=true`)** : désactive la surveillance de `.env`, `tsx watch`, le proxy de connexion et les observateurs de configuration/dépendances, et quitte immédiatement (`process.exit(1)`) en cas d'erreur au démarrage — utile pour les scripts smoke en CI.
- **Observateurs de fichiers par sondage (`CHOKIDAR_USEPOLLING=true` ou `1`)** : **activation explicite uniquement** (aucun basculement automatique) pour les montages bind de conteneurs ou systèmes de fichiers réseau où `inotify` échoue. Ajustez l'intervalle avec `CHOKIDAR_INTERVAL` (`300` ms par défaut) ; l'activation du sondage positionne automatiquement `AGENT_ANNOTATIONS_ENABLED='false'`.
- **Arrêter proprement les processus de développement** : utilisez `Ctrl+C` au premier plan, ou envoyez `SIGTERM` à un PID exact vérifié. N'exécutez jamais de commandes globales `pkill -f` ou `killall` susceptibles d'interrompre les serveurs de développement d'autres worktrees.

## Tests serveur, base de données et multi-dialectes

`@nocobase/app-testing/server` réexporte `@nocobase/db-testing/vitest`, si bien que les tests serveur et base de données importent depuis un point d'entrée unique.

### Utiliser createAppTest et createDatabaseTest

- **`createAppTest()`** : démarre une application isolée (routes, authentification, autorisation, conteneur et base de données) et injecte `fetch`, `database`, `expectCollection` et les fixtures associées. Contrôlez la granularité du cycle de vie avec `scope: 'test' | 'file'` :

```ts
// tests/server/orders.test.ts
import { createAppTest } from '@nocobase/app-testing/server';
import { describe, expect } from 'vitest';
import { createServer } from '../../server/app.js';

const test = createAppTest({
  rootDir: process.cwd(),
  createServer,
});

describe('API orders', () => {
  test('rejette les requêtes anonymes avec 401', async ({ fetch }) => {
    const res = await fetch('/api/orders');
    expect(res.status).toBe(401);
  });
});
```

- **`createDatabaseTest()`** : exécute des tests de base de données ou de Repository sans surcharge HTTP. `isolation: 'schema'` (par défaut) applique les migrations et données initiales sur des bases propres pour chaque test et isole automatiquement les cas `test.concurrent` ; `isolation: 'none'` partage un seul `DatabaseManager` sur tout le fichier. En arrière-plan, `createTestDatabase({ template: true })` met en cache des modèles SQLite déjà migrés pour conserver des suites rapides.

### Tester les migrations, les données initiales et les routes éjectées

- **Vérification des migrations** : utilisez `describeMigration()` et `verifyMigration()` pour valider `up()` / `down()` et les instantanés de schéma résultants (voir [Migrations](database/migrations.md)).
- **Jeux de données de test** : définissez `APP_TEST_DATA=quality` ou `APP_TEST_DATA=perf` pour charger des jeux de données initiales plus complets (voir [Données initiales](database/seeds.md)).
- **Non-régression des routes éjectées** : pour les routes API de plugins reprises via `nocobase plugin eject`, appelez `requestOverriddenApiRoutesAnonymously()` pour vérifier que les requêtes anonymes ne contournent pas l'authentification et `testEjectableRoutes()` pour contrôler la parité d'enregistrement (voir [Personnalisation du code source](../plugins/delivery/source-customization.md)).

### Exécution multi-dialectes et filtrage par capacités

Les tests construits sur `@nocobase/app-testing/server` ou `@nocobase/db-testing` utilisent SQLite par défaut et basculent vers PostgreSQL, MySQL ou MariaDB via `NOCOBASE_TEST_DB_DIALECT` et les variables d'environnement de connexion correspondantes.

Conditionnez les comportements propres à un dialecte avec `testDatabaseCapabilities()` et `test.skipIf(...)` plutôt que de coder en dur des noms de dialectes :

```ts
import { testDatabaseCapabilities } from '@nocobase/app-testing/server';

const caps = testDatabaseCapabilities();
test.skipIf(!caps.supportsReturning)('renvoie les colonnes insérées via RETURNING', async () => {
  // ...
});
```

Les mainteneurs de dialectes développant des adaptateurs bas niveau peuvent également s'appuyer sur `@nocobase/db-testkit` ; voir [Connexions et dialectes](database/connections-and-dialects.md).

## Tests de composants client et de commandes CLI

### Tests simulés et d'intégration réelle en processus avec renderWithApp

`@nocobase/app-testing/client` fournit `renderWithApp()` et `answerApi()` selon deux modes :

1. **Tests client simulés** : transmettez `fetch: answerApi(...)` pour simuler les endpoints `/api/*` et vérifier la validation des formulaires, la visibilité `useCan()` et `toasts()`.
2. **Tests d'intégration réelle avec serveur en processus** : grâce à `application-environment.ts`, transmettez directement une instance `server: testApp` réelle (issue de `createTestApp()`) et le `cookie` de session à `renderWithApp()` pour exercer des parcours complets de React jusqu'à la base de données sans ouvrir de socket réseau ni de navigateur :

```tsx
// tests/client/orders-page.test.tsx
import { answerApi, renderWithApp } from '@nocobase/app-testing/client';
import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

describe('OrdersPage', () => {
  it('charge les commandes et affiche les retours par toast', async () => {
    const view = await renderWithApp({
      initialPath: '/orders',
      fetch: answerApi({
        'GET /api/orders': () => ({ data: [], meta: { total: 0 } }),
      }),
    });

    expect(await screen.findByText(/orders/i)).toBeTruthy();
    expect(view.toasts()).toHaveLength(0);
  });
});
```

### Tester les commandes d'application avec bindTestAppCommand

Placez les tests CLI dans `tests/cli/` en utilisant `createTestAppConfig()`, `bindTestAppCommand()` et `runAppCommand()` depuis `@nocobase/app-testing/cli`. `bindTestAppCommand()` configure déjà automatiquement `configPath`, `storageDir` et `consoleLogStream: 'stderr'` — ne câblez pas `loadRuntime()` manuellement. Voir [Écrire des commandes d'application](cli/app-commands.md) pour un exemple complet.

## Tests de bout en bout Playwright et pièges fréquents

Les tests navigateur de bout en bout résident sous `tests/playwright/*.test.ts` et sont configurés dans `playwright.config.ts` (`workers: 1`, `timeout: 120_000` ms) ; ils couvrent les redirections de connexion complètes, les téléversements/téléchargements de fichiers, les mises à jour WebSocket en direct et les régressions visuelles.

Prenez garde aux pièges récurrents suivants :

- **Succès silencieux avec `passWithNoTests`** : lorsque `passWithNoTests: true` ou `--pass-with-no-tests` est actif, une faute de frappe dans un chemin de fichier de test ne sélectionne aucun test tout en renvoyant le code de sortie `0`. Vérifiez toujours le nombre de tests exécutés lorsque vous ciblez un fichier unique.
- **Garde de composition minimale** : `tests/server/app-server.test.ts` démarre le serveur avec un ensemble minimal de plugins afin de vérifier que le code principal tolère l'absence de services optionnels comme `authorizationToken`. Protégez les tokens de conteneur optionnels avec `app.container.has(token)`.
- **Contrôles des contrats du projet** : `tests/project/` vérifie `config.example.yml`, les surcharges de plugins et les invariants de build. Après avoir modifié des schémas de configuration ou des scripts de build, exécutez `pnpm check` ou relancez `tests/project/` en complément des vérifications de [Build](build.md).

## Documentation associée

- Vérifier les artefacts `dist/`, dépendances natives et mises à niveau de modèle : [Build](build.md)
- Écrire des tests de migration réversibles (`describeMigration`) et d’idempotence de seeds : [Migrations de base de données](database/migrations.md), [Données initiales et données d'exemple](database/seeds.md)
- Tester les routes personnalisées, niveaux d’authentification et limites de permissions : [Routes](server/routes.md), [Autorisation](server/authorization.md)
- Pratiques de test propres aux plugins et vérifications avant publication : [Développer des plugins › Tests](../plugins/delivery/testing.md)
