---
title: Build und Veröffentlichung
metaDescription: "Bauen und liefern Sie lokale NocoBase-3-Plugins gemeinsam mit Ihrer Anwendung aus, beachten Sie die Paketierungsregeln für peerDependencies, Tarballs und nocobase.ejectable und veröffentlichen Sie gemeinsam genutzte Plugins in einer privaten Team-npm-Registry."
---

**Ein lokales Plugin kann dauerhaft innerhalb seiner Anwendung gebaut und ausgeliefert werden, ohne jemals auf npm veröffentlicht zu werden.** Lokale Plugins unter `packages/` sind über `workspace:*`-Abhängigkeiten und explizite Laufzeitregistrierung an die Anwendung gebunden; führen Sie `pnpm build` im Stammverzeichnis der Anwendung aus, kompiliert die Build-Pipeline Workspace-Plugins in Abhängigkeitsreihenfolge und sammelt die Laufzeitartefakte unter `dist/vendor/`.

Veröffentlichen Sie ein Plugin in einer privaten Team-Registry oder einer öffentlichen npm-Registry, sobald mehrere Anwendungen oder Teams es teilen und Versionen sowie Upgrade-Zyklen unabhängig verwalten müssen. Nach der Veröffentlichung kann der Quellcode für die laufende Pflege über `workspace:*` im ursprünglichen App-Workspace verbleiben, während andere Anwendungen die veröffentlichte Version installieren.

> Beachten Sie die Abgrenzung zu bearbeitbarem UI-Quellcode: Plugins verteilen Laufzeit-Services, APIs und fortlaufend gepflegte Komponenten; UI-Quellcode, der direkt in eine Anwendung kopiert und dort angepasst werden soll, gehört in die UI Library (verteilt per `shadcn add`), nicht in ein plugin-eigenes `registry/`-Verzeichnis. Siehe [Client-Erweiterungen](../extensions/client.md).

## Lokaler Build und Auslieferung im Anwendungs-Bundle

Führen Sie für ein lokales Plugin, das nur der aktuellen Anwendung dient, den Plugin-Check und den vollständigen Anwendungs-Build im Stammverzeichnis der Anwendung aus:

```bash
pnpm --filter @my-company/app-plugin-announcements check
pnpm build
```

Prüfen Sie, dass das `dist/`-Verzeichnis des Plugins die erwarteten öffentlichen Exporte, `.d.ts`-Typdeklarationen, kompilierten Migrationen und Seeds sowie `.manifest.json` enthält. Verifizieren Sie die Kernabläufe in der laufenden Anwendung und deployen Sie anschließend wie gewohnt (siehe [Build](../../app/build.md) und [Deployment](../../app/deployment.md)).

## Paketierungsregeln vor der Veröffentlichung

Erfüllen Sie vor jeder Veröffentlichung eines Plugins in einer npm-Registry (öffentlich oder team-intern) die folgenden drei Paketierungsverträge.

### `peerDependencies` und Abhängigkeitsgrenzen

- **Identitätssensible Pakete und sämtliche Client-Wertimporte gehören in `peerDependencies`, niemals in `dependencies`**: Dazu zählen `@nocobase/service-provider`, `@nocobase/db`, `@nocobase/app-server`, `@nocobase/audit`, `@nocobase/app-client`, `@nocobase/app-cli`, `@nocobase/i18n`, `@tanstack/react-query`, `@nocobase/queue`, `@nocobase/message-broker`, `@nocobase/jobs`, `@nocobase/lifecycle`, `@nocobase/concurrency`, `react`, Client-Hilfsbibliotheken sowie benachbarte `@nocobase/app-plugin-*`-Plugins. Zwei installierte Kopien spalten zur Laufzeit die `ServiceToken`-Identität oder den React-Context auf.
- **Keine Host-exklusiven Pakete deklarieren**: Deklarieren Sie `hono-openapi` in keinem Abhängigkeitsfeld; importieren Sie `describeRoute`, `apiValidator` und Antwort-Hilfsfunktionen immer aus `@nocobase/app-server/router`.
- **Saubere Auflösung von `workspace:` sicherstellen**: `pnpm pack` und `pnpm publish` lösen `workspace:^` in den tatsächlichen Versionsbereich des Workspace-Pakets auf; prüfen Sie die gepackte `package.json`, um sicherzustellen, dass keine `workspace:`- oder `catalog:`-Protokolle zurückbleiben und dass ein stabiles Release nicht versehentlich von einer `-beta.*`-Laufzeit abhängt.

