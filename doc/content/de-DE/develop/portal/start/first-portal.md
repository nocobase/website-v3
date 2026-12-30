---
title: Ihr erstes Portal entwickeln
metaDescription: "Entwickeln Sie ein Inventory-Portal Schritt für Schritt in einer bestehenden NocoBase-3-Enterprise-App: Grundgerüst mit @nocobase/create-portal erstellen, Geschäftsressource auf der Portal-Surface deklarieren, geschützte API-Route und TanStack-Query-Seite hinzufügen, installieren, berechtigen und Prüfungen ausführen."
---

In dieser Schritt-für-Schritt-Anleitung erstellen Sie ein `inventory`-Portal von Grund auf in einer bestehenden NocoBase-3-Enterprise-App. Sie erzeugen das Portal-Grundgerüst, deklarieren eine Geschäftsressource auf dessen Berechtigungsoberfläche, ergänzen eine geschützte API-Route, binden eine Materials-Seite mit TanStack Query sowie Übersetzungen ein und prüfen anschließend Installation, Berechtigungen und statische Checks.

Damit die Portal-Verträge im Fokus bleiben, liefert die API zunächst statische Beispielmaterialien zurück. Sobald Sie Datensätze dauerhaft in einer Datenbank-Collection speichern möchten, fahren Sie mit [Datenbankerweiterungen](../extensions/database.md) fort.

## 1. Voraussetzungen prüfen und das Portal-Grundgerüst erstellen

Stellen Sie sicher, dass Ihr Zielprojekt eine installierte NocoBase-3-Enterprise-App ist, in der `@nocobase/app-plugin-multi-portal` in den `dependencies` der Root-`package.json` deklariert und sowohl in `client/plugins.ts` als auch in `server/plugins.ts` registriert ist. Falls Sie noch keine Enterprise-App eingerichtet haben, beginnen Sie mit [Anwendung erstellen und starten](../../../manual/start/create-and-start.md) und dem [Multi-Portal-Leitfaden](../../../manual/platform/multi-portal.md).

**Führen Sie alle folgenden Befehle im Stammverzeichnis der App aus; alle Dateipfade sind relativ zum App-Stammverzeichnis angegeben.** Prüfen Sie Manifest, generierte Dateien und Änderungen im Stammverzeichnis zuerst mit `--dry-run --json` und führen Sie den Befehl anschließend ohne `--dry-run` aus, um das Portal anzulegen:

```bash
# Plan ohne Schreibzugriffe auf die Festplatte in der Vorschau prüfen
pnpm create @nocobase/portal@beta inventory \
  --title 'en-US=Inventory' --title 'zh-CN=库存管理' \
  --description 'en-US=Manage materials and stock.' \
  --description 'zh-CN=管理物料与库存。' \
  --icon Warehouse --tone 1 \
  --dry-run --json

# Dateien erzeugen, Abhängigkeiten installieren sowie Client- und Server-Einstiegspunkte registrieren
pnpm create @nocobase/portal@beta inventory \
  --title 'en-US=Inventory' --title 'zh-CN=库存管理' \
  --description 'en-US=Manage materials and stock.' \
  --description 'zh-CN=管理物料与库存。' \
  --icon Warehouse --tone 1
```

Standardmäßig führt `@nocobase/create-portal` fünf Schritte automatisch aus:

- Erstellt `packages/app-portal-inventory/` (`@nocobase/app-portal-inventory`) aus der Vorlage `minimal`, einschließlich einer Overview-Startseite (`client/pages/overview.tsx`), einer funktionierenden Beispielroute (`GET /api/portals/inventory/summary`) und des einmaligen Installations-Seeds `database/main/seeds/portal_inventory_installation.ts` (ruft `seedPortalInstallation(context, manifest, false)` auf, sodass das Portal im nicht installierten Zustand startet).
- Fügt `packages/*` zu `pnpm-workspace.yaml` und `"@nocobase/app-portal-inventory": "workspace:*"` zur Root-`package.json` der App hinzu.
- Führt `pnpm install` im Stammverzeichnis der App aus.
- Führt `pnpm nocobase plugin register @nocobase/app-portal-inventory --no-install --json` aus und hängt `./client` an `client/plugins.ts` sowie `./server` an `server/plugins.ts` an (jeweils nach `@nocobase/app-plugin-multi-portal`).
- Formatiert das generierte Paket mit `pnpm --filter @nocobase/app-portal-inventory format`.

