---
title: Ihr erstes Plugin schreiben
metaDescription: "Erstellen Sie mit @nocobase/create-plugin das Grundgerüst eines Ankündigungs-Plugins in einer bestehenden NocoBase-3-Anwendung und prüfen Sie API-Route, Seite, Menü, Übersetzungen, Tests, Registrierung und Produktions-Build."
---

Diese Anleitung führt Sie Schritt für Schritt durch das Erstellen und Implementieren eines „Announcements“-Plugins (Ankündigungen) in einer bestehenden NocoBase-3-Anwendung: Benutzer öffnen „Announcements“ über die Seitenleiste, und die Seite ruft Einträge über die API des Plugins ab. Das Beispiel umfasst sowohl Client als auch Server, sodass Sie Grundgerüst-Erstellung, Implementierung, Tests, Registrierung und den vollständigen Anwendungs-Build durchgängig erleben.

Beginnen Sie mit einer festen Ankündigung, damit der erste Durchlauf auf die Verdrahtung fokussiert bleibt. Sobald alles läuft, ergänzen Sie Datenbanktabellen, Berechtigungen und Konfiguration anhand von [Plugin-Struktur](plugin-structure.md) und den Erweiterungsanleitungen.

## 1. Plugin-Grundgerüst erstellen und UI-Komponenten hinzufügen

Starten Sie mit einer installierten und lauffähigen Anwendung, die gemäß [Anwendung erstellen und starten](../../../manual/start/create-and-start.md) angelegt wurde. **Führen Sie alle folgenden Befehle im Stammverzeichnis der Anwendung aus; sämtliche Dateipfade beziehen sich auf dieses Verzeichnis.**

Verwenden Sie `@nocobase/create-plugin`, um das Plugin mit expliziten `--with`-Fähigkeiten zu erzeugen. Prüfen Sie den Plan zunächst mit `--dry-run --json` in der Vorschau und führen Sie den Befehl anschließend ohne `--dry-run` aus, um Dateien zu schreiben und Abhängigkeiten zu installieren:

```bash
# Erzeugte Dateien und Workspace-Änderungen ohne Schreibzugriff in der Vorschau prüfen
pnpm create @nocobase/plugin@beta announcements \
  --with client.routes --with client.locales --with server.routes \
  --dry-run --json

# Plugin erstellen und Abhängigkeiten synchronisieren
pnpm create @nocobase/plugin@beta announcements \
  --with client.routes --with client.locales --with server.routes
```

Der Generator richtet das Paket automatisch ein:

- Erstellt `packages/app-plugin-announcements/` (Version `3.0.0-beta.0`, `private: true` für anwendungslokale Plugins), leitet die Einstiegspunkte `./client` und `./server` aus den gewählten Fähigkeiten ab und erzeugt gemeinsame Konfigurationen (`oxlint.config.ts`, `vitest.config.ts`, `tsconfig.json`).
- Fügt das Verzeichnis zu `pnpm-workspace.yaml` hinzu, ergänzt `"@nocobase/app-plugin-announcements": "workspace:*"` in der `package.json` der Anwendung, löst kompatible Abhängigkeitsversionen aus der Anwendung auf und führt `pnpm install` aus.
- Ein Kurzname wie `announcements` ergibt standardmäßig `@nocobase/app-plugin-announcements`; übergeben Sie einen vollständigen Paketnamen mit Scope (z. B. `@my-company/app-plugin-announcements`), um Ihren Organisations-Scope beizubehalten (das Verzeichnis bleibt `packages/app-plugin-announcements/`). Alle 12 Fähigkeiten finden Sie unter [Plugin-Struktur](plugin-structure.md) und alle Generator-Flags in der [CLI-Referenz](../../reference/cli.md).

Behalten Sie die erzeugten Dateien `client/plugin.ts`, `server/plugin.ts` sowie beide `index.ts`-Dateien bei. Installieren Sie als Nächstes den Seiten-Container und Seitenkopf aus der NocoBase UI Library im plugin-eigenen Verzeichnis `client/components/`:

```bash
pnpm --filter @nocobase/app-plugin-announcements exec shadcn add \
  @nocobase/page-container @nocobase/page-header
```

Prüfen Sie die `package.json` des Plugins: Tragen Sie Client-Laufzeitpakete (`react` und von shadcn ergänzte Client-Hilfspakete wie `cn`) mit kompatiblen Versionsbereichen unter `peerDependencies` ein und belassen Sie Server-Laufzeitpakete wie `hono` unter `dependencies`. Führen Sie im Stammverzeichnis der Anwendung `pnpm install` aus, um die Lockfile zu synchronisieren.

## 2. API-Route für Ankündigungen hinzufügen

Erstellen Sie `packages/app-plugin-announcements/shared/announcement.ts` für gemeinsam genutzte Typen:

```ts
export interface Announcement {
  readonly id: string;
  readonly title: string;
  readonly content: string;
}
```

Erstellen Sie `packages/app-plugin-announcements/server/routes/schemas.ts` für das OpenAPI-Antwortschema:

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

Ersetzen Sie die leere Routenliste in `packages/app-plugin-announcements/server/routes/index.ts`:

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

`defineApiRoutes()` bindet den Router unter dem API-Präfix der Anwendung ein; deklarieren Sie daher `/announcements` ohne Basispfad oder `/api`. Da dieses Beispiel feste öffentliche Einträge zurückgibt, setzt es explizit `security: []`. Wenn Sie es später auf interne Daten umstellen, setzen Sie Authentifizierung und Autorisierung unbedingt serverseitig durch, statt sich auf Client-Seitenschutz zu verlassen.

## 3. Seite für Ankündigungen erstellen

Erstellen Sie `packages/app-plugin-announcements/client/pages/announcements.tsx`:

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

- `useApiClient()` nutzt den API-Client der Host-Anwendung wieder; `path` ist relativ zum API-Stammverzeichnis, ohne Origins oder `/main/api` fest einzucodieren.
- Durch die Übergabe des Plugin-Paketnamens an `useTranslation('@nocobase/app-plugin-announcements')` ist die Namespace-Auflösung auch außerhalb des eigenen Routen-Teilbaums garantiert.
- `#components/*` wird über `package.json#imports` des Plugins aufgelöst und bleibt dadurch unabhängig von internen Strukturen der Host-Anwendung.

## 4. Menüroute und Übersetzungen registrieren

Ersetzen Sie `packages/app-plugin-announcements/client/routes.ts`:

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

`navigation` fügt einen Menüeintrag in der Seitenleiste hinzu und `componentLoader` lädt die Seite bei Bedarf nach (Lazy Loading); lassen Sie das Mount-Präfix der Anwendung (wie `/main`) weg. `auth: 'required'` verlangt eine Anmeldung, während `authz: 'skip'` für dieses Einstiegsbeispiel separate Seitenberechtigungsprüfungen überspringt.

Das Grundgerüst erzeugt alle 12 unterstützten Sprachdateien unter `client/locales/`, typisiert auf Basis von `en-US`. Aktualisieren Sie `packages/app-plugin-announcements/client/locales/en-US.ts`:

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

Aktualisieren Sie `packages/app-plugin-announcements/client/locales/zh-CN.ts`:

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

Für dieses lokale Einstiegsbeispiel können Sie `packages/app-plugin-announcements/client/locales/index.ts` auf die von Ihnen übersetzten Sprachen reduzieren und ungenutzte Dateien entfernen (für veröffentlichte Plugins vervollständigen Sie alle 12 unterstützten Sprachen):

```ts
import type { LocaleLoaders } from '@nocobase/i18n';

const locales: LocaleLoaders = {
  'en-US': () => import('./en-US.js'),
  'zh-CN': () => import('./zh-CN.js'),
};
export default locales;
```

## 5. Tests schreiben und Plugin-Prüfungen ausführen

Ersetzen Sie die Standard-Assertions für leere Routen aus dem Grundgerüst durch echte Verhaltenstests.

