---
title: Tests
metaDescription: "Écrivez des tests par couches pour les portails NocoBase 3 : vérifications depuis la racine de l'application et exécutions Vitest ciblées, tests d'intégration serveur createAppTest couvrant routes, permissions et contrat OpenAPI, tests de migrations et de seed d'installation, tests client usePortalApi, et listes de contrôle cycle de vie, persistance et bout en bout."
---

Faire passer les vérifications de paquet, enregistrer un portail dans l'application hôte et prouver de véritables parcours utilisateurs de bout en bout valident trois niveaux distincts. Cette page couvre la vérification propre aux portails : les commandes de contrôle à la racine de l'application, les tests d'intégration serveur sur les routes et le contrôle d'accès en cinq couches, les tests de migrations et de seed d'installation, les tests client `usePortalApi()` et d'espace de noms de traduction, ainsi que les listes de contrôle de cycle de vie et de bout en bout. Pour les fixtures générales de test des plugins et applications ainsi que les outils multi-dialectes, consultez [Tests de plugins](../../plugins/delivery/testing.md) et [Tests applicatifs](../../app/testing.md).

## Commandes de vérification essentielles et exécutions ciblées

Exécutez ces commandes depuis la racine de l'application hôte pour valider le paquet de portail, les déclarations d'autorisation, les contrats OpenAPI et le build de production complet :

```bash
pnpm --filter @nocobase/app-portal-inventory check   # lint, format:check, typecheck, test et build
pnpm nocobase authorization check                    # valider les déclarations de ressources/actions du portail et de l'application
pnpm nocobase openapi check --all                    # valider les contrats OpenAPI et schémas de /api/portals/<key>/*
pnpm build                                           # vérifier le build de production complet de l'application avec tous les portails
```

Chaque commande vérifie une couche précise :

- `pnpm --filter @nocobase/app-portal-<name> check` : exécute le lint, la vérification de formatage, le contrôle de types TypeScript, les tests unitaires/d'intégration et la compilation (y compris `nocobase-db-manifests`).
- `pnpm nocobase authorization check` : vérifie les ressources métier de portail déclarées sur `portalSurface(PORTAL_ID)`, les dépendances entre actions, les périmètres d'accès aux enregistrements et les droits de pages (voir [Permissions et limites](../permissions-and-isolation.md)).
- `pnpm nocobase openapi check --all` : vérifie les déclarations `describeRoute`, la couverture des routes, les préfixes `operationId` uniques en camelCase et la validité des schémas sur tous les endpoints de l'application et des portails (voir [Extensions serveur](../extensions/server.md) et la [référence de l'API HTTP](../../reference/http-api.md)).
- `pnpm build` : prouve que les bundles client, les exports serveur et les manifestes de base de données s'empaquettent proprement dans la sortie `dist/` de l'application hôte.

Conservez la séparation entre les projets Node et jsdom générée dans `vitest.config.ts` et importez les fixtures de `@nocobase/app-testing` via ses sous-chemins `/server`, `/client` ou `/cli` :

| Répertoire | Environnement et point d'entrée | Objet des tests de portail |
| --- | --- | --- |
| `tests/database/` | Node, `@nocobase/app-testing/server` | Application/annulation de `database/main/migrations/` multi-dialectes et idempotence de `seedPortalInstallation` |
| `tests/server/` | Node, `@nocobase/app-testing/server` | `createAppTest()` (`scope: 'test'`) pour l'état d'installation, l'interrupteur principal, les actions métier, les politiques par ligne et OpenAPI |
| `tests/client/` | jsdom, `@nocobase/app-testing/client` | `renderWithApp()` et `answerApi()` pour `usePortalApi()`, la classification des échecs d'accès et les textes `NamespaceScope` |
| `tests/cli/` | Node, `@nocobase/app-testing/cli` | `bindAppCommand()` et `runAppCommand()` lorsque le portail ajoute des commandes `./cli` optionnelles |
| `tests/playwright/` de l'hôte | Navigateur réel, `@playwright/test` | Connexion réelle, accès direct aux URL imbriquées, rechargement navigateur, chemin de base, barre latérale bureau et tiroir mobile |

Lancez des suites Vitest ciblées depuis la racine de l'application (exécutez séquentiellement les suites base de données, serveur et CLI afin d'éviter toute interférence d'état entre fichiers) :