Übergeben Sie `--no-install`, wenn Sie nur die Quelldateien erzeugen und die ausgegebenen Befehle `pnpm install`, `plugin register` sowie `check` selbst ausführen möchten. Alle Generator-Flags finden Sie in der [CLI-Referenz](../../reference/cli.md).

## 2. Geschäftsressource auf der Portal-Surface deklarieren

Bearbeiten Sie `packages/app-portal-inventory/server/access.ts`, um die generierten Konstanten `PORTAL_ID` und `OVERVIEW` beizubehalten und um `MATERIALS_RESOURCE` sowie `MATERIALS` zu ergänzen:

```ts
import { actionAccess, type AccessCheck } from '@nocobase/authorization/core';
import { portalFromPackage } from '@nocobase/app-plugin-multi-portal/shared';
import manifest from '../package.json' with { type: 'json' };

export const PORTAL_ID: string = portalFromPackage(manifest).id;

export const OVERVIEW_RESOURCE = 'inventory.overview';
export const OVERVIEW: { readonly view: AccessCheck<'resource'> } = {
  view: actionAccess(OVERVIEW_RESOURCE, 'view'),
};

export const MATERIALS_RESOURCE = 'inventory.materials';
export const MATERIALS: { readonly view: AccessCheck<'resource'> } = {
  view: actionAccess(MATERIALS_RESOURCE, 'view'),
};
```

Aktualisieren Sie als Nächstes `packages/app-portal-inventory/server/providers/portal-provider.ts`, um `MATERIALS_RESOURCE` innerhalb von `boot()` auf `portalSurface(PORTAL_ID)` zu definieren:

```ts
import { ServiceProvider } from '@nocobase/service-provider';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { authorizationToken } from '@nocobase/app-plugin-authorization/server';
import { portalCenterServiceToken } from '@nocobase/app-plugin-multi-portal/server';
import {
  portalFromPackage,
  portalSurface,
} from '@nocobase/app-plugin-multi-portal/shared';
import manifest from '../../package.json' with { type: 'json' };
import { MATERIALS_RESOURCE, OVERVIEW_RESOURCE, PORTAL_ID } from '../access.js';

export class PortalProvider extends ServiceProvider<AppPluginApplication> {
  public readonly name: string = '@nocobase/app-portal-inventory';

  public override register(): void {
    this.app.container
      .resolve(portalCenterServiceToken)
      .register({ ...portalFromPackage(manifest), defaultInstalled: false });
  }

  public override async boot(): Promise<void> {
    const authz = this.app.container.resolve(authorizationToken);
    const surface = portalSurface(PORTAL_ID);

    authz.resources.define({
      id: OVERVIEW_RESOURCE,
      surface,
      title: 'Overview',
      description: 'The portal summary.',
      actions: { view: { title: 'View' } },
    });

    authz.resources.define({
      id: MATERIALS_RESOURCE,
      surface,
      title: 'Materials',
      usedOn: [`portal:${PORTAL_ID}/materials`],
      actions: { view: { title: 'View' } },
    });
  }
}
```

