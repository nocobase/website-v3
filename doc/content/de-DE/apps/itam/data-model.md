---
title: "Datenmodell"
description: "Die Tabellen von NocoITAM, ihre wichtigsten Felder und Werte, die Beziehungen zwischen Datensätzen sowie das Hinzufügen eigener Felder und Tabellen."
---

Diese Seite beschreibt die Tabellen und Hauptfelder von NocoITAM sowie das Anpassen des Datenmodells. Die Tabellen sind in den Migrationen unter `database/main/migrations/` definiert; `server/providers/itam/collections.ts` führt sämtliche Felder und Aktionen jeder Tabelle aus Sicht der Autorisierung auf.

Allgemeine Konventionen:

- **Primärschlüssel**: `id` ist eine Zeichenkette. Während des Betriebs erzeugte Datensätze nutzen UUIDs; Datensätze aus den Seed-Daten verwenden lesbare IDs wie `cat-laptop` und `loc-hq`.
- **Beziehungen**: Datensätze werden über ID-Felder wie `modelId` und `locationId` verknüpft. In der Datenbank gibt es keine Fremdschlüssel-Constraints; die Services stellen die referenzielle Integrität sicher.
- **Gemeinsame Felder**: Die meisten Tabellen enthalten `createdById`, `createdAt` und `updatedAt`; Geräte, Lagerbestände, Softwarelizenzen und Geschäftsvorgänge haben zusätzlich eine verantwortliche Person in `ownerId`.
- **Status**: Der Status von Geräten, Bestellungen, Reparaturen, Inventuraufgaben und Aussonderungen ändert sich ausschließlich über Lifecycle-Übergänge. Diese Übergänge sind unter `server/lifecycles/` definiert, und jeder Übergang wird protokolliert.
- **Erweiterte Felder**: Das `fieldTemplate` einer Kategorie legt die erweiterten Felder der jeweiligen Asset-Art fest, und deren Werte werden im Feld `attributes` von Geräten, Lagerbeständen und Softwarelizenzen gespeichert; das Feld `attributes` eines Modells liefert die Standardwerte für neue Geräte.
- **Kostenfelder**: Preise, Buchwerte und vergleichbare Felder werden nur an Rollen ausgeliefert, die sie einsehen dürfen; sie sind in den folgenden Tabellen als Kostenfelder ausgewiesen.
- **Datenbank**: Standardmäßig SQLite (`storage/itam.sqlite`); PostgreSQL und MySQL werden ebenfalls unterstützt.

## Tabellen

**Stammdaten**

| Tabelle | Inhalt | Wichtige Felder |
| --- | --- | --- |
| `categories` | Kategorien als Baumstruktur | `parentId`; `appliesTo`, der Asset-Typ: `device` Gerät, `accessory` Zubehör, `consumable` Verbrauchsmaterial, `component` Komponente, `entitlement` Softwarelizenz; `requiresSerial`, `assignableToPerson`; Abschreibungs-, Garantie-, Austausch- und Inventurzyklen; `fieldTemplate` für erweiterte Felder |
| `models` | Modelle | `categoryId`, `manufacturerId`, `code`, `specification`, Bild, `warrantyMonths`, `releaseDate`, `eolDate`, `eosDate`, `attributes` |
| `softwareProducts` | Softwareprodukte | `manufacturerId`, `categoryId`, `deliveryMethod`, `website` |
| `manufacturers` | Hersteller | `website`, `supportUrl`, `supportPhone`, `supportEmail` |
| `vendors` | Lieferanten | `types`, Ansprechperson, Telefon, E-Mail, Adresse, Website |
| `locations` | Standorte als Baumstruktur | `parentId`, `type`, `address` |
| `departments` | Abteilungen als Baumstruktur | `parentId`, `managerId`, `positions` (Liste der Positionen) |
| `onboardingKits` | Onboarding-Kits (Standardausstattung) | `departmentId`, `position`, `items` (Modelle, Kategorien oder Softwareprodukte samt Mengen) |
| `people` | Personen | `employeeNo`, `email`, `departmentId`, `position`, `locationId` (Bürostandort), `userId` (verknüpftes Benutzerkonto), `employmentStatus`: `pending` vor Eintritt, `active` aktiv, `left` ausgeschieden; `hireDate`, `leaveDate`, `onboardingOwnerId` (verantwortliche Person für das Onboarding) |

