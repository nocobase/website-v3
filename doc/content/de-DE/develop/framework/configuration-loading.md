---
title: "Konfiguration laden"
metaDescription: "Verstehen Sie die Konfigurationsarchitektur von NocoBase 3: geschichtete Zusammenführung und Betriebsmodi, zweiphasiger Start und Grenzen für frühe Lesezugriffe, sichere Live-Updates und verschlüsselte Speicherung, Multi-Instanz-Synchronisierung, Zweikanal-Browser-Isolation sowie Erweiterungspunkte für eigene Stores und Notifier."
---

Das Konfigurationssystem von NocoBase 3 besteht aus vier zusammenwirkenden Schichten: `@nocobase/config` (Kern-Ebenenzusammenführung, Quellenladung und Store-Abstraktion), `@nocobase/app-server/config` (Deklarationsregeln, Abstimmungs-Engine, Schwärzung und Erweiterungspunkte), `@nocobase/app-plugin-config` (Standard-Datenbank-Store und Multi-Instanz-Synchronisierung) sowie `@nocobase/app-client` (Zweikanal-Browser-Isolation).

> [!TIP]
> Diese Seite richtet sich an Entwickler, die die internen Mechanismen verstehen oder eigene Konfigurations-Stores und Notifier-Adapter entwickeln möchten. Wie Sie Konfigurationen in einer Anwendung oder einem Plugin deklarieren, erfahren Sie unter [Server-Konfiguration](../app/server/configuration.md) und [Konfigurationserweiterungen](../plugins/extensions/configuration.md). Für den Betrieb beim Deployment siehe [Anwendungskonfiguration](../../manual/operations/configuration.md). Integrierte Abschnitte, Kapazitätsgrenzen und Fehlercodes listet die [Konfigurationsreferenz](../reference/configuration.md).

## Ebenenmodell und Betriebsmodi

Das Konfigurationssystem trennt Code-Regeln, Deployment-Baselines, Laufzeit-Überschreibungen und Übernahmen durch Umgebungsvariablen in klar abgegrenzte Ebenen, wobei Code-Deklarationen die Berechtigungsgrenze jedes Pfads vorab festlegen (Betreiber können Einschränkungen über Umgebungsvariablen oder `config.locked` verschärfen, sie jedoch niemals lockern):

::figure config-layers | Konfigurationsebenen und Zuständigkeiten in NocoBase 3

### Drei Pfad-Berechtigungsstufen und zwei Betriebsmodi

- **Drei Pfad-Berechtigungsstufen** (linke Karten im Diagramm):
  - **Bootstrap (`bootstrap: true`)**: Grundlegende Einstellungen, die vor dem Verbindungsaufbau zur Datenbank benötigt werden (`config`, `database`, `secrets`, `server`, `snowflake`); **immer schreibgeschützt**, ausschließlich über Deployment-Dateien oder Umgebungsvariablen bereitgestellt;
  - **Standard (standardmäßig schreibgeschützt)**: Gewöhnliche Deployment-Einstellungen, die niemals in den Laufzeit-Store gelangen;
  - **Änderbar (`writable`)**: Einstellungen, die Administratoren online in der Admin-Oberfläche oder per CLI anpassen und im Laufzeit-Store persistieren können.
- **Zwei Betriebsmodi** (unterer Bereich des Diagramms):
  - **Getrennter dynamischer/statischer Modus (Standard `config.store.type: database`)**: Der Betrieb verwaltet Baselines und Bootstrap-Einstellungen über `config.yml` und Umgebungsvariablen, während online von Administratoren bearbeitete änderbare Einstellungen in der Datenbank gespeichert und über Instanzen hinweg synchronisiert werden; ein Zurücksetzen auf Standardwerte oder `unset` fällt automatisch auf tiefere Ebenen zurück;
  - **Rein statischer Modus (`config.store.type: none`)**: Deaktiviert den Laufzeit-Store und schaltet alle Admin-Einstellungsseiten schreibgeschützt, sodass sämtliche Konfigurationswerte in Deployment-Dateien und Umgebungsvariablen verbleiben (ideal für striktes GitOps).

### Fünfstufige Zusammenführungsreihenfolge und Regeln