- Der Aufruf `register({ ...portalFromPackage(manifest), defaultInstalled: false })` am `portalCenterServiceToken` in `register()` registriert automatisch die Berechtigungsoberfläche `portalSurface(PORTAL_ID)` (`portal:@nocobase/app-portal-inventory`).
- Jede auf dieser Oberfläche definierte Aktion prüft automatisch, ob das Portal berechtigt (entitled), installiert und aktiviert ist und ob der Aufrufer den Portal-Hauptschalter `portalAccess(PORTAL_ID)` besitzt – einheitlich für interaktive Benutzer, API-Schlüssel und Agenten.
- `usedOn` verknüpft die Ressource mit der qualifizierten Seiten-ID `` `portal:${PORTAL_ID}/materials` ``, sodass der Tab **Portals** im Rolleneditor fehlende Lese-Berechtigungen hervorhebt, wenn eine Rolle die Seite ohne passende Aktion öffnen darf.

## 3. Geschützte Fach-API-Route hinzufügen

Aktualisieren Sie `packages/app-portal-inventory/server/routes.ts`, um `GET /materials` innerhalb von `definePortalApiRoutes` zu ergänzen (erreichbar unter `/api/portals/inventory/materials`):

```ts
import {
  apiErrorResponses,
  dataResponse,
  describeRoute,
  listResponse,
  type AppApiRouteContribution,
} from '@nocobase/app-server/router';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { authorizationToken } from '@nocobase/app-plugin-authorization/server';
import {
  definePortalApiRoutes,
  type PortalApiEnv,
} from '@nocobase/app-plugin-multi-portal/server/http';
import { Hono } from 'hono';
import { z } from 'zod';
import manifest from '../package.json' with { type: 'json' };
import {
  MATERIALS,
  MATERIALS_RESOURCE,
  OVERVIEW,
  OVERVIEW_RESOURCE,
} from './access.js';

const summarySchema = z.object({
  portal: z.string().meta({ description: 'Die Portal-ID.' }),
});

const materialSchema = z.object({
  id: z.string().meta({ description: 'Material-ID.' }),
  sku: z.string().meta({ description: 'Artikelnummer (SKU).' }),
  name: z.string().meta({ description: 'Materialname.' }),
  quantity: z.number().int().meta({ description: 'Lagerbestand.' }),
});

const sampleMaterials = [
  { id: 'mat-1', sku: 'SKU-1001', name: 'Aluminum Plate', quantity: 120 },
  { id: 'mat-2', sku: 'SKU-1002', name: 'Steel Bolt M8', quantity: 540 },
] as const;

const routes: AppApiRouteContribution<AppPluginApplication> =
  definePortalApiRoutes({
    manifest,
    createRouter: ({ container }) => {
      const authz = container.resolve(authorizationToken);
      return new Hono<PortalApiEnv>()
        .get(
          '/summary',
          authz.guard(OVERVIEW.view),
          describeRoute({
            tags: ['Inventory'],
            operationId: 'inventoryGetSummary',
            summary: 'Portal-Zusammenfassung abrufen',
            description: `Erfordert die Aktion view für ${OVERVIEW_RESOURCE}.`,
            responses: {
              200: dataResponse(summarySchema),
              ...apiErrorResponses,
            },
          }),
          (c) => c.json({ data: { portal: c.var.portal.id } }),
        )
        .get(
          '/materials',
          authz.guard(MATERIALS.view),
          describeRoute({
            tags: ['Inventory'],
            operationId: 'inventoryListMaterials',
            summary: 'Materialien auflisten',
            description: `Erfordert die Aktion view für ${MATERIALS_RESOURCE}.`,
            responses: {
              200: listResponse(materialSchema),
              ...apiErrorResponses,
            },
          }),
          (c) =>
            c.json({
              data: sampleMaterials,
              meta: { total: sampleMaterials.length },
            }),
        );
    },
  });

export default routes;
```

