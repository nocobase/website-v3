---
title: "Start-Lebenszyklus"
metaDescription: "Tiefgehender Überblick über den fünfstufigen ServiceProvider-Lebenszyklus und globale Phasenbarrieren in NocoBase 3, Startsequenzen für Server-, Client- und CLI-Laufzeitumgebungen, Host-Slots, Fehler-Rollback und geordnetes Herunterfahren."
---

NocoBase 3 trennt eine Anwendung anhand der Ausführungsumgebung in drei Laufzeitumgebungen – Server, Client und CLI – und entkoppelt Service-Assemblierung, Anwendungsstart und Host-Portbindung über klare Grenzen. Sowohl der Server als auch der Client nutzen dasselbe Phasenbarrieren-Modell aus `@nocobase/service-provider`, sodass exakt dieselbe `Application`-Instanz in einem eigenständigen Prozess, innerhalb eines verwalteten Hosts, über CLI-Befehle oder in portlosen Testumgebungen laufen kann.

> [!TIP]
> Diese Seite richtet sich an Entwickler, die die zugrunde liegenden Start- und Abschaltmechanismen verstehen, Probleme bei der Startreihenfolge analysieren oder eigene `ServiceProvider` schreiben möchten. Schritt-für-Schritt-Anleitungen zur Entwicklung von Anwendungs-Services finden Sie unter [Server-Services und Container](../app/server/services-and-container.md) sowie [Client-Services und Container](../app/client/services-and-container.md). Einzelheiten zur Container-State-Machine und zu Token-Identitätsregeln finden Sie unter [Dependency-Injection-Container](dependency-injection.md). Informationen zum Multi-App-Prozess-Hosting bietet [App-Host-Architektur](app-host.md).

## `ServiceProvider`-Lebenszyklus und Phasenbarrieren

Ein `ServiceProvider` bindet Service-Registrierung und Ressourcen-Lebenszyklus über fünf Standardmethoden (`register`, `boot`, `start`, `ready`, `shutdown`) in die Anwendung ein. `ServiceProviderRegistry` erzwingt eine **globale Phasenbarriere** über alle registrierten Provider hinweg:

- **Übergang erst, nachdem alle Provider die Phase passiert haben**: Die Registry führt die aktuelle Phase in Registrierungsreihenfolge für **jeden** Provider aus, bevor sie zur nächsten Phase übergeht – sie durchläuft also nicht alle vier Startmethoden eines einzelnen Providers, bevor der nächste beginnt;
- **Registry wird ab Startbeginn eingefroren**: Nach dem Eintritt in `registerAll()` lassen sich keine Provider mehr dynamisch hinzufügen, und doppelte Provider-Namen werden abgewiesen;
- **Herunterfahren und Rollback in umgekehrter Reihenfolge**: Später registrierte fachliche Services werden stets vor der zugrunde liegenden Infrastruktur (etwa Datenbank oder Konfigurations-Store) heruntergefahren, wobei Einträge im Zustand `new` oder bereits im Zustand `shutdown` übersprungen werden.

::figure service-provider-lifecycle | ServiceProvider-Lebenszyklus und globale Phasenbarrieren in NocoBase 3

Zuständigkeiten und Grenzen der fünf Lebenszyklus-Hooks im Überblick:

| Hook | Ausführungsmodus | Zeitpunkt | Kernaufgaben | Strikte Grenzen |
| --- | --- | --- | --- | --- |
| `register()` | Synchron | Erste Phase des Starts | Services über `instance()` / `singleton()` binden sowie Erweiterungspunkte wie Konfigurations-Stores oder Notifier registrieren | Kein asynchrones I/O; beschreibbare Konfigurationsabschnitte auf dem Server niemals vorzeitig lesen |
| `boot()` | Asynchron | Nachdem alle `register()`-Aufrufe abgeschlossen sind | Abhängigkeiten auflösen, externe Verbindungen öffnen, die vollständige effektive Konfiguration lesen, Queue-Handler registrieren oder Konfigurations- und Domänenereignisse abonnieren | Auf dem Server werden `database` und die Anbindung des Konfigurations-Stores zuerst abgeschlossen, bevor fachliche Provider laufen |
| `start()` | Asynchron | Nachdem Host-Slots (Routen-Assemblierung oder Einfrieren der Render-Konfiguration) abgeschlossen sind | Queue-Consumer, Scheduler, langlebige Listener sowie die Client-Synchronisierung der Dokument-Locale starten | Alle Services haben `boot()` abgeschlossen und Routen bzw. Render-Konfiguration sind finalisiert |
| `ready()` | Asynchron | Nachdem alle `start()`-Aufrufe abgeschlossen sind | Post-Start-Hooks und Abschlussarbeiten ausführen, für die alle Services betriebsbereit sein müssen | Signalisiert ausschließlich interne Anwendungsbereitschaft, nicht dass externe Netzwerkports lauschen |
| `shutdown()` | Rückwärts asynchron | Geordnetes Herunterfahren oder automatisches Rollback bei Startfehlern | Timer stoppen, Listener abmelden und eigene, von diesem Provider erstellte Verbindungen schließen | `resolveIfCreated()` verwenden, um beim Herunterfahren keine Instanziierung auszulösen; nur eigene Ressourcen schließen, partielle Initialisierung tolerieren und Fehler niemals unterdrücken |

Zwischen `bootAll()` und `startAll()` fügt jede Laufzeitumgebung ihren eigenen **Host-Slot** ein: Der Server assembliert HTTP-Middleware und Routenbaum, während der Client seine Render-Konfiguration einfriert und die Laufzeitvalidierung ausführt. So werden Anwendungsverträge gesperrt, bevor Hintergrund-Worker oder das erste Rendering beginnen.

## Drei Laufzeitumgebungen und Startsequenz

Jede Laufzeitumgebung besitzt ein eigenes Prozessmodell und eine eigene Startstrategie, wahrt dabei aber eine strikte Isolation über die Grenze zwischen Serverprozess und Browser hinweg (jede Laufzeitumgebung besitzt einen unabhängigen Container; Speicherobjekte werden niemals über das Netzwerk geteilt):

| Laufzeitumgebung | Kernpaket und Einstiegsklasse | Host-Umgebung | Startmodus und Zuständigkeiten |
| --- | --- | --- | --- |
| Server | `@nocobase/app-server` (`Application`) | Node.js-Prozess | Führt Start-Prüfungen, zweistufiges `bootAll` (Datenbank und Konfigurations-Store zuerst), Routen-Assemblierung, Start von Hintergrunddiensten und fehlertolerante Beispieldaten-Erzeugung aus |
| Client | `@nocobase/app-client` (`ClientApplication`) | Browser-Seite | Parst die injizierte Initialkonfiguration, startet Services über eine State Machine, friert die Render-Konfiguration ein und übergibt an React zum Mounten des Root-Elements |
| CLI | `@nocobase/app-cli` (`AppCommand`) | Terminal-Prozess | Ermittelt das Anwendungs-Wurzelverzeichnis, schneidet den Befehlsbaum nach Ausführungsumgebung zu und erzeugt eine Server-`Application` erst bei Bedarf, wenn ein Befehl explizit `withApp()` aufruft |

::figure startup-lifecycle | Server-Startablauf und Grenzen der drei Laufzeitumgebungen in NocoBase 3

### Server: Geschichtete Assemblierung, fünfstufiger Start und Host-Grenzen

Der Server unterteilt seine Ausführungspipeline in drei Schichten: **Laufzeit-Assemblierung** → **interner Anwendungsstart** → **Host-Portbindung**.

1. **Laufzeit-Assemblierung**: `server/runtime.ts` ruft `defineAppRuntime()` auf, um Konfiguration, Plugins, Anwendungs-Provider, Routen und Overrides zu deklarieren; `resolveAppRuntime()` löst Pfade, Umgebungsvariablen und Deployment-Quellen in einen Laufzeitkontext auf; `createApp()` instanziiert `Application` (deren Konstruktor integrierte Framework-Provider für Mail-Sender-Factory, Konfigurations-Store und Notifier, Root-Router sowie Standard-Realtime-Transport vorregistriert) und sammelt Plugin- sowie Anwendungsbeiträge ein; abschließend registriert `startApplicationInScope(scope, app)` einen deduplizierten `app.shutdown()`-Disposer am Host-Scope, bevor `await app.start()` aufgerufen wird.
2. **Interner Anwendungsstart (fünf Kernschritte)**: Der erste Aufruf von `app.start()` speichert `startPromise` zwischen (Memoisierung) und durchläuft strikt diese fünf Schritte:

| Phase | Kernaktionen | Begründung und Einschränkungen |
| --- | --- | --- |
| 1. Start-Prüfungen | `validateConfig({ storeIndependent })` und `enterRunningApplication(paths)` | Wenn ein Konfigurations-Store unterstützt wird, werden zunächst nur `bootstrap`-Regeln geprüft (`error` blockiert den Start sofort; Warnungen werden zurückgestellt). Prüft `config.raw()` ohne vorzeitige Lesezugriffe auf die Abschnitte `drive` oder `database`; sind sie vorhanden, wird eine gemeinsame Speichersperre angefordert und bei laufender Backup-Wiederherstellung sofort `RESTORE_IN_PROGRESS` ausgelöst |
| 2. Synchrone Registrierung | `registerProviders()` | Ruft `providerRegistry.registerAll()` auf, um die Registry einzufrieren; bei Verwendung des Standard-WebSocket-Handlers mit gebundenem Root-Router werden Realtime-Routen synchron registriert. Ist kein Konfigurations-Store konfiguriert, läuft unmittelbar danach `registerLocales()` |
| 3. Zweistufiges `bootAll` | `bootAll({ first: '@nocobase/app-server/database', afterFirst })` | Da der Standard-Konfigurations-Store in der Anwendungsdatenbank liegt, muss der Datenbank-Provider zuerst `boot()` ausführen, um Verbindungen herzustellen und Migrationen anzuwenden. Anschließend führt `afterFirst` `attachConfigStore()` (Anbinden des Stores und vollständige Konfigurationsvalidierung) gefolgt von `registerLocales()` (Festlegen der Standardsprache) aus. Schließlich führen alle übrigen Provider `boot()` der Reihe nach aus und zurückgestellte Start-Konfigurationswarnungen werden protokolliert (Details zum zweiphasigen Laden siehe [Konfiguration laden](configuration-loading.md)) |
| 4. Slot zur Routen-Assemblierung | `registerRoutes()` | Läuft nach `boot()` und vor `start()`, damit Routen-Factories sicher gebootete Services und die vollständige Konfiguration lesen können, während die Routentabelle vor Hintergrundaufgaben oder eingehendem Traffic gesperrt wird. Erzwingt Prüfungen auf doppelte Routen und die Override-Planung vor dem Mounten und bindet `/api` (inklusive `/swagger` und `/cli`) vor Root-Routen ein, damit SPA-Catch-alls niemals unbekannte API-Pfade verschlucken. Details zu Middleware und Overrides siehe [Plugin-Assemblierung](plugin-assembly.md) und [HTTP-API-Spezifikation](../reference/http-api.md) |
| 5. Start, Ready und Beispieldaten | `startAll()` → `readyAll()` → Abonnementprüfung → `buildSampleData()` | Startet Queues, Scheduler und Event-Listener, prüft auf Konfigurationswarnungen, falls ein Live-Update-Abonnement ohne Listener deklariert wurde, und erzeugt Beispieldaten über `sampleDataToken`. Fehler bei Beispieldaten protokollieren lediglich einen Fehler und blockieren den Start niemals; sie lassen sich später mit `nocobase db sample` erneut ausführen |

3. **Anfrage-Einstiegspunkte und Grenze zur Host-Portbindung**: `Application` stellt Host-neutrale Schnittstellen `app.fetch` und `app.websocket` bereit, die vor dem Weiterleiten von Anfragen automatisch `await this.start()` ausführen. Da beide dieselbe zwischengespeicherte `startPromise` teilen, warten gleichzeitige frühe Anfragen auf denselben Startdurchlauf. `Application` selbst öffnet keine TCP-Ports und registriert keine Betriebssystem-Signal-Listener – Portbindung, HTTP-Server, WebSocket-Upgrades und Prozessverwaltung liegen vollständig beim Host (etwa dem eigenständigen Prozess `server/standalone.ts` oder dem verwalteten Hosting `@nocobase/app-host`; siehe [App-Host-Architektur](app-host.md) und [Überblick über das Produktions-Deployment](../../manual/operations/deployment/overview.md)).