**Assets**

| Tabelle | Inhalt | Wichtige Felder |
| --- | --- | --- |
| `devices` | Geräte, ein Datensatz pro Einzelgerät | `deviceNo`, `serialNo`, `modelId` (sowie `categoryId` und `manufacturerId` vom Modell übernommen); `status`: `inStock` auf Lager, `inUse` im Einsatz, `onLoan` ausgeliehen, `inRepair` in Reparatur, `retired` ausgemustert, `pendingDisposal` zur Aussonderung vorgemerkt, `disposed` ausgesondert, `lost` verloren; `ownership`: `owned` Eigentum, `leased` geleast, `borrowed` geliehen, `byod` Privatgerät; `assigneeType` und `assigneeId`, zugewiesen an Person, Standort oder Gerät; Fristen für Reservierungen und Ausleihen; `locationId`, `departmentId`, `vendorId`, `purchaseOrderId`; `warrantyEndDate`, `plannedReplacementDate`, `lastAuditedAt`; Kostenfelder `purchasePrice`, `bookValue`, `depreciatedAmount` |
| `stockItems` | Zubehör, Verbrauchsmaterial und Komponenten, ein Datensatz pro Bestandseinheit | `kind`: `accessory`, `consumable`, `component`; `categoryId`, `modelId`, `locationId`; `totalQuantity`, `usedQuantity`, `minimumQuantity` (Mindestbestand) |
| `stockHoldings`, `stockMovements` | Wer den Lagerbestand hält sowie jeder Zugang, jede Ausgabe, Rücknahme und Korrektur | `holderType`, `holderId`, `quantity`; `type` und Quelle der Bewegung |
| `entitlements` | Softwarelizenzen; unbefristete Lizenzen und Abonnements teilen sich eine Tabelle | `kind`: `perpetual` unbefristet, `subscription` Abonnement; `softwareProductId`; `licensingModel`: `perUser` pro Benutzer, `perDevice` pro Gerät, `site` Standortlizenz, `free` kostenlos; `seatCount`, `assignedCount`, `complianceStatus`: `compliant` konform, `overAllocated` überbelegt, `idle` ungenutzt; `productKey` (Anzeige erfordert eigene Berechtigung); `startDate`, `expiryDate`, `maintenanceExpiryDate`; bei Abonnements `billingModel`, `billingCycle`, `autoRenew`; Kostenfelder `unitPrice`, `annualCost` |
| `entitlementSeats` | Lizenzplatz-Zuweisungen | `entitlementId`, `holderType` (Person oder Gerät), `holderId`, `account`, Zeitpunkt der Zuweisung und Freigabe |

**Geschäftsvorgänge**

| Tabelle | Inhalt | Wichtige Felder |
| --- | --- | --- |
| `purchaseOrders` | Bestellungen | `orderNo`, `reason`, `ownerId` (verantwortliche Person), `departmentId`, `vendorId`, `neededBy`, `expectedAt`; `status`: `draft` Entwurf, `pendingApproval` Freigabe ausstehend, `approved` freigegeben, `rejected` abgelehnt, `ordered` bestellt, `partiallyReceived` teilweise geliefert, `completed` abgeschlossen, `cancelled` storniert; Kostenfeld `estimatedTotal` |
| `purchaseOrderLines`, `purchaseReceipts` | Bestellpositionen und einzelne Lieferungen | Bei Positionen `itemType`, `modelId` oder `softwareProductId`, `quantity`, `receivedQuantity`, Kostenfeld `unitPrice`; die durch eine Lieferung erzeugten Geräte, Lagerbestände oder Softwarelizenzen |
| `approvals` | Freigaben von Bestellungen und Aussonderungen. Das Approvals-Plugin führt sie aus, und jedes Ergebnis wird zusätzlich in diese Tabelle geschrieben | `subjectType`, `subjectId`, `amount`, `approverIds`, `status`: `pending`, `approved`, `rejected`, `withdrawn`; `comment` |
| `repairs` | Reparaturen | `repairNo`, `deviceId`, `method`, `vendorId`, `faultCategory`, `faultDescription`, `result`: `inProgress`, `repaired`, `unrepairable`, `replaced`, `cancelled`, `scrapped`; Kostenvoranschlag sowie Empfehlung zu Reparatur oder Ersatz; Kostenfelder `cost`, `quoteAmount` |
| `auditTasks`, `auditItems` | Inventuraufgaben und Ergebnis je Gerät | Bei Aufgaben `scope`, `executorIds`, `status`; bei Positionen Soll- und Ist-Stand für Standort, Nutzer und Status sowie `result` und `resolution` |
| `disposals`, `disposalDevices` | Aussonderungen und darin enthaltene Geräte | `disposalNo`, `method`, `reason`, `status`: `draft`, `pendingApproval`, `approved`, `rejected`, `executed`; Empfänger, Datenlöschverfahren; Kostenfelder `bookValueTotal`, `proceeds`, `expenses` |

