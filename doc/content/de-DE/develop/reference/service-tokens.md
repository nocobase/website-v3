---
title: Service-Tokens
metaDescription: "Index öffentlich exportierter ServiceTokens in den Server- und Client-Laufzeiten, Kernbibliotheken sowie offiziellen Community-, Professional- und Enterprise-Plugins von NocoBase 3 mit kanonischen Import-Unterpfaden und Service-Schnittstellen."
---

Diese Seite indiziert öffentlich exportierte `ServiceToken`-Symbole der Server-Laufzeit, der Client-Laufzeit, der Kernbibliotheken sowie der offiziellen Community-, Professional- und Enterprise-Plugins von NocoBase 3. Siehe [Dependency-Injection-Container](../framework/dependency-injection.md) für Container- und Lebenszyklus-Semantik sowie [Kernpakete und Plugins](packages-and-plugins.md) für Editionen und Installationsrichtlinien der Pakete.

## Auflösungs- und Importregeln

- **Serverseitige Auflösung:** Lösen Sie einen erforderlichen Service mit `app.container.resolve(token)` auf (wirft einen Fehler, wenn ungebunden). Prüfen Sie bei optionalen Integrationen zuerst `app.container.has(token)` oder nutzen Sie `app.container.resolveIfCreated(token)`, um eine bereits erzeugte Instanz zu lesen, ohne eine Instanziierung auszulösen.
- **Clientseitige Auflösung:** Rufen Sie in React-Komponenten `useService(token)` aus `@nocobase/app-client` auf. In clientseitigen `ServiceProvider`-Klassen und regulären Client-Services lösen Sie Abhängigkeiten über `app.container.resolve(token)` auf.
- **Dedizierte Unterpfade bevorzugen:** Importieren Sie immer das ursprüngliche Token aus dem besitzenden Paket. Existieren sowohl ein Wurzel-Barrel als auch ein fokussierter Unterpfad (etwa `@nocobase/app-server/logging` oder `<plugin>/server/tokens`), bevorzugen Sie den fokussierten Unterpfad, um Abhängigkeiten schlank zu halten.
- **Tokens niemals neu erstellen:** `createServiceToken()` prüft anhand von Objektidentität, nicht anhand von Zeichenkettengleichheit. Ein mit derselben String-ID neu erstelltes Token stimmt nicht mit der Bindung im Container überein.
- **Besitzende Pakete als Peer-Dependencies deklarieren:** Führen Sie Pakete, deren Tokens Sie importieren, in `peerDependencies` auf (und kennzeichnen Sie optionale Integrationen in `peerDependenciesMeta` mit `optional: true`), damit doppelte Installationen die Token-Identität zur Laufzeit nicht aufspalten.

```ts
import { loggingToken } from '@nocobase/app-server/logging';
import { databaseManagerToken } from '@nocobase/db';

const logger = app.container.resolve(loggingToken).getLogger('orders');
const db = app.container.resolve(databaseManagerToken);
```

## Tokens der Server-Laufzeit und Kernbibliotheken

Viele Tokens von `@nocobase/app-server` werden zusätzlich über die Paketwurzel re-exportiert; bevorzugen Sie die unten aufgeführten fokussierten Unterpfade.

### Datenbank und Beispieldaten

| Import-Unterpfad | Token | Service-Schnittstelle | Zweck |
| --- | --- | --- | --- |
| `@nocobase/db` | `databaseManagerToken` | `DatabaseManager` | Datenbankverbindungen, Collections, Repositories, Migrationen und Transaktionen verwalten |
| `@nocobase/app-server/database` | `databaseTaskHooksToken` | `DatabaseTaskHooks` | Lebenszyklus-Hooks rund um Datenbankmigrationen und Wartungsaufgaben registrieren |
| `@nocobase/app-server/database` | `databaseTaskCoordinatorToken` | `AppDatabaseTaskCoordinator` | Serialisierte Ausführung von Migrations-, Setup- und Seeding-Aufgaben koordinieren |
| `@nocobase/app-server/sample-data` | `sampleDataToken` | `SampleDataService` | Beispieldaten-Loader von Anwendungen und Plugins registrieren und ausführen |

### HTTP, OpenAPI, CLI und WebSocket

| Import-Unterpfad | Token | Service-Schnittstelle | Zweck |
| --- | --- | --- | --- |
| `@nocobase/app-server/router` | `routerToken` | `Hono` | Root-HTTP-Router des Servers zum Einbinden von Endpoints und Middleware |
| `@nocobase/app-server/router` | `apiDocsToken` | `ApiDocsService` | Metadaten für das OpenAPI-Dokument sammeln und veröffentlichen |
| `@nocobase/app-server/router` | `cliToken` | `CliService` | Manifest der Remote-Geschäfts-CLI (`/api/cli/manifest`) aggregieren und veröffentlichen |
| `@nocobase/app-server/router` | `repositoryIdempotencyToken` | `RepositoryIdempotencyConfig` | Idempotenzschlüssel und Replay-Verhalten für Repository-HTTP-Schreibvorgänge konfigurieren |
| `@nocobase/app-server/application` | `webSocketRegistryToken` | `AppWebSocketRegistry` | Serverseitige WebSocket-Upgrade-Routen und Verbindungs-Handler registrieren |

