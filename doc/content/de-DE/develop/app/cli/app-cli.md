---
title: App-CLI
metaDescription: "Liefern Sie eine eigenständige CLI mit eigenem Branding für NocoBase-3-Anwendungen auf Basis von OpenAPI, cliRoute() und @nocobase/app-cli-client aus – einschließlich Laufzeit-Governance, plattformübergreifender Paketierung, Verteilung und Fehlerbehebung."
---

Jede NocoBase-3-Anwendung kann einen eigenständigen CLI-Client mit eigenem Branding veröffentlichen (zum Beispiel `my-app`), sodass Benutzerinnen, Benutzer und externe Coding-Agenten (wie Claude Code, Codex oder T3 Code) sich lokal anmelden und Geschäftsaktionen über HTTP ausführen können – ohne Zugriff auf Quellcode oder Datenbank-Zugangsdaten.

Anders als lokale Wartungsbefehle unter `pnpm nocobase app ...` (siehe [Anwendungsbefehle schreiben](app-commands.md)) leitet die App-CLI Geschäftsbefehle dynamisch aus dem OpenAPI-Manifest des Servers ab. Sämtliche Geschäftslogik, Eingabevalidierungen, zeilenbasierten Richtlinien und Zugriffskontrollen werden auf dem Server ausgeführt. Anleitungen zur Administrationsoberfläche finden Sie unter [CLI und MCP](../../../manual/foundation/cli-and-mcp.md).

## Architektur und Befehlsableitung

Auf dem Server veröffentlicht `CliService` (`cliToken` aus `@nocobase/app-server/router`) den Befehlskatalog; auf dem Client liefert `@nocobase/app-cli-client` integrierte Authentifizierungs- und Hilfsbefehle mit und bindet Geschäftsbefehle dynamisch vom Server ein.

### Von OpenAPI zu /api/cli/manifest und llms.txt

Der Server wertet jede mit `describeRoute()` registrierte Route aus und stellt zwei Discovery-Endpunkte bereit:

- **`GET /api/cli/manifest`**: Liefert das Befehlsmanifest der Version 4 (`CLI_MANIFEST_VERSION = 4`) mit `ETag`- / `304 Not Modified`-Caching. Die Nutzlast enthält die `identity` des Aufrufers, die verfügbaren `commands` sowie `withheld`-Einträge, gruppiert nach Grund (`identity` oder `action`).
- **`GET /api/cli/llms.txt`**: Erzeugt eine kompakte Markdown-Befehlsreferenz speziell für externe Coding-Agenten, die sich über `cli.describe()` um anwendungsspezifische Hinweise erweitern lässt.

`@nocobase/app-cli-client` bringt neben dynamisch eingebundenen Geschäftsbefehlen folgende integrierte Unterbefehle mit:

| Integrierter Unterbefehl | Zweck |
| --- | --- |
| `login` / `logout` / `whoami` | Geräteanmeldung durchführen, Sitzung widerrufen oder aktiven Benutzer samt Server anzeigen |
| `profile` | Mehrere Serverprofile und Standardwerte verwalten |
| `docs` | Befehlshilfe und die serverseitige Referenz `llms.txt` abrufen |
| `skills` | Mit der CLI gebündelte Agent Skills installieren und aktualisieren |
| `completion` / `logs` / `acp` | Shell-Vervollständigungen generieren, lokale Logs prüfen oder die ACP-Integration ausführen |
| `update` | Selbstaktualisierung der CLI durchführen und von Administratoren konfigurierte Live-Umbenennungen des Binaries anwenden |

### Argumente, readBinding und Idempotenz-Schlüssel mit cliRoute anpassen

Fügen Sie `...cliRoute(options)` in das `describeRoute()` einer Route ein, um deren Darstellung in der CLI zu gestalten, oder übergeben Sie `...cliRoute(false)`, um die Route vom Manifest auszuschließen:

```ts
import {
  apiErrorResponses,
  apiValidator,
  cliRoute,
  dataResponse,
  describeRoute,
} from '@nocobase/app-server/router';

router.post(
  '/orders/:id/approve',
  authz.guard(ORDERS_APPROVE),
  describeRoute({
    tags: ['Orders'],
    operationId: 'approveOrder',
    summary: 'Verkaufsauftrag freigeben oder zurückweisen',
    security: [{ cookieAuth: [] }, { apiKeyAuth: [] }, { runToken: [] }],
    ...cliRoute({
      command: 'orders approve',
      action: 'orders/approve',
      args: [{ name: 'id', from: 'path', param: 'id', description: 'Auftrags-ID' }],
      flags: {
        decision: { name: 'decision', alias: 'd', description: 'approved oder draft' },
      },
      confirm: 'Diesen Verkaufsauftrag freigeben?',
      examples: ['orders approve ord_123 --decision approved'],
    }),
    responses: { 200: dataResponse(OrderSchema), ...apiErrorResponses },
  }),
  apiValidator('json', ApproveBody),
  handler,
);
```

