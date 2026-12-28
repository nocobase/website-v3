---
title: "App-Host-Architektur"
metaDescription: "Tiefgehender Überblick über den Host-Entkopplungsvertrag (AppInstance und AppScope) in NocoBase 3, vier Hosting-Modelle und das Isolationsspektrum, Host-sichere Entwicklungsregeln, Speicherschichtung und On-Demand-Speicherverwaltung des App Host, das Docker-Container-Backend sowie die Enterprise-Remote-Knoten-Architektur."
---

NocoBase 3 entkoppelt die fachliche `Application`-Instanz vollständig von Netzwerk-Portbindung und Prozessüberwachung. Ohne eine einzige Codezeile zu ändern, lässt sich dasselbe von `pnpm build` erzeugte `dist/`-Artefakt als eigenständiger Einzelprozess ausführen, für On-Demand-Hosting in den Open-Source-Multi-App-Host `@nocobase/app-host` einbetten, auf das Docker-Container-Backend umstellen oder über Enterprise-Remote-Knoten von einer zentralen Steuerungsebene aus orchestrieren.

> [!TIP]
> Diese Seite richtet sich an Systemarchitekten und Entwickler, die die Mechanismen des Multi-App-Hostings und Host-sichere Entwicklungsregeln verstehen möchten. Interne Anwendungs-Startphasen und die Reihenfolge der Scope-Bereinigung beschreibt [Start-Lebenszyklus](startup-lifecycle.md). Anleitungen für den Einzelknoten-Produktivbetrieb und Cluster-Deployments finden Sie unter [Deployment](../app/deployment.md). Für den Enterprise-Betrieb von Multi-App- und Multi-Tenant-Plattformen siehe [Multi-App](../../manual/platform/multi-app.md) und [Multi-Tenant-Überblick](../../manual/platform/multi-tenant/overview.md).

## Host-Entkopplungsvertrag und vier Hosting-Modelle

Durch die Abstraktion von Anfrage-Einstiegspunkten und Host-Lebenszyklus-Hooks in zwei Verträge – `AppInstance` und `AppScope` – konzentriert sich Anwendungscode vollständig auf die fachliche Laufzeitlogik, ohne sich an Portbindung oder Hosting-Topologie zu koppeln:

::figure app-host-architecture | Host-Entkopplungsvertrag, vier Hosting-Modelle und Speicherschichtung in NocoBase 3

### Vier Hosting-Modelle und das Isolationsspektrum

Alle vier Modelle führen exakt dasselbe kompilierte Artefakt aus und bilden eine klare Abstufung zwischen Isolationsstärke, Kaltstartlatenz und Dichte pro Maschine:

| Hosting-Modell | Kernpaket / Einstiegspunkt | Edition | Isolationsniveau | Kaltstart und Dichte | Optimaler Einsatzbereich |
| --- | --- | --- | --- | --- | --- |
| **Eigenständiger Einzelprozess** | `server/standalone.ts` | Community | Dedizierter Betriebssystemprozess | Dauerhaft resident (kein Kaltstart), eine App pro Prozess | Standard-Einzel-App-Produktivbetrieb, horizontale Docker- / K8s-Replikate |
| **In-Process-Multi-App-Host** | `@nocobase/app-host` | Community | Kooperative In-Process-Isolation (getrennte Container und Datenvolumes, gemeinsamer Prozess und Modul-Cache) | Kaltstart im Sekundenbereich; hohe Dichte mit Dutzenden bis Hunderten selten genutzter Apps pro Maschine | Internes Multi-System-Hosting, vertrauenswürdige selten oder sporadisch genutzte Apps |
| **Docker-Container-Backend** | `@nocobase/app-host-docker` | Community | Starke Isolation auf Containerebene (getrennte Prozesse und Berechtigungsgrenzen) | Kaltstart auf Containerebene, mittlere Dichte | Nicht vertrauenswürdige Apps, Multi-Tenant-Workloads oder strikte Ressourcen- und Zugangsdaten-Isolation |
| **Remote-Knoten-Daemon** | `@nocobase/app-daemon` | Enterprise-Erweiterung | Serverübergreifende physische / Prozess-Isolation | Elastische Skalierung über mehrere Knoten | Enterprise-Multi-App-Plattformen und mandantenfähige Host-übergreifende Orchestrierung |