### Konfiguration und Cluster-Synchronisation

| Import-Unterpfad | Token | Service-Schnittstelle | Zweck |
| --- | --- | --- | --- |
| `@nocobase/app-server/config` | `configStoreRegistryToken` | `ConfigStoreRegistry` | Persistente Backends für den Laufzeit-Konfigurationsspeicher registrieren |
| `@nocobase/app-server/config` | `configStoreToken` | `ConfigStore` | Den aktiven Laufzeit-Konfigurationsspeicher lesen und beschreiben |
| `@nocobase/app-server/config` | `configNotifierRegistryToken` | `ConfigNotifierRegistry` | Instanzübergreifende Änderungs-Notifier für die Konfiguration registrieren |
| `@nocobase/app-server/config` | `configNotifierToken` | `ConfigChangeNotifier` | Konfigurationsänderungsereignisse instanzübergreifend veröffentlichen und abonnieren |
| `@nocobase/app-server/config` | `restartOrchestratorToken` | `RestartOrchestrator` | Neustarts oder Neuladevorgänge nach Konfigurationsänderungen koordinieren |
| `@nocobase/app-server/config` | `configNodeStatusReaderToken` | `ConfigNodeStatusReader` | Konfigurationsversionen und Synchronisationsstatus über Cluster-Knoten hinweg auslesen |

### Infrastruktur und Hilfsdienste

| Import-Unterpfad | Token | Service-Schnittstelle | Zweck |
| --- | --- | --- | --- |
| `@nocobase/app-server/caching` | `cachingToken` | `Caching` | Anwendungs-Cache, Zähler und Bloom-Filter-Dienst |
| `@nocobase/app-server/drive` | `driveManagerToken` | `NocoBaseDriveManager` | Lokale, S3-, OSS- und eigene Dateispeicher-Laufwerke verwalten |
| `@nocobase/app-server/logging` | `loggingToken` | `Logging` | Modulbezogene strukturierte Logger beziehen |
| `@nocobase/app-server/i18n` | `i18nToken` | `I18nRuntime` | Serverseitiges Laden von Lokalisierungen, Sprachauflösung und Übersetzungsfunktionen |
| `@nocobase/app-server/id-generator` | `idGeneratorToken` | `IdGeneratorService` | Global eindeutige verteilte Snowflake-IDs erzeugen |
| `@nocobase/app-server/id-generator` | `idGeneratorImplementationToken` | `IdGeneratorImplementation` | Zugrunde liegende Snowflake-Worker-Zuweisung und ID-Erzeugung bereitstellen oder ersetzen |
| `@nocobase/app-server/secrets` | `secretsServiceToken` | `SecretsService` | Gespeicherte Secrets mit AES-256-GCM über den Anwendungsschlüsselbund versiegeln und entsiegeln |
| `@nocobase/app-server/session` | `sessionManagerToken` | `NocoBaseSessionManager` | Serverseitige Sitzungen und austauschbare Session-Stores verwalten |
| `@nocobase/app-server/mailers` | `mailSenderFactoryToken` | `MailSenderFactory` | Konfigurierte SMTP- oder Resend-Mail-Sender erzeugen |
| `@nocobase/app-server/runtime-modules` | `runtimeModulesToken` | `RuntimeModuleCompiler` | Dynamische Laufzeitskripte und UI-Codemodule kompilieren und laden |
| `@nocobase/audit` | `auditServiceToken` | `AuditService` | Strukturierte Anfrage- und Geschäfts-Audit-Ereignisse ausgeben |

### Asynchrone Jobs, Queues, Message Broker und Realtime

| Import-Unterpfad | Token | Service-Schnittstelle | Zweck |
| --- | --- | --- | --- |
| `@nocobase/app-server/queue` | `queueServiceToken` | `QueueService` | Asynchrone Anwendungs-Queues erstellen und verwalten |
| `@nocobase/app-server/message-broker` | `messageBrokerServiceToken` | `MessageBrokerService` | Middleware-neutrale Nachrichtenkanäle veröffentlichen und abonnieren |
| `@nocobase/app-server/jobs` | `jobExecutorServiceToken` | `JobExecutorService` | Reguläre Hintergrundjobs und wiederkehrende Jobs registrieren und planen |
| `@nocobase/app-server/jobs` | `managedJobExecutorServiceToken` | `ManagedJobExecutorService` | Verwalteten Job-Executor mit einheitlicher Lebenszyklusverfolgung beziehen |
| `@nocobase/app-server/realtime` | `realtimeServiceToken` | `RealtimeService` | Realtime-Topics autorisieren und Ereignisse an abonnierte Clients pushen |
| `@nocobase/app-server/realtime` | `realtimePrincipalResolverToken` | `RealtimePrincipalResolver` | Authentifizierten Principal einer Realtime-Verbindung auflösen |
| `@nocobase/app-server/realtime` | `realtimeBrokerRegistryToken` | `RealtimeBrokerRegistry` | Instanzübergreifende Realtime-Fan-out-Broker (wie Redis Pub/Sub) registrieren |

