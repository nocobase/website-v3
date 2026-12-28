---
title: Personnalisation du code source
metaDescription: "Permettez des surcharges sûres via nocobase plugin eject pour les pages et API de plugins NocoBase 3 grâce au manifeste nocobase.ejectable dans package.json, aux exports publics page-kit et route-kit, aux règles d'empaquetage des sources ainsi qu'aux vérifications validateEjectableManifest() et testEjectableRoutes()."
---

Lorsqu'un plugin déclare des unités éjectables, une application consommatrice peut exécuter `pnpm nocobase plugin eject` pour copier le code source d'une seule page ou d'un seul endpoint API du plugin dans `client/overrides/` ou `server/overrides/` et le personnaliser selon ses besoins sans forker l'ensemble du plugin. Les autres pages, services, modèles de données et futures mises à jour de version du plugin continuent de provenir du paquet installé.

## Fonctionnement et contrats de compatibilité

Lorsqu'une application consommatrice exécute `pnpm nocobase plugin eject <plugin> <unit>`, la CLI inscrit un en-tête d'origine sur la première ligne du fichier copié (enregistrant le nom du paquet amont, sa version, le chemin source, les 12 premiers caractères du hachage SHA-256 et le nom de l'unité) et régénère `client/overrides/index.ts` ou `server/overrides/index.ts` :

```bash
pnpm nocobase plugin eject <plugin> --list     # Lister les unités éjectables déclarées par un plugin
pnpm nocobase plugin eject <plugin> <unit>     # Éjecter une seule page ou un seul endpoint API
pnpm nocobase plugin eject --status            # Inspecter les copies éjectées et les changements de version amont
pnpm nocobase plugin eject --check             # Vérifier la cohérence d'enregistrement des surcharges
```

Pour garantir que les sources éjectées fonctionnent immédiatement dans les applications consommatrices et se fusionnent proprement après les mises à jour du plugin, ce dernier doit respecter trois contrats :

- **Copier et exécuter** : chaque fichier du manifeste passe la vérification de types et s'exécute une fois copié dans l'arborescence de l'application, sans ajustement manuel des chemins d'import.
- **Conserver la logique partagée dans des exports publics** : gardez le chargement de données, la gestion d'état, les schémas Zod, les gardes de permissions et la correspondance d'erreurs dans les sous-chemins publics exportés par le plugin afin que les copies éjectées bénéficient automatiquement des corrections de bugs lors des mises à jour du plugin.
- **Contrat de compatibilité publique** : les clés d'unités du manifeste, les méthodes HTTP et chemins d'endpoints ainsi que les symboles publics importés par les fichiers d'unités font tous partie du contrat public. Les casser provoque des échecs de build ou d'exécution dans les applications ayant éjecté ces unités.

## Déclarer `nocobase.ejectable` dans `package.json`

Déclarez les pages et routes API personnalisables sous `nocobase.ejectable` dans le fichier `package.json` du plugin :

- **`nocobase.ejectable.client`** : associe chaque `name` de route client enregistrée à un chemin source relatif à la racine du plugin sous `client/` (`.ts`, `.tsx`, `.js` ou `.jsx`, jamais `.d.ts`). Les noms d'unités doivent être des identifiants valides (les tirets sont autorisés côté client) ; plusieurs routes liées (comme les pages de création et d'édition) peuvent pointer vers le même fichier source.
- **`nocobase.ejectable.server`** : associe l'`operationId` OpenAPI de chaque endpoint à un chemin source relatif à la racine du plugin sous `server/`. Les noms d'unités doivent être des identifiants JavaScript valides (**sans tirets**), car l'index des surcharges serveur généré par l'application importe chaque copie en utilisant ce nom comme identifiant de variable d'import.
- Au sein d'un même plugin, les noms d'unités ne doivent pas entrer en collision entre `client` et `server`.

```json
{
  "name": "@my-company/app-plugin-announcements",
  "nocobase": {
    "ejectable": {
      "client": {
        "announcementsList": "client/pages/announcements/list.tsx",
        "announcementDetail": "client/pages/announcements/detail.tsx"
      },
      "server": {
        "announcementsList": "server/routes/announcements/list.ts",
        "announcementsCreate": "server/routes/announcements/create.ts"
      }
    }
  }
}
```

## Règles d'écriture pour les sources éjectables

`validateEjectableManifest()` analyse statiquement les fichiers listés à l'aide d'un parseur AST sans exécuter le code du plugin ni exiger l'installation préalable des dépendances. Chaque fichier déclaré comme éjectable doit respecter les quatre règles suivantes.

### Serveur : un seul endpoint par fichier

Chaque fichier de `nocobase.ejectable.server` doit exporter par défaut une contribution `defineApiRoutes(({ container }) => new Hono()...)` et **n'enregistrer qu'un seul endpoint** :

