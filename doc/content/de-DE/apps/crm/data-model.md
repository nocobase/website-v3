---
title: "Datenmodell"
description: "Tabellen, Felder und Werte in NocoCRM, Beziehungen zwischen Datensätzen sowie Anleitungen zum Hinzufügen von Feldern, Anpassen von Optionen und Anlegen neuer Tabellen."
---

Diese Seite beschreibt die Tabellen, Felder und Datensatzbeziehungen von NocoCRM sowie die Vorgehensweise bei Änderungen am Datenmodell. Die vollständigen Felddefinitionen befinden sich im Repository unter `server/providers/crm/schema.ts`.

## Allgemeine Konventionen

- **Tabellen**: Jedes der sechs Geschäftsobjekte hat eine eigene Tabelle: `crmLeads`, `crmCompanies`, `crmContacts`, `crmOpportunities`, `crmTasks` und `crmApprovals`.
- **Beziehungen**: Datensätze verweisen über ID-Felder aufeinander. Auf Datenbankebene gibt es keine Fremdschlüssel-Constraints; `CrmService` sorgt für die referentielle Integrität.
- **Felddefinitionen**: Sie liegen in `schema.ts`. Formulare, Listen, Validierung, API-Dokumentation sowie Import und Export werden vollständig daraus generiert.
- **Benutzerdefinierte Felder**: Felder, die Administratoren über die Oberfläche für Firmen und Kontakte anlegen. Ihre Definitionen stehen in der Zeile `customFields` von `crmSettings`, ihre Werte als JSON im Feld `customFields` des jeweiligen Datensatzes; eine Migration ist nicht erforderlich. Siehe [Benutzerdefinierte Felder](custom-fields.md).
- **Auswahloptionen**: Sie stehen ebenfalls in `schema.ts` und lassen sich nicht über die Oberfläche hinzufügen oder entfernen; die Anzeigenamen liegen in `client/locales/crm/`. Die KI pflegt eine eigene Kopie der Bezeichnungen für Deal-Phasen, Freigabethemen, Freigabestatus und Kontaktrollen im Deal unter `server/locales/crm-ai/texts/`.
- **Datenbank**: Standardmäßig SQLite; PostgreSQL und MySQL werden ebenfalls unterstützt. Tabellen- und Spaltennamen verwenden in der Datenbank Unterstriche, etwa `crm_leads` und `owner_id`.

## Beziehungen zwischen Datensätzen

| Datensatz | Verknüpft mit | Felder |
| --- | --- | --- |
| Kontakt | Firma | `companyId` |
| Deal | Firma, beteiligte Kontakte | `companyId`, `contacts` |
| Freigabe | Deal | `opportunityId` |
| Aufgabe | Lead, Firma, Deal | `leadId`, `companyId`, `opportunityId` |
| Lead | Firma, Kontakt und Deal, in die der Lead umgewandelt wurde | `convertedCompanyId`, `convertedContactId`, `convertedOpportunityId` |
| Zeitleiste | Beliebiger Datensatz | `entity`, `recordId` |

## Geschäftsobjekte

### Leads

Leads (`crmLeads`) erfassen noch unbestätigte potenzielle Deals oder potenzielle Kunden.

