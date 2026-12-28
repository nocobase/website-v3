---
title: Build und Veröffentlichung
metaDescription: "Bauen, paketieren und aktualisieren Sie lokale NocoBase-3-Portale gemeinsam mit ihrer Enterprise-Host-App, veröffentlichen Sie gemeinsam genutzte Portale in privaten npm-Registries mit strengen Identitäts-, peerDependencies- und Tarball-Verträgen und verwalten Sie Portal-Skills sowie optionale Quellcode-Anpassungen."
---

**Die meisten Portale existieren als App-lokale Workspace-Pakete, die gemeinsam mit ihrer Enterprise-Host-App gebaut, deployt und aktualisiert werden – ganz ohne Veröffentlichung auf npm.** Lokale Portale unter `packages/app-portal-<name>/` werden über `workspace:*`-Abhängigkeiten sowie explizite Client- und Server-Registrierung eingebunden; ein `pnpm build` im Stammverzeichnis der App kompiliert Workspace-Pakete in Abhängigkeitsreihenfolge und sammelt Laufzeitartefakte in `dist/vendor/`.

Wenn mehrere Enterprise-Apps dasselbe Geschäftsportal wiederverwenden und Versions-Upgrades unabhängig steuern müssen, paketieren und veröffentlichen Sie es als Scoped-Portal-Paket (etwa `@my-company/app-portal-<name>`) in einer teaminternen privaten npm-Registry. Nach der Veröffentlichung kann der Quellcode im Workspace der entwickelnden App verbleiben, während andere Enterprise-Apps veröffentlichte Versionen installieren. Zur Prüfung vor der Auslieferung siehe [Testen](testing.md).

## Lokaler Build, Paketierung und Upgrades mit der Host-App

### Prüfen, bauen und Deployment-Artefakte erzeugen

Führen Sie für ein Portal, das zu genau einer Host-App gehört, die Paketprüfungen und den vollständigen App-Build im Stammverzeichnis der Host-App aus (siehe [Build](../../app/build.md) und [Deployment](../../app/deployment.md)):

```bash
pnpm --filter @nocobase/app-portal-inventory check
pnpm build         # eigenständiges dist/-Artefakt erzeugen
pnpm build --tar   # deploybares Tarball-Archiv packen
```

Prüfen Sie, dass `dist/` des Portals dessen öffentliche Client- und Server-Exporte, `.d.ts`-Deklarationen sowie die kompilierten Migrationen, Seeds und `.manifest.json`-Prüfsummendateien unter `dist/database/` enthält, und deployen Sie die Host-App anschließend wie gewohnt.

### Upgrade-Semantik und Regeln für Datenbankmanifeste

Beachten Sie bei jedem Upgrade oder Deployment einer Host-App mit Portalen drei verbindliche Regeln:

- **Inkrementelle Migrationen laufen nur für bereits installierte Portale**: Beim App-Neustart nach einem Upgrade werden ausstehende Migrationen und Seeds ausschließlich für Portale ausgeführt, die sich bereits im Status `installed` befinden. Neu hinzugekommene Portale bleiben nicht installiert, bis ein Administrator sie installiert oder die Host-Policy-Synchronisation die Installation auslöst (siehe [Lebenszyklus und Host](../lifecycle-and-host.md)).
- **Alle Portalquellen und Migrationsdateien beibehalten**: Löschen Sie niemals Paketquellen, Migrationen oder Seeds deaktivierter oder deinstallierter Portale, da die Startvalidierung für Ausführungshistorie und SHA-256-Quellprüfsummen sie weiterhin prüft (siehe [Datenbankerweiterungen](../extensions/database.md)).
- **Niemals `nocobase-db-manifests` aus `scripts.build` entfernen**: Der generierte Befehl `"build": "tsc -p tsconfig.json && nocobase-db-manifests"` schreibt Aufgabenidentitäten und Quellprüfsummen in `.manifest.json` innerhalb von `dist/database/`. Das Entfernen macht die Prüfsummenvalidierung von Migrationen und Seeds in kompilierten Produktions-Builds unbrauchbar.

## Gemeinsam genutztes Portal paketieren und in einer privaten npm-Registry veröffentlichen