Zusätzlich zu `command`, `args`, `flags` (`alias`, `contentFile`, `contentFileNonEmpty`, `prompt`, `fromEnv`, `env`, `hidden`), `columns`, `confirm`, `identities`, `examples`, `action`, `requiresAll`, `requiresAny` und `hidden` unterstützt `cliRoute()` drei erweiterte Funktionen:

- **Dateien und Uploads**: Deklarieren Sie Dateieingaben und Upload-Abläufe über `bodyFile`, `uploads`, `ticketUpload` und `changedFiles`.
- **`readBinding` (automatisches Lesen vor dem Schreiben)**: Bei Mutationen, die durch optimistische Nebenläufigkeitsversionen oder `ETag`-Header abgesichert sind, weist `readBinding` die CLI an, die aktuelle Ressource automatisch abzurufen und deren Version vor der Mutation einzufügen.
- **Automatische Idempotenz-Schlüssel (`x-idempotency: true`)**: Kennzeichnet eine nicht schreibgeschützte Route ein Pflicht-Header-Schema mit `x-idempotency: true`, leitet `CliService` ein Flag `--operation-key` ab (50-stelliges Format `timestamp.UUID`). Diese Markierung ist bei `GET`, `HEAD` und `OPTIONS` unzulässig und lässt sich nicht mit Mehr-Anfragen-Abläufen (`readBinding`, `uploads`, `ticketUpload` oder `changedFiles`) kombinieren.

Siehe [HTTP-Routen](../server/routes.md) und [Authentifizierung](../server/authentication.md).

## Externen CLI-Zugriff aktivieren und steuern

Die Laufzeit-Governance für den externen CLI-Zugriff stellt `@nocobase/app-plugin-agents` bereit. Alle fünf Einstellungen werden ohne Serverneustart direkt wirksam (`apply: 'live'`, `liveMode: 'read-on-use'`).

### Schalter, Nur-Lese-Modus und ausgeschlossene Module in den Systemeinstellungen

> **Standardmäßig deaktiviert**: `agents.cli.enabled` steht standardmäßig auf `false`. Solange ein Administrator die Funktion nicht aktiviert, werden Manifest-Discovery und Downloads des Installationsskripts abgelehnt und reguläre Benutzer sehen keinen CLI-Eintrag in ihrem Kontomenü.

Administratoren konfigurieren den externen CLI-Zugriff unter **System settings > AI > CLI** (`/settings/cli`, API `GET / PATCH /api/agents/cli/settings`, Berechtigungen `agents.cliAccess/read` und Hochrisiko-Berechtigung `agents.cliAccess/manage`):

| Einstellung | Standard | Verhalten |
| --- | --- | --- |
| `agents.cli.enabled` | `false` | Hauptschalter für externe CLI-Anmeldung, Installationsdownload und API-Aufrufe |
| `agents.cli.readOnly` | `false` | Blendet Schreibbefehle im Manifest aus und blockiert Schreibanfragen zur Laufzeit |
| `agents.cli.bin` | `''` | Live-Befehlsname, der den paketierten Standardnamen aus `package.json` überschreibt |
| `agents.cli.displayName` | `''` | Anzeigename der CLI; fällt auf das aktuelle `client.app.title` und danach auf das paketierte `displayName` zurück |
| `agents.cli.excludedModules` | `[]` | Liste von Modul-IDs (das erste Wort einer Befehls-ID, z. B. `users`, `orders`), die für den CLI-Zugriff gesperrt sind |

### Live-Umbenennung von Befehlen und tiefengestaffelte Ablehnungscodes

- **Validierung von Live-Befehlsnamen**: `agents.cli.bin` muss aus 2 bis 32 Kleinbuchstaben, Ziffern oder Bindestrichen bestehen (`/^[a-z][a-z0-9-]{1,31}$/`) und darf nicht mit über 37 reservierten Binary-Namen kollidieren (wie `node`, `npm`, `pnpm`, `git`, `sh`, `bash`, `sudo` oder `nocobase`). Im npm-Verteilungsmodus ist die Live-Umbenennung deaktiviert, da das veröffentlichte Paket den Binary-Namen festlegt.
- **Tiefengestaffelte Durchsetzung (Defense-in-Depth)**: Zugriffsregeln greifen über `createCliAccessMiddleware` sowohl bei den Discovery-Endpunkten (`/api/cli/manifest`, `/api/cli/llms.txt`) als auch bei direkten `/api/*`-Aufrufen mit einem `Authorization: Bearer`-Token aus einer Geräteanmeldung oder dem Header `X-Nocobase-Client: cli`. Hosted-Runner-Tokens, Online-Agenten, Browser-Cookies, MCP-Verkehr und unmarkierte API-Schlüssel bleiben davon unberührt.