Zusätzlich zu den vier im Diagramm gezeigten Standard-Deployment-Ebenen stellt das Framework eine fünfte In-Process-Ebene `runtime` (`overrideRuntimeValues()`) bereit, die eingebetteten Hosts und Tests vorbehalten ist. Alle fünf Ebenen werden von niedrigster zu höchster Priorität zusammengeführt, wobei höhere Ebenen tiefere überschreiben:

| Ebene | Quelle | Geltungsbereich |
| --- | --- | --- |
| **1. `defaults`** | Plugin `defineServerPlugin({ config })` und Host `server/config/*.ts` | Werkseitige Standardwerte und Regeln im Code |
| **2. `deployment`** | `config.{yml,yaml,toml,json}`, `APP_CONFIG_FILE` und eigene `loadDeployment`-Quellen | Statische Deployment-Baseline |
| **3. `store`** | Laufzeit-Konfigurations-Store (Standard `database`, austauschbar durch ein externes Konfigurationszentrum) | Online gespeicherte änderbare Überschreibungen |
| **4. `env`** | Umgebungsvariablen, die explizit in der `env`-Option jedes Abschnitts zugeordnet sind | Höchste persistente Priorität; UI wird bei Übernahme schreibgeschützt |
| **5. `runtime`** | In-Memory-Werte, die vor dem Start über `app.config.overrideRuntimeValues()` injiziert werden | Nur im aktuellen Prozess aktiv; niemals auf die Festplatte geschrieben |

Die Zusammenführung folgt drei Grundregeln:

- **Einfache Objekte werden rekursiv zusammengeführt; Skalare und Arrays vollständig ersetzt**: Das Überschreiben verschachtelter Schlüssel innerhalb eines Objekts bewahrt Standardwerte der Geschwisterschlüssel, während das Überschreiben eines Arrays das gesamte Array ersetzt.
- **Umgebungsvariablen greifen nur bei expliziter Zuordnung**: Es werden ausschließlich Variablen eingelesen, die in der `env`-Zuordnung eines Abschnitts deklariert sind; `${VAR}` innerhalb von YAML-, TOML- oder JSON-Dateien wird stets als wörtliche Zeichenkette ohne automatische Interpolation behandelt (`config check` gibt eine Warnung aus).
- **Automatisches Auffinden von Konfigurations- und `.env`-Dateien**: Im Standalone-Modus werden Umgebungsvariablen automatisch in der Reihenfolge `.env < .env.local < process.env` geladen (mit interner `${VAR}`-Expansion innerhalb von `.env`), und Konfigurationsdateien werden über `APP_CONFIG_FILE` oder nacheinander als `config.yml`, `config.yaml`, `config.toml`, `config.json` gesucht; eingebettete Hosts verwenden ausschließlich die explizit vom Host übergebenen `env`- und Deployment-Quellen.

## Zweiphasiger Start und Grenzen für frühe Lesezugriffe

Da der Standard-Konfigurations-Store in der Anwendungsdatenbank liegt, koordiniert sich das Laden der Konfiguration zweiphasig mit den Phasenbarrieren aus [Start-Lebenszyklus](startup-lifecycle.md):

1. **Phase 1 (vor der Datenbank, Bootstrap-Konfiguration bereit)**: Lädt die `deployment`-Ebene und registriert automatisch den `bootstrap`-Abschnitt `config` → löst Plugin-`config` (einschließlich `replaces`), Host-Überschreibungen aus `server/config` und `configVariants` auf → löst die `env`-Ebene anhand expliziter Zuordnungen auf → führt die Bootstrap-Validierung aus (nur Fehler in `bootstrap`-Abschnitten blockieren den Start) → führt alle `ServiceProvider.register()`-Hooks aus.
2. **Phase 2 (nach Migrationen, Store-Anbindung und vollständige Abstimmung)**: Der Datenbank-Provider führt zuerst `boot()` aus und schließt Migrationen ab (stellt sicher, dass `configEntries` / `configMeta` / `configNodes` existieren) → der `afterFirst`-Slot bindet den Laufzeit-Konfigurations-Store an, lädt den vollständigen Snapshot und führt die Gesamtvalidierung aus → gibt Warnungen über vorzeitige Lesezugriffe aus, falls `register()` einen änderbaren Abschnitt gelesen hat → bootet alle übrigen Provider, assembliert Routen und schließt die Abonnementprüfung ab.

