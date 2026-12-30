---
title: Datenbankerweiterungen
metaDescription: "Deklarieren Sie benannte Datenbankverbindungen in server/plugin.ts eines NocoBase-3-Portals, befolgen Sie Regeln für unveränderliche Migrationen, nocobase-db-manifests und Installations-Seeds und verstehen Sie die Datenbankausführung im Portal-Lebenszyklus sowie Single-Owner-Tabellengrenzen."
---

Portale nutzen die Standard-Laufzeit von NocoBase-3-Server-Plugins für Migrationen, Seeds und mehrere Datenbankverbindungen weiter und ergänzen sie um portalspezifische Konventionen für Deklarationen benannter Verbindungen, einmalige Installations-Seeds, Ausführungssemantik im Lebenszyklus sowie Eigentümerschaft gemeinsam genutzter Tabellen. Allgemeine Schema-Builder, Abfragen und Verbindungskonfigurationen finden Sie unter [Datenbankerweiterungen](../../plugins/extensions/database.md) und [Verbindungen und Dialekte](../../app/database/connections-and-dialects.md); Server-Routing und Services unter [Server-Erweiterungen](server.md); die vollständige Installations-State-Machine unter [Lebenszyklus und Host](../lifecycle-and-host.md).

## Benannte Datenbankverbindungen in `server/plugin.ts` deklarieren

Deklarieren Sie die Quellen der Datenbankaufgaben eines Portals unter `database.connections` in `server/plugin.ts` mithilfe von `defineServerPlugin`:

```ts
// server/plugin.ts
import path from 'node:path';
import {
  defineServerPlugin,
  type AppServerPlugin,
} from '@nocobase/app-server/plugins';
import serviceProviders from './providers/index.js';
import routes from './routes.js';

const plugin: AppServerPlugin = defineServerPlugin({
  packageName: '@nocobase/app-portal-inventory',
  baseDir: path.resolve(import.meta.dirname, '..'),
  serviceProviders,
  routes: [routes],
  database: {
    connections: {
      main: {},
    },
  },
});

export default plugin;
```

- `packageName` ist Eigentümer der Datenbankaufgaben und muss mit `name` in `package.json` übereinstimmen.
- `baseDir` ist der absolute Bezugspfad für die relative Verzeichnisauflösung: im Quellcode-Modus verweist er auf das Paketstammverzeichnis und in der kompilierten Datei `dist/server/plugin.js` auf `dist/`.
- Führen Sie Schemaänderungen oder Datenschreibvorgänge niemals als Seiteneffekte beim Modulimport aus; bilden Sie jede Schema-Weiterentwicklung und Initialisierung über Migrationen und Seeds ab.

### Warum `main: {}` beabsichtigt ist

`main: {}` unter `database.connections` ist **kein** Connection-String, **kein** leerer Platzhalter für Zugangsdaten und **keine** Anforderung zur Bereitstellung einer neuen Datenbank. Der Eintrag erklärt, dass dieses Portal Datenbankaufgaben zur benannten Verbindung `main` der Host-Anwendung beisteuert und dabei die Standardordner relativ zu `baseDir` nutzt:

```text
database/main/migrations/
database/main/seeds/
```

Allgemeiner gilt: Ein leeres Objekt für jede benannte Verbindung `<conn>` nutzt standardmäßig `database/<conn>/migrations/` und `database/<conn>/seeds/`. Verbindungsdefinition, Datenbanktreiber, Zugangsdaten und Aufgaben-Einstellungen liegen vollständig in der Hand der Host-Anwendung (siehe [Datenbankerweiterungen](../../plugins/extensions/database.md) und [Verbindungen und Dialekte](../../app/database/connections-and-dialects.md)). Wenn Sie ein bestehendes flaches Verzeichnis oder Legacy-Layout beibehalten müssen, geben Sie explizite relative Pfade im Verbindungseintrag an:

```ts
database: {
  connections: {
    main: {
      migrations: './database/migrations',
      seeds: './database/seeds',
    },
  },
},
```

Verschieben oder benennen Sie bereits ausgeführte Migrationen oder Seeds niemals nur deshalb um, um die Standardordnerstruktur zu übernehmen, da dies die gespeicherte Aufgaben-Historie und Quell-Prüfsummen ungültig macht.

### Zusätzliche benannte Verbindungen deklarieren

Wenn ein Portal Daten in einer separaten, vom Host konfigurierten Datenbank ablegt (zum Beispiel unter der benannten Verbindung `warehouse`), ergänzen Sie diesen Schlüssel unter `database.connections`:

```ts
database: {
  connections: {
    main: {},
    warehouse: {},
  },
},
```

