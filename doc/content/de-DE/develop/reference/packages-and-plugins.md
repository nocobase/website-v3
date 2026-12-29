---
title: Kernpakete und Plugins
metaDescription: "Vollständiger Index der NocoBase-3-Laufzeiten, Kernbibliotheken, Open-Source- und kommerziellen Datenbankdialekte, Agenten- und CLI-Tools, Vorlagen, offiziellen Community-, Professional- und Enterprise-Plugins samt pluginPolicy sowie veralteter Plugins."
---

Diese Seite listet die Laufzeiten, Bibliotheken, Datenbankdialekte, Werkzeuge, Anwendungsvorlagen und offiziellen Plugins von NocoBase 3 aus dem Open-Source- und dem kommerziellen Repository auf. Es handelt sich um ein Funktionsverzeichnis, nicht um eine verbindliche Abhängigkeitsliste; was konkret installiert ist, bestimmen `package.json` und `pnpm-lock.yaml` jeder Anwendung. Siehe [HTTP-API-Spezifikation](http-api.md) für öffentliche Schnittstellen und [Plugin-Verwaltung](../plugins/delivery/build-and-publish.md) zum Aktivieren, Deaktivieren und Aktualisieren von Plugins.

## Editionen und Plugin-Richtlinien

Jedes offizielle Plugin deklariert seine Edition (`nocobase.edition`) und seine Installationsrichtlinie (`nocobase.pluginPolicy`) in `package.json`:

- **Editionen:**
  - `community` (Feld weggelassen): verfügbar in Community-, Professional- und Enterprise-Vorlagen.
  - `pro`: erfordert die Professional- oder Enterprise-Edition.
  - `enterprise`: erfordert die Enterprise-Edition.
- **Installationsrichtlinien (`pluginPolicy`):**
  - `preinstall-and-enable`: in `dependencies` deklariert und mit seinen exportierten Client-, Server- und CLI-Plugin-Einstiegspunkten in der entsprechenden Editionsvorlage registriert.
  - `preinstall-only`: in `devDependencies` vorinstalliert (standardmäßig nicht registriert), damit seine Agent Skills sofort verfügbar sind; Aktivierung über `pnpm nocobase plugin register <name>`.
  - `do-not-preinstall`: nicht in der Vorlage enthalten; bei Bedarf installieren und registrieren.
  - `deprecated`: nur für bestehende Anwendungen beibehalten; für neue Anwendungen nicht empfohlen.

Importieren Sie ausschließlich aus Paketwurzeln oder öffentlichen Unterpfaden, die in `package.json` deklariert sind – niemals aus privaten `src/`- oder `dist/`-Pfaden. Halten Sie Serverpakete aus Client-Bundles heraus.

## Anwendungslaufzeiten, Hosts und Vorlagen

| Paket | Edition | Zweck |
| --- | --- | --- |
| `@nocobase/app-client` | Community | React-Laufzeit, Routen, Menüs, Services, Submission-Controller und Client-Erweiterungen |
| `@nocobase/app-server` | Community | Server-Laufzeit, HTTP-Router, OpenAPI, Konfiguration, Mailer, Idempotenz und Ressourcen |
| `@nocobase/app-cli` | Community | Anwendungs-CLI (`pnpm nocobase`), Laufzeitbefehle, Plugin-Verwaltung sowie Entwicklungs- und Build-Werkzeuge |
| `@nocobase/app-websocket` | Community | WebSocket-Vertrag und Node-Server-Adapter |
| `@nocobase/app-host` | Community | Eigenständiger Laufzeit-Host für NocoBase-Anwendungen |
| `@nocobase/app-host-docker` | Community | Docker-Aktivierungs-Backend für App Host |
| `@nocobase/app-daemon` | Enterprise | Eigenständiger NocoBase App Daemon für verwaltete App Hosts |
| `@nocobase/app-template-default` | Community | Standard-Anwendungsvorlage mit Standard-Community-Funktionen |
| `@nocobase/app-template-pro` | Professional | Anwendungsvorlage, die Default mit Professional-Paketen kombiniert |
| `@nocobase/app-template-enterprise` | Enterprise | Anwendungsvorlage, die Default mit Professional- und Enterprise-Paketen kombiniert |

## Kernbibliotheken