| Feld | Beschreibung |
| --- | --- |
| `name`, `phone`, `email`, `linkedin`, `jobTitle`, `gender` | Name, Telefonnummer, E-Mail-Adresse, LinkedIn-Profil, Position und Geschlecht des Kontakts |
| `company`, `website`, `industry`, `employees`, `annualRevenue`, `currency`, `country`, `state`, `city`, `address`, `companyDescription` | Firmenname, Website, Branche, Mitarbeiterzahl, Jahresumsatz samt Währung, Land / Region, Bundesland / Provinz, Stadt, Adresse und Firmenbeschreibung |
| `message`, `attachments` | Ursprüngliche Nachricht und angehängte Dateien |
| `source` | Quelle |
| `status`, `invalidReason` | Status: `New`, `Working`, `Nurturing`, `Converted`, `Invalid`; beim Status `Invalid` ist ein Grund anzugeben |
| `pooledAt` | Zeitpunkt, zu dem der Lead in den Lead-Pool gelangt ist; ein Lead mit leerer `ownerId` befindet sich im Pool |
| `customFields` | Werte der benutzerdefinierten Felder von Firma und Kontakt, die beim Umwandeln jeweils übertragen werden |
| `convertedAt`, `convertedCompanyId`, `convertedContactId`, `convertedOpportunityId` | Zeitpunkt der Umwandlung sowie IDs der daraus entstandenen Firma, des Kontakts und des Deals |

### Firmen

Firmen (`crmCompanies`) bilden Organisationen und Unternehmen ab, mit denen eine Geschäftsbeziehung besteht.

| Feld | Beschreibung |
| --- | --- |
| `name`, `website`, `linkedin`, `industry`, `employees`, `annualRevenue`, `currency`, `country`, `state`, `city`, `address`, `description` | Firmenname, Website, LinkedIn-Profil, Branche, Mitarbeiterzahl, Jahresumsatz samt Währung, Land / Region, Bundesland / Provinz, Stadt, Adresse und Beschreibung |
| `type` | Typ: `Direct customer`, `Partner`, `Reseller`, `Other` |
| `source` | Quelle |
| `status`, `churnReason` | Status: `Prospect`, `Qualified`, `Customer`, `Inactive`, `Churned`; beim Status `Churned` ist ein Abwanderungsgrund erforderlich. Eine aus einem Lead entstandene Firma erhält den Status `Qualified` und wechselt zu `Customer`, sobald einer ihrer Deals gewonnen wird |
| `attachments` | Dateien |
| `customFields` | Werte der benutzerdefinierten Felder |
| `signalsWatched`, `signalsCheckedAt` | Ob Firmensignale überwacht werden und wann die letzte Prüfung stattfand |

### Kontakte

Kontakte (`crmContacts`) repräsentieren die Ansprechpersonen in Kundenunternehmen.

| Feld | Beschreibung |
| --- | --- |
| `name`, `phone`, `email`, `linkedin`, `jobTitle`, `gender` | Name, Telefonnummer, E-Mail-Adresse, LinkedIn-Profil, Position und Geschlecht |
| `companyId`, `employed`, `primary` | Zugehörige Firma, ob die Person dort noch beschäftigt ist und ob sie Hauptansprechperson der Firma ist |
| `customFields` | Werte der benutzerdefinierten Felder |
| `source` | Quelle |

### Deals

Deals (`crmOpportunities`) bilden laufende oder bereits abgeschlossene Geschäftschancen ab und begleiten den gesamten Prozess vom Erstkontakt bis zum Abschluss.

| Feld | Beschreibung |
| --- | --- |
| `name` | Deal-Name |
| `companyId` | Zugehörige Firma |
| `contacts` | Kontakte der Firma und ihre Rolle bei der Entscheidung in diesem Deal: `Decision maker`, `Champion`, `Evaluator`, `Influencer`, `End user`, `Blocker`, `Other` |
| `description`, `attachments` | Beschreibung und Dateien |
| `stage`, `lostReason`, `pauseReason`, `resumeAt`, `closedAt` | Phase: `Initial contact`, `Qualification`, `Validation`, `Proposal`, `Negotiation`, `Contract`, `Won`, `Lost`, `Paused`. Bei `Lost` ist ein Verlustgrund erforderlich, bei `Paused` ein Pausierungsgrund (optional mit Wiederaufnahmedatum). Das Abschlussdatum wird gesetzt, sobald die Phase auf `Won` oder `Lost` wechselt |
| `amount`, `currency`, `expectedCloseAt` | Betrag, Währung und erwartetes Abschlussdatum; die Währung übernimmt standardmäßig die Einstellung aus den Systemeinstellungen |
| `source` | Quelle |
| `businessType` | Geschäftstyp: `New business`, `Expansion`, `Cross-sell`, `Renewal`, `Tender`, `Other` |