Blockierte Anfragen erhalten einen `403`-Fehler mit einem der folgenden Ursachencodes:

| Ablehnungscode | Ursache |
| --- | --- |
| `CLI_DISABLED` | `agents.cli.enabled` ist `false` |
| `CLI_FORBIDDEN` | Dem Aufrufer fehlt die sensible Berechtigung `agents.cli/use` |
| `CLI_MODULE_CLOSED` | Das Modul des Zielbefehls ist in `agents.cli.excludedModules` aufgeführt |
| `CLI_READ_ONLY` | `agents.cli.readOnly` ist `true` und die Anfrage führt eine Mutation aus |

Siehe [Autorisierung](../server/authorization.md) und [API-Schlüssel](../../../manual/foundation/api-keys.md).

## Branding, Paketierung und Verteilung

Standardwerte für das Branding werden in der Root-`package.json` deklariert, während `cli build` oder `pnpm build` paketiert und über das Installationsskript des Servers oder ein npm-Paket verteilt.

### Branding-Konfiguration unter nocobase.cli in package.json

Konfigurieren Sie die Standard-CLI-Metadaten in der Root-`package.json` unter `nocobase.cli` und fügen Sie `@nocobase/app-cli-client` zu `devDependencies` hinzu:

```json
{
  "nocobase": {
    "cli": {
      "bin": "my-app",
      "displayName": "My App",
      "description": "Befehlszeile für My App",
      "stateDir": ".my-app",
      "homeEnv": "MY_APP_HOME",
      "envPrefix": "MY_APP",
      "keychainEnv": "MY_APP_KEYCHAIN",
      "keychainService": "my-app-cli",
      "runCredentialsFile": "credentials.json",
      "exampleServer": "https://app.example.com",
      "auth": {
        "clientId": "my-app-cli",
        "basePath": "/api/auth"
      },
      "manifestPath": "/api/cli/manifest",
      "skills": "ai/skills"
    }
  }
}
```

`stateDir`, `homeEnv`, `envPrefix`, `keychainEnv`, `keychainService` und `runCredentialsFile` halten Zugangsdaten getrennt, wenn sich ein Benutzer mit mehreren NocoBase-Anwendungen verbindet. `skills` verweist auf das Verzeichnis `ai/skills/`, das gemeinsam mit der CLI paketiert wird.

### Plattformübergreifende Bundles mit cli build und installScript erstellen

- **Automatischer Build-Hook**: Während `pnpm build` erstellt der `afterServerBuild`-Hook von `@nocobase/app-plugin-agents/cli` das universelle CLI-Artefakt samt `dist/runners/runner-npm.json` unter `dist/runners/`. Setzen Sie `NOCOBASE_SKIP_CLI_BUILD=1`, um diesen Schritt zu überspringen, wenn keine CLI-Verteilungsartefakte benötigt werden.
- **Manuelle Paketierung und Zielplattformen**: Führen Sie `pnpm nocobase cli build` für universelle Bundles oder eigenständige Plattformarchive mit eingebetteter Node-Laufzeit aus:

```bash
# Schlankes universelles Bundle bauen (erfordert Node.js 24+ auf Zielrechnern)
pnpm nocobase cli build --universal

# Plattform-Bundles bauen (Standardziele: darwin-arm64,darwin-x64,linux-x64,linux-arm64; natives Windows wird nicht unterstützt, WSL verwenden)
pnpm nocobase cli build --targets darwin-arm64,linux-x64 --node-version 24
```

Weitere Flags umfassen `--host-node`, `--runner`, `--package <pkg>`, `--out`, `--channel`, `--version` und `--skip-build`. Zur Laufzeit liefert der Server Artefakte zuerst aus `storage/runners/dist/` aus und fällt danach auf `dist/runners/` zurück.

- **Einzeilige Installation über `installScript`**: Der öffentliche Endpunkt `GET /api/agents/dist/installScript` liefert ein plattformübergreifendes Shell-Installationsskript aus, das die CLI unter `~/.local/share/<cli>` entpackt, `~/.local/bin/<bin>` verlinkt und `brand.json` schreibt. Es akzeptiert `--token`, `--runner`, `--prefix`, `--bin-dir` und `--dry-run`. Ist `agents.cli.enabled` auf `false` gesetzt, werden Downloads blockiert, sofern `--runner` nicht ausdrücklich für einen Hosted Runner angefordert wird.