| Paket | Edition | Zweck |
| --- | --- | --- |
| `@nocobase/api-client` | Community | Fetch-basierter HTTP-, Streaming- und Remote-Repository-Client |
| `@nocobase/audit` | Community | Deklarative Anfrage-Audit-Ereignisse, konfigurierbare Transports und JSON-Lines-Dateiausgabe |
| `@nocobase/authorization` | Community | Autorisierungsmodell, Berechtigungssätze, Datensatzzugriff und Datenbereiche |
| `@nocobase/backup` | Community | Sicherung und Wiederherstellung von Anwendungsdatenbank und lokalen Dateien |
| `@nocobase/caching` | Community | Caching-Schnittstellen und -Adapter |
| `@nocobase/concurrency` | Community | Fachliche Concurrency-Schnittstellen, Mutex-Verträge und gemeinsame Fehlerkonstruktoren |
| `@nocobase/config` | Community | Kombinierbare Konfigurations-Provider, Parser und Zusammenführung |
| `@nocobase/db` | Community | Datenmodelle, Queries, Repositories, Migrationen, Seeds, Transaktionen und Policies |
| `@nocobase/document-extractor` | Community | Worker-isolierte lokale Textextraktion aus Dokumenten |
| `@nocobase/drive` | Community | Dateispeicher-Manager und Speichertreiber (`fs`, `s3`, `oss`, benutzerdefiniert) |
| `@nocobase/i18n` | Community | Gemeinsame Client- und Server-Lokalisierungslaufzeit |
| `@nocobase/jobs` | Community | Planung einmaliger und wiederkehrender Hintergrundjobs |
| `@nocobase/lifecycle` | Community | Datensatzzustände, deklarierte Übergänge und Nach-Commit-Effekte |
| `@nocobase/logging` | Community | Strukturierte Logging-Schnittstellen, Formatierer und Dateirotation |
| `@nocobase/mailer` | Community | Begrenzte E-Mail-Zustellung über SMTP und Resend |
| `@nocobase/markdown-mermaid` | Community | Verzögert geladenes, Theme-fähiges Mermaid-Rendering in React Markdown |
| `@nocobase/message-broker` | Community | Middleware-neutrales Veröffentlichen und Abonnieren von Nachrichten |
| `@nocobase/queue` | Community | Anwendungs-Queues, Producer und Consumer |
| `@nocobase/realtime` | Community | Realtime-Protokoll, Browser-Client und autorisierte Server-Topics |
| `@nocobase/repository-input` | Community | Portable Filter- und Query-Eingabe-Builder für Repositories auf Client und Server |
| `@nocobase/secrets` | Community | Versionierter Schlüsselbund, zweckgebundene Schlüsselableitung und AES-256-GCM-Versiegelung |
| `@nocobase/service-provider` | Community | Service-Container, typisierte Tokens, DI und Provider-Lebenszyklus |
| `@nocobase/session` | Community | Sitzungen und austauschbare Session-Stores |
| `@nocobase/snowflake` | Community | Verteilte Erzeugung von Snowflake-IDs |
| `@nocobase/tar` | Community | Sicheres Erstellen, Prüfen und Entpacken von tar-Archiven |
| `@nocobase/worker-thread` | Community | Isolierte Ausführung einzelner Aufgaben in einem Node.js-Worker-Thread |
| `@nocobase/app-daemon-protocol` | Enterprise | Wire-Protokoll für NocoBase App Daemon |
| `@nocobase/im-platform` | Professional | Gemeinsame Bausteine für Instant-Messaging-Plattform-Plugins: In-App-Anmeldung, Kontoidentität, Access-Tokens, HTTP-Anfragen und Empfängersuche |
| `@nocobase/portal-metadata` | Enterprise | Validierung von Portal-Manifesten und lokalisierte Metadaten, gemeinsam genutzt von Multi-Portal und Deployment |

## Datenbankdialekte

`@nocobase/db` unterstützt Datenbanken über acht offizielle Dialektpakete – fünf Open-Source- und drei kommerzielle Pakete. Dialekte sind Datenbankadapter, die bei entsprechender Konfiguration geladen werden (keine Anwendungs-Plugins). Siehe [Datenbankverbindungen und Dialekte](../app/database/connections-and-dialects.md).