## Tokens der Client-Laufzeit

Alle Tokens der Client-Laufzeit werden für Browser-Komponenten und Client-Services aus `@nocobase/app-client` exportiert.

| Import-Unterpfad | Token | Service-Schnittstelle | Zweck |
| --- | --- | --- | --- |
| `@nocobase/app-client` | `apiClientToken` | `ApiClient` | Client für HTTP-, Streaming- und Remote-Repository-Anfragen |
| `@nocobase/app-client` | `realtimeClientToken` | `RealtimeClient` | Browser-Client für Realtime-Verbindungen, Wiederverbindungen und Topic-Abonnements |
| `@nocobase/app-client` | `toasterToken` | `Toaster` | Standard-shadcn-Toast-Rückmeldungen auslösen (in Komponenten `useToaster()` bevorzugen) |

## Tokens offizieller Community-Plugins

Community-Plugins exportieren serverseitige Service- und Erweiterungspunkt-Tokens sowie Client-Tokens, sofern UI-Erweiterbarkeit unterstützt wird.

### Authentifizierung, Autorisierung, Benutzer und API-Schlüssel

| Import-Unterpfad | Token | Service-Schnittstelle | Zweck |
| --- | --- | --- | --- |
| `@nocobase/app-plugin-authentication/server` | `authenticationToken` | `Auth` | Auth-Laufzeit und Routen-Guard-Middleware (`required()`, `optional()`, usw.) |
| `@nocobase/app-plugin-authentication/server` | `authenticationSettingsServiceToken` | `AuthenticationSettingsService` | Anmeldemethoden und Kontosicherheitseinstellungen lesen und aktualisieren |
| `@nocobase/app-plugin-authentication/server` | `userAdministrationServiceToken` | `UserAdministrationService` | Benutzer anlegen, deaktivieren und entfernen sowie Sitzungen widerrufen |
| `@nocobase/app-plugin-authentication/server` | `signInMethodsToken` | `SignInMethodRegistry` | Zusätzliche Anmeldemethoden registrieren oder integrierte Provider in den Auth-Einstellungen ausblenden |
| `@nocobase/app-plugin-authentication/server` | `authenticatorTypesToken` | `AuthenticatorTypeRegistry` | Eigene Server-Authentifikatortypen (z. B. LDAP oder IM-Anmeldung) registrieren |
| `@nocobase/app-plugin-authentication/server` | `authenticationAuthorizationToken` | `Authorization` | Optionale unidirektionale Kern-Autorisierungsbrücke für die Authentifizierung |
| `@nocobase/app-plugin-authentication/server` | `authenticationSettingsAccessToken` | `MiddlewareHandler` | Guard-Middleware zum Schutz des Lesezugriffs auf Authentifizierungseinstellungen |
| `@nocobase/app-plugin-authentication/server` | `authenticationSettingsConfigureAccessToken` | `MiddlewareHandler` | Guard-Middleware zum Schutz von Änderungen an Authentifizierungseinstellungen |
| `@nocobase/app-plugin-authentication/client` | `authenticationClientToken` | `unknown` | Browser-Instanz des Better-Auth-Clients |
| `@nocobase/app-plugin-authentication/client` | `authenticationPermissionCheckToken` | `AuthenticationPermissionCheck` | Client-Berechtigungsprüfungs-Callback, von der Autorisierung für Auth-Seiten verdrahtet |
| `@nocobase/app-plugin-authentication/client` | `clientAuthenticatorTypesToken` | `ClientAuthenticatorTypeRegistry` | Browser-Anmeldeschaltflächen, Formulare und Sicherheitsbereiche registrieren |
| `@nocobase/app-plugin-authorization/server` | `authorizationToken` | `AppAuthorization` | Serverseitige Autorisierungs-Middleware, Berechtigungs-Guards und Auflösung von Datensatzbereichen |
| `@nocobase/app-plugin-authorization/client` | `authorizationClientToken` | `AuthorizationClient` | Laden von Client-Berechtigungs-Snapshots und Zugriffsprüfungen |
| `@nocobase/app-plugin-authorization/client` | `authorizationSettingsToken` | `AuthorizationSettings` | Konfiguration der Autorisierungseinstellungsseite (auch aus `/client/settings`) |
| `@nocobase/app-plugin-users/server/tokens` | `userManagementServiceToken` | `UserManagementService` | Benutzerlisten, Profile, Einladungen, Rollenzuweisungen und Statusverwaltung |
| `@nocobase/app-plugin-users/server/tokens` | `userRoleScopeRegistryToken` | `UserRoleScopeRegistry` | Rollenbezogene Regeln zur Benutzersichtbarkeit registrieren |
| `@nocobase/app-plugin-users/server/tokens` | `userAccountEventsToken` | `UserAccountEvents` | Ereignisse beim Anlegen, Aktualisieren und Statuswechsel von Benutzerkonten abonnieren |
| `@nocobase/app-plugin-users/server/tokens` | `userScopeServiceToken` | `UserScopeService` | Benutzerbereichsfilter und sichtbare Mitgliedermengen auswerten |
| `@nocobase/app-plugin-users/server/tokens` | `userPreferencesServiceToken` | `UserPreferencesService` | Benutzerspezifische Einstellungen lesen und aktualisieren |
| `@nocobase/app-plugin-users/server/tokens` | `setPrimaryDepartmentToken` | `SetPrimaryDepartment` | Hook zum Aktualisieren der Hauptabteilung eines Mitglieds |
| `@nocobase/app-plugin-users/client` | `userScopeTypesToken` | `UserScopeTypeRegistry` | Client-Auswahltypen für Benutzerbereiche registrieren |
| `@nocobase/app-plugin-api-keys/server` | `apiKeyScopesToken` | `ApiKeyScopes` | Berechtigungsbereiche und Objektquellen für API-Schlüssel registrieren und auflösen |
| `@nocobase/app-plugin-api-keys/server` | `memberApiKeysToken` | `MemberKeys` | Persönliche Mitglieder-API-Schlüssel verwalten |
| `@nocobase/app-plugin-api-keys/server` | `scopedApiKeysToken` | `ScopedApiKeys` | Scoped API Keys validieren und verwalten |
| `@nocobase/app-plugin-api-keys/server` | `systemApiKeysToken` | `SystemApiKeys` | Nicht-menschliche System-API-Schlüssel verwalten |
| `@nocobase/app-plugin-api-keys/server` | `idleApiKeysToken` | `IdleKeys` | Inaktive API-Schlüssel prüfen und darüber benachrichtigen |
| `@nocobase/app-plugin-auth-ldap/server/tokens` | `authLdapServiceToken` | `AuthLdapService` | LDAP- und Active-Directory-Authentifizierung sowie Verzeichnissynchronisation |
| `@nocobase/app-plugin-auth-ldap/server/tokens` | `ldapDirectoryFactoryToken` | `LdapDirectoryFactory` | Factory zum Erzeugen oder Ersetzen von LDAP-Verzeichnis-Clients |
| `@nocobase/app-plugin-verification/server/tokens` | `verificationServiceToken` | `VerificationService` | Einmalcodes und Step-up-Nachweise ausstellen und prüfen |

