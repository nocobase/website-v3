---
title: Écrire votre premier plugin
metaDescription: "Générez le squelette d'un plugin d'annonces dans une application NocoBase 3 existante avec @nocobase/create-plugin, puis implémentez et vérifiez sa route API, sa page, son menu, ses locales, ses tests, son enregistrement et le build de production."
---

Ce guide vous accompagne pas à pas dans la création et l'implémentation d'un plugin « announcements » (annonces) au sein d'une application NocoBase 3 existante : les utilisateurs ouvrent **Announcements** depuis le menu latéral et la page récupère les éléments via l'API du plugin. L'exemple couvre à la fois le client et le serveur afin de vous faire parcourir de bout en bout la génération du squelette, l'implémentation, les tests, l'enregistrement et le build complet de l'application.

Commencez avec une annonce statique afin de concentrer ce premier passage sur le câblage. Une fois qu'il fonctionne, vous pourrez ajouter des tables de base de données, des permissions et de la configuration à l'aide de [Structure d'un plugin](plugin-structure.md) et des guides d'extension.

## 1. Créer le squelette du plugin et ajouter des composants UI

Partez d'une application installée et exécutable créée via [Créer et démarrer une application](../../../manual/start/create-and-start.md). **Exécutez toutes les commandes ci-dessous depuis la racine de l'application ; tous les chemins de fichiers sont relatifs à cette racine.**

Utilisez `@nocobase/create-plugin` pour générer le squelette du plugin avec des capacités `--with` explicites. Prévisualisez d'abord le plan avec `--dry-run --json`, puis relancez sans `--dry-run` pour écrire les fichiers et installer les dépendances :

```bash
# Prévisualiser les fichiers générés et les modifications du workspace racine sans écrire
pnpm create @nocobase/plugin@beta announcements \
  --with client.routes --with client.locales --with server.routes \
  --dry-run --json

# Créer le plugin et synchroniser les dépendances
pnpm create @nocobase/plugin@beta announcements \
  --with client.routes --with client.locales --with server.routes
```

Le générateur configure automatiquement le paquet :

- Il crée `packages/app-plugin-announcements/` (version `3.0.0-beta.0`, `private: true` pour les plugins locaux à l'application), déduit les entrées `./client` et `./server` à partir des capacités sélectionnées et génère les configurations partagées (`oxlint.config.ts`, `vitest.config.ts`, `tsconfig.json`).
- Il ajoute le répertoire dans `pnpm-workspace.yaml`, ajoute `"@nocobase/app-plugin-announcements": "workspace:*"` dans le `package.json` de l'application, résout les versions de dépendances compatibles depuis l'application et exécute `pnpm install`.
- Un nom court comme `announcements` est résolu par défaut en `@nocobase/app-plugin-announcements` ; indiquez un nom complet avec scope (tel que `@my-company/app-plugin-announcements`) pour conserver le scope de votre organisation (le répertoire reste `packages/app-plugin-announcements/`). Consultez [Structure d'un plugin](plugin-structure.md) pour les 12 capacités et [Référence CLI](../../reference/cli.md) pour toutes les options du générateur.

Conservez les fichiers générés `client/plugin.ts`, `server/plugin.ts` ainsi que les deux fichiers `index.ts`. Ensuite, installez les composants de conteneur et d'en-tête de page de l'UI Library NocoBase dans le répertoire `client/components/` du plugin :

```bash
pnpm --filter @nocobase/app-plugin-announcements exec shadcn add \
  @nocobase/page-container @nocobase/page-header
```

Vérifiez le fichier `package.json` du plugin : placez les paquets d'exécution client (`react` et les utilitaires client ajoutés par shadcn tels que `cn`) dans `peerDependencies` avec des plages compatibles, et conservez les paquets d'exécution serveur tels que `hono` dans `dependencies`. Exécutez `pnpm install` à la racine de l'application pour synchroniser le fichier de verrouillage.

## 2. Ajouter la route API des annonces

Créez `packages/app-plugin-announcements/shared/announcement.ts` pour les types partagés :

```ts
export interface Announcement {
  readonly id: string;
  readonly title: string;
  readonly content: string;
}
```

Créez `packages/app-plugin-announcements/server/routes/schemas.ts` pour le schéma de réponse OpenAPI :

```ts
import type { ApiSchema } from '@nocobase/app-server/router';

export const announcementSchema: ApiSchema = {
  type: 'object',
  required: ['id', 'title', 'content'],
  properties: {
    id: { type: 'string', description: 'Announcement ID.' },
    title: { type: 'string', description: 'Announcement title.' },
    content: { type: 'string', description: 'Announcement body.' },
  },
};
```

Remplacez la liste vide de routes dans `packages/app-plugin-announcements/server/routes/index.ts` :

```ts
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  defineApiRoutes,
  describeRoute,
  listResponse,
  type AppApiRouteContribution,
} from '@nocobase/app-server/router';
import { Hono } from 'hono';

import type { Announcement } from '../../shared/announcement.js';
import { announcementSchema } from './schemas.js';

const announcements: Announcement[] = [
  { id: 'welcome', title: 'Welcome', content: 'Your first plugin is ready.' },
];

export const apiRoutes: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(() => {
    const router = new Hono();
    router.get(
      '/announcements',
      describeRoute({
        operationId: 'announcementsList',
        summary: 'List public announcements',
        tags: ['Announcements'],
        security: [],
        responses: { 200: listResponse(announcementSchema) },
      }),
      (context) =>
        context.json({
          data: announcements,
          meta: { total: announcements.length },
        }),
    );
    return router;
  });

const routes: readonly AppApiRouteContribution<AppPluginApplication>[] = [
  apiRoutes,
];
export default routes;
```

`defineApiRoutes()` monte le routeur sous le préfixe API de l'application : déclarez donc `/announcements` sans préfixe de base ni `/api`. Comme cet exemple renvoie des éléments publics fixes, il définit explicitement `security: []` ; lorsque vous passerez à des données internes, appliquez l'authentification et l'autorisation côté serveur plutôt que de compter uniquement sur des gardes de page côté client.

## 3. Construire la page des annonces

Créez `packages/app-plugin-announcements/client/pages/announcements.tsx` :

```tsx
import { useApiClient } from '@nocobase/app-client';
import { useTranslation } from '@nocobase/i18n/client';
import { useEffect, useState, type ReactElement } from 'react';

import { PageContainer } from '#components/page-container';
import { PageHeader } from '#components/page-header';
import type { Announcement } from '../../shared/announcement.js';

export default function AnnouncementsPage(): ReactElement {
  const api = useApiClient();
  const { t } = useTranslation('@nocobase/app-plugin-announcements');
  const [items, setItems] = useState<Announcement[] | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    void api.request<{ data: Announcement[] }>({ path: 'announcements' }).then(
      ({ data }) => {
        if (active) setItems(data);
      },
      () => {
        if (active) setFailed(true);
      },
    );
    return () => {
      active = false;
    };
  }, [api]);

  return (
    <PageContainer>
      <PageHeader title={t('title')} />
      {failed ? (
        <p role='alert'>{t('error')}</p>
      ) : items === null ? (
        <p role='status'>{t('loading')}</p>
      ) : items.length === 0 ? (
        <p>{t('empty')}</p>
      ) : (
        <ul className='space-y-4'>
          {items.map((item) => (
            <li key={item.id} className='rounded-lg border p-4'>
              <h2 className='font-semibold'>{item.title}</h2>
              <p className='mt-2 text-sm text-muted-foreground'>
                {item.content}
              </p>
            </li>
          ))}
        </ul>
      )}
    </PageContainer>
  );
}
```

- `useApiClient()` réutilise le client API de l'application hôte ; `path` est relatif à la racine API sans coder en dur d'origine ni `/main/api`.
- Passer le nom de paquet du plugin à `useTranslation('@nocobase/app-plugin-announcements')` garantit la résolution de l'espace de noms même en dehors du sous-arbre de routes propre au plugin.
- `#components/*` se résout via le champ `package.json#imports` du plugin lui-même, le gardant indépendant des composants internes de l'hôte.

## 4. Enregistrer la route de menu et les locales

Remplacez `packages/app-plugin-announcements/client/routes.ts` :

```ts
import {
  defineAppRoutes,
  type AppClientRouteContribution,
} from '@nocobase/app-client/plugins';

const routes: readonly AppClientRouteContribution[] = [
  defineAppRoutes([
    {
      name: 'announcements',
      path: '/announcements',
      auth: 'required',
      authz: 'skip',
      navigation: { title: 'title' },
      componentLoader: () => import('./pages/announcements.js'),
    },
  ]),
];
export default routes;
```

`navigation` ajoute une entrée au menu latéral et `componentLoader` charge la page de manière différée ; omettez le préfixe de montage de l'application (tel que `/main`). `auth: 'required'` impose une session connectée, tandis que `authz: 'skip'` ignore les vérifications distinctes de permission de page pour cet exemple de démarrage.

Le squelette génère les 12 fichiers de locale pris en charge sous `client/locales/`, typés à partir de `en-US`. Mettez à jour `packages/app-plugin-announcements/client/locales/en-US.ts` :

```ts
import type { LocaleResource } from '@nocobase/i18n';

const enUS = {
  title: 'Announcements',
  loading: 'Loading announcements…',
  empty: 'No announcements yet.',
  error: 'Could not load announcements. Please refresh to try again.',
};
export type AnnouncementsResource = LocaleResource<typeof enUS>;
export default enUS;
```

Mettez à jour `packages/app-plugin-announcements/client/locales/zh-CN.ts` :

```ts
import type { AnnouncementsResource } from './en-US.js';

const zhCN: AnnouncementsResource = {
  title: '公告栏',
  loading: '正在加载公告…',
  empty: '暂无公告。',
  error: '公告加载失败，请刷新页面重试。',
};
export default zhCN;
```

Pour cet exemple local de démarrage, réduisez `packages/app-plugin-announcements/client/locales/index.ts` aux langues que vous avez traduites et supprimez les fichiers inutilisés (pour les plugins destinés à la publication, complétez les 12 langues prises en charge) :

```ts
import type { LocaleLoaders } from '@nocobase/i18n';

const locales: LocaleLoaders = {
  'en-US': () => import('./en-US.js'),
  'zh-CN': () => import('./zh-CN.js'),
};
export default locales;
```

## 5. Écrire les tests et exécuter les contrôles du plugin

Remplacez les assertions de route vide du squelette par de véritables tests comportementaux.

Mettez à jour `packages/app-plugin-announcements/tests/server/routes.test.ts` :

```ts
import {
  findApiDocumentSchemaProblems,
  findUndeclaredApiRoutes,
  generateApiDocument,
} from '@nocobase/app-server/router';
import { describe, expect, it } from 'vitest';

import { apiRoutes } from '../../server/routes/index.js';

describe('announcements API', () => {
  it('returns public announcements without credentials', async () => {
    const router = await apiRoutes.createRouter(undefined);
    const response = await router.request('/announcements');
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      data: [
        {
          id: 'welcome',
          title: 'Welcome',
          content: 'Your first plugin is ready.',
        },
      ],
      meta: { total: 1 },
    });
    expect(findUndeclaredApiRoutes(router)).toEqual([]);
    const document = await generateApiDocument(router, {
      info: { title: 'Announcements', version: '1' },
    });
    expect(findApiDocumentSchemaProblems(document)).toEqual([]);
    expect(
      (await router.request('/announcements', { method: 'POST' })).status,
    ).toBe(404);
  });
});
```

Mettez à jour `packages/app-plugin-announcements/tests/client/routes.test.ts` :

```ts
import { describe, expect, it } from 'vitest';

import routes from '../../client/routes.js';

describe('announcements navigation', () => {
  it('declares the page and menu', () => {
    expect(routes).toMatchObject([
      {
        parent: 'app',
        routes: [
          {
            name: 'announcements',
            path: '/announcements',
            auth: 'required',
            authz: 'skip',
            navigation: { title: 'title' },
          },
        ],
      },
    ]);
  });
});
```

Créez `packages/app-plugin-announcements/tests/client/page.test.tsx` pour couvrir le chargement, l'affichage, l'état vide et la gestion des erreurs :

```tsx
import { answerApi, renderWithApp } from '@nocobase/app-testing/client';
import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import announcements from '../../client/index.js';
import AnnouncementsPage from '../../client/pages/announcements.js';

const options = {
  plugins: [announcements()],
  namespace: '@nocobase/app-plugin-announcements',
  locale: 'en-US',
};

describe('announcements page', () => {
  it('requests the API and displays announcements', async () => {
    await renderWithApp(<AnnouncementsPage />, {
      ...options,
      fetch: answerApi((call) => {
        expect(call).toMatchObject({ method: 'GET', path: 'announcements' });
        return {
          data: [{ id: 'one', title: 'Test announcement', content: 'Hello!' }],
          meta: { total: 1 },
        };
      }),
    });
    expect(await screen.findByText('Test announcement')).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: 'Announcements' }),
    ).toBeInTheDocument();
  });

  it('shows an empty state', async () => {
    await renderWithApp(<AnnouncementsPage />, {
      ...options,
      fetch: answerApi(() => ({ data: [], meta: { total: 0 } })),
    });
    expect(await screen.findByText('No announcements yet.')).toBeInTheDocument();
  });

  it('shows an API failure', async () => {
    await renderWithApp(<AnnouncementsPage />, {
      ...options,
      fetch: answerApi(() => new Response(null, { status: 500 })),
    });
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Could not load announcements',
    );
  });
});
```

Formatez le code et exécutez la suite complète de vérifications qualité du plugin (Oxlint, Prettier, TypeScript, Vitest et build) :

```bash
pnpm --filter @nocobase/app-plugin-announcements format
pnpm --filter @nocobase/app-plugin-announcements check
```

## 6. Enregistrer dans l'application et vérifier l'exécution et le build

L'installation d'une dépendance de workspace rend seulement le paquet résolvable ; le chargement au runtime exige un enregistrement explicite dans l'application. Prévisualisez d'abord, puis appliquez avec `--no-install` puisque la dépendance de workspace est déjà installée :

```bash
pnpm nocobase plugin register @nocobase/app-plugin-announcements --no-install --dry-run
pnpm nocobase plugin register @nocobase/app-plugin-announcements --no-install
```

La CLI ajoute le plugin à `client/plugins.ts` et `server/plugins.ts` tout en préservant les entrées existantes. Démarrez ou redémarrez le serveur de développement :

```bash
pnpm dev
```

Connectez-vous et ouvrez **Announcements** dans le menu latéral (avec le chemin de montage par défaut `/main`) :

| Vérification | Résultat attendu |
| --- | --- |
| `/main/announcements` | Affiche `Welcome` et `Your first plugin is ready.` |
| `/main/api/announcements` | Renvoie `{ data, meta: { total: 1 } }` sans identifiants |
| Changement de langue | Le titre du menu et les libellés UI changent tandis que les données serveur restent intactes |

Enfin, vérifiez le build complet de l'application (qui compile les plugins locaux du workspace dans l'ordre et les regroupe dans `dist/vendor/`) :

```bash
pnpm build
```

## Étapes suivantes

- Consultez l'arborescence complète, les 12 capacités `--with`, les exports et les règles de dépendances : [Structure d'un plugin](plugin-structure.md)
- Ajoutez des tables de base de données, des permissions serveur, une configuration personnalisée ou des commandes CLI : [Extensions de base de données](../extensions/database.md), [Extensions serveur](../extensions/server.md), [Extensions client](../extensions/client.md), [Extensions de configuration](../extensions/configuration.md)
- Partagez et versionnez votre plugin entre plusieurs applications : [Build et publication](../delivery/build-and-publish.md)
