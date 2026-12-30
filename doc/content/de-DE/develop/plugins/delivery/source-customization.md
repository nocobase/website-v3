---
title: Quellcode-Anpassung
metaDescription: "Ermöglichen Sie sichere nocobase plugin eject-Overrides für NocoBase-3-Plugin-Seiten und -APIs über das Manifest nocobase.ejectable in package.json, öffentliche page-kit- und route-kit-Exporte, Quellcode-Paketierungsregeln sowie Prüfungen mit validateEjectableManifest() und testEjectableRoutes()."
---

Sobald ein Plugin auslagerbare Einheiten (Ejectable Units) deklariert, kann eine nutzende Anwendung mit `pnpm nocobase plugin eject` den Quellcode einer einzelnen Plugin-Seite oder eines einzelnen API-Endpoints nach `client/overrides/` bzw. `server/overrides/` kopieren und nach Bedarf anpassen, ohne das gesamte Plugin zu forken. Alle übrigen Seiten, Services, Datenmodelle und künftigen Versions-Upgrades des Plugins stammen weiterhin aus dem installierten Paket.

## Funktionsweise und Kompatibilitätsverträge

Führt eine nutzende Anwendung `pnpm nocobase plugin eject <plugin> <unit>` aus, schreibt die CLI in die erste Zeile der kopierten Datei einen Herkunfts-Header (mit Upstream-Paketname, Version, Quellpfad, den ersten 12 Zeichen des SHA-256-Hashs und dem Einheitsnamen) und erzeugt `client/overrides/index.ts` oder `server/overrides/index.ts` neu:

```bash
pnpm nocobase plugin eject <plugin> --list     # Vom Plugin deklarierte auslagerbare Einheiten auflisten
pnpm nocobase plugin eject <plugin> <unit>     # Eine einzelne Seite oder einen einzelnen API-Endpoint auslagern
pnpm nocobase plugin eject --status            # Ausgelagerte Kopien und Upstream-Versionsänderungen prüfen
pnpm nocobase plugin eject --check             # Konsistenz der Override-Registrierung überprüfen
```

Damit ausgelagerter Quellcode in nutzenden Anwendungen sofort funktioniert und sich nach Plugin-Upgrades sauber zusammenführen lässt, muss ein Plugin drei Verträge einhalten:

- **Kopieren und sofort ausführen**: Jede im Manifest aufgeführte Datei besteht die Typprüfung und läuft nach dem Kopieren in den Anwendungsbaum, ohne manuelle Anpassung von Importpfaden.
- **Gemeinsame Logik in öffentlichen Exporten halten**: Halten Sie Datenabruf, Formular- und Zustandsverwaltung, Zod-Schemas, Berechtigungs-Guards und Fehlermapping in den öffentlichen Subpfad-Exporten des Plugins, damit ausgelagerte Kopien automatisch Fehlerbehebungen aus Plugin-Upgrades erhalten.
- **Öffentlicher Kompatibilitätsvertrag**: Einheitsschlüssel im Manifest, HTTP-Methoden und Pfade der Endpoints sowie öffentliche Symbole, die von Einheitsdateien importiert werden, sind Teil des öffentlichen Vertrags. Änderungen daran führen in Anwendungen, die diese Einheiten ausgelagert haben, zu Build- oder Laufzeitfehlern.

## `nocobase.ejectable` in `package.json` deklarieren

Deklarieren Sie anpassbare Seiten und API-Routen unter `nocobase.ejectable` in der `package.json` des Plugins:

- **`nocobase.ejectable.client`**: Ordnet jeden registrierten Client-Routen-`name` einem relativ zum Plugin-Stammverzeichnis angegebenen Quellpfad unter `client/` zu (`.ts`, `.tsx`, `.js` oder `.jsx`, niemals `.d.ts`). Einheitsnamen müssen gültige Bezeichner sein (Bindestriche sind auf dem Client erlaubt); mehrere zusammengehörige Routen (z. B. Erstellen- und Bearbeiten-Seiten) dürfen auf dieselbe Quelldatei verweisen.
- **`nocobase.ejectable.server`**: Ordnet die OpenAPI-`operationId` jedes Endpoints einem relativ zum Plugin-Stammverzeichnis angegebenen Quellpfad unter `server/` zu. Einheitsnamen müssen gültige JavaScript-Bezeichner sein (**keine Bindestriche**), da der generierte Server-Overrides-Index der Anwendung jede Kopie unter diesem Namen als Import-Bezeichner einbindet.
- Innerhalb desselben Plugins dürfen Einheitsnamen zwischen `client` und `server` nicht kollidieren.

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