```bash
pnpm --filter @nocobase/app-portal-inventory exec vitest run tests/database/migrations.test.ts --project node --no-file-parallelism
pnpm --filter @nocobase/app-portal-inventory exec vitest run tests/server/routes.test.ts --project node --no-file-parallelism
pnpm --filter @nocobase/app-portal-inventory exec vitest run tests/client/materials-page.test.tsx --project client
pnpm --filter @nocobase/app-portal-inventory exec vitest run tests/cli/sync-stock.test.ts --project node --no-file-parallelism
```

## Tests d'intégration serveur : routes de portail, permissions et OpenAPI

### Dépendances de test et isolation des fixtures

Ajoutez les paquets suivants dans `devDependencies` du `package.json` du portail :

- `@nocobase/app-testing`
- `@nocobase/app-plugin-authentication`
- `@nocobase/app-plugin-authorization`

Dans `tests/server/routes.test.ts`, démarrez la véritable fabrique `createStandaloneServer` de l'application hôte via `createAppTest()` issu de `@nocobase/app-testing/server` avec `scope: 'test'`. Les portails générés démarrent non installés ; définir `scope: 'test'` provisionne une base de données isolée par test afin que l'installation ou l'attribution de droits d'un portail dans un scénario ne fuite jamais vers le suivant. Connectez des comptes de test à l'aide de `signIn` et `DEFAULT_ADMIN_CREDENTIALS` depuis `@nocobase/app-plugin-authentication/testing`.

### Assistants d'installation et d'attribution de droits de portail

Les tests d'intégration d'un portail nécessitent deux fonctions utilitaires dédiées : installer le portail via le véritable verrou de cycle de vie (`withLifecycleLock` → `installation` → `setInstallation` → `finishInstallation`) et attribuer à un utilisateur de test `portalAccess(id)` ainsi que les actions métier requises :

```ts
// tests/server/routes.test.ts
import {
  DEFAULT_ADMIN_CREDENTIALS,
  signIn,
} from '@nocobase/app-plugin-authentication/testing';
import { authorizationToken } from '@nocobase/app-plugin-authorization/server';
import { portalCenterServiceToken } from '@nocobase/app-plugin-multi-portal/server';
import {
  portalAccess,
  portalFromPackage,
} from '@nocobase/app-plugin-multi-portal/shared';
import type { Application } from '@nocobase/app-server/application';
import {
  findApiDocumentSchemaProblems,
  findUndeclaredApiRoutes,
} from '@nocobase/app-server/router';
import { createAppTest } from '@nocobase/app-testing/server';
import type { AccessCheck } from '@nocobase/authorization/core';
import { databaseManagerToken } from '@nocobase/db';
import { expect } from 'vitest';
import { createStandaloneServer } from '../../../../server/standalone.js';
import manifest from '../../package.json' with { type: 'json' };
import { MATERIALS } from '../../server/access.js';

const { id, entry } = portalFromPackage(manifest); // entry : /portals/<key> ; l'API est /api + entry

const test = createAppTest({
  createServer: createStandaloneServer,
  scope: 'test',
});

/** Un portail généré démarre non installé ; installez-le via le véritable verrou de cycle de vie. */
async function install(app: Application): Promise<void> {
  const service = app.container.resolve(portalCenterServiceToken);
  const connection = app.container.resolve(databaseManagerToken).connection();
  await service.withLifecycleLock(async () => {
    const { revision } = await service.installation(id);
    const { operationId } = await connection.transaction((tx) =>
      service.setInstallation(id, true, revision, tx),
    );
    return service.finishInstallation(operationId);
  });
}

/** Attribuer à un utilisateur l'interrupteur principal du portail et des actions métier optionnelles. */
async function grantPortal(
  app: Application,
  userId: string,
  extraChecks: readonly AccessCheck[] = [],
): Promise<void> {
  const authorization = app.container.resolve(authorizationToken);
  const checks: AccessCheck[] = [portalAccess(id), ...extraChecks];
  await authorization.permissionSets.create({
    key: 'portal-member',
    grants: checks.map(({ resource, action }) => ({
      resource,
      actions: [{ action }],
    })),
  });
  await authorization.permissionSets.assign({
    id: 'portal-member-assignment',
    permissionSet: 'portal-member',
    subject: { type: 'user', id: userId },
  });
}

// Dans les tests, attribuez uniquement l'interrupteur principal ou ajoutez des actions métier précises :
// await grantPortal(app, member.user.id);
// await grantPortal(app, member.user.id, [MATERIALS.view]);
```

