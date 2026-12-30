---
title: "Mandanten-Apps entwickeln"
metaDescription: "NocoBase-Enterprise-Mandantenanwendung für die Multi-Tenant-Plattform entwickeln und paketieren: Mandantenfähigkeit aktivieren, verkäufliche Module mit Multi-Portal trennen, Pfad- und Migrationsregeln beachten sowie Vorab-Prüfungen ausführen."
minimumEdition: enterprise
---

Eine Mandanten-App ist eine reguläre NocoBase-3-Enterprise-Anwendung. Sie pflegen eine gemeinsame Codebasis, bauen daraus ein unveränderliches Versionsarchiv (`dist.tar.gz`) und laden es auf die Multi-Tenant-Plattform hoch, um daraus isolierte Kundeninstanzen bereitzustellen.

## Mandantenfähigkeit in der App aktivieren

Bitten Sie Ihren Coding-Agent in einem leeren Verzeichnis oder einem bestehenden Enterprise-App-Workspace, ein Projekt aus der Enterprise-Vorlage `tenant` anzulegen oder `tenant` im bestehenden Projekt zu aktivieren – damit werden Plattform-SSO, Mandanten-Lizenzsynchronisation und die Deklaration von `NOCOBASE_TENANT_ID` in einem Schritt eingerichtet (die manuellen CLI-Befehle finden Sie eingeklappt am Ende dieser Seite).

> [!NOTE] Doppelte NOCOBASE_TENANT_ID-Deklarationen vermeiden
> Die Funktion `tenant` deklariert `NOCOBASE_TENANT_ID` automatisch – entfernen Sie eventuell vorhandene manuelle Deklarationen, da der Start sonst fehlschlägt. Die Plattform prüft diese Deklaration beim Upload und lehnt Archive ohne sie ab.

Die Enterprise-Standardvorlage `tenant` deckt **von der Plattform gehostete** Mandanten ab: Online-Lizenzsynchronisation, Plattform-SSO, Portal-Lizenzierung im laufenden Betrieb und Versions-Upgrades. Die folgenden Plattformfunktionen setzen zusätzlich voraus, dass die App-Version das jeweilige Protokoll unterstützt. Die Vorlage enthält sie derzeit nicht; implementieren und prüfen Sie sie, bevor Sie sie Kunden anbieten:

- **Private Bereitstellung**: Offline-Lizenzen importieren und prüfen
- **Zurücksetzen des initialen Admin-Passworts**: eine von der Plattform ausgelöste Zurücksetzung des lokalen Admin-Passworts anwenden
- **Fehleranalyse im Nur-Lese-Modus**: protokollierten Nur-Lese-Zugriff durch Plattformpersonal zulassen
- **Aktive Benutzer der letzten 7 Tage**: Anzahl bei der Lizenzsynchronisation melden
- **Isolation von Testmandanten nach außen**: `NOCOBASE_TEST_COPY` deklarieren und bei gesetzter Variable ausgehende Nachrichten und externe Aufrufe blockieren

## Verkäufliche Module mit Multi-Portal trennen

Um Geschäftsmodule vertragsabhängig zu verkaufen und Zusatzmodule live freizuschalten, beauftragen Sie Ihren Coding-Agent, [Multi-Portal](../multi-portal.md) **nach** der Aktivierung von `tenant` einzuschalten und jedes Modul als eigenes Portal anzulegen (Details zum Erstellen und Entwickeln von Portalen finden Sie unter [Multi-Portal](../multi-portal.md)). Beachten Sie für die Multi-Tenant-Plattform drei Release-Regeln:

- **Standardmäßig nicht installiert**: Belassen Sie `defaultInstalled: false` bei der serverseitigen Registrierung, damit die Plattform ausschließlich lizenzierte Portale automatisch installiert; nicht installierte Portale liefern auf `/api/portals/<key>` ein `404`.
- **Portal-Metadaten, Laufzeitabhängigkeiten & stabile Schlüssel**: Deklarieren Sie `nocobase.portal` in der `package.json` jedes Portals und führen Sie es in den Root-`dependencies` auf, damit Uploads den **Portal catalog** automatisch befüllen; ändern Sie `nocobase.portal.key` nach der Veröffentlichung nicht mehr.
- **Explizite Abhängigkeiten zwischen Portalen**: Deklarieren Sie `dependencies`, sobald ein Portal auf Tabellen oder Dienste eines anderen Portals angewiesen ist.

## Vier Entwicklungs- und Migrationsregeln

Da dasselbe Archiv auf vielen isolierten Kundeninstanzen und Datenbanken läuft:

- **Pfad- und Origin-Neutralität**: Schreiben Sie niemals `/main` oder eine Kundendomain fest in Routen, Links, API-Aufrufe oder Callbacks. Verwenden Sie im Client `useApiClient()` (in Portalen `usePortalApi()`) und bauen Sie serverseitige URLs aus `app.config.get('app.publicOrigin')` und `app.config.get('app.publicBasePath')`. Paketieren Sie niemals `config.yml`, `.env` oder `storage/`.
- **Identität von Berechtigungen trennen & lokalen Notfallzugang erhalten**: Plattform-SSO weist ausschließlich die Identität nach – erzwingen Sie Authentifizierungs- und Berechtigungsprüfungen auf jedem geschäftlichen Endpunkt. Halten Sie `<base-path>/login?auth=local` für die Notfallwiederherstellung funktionsfähig und leiten Sie lokale Abmeldungen auf `/login?signedOut=1` weiter.
- **Unveränderliche veröffentlichte Migrationen**: Bearbeiten oder benennen Sie bereits ausgelieferte Migrationsdateien niemals um; packen Sie Korrekturen in neue Migrationen und nutzen Sie bei inkompatiblen Spaltenänderungen das Expand-and-Contract-Verfahren. Nehmen Sie unterstützte Datenbanktreiber (PostgreSQL / MySQL) in die Root-`dependencies` auf und vermeiden Sie schemaübergreifende Referenzen bei PostgreSQL-Schema-Isolation.
- **Idempotente Seeds & isolierte Demodaten**: Reguläre Seeds fügen nur unverzichtbare Stammdaten ein, ohne Kundenänderungen zu überschreiben; kennzeichnen Sie Demo-Seeds mit `sample: true` (gehostete und Produktivmandanten lassen `APP_SAMPLE_DATA` deaktiviert).

<span id="build-and-pre-release-checks"></span>
## Build und Vorab-Prüfungen vor dem Release

Erhöhen Sie vor jedem Build die `version` in `package.json` (hochgeladene Versionen sind unveränderlich) und bauen Sie `storage/exports/dist.tar.gz` passend zu Betriebssystem, CPU-Architektur und Node.js-Hauptversion des Zielknotens. Bestätigen Sie vor dem Upload lokal drei Prüfungen:

1. Typprüfung, Linting, Tests und Konfigurationsprüfung laufen fehlerfrei durch;
2. Das Archiv enthält weder `.env` noch `config.yml` noch `storage/`, und `dist/variables.json` deklariert `NOCOBASE_TENANT_ID` (führen Sie die Portal-Archivprüfung aus, sofern konfiguriert; prüfen Sie bei PostgreSQL-Zielen, dass Schema-Backup- und Restore-Fähigkeiten als `true` gemeldet werden);
3. Starten Sie den Build unter einem von `/main` abweichenden `APP_BASE_PATH`, um Routen und APIs zu testen, und verifizieren Sie, dass Datenbankmigrationen sowohl gegen eine leere Datenbank als auch gegen eine Kopie der Vorgängerversion erfolgreich durchlaufen.

Laden Sie das Paket anschließend unter [Releases & Upgrades](releases.md) manuell oder per CI hoch und prüfen Sie echtes SSO sowie die Portallizenzierung auf einem Testmandanten.

## Mit einem Coding-Agent anpassen und paketieren

Beauftragen Sie Ihren Coding-Agent direkt im Workspace der Mandanten-App:

```prompt
Passe diese Enterprise-Anwendung für die Multi-Tenant-Plattform an:
- Aktiviere die Funktion tenant und prüfe, dass es keine doppelte Deklaration von NOCOBASE_TENANT_ID gibt;
- Aktiviere Multi-portal und lege die Portale „Equipment Ops“ und „Spare Parts“ mit defaultInstalled: false an;
- Prüfe Routen und Callbacks auf fest kodierte /main-Pfade und markiere Demo-Seeds mit sample: true;
- Erhöhe die Versionsnummer, baue dist.tar.gz für linux-x64 und Node.js 24 und führe alle Vorab-Prüfungen aus.
```

<details>
<summary>Manuelle CLI-Referenz (zum Aufklappen klicken)</summary>

Wenn Sie ohne Coding-Agent arbeiten oder CI-Pipelines einrichten:

1. **Funktion `tenant` neu anlegen oder aktivieren**:
   ```bash
   # Neues Projekt
   pnpm create @nocobase/app@beta my-tenant-app --template tenant --template-tag beta
   cd my-tenant-app && pnpm nocobase config init --dialect sqlite && pnpm nocobase config check

   # Bestehende Enterprise-App
   pnpm app:enable tenant && pnpm app:enable tenant --apply
   pnpm install && pnpm nocobase config init --dialect sqlite && pnpm nocobase config check
   ```

   `--dialect` legt die Zieldatenbank fest und verschiebt deren Treiber in die `dependencies` im Stammverzeichnis, damit er im Archiv enthalten ist. Das Beispiel verwendet `sqlite`; ersetzen Sie es bei Bedarf durch `postgres`, `mysql` oder eine andere Datenbank. Ohne diese Option brechen Skripte und CI mit `DIALECT_REQUIRED` ab. Tragen Sie bei anderen Datenbanken als SQLite zuerst `database.connections.main` in `config.yml` ein und führen Sie dann `config check` aus. Hat eine bestehende App bereits eine `config.yml`, geben Sie die aktuell verwendete Datenbank an.

2. **Multi-Portal aktivieren und ein Portal anlegen**:
   ```bash
   pnpm app:enable multi-portal && pnpm app:enable multi-portal --apply
   pnpm install
   pnpm create @nocobase/portal@beta inventory \
     --title 'en-US=Spare Parts' --title 'zh-CN=备件库存' --icon Warehouse
   ```
3. **Archiv bauen und Vorab-Prüfungen ausführen**:
   ```bash
   pnpm typecheck && pnpm lint && pnpm test && pnpm nocobase config check --no-connect
   pnpm build --target linux-x64 --node-version 24 --tar
   pnpm check:portal-archive storage/exports/dist.tar.gz   # sofern im Repository konfiguriert
   node dist/cli/index.js backup capabilities --json      # schemaBackup/schemaRestore für PostgreSQL prüfen
   ```

</details>