**Datensatzhistorie und Anhänge**

| Tabelle | Inhalt |
| --- | --- |
| `historyEvents` | Historie: jede Aktion und jeder Kommentar samt Quelle (Import, geplante Aufgabe, Gerätesynchronisierung, KI-Vorschlag, Vorschlag von Asset Steward) |
| `changeLogs` | Änderungen auf Feldebene mit altem und neuem Wert |
| `allocations` | Jeder Zeitraum einer Zuweisung, Ausleihe, Übergabe oder Rückgabe |
| `attachmentLinks`, `itamFiles` | Verknüpfungen zwischen Anhängen und Datensätzen sowie Dateiinformationen; die Dateiinhalte verwaltet das Datei-Plugin im Storage |
| `reminders` | Die „Needs attention“-Erinnerungen in der **Workbench**, täglich neu berechnet durch die Wartungsaufgabe |

**Weitere Tabellen**

| Tabelle | Inhalt |
| --- | --- |
| `itamSettings` | Einstellungen als Schlüssel-Wert-Paare: Geschäftseinstellungen, Geschäftsleitfaden, Schalter der Agenten |
| `numberSequences` | Aktueller Zählerstand jedes Nummernkreises |
| `managedDevices`, `deviceSyncRuns` | Von MDM-Plattformen gemeldete Gerätedatensätze (verknüpft mit Inventargeräten) sowie jeder Synchronisierungslauf |
| `deviceSyncConnections`, `deviceSyncDismissals`, `deviceSyncExemptions` | Über die Oberfläche gespeicherte MDM-Verbindungen (Geheimnisse verschlüsselt), ignorierte Abweichungen und von der Verwaltung ausgenommene Geräte |
| `itamAgentRuns` | Jeder Lauf der Hintergrund-Agenten samt zugehörigem Vorschlag |
| `itamPlans`, `itamPlanSteps` | Von Asset Steward und der Nachverfolgung von MDM-Abweichungen vorgeschlagene Pläne, die auf menschliche Bestätigung warten, sowie deren Einzelschritte |
| `receiptRuns`, `onboardingRuns` | Jedes Einlesen von Lieferscheinen beim Wareneingang sowie jeder Lauf zur Geräteauswahl für neue Mitarbeitende |
| `demoRecords` | Durch Demodaten erzeugte Datensätze, genutzt zur Bereinigung beim Zurücksetzen |

Benutzer, Rollen, Unterhaltungen, Skills, Modelldienste, Freigabeabläufe, Tabelleneinstellungen, Benachrichtigungen, geplante Aufgaben und Lifecycle-Übergänge werden von den jeweiligen NocoBase-Plugins gespeichert und verwaltet und stehen daher nicht in den obigen Tabellen.

<span id="change-the-data-model"></span>
## Das Datenmodell ändern

**Prüfen Sie zuerst, ob erweiterte Felder ausreichen**: Wenn Sie lediglich einige zusätzliche Angaben für eine bestimmte Asset-Art erfassen möchten – etwa Arbeitsspeicher und Festplatte bei Laptops –, bearbeiten Sie die **Extended fields** der jeweiligen Kategorie unter **Reference data › Categories**; Codeänderungen sind dafür nicht nötig. Verfügbar sind die Feldtypen Text, Number, Date, Select und Yes / no, und Felder können als Pflichtfeld markiert werden. Ein Feld, das bereits Werte enthält, lässt sich nur ausblenden, nicht mehr löschen.