Wenn mehrere Enterprise-Apps ein Portal teilen, veröffentlichen Sie es als Scoped-Paket in einer privaten npm-Registry (die Einrichtung privater Registries und eines lokalen Verdaccio beschreibt [Build und Veröffentlichung von Plugins](../../plugins/delivery/build-and-publish.md)). Gemeinsam genutzte Portale erzwingen vier portalspezifische Paketierungsverträge.

### Vertrag für stabile Identität (`name` und `nocobase.portal.key`)

Sobald ein Portal für konsumierende Apps veröffentlicht wurde, behandeln Sie beide Identitätsfelder als unveränderlich (Validierungsregeln für Metadaten siehe [Portal-Struktur](../start/portal-structure.md)):

- **`nocobase.portal.key`**: Bestimmt den Seiteneinstieg `/portals/<key>`, den API-Präfix `/api/portals/<key>` und den camelCase-Präfix von `operationId`. Eine Änderung von `key` nach dem Release zerstört gespeicherte URL-Lesezeichen und bestehende API-Clients.
- **`package.json#name`**: Dient als Portal-ID (`PORTAL_ID`), Berechtigungsoberfläche (`portalSurface(PORTAL_ID)`), Client-i18n-Namespace sowie als Schlüssel für gespeicherte Einträge in `portalInstallations`, Rollenfreigaben und API-Schlüssel-Freigaben. Ein Umbenennen verändert die Portalidentität und lässt gespeicherte Freigaben verwaist zurück.

> [!TIP]
> Wenn ein Portal lokal als `@nocobase/app-portal-<name>` gestartet wurde, benennen Sie es **vor seiner ersten Veröffentlichung** auf den Scope Ihrer Organisation um (zum Beispiel `@my-company/app-portal-inventory`), legen Sie `nocobase.portal.key` explizit fest und aktualisieren Sie `packageName`, `client/plugins.ts` und `server/plugins.ts` des Hosts, Übersetzungs-Namespaces sowie Tests gemeinsam.

### `peerDependencies` und Abhängigkeitsgrenzen

Gemeinsam genutzte Portale laufen in der Laufzeit der konsumierenden Enterprise-App und müssen Host-Singletons teilen:

- **Vom Host geteilte Pakete und sämtliche Client-Wertimporte MÜSSEN in `peerDependencies` stehen, niemals in `dependencies`**: Dazu gehören `@nocobase/app-plugin-multi-portal`, `@nocobase/app-plugin-authorization`, `@nocobase/authorization`, `@nocobase/app-server`, `@nocobase/app-client`, `@nocobase/db`, `@nocobase/i18n`, `@nocobase/service-provider`, `react`, `react-router`, `@tanstack/react-query`, `lucide-react`, `@nocobase/app-cli` und `@oclif/core` bei vorhandenem `./cli` sowie alle zur Laufzeit importierten Geschwisterpakete `@nocobase/app-plugin-*` oder vorausgesetzten Portal-Pakete. Eine zweite installierte Kopie spaltet zur Laufzeit `ServiceToken`-Identitäten oder React-Kontexte auf.
- **Nicht-Singleton-Serverbibliotheken in `dependencies` belassen**: Behalten Sie `hono`, `zod` und portal-eigene Serverbibliotheken in `dependencies`. Deklarieren Sie das reine Host-Paket `hono-openapi` niemals in einem Abhängigkeitsfeld; importieren Sie Routen-Helfer über `@nocobase/app-server/router`.
- **Niemals unaufgelöste `workspace:`- oder `catalog:`-Protokolle ausliefern**: `pnpm pack` und `pnpm publish` lösen `workspace:^` in echte Versionsbereiche auf. Prüfen Sie die gepackte `package.json`, um sicherzustellen, dass keine `workspace:`- oder `catalog:`-Einträge verbleiben und die aufgelösten Bereiche zur Ziel-Enterprise-Release-Linie passen.
- **Unabhängig von der entwickelnden App bleiben**: Lösen Sie `#components/*`, `#hooks/*` und `#lib/*` ausschließlich über die eigenen `imports` und `publishConfig.imports` des Portals auf, statt private Host-Dateien zu importieren.

### Tarball-Inhalt, `files` und `publishConfig.exports`