### Aufgaben

Aufgaben (`crmTasks`) verwalten anstehende To-dos.

| Feld | Beschreibung |
| --- | --- |
| `name` | Aufgabentitel |
| `status` | Status: `Not done`, `Completed`, `Cancelled` |
| `dueAt`, `completedAt` | Fälligkeitszeitpunkt und Abschlusszeitpunkt |
| `leadId`, `companyId`, `opportunityId` | Verknüpfter Lead, verknüpfte Firma und verknüpfter Deal |
| `internalParticipants` | Beteiligte Kolleginnen und Kollegen |
| `description`, `result`, `attachments` | Beschreibung, Ergebnis und Dateien |

### Freigaben

Freigaben (`crmApprovals`) speichern Freigabeanträge zu einem Deal.

| Feld | Beschreibung |
| --- | --- |
| `name` | Freigabetitel |
| `opportunityId` | Zugehöriger Deal |
| `topic`, `description`, `attachments` | Thema, Antragsdetails und Dateien; Themen: `Discount`, `Payment terms`, `Contract terms`, `Commitment`, `Other` |
| `approverId` | Person, die entschieden hat; leer, solange der Antrag aussteht – währenddessen geben die offenen Aufgaben des Approvals-Plugins an, auf wen gewartet wird |
| `status` | Status: `Draft`, `Pending approval`, `Approved`, `Rejected`, `Withdrawn` |
| `decisionComment`, `submittedAt`, `decidedAt`, `statusChangedAt` | Entscheidungskommentar, Einreichungszeitpunkt, Entscheidungszeitpunkt und Zeitpunkt der letzten Statusänderung |
| `lifecycleVersion`, `lifecycleDefinition` | Prozessversion aus früheren Releases; wird nicht mehr verwendet |

<span id="common-fields"></span>
### Gemeinsame Felder

Alle sechs Objekte besitzen die folgenden Felder, die in den obigen Tabellen nicht wiederholt werden. Jedes Objekt hat außerdem ein Feld `name`, dessen Bedeutung je nach Objekt variiert und in den einzelnen Tabellen beschrieben ist.

| Feld | Beschreibung |
| --- | --- |
| `id` | Primärschlüssel: eine 36-stellige UUID-Zeichenkette, keine fortlaufende Zahl |
| `ownerId` | Verantwortliche Person; nur bei Leads darf dieses Feld leer sein |
| `createdById`, `createdAt`, `updatedAt` | Ersteller, Erstellungszeitpunkt und letzter Änderungszeitpunkt |

### Gemeinsame Auswahloptionen

- **Quelle** (Leads, Firmen, Kontakte, Deals): `Website`, `Marketing`, `Exhibition`, `Search engine`, `AI`, `Customer referral`, `Employee referral`, `Partner`, `Outbound`, `Other`.
- **Mitarbeiterzahl**: `1-10`, `11-50`, `51-200`, `201-500`, `501-1000`, `1001-5000`, `5000+`.
- **Branche**: 23 Optionen.
- **Währung**: `USD`, `CNY`, `EUR`, `GBP`, `JPY`, `HKD`, `SGD`, `AUD`, `CAD`.

## Weitere Tabellen

Neben den sechs Geschäftsobjekten nutzt NocoCRM die folgenden Tabellen. Alle tragen das Präfix `crm` und speichern Zeitleiste, Anhänge, Einstellungen, Änderungspläne der Agenten, Firmensignale, WhatsApp-Daten und mehr. Daten zu Benutzern, Berechtigungen, E-Mails, geplanten Aufgaben sowie den Agenten selbst werden von NocoBase-Plugins verwaltet und sind hier nicht aufgeführt.

