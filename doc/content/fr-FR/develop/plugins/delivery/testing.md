---
title: Tests
metaDescription: "Écrivez des tests en couches pour la base de données, le serveur, le client et la CLI de vos plugins NocoBase 3 avec @nocobase/app-testing, en combinant le changement de dialecte, la validation du manifeste éjectable et la vérification du build de l'application cible."
---

Faire passer les tests unitaires d'un plugin, l'enregistrer dans une application et confirmer que les parcours utilisateur réels fonctionnent constituent trois couches de vérification distinctes. Avancez couche par couche selon la surface d'impact de vos modifications : exécutez d'abord les tests unitaires et d'intégration du plugin, puis vérifiez le comportement au runtime et le build complet dans l'application cible ; en cas de publication externe, vérifiez également le manifeste du paquet et son installation côté consommateur.

## Répertoires de tests et points d'entrée `@nocobase/app-testing`

Déclarez `@nocobase/app-testing` dans les `devDependencies` du plugin et importez les fixtures depuis son sous-chemin `/server`, `/client` ou `/cli` selon le répertoire de tests (il n'exporte ni `/database` ni `/playwright`). Placez les fixtures de test sous `tests/fixtures/` et les utilitaires partagés sous `tests/helpers/`, et conservez la séparation d'environnements générée dans `vitest.config.ts` (`createNodeVitestConfig()` pour les suites Node et `createReactVitestConfig()` pour `tests/client/**/*.test.{ts,tsx}`).

| Répertoire | Environnement et point d'entrée | Couverture |
| --- | --- | --- |
| `tests/database/` | Node, `@nocobase/app-testing/server` | `describeMigration()` (`up`, `down` et rejeu) ; `createDatabaseTest()` pour la vérification des Repositories et des données initiales |
| `tests/server/` | Node, `@nocobase/app-testing/server` | `createRouter()`, `testEjectableRoutes()`, `createAppTest()` / `createTestApp()` pour les API, services et permissions |
| `tests/client/` | jsdom, `@nocobase/app-testing/client` | `renderWithApp()` et `answerApi()` pour les composants, locales, interactions et contrats de requête |
| `tests/cli/` | Node, `@nocobase/app-testing/cli` | `bindAppCommand()`, `runAppCommand()`, `bindTestAppCommand()` et `validateEjectableManifest()` |
| `tests/playwright/` de l'application cible | Navigateur réel, `@playwright/test` | Connexion réelle, navigation inter-pages, rechargement, gestion du focus et parcours de page de bout en bout |

Exécutez des tests ciblés depuis la racine de l'application (lancez les suites base de données, serveur et CLI séquentiellement pour éviter les interférences d'état) :

```bash
pnpm --filter @my-company/app-plugin-announcements exec vitest run tests/database/migrations.test.ts --project node --no-file-parallelism
pnpm --filter @my-company/app-plugin-announcements exec vitest run tests/server/routes.test.ts --project node --no-file-parallelism
pnpm --filter @my-company/app-plugin-announcements exec vitest run tests/client/page.test.tsx --project client
pnpm --filter @my-company/app-plugin-announcements exec vitest run tests/cli/info.test.ts --project node --no-file-parallelism
```

## Tester directement les implémentations de production

Les tests doivent piloter directement les déclarations et implémentations réelles du plugin plutôt que de réimplémenter des routes, services ou modèles simplifiés dans les fichiers de test.

### Tests de base de données et de migrations multidialectes

Utilisez `describeMigration()` et `createDatabaseTest({ migrations })` depuis `@nocobase/app-testing/server` pour vérifier sur une véritable base de données au lieu de coder en dur des connexions SQLite dans les tests du plugin :