> [!NOTE]
> `request()` issu de `createAppTest` et `fetch()` sur le client renvoyé par `signIn()` résolvent tous deux les chemins relativement à la racine `/api` de l'application : `${entry}/materials` interroge `/api/portals/<key>/materials`, et `/swagger` récupère le document OpenAPI actif.

### Scénarios de test obligatoires et assertions de contrat OpenAPI

Le fichier `tests/server/routes.test.ts` de chaque portail doit couvrir au minimum ces cinq scénarios HTTP de contrôle d'accès ainsi que les assertions de contrat OpenAPI :

| # | Scénario | Statut attendu et assertion |
| --- | --- | --- |
| 1 | Appelant non authentifié | `401` avec `error.domain === 'portalCenter'` et `error.reason === 'PORTAL_AUTHENTICATION_REQUIRED'` |
| 2 | Appelant connecté lorsque le portail n'est pas installé | `404` avec `error.domain === 'portalCenter'` et `error.reason === 'PORTAL_NOT_AVAILABLE'` |
| 3 | Appelant connecté sur un portail installé sans l'interrupteur principal | `403` avec `error.domain === 'portalCenter'` et `error.reason === 'PORTAL_ACCESS_DENIED'` |
| 4 | Appelant disposant de l'interrupteur principal mais pas de l'action métier | `403` (bloqué par `authz.guard(...)` sur la route) |
| 5 | Appelant disposant à la fois de l'interrupteur principal et de l'action métier | `200`, avec les lignes retournées filtrées par la politique par ligne (`withPolicy`) |
| 6 | Couverture des routes OpenAPI et validité des schémas | `findUndeclaredApiRoutes(app)` et `findApiDocumentSchemaProblems(document)` retournent tous deux `[]` |

Exemple d'assertion de contrat OpenAPI (lecture du document actif depuis `GET /swagger`) :

```ts
test('declares every portal route and valid OpenAPI schemas', async ({
  app,
  testApp,
}) => {
  expect(findUndeclaredApiRoutes(app)).toEqual([]);
  const admin = await signIn(testApp, DEFAULT_ADMIN_CREDENTIALS);
  const response = await admin.fetch('/swagger');
  expect(response.status).toBe(200);
  const document = await response.json();
  expect(findApiDocumentSchemaProblems(document)).toEqual([]);
});
```

## Tests base de données, client et CLI

### Migrations de base de données et seed d'installation

Utilisez `describeMigration` et `createDatabaseTest` depuis `@nocobase/app-testing/server` sur `database/main/migrations/` (et tout répertoire supplémentaire de connexion nommée) afin que les tests de migrations restent portables au lieu de coder en dur des connexions SQLite (voir [Extensions base de données](../extensions/database.md)) :

```ts
// tests/database/migrations.test.ts
import path from 'node:path';
import { describeMigration } from '@nocobase/app-testing/server';

const migrationsDir = path.resolve(
  import.meta.dirname,
  '../../database/main/migrations',
);

describeMigration('202611100001_inv_materials', {
  sources: [
    {
      packageName: '@nocobase/app-portal-inventory',
      directory: migrationsDir,
    },
  ],
  async up({ expectCollection }) {
    await expectCollection('invMaterials').toHaveField('code', {
      type: 'string',
      nullable: false,
    });
  },
  async down({ expectCollection }) {
    await expectCollection('invMaterials').not.toExist();
  },
});
```

- **Vérification multi-dialectes** : les tests s'exécutent par défaut sur une base SQLite isolée. Avant de déployer sur PostgreSQL ou un autre dialecte pris en charge, basculez le dialecte de test par variable d'environnement :

```bash
NOCOBASE_TEST_DB_DIALECT=postgres pnpm --filter @nocobase/app-portal-inventory test
```

- **Vérifier l'idempotence de `seedPortalInstallation`** : lorsque vous rejouez `database/main/seeds/portal_<id>_installation.ts` dans les tests de base de données, vérifiez que la première exécution insère une ligne initiale `installed: false` tandis que les exécutions suivantes n'écrasent jamais une ligne `portalInstallations` existante (telle que `installed: true` ou `enabled: false`).

### Composants client, `usePortalApi()` et espace de noms de traduction