### Tarball-Inhalt und Paketierungsregeln für `nocobase.ejectable`

| Plugin-Typ | `files` in `package.json` | `publishConfig.exports` |
| --- | --- | --- |
| Standard-kompiliertes Plugin | `dist` (plus `skills`, falls Skills mitgeliefert werden); `server/`, `database/` und `CHANGELOG.md` ausschließen | `types` und `import` für `./client`, `./server` und `./cli` zeigen durchgängig auf `dist/` |
| Auslagerbares Plugin (`nocobase.ejectable`) | `dist`, `client`, `server` (sowie bei Bedarf `shared` und `skills`) aufnehmen, `dist/client/**/*.js` und `.map` ausschließen und **`database/` sowie `CHANGELOG.md` stets ausschließen** | Jeder `./client*`-Eintrag behält `types` unter `dist/` und verweist bei `import` auf `.ts`-Quellcode; `./server*` zeigt weiterhin auf kompilierte Artefakte in `dist/` |

- Nehmen Sie `server/`-Quellcode nur dann ins Paket auf, wenn `nocobase.ejectable` deklariert ist, damit `nocobase plugin eject` ihn kopieren kann; die Laufzeit scannt das Verzeichnis `server/` nicht automatisch, sodass es `dist/server/` nicht überlagert.
- **`database/`-Quellcode muss im Tarball stets ausgeschlossen bleiben**, damit nutzende Anwendungen kompilierte Migrationen, Seeds und `.manifest.json` ausschließlich aus `dist/database/` laden. Siehe [Quellcode-Anpassung](source-customization.md).

## In einer privaten Team-npm-Registry veröffentlichen

Anhand des Ankündigungs-Plugins aus [Ihr erstes Plugin schreiben](../start/first-plugin.md) zeigen die folgenden Schritte, wie Sie es als `@my-company/app-plugin-announcements@0.1.0` in einer privaten Team-Registry (etwa Verdaccio, GitHub Packages oder Nexus) veröffentlichen und die Installation in einer anderen Anwendung prüfen.

### 1. Registry konfigurieren und anmelden