```ts
// tests/database/migrations.test.ts
import path from 'node:path';
import { describeMigration } from '@nocobase/app-testing/server';

const migrationsDir = path.resolve(import.meta.dirname, '../../database/migrations');

describeMigration('202611040020_announcements_create_table', {
  sources: [
    {
      packageName: '@my-company/app-plugin-announcements',
      directory: migrationsDir,
    },
  ],
  async up({ expectCollection }) {
    await expectCollection('announcements').toHaveField('title', {
      type: 'string',
      nullable: false,
    });
  },
  async down({ expectCollection }) {
    await expectCollection('announcements').not.toExist();
  },
});
```

Par défaut, les tests s'exécutent sur une base SQLite isolée. Pour vérifier des dialectes cibles tels que PostgreSQL ou MySQL, basculez directement via la variable d'environnement :

```bash
NOCOBASE_TEST_DB_DIALECT=postgres pnpm --filter @my-company/app-plugin-announcements test
```

Pour d'autres modèles de tests de migrations et de données initiales, consultez [Tables et migrations](../../app/database/migrations.md) et [Données initiales et données d'exemple](../../app/database/seeds.md).

### Routes serveur, permissions et contrôles OpenAPI

- **Tests unitaires légers de routes** : appelez directement la méthode de production `apiRoutes.createRouter({ container })` avec une véritable `Request` pour vérifier la validation des paramètres, les codes de statut et les réponses d'erreur.
- **Tests d'intégration applicative complète** : lorsque l'authentification, les permissions, les transactions ou la collaboration inter-plugins entrent en jeu, maintenez une application fixture minimale dans `tests/fixtures/app/`, enregistrez les plugins de production via un vrai `createStandaloneServer` passé à `createAppTest({ createServer: createStandaloneServer })`, connectez-vous avec `signIn()` de `@nocobase/app-plugin-authentication/testing` et vérifiez les trois parcours : **accès anonyme (`401`)**, **connecté sans permission (`403`)** et **accès autorisé**.
- **Contrôles OpenAPI et routes éjectables** : vérifiez dans les tests d'intégration que `findUndeclaredApiRoutes()` et `findApiDocumentSchemaProblems()` renvoient des résultats vides ; si le plugin déclare `nocobase.ejectable`, utilisez aussi `validateEjectableManifest()` et `testEjectableRoutes()` pour valider le manifeste et les politiques de sécurité anonyme par endpoint (voir [Personnalisation du code source](source-customization.md)).

### Composants client et `answerApi()`