## Autorenregeln für auslagerbaren Quellcode

`validateEjectableManifest()` analysiert die aufgeführten Dateien statisch mit einem AST-Parser, ohne Plugin-Code auszuführen oder vorab installierte Abhängigkeiten vorauszusetzen. Jede als auslagerbar deklarierte Datei muss die folgenden vier Regeln erfüllen.

### Server: genau ein Endpoint pro Datei

Jede Datei in `nocobase.ejectable.server` muss als Default-Export einen `defineApiRoutes(({ container }) => new Hono()...)`-Beitrag liefern und **genau einen einzelnen Endpoint registrieren**:

- Schreiben Sie den vollständigen Pfad unterhalb von `/api` (z. B. `/announcements` oder `/announcements/:id`).
- Binden Sie sämtliche Middleware direkt im Endpoint-Methodenaufruf (`.get()`, `.post()`, `.patch()`, `.put()`, `.delete()`) ein und platzieren Sie Authentifizierungs- und Autorisierungs-Guards zuerst (außer bei absichtlich öffentlichen Endpoints).
- **Rufen Sie niemals `.use()` auf** und registrieren Sie keine Wildcard-Routen; ein Router-weiter `.onError()`-Handler ist zulässig.
- Halten Sie `server/routes/index.ts` als geordnetes Array aus Routenbeiträgen, wobei feste Pfadsegmente (wie `/announcements/options`) vor gleichrangigen parametrisierten Pfaden (`/announcements/:id`) stehen.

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

### Client: Seiten als leichtgewichtige Kompositionen halten

Lagern Sie Datenabruf, Formular-Submit-Zustände, Validierungslogik und wiederverwendbare Bausteine in öffentlich exportierte Hooks und Komponenten aus. Die Seitendatei selbst soll ausschließlich diese Module zusammensetzen und die Seitenkomponente als Default-Export bereitstellen, während Hooks gezielte Erweiterungspunkte bieten (etwa zum Anhängen von Spalten oder Übergeben von `extraFields` / `validate`).

### Über Paketnamen importieren und `page-kit` sowie `route-kit` wiederverwenden

Sobald eine Datei in den Anwendungsbaum kopiert wird, brechen relative Pfade zu privaten Plugin-Modulen sofort:

- **Keine privaten relativen Importe**: Importieren Sie gemeinsam genutzte Fähigkeiten über die öffentlichen Subpfade des Plugins mit vollständigem Paketnamen (typischerweise `<package>/client` oder `<package>/client/page-kit` auf dem Client sowie `<package>/server/route-kit` plus `<package>/server/tokens` auf dem Server). Exportieren Sie Anfrage- und Antwortschemas als Zod-Objekte, damit Anwendungen Felder mit `.extend()` erweitern können.
- **`#`-Aliase nur auf dem Client verwenden**: Client-Seiten dürfen die gemeinsamen Anwendungsmodule `#components/*`, `#hooks/*` und `#lib/*` importieren. Server-Routendateien dürfen niemals `#`-Aliase importieren (die Validierung meldet `server-package-import`), da Anwendungen serverseitig keine `#`-Aliase bereitstellen.
- Verwendet eine Datei einen relativen Import auf eine eigene öffentliche Einstiegsdatei aus `exports`, schreibt `plugin eject` diesen beim Kopieren automatisch auf den Paketnamen um. Schreiben Sie Importe dennoch direkt über den Paketnamen, damit Plugin-Quellcode und ausgelagerte Kopien identisch bleiben.

### Übersetzungs-Namespace explizit deklarieren

Jede Seitenkomponente, die eigene übersetzte Texte rendert, muss den Plugin-Paketnamen explizit als Namespace an `useTranslation()` übergeben:

```tsx
import { useTranslation } from '@nocobase/i18n/client';

export default function AnnouncementsListPage() {
  const { t } = useTranslation('@my-company/app-plugin-announcements');
  // ...
}
```

Sobald eine Seite nach `client/overrides/` der Anwendung kopiert wurde, lässt sich ihr Standard-Namespace nicht mehr aus dem Verzeichnispfad ableiten; die explizite Übergabe stellt sicher, dass Übersetzungen korrekt geladen und von den Sprachprüfungen der Anwendung erkannt werden. Seiten, die nur Kindkomponenten zusammensetzen oder Weiterleitungen rendern, ohne eigenen Text auszugeben, benötigen keinen `useTranslation()`-Aufruf.

### Routengrenzen, die sich nicht für Eject-Overrides eignen