Entwickler, die Konfigurationen konsumieren, müssen zwei strikte Grenzen beachten:

1. **Niemals änderbare Abschnitte innerhalb von `ServiceProvider.register()` lesen**: Der Datenbank-Store ist zu diesem Zeitpunkt noch nicht angebunden, sodass ein früher Lesezugriff veraltete Werte ohne Online-Überschreibungen liefert und bei der Anbindung eine `CONFIG_READ_BEFORE_STORE`-Warnung auslöst; lesen Sie änderbare Konfigurationen stets erst in `boot()` oder während der Anfrageverarbeitung.
2. **`liveMode` steht standardmäßig auf `'read-on-use'`**: Liest Fachcode `app.config.get()` bei Bedarf aus, werden Live-Updates automatisch und ohne Abonnement-Boilerplate wirksam. Deklarieren Sie `liveMode: 'subscribe'` – mit Anmeldung in `boot()` und Abmeldung in `shutdown()` – nur dann, wenn ein Service langlebige Verbindungen, Client-Instanzen oder Timer im Speicher cacht; die Startprüfung warnt ausschließlich für Abschnitte, die explizit `'subscribe'` ohne registrierten Listener deklarieren.

## Live-Updates, Store-Sicherheit und Multi-Instanz-Synchronisierung

### Dreistufige Abstimmung und Absturzschutz

Alle Laufzeit-Schreibvorgänge und Remote-Reloads durchlaufen über eine serielle Queue eine atomare **Compose → Diff → Reconcile**-Pipeline:

1. **Compose (Kandidatensicht erstellen)**: Führt alle fünf Ebenen zu einer Kandidatensicht zusammen. Enthält der Store einen veralteten Pfad oder einen Eintrag, der sich nach einem Schlüsselwechsel nicht mehr entschlüsseln lässt, blockiert die Engine niemals den Start; sie protokolliert `CONFIG_STORE_ORPHAN` / `CONFIG_STORE_UNSEALABLE` und fällt sicher auf die tiefere Ebene zurück.
2. **Diff (nach Anwendungsrichtlinie gruppieren)**: Klassifiziert Änderungen gemäß der `apply`-Regel jedes Pfads in sofort wirksames `applied`, Knoten-Neustart `pendingRestart` und Cluster-weiten Neustart `pendingRestartAll` (`bootstrap`-Pfade, ENV-Drift nach dem Start oder strukturelle Wechsel zwischen Objekten und Skalaren werden stets in den ausstehenden Neustart gezwungen).
3. **Reconcile (atomarer Tausch und Benachrichtigung)**: Tauscht den aktiven Snapshot atomar aus und benachrichtigt `subscribe()`-Listener ausschließlich für geänderte Namespaces (Listener dürfen `update()` oder `reload()` nicht re-entrant aufrufen, um Deadlocks auszuschließen).

Zwei Schutzmechanismen bewahren laufende Instanzen vor fehlerhaften Online-Änderungen:

- **Doppelprüfung des Übergangszustands**: Vor dem Festschreiben eines Schreibvorgangs validiert die Engine nicht nur die endgültige Zielsicht, sondern auch den Übergangszustand aus sofort wirksamen `live`-Änderungen und noch nicht neu gestarteten alten `restart`-Werten, um ungültige halb angewendete Zustände zu verhindern.
- **Isolierte defekte dynamische Einträge**: Aktiviert eine benannte Eintragsgruppe `dynamicEntries.isolated: true` (etwa mehrere Authentifikatoren oder Mailer), werden Validierungsfehler eines bereits defekten Datensatzes zu Warnungen herabgestuft, sodass weder der Start noch das Korrigieren unabhängiger gesunder Einträge blockiert wird, während jeder neue ungültige Schreibvorgang weiterhin strikt abgelehnt wird.

### Automatische Schwärzung und verschlüsselte Speicherung