| Paket | Datenbank | Edition | Hinweise |
| --- | --- | --- | --- |
| `@nocobase/db-sqlite` | SQLite | Community | Standarddialekt für die lokale Entwicklung |
| `@nocobase/db-postgres` | PostgreSQL | Community | Open Source |
| `@nocobase/db-mysql` | MySQL und MariaDB | Community | Open Source |
| `@nocobase/db-mssql` | Microsoft SQL Server | Community | Open Source |
| `@nocobase/db-oracle` | Oracle Database | Community | Open Source |
| `@nocobase/db-dameng` | Dameng (DM) | Professional / Enterprise | Auslieferung über die Pro-Registry; experimentell bis zur Validierung gegen die Ziel-Dameng-Serverversion |
| `@nocobase/db-kingbase` | KingbaseES | Professional / Enterprise | Auslieferung über die Pro-Registry; PostgreSQL-kompatibler Modus |
| `@nocobase/db-oceanbase` | OceanBase CE | Professional / Enterprise | Auslieferung über die Pro-Registry; MySQL-kompatibler Tenant |

## Pakete für Agenten und Remote-CLI

| Paket | Zweck |
| --- | --- |
| `@nocobase/acp-bridge` | Lokale Coding-Agenten über das Agent Client Protocol (ACP) verbinden |
| `@nocobase/agent-protocol` | Schemas und Fehlercodes des Wire-Protokolls für Anwendungen, Runner und Remote-CLIs |
| `@nocobase/agent-runner` | Maschine bei Anwendungen registrieren, eingereihte Agentenläufe übernehmen und lokale Coding-Agenten steuern |
| `@nocobase/app-cli-client` | Gebrandete Geschäfts-CLI, die sich per Browser-Device-Auth anmeldet und `/api/cli/manifest`-Befehle ausführt |
| `@nocobase/app-cli-distribution` | Serverseitige Hilfsmittel zur Verteilung und Installation von CLI-Artefakten |
| `@nocobase/cli-envelope` | Gemeinsamer `--json`-Ausgabe-Envelope-Vertrag für CLIs und Node-Versionsprüfung |

## Entwicklungs-, Test- und Deployment-Werkzeuge

| Paket | Edition | Zweck |
| --- | --- | --- |
| `@nocobase/app-skills` | Community | Offizielle Agent Skills für Anwendungsentwicklung, Plugin-Entwicklung, Upgrades und Deployment |
| `@nocobase/app-testing` | Community | Test-Fixtures für Anwendung, CLI und Client-Seiten über unterstützte DB-Dialekte hinweg |
| `@nocobase/db-testing` | Community | Portable isolierte Datenbank-Fixtures für Unit- und Integrationstests |
| `@nocobase/db-testkit` | Community | Gemeinsame Integrationstest-Verträge für `@nocobase/db`-Dialekte |
| `@nocobase/dev-config` | Community | Gemeinsame TypeScript-, Oxlint-, ESLint-, Prettier-, Vitest- und Vite-Konfigurationen |
| `@nocobase/create-app` | Community | Anwendungs-Scaffolding (`pnpm create @nocobase/app@beta`) |
| `@nocobase/create-plugin` | Community | Plugin-Scaffolding (`pnpm create @nocobase/plugin@beta`) |
| `@nocobase/app-installer` | Community | Gebaute Anwendungsarchive auf Servern installieren, aktualisieren und zurückrollen |
| `@nocobase/typescript7` | Community | Native TypeScript-Compiler-Werkzeuge für die Anwendungsentwicklung |
| `@nocobase/create-portal` | Enterprise | Ein Geschäftsportal innerhalb einer Multi-Portal-Anwendung anlegen |
| `@nocobase/deploy-cli` | Enterprise | Projektlokale Befehle zum Veröffentlichen von Paketen und zum Anwendungs-Deployment |

## Offizielle Community-Plugins

Das Open-Source-Repository enthält 29 aktive Anwendungs-Plugins (alphabetisch sortiert):

