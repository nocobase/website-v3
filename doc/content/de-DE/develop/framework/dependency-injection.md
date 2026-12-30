---
title: "Dependency-Injection-Container"
metaDescription: "Tiefgehender Einblick in die Architektur von @nocobase/service-provider: die Vier-Zustands-State-Machine des ServiceContainer, ServiceToken-Objektidentität und Doppelkopie-Splits, Zusammenarbeitsgrenzen von ServiceProvider, Client-/Server-Laufzeitregeln und Test-Doubles."
---

`@nocobase/service-provider` stellt ein einheitliches Service-Container- und Token-Vertragsmodell für den NocoBase-3-Server (`Application.container`) wie auch für den Client (`ClientApplication.container` / `services`) bereit.

Anders als Frameworks, die auf Decorators (`@Injectable`), `reflect-metadata` oder implizitem automatischem Scannen aufbauen, wählt NocoBase 3 bewusst ein **explizites, schlankes Design ohne Build-Magie**: Streng typisierte `ServiceToken`-Objekte dienen als Nachschlageschlüssel, jede Anwendungsinstanz besitzt einen unabhängigen Lazy-Singleton-`ServiceContainer`, und `ServiceProvider` verknüpfen die Service-Registrierung mit dem Anwendungslebenszyklus. Server und Browser führen jeweils vollständig isolierte Container und Lebenszyklen; Speicherobjekte werden niemals über das Netzwerk geteilt.

> [!TIP]
> Diese Seite richtet sich an Entwickler, die die internen Container-Mechanismen verstehen oder paketübergreifende Abhängigkeitsprobleme analysieren möchten. Schritt-für-Schritt-Anleitungen zum Schreiben von Anwendungs-Services finden Sie unter [Server-Services und Container](../app/server/services-and-container.md) sowie [Client-Services und Container](../app/client/services-and-container.md). Vollständige Phasenbarrieren und die Startreihenfolge der drei Laufzeitumgebungen beschreibt [Start-Lebenszyklus](startup-lifecycle.md). Eine Übersicht der integrierten Tokens bietet [Service-Tokens](../reference/service-tokens.md).

::figure di-container | Dependency-Injection-Container und Token-Identitätsmodell in NocoBase 3

## `ServiceContainer`-State-Machine und Kerngarantien

Auf Typebene trennt sich der Container in eine schreibgeschützte Nachschlage-Sicht `ServiceResolver` (für fachliche Factories und eingeschränkte Kontexte) und die vollständige Bindungs-Schnittstelle `ServiceContainer` (für die Registrierung innerhalb von `ServiceProvider.register()`):

| Methode | Schnittstelle | Verhalten und Grenzen |
| --- | --- | --- |
| `instance(token, value)` | `ServiceContainer` | Bindet ein bestehendes Objekt und wechselt direkt in den Zustand `created`; wirft bei doppelter Bindung einen Fehler |
| `singleton(token, factory)` | `ServiceContainer` | Registriert eine synchrone Lazy-Factory im Zustand `pending`; erstellt und cacht den Singleton beim ersten `resolve()` |
| `has(token)` | `ServiceResolver` | Prüft, ob ein Token registriert ist, ohne dessen Factory aufzurufen |
| `resolve(token)` | `ServiceResolver` | Gibt die Instanz zurück; wirft sofort einen Fehler, wenn das Token nicht registriert ist, eine zyklische Abhängigkeit vorliegt oder ein vorheriger Aufbau fehlgeschlagen ist |
| `resolveIfCreated(token)` | `ServiceResolver` | Gibt die Instanz nur dann zurück, wenn sich die Bindung im Zustand `created` befindet, andernfalls `undefined` (löst niemals eine Konstruktion aus und wirft gespeicherte Fehler nicht erneut) |

Jede Bindung durchläuft die vier im Diagramm dargestellten Zustände (`pending` → `creating` → `created` / `failed`) und gewährleistet dabei vier Laufzeitgarantien:

- **Weist doppelte Bindungen ab**: Ein erneuter Aufruf von `instance()` oder `singleton()` für dasselbe Token wirft `Service "<name>" is already registered.` und verhindert, dass spätere Registrierungen frühere stillschweigend überschreiben.
- **Erkennung zyklischer Abhängigkeiten**: Solange eine Factory läuft, verbleibt ihr Token im Zustand `creating` auf dem Auflösungs-Stack; trifft eine verschachtelte Auflösung auf ein bereits auf dem Stack liegendes Token, bricht sie sofort mit der vollständigen Zykluskette (`A -> B -> A`) ab.
- **Dauerhaftes Caching von Fehlern**: Wirft eine Factory einen Fehler, wechselt die Bindung in den Zustand `failed` und speichert den ursprünglichen Fehler; nachfolgende `resolve()`-Aufrufe werfen exakt diesen Fehler erneut, statt die Konstruktion stillschweigend zu wiederholen. Wiederverbindung oder Fallback-Wiederherstellung gehören in den Service selbst.
- **Strikt synchrone Factories**: Eine `singleton`-Factory muss ihre Service-Instanz synchron zurückgeben und darf kein Datenbank- oder Netzwerk-I/O ausführen; platzieren Sie asynchrone Initialisierung in `ServiceProvider.boot()` oder `start()`.

Verwenden Sie in Anwendungs- und Plugin-Code stets das vom Host bereitgestellte `app.container`; erzeugen Sie niemals separate globale Container pro Anfrage, Seite oder Plugin.

## `ServiceToken`-Objektidentität und paketübergreifende Doppelkopie-Splits

`createServiceToken<T>(name)` prüft, dass `name` nicht leer ist, und gibt ein eingefrorenes Objekt `Object.freeze({ name })` zurück. Intern speichert `ServiceContainer` Bindungen in einer `Map<ServiceToken<unknown>, ServiceBinding>` und vergleicht Schlüssel anhand der **Objektreferenz-Gleichheit (`===`)** statt anhand des Strings `name`:

- Zweimaliges Aufrufen von `createServiceToken('orders.service')` erzeugt zwei unterschiedliche Objekte, die im Container niemals übereinstimmen;
- `name` dient ausschließlich für Fehlermeldungen und die Diagnose zyklischer Abhängigkeiten.

Entstehen in Multi-Paket- oder Plugin-Szenarien durch Paketinstallation oder Bundling zwei physische Kopien eines Moduls, scheitert der Referenzvergleich zwischen dem vom Provider registrierten `tokenA` und dem vom Consumer importierten `tokenB`, was zu `Service "..." is not registered.` führt (vergleiche die untere Hälfte des Diagramms). Das Framework verhindert dies durch drei Entwicklungsregeln (siehe [Projektkonventionen](../reference/project-conventions.md) und [Server-Erweiterungen](../plugins/extensions/server.md)):

1. **Einzelner Vertragsexport**: Das bereitstellende Paket definiert Schnittstelle und Token in einem eigenen Vertragsmodul und re-exportiert sie über seinen öffentlichen Subpfad; Consumer importieren ausschließlich aus diesem öffentlichen Export und erzeugen Tokens niemals neu oder importieren interne Quelldateien direkt.
2. **Instanzen über `peerDependencies` angleichen**: Plugins müssen `@nocobase/service-provider` sowie jedes Token-bereitstellende Plugin unter `peerDependencies` deklarieren, damit sie auf die einzige gemeinsam genutzte Laufzeit-Modulinstanz des Hosts aufgelöst werden.
3. **Laufzeitimporte in Builds externalisieren**: Plugin-Builds müssen Subpfade von Laufzeitabhängigkeiten als `external` markieren, damit sie niemals inline in eine private Kopie gebündelt werden.

## Zusammenarbeitsgrenzen zwischen `ServiceProvider` und dem Container

`ServiceProvider` ist der einheitliche Einstiegspunkt, um Container-Bindungen anzulegen und sich in Start und Herunterfahren der Anwendung einzuklinken. Die vollständige Orchestrierung der Phasenbarrieren, den priorisierten Boot-Ablauf und die Startsequenzen aller drei Laufzeitumgebungen finden Sie unter [Start-Lebenszyklus](startup-lifecycle.md). Beachten Sie bei der Arbeit mit dem Container drei Regeln:

- **Alle Bindungen synchron in `register()` anlegen**: Jede `instance()`- und `singleton()`-Bindung muss vor Abschluss der synchronen Phase registriert sein; sobald der Start beginnt, wird die Registry eingefroren und es lassen sich keine weiteren Provider mehr dynamisch hinzufügen.
- **Beim Herunterfahren immer `resolveIfCreated()` verwenden**: Schlägt der Start unterwegs fehl, ruft die Laufzeit `shutdown()` in umgekehrter Reihenfolge auf jedem erreichten Provider auf. Mit `resolveIfCreated()` stellen Sie sicher, dass nur tatsächlich instanziierte Singletons abgebaut werden und eine Lazy-Konstruktion nicht versehentlich nur zum Schließen angestoßen wird.
- **Nur eigene Ressourcen freigeben**: Schließen Sie in `shutdown()` niemals gemeinsam genutzte Framework-Services aus dem Container (wie `DatabaseManager` oder Logging-Services).

