---
title: Plugin-Skills
metaDescription: "Verfassen und synchronisieren Sie Plugin-Integrations-Skills unter skills/ für Agenten in Host-Anwendungen und pflegen Sie quellcodebezogene Entwicklungs- und Prüfkonventionen in der AGENTS.md im Plugin-Stammverzeichnis."
---

Ein NocoBase-3-Plugin kann zwei Arten von Agenten-Anleitungen mit unterschiedlichen Zielgruppen und Zuständigkeiten enthalten:

| Datei | Zielgruppe | Kerninhalt | Über `skills sync` synchronisiert? |
| --- | --- | --- | --- |
| `<plugin>/skills/<skill>/SKILL.md` | Agenten der Host-Anwendung, die das Plugin nutzen | Öffentliche Einstiegspunkte, Voraussetzungen, Integrationsschritte, Berechtigungen und Verifizierungsmethoden | Ja (synchronisiert nach `<app>/.agents/skills/<skill>/`) |
| `<plugin>/AGENTS.md` (und `CLAUDE.md`) | Entwickler und Agenten, die den Plugin-Quellcode pflegen | Interne Modulstruktur, gekoppelte Änderungen, Kompatibilitätsverträge und Prüfbefehle | Nein (verbleibt im Plugin-Stammverzeichnis) |

Ein Plugin-Skill erklärt ausschließlich, wie der öffentliche Vertrag des Plugins genutzt wird. Er implementiert **keine** Laufzeitlogik und registriert **nicht** automatisch Client-, Server- oder CLI-Einstiegspunkte. Die Trennung zwischen Nutzungsanleitungen in `skills/` und Wartungsregeln für den Quellcode in `AGENTS.md` hält beide Dokumente fokussiert und prägnant.

## Plugin-Skills schreiben (`skills/`)

### Wann sich ein Skill lohnt und Namensregeln zur Paketzugehörigkeit

Stellen Sie einen Plugin-Skill bereit, wenn Anwendungsagenten öffentliche APIs des Plugins aufrufen, exportierte Komponenten oder Hooks zusammensetzen, ein `ServiceToken` auflösen, CLI-Befehle ausführen oder Konfigurationen diagnostizieren müssen. Ein Plugin, das lediglich eine einfache eigenständige Seite ohne weitere Integrationsschritte enthält, benötigt keinen Skill.

Übergeben Sie beim Erstellen eines neuen Plugins `--with skills`, um einen Entwurf zu generieren, und ersetzen Sie ihn vor der Registrierung durch verifizierte reale Fähigkeiten. Bei einem bestehenden Plugin legen Sie direkt ein Verzeichnis `skills/` an:

```text
packages/app-plugin-notice-cli/
├── cli/
├── skills/
│   └── acme-app-plugin-notice-cli/
│       └── SKILL.md
└── package.json
```

Der Name des Skill-Verzeichnisses muss mit dem `name` im Frontmatter übereinstimmen und strikt dem Präfix aus der Paketzugehörigkeit folgen (Kleinschreibung in kebab-case):

- `@nocobase/app-plugin-notice-cli` ergibt das Präfix `nocobase-app-plugin-notice-cli`.
- Behalten Sie eigene Scopes im Präfix bei: `@acme/app-plugin-notice-cli` ergibt `acme-app-plugin-notice-cli` und darf nicht das Präfix `nocobase-*` beanspruchen.
- Wenn Sie mehrere Skills aufteilen, gliedern Sie nach **eigenständigen Host-Aufgaben** (nicht nach den Verzeichnissen `client/` oder `server/`) und hängen ein Aufgaben-Suffix an das eigene Präfix an (z. B. `acme-app-plugin-audit-diagnostics`).
- Beanspruchen Sie niemals das Präfix eines anderen Pakets oder den reservierten Namen `nocobase-app-plugin-development`.

Stellen Sie sicher, dass das Array `files` in der `package.json` des Plugins sowohl `dist` als auch `skills` enthält, damit Skills mit dem veröffentlichten Paket ausgeliefert werden:

```json
{
  "files": ["dist", "skills"]
}
```

### `SKILL.md` an Host-Aufgaben ausrichten

