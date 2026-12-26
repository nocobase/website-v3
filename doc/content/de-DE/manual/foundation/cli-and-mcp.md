---
title: CLI und MCP
metaDescription: "Verbinden Sie laufende NocoBase-3-Anwendungen sicher mit Claude Code, Cursor, Codex, OpenCode und CI-Skripten: Vergleichen Sie App-CLI und MCP-Server, konfigurieren Sie MCP-Schalter, Nur-Lese-Modus sowie Modulzugriff und installieren Sie die dynamische App-CLI."
---

Über die integrierten [Business-Agenten](business-agents.md) hinaus können Teams eine laufende NocoBase-3-Anwendung direkt mit lokalen KI-Clients (Claude Code, Cursor, Codex, OpenCode) und Terminal-Automatisierungen verbinden. Dafür stehen zwei komplementäre Kanäle bereit: der **MCP-Server** für den installationsfreien Client-Zugriff und die **App-CLI** für Terminal-Skripte, Dateiübertragungen und gebündelte App-Skills. Beide erzwingen exakt die [Rollen und Berechtigungen](roles-and-permissions.md) sowie die Datensatz-Scopes des Aufrufers und geben niemals als `humanOnly` markierte oder für externe Aufrufe gesperrte Aktionen frei.

- **MCP-Administration**: **System settings › AI › MCP** (`/main/settings/mcp`)
- **Einrichtung für Mitglieder**: Öffnen Sie das Kontomenü oben rechts und wählen Sie **Use in MCP client** oder **Use `<App>` in agent**

## Zwischen MCP und App-CLI wählen

| Kriterium | MCP-Server (`Use in MCP client`) | App-CLI (`Use <App> in agent`) |
| --- | --- | --- |
| **Lokale Installation** | **Keine Installation** – Endpunkt-URL und API-Schlüssel direkt im MCP-Client einfügen | Lokale Installation der App-CLI (Node.js 24+, macOS / Linux / Windows WSL) |
| **Authentifizierung** | **Nur API-Schlüssel** (`X-API-Key` oder `Bearer`) | Browser-Geräteanmeldung (OS-Schlüsselbund), API-Schlüssel oder Laufzeit-Token |
| **Funktionsumfang** | Reines JSON-Lesen/-Schreiben (kein Datei-Upload/-Download), max. 50 Zeilen/Seite, `64 KiB` Antwortlimit | Datei-Upload/-Download, `--json`-Envelope-Ausgabe, `--dry-run`, Idempotenz-Schlüssel, gebündelter Skill, Selbstaktualisierung |
| **Administrationskontrolle** | Hauptschalter (standardmäßig aus), **globaler Nur-Lese-Modus**, Modul-Sperrliste + doppelte „Use MCP“-Prüfung (Rolle & Schlüssel) | Rollenberechtigung „Use application CLI“ + routenbezogenes `cliRoute` / `humanOnly` |
| **Optimal für** | Schnelle Datenabfragen und schlanke Aktionen aus Cursor, Claude Code oder Codex | Terminal-Batch-Jobs, CI-Pipelines, tiefgehende lokale Agenten-Workflows und Umgang mit Anhängen |

> [!TIP] App-CLI vs. `pnpm nocobase`
> `pnpm nocobase` ist die **Projekt-Entwicklungs-CLI**, die innerhalb Ihres Quell-Repositorys läuft (`dev`, `build`, Migrationen, Konfigurationsprüfungen). Die `<bin>`-**App-CLI** (Standard: `nocobase-app`, automatisch pro Anwendung benannt) wird an Mitglieder und externe Agenten verteilt, um die **laufende Anwendung** über HTTP anzusprechen.

## MCP-Zugriff aktivieren und steuern

Konfigurieren Sie Hauptschalter, Schreibschutz und Modul-Freigaben unter **System settings › AI › MCP**:

![Seite System settings › AI › MCP mit Markierungen für Hauptschalter und Nur-Lese-Modus, MCP-Endpunkt und Einrichtungsleitfaden sowie Modulzugriff mit Aktionsvorschau](https://static-docs.nocobase.com/v3/manual/foundation/ai-mcp.webp)

1. **Hauptschalter & Nur-Lese-Modus**: Standardmäßig ausgeschaltet (`/main/api/mcp` liefert im deaktivierten Zustand `404`) – wählen Sie zuerst die erlaubten Module aus und aktivieren Sie dann. **Read-only operations only** blockiert serverseitig sämtliche Schreibaktionen und eignet sich ideal für Analysen oder den behutsamen Einstieg.
2. **MCP-Endpunkt & Einrichtungsleitfaden**: Stellt drei dynamische Meta-Tools (`list_modules`, `list_actions`, `invoke_action`) über zustandsloses Streamable HTTP bereit. Klicken Sie auf **Setup guide** (oder öffnen Sie ihn über das Kontomenü), um Endpunkt und fertige Snippets für **Claude Code, Cursor, Codex, OpenCode** oder einen universellen Agenten-Prompt zu kopieren.
3. **Modulzugriff & Aktionen**: Gruppiert in Geschäfts- und Systemmodule nach Ausschlussprinzip (neue Geschäftsmodule sind offen, sofern nicht abgewählt); klicken Sie bei einem Modul auf **View actions**, um einzelne `READ`- und `WRITE`-Aktionen zu prüfen.

*(Ist der Laufzeit-Konfigurationsspeicher über `config.store.type: none` deaktiviert, erscheint die Seite schreibgeschützt – konfigurieren Sie `agents.mcp` in `config.yml` und starten Sie neu.)*

### Doppelte MCP-Authentifizierungsprüfung

- Browser-Cookies und Online-Agenten-Tokens dürfen `/main/api/mcp` nicht aufrufen; Anfragen erfordern zwingend einen [API-Schlüssel](api-keys.md).
- Bei Scoped-Schlüsseln müssen **sowohl die zugehörige Rolle als auch der Scope des Schlüssels selbst „MCP client › Use MCP“** zusätzlich zur jeweiligen Geschäftsaktion erlauben – geben Sie niemals einen unbeschränkten Schlüssel heraus, wenn ein Scoped-Schlüssel ausreicht.

## App-CLI installieren und nutzen

### 1. Zugriff gewähren und externen Agenten anbinden

1. Vergeben Sie unter **System settings › Roles and permissions › Business operations** die Berechtigung **Application CLI › Use application CLI** an die gewünschten Rollen (für Administratoren standardmäßig aktiv, für andere Rollen aus).
2. Berechtigte Mitglieder öffnen im Kontomenü **Use `<App>` in agent**, wodurch ein kurzlebiges Download-Token ausgestellt wird (**30 Minuten gültig, max. 3 Downloads**, nur per menschlicher Browser-Sitzung).
3. Kopieren Sie **Prompt for agent** in Claude Code, Codex oder Cursor, um automatisch Node.js 24+ zu prüfen, `<bin>` zu installieren, per `<bin> skills install` den gebündelten App-Skill zu registrieren, die Browser-Anmeldung über `/device` anzustoßen und `whoami` zu verifizieren. Für Headless-CI-Jobs wechseln Sie auf **Manual setup** und authentifizieren sich über einen Scoped-API-Schlüssel:

```bash
export NOCOBASE_APP_SERVER=https://your-app.example.com
export NOCOBASE_APP_API_KEY=<your-api-key>
nocobase-app whoami --json
```

*(Produktions-Builds über `pnpm build` bündeln die universelle CLI automatisch; während lokaler `pnpm dev`-Läufe erhalten Administratoren bei fehlendem Build einen Hinweis auf `pnpm nocobase cli build --universal`.)*

### 2. Dynamische Befehlserkennung im Alltag

Die App-CLI ermittelt die verfügbaren Befehle dynamisch vom laufenden Server passend zum angemeldeten Konto:

```bash
# Aktuelle Identität und gewährte Aktionen prüfen
nocobase-app whoami --json

# Geschäftsbefehlsgruppen und Detailhilfe erkunden
nocobase-app --help
nocobase-app docs orders

# Geschäftsdatensätze abfragen (nach Datensatz-Scope des Aufrufers gefiltert, strukturiertes JSON)
nocobase-app orders list --json

# Umgebungen wechseln oder CLI samt gebündeltem Skill nach einem Release aktualisieren
nocobase-app profile list
nocobase-app update
```

- **Identische Rechteprüfung**: Führt ein Administrator oder ein Sachbearbeiter `list` aus, erhalten beide exakt denselben Datensatz-Scope wie im Browser; `humanOnly`- und extern gesperrte Aktionen erscheinen niemals im Befehlsbaum und werden serverseitig abgelehnt.
- **Skriptfreundliche Bausteine**: `--json` liefert ein einheitliches Envelope mit standardisierten Exit-Codes (`0` OK, `1` Laufzeit-/Serverfehler, `2` Nutzungsfehler); idempotente Schreibbefehle unterstützen `--operation-key <key>` und `--dry-run`.

## Geschäftsbefehle mit dem Coding-Agenten freigeben

```prompt
Gib die Aktionen list, get, create und update-notes für Verkaufsaufträge für die App-CLI und MCP-Clients frei, damit das Team Aufträge direkt im Terminal oder aus lokalen KI-Tools nachschlagen und Notizen ergänzen kann.
Belasse „Approve“, „Reject“ und „Cancel order“ strikt als humanOnly im Browser und gib sie niemals über CLI oder MCP frei.
```

## Weiterführende Dokumentation

- Persönliche oder Systemschlüssel nach dem Prinzip minimaler Rechte erstellen: [API-Schlüssel](api-keys.md)
- Berechtigungen „Use MCP“ und „Use application CLI“ vergeben: [Rollen und Berechtigungen](roles-and-permissions.md)
- Mit integrierten Agenten direkt im Browser arbeiten: [Business-Agenten](business-agents.md)
- `agents.mcp` in `config.yml` konfigurieren: [Anwendungskonfiguration](../operations/configuration.md)
- Entwicklerleitfaden zur Anpassung der App-CLI: [Entwickeln › App-CLI-Client](../../core/developing-apps/cli-client.md)