Geschäftsseiten und reguläre `/api`-Geschäfts-Endpoints sollten vollständig in `nocobase.ejectable` aufgenommen werden. Nur systemnahe WebSocket-Upgrade-Routen, dynamische Laufzeit-Dispatcher, native OAuth-/OIDC-Protokoll-Callbacks sowie Endpoints für statische Build-Assets sollten von `nocobase.ejectable.server` ausgeschlossen bleiben.

## Paketierungsregeln für Quellcode und `dist`

Wenn Sie ein Plugin mit deklariertem `nocobase.ejectable` paketieren und veröffentlichen, liefern Sie den Quellcode aus `client/` und `server/` neben dem kompilierten `dist/` aus, schließen jedoch **`database/`-Quellcode stets aus**:

| Feld in `package.json` | Anforderung für auslagerbare Plugins |
| --- | --- |
| `files` | `"client"`, `"server"` und `"dist"` (sowie bei Bedarf `"shared"` und `"skills"`) aufnehmen und `"!dist/client/**/*.js"` sowie `"!dist/client/**/*.js.map"` ausschließen; **`"database"` und `"CHANGELOG.md"` stets ausschließen** |
| `exports` | Quellcode-Einstiegspunkte für die Entwicklung (`./server`, `./server/route-kit`, `./client`, `./client/page-kit`, `./package.json`) |
| `publishConfig.exports` | Jeder `./client*`-Eintrag behält `./dist/client/...d.ts` für `types` und verweist bei `import` auf den `./client/...ts`-Quellcode; jeder `./server*`-Eintrag verweist bei `types` und `import` auf die kompilierte Ausgabe in `./dist/server/...` |
| `imports` und `publishConfig.imports` | `#components/*`, `#hooks/*` und `#lib/*` auf `./client/.../*.js` abbilden, damit die Modulauflösung in Workspaces und installierten Paketen identisch bleibt |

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

> **Warum `server/`-Quellcode ausgeliefert werden darf, `database/`-Quellcode aber ausgeschlossen bleiben muss**: Die Server-Laufzeit scannt `server/` nicht mehr anhand des Dateisystempfads, sodass ausgelieferter `server/`-Quellcode ausschließlich für Kopien durch `nocobase plugin eject` verwendet wird und `dist/server/` nicht überlagert. Datenbank-Migrationen und Seeds werden dagegen weiterhin über Pfade relativ zu `baseDir` geladen, sodass das veröffentlichte Paket ausschließlich kompiliertes `dist/database/` und `.manifest.json` enthalten darf.

## Automatisierte Validierung

Kombinieren Sie `validateEjectableManifest()` und `testEjectableRoutes()` in Ihren Plugin-Tests, um sowohl die statischen Manifest-Regeln als auch die Zugriffssicherheit jedes einzelnen Endpoints gegen anonyme Anfragen abzusichern:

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
  it('besteht die statische Validierung des Ejectable-Manifests', async () => {
    const problems = await validateEjectableManifest(
      path.resolve(import.meta.dirname, '../..'),
    );
    expect(problems).toEqual([]);
  });

  // Jeden auslagerbaren Endpoint einzeln einbinden und prüfen, dass anonyme Anfragen Auth nicht umgehen und Fach-Services erreichen
  testEjectableRoutes({
    units: packageMetadata.nocobase.ejectable.server,
    load: (file) => import(/* @vite-ignore */ `../../${file}`),
    mounted: plugin.routes,
    authentication: authenticationToken,
    authorization: authorizationToken,
  });
});
```

`validateEjectableManifest()` liefert folgende strukturierte Fehlercodes:

| Fehlercode | Bedeutung |
| --- | --- |
| `manifest-missing` / `manifest-invalid` | Fehlendes `nocobase.ejectable`, ungültige Seiten-/Server-Gruppe, ungültiger oder seitenübergreifend doppelter Einheitsname oder Dateipfad außerhalb der Grenzen |
| `file-missing` / `file-unreadable` | Eine aufgeführte Datei existiert nicht oder enthält einen Syntaxfehler |
| `relative-import` | Eine Datei enthält einen relativen Import, der kein öffentlicher Einstiegspunkt ist |
| `server-package-import` | Eine auslagerbare Server-Datei importiert einen `#`-Alias |
| `server-use` | Eine auslagerbare Server-Datei ruft `.use()` auf, statt Middleware direkt am einzelnen Endpoint einzubinden |

## Weiterführende Dokumentation

- Anwendungsseitiges Ejecten und Override-Regeln: [Routen](../../app/server/routes.md), [Seiten und Menüs](../../app/client/pages-and-menus.md), [CLI-Referenz](../../reference/cli.md)
- Plugin-Tests und Veröffentlichung: [Testen](testing.md), [Build und Veröffentlichung](build-and-publish.md)