| Portaltyp | `files` in `package.json` | `publishConfig.exports` |
| --- | --- | --- |
| Standardmäßig kompiliertes Portal | `dist` (plus `skills` bei mitgelieferten Skills und `templates` bei `nocobase.appConfig`); **`database/` und `CHANGELOG.md` immer ausschließen** | `./client`, `./server` (und optional `./cli`) verweisen für `types` und `import` nach `dist/` |
| Auslagerbares Portal (`nocobase.ejectable`) | `dist`, `client`, `server` (sowie `shared`, `skills`, `templates` nach Bedarf) einschließen, `dist/client/**/*.js` und `.map` ausschließen sowie **`database/` und `CHANGELOG.md` immer ausschließen** | Jeder `./client*`-Eintrag hält `types` in `dist/` und zeigt bei `import` auf die `.ts`-Quelle; `./server*` zeigt nach `dist/` |

- **Schließen Sie `database/`-Quellen immer aus Tarballs aus**, selbst bei auslagerbaren Portalen, damit konsumierende Apps kompilierte Migrationen, Seeds und `.manifest.json` stets aus `dist/database/` laden.
- Entfernen Sie vor dem Packen `private: true`, setzen Sie `version` und ergänzen Sie `"registry": "https://npm.example.com/"` innerhalb des **bestehenden** `publishConfig`-Objekts – überschreiben Sie niemals `publishConfig` und verlieren Sie dabei nicht `publishConfig.exports` oder `publishConfig.imports`.

### Pack-Prüfung, Veröffentlichung und Installation in einer anderen Enterprise-App

Nachdem Sie `.npmrc` konfiguriert und sich im Stammverzeichnis der entwickelnden App angemeldet haben, prüfen, packen, inspizieren und veröffentlichen Sie den Tarball:

```bash
pnpm --filter @my-company/app-portal-inventory check
pnpm --filter @my-company/app-portal-inventory pack --pack-destination ./artifacts
tar -tzf artifacts/my-company-app-portal-inventory-0.1.0.tgz
tar -xOf artifacts/my-company-app-portal-inventory-0.1.0.tgz package/package.json
pnpm --filter @my-company/app-portal-inventory publish --dry-run
pnpm --filter @my-company/app-portal-inventory publish
```

Bestätigen Sie, dass das Archiv keine `database/`-Quellen, keine `CHANGELOG.md`, keine Zugangsdaten und keine unaufgelösten `workspace:`- oder `catalog:`-Protokolle enthält, und halten Sie erzeugte `.tgz`-Dateien aus Git fern.

Konfigurieren Sie im Stammverzeichnis einer **anderen Enterprise-App, in der `@nocobase/app-plugin-multi-portal` bereits registriert ist**, die Scoped-`.npmrc` (und ergänzen Sie bei Bedarf `'@my-company/*'` unter `minimumReleaseAgeExclude` in `pnpm-workspace.yaml`), registrieren Sie das Paket anschließend mit dem vollständigen Paketnamen mit Scope und prüfen Sie es:

```bash
pnpm nocobase plugin register @my-company/app-portal-inventory --version 0.1.0 --dry-run
pnpm nocobase plugin register @my-company/app-portal-inventory --version 0.1.0
pnpm dev
# In einem zweiten Terminal den Produktions-Build prüfen:
pnpm build
```

> [!IMPORTANT]
> Übergeben Sie bei `plugin register`, `plugin update`, `plugin unregister` und `plugin eject` immer den **vollständigen Paketnamen mit Scope** (zum Beispiel `@my-company/app-portal-inventory`). Kurznamen werden zu `@nocobase/app-plugin-<name>` erweitert und passen niemals auf `app-portal-*`-Pakete. Prüfen Sie, dass das Portal sowohl in `client/plugins.ts` als auch in `server/plugins.ts` nach `@nocobase/app-plugin-multi-portal` registriert ist, und installieren Sie es anschließend unter **System settings › Portals** (oder über Host-Synchronisation).

Die vollständige Einrichtung einer privaten Registry (einschließlich Verdaccio) finden Sie unter [Build und Veröffentlichung von Plugins](../../plugins/delivery/build-and-publish.md); das Aktualisieren installierter Pakete mit `pnpm nocobase plugin update` beschreibt die [CLI-Referenz](../../reference/cli.md).