- Écrivez le chemin complet sous `/api` (par exemple `/announcements` ou `/announcements/:id`).
- Placez directement tous les middlewares en ligne dans l'appel de méthode de l'endpoint (`.get()`, `.post()`, `.patch()`, `.put()`, `.delete()`), en positionnant les gardes d'authentification et d'autorisation en premier (sauf sur les endpoints volontairement publics).
- **N'appelez jamais `.use()`** et n'enregistrez jamais de routes génériques (`*`) ; un gestionnaire `.onError()` au niveau du routeur est autorisé.
- Conservez `server/routes/index.ts` comme un tableau ordonné de contributions de routes, en montant les segments de chemin fixes (tels que `/announcements/options`) avant les chemins paramétrés frères (`/announcements/:id`).

```ts
// server/routes/announcements/list.ts
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  apiErrorResponses,
  apiValidator,
  defineApiRoutes,
  describeRoute,
  listResponse,
  type AppApiRouteContribution,
} from '@nocobase/app-server/router';
import { Hono } from 'hono';
import {
  AnnouncementSchema,
  guardAnnouncements,
  handleAnnouncementApiError,
  ListAnnouncementsQuery,
  requireSignIn,
} from '@my-company/app-plugin-announcements/server/route-kit';
import { announcementServiceToken } from '@my-company/app-plugin-announcements/server/tokens';

const announcementsList: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const service = container.resolve(announcementServiceToken);
    return new Hono()
      .onError(handleAnnouncementApiError)
      .get(
        '/announcements',
        requireSignIn(container, { scopedKeys: true }),
        guardAnnouncements(container, 'view'),
        describeRoute({
          tags: ['Announcements'],
          summary: 'List announcements',
          operationId: 'announcementsList',
          responses: {
            200: listResponse(AnnouncementSchema),
            ...apiErrorResponses,
          },
        }),
        apiValidator('query', ListAnnouncementsQuery),
        async (context) => {
          const query = context.req.valid('query');
          const result = await service.list(query);
          return context.json({
            data: result.items,
            meta: { total: result.total },
          });
        },
      );
  });

export default announcementsList;
```

### Client : garder des pages de composition légères