- Geben Sie Pfade relativ zu `/api/portals/inventory` an (`/materials`, niemals `/inventory/materials` oder `/api/...`).
- Vor der Weiterleitung erzwingt der Multi-Portal-Dispatcher die Authentifizierung (`401`), den Installationsstatus (`404`), den Aktivierungsstatus, die Host-Berechtigung (Entitlement) und den Portal-Hauptschalter (`403`) und stellt den Deskriptor des aktuellen Portals in `c.var.portal` bereit.
- Jeder Fach-Endpunkt schützt seine eigene Geschäftsaktion dennoch mit `authz.guard(...)`, anstatt eine Seitenfreigabe zu prüfen. Beim Lesen aus einer Datenbank-Collection wenden Sie Datensatzrichtlinien über `const policy = await c.var.authz.policy(MATERIALS.view)` und `repository.withPolicy(policy)` an.
- Beim Start wird geprüft, ob jede `operationId` mit dem Portal-Schlüssel in camelCase gefolgt von einem großgeschriebenen Verb beginnt (`inventoryListMaterials`).

## 4. Materials-Seite, Route und Übersetzungen hinzufügen

Die Liste auf dieser Seite verwendet `DataTable`; diese Komponente verlangt die Portal-Prüfung für Datensatzlisten. Ein Portal importiert Komponenten nur aus dem eigenen Paket. Kopieren Sie deshalb `DataTable` und die davon benötigten Komponenten aus der App:

```bash
mkdir -p packages/app-portal-inventory/client/components/ui
cp -R client/components/data-table packages/app-portal-inventory/client/components/
cp client/components/{brand-loading-mark.tsx,brand-mark-geometry.ts,list-feedback.tsx,loading.tsx,pending-button.tsx} \
  packages/app-portal-inventory/client/components/
cp client/components/ui/{alert,button,drawer,dropdown-menu,empty,input-group,input,popover,select,table,textarea}.tsx \
  packages/app-portal-inventory/client/components/ui/
```

Die kopierten Komponenten sind shadcn/ui-Quelldateien: Sie exportieren Varianten zusammen mit Komponenten und geben Rückgabetypen nicht explizit an. Lassen Sie beides im Portal-Paket zu. Ersetzen Sie `packages/app-portal-inventory/oxlint.config.ts` durch den folgenden Inhalt, der dieselben Ausnahmen wie in der App anwendet:

```ts
import {
  createClientLibraryConfig,
  createShadcnRegistryConfig,
} from '@nocobase/dev-config/oxlint';

export default createClientLibraryConfig({
  overrides: createShadcnRegistryConfig(),
});
```

Ergänzen Sie anschließend `isolatedDeclarations` unter `compilerOptions` in `packages/app-portal-inventory/tsconfig.json` und behalten Sie die übrigen Optionen bei:

```json
{
  "compilerOptions": {
    "isolatedDeclarations": false
  }
}
```

Deklarieren Sie nun die Client-Pakete, die die Seite und diese Komponenten importieren. Tragen Sie in `packages/app-portal-inventory/package.json` unter `peerDependencies` die Pakete `@base-ui/react`, `@tanstack/react-query`, `@tanstack/react-table`, `class-variance-authority`, `cn`, `lucide-react`, `react` und `react-router` ein und übernehmen Sie die Versionsbereiche aus der `package.json` im App-Stammverzeichnis. Führen Sie danach dort `pnpm install` aus.

Erstellen Sie `packages/app-portal-inventory/client/pages/materials.tsx` mit `usePortalApi()` und `api.portalQueryKey('materials')` in Verbindung mit TanStack Query:

```tsx
import type { ReactElement } from 'react';
import type { ColumnDef } from '@tanstack/react-table';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from '@nocobase/i18n/client';
import {
  usePortal,
  usePortalApi,
} from '@nocobase/app-plugin-multi-portal/client/layout';
import { PortalPage } from '@nocobase/app-plugin-multi-portal/client/page';
import { DataTable } from '#components/data-table/data-table';

interface Material {
  readonly id: string;
  readonly sku: string;
  readonly name: string;
  readonly quantity: number;
}

export default function MaterialsPage(): ReactElement | null {
  const { t } = useTranslation('@nocobase/app-portal-inventory');
  const portal = usePortal()?.portal;
  const api = usePortalApi();

  const { data, isPending, isError } = useQuery({
    queryKey: api.portalQueryKey('materials'),
    queryFn: ({ signal }) =>
      api.request<{ data: Material[]; meta: { total: number } }>({
        path: 'materials',
        signal,
      }),
  });

  if (!portal) return null;

  const columns: ColumnDef<Material>[] = [
    { accessorKey: 'name', header: t('name') },
    { accessorKey: 'sku', header: t('sku') },
    {
      accessorKey: 'quantity',
      header: t('quantity'),
      cell: ({ row }) => (
        <span className='tabular-nums'>{row.original.quantity}</span>
      ),
    },
  ];

  return (
    <PortalPage portal={portal} title={t('materials')}>
      {isPending ? (
        <p role='status' className='text-sm text-muted-foreground'>
          {t('loading')}
        </p>
      ) : isError ? (
        <p role='alert' className='text-sm text-destructive'>
          {t('loadFailed')}
        </p>
      ) : (
        <DataTable
          columns={columns}
          data={data.data}
          getRowId={(item) => item.id}
          pagination={false}
        />
      )}
    </PortalPage>
  );
}
```

Registrieren Sie die neue Route in `packages/app-portal-inventory/client/routes.ts` mit `definePortalRoutes` und `pageAccess('materials')`:

```ts
import type { AppClientRouteContribution } from '@nocobase/app-client/plugins';
import { ChartNoAxesCombined, Package } from 'lucide-react';
import {
  definePortalRoutes,
  pageAccess,
} from '@nocobase/app-plugin-multi-portal/client/routes';
import manifest from '../package.json' with { type: 'json' };

const routes: AppClientRouteContribution = definePortalRoutes({
  manifest,
  layout: () => import('./layout.js'),
  routes: [
    {
      name: 'overview',
      path: '',
      authz: pageAccess('overview'),
      navigation: { title: 'overview', icon: ChartNoAxesCombined },
      breadcrumb: { title: 'overview' },
      componentLoader: () => import('./pages/overview.js'),
    },
    {
      name: 'materials',
      path: 'materials',
      authz: pageAccess('materials'),
      navigation: { title: 'materials', icon: Package },
      breadcrumb: { title: 'materials' },
      componentLoader: () => import('./pages/materials.js'),
    },
  ],
});

export default routes;
```

Aktualisieren Sie `packages/app-portal-inventory/client/locales/index.ts`, um die Übersetzungen für Seitentitel, Ladezustände und Spaltenüberschriften hinzuzufügen und dabei alle 12 unterstützten Sprachschlüssel für `locales check` registriert zu halten (ergänzen Sie die übrigen Sprachen vor dem Produktiv-Release):

```ts
import type { LocaleLoaders } from '@nocobase/i18n';

const supportedLocales = [
  'en-US',
  'zh-CN',
  'zh-TW',
  'ja-JP',
  'de-DE',
  'es-ES',
  'fr-FR',
  'pt-BR',
  'vi-VN',
  'id-ID',
  'ko-KR',
  'ru-RU',
] as const;

const messages: Record<string, Record<string, string>> = {
  'en-US': {
    overview: 'Overview',
    addPages:
      'Add each page of this portal in client/routes.ts, starting from the matching page of the UI reference.',
    materials: 'Materials',
    loading: 'Loading materials…',
    loadFailed: 'Could not load materials. Please try again.',
    name: 'Name',
    sku: 'SKU',
    quantity: 'Quantity',
  },
  'de-DE': {
    overview: 'Übersicht',
    addPages:
      'Fügen Sie jede Seite dieses Portals in client/routes.ts hinzu und orientieren Sie sich dabei an der passenden Seite der UI-Referenz.',
    materials: 'Materialien',
    loading: 'Materialien werden geladen…',
    loadFailed:
      'Materialien konnten nicht geladen werden. Bitte versuchen Sie es erneut.',
    name: 'Name',
    sku: 'SKU',
    quantity: 'Bestand',
  },
  'zh-CN': {
    overview: '概览',
    addPages:
      '在 client/routes.ts 中为门户添加页面，每个页面从 UI 参考中对应类型的页面开始。',
    materials: '物料清单',
    loading: '正在加载物料…',
    loadFailed: '物料加载失败，请重试。',
    name: '名称',
    sku: 'SKU',
    quantity: '库存数量',
  },
  'ja-JP': {
    overview: '概要',
    addPages:
      'client/routes.ts でポータルのページを追加します。各ページは、UI リファレンスにある同種のページをもとに作成します。',
    materials: '資材一覧',
    loading: '資材を読み込み中…',
    loadFailed: '資材を読み込めませんでした。再試行してください。',
    name: '名称',
    sku: 'SKU',
    quantity: '在庫数',
  },
};

const locales: LocaleLoaders = Object.fromEntries(
  supportedLocales.map((locale) => [
    locale,
    async () => ({ default: messages[locale] ?? messages['en-US'] }),
  ]),
);

export default locales;
```