### Abteilungen, Dateien und Kernfunktionen

| Import-Unterpfad | Token | Service-Schnittstelle | Zweck |
| --- | --- | --- | --- |
| `@nocobase/app-plugin-department/server/tokens` | `departmentQueryServiceToken` | `DepartmentQueryService` | Abteilungsmitglieder, Leitungen, Benutzerabteilungen und disziplinarische Vorgesetzte abfragen |
| `@nocobase/app-plugin-department/server/tokens` | `departmentScopeServiceToken` | `DepartmentScopeService` | Abteilungs-Bereichsfilter `mine` und `mineAndBelow` erstellen |
| `@nocobase/app-plugin-department/server/tokens` | `departmentExtensionsToken` | `DepartmentExtensions` | Vorgesetzten-Kantenquellen, Mitglieder-Editoren, Entfernungs-Hooks und Änderungs-Listener registrieren |
| `@nocobase/app-plugin-department/server/tokens` | `departmentSourcesToken` | `DepartmentSourcesRegistry` | Auswählbare Abteilungsquellen für eingeschränkte Picker registrieren |
| `@nocobase/app-plugin-department/client` | `departmentClientExtensionsToken` | `DepartmentClientExtensions` | Eigene Aktionen und Editor-Abschnitte auf Seiten für Abteilungsmitglieder ergänzen |
| `@nocobase/app-plugin-file/server` | `serverFileRepositoryManagerToken` | `ServerFileRepositoryManager` | Serverseitige Datei-Repositories registrieren sowie Uploads und Inhaltsabrufe verarbeiten |
| `@nocobase/app-plugin-file/client` | `clientFileRepositoryManagerToken` | `ClientFileRepositoryManager` | Clientseitige Datei-Uploads und Abfragen von Datei-Repositories verwalten |
| `@nocobase/app-plugin-file/client` | `fileUploadLimitsToken` | `FileUploadLimits` | Effektive clientseitige Upload-Größenlimits pro Speicherlaufwerk auslesen |
| `@nocobase/app-plugin-concurrency/server` | `concurrencyServiceToken` | `ConcurrencyService` | Geschützte kritische Abschnitte mit fachlichen Mutexen und Parallelitätsgrenzen ausführen |
| `@nocobase/app-plugin-message-broker/server` | `messageBrokerOutboxRelayToken` | `OutboxRelay` | Polling und Ereigniszustellung der transaktionalen Outbox steuern |
| `@nocobase/app-plugin-scheduler/server` | `schedulerReadinessToken` | `SchedulerReadiness` | Cluster-Tauglichkeitsstatus des Scheduler-Backends prüfen |
| `@nocobase/app-plugin-scheduler/server/tokens` | `schedulerServiceToken` | `SchedulerService` | Veralteter Scheduler-Erweiterungspunkt (deprecated; verwenden Sie `jobExecutorServiceToken` aus `@nocobase/app-server/jobs`) |
| `@nocobase/app-plugin-table-views/server/tokens` | `tableViewSourcesToken` | `TableViewSourceRegistry` | Tabellenquellen für persönliche und Standard-Tabellenansichten registrieren |
| `@nocobase/app-plugin-demo-mode/server/tokens` | `demoModeServiceToken` | `DemoModeService` | Demo-Modus-Status, Besucherkonten und Reset-Lebenszyklus abfragen |
| `@nocobase/app-plugin-demo-mode/server/tokens` | `demoConfigurationToken` | `DemoConfigurationService` | Demo-Schreibschutz und geplante Reset-Einstellungen lesen und aktualisieren |
| `@nocobase/app-plugin-demo-mode/server/tokens` | `demoDataToken` | `DemoDataService` | Anwendungseigene Demo-Datensätze registrieren, befüllen und zurücksetzen |