- **Mehrstufige Schwärzung (Defense in Depth)**: Über API-Antworten, CLI-Ausgaben und Validierungsfehler hinweg schwärzt das System automatisch drei Kategorien sensibler Daten – explizit mit `secret: true` markierte Felder, Pfade mit sensiblen Namen (wie `password`, `secret`, `token`, `apiKey`, mit automatischen Ausnahmen für `publicKey`, `*Tokens` und explizit mit `secret: false` markierte Pfade) sowie Zugangsdaten in Datenbank- und URL-Verbindungszeichenketten – und bereinigt sensible Werte auch aus Validator-Fehlermeldungen.
- **Datenbankverschlüsselung und optimistisches Sperren**: `@nocobase/app-plugin-config` speichert Laufzeitkonfigurationen in drei internen Tabellen:

| Tabelle | Aufgabe |
| --- | --- |
| `configEntries` | Speichert Blatt-Überschreibungen anhand des Punktpfads (Klartext in `value`, Chiffretext in `sealedValue`) zusammen mit dem Bearbeiter |
| `configMeta` | Einzelne Zeile für die global monoton steigende `revision`, innerhalb von Transaktionen per Zeilensperre zur Serialisierung von Schreibvorgängen gesichert |
| `configNodes` | Verfolgt Multi-Instanz-Heartbeats, die angewendete `storeRevision`, Hashes der statischen Konfiguration sowie ausstehende Neustart-Einträge |

Vor dem Schreiben in die Datenbank werden sensible Pfade mit dem Anwendungs-Master-Key (`secrets.keys`) per **AES-256-GCM gebunden an den vollständigen Konfigurationspfad** verschlüsselt, sodass Chiffretext nicht zwischen Pfaden verpflanzt werden kann. Jeder Schreibvorgang erfordert eine optimistische Sperre per `expectedRevision` und liefert bei parallelem Konflikt `CONFIG_REVISION_CONFLICT`. Feste Kapazitätsgrenzen und die vollständige Fehlercodeliste finden Sie in der [Konfigurationsreferenz](../reference/configuration.md).

### Multi-Instanz-Synchronisierung und Neustart-Koordination

- **Schlanke Benachrichtigung mit Fallback-Polling**: Nach dem Festschreiben einer Änderung veröffentlicht ein Knoten über den Notifier lediglich ein leichtgewichtiges `{ revision, nodeId }`-Ereignis (**ohne Konfigurationswerte**), das Nachbarknoten zum Aufruf von `reload()` und zum Abrufen des aktuellen Snapshots veranlasst. Standardmäßig arbeitet der integrierte lokale `inProcess`-Notifier mit einem 30-Sekunden-Fallback-Polling (`config.sync.pollIntervalMs`); Cluster-Deployments können einen gemeinsamen Notifier-Adapter für eine Verbreitung im Sekundenbereich einbinden.
- **Drift-Erkennung und Neustart-Orchestrierung**: Knoten melden regelmäßig Heartbeats zusammen mit Hashes der `deployment`-/`env`-Ebenen (ohne Knotenkennungen), sodass Betreiber Abweichungen bei statischen Dateien oder Umgebungsvariablen über `pnpm nocobase config status` auf einen Blick erkennen. Ist ein Neustart-Orchestrator angebunden, wählt `app.config.requestRestart({ scope: 'auto' })` anhand des Online-Knotenzustands automatisch zwischen rollendem und vollständigem Neustart.

## Browser-Isolation und eigene Erweiterungspunkte

### Browser-Laufzeitinjektion und Zweikanal-Isolation

Beim Ausliefern des SPA-Einstiegs-HTML schreibt der Server die XSS-escapete Laufzeitkonfiguration in `<script id="nocobase-runtime-config" type="application/json">` (ohne jemals ein globales Objekt an `window` anzuhängen), strikt getrennt in zwei Kanäle:

- **`config`-Kanal (Shell-Konfiguration)**: Enthält Layout- und Erscheinungsbild-Überschreibungen aus `server/config/client.ts` sowie die zur Laufzeit abgeleiteten Werte `app.basePath` und `api.baseURL` – dadurch lässt sich **exakt derselbe `dist/`-Build ohne erneutes Bauen unter jedem beliebigen `APP_BASE_PATH` deployen**. Im Browser führt `app.config.get()` `Plugin-Client-Config < Host client/config/ < Server client.*` (typsicher über `ClientAppConfig`) zusammen.
- **`public`-Kanal (öffentliche Server-Zulassungsliste)**: Enthält ausschließlich sichere Pfade, die an Server-Feldern explizit mit `public: true` (oder über die Top-Level-Liste `public`) freigegeben wurden, sowie `i18n.defaultLocale`, `app.displayName` und `app.version`; schließt `secret: true` sowohl zur Kompilier- als auch zur Laufzeit aus. Der Browser kann diese Werte ausschließlich über `app.config.public.get(path, defaultValue?)` lesen; ein irrtümlicher Abruf eines öffentlichen Pfads über `app.config.get()` wirft im Entwicklungsmodus direkt einen Fehler.

Das vollständige injizierte JSON-Format und die Frontend-Nutzung beschreibt [Client-Konfiguration](../app/client/configuration.md).

### Eigene Stores, Notifier und Neustart-Orchestratoren

Bei der Anbindung eines externen Konfigurationszentrums (wie Nacos oder Consul) oder des Neustart-Orchestrators einer Hosting-Plattform sind keinerlei Änderungen an den oberen Regeln, der Schwärzung oder der Abstimmungs-Engine erforderlich – registrieren Sie Ihre Implementierung einfach in `ServiceProvider.register()` eines Server-Plugins über diese Container-Tokens:

| Container-Token | Erweiterungsrolle | Zugehöriger Konfigurationsschlüssel |
| --- | --- | --- |
| `configStoreRegistryToken` | Eigene `ConfigStore`-Backend-Factory registrieren (`read` / `write` / `supportsSecrets` / `shutdown`) | `config.store.type` |
| `configNotifierRegistryToken` | Instanzübergreifenden Änderungs-Notifier-Adapter registrieren (mit Deklaration `{ sharing: 'shared' }`) | `config.notifier.adapter` |
| `restartOrchestratorToken` | Neustart-Orchestrierung eines Prozessmanagers oder von Kubernetes anbinden | Wird über `app.config.requestRestart()` aufgerufen |
| `configNodeStatusReaderToken` | Wird automatisch zusammen mit dem aktiven Store für Offline-Abfragen von `config status` gebunden | Folgt `config.store.type` |

Ein minimales Grundgerüst zur Registrierung eines eigenen Stores und eines gemeinsamen Notifiers:

```ts
import {
  configNotifierRegistryToken,
  configStoreRegistryToken,
} from '@nocobase/app-server/config';
import { ServiceProvider } from '@nocobase/service-provider';

export class ExternalConfigProvider extends ServiceProvider {
  override register(): void {
    this.app.container.resolve(configStoreRegistryToken).register(
      'nacos',
      ({ settings }) => createNacosStore(settings.store), // Implementiert ConfigStore
      { requiresDatabase: false },
    );

    this.app.container.resolve(configNotifierRegistryToken).register(
      'nacos',
      ({ namespace, config }) => createNacosNotifier(namespace, config),
      { sharing: 'shared' },
    );
  }
}
```

Setzen Sie anschließend `config.store.type` und `config.notifier.adapter` in `config.yml` auf `'nacos'`, um umzuschalten.

## Weiterführende Dokumentation

- Konfigurationen in Anwendungen deklarieren und lesen: [Server › Konfiguration](../app/server/configuration.md), [Client › Konfiguration](../app/client/configuration.md)
- Vorlagenfreie Plugin-Konfiguration, dynamische Varianten und Migrationen: [Plugins entwickeln › Konfigurationserweiterungen](../plugins/extensions/configuration.md)
- Produktive Einrichtung von `config.yml` und Rotation der Master-Keys: [Handbuch › Anwendungskonfiguration](../../manual/operations/configuration.md)
- Alle 29 Abschnitte der Standardvorlage, Kapazitätsgrenzen und Fehlercodes: [Konfigurationsreferenz](../reference/configuration.md)
- Zweistufiger Serverstart und Phasenbarrieren: [Start-Lebenszyklus](startup-lifecycle.md)
- Drei-Laufzeiten-Plugin-Konfiguration und Beitragsassemblierung: [Plugin-Assemblierung](plugin-assembly.md)
- Online-Konfigurations-Preflight-Publish im verwalteten Hosting: [App-Host-Architektur](app-host.md)