### Kontomenü-Eintrag und npm-Verteilungsmodus

- **Sichtbarkeit im Kontomenü**: Der Client-Helper `offersCli()` zeigt den CLI-Installationseintrag nur an, wenn der angemeldete Benutzer über `agents.cli/use` verfügt UND entweder (1) `enabled` auf `true` steht und Artefakte vorliegen (oder der Benutzer CLI-Einstellungen verwalten darf) oder (2) `enabled` auf `false` steht und der Benutzer `agents.cliAccess/manage` besitzt, sodass Administratoren direkt zur Konfiguration springen können.
- **npm-Verteilungsmodus**: Statt Tarballs direkt über den Server bereitzustellen, können Sie über `agents.dist.npm` eine exakte npm-Paketversion festlegen (ausgehandelt über `accept=npm`). Im npm-Modus zeigt das Installationsdialogfeld npm-Installationsbefehle an und die Live-Umbenennung über `agents.cli.bin` ist deaktiviert.

## Lokale Verifizierung, Selbstaktualisierung und Fehlerbehebung

Um neu hinzugefügte Routen lokal über die CLI mit eigenem Branding zu prüfen:

1. Starten Sie den Entwicklungsserver (`pnpm dev`), melden Sie sich als Administrator an und aktivieren Sie den externen CLI-Zugriff unter **System settings > AI > CLI** (`agents.cli.enabled = true`).
2. Führen Sie `pnpm nocobase openapi check` aus, um sicherzustellen, dass jede Route mit `{ runToken: [] }` ein `cliRoute({ action: '...' })` deklariert.
3. Stellen Sie sicher, dass das Bundle vorhanden ist (`pnpm nocobase cli build --universal` oder `pnpm build`), installieren Sie es über das Snippet aus dem Kontomenü und testen Sie Befehle:

```bash
my-app login --server http://127.0.0.1:13000/main
my-app whoami
my-app docs --json
my-app orders approve ord_123 --decision approved --json
```

Wenn ein Administrator `agents.cli.bin` umbenennt (zum Beispiel von `my-app` auf `sales-cli`) oder einen neueren Build veröffentlicht, führen bestehende Benutzer aus:

```bash
my-app update
```

`update` liest die lokale `brand.json`, installiert das neueste Paket, verlinkt das Binary auf den neuen Befehlsnamen und behält vorhandene Anmeldedaten und Profile bei.

Häufige Prüfpunkte bei der Fehlerbehebung:

| Symptom | Ursache und Lösung |
| --- | --- |
| `403 CLI_DISABLED` bei `/api/cli/manifest` oder API-Aufrufen | `agents.cli.enabled` steht standardmäßig auf `false`; unter **System settings > AI > CLI** aktivieren |
| CLI-Installationseintrag fehlt im Kontomenü | Prüfen Sie, ob der Benutzer `agents.cli/use` besitzt, der CLI-Zugriff aktiviert ist und `dist/runners` oder `storage/runners/dist` gebaute Artefakte enthält |
| Neue Route fehlt in `my-app --help` | Prüfen Sie `describeRoute()`, stellen Sie sicher, dass `cliRoute(false)` nicht gesetzt ist, kontrollieren Sie Benutzerberechtigungen sowie `excludedModules` und `readOnly` |
| `pnpm nocobase openapi check` meldet fehlende CLI-Aktion | Ergänzen Sie `...cliRoute({ action: '<resource>/<action>' })` bei jeder Route, die `{ runToken: [] }` deklariert |
| Build- oder Installationsskript schlägt unter nativem Windows fehl | Unterstützte Zielplattformen sind macOS und Linux (`darwin-*`, `linux-*`); unter Windows in WSL ausführen |

## Weiterführende Dokumentation

- Lokale Betriebs- und Wartungsbefehle unter `cli/commands/` schreiben: [Anwendungsbefehle schreiben](app-commands.md)
- `describeRoute`, `cliRoute` und `credentialRouteSecurity` an API-Routen deklarieren: [Routen](../server/routes.md), [Authentifizierung](../server/authentication.md)
- Eigenständige Runner-Artefakte während `pnpm build` paketieren: [Build](../build.md)
- Admin-Handbuch zum Aktivieren von App-CLI, MCP-Zugriff und Client-Einrichtung: [Handbuch › CLI und MCP](../../../manual/foundation/cli-and-mcp.md)