### Benachrichtigungen und E-Mail

| Import-Unterpfad | Token | Service-Schnittstelle | Zweck |
| --- | --- | --- | --- |
| `@nocobase/app-plugin-notification/server` | `notificationServiceToken` | `NotificationService` | Geschäftsbenachrichtigungen versenden und Zustellstatus abfragen |
| `@nocobase/app-plugin-notification/server` | `notificationExtensionRegistryToken` | `NotificationExtensionRegistry` | Eigene Benachrichtigungstypen, Kanäle und Renderer registrieren |
| `@nocobase/app-plugin-notification/server` | `notificationTemplateRegistryToken` | `NotificationTemplateRegistry` | Mehrkanal-Benachrichtigungsvorlagen registrieren und rendern |
| `@nocobase/app-plugin-notification/server` | `notificationUserLocalesToken` | `NotificationUserLocales` | Bevorzugte Sprachen der Empfänger für lokalisierte Zustellung auflösen |
| `@nocobase/app-plugin-notification/client` | `notificationChannelTypesToken` | `NotificationChannelTypeRegistry` | Kanalkonfigurationsformulare in den Benachrichtigungseinstellungen registrieren |
| `@nocobase/app-plugin-notification/client` | `notificationPreferenceSectionsToken` | `NotificationPreferenceSectionRegistry` | Eigene Abschnitte auf der persönlichen Benachrichtigungs-Einstellungsseite registrieren |
| `@nocobase/app-plugin-notification-in-app/server` | `inAppNotificationStoreToken` | `InAppStore` | In-App-Posteingangsnachrichten und Lesestatus speichern und abfragen |
| `@nocobase/app-plugin-notification-in-app/client` | `inboxRenderersToken` | `InboxRenderers` | Eigene Posteingangs-Renderer für bestimmte Benachrichtigungstypen registrieren |
| `@nocobase/app-plugin-notification-in-app/client` | `inboxSourcesToken` | `InboxSources` | Zusätzliche Nachrichtenquellen in den In-App-Posteingang einbinden |
| `@nocobase/app-plugin-notification-providers/server` | `smsProviderRegistryToken` | `SmsProviderRegistry` | SMS-Anbieteradapter registrieren (auch aus `/sms`) |
| `@nocobase/app-plugin-notification-providers/server` | `userPhoneDirectoryToken` | `UserPhoneDirectory` | Telefonnummern von Benutzern für SMS-Benachrichtigungen auflösen |
| `@nocobase/app-plugin-notification-web-push/server/tokens` | `webPushServiceToken` | `WebPushService` | Web-Push-Abonnements verwalten und Push-Benachrichtigungen senden |
| `@nocobase/app-plugin-mail/server` | `mailServiceToken` | `MailService` | Nachrichten senden, Postfächer abfragen und Postfachsynchronisation anstoßen |
| `@nocobase/app-plugin-mail/server` | `mailProviderRegistryToken` | `MailProviderRegistry` | Eigene Provider-Adapter für E-Mail-Synchronisation und -Versand registrieren |
| `@nocobase/app-plugin-mail/server` | `mailCredentialVaultToken` | `MailCredentialVault` | Verschlüsselte OAuth- und Passwort-Zugangsdaten für Postfächer speichern und lesen |
| `@nocobase/app-plugin-mail/client` | `mailClientToken` | `MailClient` | Clientseitiger Postfach-Datenzugriff und Zustandskoordination |
| `@nocobase/app-plugin-mail/client` | `mailExtensionsToken` | `MailExtensions` | Eigene Aktionen und verknüpfte Panels in der E-Mail-Oberfläche registrieren |