Hängen Sie die Scoped-Registry-URL Ihrer Organisation an `.npmrc` im Stammverzeichnis der Anwendung an, die das Plugin pflegt (behalten Sie bestehende `@nocobase`-Einstellungen bei; falls Ihr Team noch keine private Registry betreibt, können Sie mit [Verdaccio](https://www.verdaccio.org/docs/docker/) eine temporäre lokale Registry starten):

```ini
@my-company:registry=https://npm.example.com/
```

Melden Sie sich mit einem Konto mit Veröffentlichungsrechten an (injizieren Sie Zugangsdaten in CI über geschützte Secrets; committen Sie niemals Tokens in Repository-Quelldateien oder `.npmrc`):

```bash
npm login --registry https://npm.example.com/
npm whoami --registry https://npm.example.com/
```

### 2. Plugin-Manifest und Paketnamen vorbereiten

Behalten Sie das Verzeichnis `packages/app-plugin-announcements/` bei und achten Sie vor der Veröffentlichung auf ein konsistentes Manifest:

| Ort | Anpassung |
| --- | --- |
| Plugin-`package.json` | Bestätigen, dass `name` auf `@my-company/app-plugin-announcements` steht, Release-`version` setzen und `private: true` entfernen |
| `publishConfig` | `"registry": "https://npm.example.com/"` im **bestehenden** `publishConfig`-Objekt ergänzen; niemals `publishConfig.exports` oder `publishConfig.imports` überschreiben |
| Client- / Server-Deklarationen | `packageName`, Übersetzungs-Namespaces, Tests und Paketnamen-Referenzen in `skills/` aktualisieren |
| Dateien der Host-Anwendung | Nach einer Umbenennung des Pakets die Root-`package.json` (`workspace:*` beibehalten) sowie die Importpfade in `plugins.ts` jeder Fläche aktualisieren und anschließend `pnpm install` ausführen |

> Wenn Sie ein neues Plugin gezielt zum Teilen erstellen, übergeben Sie den vollständigen Paketnamen direkt an `pnpm create @nocobase/plugin@beta @my-company/app-plugin-announcements ...`, um eine spätere Umbenennung zu vermeiden. Hängt das Plugin von weiteren Workspace-Paketen ab, veröffentlichen Sie diese Abhängigkeiten zuerst.

### 3. Prüfen und Tarball inspizieren

Führen Sie die vollständige Prüfung im Stammverzeichnis der Anwendung aus und packen Sie das Archiv, um den tatsächlichen Inhalt zu kontrollieren:

```bash
pnpm --filter @my-company/app-plugin-announcements check
pnpm --filter @my-company/app-plugin-announcements pack --pack-destination ./artifacts
tar -tzf artifacts/my-company-app-plugin-announcements-0.1.0.tgz
tar -xOf artifacts/my-company-app-plugin-announcements-0.1.0.tgz package/package.json
```

Prüfliste:

- Öffentliche Einstiegspunkte wie `./client`, `./server` und `./cli` zeigen auf Dateien, die im Archiv tatsächlich vorhanden sind.
- Das Archiv enthält keinen `database/`-Quellcode (nur kompiliertes `dist/database/` und `.manifest.json`) sowie keine Anwendungskonfigurationen, Secrets oder `CHANGELOG.md`.
- Die gepackte `package.json` enthält keine unaufgelösten `workspace:`- oder `catalog:`-Protokolle; committen Sie `.tgz`-Archive niemals in Git.

### 4. Veröffentlichen und Installation in einer anderen Anwendung prüfen

Prüfen Sie vor der Veröffentlichung zunächst mit einem Dry-Run:

```bash
pnpm --filter @my-company/app-plugin-announcements publish --dry-run
pnpm --filter @my-company/app-plugin-announcements publish
npm view @my-company/app-plugin-announcements@0.1.0 version --registry https://npm.example.com/
```

Prüfen Sie Installation und Laufzeitverhalten im **Stammverzeichnis einer anderen, mit `create-app` erstellten Zielanwendung**:

1. Konfigurieren Sie `@my-company:registry=https://npm.example.com/` in der `.npmrc` der Zielanwendung und melden Sie sich mit einem Konto mit Leserechten an.
2. Falls die Release-Age-Sperrfrist von pnpm das frisch veröffentlichte Paket blockiert, nehmen Sie Ihren eigenen Scope in die `pnpm-workspace.yaml` der Zielanwendung auf:

```yaml
minimumReleaseAgeExclude:
  - '@my-company/*'
```

3. Prüfen Sie die Vorschau, installieren und registrieren Sie das Plugin und verifizieren Sie sowohl den Entwicklungsmodus als auch den Produktions-Build:

```bash
pnpm nocobase plugin register @my-company/app-plugin-announcements --version 0.1.0 --dry-run
pnpm nocobase plugin register @my-company/app-plugin-announcements --version 0.1.0
pnpm dev
# Produktions-Build in einem weiteren Terminal prüfen
pnpm build
```

Erhöhen Sie für Folge-Releases stets `version` und veröffentlichen Sie eine neue Version, statt eine bereits veröffentlichte zu überschreiben. Nutzende Anwendungen aktualisieren mit `pnpm nocobase plugin update`, bauen neu und deployen anschließend erneut (siehe [CLI-Referenz](../../reference/cli.md)).

## Weiterführende Dokumentation

- Plugin-Tests und Checklisten vor der Auslieferung ausführen: [Testen](testing.md)
- Paketmetadaten, `publishConfig.exports` und Regeln für `files`: [Plugin-Struktur](../start/plugin-structure.md)
- AI-Skills gemeinsam mit veröffentlichten Plugin-Paketen ausliefern: [Plugin-Skills](plugin-skills.md)
- Befehle für Verbraucher-Apps (`plugin register`, `plugin update`, `plugin inspect`): [CLI-Referenz](../../reference/cli.md)
