---
title: Build
metaDescription: "Verstehen Sie die pnpm-build-Pipeline von NocoBase 3, die autarke dist-Struktur, die Abhängigkeitsprüfung mit dist check, plattformübergreifendes Retargeting mit dist retarget, --tar-Archive, Dockerfile-Modi (source vs. prebuilt), Build-Hooks und Vorlagen-Upgrades."
---

Dieser Leitfaden behandelt die Entwicklerseite von Produktions-Builds in NocoBase 3: die `pnpm build`-Pipeline, den Vertrag des autarken `dist/`-Artefakts, plattformübergreifendes Retargeting nativer Module, Container-Image-Builds sowie Vorlagen-Upgrades. Anleitungen zur Serverbereitstellung und Betriebs-Runbooks finden Sie unter [Überblick über das Produktions-Deployment](../../manual/operations/deployment/overview.md) und [Versions-Upgrades](../../manual/operations/upgrade.md).

## Build-Pipeline und Artefaktstruktur

Der Aufruf von `pnpm build` im Projektwurzelverzeichnis (`scripts/build.mjs` ruft `@nocobase/app-cli` `build` auf) kompiliert Client-Assets, Server-Code, CLI-Befehle, Datenbankmetadaten und Produktionsabhängigkeiten in ein autarkes Verzeichnis `dist/`, das vollständig vom Quellbaum entkoppelt ist.

### Vollständige Phasen von pnpm build und Vorabprüfungen

Ein vollständiger Build durchläuft acht festgelegte Phasen:

1. **Datenbanktreiber-Prüfung (`assertDatabaseDrivers`)**: Prüft vor der Kompilierung, ob die für die konfigurierten Dialekte erforderlichen Treiber in den Produktionsabhängigkeiten installiert sind.
2. **Build von Workspace-Paketen**: Baut interne Pakete unter `./packages/**`. Setzen Sie `NOCOBASE_SKIP_WORKSPACE_DEPENDENCY_BUILD=1`, wenn die CI diese bereits gebaut hat.
3. **Typkompilierung für Client und Tooling**: Führt `tsc` für Client- und Hilfswerkzeug-Targets aus.
4. **Vite-Client-Bundle**: Lädt `.env` und `.env.local`, wobei `process.env` Vorrang hat (**ignoriert** `.env.production`), setzt `base: env.CDN_BASE_URL?.trim() || './'` und erzeugt verschiebbare Client-Assets zusammen mit `dist/client/runtime-modules/manifest.json` und `shared/*`.
5. **Server- und CLI-Kompilierung**: Kompiliert mit `tsconfig.server.json` und schreibt Aliase über `tsc-alias` um; erzeugt den produktiven CLI-Einstiegspunkt `dist/cli/index.js` sowie `dist/cli/plugins.json`.
6. **Datenbankmetadaten und Manifeste**: Kopiert `database/<conn>/metadata/*.json` sowie Datenbankmanifeste nach `dist/database/` und generiert `dist/variables.json` sowie `dist/config-manifest.json`.
7. **Produktionsmanifest und Abhängigkeitsinstallation**: Erzeugt `dist/package.json` ausschließlich aus `dependencies` im Wurzelverzeichnis, erstellt `dist/pnpm-workspace.yaml` (`nodeLinker: hoisted`, `autoInstallPeers: false`, spiegelt `allowBuilds`, `overrides` und `patches/`) sowie eine bereinigte `dist/.npmrc` (nur `registry=`, ohne Auth-Tokens), installiert Produktionspakete, materialisiert Symlinks und entfernt `.bin`.
8. **Retargeting nativer Module, Bereinigung und Verifizierung**: Richtet native `.node`-Addons neu auf die Zielplattform aus (und hinterlegt `nocobase.buildTarget`), entfernt `.d.ts`-, Drittanbieter-`.map`- und `.md`-Dateien und führt `verify-server-deps` aus.

### Verzeichnisstruktur von dist und verschiebbare Client-Assets

```text
dist/
├── client/
│   ├── index.html                  # Relative Asset-URLs, unter jedem APP_BASE_PATH einsetzbar
│   ├── assets/                     # Vite-Ausgabe-Bundles
│   └── runtime-modules/            # manifest.json und gemeinsame Module für Laufzeiterweiterungen
├── server/
│   ├── standalone.js               # Einstiegspunkt für den eigenständigen Prozess
│   └── embedded.js                 # Eingebetteter Einstiegspunkt für den App Host
├── cli/
│   ├── index.js                    # Produktive Laufzeit-CLI (Entwicklungs-Topics ausgeschlossen)
│   └── plugins.json                # Gebündeltes Plugin-Laufzeit-CLI-Manifest
├── database/                       # Kompilierte Migrationen, Seeds und metadata/*.json
├── runners/                        # Optional: universelles CLI-Bundle, gebaut durch afterServerBuild
├── vendor/                         # Kompilierte interne Workspace-Pakete, referenziert über file:
├── node_modules/                   # Flache Produktionsabhängigkeiten mit materialisierten Symlinks
├── package.json                    # Deklariert exports (. / ./embedded / ./standalone) und nocobase-Metadaten
├── pnpm-workspace.yaml             # Isolierte Installationseinstellungen, allowBuilds, overrides und patches
├── .npmrc                          # Bereinigte Konfiguration ausschließlich mit Registry-Eintrag
├── variables.json                  # Von der Anwendung gelesene Umgebungsvariablen
└── config-manifest.json            # Deklarierte Anwendungs-Konfigurationsschema-Metadaten
```