### Agenten, Freigaben und Wissensdatenbank

| Import-Unterpfad | Token | Service-Schnittstelle | Zweck |
| --- | --- | --- | --- |
| `@nocobase/app-plugin-agents/server/tokens` | `agentsToken` | `Agents` | Zusammengesetzte Agenten-Laufzeit: Agenten, Modell-Gateway, Konversationen, Läufe, Runner und Verteilung |
| `@nocobase/app-plugin-agents/server/tokens` | `agentsAccessToken` | `AgentsAccess` | Fachliche Aktionsbereiche des Aufrufers für Agenten auflösen |
| `@nocobase/app-plugin-agents/server/tokens` | `skillPolicyToken` | `SkillPolicy` | Geschützte Skills gegen Änderungen, Löschungen oder Anhänge über die Admin-API absichern |
| `@nocobase/app-plugin-agents/server/tokens` | `usagePolicyToken` | `UsagePolicy` | Steuern, welche Agentenläufe in Nutzungsberichten sichtbar sind |
| `@nocobase/app-plugin-agents/server/tokens` | `mcpServiceToken` | `McpService` | MCP-Kataloge, Tool-Aufrufe und Einstellungen verwalten |
| `@nocobase/app-plugin-agents/server/tokens` | `cliAccessServiceToken` | `CliAccessService` | Kataloge, Artefakte und Zugriffskonfiguration der gebrandeten Remote-CLI verwalten |
| `@nocobase/app-plugin-approvals/server/tokens` | `approvalDefinitionsServiceToken` | `ApprovalDefinitionsService` | Versionen von Freigabedefinitionen, Aktivierung und Versionssuche verwalten |
| `@nocobase/app-plugin-approvals/server/tokens` | `approvalEngineToken` | `ApprovalEngine` | Kern-Engine zur Ausführung von Freigabedokumenten und -aufgaben |
| `@nocobase/app-plugin-approvals/server/tokens` | `approvalViewsToken` | `ApprovalViews` | Lesemodell des Freigabecenters: Listen, Zähler, Details, Zeitachse und erwarteter Pfad |
| `@nocobase/app-plugin-approvals/server/tokens` | `approvalDocumentsToken` | `ApprovalDocuments` | Schreibdienst zum Erstellen, Speichern, Einreichen und Zurückziehen von Dokumenten |
| `@nocobase/app-plugin-approvals/server/tokens` | `approvalActionsToken` | `ApprovalActions` | Aufgabenaktionen wie Freigeben, Ablehnen, Weiterleiten und Prüfer hinzufügen ausführen |
| `@nocobase/app-plugin-approvals/server/tokens` | `approvalManagementToken` | `ApprovalManagement` | Versionen, beteiligte Personen, Einstellungen und Initiatoren verwalten |
| `@nocobase/app-plugin-approvals/server/tokens` | `approvalPackagesToken` | `ApprovalPackages` | Paketimport beim Start und Verfolgung der Repository-Auslieferung |
| `@nocobase/app-plugin-approvals/server/tokens` | `approvalFunctionsToken` | `ApprovalFunctions` | Eigene Code-Funktionen für Freigaben registrieren und aufrufen (auch aus `/server`) |
| `@nocobase/app-plugin-approvals/server/tokens` | `approvalExtensionsToken` | `ApprovalExtensionRegistry` | Erweiterungen für Freigabeschritte, Bearbeiter und Laufzeit registrieren |
| `@nocobase/app-plugin-approvals/server/tokens` | `approvalAccessRegistryToken` | `ApprovalAccessRegistry` | Eigene Zugriffsprüfer für Freigaben registrieren |
| `@nocobase/app-plugin-approvals/server/tokens` | `approvalNoticeExtensionsToken` | `ApprovalNoticeExtensions` | Eigene Benachrichtigungsereignisse für Freigaben registrieren |
| `@nocobase/app-plugin-approvals/server/tokens` | `approvalLifecycleRuntimeToken` | `ApprovalLifecycles` | Zugrunde liegende Datensatz-Lebenszyklus-Laufzeit für Freigabedokumente |
| `@nocobase/app-plugin-approvals/server/tokens` | `approvalsConfigToken` | `ApprovalsConfig` | Beim Start validierte, aufgelöste Konfiguration des Freigaben-Plugins |
| `@nocobase/app-plugin-approvals/server/tokens` | `approvalLocalSyncToken` | `boolean` | Kennzeichen für lokalen Synchronisationsmodus ohne Import aus dem Server-Arbeitsverzeichnis |
| `@nocobase/app-plugin-approvals/server/tokens` | `approvalLockRunnerToken` | `LockRunner` | Gemeinsamer verteilter Lock-Runner auf Basis des Concurrency-Plugins |
| `@nocobase/app-plugin-knowledge/server/tokens` | `knowledgeToken` | `Knowledge` | Wissensbereiche, versionierte Markdown-Dokumente, Änderungsvorschläge und Snapshots verwalten |
| `@nocobase/app-plugin-knowledge/server/tokens` | `knowledgeIndexingToken` | `KnowledgeIndexing` | Dokument-Chunking, Vektorindexierungsjobs und semantische Suche verwalten |
| `@nocobase/app-plugin-knowledge/server/tokens` | `knowledgeIndexingExtensionsToken` | `KnowledgeIndexingRegistry` | Eigene Indexierungs-Provider und Embedding-Backends für die Wissensdatenbank registrieren |
| `@nocobase/app-plugin-knowledge/server/tokens` | `knowledgeAccessToken` | `KnowledgeAccessResolver` | Lese- und Schreibzugriff des Aufrufers auf Wissensbereiche und Dokumente auflösen |
| `@nocobase/app-plugin-knowledge/client/indexing` | `knowledgeIndexingFormsToken` | `IndexingFormRegistry` | Client-Konfigurationsformulare für Indexierungs-Provider der Wissensdatenbank registrieren |