| Paket | Richtlinie (`pluginPolicy`) | Zweck |
| --- | --- | --- |
| `@nocobase/app-plugin-agents` | `preinstall-and-enable` | Agenten, Modelldienste, Konversationen, Runner sowie ausgelieferte CLI- und Runner-Artefakte |
| `@nocobase/app-plugin-api-keys` | `preinstall-and-enable` | System- und persönliche API-Schlüssel mit eingegrenzten Berechtigungen und Ablaufrichtlinien |
| `@nocobase/app-plugin-approvals` | `preinstall-only` | Freigabeprozesse mit eigenen Formularfeldern, versionierten Definitionen, Freigabecenter und Repository-Auslieferung |
| `@nocobase/app-plugin-auth-ldap` | `do-not-preinstall` | Anmeldung mit LDAP-Verzeichnis- oder Microsoft-Active-Directory-Konten |
| `@nocobase/app-plugin-authentication` | `preinstall-and-enable` | Anmeldemethoden, Sitzungen, Passwortwiederherstellung und Kontosicherheit |
| `@nocobase/app-plugin-authorization` | `preinstall-and-enable` | Rollen, Fachberechtigungen, Zugriffsprüfungen und UI zur Berechtigungsverwaltung |
| `@nocobase/app-plugin-authz-default-access` | `preinstall-and-enable` | Standard-Zugriffsbereiche auf Datensätze für Geschäftsressourcen |
| `@nocobase/app-plugin-authz-restriction-rules` | `preinstall-and-enable` | Bedingte Einschränkungsregeln zur Eingrenzung der Datensatzsichtbarkeit |
| `@nocobase/app-plugin-authz-sharing-rules` | `preinstall-and-enable` | Freigaberegeln zur Erweiterung der Datensatzsichtbarkeit zwischen Mitgliedern |
| `@nocobase/app-plugin-concurrency` | `preinstall-and-enable` | Anwendungseigene Concurrency-Services und prozesslokale Mutexe |
| `@nocobase/app-plugin-config` | `preinstall-and-enable` | Datenbank-Konfigurationsspeicher zur Laufzeit, Instanzsynchronisation und Einstellungen für das Erscheinungsbild |
| `@nocobase/app-plugin-database-explorer` | `preinstall-and-enable` | Schreibgeschützter Browser für Datenbankverbindungen, Collections, Felder, Indizes und Constraints |
| `@nocobase/app-plugin-demo-mode` | `do-not-preinstall` | Isolierte Demo-Datensätze, Besucherkonten, Schreibschutz, geplante Resets und simulierte Agentenmodelle |
| `@nocobase/app-plugin-department` | `preinstall-and-enable` | Gemeinsame Abteilungsverzeichnis-Services, Mitgliederverwaltung und Erweiterungspunkte |
| `@nocobase/app-plugin-file` | `preinstall-and-enable` | Datei-Repositories, Upload-Endpoints und stabile Inhalts-URLs |
| `@nocobase/app-plugin-foundation` | `preinstall-and-enable` | Plugin-Inventar mit Anzeige installierter und registrierter Plugins, Versionen und Verwaltungsbefehlen |
| `@nocobase/app-plugin-i18n` | `preinstall-and-enable` | Integration der Anwendungslokalisierung und Umschaltung der Oberflächensprache |
| `@nocobase/app-plugin-knowledge` | `preinstall-only` | Versionierte Markdown-Dokumentbereiche mit Suche, Vektorindexierung, Änderungsvorschlägen, Review und Snapshot-Export |
| `@nocobase/app-plugin-mail` | `preinstall-only` | Team- und persönliche Postfächer, Versand, fortsetzbare Synchronisation und austauschbare Provider |
| `@nocobase/app-plugin-message-broker` | `preinstall-and-enable` | Transaktionale Outbox, Inbox und Relay zum Veröffentlichen von Ereignissen und idempotenten Konsumieren |
| `@nocobase/app-plugin-notification` | `preinstall-and-enable` | Benachrichtigungstypen, Speicherung, Zustelllaufzeit, Protokolle und persönliche Zustelleinstellungen |
| `@nocobase/app-plugin-notification-in-app` | `preinstall-and-enable` | Authentifizierter In-App-Posteingangskanal, Posteingangsseite und Benachrichtigungssymbol in der Kopfzeile |
| `@nocobase/app-plugin-notification-providers` | `preinstall-and-enable` | Integrierte Benachrichtigungskanäle und -anbieter (E-Mail, Feishu- und DingTalk-Bots, SMS) |
| `@nocobase/app-plugin-notification-web-push` | `preinstall-and-enable` | Web-Push-Abonnements und -Zustellung für Browser und Mobilgeräte |
| `@nocobase/app-plugin-scheduler` | `preinstall-and-enable` | Im Code deklarierte geplante Aufgaben, Ausführungsverlauf sowie Steuerung zum Aktivieren oder Deaktivieren |
| `@nocobase/app-plugin-table-views` | `preinstall-only` | Persönliche Tabellenspalten-Sichtbarkeit, Breiten, Sortierung, Standardfilter und Export inklusive geteilter Vorgaben |
| `@nocobase/app-plugin-template-print` | `preinstall-and-enable` | Serverseitiges DOCX-Rendering und Vorlagenprüfung für NocoBase-Plugins |
| `@nocobase/app-plugin-users` | `preinstall-and-enable` | Benutzerverwaltung, Profile, Einladungen, Rollenzuweisungen und Sitzungswiderruf |
| `@nocobase/app-plugin-verification` | `do-not-preinstall` | Einmalige Verifizierungscodes, verifizierte Telefonnummern und Step-up-Identitätsprüfung |