### Client: State Machine, Einfrieren der Konfiguration und React-Rendering-Grenze

Im Browser parst der Client die kontrolliert injizierte Konfiguration, startet Frontend-Services und friert die Render-Konfiguration ein. Die Kontrolle wird erst dann an React übergeben, wenn sämtliche Stufen den Zustand `started` erreicht haben:

1. **Injizierte Initialkonfiguration parsen**: `resolveAppRuntime()` liest die Payloads für Shell (`config`) und öffentliche Zulassungsliste (`public`) aus `<script id="nocobase-runtime-config" type="application/json">` im DOM (pro DOM-Element gecacht, um wiederholtes Parsen zu vermeiden), erstellt `AppClientConfig` und `I18nRuntime` und führt Anwendungs- sowie Plugin-Provider, Routen und UI-Erweiterungen zusammen.
2. **Sechs-Zustands-State-Machine und Einfrieren der Konfiguration**: `ClientApplication` registriert seinen integrierten Kern-Provider vorab (dieser liefert `apiClientToken`, `realtimeClientToken`, die Synchronisierung der Dokument-Locale sowie den Verbindungsabbau beim Herunterfahren) und verwaltet sechs Zustände: `created`, `starting`, `started`, `failed`, `shutting-down` und `shutdown`. Ein Aufruf von `app.start()` führt `registerAll()` → `bootAll()` → `Object.freeze(createRenderConfig(this))` → `runtime.validate?.(this)` → `startAll()` → `readyAll()` aus und wechselt anschließend in `started`. Der Zugriff auf `app.renderConfig` vor `started` löst sofort einen Fehler aus.
3. **React-Mount-Grenze und Test-Router**: Der Frontend-Einstiegspunkt wartet auf den erfolgreichen Abschluss von `await app.start()`, bevor `<AppClientRoot app={app} />` gemountet wird; wirft Start oder Mounting einen Fehler, wird die Anwendung heruntergefahren und die Fehlerseite gerendert. Innerhalb von `AppClientRoot` verschachtelt der Baum `BrowserRouter` → `AppClientProviders` (mit `ClientApplicationContext`, `NavigationGuardProvider`, geordneten `reactProviders` und einem isolierten `QueryClient`) → Routenbaum. Da `AppClientRoot` bereits `BrowserRouter` enthält, sollten Tests mit eigenem Router (etwa `MemoryRouter`) direkt `AppClientProviders` mounten. Siehe [Seiten und Menüs](../app/client/pages-and-menus.md) und [Tests](../plugins/delivery/testing.md) für Seitendeklarationen und Client-Test-Helper.

### CLI: Wurzelverzeichnis-Erkennung, Befehlszuschnitt und Lazy-Start

`@nocobase/app-cli` bündelt integrierte Befehle sowie Anwendungs- und Plugin-Befehle in einem einzigen Befehlsbaum mit einem zentralen Entwurfsziel: **Niemals die Kosten eines vollständigen Serverstarts zahlen, wenn ein Befehl ihn nicht benötigt**.

- **Wurzelverzeichnis-Erkennung und Befehlszuschnitt**: `runAppCli()` ermittelt das Zielverzeichnis in fester Prioritätsreihenfolge – `options.root` (gebaute Artefakte lokalisieren sich selbst ohne globale CLI oder `pnpm`) > `NOCOBASE_APP_ROOT` (benennt das Anwendungsverzeichnis explizit und bewahrt zugleich das `cwd` des Aufrufers, damit relative Flag-Pfade korrekt aufgelöst werden) > Aufwärtssuche ab `process.cwd()` bis zur nächsten `package.json` – und klassifiziert es über das Feld `nocobase`:

| Erkennungsbedingung | Standorttyp (`AppLocationKind`) | Geladener Befehlsumfang |
| --- | --- | --- |
| `nocobase.buildTarget` vorhanden | `deployment` (gebautes `dist/`-Artefakt) | Lädt ausschließlich Laufzeitbefehle und Laufzeit-`commands` von Plugins; schließt Entwicklungsthemen und Plugin-Entwicklungsbefehle automatisch aus |
| `nocobase.templateKind` vorhanden | `source` (Quellcode-Workspace) | Lädt sowohl Laufzeit- als auch Entwicklungsbefehle sowie Plugin-Entwicklungsbefehle |
| Keines von beiden vorhanden | `none` (außerhalb einer Anwendung) | Schließt Themen aus, die einen Anwendungskontext erfordern, und behält nur eigenständige Befehle oder Befehle mit explizitem Ziel bei |

- **Dreistufige Lazy-Initialisierung über `AppCommand.withApp()`**: Befehlserkennung, Befehlsauflistung, `--help` und das Lesen von `this.rootDir` verursachen keinerlei Initialisierungsaufwand und erzeugen weder `Application` noch Datenbankverbindungen (Befehlsmodule müssen daher Datenbank- oder Netzwerk-Nebeneffekte auf oberster Modulebene vermeiden). Befehle, die die Anwendung benötigen, rufen `this.withApp(async ({ app, env }) => ...)` auf, um bei Bedarf eine **ungestartete** `Application` zu erzeugen:
  - Nur Konfiguration lesen oder leichtgewichtige Services auflösen: `app.registerProviders()` aufrufen und bei Bedarf `app.attachConfigStore()` ergänzen, um aus einer bereits migrierten Datenbank zu lesen;
  - Vollständigen Lebenszyklus oder Hintergrunddienste nutzen: `await app.start()` aufrufen.
- **Automatische Bereinigung und Fehlerschutz**: Unabhängig davon, ob der Callback erfolgreich abschließt oder einen Fehler wirft, führt `withApp()` stets `app.shutdown()` (auch für teilweise konstruierte Instanzen nach Fehlern während der Erstellung) gefolgt von `runtime.scope.destroy()` aus. Fehler während der Bereinigung werden über `onCleanupFailure` als Warnungen protokolliert, sodass sie weder einen erfolgreichen Befehl scheitern lassen noch den ursprünglichen fachlichen Fehler verdecken. Details zur Entwicklung und Befehlsübersicht finden Sie unter [App-Befehle schreiben](../app/cli/app-commands.md), [CLI-Erweiterungen](../plugins/extensions/cli.md) und [CLI-Referenz](../reference/cli.md).

## Fehler-Rollback, Scope-Bereinigung und geordnetes Herunterfahren

Schlägt der Start unterwegs fehl oder empfängt der Host ein Abschaltsignal, koordinieren Registry, Host-Scope und Anwendungsinstanz den Abbau belegter Ressourcen in umgekehrter Reihenfolge.

### Automatisches Rollback in `ServiceProviderRegistry.shutdownAfterFailure`

- **Rollback der asynchronen Serverphasen**: Wirft innerhalb von `ServiceProviderRegistry` eine der Methoden `bootAll()` (einschließlich des `first`-Providers, des `afterFirst`-Callbacks oder eines beliebigen weiteren Providers), `startAll()` oder `readyAll()` einen Fehler, markiert die Registry sowohl den fehlgeschlagenen Eintrag als auch sich selbst als `failed` und ruft anschließend `shutdownAfterFailure(startupError)` auf, um `shutdown()` in umgekehrter Reihenfolge auszuführen. Einträge im Zustand `new` oder `shutdown` werden übersprungen. Wirft das Rollback selbst einen Fehler, wird ein `AggregateError` mit `[startupError, shutdownError]` ausgelöst; verläuft das Rollback fehlerfrei, wird der ursprüngliche `startupError` erneut geworfen.
- **Vollphasen-Rollback auf dem Client**: `ClientApplication.startApplication()` umschließt den gesamten Startpfad – einschließlich `registerAll()` und `createRenderConfig()` – mit einem äußeren Fehlerhandler, der in den Zustand `failed` wechselt und exakt dieselben Rückwärts-Rollback- und `AggregateError`-Aggregationsregeln anwendet.