## Tokens kommerzieller Plugins (Professional und Enterprise)

Die folgenden öffentlichen Tokens werden von kommerziellen Plugins unter Professional- oder Enterprise-Lizenzen exportiert.

| Import-Unterpfad | Edition | Token | Service-Schnittstelle | Zweck |
| --- | --- | --- | --- | --- |
| `@nocobase/app-plugin-approvals-pro/server/tokens` | `pro` | `approvalProCapabilitiesToken` | `ApprovalProCapabilities` | Kommerzielle Freigabefunktionen und Build-Bereitschaft des Frontends melden (auch aus `/server`) |
| `@nocobase/app-plugin-approvals-pro/server/tokens` | `pro` | `approvalDesignerToken` | `ApprovalDesignerService` | Entwürfe und Veröffentlichungen im visuellen Online-Designer verwalten |
| `@nocobase/app-plugin-approvals-pro/server/tokens` | `pro` | `approvalDelegationsToken` | `ApprovalDelegations` | Persönliche Vertretungsregeln für Freigaben verwalten |
| `@nocobase/app-plugin-approvals-pro/server/tokens` | `pro` | `approvalCommandsToken` | `ProDocumentCommands` | Kommerzielle Freigabe-Dokumentbefehle ausführen (Übergabe, Abstimmung usw.) |
| `@nocobase/app-plugin-approvals-pro/server/tokens` | `pro` | `approvalPrintsToken` | `ApprovalPrints` | Druckvorlagen und Exporte für Freigabedokumente verwalten |
| `@nocobase/app-plugin-approvals-pro/server/tokens` | `pro` | `approvalTestRunsToken` | `PackageTestRuns` | Testläufe von Freigabepaketen ausführen und prüfen |
| `@nocobase/app-plugin-approvals-pro/server/tokens` | `pro` | `approvalUiCodeToken` | `ApprovalUiCode` | Benutzerdefinierten UI-Code für Freigabeschritte kompilieren und verwalten |
| `@nocobase/app-plugin-approvals-pro/server/tokens` | `pro` | `approvalHookOutboxToken` | `HookOutbox` | Externe Freigabeverbindungen und ausgehende Webhooks zustellen |
| `@nocobase/app-plugin-audit/server/tokens` | `enterprise` | `auditStoreToken` | `AuditStore` | Datenbank-Audit-Protokolle speichern, abfragen und bereinigen |
| `@nocobase/app-plugin-audit/server/tokens` | `enterprise` | `auditExportsToken` | `AuditExports` | Asynchrone CSV- und Excel-Exporte von Audit-Protokollen erstellen und streamen |
| `@nocobase/app-plugin-cluster-readiness/server` | `enterprise` | `distributedStatusToken` | `DistributedStatusRegistry` | Multi-Instanz-Tauglichkeitsprüfungen von Subsystemen registrieren |
| `@nocobase/app-plugin-cluster-readiness/client` | `enterprise` | `distributedStatusSlotsToken` | `DistributedStatusSlots` | Eigene Diagnose-UI-Slots auf der Seite Cluster Readiness registrieren |
| `@nocobase/app-plugin-department-pro/server/route-kit` | `enterprise` | `directSuperiorsToken` | `DirectSuperiors` | Direkte Vorgesetztenbeziehungen und Zyklusbereinigung verwalten (über `route-kit` für per Eject übernommene Routen exportiert) |
| `@nocobase/app-plugin-department-pro/server/route-kit` | `enterprise` | `changeLogExportsToken` | `ChangeLogExports` | Exportjobs für das Abteilungs-Änderungsprotokoll verwalten (über `route-kit` für per Eject übernommene Routen exportiert) |
| `@nocobase/app-plugin-deployment/server/tokens` | `enterprise` | `deploymentServiceToken` | `DeploymentService` | Anwendungspakete, Laufzeitknoten, Instanzen und Deployment-Pipelines verwalten |
| `@nocobase/app-plugin-deployment/server/tokens` | `enterprise` | `deploymentOptionsToken` | `DeploymentOptions` | Aufgelöste Laufzeitoptionen des Deployment-Plugins auslesen |
| `@nocobase/app-plugin-deployment/server` | `enterprise` | `daemonConnectionsToken` | `DaemonConnections` | Aktive Steuerungsverbindungen zu entfernten App-Daemon-Knoten verwalten |
| `@nocobase/app-plugin-deployment/server/hosting` | `enterprise` | `mainDeploymentNodesToken` | `MainDeploymentNodes` | Im Hauptanwendungs-Hosting-Modus verfügbare Deployment-Knoten auflisten |
| `@nocobase/app-plugin-deployment/server/hosting` | `enterprise` | `mainDeploymentHostToken` | `LocalDeploymentHost \| null` | Auf den an die Hauptanwendung gebundenen lokalen Deployment-Host zugreifen |
| `@nocobase/app-plugin-deployment/client/settings` | `enterprise` | `hostingPlatformToken` | `HostingPlatform` | Plattformzugriffs- und Integrationskomponenten in Seiten verwalteter Instanzen injizieren |
| `@nocobase/app-plugin-identity-provider/server/tokens` | `enterprise` | `identityProviderServiceToken` | `IdentityProviderService` | Kern-Service des OpenID-Connect-Identity-Providers (auch aus `/server`) |
| `@nocobase/app-plugin-identity-provider/server/tokens` | `enterprise` | `identityApplicationAccessToken` | `IdentityApplicationAccess` | Mitgliederzugriff auf angebundene OIDC-Client-Anwendungen auswerten |
| `@nocobase/app-plugin-multi-app/server` | `enterprise` | `platformAccessServiceToken` | `PlatformAccessService` | Katalog der Kindanwendungen und Zugriffsfreigaben für Mitglieder verwalten |
| `@nocobase/app-plugin-multi-app/server` | `enterprise` | `platformAccessOptionsToken` | `PlatformAccessOptions` | Konfiguration für den Multi-App-Plattformzugriff auslesen |
| `@nocobase/app-plugin-multi-portal/server/tokens` | `enterprise` | `portalCenterServiceToken` | `PortalCenterService` | Portal-Manifeste, Routing-Dispatch und Portalverzeichnis verwalten |
| `@nocobase/app-plugin-snowflake-worker/server/tokens` | `enterprise` | `snowflakeWorkerStoreToken` | `WorkerStore` | Cluster-Leases für Snowflake-Worker-IDs lesen und pflegen |