## Offizielle kommerzielle Plugins (Professional und Enterprise)

Das kommerzielle Repository enthält 19 aktive Anwendungs-Plugins (alphabetisch sortiert). Die Auslieferung erfolgt über die Pro-npm-Registry gemäß der jeweiligen kommerziellen Lizenz.

| Paket | Mindest-Edition | Richtlinie (`pluginPolicy`) | Zweck |
| --- | --- | --- | --- |
| `@nocobase/app-plugin-approvals-pro` | `pro` | `preinstall-only` | Online-Designer, eigene Schritt-UI, externe Verbindungen, persönliche Vertretung, Übergabe, Abstimmungen und Online-Agent für Freigaben |
| `@nocobase/app-plugin-audit` | `enterprise` | `do-not-preinstall` | Datenbank-Audit-Transport, Verwaltungsseite für Audit-Protokolle, Excel-Exporte und Aufbewahrung |
| `@nocobase/app-plugin-caching-redis` | `enterprise` | `preinstall-only` | Gemeinsame Nutzung von Cache-Werten, Zählern und Bloom-Filtern über Instanzen hinweg mit Redis |
| `@nocobase/app-plugin-cluster-readiness` | `enterprise` | `preinstall-and-enable` | Multi-Instanz-Tauglichkeitsdiagnose und Agent Skills für die Cluster-Konfiguration |
| `@nocobase/app-plugin-concurrency-redis` | `enterprise` | `preinstall-only` | Redis-Mutex-Backend zur Koordination von Locks und Parallelitätsgrenzen über Instanzen hinweg |
| `@nocobase/app-plugin-department-pro` | `enterprise` | `preinstall-only` | Enterprise-Erweiterungen für das Abteilungsverzeichnis (`@nocobase/app-plugin-department`) |
| `@nocobase/app-plugin-deployment` | `enterprise` | `preinstall-only` | Laufzeitknoten und Anwendungsinstanzen verwalten, Anwendungspakete ausrollen und Verlauf einsehen |
| `@nocobase/app-plugin-feishu` | `pro` | `preinstall-only` | Anmeldung mit Feishu oder Lark im Browser und im Client sowie Versand von Benachrichtigungen als Direktnachricht |
| `@nocobase/app-plugin-identity-provider` | `enterprise` | `preinstall-only` | OpenID-Connect-Identity-Provider, über den eine Hauptanwendung Mitglieder für angebundene Anwendungen authentifiziert |
| `@nocobase/app-plugin-jobs-redis` | `enterprise` | `preinstall-only` | Redis-Backend für reguläre und wiederkehrende Hintergrundjobs über Instanzen hinweg |
| `@nocobase/app-plugin-lifecycle-coordination` | `pro` | `preinstall-only` | Koordination übergeordneter Datensatz-Lebenszyklen, die auf bedingte Zweige und Kindprozesse warten |
| `@nocobase/app-plugin-message-broker-rabbitmq` | `enterprise` | `preinstall-only` | Nachrichten über vorab eingerichtete RabbitMQ-Exchanges und -Queues veröffentlichen und konsumieren |
| `@nocobase/app-plugin-multi-app` | `enterprise` | `preinstall-only` | Verwalten, welche Kindanwendungen Mitglieder aus dem Haupt-Workspace öffnen dürfen |
| `@nocobase/app-plugin-multi-portal` | `enterprise` | `preinstall-only` | Isolierte Geschäftsportale und Portalwechsel innerhalb einer einzelnen Anwendung verwalten |
| `@nocobase/app-plugin-platform-sso` | `enterprise` | `preinstall-only` | Single Sign-on, mit dem sich Mitglieder mit ihrem Plattformkonto an Kindanwendungen anmelden |
| `@nocobase/app-plugin-queue-redis` | `enterprise` | `preinstall-only` | Redis- und BullMQ-Queue-Backend über Anwendungsinstanzen hinweg |
| `@nocobase/app-plugin-realtime-redis` | `enterprise` | `preinstall-only` | Instanzübergreifende Zustellung von Realtime-Ereignissen über Redis Pub/Sub |
| `@nocobase/app-plugin-snowflake-worker` | `enterprise` | `preinstall-only` | Automatische Zuweisung von Snowflake-Worker-IDs über Instanzen hinweg samt Diagnose |
| `@nocobase/app-plugin-tenant-license` | `enterprise` | `preinstall-only` | Mandantenlizenzen synchronisieren und Portalzugriff durchsetzen |