Beachten Sie bei zusätzlichen benannten Verbindungen diese Regeln:

- **Der Host muss Verbindung und Treiber zuerst konfigurieren**: Das Deklarieren eines Verbindungsschlüssels legt niemals eine Datenbank an. Die Host-App muss die Verbindung in ihrer Konfiguration definieren und den passenden Dialekt-Treiber installieren.
- **Start-`autoRun` oder ein vollständiger Aufgabenplan**: Bei der Portalinstallation werden ausstehende Migrationen und Seeds über jede deklarierte Verbindung geprüft und ausgeführt. Aktivieren Sie `autoRun` für Migrationen und Seeds auf der Verbindung zur Ausführung beim Start oder führen Sie einen vollständigen Datenbank-Aufgabenplan für alle benötigten Verbindungen aus.
- **Keine datenbankübergreifenden Transaktionen**: Transaktionen erstrecken sich nicht über mehrere benannte Verbindungen hinweg. Schlägt eine Aufgabe auf einer Verbindung fehl, bleibt das Portal nicht verfügbar, während jede Verbindung ihre Ausführungshistorie behält, sodass Wiederholungen nach Behebung der Ursache sicher fortgesetzt werden können (siehe [Lebenszyklus und Host](../lifecycle-and-host.md)).

## Migrationen, Fach-Seeds und `nocobase-db-manifests`

### Unveränderlichkeitsregeln und Manifest-Erzeugung

Portal-Migrationen und -Seeds unterliegen denselben Garantien für Unveränderlichkeit und globale Reihenfolge wie andere Plugins (siehe [Datenbankmigrationen](../../app/database/migrations.md) und [Seeds und Beispieldaten](../../app/database/seeds.md)):

- **Bearbeiten oder löschen Sie niemals bereits ausgeführte Migrationen oder Seeds**: Behalten Sie deren Quelldateien im Paket unverändert bei, selbst wenn ein Portal deaktiviert oder deinstalliert ist. Upgrades, Neuinstallationen und die Startvalidierung prüfen Aufgabennamen und SHA-256-Prüfsummen gegen genau diese Dateien.
- **Behalten Sie `nocobase-db-manifests` im `build`-Skript bei**: Die generierte `package.json` führt `nocobase-db-manifests` unmittelbar nach der TypeScript-Kompilierung aus, damit kompilierte `dist/`-Ausgaben Aufgabenidentitäten und Prüfsummen der Quellen erhalten. Entfernen Sie diesen Aufruf nicht:

```json
{
  "scripts": {
    "build": "tsc -p tsconfig.json && nocobase-db-manifests"
  }
}
```

### Installations-Seed im Vergleich zu Fach-Seeds

Der Portal-Generator erstellt `database/main/seeds/portal_<id>_installation.ts`, das `seedPortalInstallation` aus `@nocobase/app-plugin-multi-portal/server` aufruft:

```ts
// database/main/seeds/portal_inventory_installation.ts
import { defineSeed, type SeedDefinition } from '@nocobase/db';
import { seedPortalInstallation } from '@nocobase/app-plugin-multi-portal/server';
import manifest from '../../../package.json' with { type: 'json' };

const seed: SeedDefinition = defineSeed({
  name: 'portal_inventory_installation',
  async run(context) {
    await seedPortalInstallation(context, manifest, false);
  },
});

export default seed;
```

- **Einmalige idempotente Initialisierung**: `seedPortalInstallation(context, manifest, false)` legt nur dann einen Eintrag in `portalInstallations` (`installed: false`) an, wenn noch keiner existiert, und überschreibt niemals einen bestehenden Installations- oder Aktivierungsstatus.
- **Nicht verändern, um eine Installation beim Start zu erzwingen**: Bearbeiten Sie niemals einen bereits ausgeführten Installations-Seed, um ein Portal zurückzusetzen oder bei jedem Neustart eine Installation zu erzwingen. Eigenständige Hosts, die Portale auf einer fabrikneuen Datenbank vorinstallieren möchten, steuern dies über einen Host-eigenen Initialisierungs-Seed (siehe [Lebenszyklus und Host](../lifecycle-and-host.md)).
- **Erforderliche Fach-Seeds von Demodaten trennen**: Fach-Seeds dürfen nur stabile Basisdatensätze enthalten, die das Portal für den Betrieb benötigt, und müssen idempotent sein. Halten Sie Demo- oder Beispieldatensätze in einem expliziten Demo-Initialisierungsablauf oder in Test-Fixtures statt in bedingungslosen Produktiv-Seeds.