| Tabelle | Inhalt |
| --- | --- |
| `crmHistory` | Zeitleiste: Feldänderungen, Kommentare und Antworten, KI-Vorschlagskarten samt Status, E-Mail-Verläufe, WhatsApp-Unterhaltungen, Firmensignale |
| `crmFiles`, `crmFileUploads` | Metadaten zu Anhängen und wer sie hochgeladen hat. Die eigentlichen Dateiinhalte speichert das NocoBase-File-Plugin auf einem Speichermedium; Datensätze referenzieren Dateien per ID in `attachments`. Dateien, auf die 7 Tage lang kein Datensatz mehr verweist, werden jeden Morgen früh bereinigt |
| `crmSettings` | Einstellungen als Schlüssel-Wert-Zeilen: `business` enthält Geschäftseinstellungen und Geschäftsleitfaden, `customFields` die Definitionen benutzerdefinierter Felder; weitere Zeilen speichern Agenten-Schalter, Modelle und Anweisungen der Hintergrund-Agenten, das WhatsApp-App-Secret usw. |
| `crmUserPreferences` | Die zuletzt von einer Person verwendete Oberflächensprache, automatisch beim Öffnen einer Seite erfasst; das System nutzt sie, wenn es Datensätze in Abwesenheit dieser Person verarbeitet |
| `crmPlans`, `crmPlanRows` | Änderungspläne, die ein Agent vorschlägt und ein Mensch bestätigt, samt den einzelnen Schritten |
| `crmAiWatches` | Follow-ups, Freigabevorschläge oder Aufgabenvorbereitungen, die aus einer Unterhaltung heraus angestoßen wurden, bis zu ihrem Abschluss; danach wird das Ergebnis an die Unterhaltung zurückgemeldet und die Zeile gelöscht |
| `crmSignals`, `crmSignalChecks` | Vom Agenten **Company signals** erkannte Signale (`Funding`, `Hiring`, `Executives`, `Major news`, `Risk`) sowie ein Protokoll jeder Prüfung |
| `crmWa*` | WhatsApp-Nummern, Kontakte samt WhatsApp-Identitäten, Unterhaltungen, Nachrichten und empfangene Webhooks |

## Wie E-Mail und WhatsApp mit Datensätzen verknüpft sind

- **E-Mail**: Die Nachrichten selbst liegen in den Tabellen des Mail-Plugins und enthalten keinen direkten Verweis auf NocoCRM-Datensätze. Stattdessen liest NocoCRM jede Minute die Postfächer aller Mitglieder aus und schreibt pro E-Mail-Thread einen `mail`-Eintrag in die Zeitleiste der passenden Datensätze: Nicht umgewandelte Leads und Kontakte werden über die E-Mail-Adresse zugeordnet, Firmen über die Domain ihrer Website. Passt ein Kontakt, erscheint der Verlauf zusätzlich bei dessen Firma und bei den Deals, an denen er beteiligt ist. E-Mails, die direkt aus einem Datensatz heraus gesendet werden, werden außerdem als erledigte Aufgabe protokolliert.
- **WhatsApp**: Ein WhatsApp-Kontakt ist über `leadId` oder `contactId` mit einem Lead oder Kontakt verknüpft und wird bei einer Umwandlung automatisch auf den neuen Kontakt umgestellt; jede Unterhaltung erzeugt einen `whatsapp`-Eintrag in der Zeitleiste.

<span id="changing-the-data-model"></span>
## Datenmodell anpassen

Jede Änderung am Datenmodell beginnt mit einer Datenbankmigration und folgt diesen Regeln:

- **Migrationen sind unveränderlich**: Eine bereits gemergte Migration ist Historie; Korrekturen dürfen nur über eine neue Migration erfolgen. Jede Migration muss eigenständig sein, alle Felder und Indizes samt zugehörigem `down`-Pfad vollständig definieren, und das exportierte `name`-Attribut muss dem Dateinamen entsprechen. Migrationen werden von Hand geschrieben; es gibt keinen Generatorbefehl.
- **Migrationen ausführen**: Starten Sie `pnpm nocobase db apply` oder `pnpm dev` neu. Solange eine Migration noch nicht gemergt ist, können Sie sie mit `pnpm nocobase db redo` erneut durchlaufen lassen.
- **Generierte Dateien nicht bearbeiten**: `database/main/collections/` wird automatisch aus den Migrationen erzeugt.
- **Testen**: Prüfen Sie `up` und `down` jeder Migration gegen eine echte Datenbank; ein Beispiel zeigt `tests/logic/ai-watches-migration.test.ts`.

Wie Migrationen im Detail aufgebaut sind, lesen Sie unter [Tabellen erstellen und Daten initialisieren](../../core/developing-apps/data-models-and-migrations.md).

<span id="add-a-field"></span>
### Ein Feld hinzufügen

Wenn Sie ein Feld bei Firmen oder Kontakten ergänzen möchten, prüfen Sie zuerst, ob ein [benutzerdefiniertes Feld](custom-fields.md) genügt – dafür ist kein Code nötig. Gehört das Feld in den Code, zeigt das folgende Beispiel das Hinzufügen des Feldes „Contract no.“ (`contractNo`) bei Deals:

1. **Migration schreiben**: Erstellen Sie eine Datei in `database/main/migrations/` nach dem bestehenden Namensschema, etwa `202612010001_crm_opportunity_contract_no.ts`. Fügen Sie das Feld in `up` über `builder.alterCollection('crmOpportunities', ...)` hinzu und entfernen Sie es in `down`. Führen Sie die Migration anschließend aus.
2. **Felddefinition ergänzen**: Tragen Sie das Feld unter `definitions.opportunities.fields` in `server/providers/crm/schema.ts` mit Typ, Pflichtfeld-Flag und ggf. Optionen ein; soll es in der Liste erscheinen, nehmen Sie es zusätzlich in `columns` auf. Danach berücksichtigen Server-Validierung, API-Dokumentation, Erstell- und Bearbeitungsformulare, Listenspalten sowie Import und Export das Feld automatisch.
3. **Geschäftsregeln** (optional): Feldübergreifende Prüfungen gehören in den Opportunity-Zweig von `CrmService.save`. Werfen Sie dort einen `CrmError` mit Fehlercode und ergänzen Sie die Fehlermeldung in den Oberflächentexten.
4. **Detailseite**: Der Detailbereich einer Datensatzseite ist manuell zusammengestellt. Fügen Sie das Feld der Detailgruppe für Deals in `client/pages/crm-entity-detail.tsx` hinzu; Feld-Icons liegen in `client/components/crm/field-icons.tsx`.
5. **Übersetzungen**: Ergänzen Sie `contractNo: ['Contract no.', '合同编号']` unter `fields` in `client/locales/crm/index.ts` und fügen Sie in jeder der 10 übrigen Sprachdateien einen entsprechenden Eintrag hinzu.
6. **KI** (optional): **Form capture** und **Opportunity follow-up** befüllen nur Felder aus fest definierten Listen. Damit die KI das neue Feld erkennt oder aktualisiert, nehmen Sie es in die Feldlisten in `opportunity-capture.ts` und `opportunity-evaluation.ts` auf. Ebenso kopiert die Lead-Umwandlung nur explizit gelistete Felder; siehe `conversion.ts`.
7. **Tests**: Vorlagen für API-Tests finden Sie in `tests/logic/crm/records.test.ts`, für Formular- und Detailseitentests in `tests/components/crm-form.test.tsx`.

Berechtigungen müssen nicht angepasst werden: Die Rechte der Vertriebsrollen auf Deals umfassen alle Felder, sodass das neue Feld automatisch abgedeckt ist.