## 5. Installieren, berechtigen und prüfen

Wenden Sie ausstehende Datenbankaufgaben an (damit `portal_inventory_installation` den anfänglichen nicht installierten Zustand des neuen Portals einträgt) und starten Sie den Entwicklungsserver neu:

```bash
pnpm nocobase db apply
pnpm dev
```

Prüfen Sie das Portal anschließend im Browser:

1. **Portal installieren**: Melden Sie sich als Administrator an, öffnen Sie **System settings › Portals**, suchen Sie **Inventory** (neue Portale starten nicht installiert) und klicken Sie im Aktionsmenü auf **Install**.
2. **Rollenberechtigungen vergeben**: Öffnen Sie **System settings › Roles & permissions**, wählen Sie eine Rolle, öffnen Sie den Tab **Portals** und wählen Sie **Inventory**:
   - Aktivieren Sie den **Portal-Hauptschalter**;
   - Aktivieren Sie unter **Page access** die Seiten **Overview** und **Materials** (oder schalten Sie **All pages** ein);
   - Aktivieren Sie unter **Business operations** die Aktion **Materials › View** (sowie **Overview › View**, falls `/summary` aufgerufen wird).
3. **Portal öffnen**: Öffnen Sie **Inventory** über **My portals** oder navigieren Sie direkt zu `/portals/inventory`, wechseln Sie in der Portal-Seitenleiste zu **Materials** und prüfen Sie, dass die Liste über `GET /api/portals/inventory/materials` geladen wird.

Führen Sie abschließend die Paketprüfung des Portals, die statische Berechtigungsprüfung und die vollständige OpenAPI-Prüfung im Stammverzeichnis der App aus (`--all` schließt Plugin- und Portal-Routen in die OpenAPI-Prüfung ein):

```bash
pnpm --filter @nocobase/app-portal-inventory check
pnpm nocobase authorization check
pnpm nocobase openapi check --all
```

Wenn alle drei Prüfungen erfolgreich durchlaufen, sind Linting, UI-Komponentenregeln, Formatierung, TypeScript-Deklarationen, Build-Ausgaben, Seiten- und Ressourcen-Berechtigungsbindungen sowie OpenAPI-Deklarationen vollständig valide.

## Nächste Schritte

- Prüfen Sie das vollständige Verzeichnislayout, die `package.json`-Metadatenregeln und die Abhängigkeitsgrenzen: [Portal-Struktur](portal-structure.md)
- Passen Sie Portal-Layouts, Navigation und Client-Aufrufe über `usePortalApi()` an: [Client-Erweiterungen](../extensions/client.md)
- Lernen Sie Portal-API-Konventionen, Fehlerdomänen und Server-Services kennen: [Server-Erweiterungen](../extensions/server.md)
- Beherrschen Sie den Portal-Hauptschalter, Datensatzrichtlinien und API-Schlüssel-Grenzen: [Berechtigungen und Grenzen](../permissions-and-isolation.md)
