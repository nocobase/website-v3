---
title: "Überblick über Cluster-Deployments"
metaDescription: "NocoBase 3 Enterprise auf mehreren Instanzen hinter einem Load Balancer betreiben: Lücken über Cluster readiness (/settings/distributed) analysieren, gemeinsame Infrastruktur und verteilte Backends einrichten, Laufzeitkonfiguration synchronisieren und die Zwei-Instanzen-Abnahme abschließen."
---

Wenn einer einzelnen Instanz CPU-Kapazität, Nebenläufigkeitsreserven oder Ausfallsicherheit fehlen – oder der Dienst beim Herunterfahren eines Knotens erreichbar bleiben soll –, können Sie mehrere Instanzen derselben NocoBase-3-Anwendung hinter einem Load Balancer betreiben. Alle Instanzen teilen sich eine Datenbank, gemeinsamen Speicher und eine öffentliche URL und treten nach außen als eine einzige Anwendung auf.

Das bloße Starten weiterer Prozesse macht eine Anwendung noch nicht Cluster-fähig. Bleiben Auth-Cache, geplante Jobs, Concurrency-Locks, Echtzeit-Zustellung, Dateispeicher oder ID-Generierung prozesslokal, führen aufeinanderfolgende Anfragen auf verschiedenen Instanzen zu inkonsistenten Sitzungen, doppelten Jobs oder nicht lesbaren Uploads. Halten Sie die richtige Reihenfolge ein: **Lücken in Cluster readiness prüfen → gemeinsame Infrastruktur und verteilte Backends umstellen → mehrere Instanzen ausrollen → Ende-zu-Ende auf zwei echten Instanzen verifizieren**.

| Topologie | Optimal für | Detaillierte Anleitung |
| --- | --- | --- |
| **PM2-Cluster / Docker-Compose-Replikate** | Multi-Core-Auslastung auf einem Server oder klassischen Linux-Hosts | [PM2-Cluster und Docker Compose](pm2-and-docker.md) |
| **Kubernetes / Helm** | Multi-Node-Hochverfügbarkeit, Selbstheilung, Rolling Updates und Container-Orchestrierung | [Deployment mit Kubernetes und Helm](kubernetes.md) |

## Wann ein Cluster-Deployment sinnvoll ist

- **Bei einer Einzelinstanz bleiben**: Kleine bis mittlere Teams mit ausreichend Hardware-Reserve und kurzen Wartungsfenstern für Upgrades fahren in der Regel besser mit den Einzelinstanz-Setups unter Docker oder PM2 in [Überblick über das Produktions-Deployment](../deployment/overview.md).
- **Auf einen Cluster wechseln**: Wenn Sie horizontale Skalierung über Kerne oder Knoten hinweg, Ausfallsicherheit gegen einzelne Prozess- oder Knotenausfälle, koordinierte Multi-Node-Hintergrundjobs und Zeitpläne oder ein Deployment auf Kubernetes benötigen.

## Cluster-Tauglichkeit mit Cluster readiness prüfen

Enterprise-Anwendungen installieren und aktivieren **Cluster readiness** (`@nocobase/app-plugin-cluster-readiness`) standardmäßig. Damit steht die schreibgeschützte Diagnoseseite **System settings › Cluster readiness** (`/settings/distributed`) bereit, die die wirksame Konfiguration der antwortenden Instanz gegen die Anforderungen eines Multi-Instanz-Betriebs prüft.

### Readiness-Zusammenfassung und priorisierte Prüfungen