`renderWithApp()` monte le véritable plugin client, le conteneur de services, le routeur et le moteur i18n (aucun wrapper manuel `MemoryRouter` n'est nécessaire). Suivez trois bonnes pratiques lors de la simulation des requêtes :

- Vérifiez à la fois `call.method` et le chemin `call.path` relatif à l'API dans `answerApi()`, et renvoyez une réponse `404` ou d'échec pour toute requête inattendue.
- Conservez les assertions `expect(...)` en dehors du callback afin que les erreurs d'assertion ne soient pas interceptées et transformées en réponses HTTP 500.
- Lors du test des états de chargement et des protections contre les doubles soumissions, suspendez la requête avec `Promise.withResolvers<Response>()` et relâchez-la dans `act()` au sein d'un bloc `finally` plutôt que d'utiliser un `sleep` fixe.

```tsx
// tests/client/announcements-page.test.tsx
import { answerApi, renderWithApp } from '@nocobase/app-testing/client';
import { screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import plugin from '../../client/index.js';
import AnnouncementsPage from '../../client/pages/announcements.js';

test('renders empty state in Chinese', async () => {
  const calls: { method: string; path: string }[] = [];

  await renderWithApp(<AnnouncementsPage />, {
    plugins: [plugin()],
    namespace: '@my-company/app-plugin-announcements',
    locale: 'zh-CN',
    fetch: answerApi((call) => {
      calls.push({ method: call.method, path: call.path });
      if (call.method === 'GET' && call.path === 'announcements') {
        return { data: [], meta: { total: 0 } };
      }
      return new Response(null, { status: 404 });
    }),
  });

  expect(await screen.findByText('暂无公告。')).toBeInTheDocument();
  expect(calls).toEqual([{ method: 'GET', path: 'announcements' }]);
});
```

### Tests de commandes CLI

Utilisez `bindAppCommand()` / `runAppCommand()` depuis `@nocobase/app-testing/cli` pour lier les classes de commande de production et vérifier la sortie `--json` ainsi que les codes de sortie. Lorsqu'une commande doit ouvrir une application complète adossée à une base de données, combinez `createTestAppConfig()` avec `bindTestAppCommand()` (et nettoyez le répertoire de configuration ainsi que la base temporaire dans `finally`). Voir [Extensions CLI](../extensions/cli.md).

## Garder des tests sobres et contrôles avant livraison

- **Prouvez le comportement à la couche la moins coûteuse** : placez les libellés, interactions et états vide/erreur/chargement dans les tests unitaires de composants ; placez la validation, les permissions et les frontières de données dans les tests d'intégration de routes ou d'application ; placez la navigation entre pages, les rechargements navigateur et la connexion réelle dans les tests Playwright de l'application cible.
- **Évitez les attentes en temps réel** : injectez des valeurs courtes par configuration ou utilisez de faux minuteurs (fake timers) pour les intervalles de scrutation, délais de backoff et TTL de cache, et n'utilisez jamais un délai d'attente pour prouver qu'un événement « ne s'est pas produit ».
- **Nettoyez les tests lors du retrait de capacités** : supprimez ou mettez à jour les tests correspondants dans la même modification lorsque vous retirez des routes, options ou exports ; ne conservez pas de cas redondants portant sur la formulation de la documentation ou sur des fonctionnalités retirées.
- **Confirmez que les cas de test se sont bien exécutés** : ne considérez jamais une suite vide réussissant grâce à `--passWithNoTests` comme une exécution de tests valide.

Avant de commiter ou de livrer, exécutez dans l'ordre le contrôle du plugin, le contrôle d'autorisation, le contrôle OpenAPI et le build complet de l'application depuis la racine de l'application :

```bash
pnpm --filter @my-company/app-plugin-announcements check
pnpm nocobase authorization check   # Lorsque le plugin déclare des ressources et actions d'autorisation
pnpm nocobase openapi check         # Vérifier les déclarations OpenAPI des routes
pnpm build
```

| Surface modifiée | Vérification complémentaire avant livraison |
| --- | --- |
| Pages client | Accès connecté, URL directes, rechargement, navigation Précédent/Suivant, thèmes clair/sombre et changement de langue |
| API serveur | Préfixe de déploiement réel, réponses anonyme/non autorisé/autorisé, formats d'erreur et `/api/swagger/docs` |
| Migrations et données initiales | Installation sur base vierge, mise à niveau sur données existantes, annulation et rejeu, ainsi que les artefacts compilés `dist/database/` et `.manifest.json` |
| Commandes CLI | Exécution réelle des commandes enregistrées en mode développement et via la CLI compilée de production |
| Exports publics ou publication externe | Vérifier les tables d'exports, les catégories de dépendances et le contenu de l'archive via `pnpm pack`, et valider l'installation dans une application distincte |

> `pnpm nocobase plugin inspect` ne lit que les métadonnées statiques d'enregistrement et ne peut pas remplacer les tests ni la vérification au runtime. Ensuite, consultez [Build et publication](build-and-publish.md).

## Documentation associée

- Vérifier les exports du tarball et publier vers un registre privé : [Build et publication](build-and-publish.md)
- Structure du paquet, exports appariés et règles de dépendances : [Structure d'un plugin](../start/plugin-structure.md)
- Valider les manifestes `nocobase.ejectable` et la compatibilité des routes éjectées : [Personnalisation du code source](source-customization.md)
- Infrastructure de tests Vitest et Playwright côté application hôte : [Tests](../../app/testing.md)