`dist/package.json` deklariert `main: './server/embedded.js'`, `exports` (`.`, `./embedded`, `./standalone`) sowie Build-Metadaten (`nocobase.relocatable: true`, `nocobase.buildTarget`, `builtAt`, `developmentPlugins`, `pluginSources`). Da Client-Assets standardmäßig mit relativen `./`-Pfaden gebaut werden, lässt sich dasselbe `dist/`-Artefakt ohne erneuten Build unter `/`, `/main` oder jedem beliebigen Unterpfad einbinden; die HTML-Injektion zur Laufzeit schreibt die URLs dynamisch um (siehe [Deployment](deployment.md)).

## Abhängigkeitsprüfung, native Module und Paketierung

### Prüfung der Server-Abhängigkeiten und pnpm nocobase dist check

Client-Code wird von Vite in `dist/client/` gebündelt, während `dist/server/`, `dist/database/` und `dist/cli/` bloße ESM-Importe behalten, die gegen `dist/package.json` (generiert aus `dependencies` im Wurzelverzeichnis) aufgelöst werden:

- Laufzeit-Wertimporte aus `server/`, `database/` oder `cli/` müssen in den `dependencies` im Wurzelverzeichnis deklariert sein.
- Reine Client-Bibliotheken, Testwerkzeuge und Build-Tools gehören in `devDependencies`.
- Interne Pakete unter `./packages/**` müssen ein nicht leeres `check`-Skript definieren, das von `pnpm check:packages` geprüft wird.

`pnpm build` führt `verify-server-deps` automatisch aus; um ein bestehendes `dist/`-Verzeichnis ohne erneuten Build erneut zu prüfen, führen Sie aus:

```bash
pnpm nocobase dist check
```

### Plattformübergreifendes Retargeting nativer Module und dist retarget

Wenn sich Build-Host und Deployment-Host in Betriebssystem, CPU-Architektur oder Node-Hauptversion unterscheiden (etwa Build auf macOS ARM64 und Deployment auf Linux x64), müssen native `.node`-Addons exakt zur Ziel-ABI passen.

Sie können ein bereits gebautes `dist/`-Verzeichnis neu ausrichten, ohne Client- oder TypeScript-Code erneut zu kompilieren:

```bash
pnpm nocobase dist retarget --target linux-x64 --node-version 24
```

Unterstützte Hauptversionen für `--node-version` sind `20`, `22`, `24` (Standard) und `26`. **Die Übergabe von `--node-version current` löst einen Fehler aus** – verwenden Sie `--target current`, um die Architektur und Node-ABI des lokalen Hosts zu übernehmen. Beim Retargeting wird `nocobase.buildTarget` in `dist/package.json` aktualisiert.

### Bundle-Bereinigung, --tar-Archive und cli build

- **Artefaktbereinigung**: Der Build entfernt automatisch `.bin`, `.d.ts`-Deklarationen, Drittanbieter-`.map`-Dateien und `.md`-Dokumentationen innerhalb von `dist/node_modules/`.
- **Deployment-Tarball (`--tar`)**: `pnpm nocobase build --tar` archiviert `dist/`, `config.example.yml` sowie optional `Dockerfile` und `Dockerfile.dockerignore` (nicht `.dockerignore`) in `storage/exports/dist.tar.gz` und schließt `.bin`, `dist/.env*`, `dist/config.yml`, `dist/config.yaml` und `dist/storage` aus.
- **Eigenständige CLI- und Runner-Bundles (`cli build`)**: `@nocobase/app-plugin-agents/cli` baut die universelle CLI während `afterServerBuild` nach `dist/runners/` (lässt sich mit `NOCOBASE_SKIP_CLI_BUILD=1` überspringen); für plattformübergreifende eigenständige Archive führen Sie `pnpm nocobase cli build --targets ...` aus (siehe [App-CLI](cli/app-cli.md)).

## Container-Images und Plugin-Build-Hooks

### Dockerfile-Modi: source vs. prebuilt

Die Vorlagen-`Dockerfile` unterstützt zwei Modi über `ARG DIST`:

| Modus | Build-Argument | Verhalten und Anwendungsfall |
| --- | --- | --- |
| **Quellcode-Build (Standard)** | `--build-arg DIST=source` | Kompiliert nativ auf `$BUILDPLATFORM` und richtet native Module auf `$TARGETARCH` aus, wodurch langsame QEMU-Emulation vermieden wird |
| **Vorgebaute Kopie** | `--build-arg DIST=prebuilt` | Kopiert ein auf dem Host gebautes `dist/` direkt und prüft verbindlich, dass `nocobase.buildTarget` zu `linux/<arch> glibc Node <major>` passt und `nocobase.relocatable === true` gilt |