### Bidirektionaler `AppInstance`-/`AppScope`-Vertrag und schmale Routenführung

Die Standard-Anwendungsvorlage liefert zwei Server-Einstiegspunkte aus, die sich dieselben Dateien `server/runtime.ts` und `server/app.ts` teilen:

- **Eigenständiger Prozess-Einstiegspunkt (`server/standalone.ts`)**: Erstellt einen eigenen `AppScope`, mountet den öffentlichen Basispfad (optional mit Listener-seitigem `proxy`), startet den Node-HTTP-/WebSocket-Server und lauscht auf Terminierungssignale des Betriebssystems.
- **Eingebetteter Host-Einstiegspunkt (`server/embedded.ts`)**: Exportiert die Standard-Factory `createServer(scope)` und durchläuft `resolveAppRuntime()` → `createApp()` → `startApplicationInScope()` (bindet `app.shutdown()` noch vor dem Anwendungsstart an den Disposer des Host-Scopes).

Beide Kernverträge sind in `@nocobase/app-server/runtime` definiert (App Host importiert lediglich deren Typdeklarationen und koppelt sich niemals an fachliche Laufzeitimplementierungen):

| Vertrag | Eigentümer | Zentrale Bestandteile und Zuständigkeiten |
| --- | --- | --- |
| `AppInstance` | Anwendung (implementiert durch `Application`) | Web-Fetch-Handler `fetch`, Konfigurationszugriff `config`, optionaler Realtime-Handler `websocket` (zwischen Host und App über `@nocobase/app-websocket` geteilt) |
| `AppScope` | Vom Host bereitgestellt | `id`, `basePath`, `mode` (`'embedded' \| 'standalone'`); Lebenszyklus-Hooks `signal`, `onBeforeDestroy()` und `registerDisposer()`; `paths`, `env`, `configPath`, `managedConfig`, `logging` sowie optional `restartOrchestrator` (nur von Einzelknoten-In-Process-Hosts injiziert) |

Die Schritte beim Abbau in umgekehrter Reihenfolge während der Scope-Bereinigung beschreibt [Start-Lebenszyklus](startup-lifecycle.md). App Host begrenzt die Routenzuständigkeit auf exakt zwei Regeln:

- `/<app>/assets/*` liefert `dist/client/assets/*` aus (optional direkt ausgelagert an Nginx, ein CDN oder Objektspeicher);
- `/<app>/*` entfernt das Präfix `/<app>` und leitet an `dist/server/embedded.js` weiter (ein externes `/demo/api/info` erreicht die App als `/api/info`, und WebSocket-Pfade entfernen das Präfix identisch; ist ein dedizierter `hostname` konfiguriert, treffen Anfragen unter dieser Domain direkt an `/` ein).

Wichtig: `dist/client/index.html` ist **keine** statische Host-Fallback-Datei. Das SPA-Einstiegs-HTML erfordert eine dynamische Injektion der Laufzeitkonfiguration sowie das Umschreiben von `publicBasePath`; ebenso werden Auth-Callbacks und Weiterleitungen über `dist/server/embedded.js` verarbeitet.

### Host-sichere Entwicklungsregeln für App- und Plugin-Entwickler

Damit Code sowohl eigenständig als auch sicher eingebettet im App Host läuft (mit Unterstützung für Kaltstarts, Leerlauf-Stopps, Live-Konfigurationsupdates und geordnete Rotation), halten Sie fünf Regeln ein:

1. **Niemals Fachzustand oder geteilte Verbindungen auf oberster Modulebene speichern**: Ein einziger Prozess betreibt mehrere App-Instanzen (und mitunter sogar mehrere Revisionen derselben App); isolieren Sie jede Service-Instanz und jeden Verbindungspool in `Application.container`, statt sich auf modulweite Globals zu stützen.
2. **Niemals von einem dauerhaft residenten Prozess ausgehen**: Gehostete Instanzen können bei Leerlauf jederzeit gestoppt und bei der nächsten Anfrage per Kaltstart neu geladen werden; speichern Sie jeden anfrageübergreifend benötigten Zustand persistent in der Datenbank oder unter `paths.storageDir`.
3. **`dist/client/index.html` niemals über statisches Hosting ausliefern**: Nur gehashte `assets/` gehören in ein CDN; HTML-Einstiegspunkte müssen stets vom Anwendungsserver ausgeliefert werden.
4. **Im eingebetteten Modus niemals auf implizites Einlesen von `.env` verlassen**: Der Host lädt keine `.env`-Dateien aus dem Arbeitsverzeichnis; Umgebungsvariablen werden explizit über `scope.env` injiziert.
5. **Jede externe Ressource in Teardown-Hooks einhängen**: Geben Sie Timer, Queue-Consumer, Abonnements und eigene Verbindungen stets in `ServiceProvider.shutdown()` oder `scope.registerDisposer()` frei, damit Leerlauf-Stopps und Host-Rotationen niemals Handles lecken.

## Speicherschichtung und zwei Betriebsmodi

`@nocobase/app-host` trennt unveränderlichen Code, veränderliche Datenvolumes und Steuerungsebenen-Zustand in vier Verzeichnisse mit unabhängigen Lebenszyklen (dargestellt in der unteren Hälfte des obigen Architekturdiagramms) und erzwingt strikte Sicherheitsprüfungen für Archive:

- **Archivprüfung und sicheres Entpacken (`apps/artifacts/`)**: Unterstützt lokales Dateisystem oder S3-Objektspeicher. Archive werden vor dem Entpacken gescannt, um Symlinks, Spezialdateien, absolute Pfade, `..`-Traversal sowie reservierte Metadatenpfade abzuweisen; Hashing und Entpacken laufen seriell in einem Worker mit Leerlauf- und Gesamt-Timeouts sowie automatischem Lese-Retry.
- **Inhaltsadressierte Revisionen und sofortiges Rollback (`apps/revisions/`)**: Archive werden per SHA-256 verifiziert und in `<appId>/<sha256>/` entpackt; die aktive Version wird über einen atomaren `.active-revision`-Zeiger umgeschaltet. Laufende Instanzen bleiben unberührt an ihr Start-Revisionsverzeichnis gebunden; die 3 jüngsten Revisionen bleiben für sofortige Rollbacks erhalten, während ältere Revisionen im Hintergrund bereinigt werden.
- **Isolation von Datenvolumes und Backups (`apps/volumes/`)**: Trennt Konfigurationsdateien, Anwendungs-`storage/` und Laufzeit-Logs pro `<appId>/`. In-Process-`backups/` liegen außerhalb von `storage/`, damit sich Backups niemals selbst verschachteln, und bleiben erhalten, selbst wenn eine App in den Ruhezustand (`dormant`) wechselt und ihren entpackten Code entfernt.

Der Host sperrt seinen Betriebsmodus beim Start über `APP_HOST_MODE` (oder `host.mode`) für die gesamte Prozesslebensdauer; **ein Managed-Host fällt bei Verbindungsabbruch zur Steuerungsebene niemals stillschweigend auf lokale Verzeichniserkennung zurück**:

- **Standalone-Modus (Standard)**: Scannt das lokale Revisionsverzeichnis nach `<appId>`-Einträgen und startet jede App erst bei der ersten Anfrage (Lazy-Start).
- **Managed-Modus**: Entwickelt für Plattform-Steuerungsebenen. Sein HTTP-Port stellt lediglich minimale Liveness- und Readiness-Probes ohne Verwaltungs-APIs bereit; sämtliche Orchestrierungsbefehle laufen über einen authentifizierten Node-IPC-Kanal, den `AppHostSupervisor` aufbaut. Dieser startet abgestürzte Kindprozesse mit exponentiellem Backoff automatisch neu und spielt den letzten Deployment-Satz erneut ein.

Der Managed-Modus stellt fünf zentrale Steuerungsebenen-Fähigkeiten bereit:

| Steuerungsebenen-Fähigkeit | Kernmechanismus |
| --- | --- |
| **`HostScope`-Isolation** | Deployment-Sätze und Spezifikationen sind an einen isolierten Scope gebunden; Scope-übergreifende Operationen werden unmittelbar abgewiesen, und Pull-Zugangsdaten werden niemals in App-Definitionen oder auf die Festplatte geschrieben |
| **Idempotente `operationId` und Journal** | Deployments, Backups und Wiederherstellungen innerhalb eines Scopes laufen pro `operationId` höchstens einmal und persistieren Ergebnisse unter `control/`, sodass ihr Status über Neustarts hinweg abfragbar bleibt |
| **Inkrementelle und partielle Wiederherstellung** | Baut die Registry beim Start aus lokal installierten Revisionen wieder auf, ohne Archive erneut herunterzuladen oder zu entpacken; unterstützt partielle Wiederherstellung, um einzelne fehlerhafte Einträge zu isolieren, ohne gesunde Apps zu beeinträchtigen |
| **Online-Konfigurations-Preflight-Publish** | Führt `config.preview()` in einer App-spezifischen Queue aus (unterstützt reines Live-Publish oder vollständiges Publish), sichert vorherige Konfigurationen vor dem Schreiben automatisch und rollt bei einem Reload-Fehler automatisch zurück (zugrunde liegende Abstimmung siehe [Konfiguration laden](configuration-loading.md)) |
| **Host-orchestrierte Backups und Wiederherstellungen** | Ruft die eigenen CLI-`backup`-Befehle der App auf, prüft Archivintegrität und Konfigurationskonsistenz vor der Wiederherstellung online und unterstützt `--files-only` für Apps mit externen eigenständigen Datenbanken |

## On-Demand-Aktivierung, Speicherbudgetierung und geordnete Rotation

Um Dutzende bis Hunderte selten genutzter Apps zuverlässig innerhalb begrenzten Arbeitsspeichers zu hosten, vereint App Host Zustandsübergänge, Kaltstart-Sturmschutz und Speicherverwaltung:

::figure app-host-lifecycle-budget | On-Demand-Vier-Zustands-Lebenszyklus und Speicherbudget-Steuerung des App Host

### Vier-Zustands-Lebenszyklus und Schutz vor Kaltstart-Stürmen

Eine Hintergrund-Verdrängungsschleife (standardmäßig alle 60 Sekunden) steuert Apps durch vier Zustände: `dormant` (nur Managed-Modus: löscht entpackten Code bei Erhalt der Datenvolumes; Anfragen nach statischen Assets entpacken Dateien bei Bedarf neu, ohne die Laufzeit zu starten), `stopped` (stoppt die Instanz, behält entpackten Code bei), `starting` und `running`. Laufende HTTP-Anfragen, offene WebSockets, `activation: 'eager'` oder `idleTtlMs: 0` nehmen eine App vom Leerlauf-Stopp aus.

Drei Schutzmechanismen sichern das Kaltstart-Fenster ab:

- **Differenzierte Wartezeiten für Browser und API**: Browser-Seitenaufrufe warten `activationHoldMs` (Standard 1,5 Sekunden), bevor sie eine sich automatisch aktualisierende 503-Warteseite erhalten; API-Anfragen und WebSockets warten bis zu `activationWaitMs` (Standard 60 Sekunden), bevor 503 mit `Retry-After` zurückgegeben wird.
- **Fehler-Kurzschluss**: Nach einer fehlgeschlagenen Aktivierung werden 10 Sekunden lang direkt Fehlerantworten zurückgegeben, damit Wiederholungsspitzen keinen Ansturm auslösen.
- **Schutz vor abgelehntem Aufwecken**: Anfragen mit Antwort `401` oder `403` aktualisieren den Zeitstempel der letzten Aktivität nicht. Sobald eine App wegen Leerlauf gestoppt wurde, erhält Hintergrund-Polling mit `Authorization`- oder `X-API-Key`-Zugangsdaten, die einer vorherigen Ablehnung entsprechen, direkt 503 mit `Retry-After`, anstatt die App wiederholt aufzuwecken. Der Host hält lediglich eine begrenzte In-Memory-Menge von SHA-256-Fingerabdrücken vor und nutzt sie niemals als Authentifizierungs-Cache.

### Serielle Speicherbudget-Zulassung und zweistufige Kapazitätssteuerung

In-Process-Kaltstarts laufen **seriell**, erfassen vor dem Laden von Modulen den aktuellen Speicherverbrauch und **erzwingen niemals eine Garbage Collection** – gesteuert über `host.memoryBudget`:

| Parameter | Standard | Aufgabe |
| --- | --- | --- |
| `targetRatio` | `0.7` | V8-Heap-Budgetquote; erfordert `heapUsed + appMemoryMb <= heapLimit * targetRatio` |
| `appMemoryMb` | `320` | Pro Kaltstart reservierte Speicherreserve (MiB) |
| `reserveMb` | `0` | Zusätzliche Reserve für Betriebssystem und Hauptprozess (kombiniert cgroup-bewussten verfügbaren Speicher und Linux `MemAvailable`) |
| `rssBudgetMb` | `0` | Optionale Prozess-RSS-Obergrenze (wird unabhängig geprüft, sobald ungleich null) |
| `startupTimeoutMs` | `120000` | Timeout für einen einzelnen Kaltstart (ms) |
| `maxPendingStarts` | `32` | Maximale Gesamtzahl laufender und eingereihter Kaltstarts |
| `maxActiveApps` | nicht gesetzt | Optionale Obergrenze gleichzeitig aktiver Apps |

Bei erschöpfter Kapazität greifen nacheinander zwei Steuerungsschichten:

1. **Sichere Leerlauf-Verdrängung (`host.evictIdleOnCapacity`, standardmäßig aktiv)**: Verdrängt zuerst die am längsten ungenutzte sichere Leerlauf-App (ausgenommen kürzlich aufgerufene Apps, Apps mit laufenden Anfragen oder offenen WebSockets, startende Apps sowie residente Apps); reicht die Kapazität weiterhin nicht aus, wird 503 `APP_CAPACITY_EXCEEDED` mit `Retry-After` zurückgegeben.
2. **Geordnete Host-Rotation (`prepareRotation`)**: Node.js kann importierte ESM-/CJS-Modul-Caches nicht wieder entladen, sodass das Stoppen von Apps allein nicht den gesamten Speicher freigibt. Sobald die Steuerungsebene wiederholt Speicherablehnungen zusammen mit angesammelten inaktiven geladenen Revisionen beobachtet, pausiert sie das Laden neuer Revisionen, ruft `prepareRotation` auf, um das Ingress-Lease synchron zu sperren und laufende Antworten abzuarbeiten (neue Anfragen erhalten 503 mit `Retry-After`), und stellt nach dem Neustart inkrementell pro Scope wieder her – abgesichert durch Ratenbegrenzungen gegen Oszillation.

## Docker-Container-Aktivierungsbackend

`@nocobase/app-host-docker` tauscht das Aktivierungsbackend gegen isolierte Docker-Container aus und übernimmt dabei vollständig die State Machine des App Host, On-Demand-Start/-Stopp, Ruhezustand (`dormant`) und Backup-Orchestrierung:

- **Minimalprinzip und Zugangsdaten-Isolation**: Da das Docker-Backend lokale Docker-Engine-Zugangsdaten hält, ist **das Teilen desselben Host-Prozesses mit nicht vertrauenswürdigen In-Process-Apps standardmäßig untersagt** – betreiben Sie es produktiv als dedizierten `app-host-docker`-Prozess. App-Container mounten niemals den Docker-Socket, legen alle Linux Capabilities ab, laufen mit `no-new-privileges` und erhalten nur benötigte Umgebungsvariablen; Registry-Pull-Zugangsdaten werden niemals auf die Festplatte oder in App-Definitionen geschrieben.
- **Zweitopologie-Erreichbarkeit und unterbrechungsfreies `start-first`-Deployment**: Läuft der Host direkt auf dem Host-Betriebssystem, binden Container ausschließlich auf `127.0.0.1` an ephemeren Ports; läuft der Host selbst in einem Container derselben Engine, tritt er automatisch dem gemeinsamen Netzwerk `nb-apps` bei, um Container-Port `13000` direkt zu erreichen. Deployments ziehen vorab in der CI gebaute Images strikt anhand des Plattform-Digests (niemals lokal auf dem Host bauen), starten den neuen Container neben dem alten, prüfen `<basePath>/api/healthz` und Erreichbarkeit, schalten den Traffic atomar um und leeren und entfernen anschließend den alten Container (bis zu 3 historische Images pro App bleiben erhalten).
- **Einheitlicher Ingress, Übernahme nach Neustart und Einmal-Backups**: Der Host selbst fungiert als streamender HTTP- und WebSocket-Reverse-Proxy sowohl für pfadbasiertes als auch für Subdomain-Routing. Beim Beenden führt der Host ein `detach` durch, sodass Container nahtlos weiterlaufen, und der nächste Host übernimmt gesunde Container anhand deterministischer Benennung direkt wieder. Backups, Wiederherstellungen und Löschungen laufen in Einmal-Containern mit dem passenden Release-Image und werden nach Abschluss entfernt (Backup-Löschungen laufen ohne Netzwerkzugriff und mounten ausschließlich das dedizierte Backup-Volume).