Déplacez la récupération de données, l'état de soumission des formulaires, la logique de validation et les blocs réutilisables dans des hooks et des composants exportés publiquement. Limitez la responsabilité du fichier de page lui-même à l'assemblage de ces modules et à l'export par défaut du composant de page, tout en laissant des points d'extension sur les hooks (comme l'ajout de colonnes ou le passage de `extraFields` / `validate`).

### Importer par nom de paquet et réutiliser `page-kit` et `route-kit`

Une fois un fichier copié dans l'arborescence de l'application, les chemins relatifs pointant vers des modules privés du plugin cessent immédiatement de fonctionner :

- **Aucun import relatif privé** : importez les capacités partagées depuis les sous-chemins publics du plugin en utilisant le nom complet du paquet (en général `<package>/client` ou `<package>/client/page-kit` côté client, et `<package>/server/route-kit` plus `<package>/server/tokens` côté serveur). Exportez les schémas de requête et de réponse en tant qu'objets Zod afin que les applications puissent étendre les champs avec `.extend()`.
- **Utilisez les alias `#` uniquement côté client** : les pages client peuvent importer les modules partagés `#components/*`, `#hooks/*` et `#lib/*` de l'application. Les fichiers de routes serveur ne doivent jamais importer d'alias `#` (la validation signale `server-package-import`), car les applications ne fournissent pas d'alias `#` côté serveur.
- Si un fichier utilise un import relatif ciblant l'un des fichiers d'entrée publics du paquet déclarés dans `exports`, `plugin eject` le réécrit automatiquement avec le nom du paquet lors de la copie. Écrivez néanmoins directement les imports par nom de paquet afin que la source du plugin et les copies éjectées restent identiques.

### Déclarer explicitement l'espace de noms de traduction

Tout composant de page qui affiche ses propres chaînes traduites doit passer explicitement le nom de paquet du plugin comme espace de noms à `useTranslation()` :

```tsx
import { useTranslation } from '@nocobase/i18n/client';

export default function AnnouncementsListPage() {
  const { t } = useTranslation('@my-company/app-plugin-announcements');
  // ...
}
```

Une fois une page copiée dans `client/overrides/` de l'application, son espace de noms par défaut ne peut plus être déduit de son chemin de répertoire ; passer l'espace de noms explicitement garantit le chargement correct des traductions et leur reconnaissance par les contrôles de locales de l'application. Les pages qui se contentent de composer des composants enfants ou d'effectuer des redirections sans afficher leur propre texte n'ont pas besoin d'appeler `useTranslation()`.

### Frontières de routes non adaptées aux surcharges éjectables

Les pages métier et les endpoints métier `/api` standard doivent tous figurer dans `nocobase.ejectable`. Seules les routes bas niveau de mise à niveau WebSocket, les répartiteurs dynamiques au runtime, les callbacks natifs de protocoles OAuth/OIDC et les endpoints d'actifs statiques compilés doivent être exclus de `nocobase.ejectable.server`.

## Règles d'empaquetage pour les sources et `dist`

Lors de l'empaquetage et de la publication d'un plugin qui déclare `nocobase.ejectable`, livrez les sources `client/` et `server/` aux côtés du répertoire compilé `dist/`, tout en **excluant toujours les sources `database/`** :

| Champ `package.json` | Exigence pour un plugin éjectable |
| --- | --- |
| `files` | Inclure `"client"`, `"server"` et `"dist"` (ainsi que `"shared"` et `"skills"` si besoin), et exclure `"!dist/client/**/*.js"` et `"!dist/client/**/*.js.map"` ; **toujours exclure `"database"` et `"CHANGELOG.md"`** |
| `exports` | Entrées sources de développement (`./server`, `./server/route-kit`, `./client`, `./client/page-kit`, `./package.json`) |
| `publishConfig.exports` | Chaque entrée `./client*` conserve `./dist/client/...d.ts` pour `types` et fait pointer `import` vers la source `./client/...ts` ; chaque entrée `./server*` fait pointer à la fois `types` et `import` vers la sortie compilée `./dist/server/...` |
| `imports` et `publishConfig.imports` | Mapper `#components/*`, `#hooks/*` et `#lib/*` vers `./client/.../*.js` afin que la résolution de modules reste cohérente entre les workspaces et les paquets installés |

```json
{
  "files": [
    "client",
    "server",
    "shared",
    "dist",
    "!dist/client/**/*.js",
    "!dist/client/**/*.js.map",
    "README.md",
    "skills"
  ],
  "publishConfig": {
    "access": "public",
    "exports": {
      "./server": {
        "types": "./dist/server/index.d.ts",
        "import": "./dist/server/index.js"
      },
      "./server/route-kit": {
        "types": "./dist/server/route-kit.d.ts",
        "import": "./dist/server/route-kit.js"
      },
      "./client": {
        "types": "./dist/client/index.d.ts",
        "import": "./client/index.ts"
      },
      "./client/page-kit": {
        "types": "./dist/client/page-kit.d.ts",
        "import": "./client/page-kit.ts"
      },
      "./package.json": "./package.json"
    }
  }
}
```

> **Pourquoi les sources `server/` peuvent être livrées tandis que les sources `database/` doivent être exclues** : le runtime serveur ne parcourt plus `server/` par chemin du système de fichiers ; les sources `server/` embarquées ne servent donc qu'aux copies de `nocobase plugin eject` et ne masquent pas `dist/server/`. Les migrations et données initiales de base de données se chargent toujours par chemin relatif à `baseDir` : le paquet publié ne doit donc contenir que `dist/database/` compilé et ses fichiers `.manifest.json`.

## Validation automatisée

Combinez `validateEjectableManifest()` et `testEjectableRoutes()` dans les tests du plugin pour contrôler à la fois les règles statiques du manifeste et la sécurité face aux accès anonymes par endpoint :

```ts
// tests/server/ejectable.test.ts
import path from 'node:path';
import { validateEjectableManifest } from '@nocobase/app-testing/cli';
import { testEjectableRoutes } from '@nocobase/app-testing/server';
import { authenticationToken } from '@nocobase/app-plugin-authentication';
import { authorizationToken } from '@nocobase/app-plugin-authorization';
import { describe, expect, it } from 'vitest';
import packageMetadata from '../../package.json' with { type: 'json' };
import plugin from '../../server/plugin.js';

describe('ejectable units', () => {
  it('passes static ejectable manifest validation', async () => {
    const problems = await validateEjectableManifest(
      path.resolve(import.meta.dirname, '../..'),
    );
    expect(problems).toEqual([]);
  });

  // Monte chaque endpoint éjectable individuellement et vérifie que les requêtes anonymes ne peuvent pas contourner l'authentification pour atteindre les services métier
  testEjectableRoutes({
    units: packageMetadata.nocobase.ejectable.server,
    load: (file) => import(/* @vite-ignore */ `../../${file}`),
    mounted: plugin.routes,
    authentication: authenticationToken,
    authorization: authorizationToken,
  });
});
```

`validateEjectableManifest()` renvoie les codes d'erreur structurés suivants :

| Code d'erreur | Signification |
| --- | --- |
| `manifest-missing` / `manifest-invalid` | `nocobase.ejectable` manquant, groupe côté client/serveur invalide, nom d'unité invalide ou dupliqué entre client et serveur, ou chemin de fichier hors limites |
| `file-missing` / `file-unreadable` | Un fichier référencé n'existe pas ou contient une erreur de syntaxe |
| `relative-import` | Un fichier contient un import relatif qui ne correspond pas à une entrée publique |
| `server-package-import` | Un fichier serveur éjectable importe un alias `#` |
| `server-use` | Un fichier serveur éjectable appelle `.use()` au lieu de déclarer le middleware directement sur un seul endpoint |

## Documentation associée

- Règles d'éjection et de surcharge côté application : [Routes](../../app/server/routes.md), [Pages et menus](../../app/client/pages-and-menus.md), [Référence CLI](../../reference/cli.md)
- Tests et publication de plugins : [Tests](testing.md), [Build et publication](build-and-publish.md)