### Auswahloptionen ändern

Optionen wie Quelle, Phase, Status und Typ stehen in `schema.ts` und erfordern keine Migration. Um eine Option hinzuzufügen oder zu entfernen, aktualisieren Sie gemeinsam die Optionen in der Felddefinition, `defaultSettings.options` sowie die Optionsbezeichnungen in allen 12 Sprachdateien. Bei Deal-Phasen, Freigabethemen oder Freigabestatus passen Sie zusätzlich die von der KI verwendeten Bezeichnungen (`stageNames`, `topicNames`, `statusNames`) in den 12 Dateien unter `server/locales/crm-ai/texts/` an. Bestehende Werte in vorhandenen Datensätzen werden nicht automatisch migriert – bereinigen Sie diese Datensätze, bevor Sie eine Option entfernen.

Eine Ausnahme bilden Kontaktrollen im Deal: Sie stehen nicht in `schema.ts`, sondern separat in der Server-Validierung, im Formular, auf der Detailseite sowie in den KI-Prompts (die KI-Namen heißen `roleNames`). Für Änderungen daran empfehlen wir, einen Coding-Agenten einzusetzen, damit zuverlässig alle Fundstellen angepasst werden.

### Eine Tabelle hinzufügen

Entscheiden Sie zunächst, welche Art Tabelle Sie benötigen:

**Die Tabelle speichert nur Daten für eine einzelne Funktion**, ähnlich wie Firmensignale (`crmSignals`) oder laufende KI-Aufträge einer Unterhaltung (`crmAiWatches`):

1. Schreiben Sie eine Migration, die die Tabelle mit `builder.createCollection('crm<Name>', ...)` anlegt; der Tabellenname beginnt mit `crm`.
2. Erstellen Sie einen Service in `server/providers/crm/`, der die Tabelle liest und schreibt.
3. Wenn Seiten darauf zugreifen, fügen Sie eine API in `server/routes/` hinzu, registrieren sie in `server/routes/crm.ts` und tragen ihren Pfad in `server/routes/crm-paths.ts` ein, damit die Anmeldeprüfung greift.

**Die Tabelle bildet ein neues Geschäftsobjekt ab**, das wie Leads oder Deals eine Listen- und Detailseite, Berechtigungen sowie Import und Export benötigt. Das ist eine umfangreichere Erweiterung:

1. Schreiben Sie eine Migration zum Anlegen der Tabelle inklusive der [gemeinsamen Felder](#common-fields).
2. Ergänzen Sie das Objekt im Typ `Entity` sowie unter `definitions` in `schema.ts`. API, API-Dokumentation, Formulare, Listen, Import und Export sowie die Berechtigungsressource werden daraus generiert.
3. Tragen Sie den englischen Namen und den Pfadparameter unter `objectNames` in `server/routes/schemas/records.ts` ein.
4. Nehmen Sie das Objekt samt Icon in die Liste der Datensatzseiten in `client/routes.ts` auf; der Detailbereich der Detailseite wird in `client/pages/crm-entity-detail.tsx` zusammengestellt.
5. In der Objektliste der Rolleneinstellungen erscheint es automatisch. Seine Seiten tragen Sie in `crmPages` in `server/providers/crm/resources.ts` ein; auf bestehenden Systemen müssen Administratoren sie zusätzlich unter **System settings › Roles & permissions** freischalten.
6. Ergänzen Sie Objektname, Felder und Optionen in allen 12 Sprachdateien.

Auch globale Suche, Zeitleiste, **Sales Expert**, **To decide** und weitere Funktionen führen eigene Listen der sechs Objekte. Wir empfehlen, diese Aufgabe an einen Coding-Agenten zu übergeben und ihn ein bestehendes Objekt (etwa Freigaben) als Vorlage nutzen zu lassen, um alle betroffenen Stellen zu finden.