![Übersicht von Cluster readiness mit Hervorhebungen für Readiness-Bewertung und Fortschritt, Momentaufnahmen von gemeinsamen Diensten/Synchronisierung/ID-Generierung sowie nach Schweregrad gefilterten Prüfungen samt Konfigurationsbeispielen](https://static-docs.nocobase.com/v3/manual/operations/cluster-readiness-overview-annotated.webp)

1. **Readiness-Bewertung und Fortschritt**: Fasst zusammen, ob die Anwendung bereit, mit offenen Prüfpunkten weitgehend bereit oder blockiert ist, samt Zählern für **Must fix**, **To confirm** und **Passed**.
2. **Umgebungs-Momentaufnahmen**: Zeigen den Status von gemeinsamen Diensten, Konfigurationssynchronisierung und ID-Generierung auf einen Blick – mit Detail-Drawern per Klick.
3. **Nach Schweregrad gefilterte Prüfungen und Konfigurationshilfen**: Prüft SQLite-Verbindungen, lokale Laufwerke, lokal gebundene gemeinsame Dienste, manuelle Snowflake-`workerId`, fehlende `secrets.keys` oder `app.publicOrigin` sowie Drift bei der Laufzeitsynchronisierung. Weitere Enterprise-Plugins (wie [Audit-Logs](../../foundation/audit-logs.md)) registrieren hier eigene Prüfregeln; beim Aufklappen jeder Prüfung steht ein kopierbares `config.yml`-Snippet bereit.

### Drawer für gemeinsame Dienste, Konfigurationssynchronisierung und ID-Generierung

Drei Karten unter **Environment snapshot** zeigen den zentralen Laufzeitzustand und öffnen detaillierte Drawer:

![Aufgeklappter Drawer für zentrale gemeinsame Dienste mit Fokus auf Caching, inklusive aktivem Adapter, Nutzung, benötigtem Enterprise-Redis-Plugin und kopierbarem config.yml-Snippet](https://static-docs.nocobase.com/v3/manual/operations/cluster-readiness-services.webp)

- **Details zu gemeinsamen Diensten**: Öffnet ein Side-Sheet mit Caching, Concurrency-Locks, Hintergrundjobs, Queue, Echtzeitnachrichten (und Message Broker, sofern aktiv) – jeweils mit aktivem Adapter, Konfigurationsquelle, Nutzung, benötigtem Enterprise-Paket und kopierbarem `config.yml`-Umstellungssnippet.
- **Details zur Konfigurationssynchronisierung**: Zeigt `config.store.type`, `config.notifier.adapter`, die aktuelle Konfigurationsrevision sowie den Zustand aller Online-Knoten (verzögerte Revisionen, Fehleranzahl oder Abweichungen zwischen Deployment- und Umgebungsebene).
- **ID-Generierung und laufende Instanzen**: Springt bei manueller Zuweisung direkt zur Prüfung der manuellen `workerId`. Sobald `@nocobase/app-plugin-snowflake-worker` (einschließlich seines Client-Einstiegspunkts) mit `mode: auto` registriert ist, zeigt die Seite zusätzlich eine Tabelle **Running instances** mit Host, PID, Heartbeat und Status an. Bei Slots mit dem Status **Possibly lost** (2 Minuten lang kein Heartbeat) können Betreiber mit der streng geschützten, ausschließlich für menschliche Benutzer verfügbaren Freigabeberechtigung `snowflakeWorker` eine Vorschau anzeigen und die ID sicher freigeben, nachdem sie bestätigt haben, dass der Prozess dauerhaft beendet wurde.

### Berechtigungen und Grenzen der Diagnose

- **Zugriffskontrolle**: Unter **System settings** in [Rollen und Berechtigungen](../../foundation/roles-and-permissions.md) ist die Seite durch `settings.distributed` geschützt und `GET /api/distributed/status` durch `cluster.readiness` (**View cluster status**; API-Schlüssel mit dieser Berechtigung können den Endpunkt für externes Monitoring abfragen). Antworten durchlaufen ein geschlossenes Schema, das niemals Hostadressen, Benutzernamen, Passwörter oder Tokens preisgibt, und liefern stets `Cache-Control: no-store`.
- **Schreibgeschützte Diagnose ersetzt keine Vollprüfung**: Das Aktivieren von Cluster readiness installiert weder Redis-Plugins noch macht es eine Anwendung automatisch verteilt. Es spiegelt **ausschließlich die einzelne Instanz wider, die die Anfrage beantwortet hat**, und ersetzt keinen Test mit zwei Instanzen. Sobald alle **Must fix**-Punkte behoben sind, klappt unten die Checkliste **Before going live** auf und führt durch die manuelle Prüfung über mindestens zwei Instanzen hinweg.

## Gemeinsame Infrastruktur und verteilte Plugins vorbereiten

### Gemeinsame Datenbank, Dateispeicher, Secrets und Einstiegspunkt

Schaffen Sie das gemeinsame Fundament, bevor Sie eine zweite Instanz starten:

- **Gemeinsame Server-Datenbank**: Verbinden Sie alle Instanzen mit derselben PostgreSQL-, MySQL- oder anderen unterstützten Server-Datenbank (kopieren Sie niemals eine SQLite-Datei in mehrere Container). Migrieren Sie zuerst weg von SQLite und installieren Sie den passenden Datenbanktreiber vor dem Build in den Anwendungsabhängigkeiten.
- **Gemeinsamer Dateispeicher**: Dateien, die über Instanz A hochgeladen werden, müssen von Instanz B und von Hintergrund-Workern lesbar sein. Nutzen Sie Objektspeicher (wie S3 oder Alibaba Cloud OSS, siehe [Dateispeicher](../../foundation/file-storage.md)) oder ein Multi-Node-Dateisystem und prüfen Sie die explizite Laufwerksbindung jeder Datei-Collection – das Ändern von `drive.default` migriert weder bestehende Dateien noch überschreibt es explizit gebundene Laufwerke. Behandeln Sie `APP_STORAGE_DIR` jeder Instanz strikt als lokalen temporären Arbeitsbereich.
- **Gemeinsames Redis (und bei Bedarf RabbitMQ)**: Stellen Sie gemeinsames Redis für instanzübergreifendes Caching, Concurrency, Jobs, Queue und Realtime bereit. Aktivieren Sie Persistenz und setzen Sie `maxmemory-policy noeviction` für Redis-Instanzen, die Jobs und Queue bedienen, damit eingereihte Aufgaben niemals verdrängt werden. Nutzt Ihre Anwendung den Message Broker für Domänenereignisse oder externe Integrationen, stellen Sie zusätzlich ein gemeinsames RabbitMQ mit eigenem vhost bereit (Exchanges, Queues, Bindings und Dead-Letter-Routing müssen vorab vom RabbitMQ-Administrator angelegt werden).
- **Einheitliche Secrets, öffentliche URL und Namespaces**: Jede Instanz muss exakt dieselben `secrets.keys`, Auth-/Session-Secrets, `APP_PUBLIC_ORIGIN` und `APP_BASE_PATH` verwenden. Nutzen Sie denselben Redis-Namespace, dasselbe Cache-`keyPrefix` und denselben RabbitMQ-vhost für alle Replikate einer Umgebung, trennen Sie Staging und Produktion jedoch durch eigene Namespaces und vhosts. Konfigurieren Sie Ihren Reverse-Proxy oder Load Balancer so, dass Protokoll-Header, Cookies und WebSocket-Upgrades erhalten bleiben (siehe [Reverse-Proxy und HTTPS konfigurieren](../deployment/reverse-proxy.md)); Sticky Sessions ersetzen keine gemeinsamen Backends.

### Verteilte Enterprise-Backend-Plugins nach Bedarf ergänzen

Installieren und registrieren Sie Plugins im **Quellcode-Repository der Anwendung** und bauen Sie neu – installieren Sie niemals Pakete in einem laufenden Container oder Release-Verzeichnis. Ergänzen Sie nur die Backends, die Ihre Anwendung laut Cluster readiness tatsächlich benötigt (das Installieren und Registrieren eines Plugins schaltet die Memory-Standardwerte nicht automatisch um; Sie müssen das gemeinsame Backend zusätzlich in der produktiven `config.yml` auswählen):

| Fähigkeit | Typische Verbraucher | Enterprise-Plugin | Wichtige Hinweise |
| --- | --- | --- | --- |
| **Caching** | Query-Cache, temporärer Auth-Status, Rate-Counter | `@nocobase/app-plugin-caching-redis` | Nutzt `providers` + `driver: redis`; bei direkter Nutzung von `@nocobase/session` ebenfalls `session.default` umstellen |
| **Concurrency** | Locks auf gemeinsame Ressourcen, Outbox-Relay-Lock des transaktionalen Message Brokers | `@nocobase/app-plugin-concurrency-redis` | Open-Source-Paket `@nocobase/app-plugin-concurrency` beibehalten; erforderlich für transaktionalen Message Broker |
| **Jobs** | [Zeitpläne](../../foundation/schedules.md), Benachrichtigungen, Mail-Synchronisierung, Wissensindexierung | `@nocobase/app-plugin-jobs-redis` | `scheduler.jobs`, `notification.jobs`, `mail.jobs` und `knowledge.jobs` auf explizite `memory`-Einträge prüfen |
| **Queue** | Verzögerte Jobs, Prioritäten, clusterweite Rate-Limits | `@nocobase/app-plugin-queue-redis` | Unabhängig von Jobs; lokale ausstehende Aufgaben vor dem Wechsel abarbeiten lassen |
| **Realtime** | In-App-Benachrichtigungen, Fortschrittsmeldungen, Live-Listenaktualisierung | `@nocobase/app-plugin-realtime-redis` | Redis Pub/Sub wird nicht nach `db`-Index isoliert; jeder Umgebung einen eigenen `realtime.namespace` zuweisen |
| **Message Broker** | Transaktionale Domänenereignisse, externes Messaging | `@nocobase/app-plugin-message-broker-rabbitmq` | Open-Source-Paket `@nocobase/app-plugin-message-broker` beibehalten; prüft vorab angelegte Exchanges und Queues beim Start |
| **Automatische Snowflake-Worker-IDs** | Numerische Primärschlüssel über Replikate hinweg | `@nocobase/app-plugin-snowflake-worker` | Vergibt 32 `workerId`-Slots (`0`–`31`) über die Standard-Serverdatenbank; NTP-Uhren synchron halten |

Hinweise zur Registrierungsreihenfolge der Plugins und vollständige `config.yml`-Schemas finden Sie unter [Entwickeln › Plugin-Assemblierung](../../../develop/framework/plugin-assembly.md), [Konfigurationsreferenz](../../../develop/reference/configuration.md).

### Synchronisierung der Laufzeitkonfiguration und Knotenkonsistenz

Aufbauend auf dem geschichteten Konfigurationsmodell in [Anwendungskonfiguration](../configuration.md) halten Sie alle Knoten konsistent:

- **Identische statische Ebene**: Mounten Sie dieselbe `config.yml` und identische Konfigurations-Umgebungsvariablen auf jedem Replikat; unterscheiden dürfen sich nur instanzspezifische Kennungen (`APP_CONFIG_NODE_ID` sowie bei manueller Vergabe `SNOWFLAKE_WORKER_ID`).
- **Gemeinsame dynamische Ebene**: Mit der Standardeinstellung `config.store.type: database` werden online gespeicherte Laufzeiteinstellungen in der gemeinsamen Server-Datenbank abgelegt und von den übrigen Instanzen standardmäßig alle 30 Sekunden per Polling übernommen (`config.sync.pollIntervalMs`) – oder sofort verteilt, wenn ein gemeinsamer Notifier-Adapter registriert ist (`config.notifier.adapter`). Strikte GitOps-Teams können `config.store.type: none` für den rein statischen Betrieb setzen.
- **Synchronisierungsdiagnose**: Prüfen Sie Revisionen der Online-Knoten, ausstehende Neustarts und Abweichungen zwischen Deployment- und Umgebungsebene jederzeit im Drawer **Configuration sync** unter `/settings/distributed` oder per `pnpm nocobase config status`.

## Einheitlicher Rollout-Ablauf und Zwei-Instanzen-Verifizierung

### Datenbankmigrationen vom Instanzstart trennen

Ob PM2, Docker Compose oder Kubernetes: Lassen Sie niemals mehrere Replikate beim Start gleichzeitig Migrationen oder Seeds ausführen. Deaktivieren Sie den automatischen Ablauf in der produktiven `config.yml` explizit für jede verwaltete Verbindung:

```yaml
database:
  connections:
    main:
      migrations:
        autoRun: false
      seeds:
        autoRun: false
```

Folgen Sie bei jedem Erst-Rollout und jedem Upgrade denselben vier seriellen Schritten:

1. **Validieren und sichern**: Bereiten Sie einen einheitlichen Build bzw. ein Image, die Produktionskonfiguration und gemeinsame Dienste vor und sichern Sie Datenbank und Dateien. Bei der erstmaligen Umstellung von einer Einzelinstanz stoppen Sie die Annahme neuer Aufgaben und lassen lokal ausstehende Jobs vollständig abarbeiten.
2. **Datenbankmigrationen einmalig ausführen**: Führen Sie `node dist/cli/index.js db apply --connection main --json` (oder `--all`) über einen dedizierten Befehl oder einmaligen Job aus. Schlägt der Lauf fehl, brechen Sie sofort ab, ohne neue Replikate zu starten.
3. **Replikate starten oder ausrollen**: Erst nach erfolgreicher Migration starten Sie alle Replikate und warten, bis `/main/api/healthz` den Zustand „healthy“ meldet.
4. **Zwei-Instanzen-Verifizierung abschließen**: Prüfen Sie das reale instanzübergreifende Verhalten, bevor Sie Produktionsverkehr umschalten.

<span id="two-instance-acceptance-checklist"></span>
### Abnahme-Checkliste für zwei Instanzen

Grüne Ergebnisse bei `config check`, `/api/healthz` und `/settings/distributed` beweisen noch keine funktionierende Koordination zwischen Instanzen. Prüfen Sie vor dem Produktivgang jeden relevanten Punkt über zwei reale Instanzen (Instanz A und Instanz B) hinweg, die mit denselben gemeinsamen Diensten verbunden sind:

| Bereich | Erwartetes beobachtbares Ergebnis |
| --- | --- |
| **Authentifizierung, Berechtigungen und Secrets** | Eine Anmeldung auf Instanz A bleibt beim Routing auf Instanz B mit identischen Berechtigungen gültig; das Abmelden macht die Sitzung auf beiden Instanzen ungültig |
| **Dateispeicher** | Über A hochgeladene Dateien lassen sich über B mit denselben Berechtigungsprüfungen herunterladen, und Hintergrundjobs lesen Anhänge fehlerfrei |
| **Caching und Concurrency-Locks** | Schreibvorgänge und Invalidierungen im gemeinsamen Cache auf A sind auf B sichtbar; parallele Anfragen an A und B auf dieselbe gesperrte Ressource schließen sich gegenseitig aus |
| **Jobs und Queue** | Auf A eingereihte Jobs werden von B verarbeitet; geplante Aufgaben laufen einmal pro Intervall statt einmal pro Replikat |
| **Realtime und WebSocket** | Ein mit B verbundener Browser empfängt In-App-Benachrichtigungen oder Fortschrittsereignisse, die auf A ausgelöst wurden, und stellt den Zustand nach einem Reconnect wieder her |
| **ID-Generierung und Konfigurationssync** | Parallele Schreibvorgänge auf A und B erzeugen keine ID-Kollisionen; online auf A gespeicherte Einstellungen werden innerhalb des Sync-Intervalls auf B wirksam |
| **Failover** | Beim Stoppen einer Instanz laufen Anfragen und Sitzungen nahtlos auf der verbleibenden Instanz weiter |

## Deployment mit dem Coding-Agent

Bevor Sie Code ändern oder horizontal skalieren, lassen Sie Ihren lokalen Entwicklungs-Agenten mithilfe des mitgelieferten Cluster-Readiness-Skills ein schreibgeschütztes Audit durchführen:

```prompt
Ich plane, diese Anwendung als zwei Instanzen hinter einem Load Balancer unter einer gemeinsamen öffentlichen URL zu betreiben.
Bitte prüfe die aktuelle Konfiguration, registrierte Plugins, Dateispeicher und Geschäftsmodule und liste jede lokale Zustandskomponente (Datenbank, Caching, Concurrency-Locks, Jobs, Queue, Realtime, Message Broker, Dateispeicher, ID-Generierung und Laufzeitkonfiguration) auf, die auf ein gemeinsames Backend umgestellt werden muss, samt den erforderlichen Enterprise-Plugins. Teile mir zuerst die Checkliste mit, ohne Dateien zu bearbeiten oder zu deployen.
```

Sobald der Plan bestätigt ist und Ihre gemeinsame Datenbank, Redis, Objektspeicher sowie der Serverzugang bereitstehen, übergeben Sie Rollout und Verifizierung an den Agenten (halten Sie Secrets in lokalen Dateien oder Umgebungsvariablen statt im Prompt):

```prompt
Bitte setze den bestätigten Plan zur Cluster-Anpassung um und verifiziere ihn auf zwei Instanzen in unserer Staging-Umgebung.
Die Verbindungsdaten für gemeinsame Datenbank, Redis, Objektspeicher und Zielserver liegen im lokalen Deployment-Verzeichnis.
Installiere und registriere die erforderlichen verteilten Enterprise-Plugins, deaktiviere automatische Migrationen beim Start, führe die Datenbankmigration einmalig aus, starte zwei Replikate und prüfe jeden Punkt der Abnahme-Checkliste für zwei Instanzen – inklusive instanzübergreifender Anmeldung, Dateizugriff, nicht duplizierter Zeitpläne, Echtzeit-Zustellung und Stoppen eines Replikats. Berichte das tatsächliche Ergebnis für jede Prüfung.
```

## Weiterführende Dokumentation

- Mehrere Prozesse oder Container auf Linux-Hosts betreiben: [PM2-Cluster und Docker Compose](pm2-and-docker.md)
- Multi-Node-Orchestrierung und Helm-Charts auf Kubernetes: [Deployment mit Kubernetes und Helm](kubernetes.md)
- Geschichtete Konfiguration, Laufzeitspeicher und Rotation von `secrets.keys`: [Anwendungskonfiguration](../configuration.md)
- Grundlagen für Einzelinstanzen und Reverse-Proxy mit HTTPS: [Überblick über das Produktions-Deployment](../deployment/overview.md), [Reverse-Proxy und HTTPS konfigurieren](../deployment/reverse-proxy.md)
- Code-Referenz für Multi-Instanz-Betrieb und verteilte Plugins: [Entwickeln › Plugin-Assemblierung](../../../develop/framework/plugin-assembly.md), [Konfigurationsreferenz](../../../develop/reference/configuration.md)