## Datenbankausführung im Portal-Lebenszyklus und Tabelleneigentümerschaft

### Semantik bei Installation, Upgrade und Deinstallation

Datenbankaufgaben eines Portals laufen unter der Multi-Portal-Lebenszyklus-Sperre und folgen dem Installationsstatus des Portals (die vollständige sechsstufige State Machine und Details zu Wiederholungen finden Sie unter [Lebenszyklus und Host](../lifecycle-and-host.md)):

| Lebenszyklusphase | Verhalten der Datenbankausführung |
| --- | --- |
| **Installation** | Prüft, ob jedes vorausgesetzte Portal aus `dependencies` installiert ist, und wendet anschließend alle ausstehenden Migrationen und Seeds auf jeder deklarierten benannten Verbindung an, bevor `start(onStop)` aufgerufen wird |
| **Upgrade** | Wendet beim Neustart der Anwendung neu hinzugekommene inkrementelle Migrationen und Seeds **ausschließlich** für Portale an, die sich bereits im Status `installed` befinden; nicht installierte Portale werden durch ein Code-Update niemals automatisch installiert |
| **Deinstallation** | Stoppt Laufzeitressourcen und setzt `installed: false`, **behält jedoch sämtliche Geschäftsdaten, Konfigurationsdatensätze sowie die Ausführungs-Historie von Migrationen und Seeds bei**, ohne Tabellen zu löschen oder das Schema zurückzurollen |
| **Fehler und Wiederholung** | Schlägt eine Aufgabe auf einer Verbindung fehl, wird das Portal als `failed` (`errorStep: 'database'`) markiert, während die Historie abgeschlossener Aufgaben auf allen Verbindungen erhalten bleibt; beheben Sie die Verbindung oder das Skript und wiederholen Sie den Vorgang über die unterstützten Lebenszyklus-Aktionen |

> [!WARNING]
> Bearbeiten Sie niemals interne `portal*`-Tabellen manuell, löschen Sie keine Einträge der Aufgaben-Historie und überschreiben Sie keine Prüfsummen, um einen `failed`-Zustand zu umgehen.

### Single-Owner-Regel für gemeinsam genutzte Tabellen

Wenn mehrere Portale eine Host-Datenbank teilen und gemeinsame Stammdaten referenzieren (zum Beispiel ein Orders-Portal, das vom Inventory-Portal gepflegte Materialien liest), erzwingen Sie eine strikte Schema-Eigentümerschaft:

- **Genau ein Eigentümer pro gemeinsamer Tabelle**: Genau ein Anbieter-Portal besitzt jede gemeinsam genutzte Tabelle und sämtliche ihrer Migrationen. Konsumierende Portale dürfen niemals Schema-Migrationen duplizieren oder private interne Dateien des Anbieters importieren.
- **Zusammenarbeit über öffentliche Verträge**: Konsumierende Portale greifen über das öffentlich exportierte `ServiceToken` oder die authentifizierte HTTP-API des Anbieters auf gemeinsame Daten zu und deklarieren vorausgesetzte Portal-IDs in `dependencies` innerhalb von `PortalProvider.register()` (zusätzlich zu npm-Paketabhängigkeiten in `package.json`); siehe [Server-Erweiterungen](server.md) und [Lebenszyklus und Host](../lifecycle-and-host.md).
- **Eine gemeinsame Datenbank umgeht niemals die Autorisierung**: Selbst wenn zwei Portale dieselbe benannte Verbindung nutzen, muss jeder Lese- und Schreibzugriff Aufruferberechtigungen und Datenbereiche über `c.var.authz.policy(...)` und `repository.withPolicy(policy)` durchsetzen. Die Deklaration von `dependencies` gewährt niemals Datenzugriff.

Nachdem Sie Migrationen und Persistenz umgesetzt haben, prüfen Sie Up-/Down-Migrationen, Erstellungs- und Leseabläufe sowie Ablehnungen unberechtigter Zugriffe gegen eine echte Testdatenbank (siehe [Testen](../delivery/testing.md)).

## Weiterführende Dokumentation

- Gemeinsame Tabellen portalübergreifend über `ServiceToken` und `dependencies` nutzen: [Server-Erweiterungen](server.md)
- Sechsstufiger Portal-Lebenszyklus, Wiederholungsversuche und Datenaufbewahrung: [Lebenszyklus und Host](../lifecycle-and-host.md)
- Portal-Migrationen, Seed-Wiederholungen und Persistenzgrenzen testen: [Testen](../delivery/testing.md)
- Allgemeine Migrationsmuster und `describeMigration()`-Tests: [Datenbankmigrationen](../../app/database/migrations.md)