### `AppScopeLifecycle` und Bereinigung des Host-Scopes

Abbruchsignale auf Host-Ebene und die Bereinigung externer Ressourcen auf dem Server werden von `AppScopeLifecycle` verwaltet. `scope.destroy()` ist über `onceAsync` dedupliziert, sodass mehrfache Aufrufe denselben Abschaltdurchlauf teilen, und konvergiert in vier Schritten (sobald die Bereinigung begonnen hat, dürfen keine neuen Hooks mehr registriert werden):

1. Ruft `abortController.abort(abortReason)` auf, um alle asynchronen Aufgaben, die `scope.signal` beobachten, zum Abbruch aufzufordern;
2. Führt `onBeforeDestroy`-Handler in **Vorwärts**-Registrierungsreihenfolge aus und sammelt alle Fehler, ohne bei einem Einzelfehler abzubrechen;
3. Führt `registerDisposer`-Einträge in **umgekehrter** Registrierungsreihenfolge aus (jeder über `onceAsync` dedupliziert und im Fehlerfall mit seinem Ressourcennamen versehen);
4. Aggregiert Fehler: Ein einzelner Fehler wird direkt erneut geworfen, mehrere Fehler werden zu einem `AggregateError` zusammengeführt.

Da `startApplicationInScope(scope, app)` `app.shutdown()` noch vor dem Aufruf von `app.start()` als Scope-Disposer registriert, durchläuft das Zerstören des Host-Scopes selbst dann die vollständige Aufräumkette, wenn der Server bereits im synchronen `registerAll()` oder in `registerRoutes()` fehlschlägt.

### Idempotente Konvergenz und Aufräumregeln für `Application.shutdown()`

`Application.shutdown()` auf dem Server garantiert Idempotenz über `shutdownPromise` und schließt sicher in drei Schritten ab:

1. `await this.startPromise?.catch(() => undefined)`: Wartet, bis ein laufender Start abgeschlossen ist, damit das Herunterfahren niemals mit dem Start konkurriert;
2. `await this.providerRegistry.shutdown()`: Fährt alle initialisierten Provider in umgekehrter Registrierungsreihenfolge herunter und bündelt mehrere Fehler in einem `AggregateError`;
3. Gibt `this.releaseStorage` (die gemeinsame Speichersperre) in einem `finally`-Block bedingungslos frei, sodass das Sperr-Handle selbst bei Fehlern im Provider-Teardown niemals leckt.

Beachten Sie bei der Implementierung von `ServiceProvider.shutdown()` neben den Regeln aus [Dependency-Injection-Container](dependency-injection.md) – `resolveIfCreated()` verwenden, um keine Instanziierung beim Herunterfahren auszulösen, und nur eigene Ressourcen dieses Providers freigeben –, dass Sie außerdem **teilweise initialisierte Zustände tolerieren und Fehler niemals stillschweigend schlucken dürfen**. Echte Abbau-Fehler müssen propagieren, damit Registry und Host den passenden Exit-Status bestimmen können.

## Weiterführende Dokumentation

- Container-State-Machine, Token-Identität und Test-Doubles: [Dependency-Injection-Container](dependency-injection.md)
- Drei-Laufzeiten-Plugin-Assemblierung, Routenkonflikte und Overrides: [Plugin-Assemblierung](plugin-assembly.md)
- Fünfstufige Konfigurationszusammenführung, zweiphasiges Laden und Live-Reload: [Konfiguration laden](configuration-loading.md)
- Multi-App-Isolation, verwaltete Scopes und Prozessverwaltung: [App-Host-Architektur](app-host.md)
- Zuständigkeiten der Kernpakete und Plugin-Bestand der Standardvorlage: [Kernpakete und Plugins](../reference/packages-and-plugins.md)
- Integrierte Framework-Service-Tokens: [Service-Tokens](../reference/service-tokens.md)
- Standard-Serverkonfigurationsoptionen und Umgebungsvariablen: [Konfigurationsreferenz](../reference/configuration.md)