## Enterprise-Remote-Knoten-Daemon (App Daemon)

> [!NOTE] Enterprise-Erweiterung
> `@nocobase/app-daemon` ist die knotenübergreifende Hosting-Komponente für Enterprise-Multi-App- und Multi-Tenant-Plattformen. Sie läuft auf entfernten Linux- oder macOS-Servern (erfordert Node.js 24+), überwacht auf jedem Server einen verwalteten In-Process-App-Host und ermöglicht der Hauptanwendung (Main App), Unteranwendungen und Mandanten-Instanzen rechnerübergreifend zu orchestrieren.

Ihre zentralen Architekturgarantien umfassen vier Bereiche:

- **Einmal-Token-Registrierung und Drei-Adressen-Trennung**: Der Installer prüft das Archiv und registriert den Knoten mithilfe eines Einmal-Tokens (niemals auf die Festplatte geschrieben). Die Konfiguration trennt sauber die lokale Host-Listen-Adresse, die von der Hauptanwendung erreichbare interne Steueradresse sowie die öffentliche Benutzeradresse; der Verwaltungsverkehr läuft über einen authentifizierten HTTPS-/WSS-Kanal.
- **Exklusive Volume-Sperre gegen Split-Brain beim Neustart**: Der verwaltete Host-Kindprozess hält für seine gesamte Lebensdauer eine exklusive Sperre auf dem Speichervolume. Nach einem Daemon-Absturz und Neustart wartet er, bis Sperre und Operationsjournal freigegeben sind – und verweigert bei Timeout den Start, sodass niemals zwei Prozesse gleichzeitig dasselbe Datenverzeichnis beschädigen können.
- **Koordination von Ressourcen, Speicher und Backups**: Meldet regelmäßig Host-CPU, cgroup-bewussten Arbeitsspeicher, Festplatte und Speichernutzung pro Instanz an die Hauptanwendung, erkennt automatisch lokale Datenbank-Client-Tools (PostgreSQL, MySQL, MariaDB) und unterstützt Remote-Übertragungen von Backup-Archiven sowie Live-Updates für Knoten-Kapazitätsverdrängungsrichtlinien.
- **Kontrollierte Rotation und sichere automatische Updates**: Unterstützt durch die Steuerungsebene orchestrierte Host-Rotationen, sobald keine Schreiboperationen aktiv sind, und **kurzzeitige Unterbrechungen des Verwaltungskanals allein beeinträchtigen niemals laufenden Mandanten-Traffic**; unterstützt geplante automatische Versionsupdates mit zufälligem Jitter unter Beibehaltung der Vorgängerversion und rollt automatisch auf das vorherige Release zurück (unter Überspringen der fehlerhaften Version), falls der neue Host nicht startet.

## Weiterführende Dokumentation

- Interne Anwendungs-Startphasen und Reihenfolge der Scope-Bereinigung: [Start-Lebenszyklus](startup-lifecycle.md)
- Fünfstufige Konfigurationszusammenführung, `config.preview()` und Live-Reload: [Konfiguration laden](configuration-loading.md)
- Produktionsvertrag für Einzelknoten, Umgebungsvariablen und Cluster-Deployment: [Deployment](../app/deployment.md)
- Kernpakete und Übersicht kommerzieller Plugins: [Kernpakete und Plugins](../reference/packages-and-plugins.md)
- Leitfaden zur Enterprise-Multi-App-Plattform: [Handbuch › Multi-App](../../manual/platform/multi-app.md)
- Mandanten-Isolation und Betrieb von Remote-Knoten in Enterprise: [Handbuch › Multi-Tenant](../../manual/platform/multi-tenant/overview.md)