Utilisez `renderWithApp()` et `answerApi()` depuis `@nocobase/app-testing/client` pour solliciter le véritable plugin client du portail, le routeur et le runtime i18n (voir [Extensions client](../extensions/client.md) et [Internationalisation](../extensions/i18n.md)) :

- **Chemins et clés de cache de `usePortalApi()`** : vérifiez que les requêtes effectuées via `usePortalApi()` se résolvent vers `portals/<key>/...` relativement à `/api` (c'est-à-dire `/api/portals/<key>/...`) et que `api.portalQueryKey(...)` produit `['portal', key, userId, ...parts]`. Comme `usePortalApi()` lit l'identifiant de l'utilisateur connecté, encapsulez les tests isolés de composants dans `<AuthenticationProvider>` et enregistrez un stub `authenticationClientToken` via `services`.
- **Classification `isPortalAccessFailure`** : vérifiez que les refus du dispatcher (`401 PORTAL_AUTHENTICATION_REQUIRED`, `403 PORTAL_ACCESS_DENIED`, `404 PORTAL_NOT_AVAILABLE` sous `domain: 'portalCenter'`) sont classés comme des échecs d'accès de portail pris en charge par `PortalGate`, tandis que les refus de routes métier restent gérés dans la page montée.
- **Traductions `NamespaceScope`** : les composants dans `PortalLayout` résolvent automatiquement l'espace de noms du portail grâce à `<NamespaceScope>` ; lors du test d'un composant en dehors de `PortalLayout`, passez `namespace: manifest.name` et la `locale` cible à `renderWithApp()`. Placez les assertions `expect(...)` en dehors du callback `answerApi()` afin que les échecs d'assertion ne soient pas convertis en réponses HTTP 500.

```tsx
// tests/client/materials-page.test.tsx
import { ApiClientError } from '@nocobase/app-client';
import {
  AuthenticationProvider,
  authenticationClientToken,
} from '@nocobase/app-plugin-authentication/client';
import multiPortal from '@nocobase/app-plugin-multi-portal/client';
import {
  isPortalAccessFailure,
  usePortalApi,
} from '@nocobase/app-plugin-multi-portal/client/layout';
import { answerApi, renderWithApp } from '@nocobase/app-testing/client';
import { useTranslation } from '@nocobase/i18n/client';
import { useQuery } from '@tanstack/react-query';
import { screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import manifest from '../../package.json' with { type: 'json' };
import plugin from '../../client/index.js';

function MaterialsCard() {
  const { t } = useTranslation();
  const api = usePortalApi(manifest);
  const { data } = useQuery({
    queryKey: api.portalQueryKey('materials'),
    queryFn: ({ signal }) =>
      api.request<{ data: { name: string }[] }>({ path: 'materials', signal }),
  });
  return (
    <section>
      <h2>{t('overview')}</h2>
      <p>{data?.data[0]?.name}</p>
    </section>
  );
}

test('calls /api/portals/<key>, applies portal namespace, and classifies access failures', async () => {
  const calls: { method: string; path: string }[] = [];

  await renderWithApp(
    <AuthenticationProvider>
      <MaterialsCard />
    </AuthenticationProvider>,
    {
      plugins: [multiPortal(), plugin()],
      namespace: manifest.name,
      locale: 'en-US',
      services: (app) => {
        app.container.instance(authenticationClientToken, {
          getSession: async () => ({
            data: { user: { id: 'member-1', name: 'Lin' }, session: { id: 's1' } },
          }),
        });
      },
      fetch: answerApi((call) => {
        calls.push({ method: call.method, path: call.path });
        if (call.method === 'GET' && call.path === 'portals/inventory/materials') {
          return { data: [{ name: 'Copper' }] };
        }
        return new Response(null, { status: 404 });
      }),
    },
  );

  expect(await screen.findByText('Copper')).toBeInTheDocument();
  expect(screen.getByRole('heading', { name: 'Overview' })).toBeInTheDocument();
  expect(calls).toContainEqual({
    method: 'GET',
    path: 'portals/inventory/materials',
  });
  expect(
    isPortalAccessFailure(
      new ApiClientError('denied', {
        status: 403,
        domain: 'portalCenter',
        reason: 'PORTAL_ACCESS_DENIED',
        method: 'GET',
        url: '/api/portals/inventory/materials',
      }),
    ),
  ).toBe(true);
});
```

### Tests de commandes CLI

Le squelette `minimal` généré par `@nocobase/create-portal` ne crée pas `./cli` par défaut. Lorsqu'un portail ajoute des commandes CLI (voir [Extensions CLI](../extensions/cli.md)), testez les classes de commandes de production dans `tests/cli/` avec `bindAppCommand()` et `runAppCommand()` issus de `@nocobase/app-testing/cli` pour vérifier les enveloppes `--json`, la validation des arguments et les codes de sortie — en les associant à `bindTestAppCommand()` et `createTestAppConfig()` lorsqu'une commande ouvre une application adossée à une base de données. Pour les fixtures générales à chaque couche, consultez [Tests de plugins](../../plugins/delivery/testing.md) et [Tests applicatifs](../../app/testing.md).

## Liste de contrôle cycle de vie, persistance et bout en bout

Au-delà des tests automatisés, vérifiez le comportement réel à l'exécution dès que le cycle de vie d'installation, la persistance ou la mise en page évoluent.

### Cycle de vie et dépendances inter-portails

Exercez le flux complet de cycle de vie dans une application jetable (ne désinstallez jamais le portail actif d'un utilisateur existant simplement pour dérouler une liste de contrôle) :

- Exécutez installation → accès normal → désactivation ou désinstallation → refus sur l'API métier → réinstallation, en confirmant que les données métier et paramètres existants restent intacts après réinstallation.
- En cas de déclaration de `dependencies` inter-portails (voir [Extensions serveur](../extensions/server.md)), confirmez que l'installation d'un portail dépendant échoue avant l'installation de son prérequis et qu'un portail dépendant installé empêche la désinstallation de son prérequis.
- Lorsque vous acquérez des minuteries, écouteurs ou connexions persistantes dans `start(onStop)` (voir [Cycle de vie et hôte](../lifecycle-and-host.md)), confirmez leur libération propre dans l'ordre LIFO lors de la désinstallation et de l'arrêt propre du serveur.

### Persistance et frontières de données

Exécutez les migrations et seeds sur une base de données de test — n'utilisez jamais des données de production comme fixtures de test :

- Vérifiez le cycle création → actualisation du navigateur → lecture afin de confirmer que les écritures survivent visiblement aux rechargements.
- Vérifiez avec un rôle métier ordinaire (jamais `root`) et une clé API à périmètre restreint que les enregistrements interdits et les champs restreints ne peuvent être ni lus ni modifiés (voir [Permissions et limites](../permissions-and-isolation.md)).
- Si vous ciblez PostgreSQL ou un autre dialecte en production, revérifiez l'application/annulation des migrations et les requêtes principales sur le dialecte cible.

### Routage frontend, mise en page et styles

Vérifiez le comportement réel dans le navigateur pour toute modification d'interface d'un portail (voir [Extensions client](../extensions/client.md)) :

- **Routage et rechargement** : l'accès direct par URL aux routes imbriquées, le rechargement complet du navigateur et la navigation entre la page d'accueil et les sous-pages réussissent tous — y compris lors d'un déploiement sous un `APP_BASE_PATH` non racine.
- **Mise en page responsive et navigation** : la barre latérale repliable sur ordinateur et le tiroir mobile s'ouvrent et se ferment proprement ; les entrées de menu non autorisées restent masquées et l'accès direct à leurs URL reste bloqué.
- **Localisation, sélecteur et en-tête partagé** : les titres et descriptions localisés s'affichent correctement, `<PortalSwitcher />` change de portail de manière fiable et les actions d'en-tête partagées de l'hôte correspondent à la configuration `headerActions`.
- **Analyse des classes Tailwind** : si des classes Tailwind manquent sur de nouvelles pages ou de nouveaux composants, vérifiez que l'analyse des sources Tailwind de l'application hôte inclut `packages/app-portal-*`.

Une fois les tests et les vérifications d'exécution réussis, poursuivez avec [Compilation et publication](build-and-publish.md).

## Documentation associée

- Construire, vérifier les archives, publier des portails partagés et synchroniser leurs Skills : [Compilation et publication](build-and-publish.md)
- Frontières d’autorisation et transitions de cycle de vie couvertes par les tests : [Permissions et limites](../permissions-and-isolation.md), [Cycle de vie et hôte](../lifecycle-and-host.md)
- Niveaux de test génériques des plugins et bonnes pratiques avant livraison : [Développer des plugins › Tests](../../plugins/delivery/testing.md)