Wenn tatsächlich Code geändert werden muss, beginnt jede Änderung am Datenmodell mit einer Datenbankmigration:

- **Migrationen sind unveränderlich**: Eine bereits gemergte Migration ist Historie; Korrekturen erfolgen ausschließlich über eine neue Migration. Jede Migration muss eigenständig sein, alle Felder und Indizes sowie das passende `down` vollständig angeben, und der exportierte `name` muss dem Dateinamen entsprechen.
- **Migrationen ausführen**: Führen Sie `pnpm nocobase db apply` aus oder starten Sie `pnpm dev` neu. Solange eine Migration noch nicht gemergt ist, können Sie sie mit `pnpm nocobase db redo` erneut durchlaufen lassen.
- **Generierte Dateien nicht bearbeiten**: `database/main/collections/` wird automatisch aus den Migrationen erzeugt.
- **Testen**: Prüfen Sie `up` und `down` einer Migration stets gegen eine echte Datenbank.

Wie Sie Migrationen schreiben, erfahren Sie unter [Tabellen erstellen und Daten initialisieren](../../core/developing-apps/data-models-and-migrations.md).

**Ein Feld hinzufügen** – am Beispiel eines neuen Gerätefelds:

1. **Migration schreiben**: Erstellen Sie eine Datei in `database/main/migrations/` nach dem bestehenden Namensschema, ergänzen Sie das Feld über `builder.alterCollection('devices', ...)` und entfernen Sie es in `down`.
2. **Autorisierung**: Tragen Sie das Feld in den `fields` dieser Tabelle in `server/providers/itam/collections.ts` ein; handelt es sich um einen Preis oder Ähnliches, ergänzen Sie es auch bei den Kostenfeldern. Gespeicherte Rollenberechtigungen führen ihre Felder explizit auf – registrieren Sie das Feld daher zusätzlich in `ADDED_FIELDS` in `server/providers/itam/reconcile-grants.ts`, damit Rollen bestehender Installationen das neue Feld sehen.
3. **API**: Nehmen Sie das Feld in die API-Validierung unter `server/routes/itam/` (bei Geräten `device-schemas.ts`) sowie in den zugehörigen Service auf.
4. **Seiten**: Ergänzen Sie das Feld in den Felddefinitionen unter `client/lib/itam/` sowie in Formular, Liste und Detailansicht der betreffenden Seiten.
5. **Texte**: Tragen Sie die Bezeichnung des Felds in alle 12 Sprachdateien unter `client/locales/` ein.
6. **Import** (optional): Für CSV-Import ergänzen Sie das Feld in `IMPORT_SPECS` unter `server/providers/itam/imports.ts`.
7. **Tests**: Testen Sie die API angemeldet, abgemeldet und ohne Berechtigung.

> [!NOTE]
> Wenn Sie ein Feld löschen oder umbenennen, schreiben Sie zwingend eine Migration, die auch die gespeicherten Rollenberechtigungen aktualisiert. Das Autorisierungs-Plugin prüft beim Start jede gespeicherte Berechtigung – verweist eine Berechtigung auf ein nicht mehr vorhandenes Feld, startet die Anwendung nicht.

**Status und Übergänge ändern**: Die Lifecycles liegen in `server/lifecycles/`. Bestehende Datensätze verweisen auf Version 1 einer Definition – ändern Sie diese daher nicht. Um Status, Übergänge oder Bedingungen anzupassen, legen Sie eine neue Version an und lassen neue Datensätze diese verwenden.

**Eine Tabelle hinzufügen**: Schreiben Sie eine Migration zum Anlegen der Tabelle, implementieren Sie einen Service in `server/providers/itam/` für Lese- und Schreibzugriffe und ergänzen Sie APIs unter `server/routes/itam/` mit eigener Anmelde- und Berechtigungsprüfung. Handelt es sich um ein neues Geschäftsobjekt, nehmen Sie es außerdem in `collections.ts` auf – daraus speist sich die Liste der vergebbaren Aktionen in den Rolleneinstellungen – sowie in alle Sprachdateien. Da solche Änderungen viele Stellen berühren, empfehlen wir, sie einem Coding-Agenten zu übergeben, der sich an einem bestehenden Objekttyp als Vorlage orientiert und über `AGENTS.md` alle erforderlichen Dateien ermittelt.