Strukturieren Sie den Inhalt anhand der konkreten Aufgaben, die Anwendungsagenten erledigen sollen:

- Benennen Sie in `description` konkrete Auslösebedingungen und explizite Ausschlüsse.
- Halten Sie `SKILL.md` kurz und handlungsorientiert und decken Sie nur Voraussetzungen, die kürzesten Integrationsschritte, Berechtigungs- und Zuständigkeitsgrenzen sowie beobachtbare Abnahmekriterien ab. Lagern Sie umfangreiche Parametertabellen oder Fehlerbehebungsleitfäden in direkt verlinkte Dateien unter einem benachbarten Verzeichnis `references/` aus.
- Die folgende Tabelle fasst die Grenzen zusammen, die beim Schreiben eines Skills klar benannt werden sollten:

| Was klar anzugeben ist | Wozu App-Agenten niemals angewiesen werden dürfen |
| --- | --- |
| Öffentliche Subpfad-Exporte, originale `ServiceToken`s, API-Pfade, CLI-Befehle und UI-Library-Assets | Private Quelldateien des Plugins oder nicht exportierte tiefe Pfade importieren |
| Authentifizierungsidentität, Ressourcen- und Aktionsberechtigungen, Datengeltungsbereiche und Grenzen öffentlicher Endpoints | Das Ausblenden von Frontend-Schaltflächen als serverseitige Berechtigungsprüfung behandeln |
| Von der Anwendung bereitzustellende Voraussetzungen (Fachtabellen, Konfigurationsabschnitte, Rollenfreigaben, explizite Plugin-Registrierung) | Davon ausgehen, dass ein Plugin allein durch die installierte Abhängigkeit registriert und aktiviert ist |
| Stabile Fehlercodes, Ausgabefelder, Idempotenzanforderungen und beobachtbare Prüfmethoden | `plugin inspect` als Ersatz für echte Verhaltensprüfung verwenden |
| Ausschließlich aktuell implementierte Fähigkeiten und explizite Nicht-Ziele beschreiben | Geplante oder nicht implementierte Schnittstellen im Skill dokumentieren |

Benennen Sie leicht missverständliche Grenzen direkt: Das bloße Importieren einer öffentlichen Client-Komponente erfordert beispielsweise keine Aufnahme des Plugins in `client/plugins.ts` (registrieren Sie es nur, wenn `./client` eine Laufzeit-Plugin-Factory bereitstellt), und Server-Konsumenten müssen das originale exportierte `ServiceToken` des Anbieters importieren, statt eines mit demselben String neu zu erzeugen.

Minimales Beispiel für eine `SKILL.md`:

````markdown
---
name: acme-app-plugin-notice-cli
description: Hinweistexte mit dem installierten Plugin notice-cli in der Vorschau prüfen, um Leerzeichen oder Zeichenlängen zu kontrollieren. Speichert, veröffentlicht und versendet keine Hinweise.
---

# Hinweistext in der Vorschau prüfen

Arbeiten Sie vom Stammverzeichnis der Zielanwendung aus über die öffentliche CLI des Plugins; importieren Sie keine privaten Quelldateien.

- **Voraussetzungen**: `@acme/app-plugin-notice-cli` ist installiert und sein `./cli`-Einstiegspunkt ist in `cli/plugins.ts` registriert.
- **Befehl**: `pnpm nocobase notice-cli preview --text "Hello" --json` ausführen.
- **Vertrag**: Entfernt umschließende Leerzeichen, akzeptiert 1–200 UTF-16-Codeeinheiten und liefert `ok: true`, `result.text` sowie `result.length` (Unicode-Codepunkte). Leerer oder zu langer Text beendet mit Exit-Code ungleich null und `error.code: "INVALID_TEXT"`.
- **Umfang**: Schreibgeschützte Vorschau; speichert, veröffentlicht und versendet keine Hinweise.
````

### Plugin-Skills synchronisieren und prüfen

Das Ausführen von `pnpm nocobase plugin register` in der Zielanwendung synchronisiert die mitgelieferten Skills des Plugins standardmäßig automatisch (sofern nicht `--no-skills` übergeben wird). Sie können jederzeit auch manuell im Stammverzeichnis der Anwendung synchronisieren:

```bash
# Skills aller direkt deklarierten @nocobase/*-Abhängigkeiten und registrierten Plugins synchronisieren
pnpm nocobase skills sync

# Nur ein bestimmtes installiertes Paket synchronisieren
pnpm nocobase skills sync --package @acme/app-plugin-notice-cli
```

Beachten Sie die anwendungsseitigen Zuständigkeitsgrenzen unter `.agents/` (entsprechend der Vorlagen-`.gitignore`):

- **`.agents/skills/`, `.claude/skills/` und `.agents/.skills-sync.json`** sind generierte Synchronisationsausgaben, die bereits in `.gitignore` stehen. Bearbeiten Sie synchronisierte Kopien niemals direkt. Eine vollständige Synchronisierung bereinigt veraltete Skills deinstallierter Pakete automatisch und bewahrt anwendungseigene Skills ohne das Präfix `nocobase-`.
- **`.agents/rules/`** gehört der Anwendung, wird in Git eingecheckt und niemals von `skills sync` überschrieben.

Prüfen Sie nach der Synchronisierung drei Punkte:

1. Bestätigen Sie, dass `<app>/.agents/skills/<skill>/SKILL.md` synchronisiert wurde und das von `pnpm --filter <plugin> pack` erzeugte Archiv `skills/` enthält.
2. Spielen Sie den Skill in der Zielanwendung durchgängig für den Integrationspfad sowie für Fehlerpfade durch und stellen Sie sicher, dass Befehle, Eingaben, Berechtigungen und Ausgaben exakt mit der Implementierung übereinstimmen.
3. Sobald sich öffentliche Exporte, Befehle, Eingaben, Berechtigungen oder Prüfschritte ändern, aktualisieren Sie `skills/` in derselben Änderung.

## Entwicklungsleitfaden für das Plugin pflegen (`AGENTS.md`)

`@nocobase/create-plugin` legt `AGENTS.md` und `CLAUDE.md` im Plugin-Stammverzeichnis an (`CLAUDE.md` verweist lediglich auf `@AGENTS.md`, um eine einzige zentrale Quelle beizubehalten). Fokussieren Sie `AGENTS.md` auf plugin-spezifische Konventionen, die ein Agent nicht direkt aus Verzeichnisnamen ableiten kann, ohne die allgemeine Plugin-Entwicklungsanleitung zu duplizieren:

| Thema | Wichtige zu dokumentierende Details |
| --- | --- |
| Zuständigkeiten und Grenzen | Was dieses Plugin besitzt und welche Tabellen, Berechtigungen oder Workflows zur Host-Anwendung oder zu anderen Plugins gehören |
| Zentrale Einstiegspunkte und gekoppelte Änderungen | Kern-Modulpfade sowie Exporte, Tests, README und Skills, die bei Verhaltensänderungen gemeinsam aktualisiert werden müssen |
| Kompatibilitätsverträge | Extern genutzte Exportpfade, API-Pfade, `operationId`s, CLI-Argumente, Fehlercodes und `ServiceToken`s |
| Prüfbefehle | Tatsächliche Paketskripte, die vom App-Stammverzeichnis aus laufen (wie `pnpm --filter <pkg> check`), sowie Abnahmeschritte im Host |
| Besondere Einschränkungen | Leicht zu übersehende Details (z. B. Regeln zur Zeichenzählung, Migrationsbeschränkungen oder Freigabereihenfolge beim Herunterfahren) |

Aktualisieren Sie bei Änderungen an öffentlichen Verträgen stets `AGENTS.md`, `README.md`, Tests und `skills/` gemeinsam und entfernen Sie temporäre Fehlerbehebungsnotizen zeitnah.

## Weiterführende Dokumentation

- Plugin-Verzeichnislayout, Paketmanifest und öffentliche Einstiegspunkte: [Plugin-Struktur](../start/plugin-structure.md)
- Plugin-Tests und Paketierung für Releases: [Testen](testing.md), [Build und Veröffentlichung](build-and-publish.md)