## Veraltete Plugins

Die folgenden Plugins tragen `nocobase.pluginPolicy: "deprecated"`. Bestehende Anwendungen können sie weiter nutzen, neue Anwendungen sollten jedoch die angegebenen Nachfolger einsetzen:

| Paket | Edition | Status und empfohlener Ersatz |
| --- | --- | --- |
| `@nocobase/app-plugin-organization` | `community` | Veraltet; verwenden Sie `@nocobase/app-plugin-department` für neue Anwendungen |
| `@nocobase/app-plugin-organization-pro` | `enterprise` | Veraltet; verwenden Sie `@nocobase/app-plugin-department` optional zusammen mit `@nocobase/app-plugin-department-pro` für neue Anwendungen |
| `@nocobase/app-plugin-approval` | `pro` | Veraltetes, an den Lebenszyklus gekoppeltes Legacy-Freigabe-Plugin; verwenden Sie `@nocobase/app-plugin-approvals` (und optional `@nocobase/app-plugin-approvals-pro`) für neue Anwendungen |
| `@nocobase/app-plugin-task-center` | `pro` | Veraltet; für neue Anwendungen nicht empfohlen (bestehende Anwendungen können es weiter verwenden) |

## Versionierung und Scaffolding

- Pakete werden unabhängig voneinander versioniert; die Hauptversionsnummer eines Pakets allein zeigt nicht an, ob es sich um NocoBase 2 oder 3 handelt. Reproduzieren Sie Installationen immer über `pnpm-lock.yaml` und prüfen Sie bei Upgrades die Peer-Dependencies gemeinsam.
- Erstellen Sie eine neue Anwendung mit `pnpm create @nocobase/app@beta` (`@nocobase/create-app`) und ein neues Plugin mit `pnpm create @nocobase/plugin@beta` (`@nocobase/create-plugin`); Enterprise-Multi-Portal-Anwendungen können Geschäftsportale zusätzlich mit `@nocobase/create-portal` anlegen.
- Siehe [CLI-Referenz](cli.md) für `plugin register`, `plugin unregister`, `plugin remove`, `plugin update`, `plugin inspect` und `plugin eject` sowie [Cluster-Anpassung](../app/deployment.md) für das Zusammenspiel von Redis, RabbitMQ, Snowflake Worker und Cluster Readiness in Multi-Instanz-Deployments.

## Weiterführende Dokumentation

- Plugins über `pnpm nocobase`-Befehle registrieren, aktualisieren, prüfen und ejecten: [CLI-Referenz](cli.md)
- Wie Plugins über Client-, Server-, Datenbank- und CLI-Einstiegspunkte assembliert werden: [Plugin-Assemblierung](../framework/plugin-assembly.md)
- Verteilte Enterprise-Plugins für Multi-Instanz-Deployments kombinieren: [Deployment](../app/deployment.md)