## Client-/Server-Grenzen und Test-Doubles

### Laufzeitbeschränkungen auf Client und Server

Beide Laufzeitumgebungen teilen exakt dieselbe Container-Implementierung, unterliegen jedoch den jeweiligen Grenzen des React-Browser-Rendering-Modells bzw. des nebenläufigen Node.js-Anfragemodells:

| Dimension | Client (`ClientApplication`) | Server (`Application`) |
| --- | --- | --- |
| **Rolle des Containers** | `ServiceProvider` läuft außerhalb des React-Renderbaums und verwaltet seitenübergreifende Anwendungs-Services samt Ressourcenabbau; `React Provider` stellt UI-Kontext innerhalb des Komponentenbaums bereit, sodass beide Zuständigkeiten getrennt bleiben | `ServiceProvider` assembliert prozessweite Singleton-Services, die von HTTP-Routen, CLI-Befehlen und Hintergrund-Jobs gemeinsam genutzt werden |
| **Zustands- und Nebenläufigkeitsgrenze** | `useService(token)` liefert lediglich die Service-Referenz synchron zurück; es abonniert weder Feldänderungen noch löst es Re-Renders aus. Veränderlicher Zustand für die UI muss über `useSyncExternalStore` mit referenzstabilen Snapshots angebunden werden | Singletons werden von allen gleichzeitigen Anfragen geteilt; **speichern Sie niemals anfragebezogene Daten in Instanzfeldern** (aktueller Benutzer, aktive Transaktion `tx`, `RepositoryPolicy`, `AbortSignal`). Übergeben Sie diese stets explizit als Methodenargumente |
| **Weitergabe von Identität und Autorisierung** | Wird konsistent von Frontend-Services zusammen mit der Browser-Session mitgeführt | CLI-Befehle und Hintergrund-Jobs besitzen keine Browser-Session; jeder Einstiegspunkt muss beim Aufruf fachlicher Services explizit einen Akteur und eine Datenrichtlinie konstruieren (siehe [Lesen und Schreiben mit Repository](../app/database/repositories.md)) |

### Test-Doubles unter der Nicht-Überschreibbarkeits-Regel

Da `ServiceContainer` das doppelte Binden desselben Tokens ablehnt, müssen Test-Doubles bereits während der **Assemblierung** injiziert werden, anstatt bestehende Bindungen nach dem Start zu verändern. In der Praxis gliedern sich Tests nach ihrer Granularität in drei Stufen:

1. **Reine Unit-Tests (ohne Container)**: Übergeben Sie Fake-Abhängigkeiten direkt an den Konstruktor der Fachklasse – ohne Container- oder Lebenszyklus-Overhead.
2. **Isolierte Container-Tests**: Erstellen Sie einen eigenständigen `new ServiceContainer()`, binden Sie Abhängigkeits-Doubles vorab mit `instance()` und rufen Sie `register()` / `shutdown()` des Ziel-Providers auf, um Lazy-Instanziierung, Singleton-Wiederverwendung und Teardown zu prüfen.
3. **Assemblierungs-Integrationstests**: Starten Sie den echten Container samt Plugin-Registrierungspipeline über die Test-Harness der Anwendung, damit Token-Doppelkopie-Splits oder fehlende Registrierungen nicht an isolierten Unit-Tests vorbeirutschen (siehe [Tests](../plugins/delivery/testing.md)).

## Weiterführende Dokumentation

- Startsequenz der drei Laufzeitumgebungen, globale Phasenbarrieren und Fehler-Rollback: [Start-Lebenszyklus](startup-lifecycle.md)
- Drei-Laufzeiten-Plugin-Assemblierung und Reihenfolge von React-Providern: [Plugin-Assemblierung](plugin-assembly.md)
- Integrierte Framework-Service-Tokens: [Service-Tokens](../reference/service-tokens.md)
- Praxis-Anleitungen für Anwendungen: [Server › Services und Container](../app/server/services-and-container.md), [Client › Services und Container](../app/client/services-and-container.md)
- Erweiterungs-Anleitungen für Plugins: [Plugins entwickeln › Server-Erweiterungen](../plugins/extensions/server.md), [Plugins entwickeln › Client-Erweiterungen](../plugins/extensions/client.md)