## Route-Kit-Tokens für per Eject übernommene Routen

Viele offizielle Plugins stellen zusätzlich Unterpfade wie `/server/route-kit` (oder `/server/route-kit/*`, `/server/picker-kit`) bereit, die routenbezogene interne Tokens exportieren (zum Beispiel `authenticatorAdministrationToken` in `authentication`, `notificationRuntimeToken` in `notification`, `schedulerAdministrationToken` in `scheduler`, `mailAssemblyInfoToken` in `mail`, `demoWriteGuardToken` in `demo-mode`, `daemonCredentialsToken` in `deployment` sowie `directSuperiorsToken` und `changeLogExportsToken` in `department-pro`).

Diese Unterpfade sind für Routen reserviert, die per `pnpm nocobase plugin eject` in eine Anwendung übernommen wurden, damit angepasste Routendateien weiterhin die Guards und internen Services des Plugins mitnutzen können. Regulärer Anwendungs- und Plugin-Code sollte stattdessen auf `/server`, `/server/tokens` oder `/client` setzen. Siehe [Quellcode-Anpassung](../plugins/delivery/source-customization.md) für Eject-Grenzen und Kompatibilitätsregeln.

## Weiterführende Dokumentation

- Container-Zustandsautomat, Token-Identitätsregeln und Registrierung von Test-Doubles: [Dependency-Injection-Container](../framework/dependency-injection.md)
- Anwendungsservices auf Server und Client registrieren und auflösen: [Server › Services und Container](../app/server/services-and-container.md), [Client › Services und Container](../app/client/services-and-container.md)
- Regeln zur Wiederverwendung von `route-kit`-Tokens in ejecteten Plugin-Routen: [Quellcode-Anpassung](../plugins/delivery/source-customization.md)