Aktualisieren Sie `packages/app-plugin-announcements/tests/server/routes.test.ts`:

```ts
import {
  findApiDocumentSchemaProblems,
  findUndeclaredApiRoutes,
  generateApiDocument,
} from '@nocobase/app-server/router';
import { describe, expect, it } from 'vitest';

import { apiRoutes } from '../../server/routes/index.js';

describe('announcements API', () => {
  it('liefert öffentliche Ankündigungen ohne Anmeldedaten', async () => {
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

Aktualisieren Sie `packages/app-plugin-announcements/tests/client/routes.test.ts`:

```ts
import { describe, expect, it } from 'vitest';

import routes from '../../client/routes.js';

describe('announcements navigation', () => {
  it('deklariert Seite und Menüeintrag', () => {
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

Erstellen Sie `packages/app-plugin-announcements/tests/client/page.test.tsx`, um Ladezustand, Darstellung, Leerzustand und Fehlerbehandlung abzudecken:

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
  it('fragt die API ab und zeigt Ankündigungen an', async () => {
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

  it('zeigt den Leerzustand an', async () => {
    await renderWithApp(<AnnouncementsPage />, {
      ...options,
      fetch: answerApi(() => ({ data: [], meta: { total: 0 } })),
    });
    expect(await screen.findByText('No announcements yet.')).toBeInTheDocument();
  });

  it('zeigt einen API-Fehler an', async () => {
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

Formatieren Sie den Code und führen Sie das vollständige Qualitäts-Gate des Plugins aus (Oxlint, Prettier, TypeScript, Vitest und Build):

```bash
pnpm --filter @nocobase/app-plugin-announcements format
pnpm --filter @nocobase/app-plugin-announcements check
```

## 6. In der Anwendung registrieren und Laufzeit sowie Build prüfen

Das Installieren einer Workspace-Abhängigkeit macht das Paket lediglich auflösbar; für das Laden zur Laufzeit ist eine explizite Registrierung in der Anwendung erforderlich. Prüfen Sie zunächst die Vorschau und wenden Sie die Registrierung dann mit `--no-install` an, da die Workspace-Abhängigkeit bereits installiert ist:

```bash
pnpm nocobase plugin register @nocobase/app-plugin-announcements --no-install --dry-run
pnpm nocobase plugin register @nocobase/app-plugin-announcements --no-install
```

Die CLI ergänzt das Plugin in `client/plugins.ts` und `server/plugins.ts` und behält bestehende Einträge bei. Starten Sie den Entwicklungsserver (neu):

```bash
pnpm dev
```

Melden Sie sich an und öffnen Sie **Announcements** in der Seitenleiste (bei Standard-Mount-Pfad `/main`):

| Prüfung | Erwartetes Ergebnis |
| --- | --- |
| `/main/announcements` | Zeigt `Welcome` und `Your first plugin is ready.` an |
| `/main/api/announcements` | Liefert `{ data, meta: { total: 1 } }` ohne Anmeldedaten |
| Sprache wechseln | Menütitel und UI-Texte wechseln, während die Serverdaten unverändert bleiben |

Prüfen Sie abschließend den vollständigen Anwendungs-Build (dieser kompiliert lokale Workspace-Plugins in der richtigen Reihenfolge und bündelt sie unter `dist/vendor/`):

```bash
pnpm build
```

## Nächste Schritte

- Vollständiges Verzeichnislayout, alle 12 `--with`-Fähigkeiten, Exporte und Abhängigkeitsregeln im Überblick: [Plugin-Struktur](plugin-structure.md)
- Datenbanktabellen, Server-Berechtigungen, eigene Konfiguration oder CLI-Befehle ergänzen: [Datenbank-Erweiterungen](../extensions/database.md), [Server-Erweiterungen](../extensions/server.md), [Client-Erweiterungen](../extensions/client.md), [Konfigurationserweiterungen](../extensions/configuration.md)
- Über mehrere Anwendungen hinweg teilen und versionieren: [Build und Veröffentlichung](../delivery/build-and-publish.md)