Wenn Sie `pnpm build` und `pnpm nocobase dist retarget` vorab in der CI ausführen und anschließend mit `DIST=prebuilt` bauen, entfällt die erneute Installation von `devDependencies` innerhalb von Docker.

### CDN_BASE_URL, runtime-modules und Build-Hooks

- **`CDN_BASE_URL`**: Setzen Sie `CDN_BASE_URL=https://cdn.example.com/my-app/` zur Build-Zeit, um statische Bundles über ein CDN auszuliefern; lassen Sie die Variable ungesetzt, um verschiebbare `./`-Pfade beizubehalten.
- **`runtime-modules`**: Client-Builds erzeugen `dist/client/runtime-modules/manifest.json` und gemeinsame Module, damit Laufzeiterweiterungen eine einzige React- und Framework-Laufzeitinstanz teilen.
- **Plugin-Build-Hooks**: Plugins, die in `cli/plugins.ts` registriert sind, können sich in `beforeBuild`, `afterClientBuild`, `afterServerBuild` und `afterBuild` einklinken. Siehe [CLI-Erweiterungen](../plugins/extensions/cli.md) und [Build, Registrierung und Veröffentlichung](../plugins/delivery/build-and-publish.md).

## Vorlagen-Upgrades und Kompatibilitätsprüfungen

Das Aktualisieren der Anwendungsvorlage unter Erhalt von fachlichem Code, Migrationen, Themes und Berechtigungen stützt sich auf Vorlagen-Versionsmetadaten für einen sauberen Drei-Wege-Merge, gefolgt von Eject- und Migrations-Probeläufen. Betriebliche Upgrade-Abläufe finden Sie unter [Versions-Upgrades](../../manual/operations/upgrade.md).

### Versionsmetadaten und Drei-Wege-Merge-Ablauf

Die `package.json` im Projektwurzelverzeichnis speichert `nocobase.edition`, `templatePackage`, `upstreamTemplateVersion` und `upstreamTemplateCommit` (sowie `presets` in der Enterprise-Edition). Wenn Sie kommerzielle Vorlagenpakete (Pro oder Enterprise) manuell abrufen, übergeben Sie das Flag für die kommerzielle Registry immer sowohl an `npm view` als auch an `npm pack --json`:

```bash
# Verfügbare Versionen auflisten (--@nocobase:registry für Community weglassen)
npm view @nocobase/app-template-pro versions --json \
  --@nocobase:registry=https://pkg-v3.nocobase.com/

# Basis- und Ziel-Tarball für den Drei-Wege-Merge herunterladen (--json liefert den exakten Tarball-Dateinamen)
npm pack @nocobase/app-template-pro@<target-version> --json \
  --@nocobase:registry=https://pkg-v3.nocobase.com/
```

Nach dem Zusammenführen struktureller Vorlagenänderungen (`Dockerfile`, `vitest.config.ts`, `pnpm-workspace.yaml`, `scripts/`, `client/config/` usw.) aktualisieren Sie `nocobase.edition`, `templatePackage` (bei einem Editionswechsel), `upstreamTemplateVersion` und `upstreamTemplateCommit` – und übernehmen in Enterprise zusätzlich aktualisierte `nocobase.presets` – und führen anschließend `pnpm install` aus.

### Prüfung per Eject übernommener Einheiten und Datenbank-Probeläufe

Prüfen Sie nach der Installation der aktualisierten Abhängigkeiten die Kompatibilität und führen Sie vor der Auslieferung das vollständige Qualitäts-Gate aus:

```bash
pnpm nocobase plugin eject --status          # Per Eject übernommene Seiten und API-Routen prüfen
pnpm nocobase plugin eject --check           # Abweichungen gegenüber aktualisierten Plugins erkennen
pnpm nocobase db apply --dry-run             # Ausstehende Datenbankmigrationen als Vorschau anzeigen
pnpm nocobase db repair --dry-run            # Geplante Schema-Reparaturmaßnahmen als Vorschau anzeigen
pnpm check                                   # Vollständiges Statik-, Test- und Build-Gate ausführen
```

Hinweise zur Pflege per Eject übernommener Einheiten finden Sie unter [Quellcode-Anpassung](../plugins/delivery/source-customization.md).

## Weiterführende Dokumentation

- Laufzeit-Deployment-Vertrag, Umgebungsvariablen und Multi-Instanz-Skalierung: [Deployment](deployment.md)
- Unit-, Integrations-, Vertrags- und E2E-Tests vor dem Release-Build ausführen: [Testen](testing.md)
- Ejectete Plugin-Einheiten bei Vorlagen-Upgrades prüfen und abgleichen: [Quellcode-Anpassung](../plugins/delivery/source-customization.md)
- Betriebshandbuch für Versions-Upgrades und Editionswechsel: [Handbuch › Versions-Upgrades](../../manual/operations/upgrade.md)