## Portal-Skills und optionale Quellcode-Anpassung

### Den offiziellen Multi-Portal-Entwicklungs-Skill synchronisieren

`@nocobase/app-plugin-multi-portal` liefert den offiziellen Multi-Portal-Entwicklungs-Skill (`nocobase-app-plugin-multi-portal-development`) mit. Führen Sie folgenden Befehl im Stammverzeichnis einer beliebigen Enterprise-App aus, um ihn in `.agents/skills/` und `.claude/skills/` zu synchronisieren:

```bash
pnpm nocobase skills sync --package @nocobase/app-plugin-multi-portal
```

- Lesen Sie diesen Skill zusammen mit `nocobase-app-plugin-development` als portalspezifische Ergänzung und nicht als eigenständigen Ersatz.
- Dateien unter `.agents/skills/` und `.claude/skills/` sind synchronisierte Ausgaben – **bearbeiten Sie synchronisierte Kopien niemals von Hand**; führen Sie den Sync-Befehl nach jedem Upgrade von `@nocobase/app-plugin-multi-portal` erneut aus.

### Portal-eigene Skills und Quellcode-Auslagerung für geteilte Portale (optional)

Gemeinsam über mehrere Enterprise-Apps genutzte Portale können optional zwei weitere Auslieferungsfunktionen von Plugins bereitstellen:

- **Portal-eigene Skills**: `skills sync` unterstützt `app-portal-*`-Pakete nativ. Benennen Sie Skill-Verzeichnisse mit dem Präfix `<scope>-app-portal-<name>`, etwa `skills/my-company-app-portal-inventory/SKILL.md` (oder `skills/my-company-app-portal-inventory-<suffix>/SKILL.md`), nehmen Sie `"skills"` in `package.json#files` auf und lassen Sie konsumierende Apps sie per `pnpm nocobase skills sync` synchronisieren (siehe [Plugin-Skills](../../plugins/delivery/plugin-skills.md)).
- **Optionale Quellcode-Anpassung mit `nocobase.ejectable`**: Wenn ein geteiltes Portal konsumierenden Apps erlauben soll, einzelne Portalseiten oder API-Endpunkte zu übernehmen, deklarieren Sie `nocobase.ejectable` in `package.json` und paketieren Sie `client/`- und `server/`-Quellen wie oben gezeigt (weiterhin ohne `database/`). Konsumenten lagern Einheiten unter Angabe des vollständigen Paketnamens mit Scope aus und prüfen Überschreibungen anschließend:

```bash
pnpm nocobase plugin eject @my-company/app-portal-inventory --list
pnpm nocobase plugin eject @my-company/app-portal-inventory <unit>
pnpm nocobase plugin eject --check
```

Unterscheiden Sie das Auslagern der **eigenen Einheiten eines Geschäftsportals** (`@my-company/app-portal-<name>`) vom Auslagern der Portal-Center-Seiten und Verwaltungsendpunkte des **Hosts** `@nocobase/app-plugin-multi-portal` (`pnpm nocobase plugin eject multi-portal --list`, dokumentiert unter [Lebenszyklus und Host](../lifecycle-and-host.md)). Allgemeine Auslagerungsverträge finden Sie unter [Quellcode-Anpassung](../../plugins/delivery/source-customization.md).

## Weiterführende Dokumentation

- Automatisierte Portal-Tests und Lebenszyklus-Prüflisten vor dem Release ausführen: [Testen](testing.md)
- Portal-Verzeichnisstruktur, `nocobase`-Metadaten und Abhängigkeitsregeln: [Portal-Struktur](../start/portal-structure.md)
- Wiederverwendbare Paket-Skills und optionale `nocobase.ejectable`-Einheiten pflegen: [Plugin-Skills](../../plugins/delivery/plugin-skills.md), [Quellcode-Anpassung](../../plugins/delivery/source-customization.md)
- Portal-Pakete in Multi-Tenant-Releases für Kundenauslieferung einbinden: [Handbuch › Mandanten-Apps entwickeln](../../../manual/platform/multi-tenant/tenant-app.md)
