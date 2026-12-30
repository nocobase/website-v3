---
title: "Geschäftseinstellungen"
description: "Geschäftseinstellungen von NocoITAM für Administratoren: Währung, Zeitzone, KI-Arbeitssprache, Freigebende, Erinnerungsschwellenwerte und Nummernkreise sowie eine Übersicht weiterer Einstellungen."
---

Über **System settings › Business settings** passen Sie NocoITAM an die Arbeitsweise Ihres Unternehmens an; Änderungen gelten für alle. Das Zahnrad-Symbol oben rechts öffnet die **System settings**. Die Geschäftseinstellungen umfassen vier Tabs: **General**, **Reminder thresholds**, **Numbering rules** und **MDM**. Standardmäßig können sowohl **IT Asset Manager** als auch **IT Support** diese Einstellungen einsehen und ändern.

<span id="general"></span>
## Allgemein

![Der Tab General in den Business settings](https://static-docs.nocobase.com/v3/apps/itam/settings.webp)

| Einstellung | Funktion |
| --- | --- |
| **Currency** | Standardwährung für neue Datensätze als Währungscode, zum Beispiel `CNY` oder `USD` |
| **Time zone** | Geplante Aufgaben laufen in dieser Zeitzone, und die KI nutzt sie zur Bestimmung des aktuellen Datums; geben Sie einen Zeitzonennamen wie `Asia/Shanghai` an |
| **Date format** | Anzeigeformat für Datumsangaben, etwa `YYYY-MM-DD` |
| **AI working language** | Die Sprache, in der die KI im Hintergrund schreibt: Systemstandard übernehmen, 中文（简体） oder English. Siehe [KI-Arbeitssprache](agents.md#ai-working-language) |

Die Anfangswerte richten sich nach der Standardsprache des Systems: CNY und Shanghai-Zeit bei Chinesisch, US-Dollar und US Eastern Time bei allen anderen Sprachen.

<span id="who-may-approve"></span>
### Wer freigeben darf

**Who may approve purchases** und **Who may approve disposals** legen fest, welche Freigebenden eine antragstellende Person beim Einreichen zur Freigabe auswählen kann. Sie können nach **Roles**, nach **People** oder nach beidem einschränken – es genügt, wenn eine der Bedingungen erfüllt ist. Ist nichts ausgewählt, stehen alle Personen mit Freigabeberechtigung zur Auswahl. Standardmäßig ist **IT Asset Manager** eingestellt.

Die Karte zeigt alle aktuell wählbaren Freigebenden an. Eine freigebende Person muss aktiv sein und die Freigabeberechtigung besitzen. Änderungen wirken sich nur auf anschließend erstellte Anträge aus; bestehende Anträge – einschließlich Entwürfe – behalten den Auswahlkreis vom Zeitpunkt ihrer Erstellung.

<span id="reminder-thresholds"></span>
## Erinnerungsschwellenwerte

Die Tageswerte und Prozentsätze, auf denen Erinnerungen und Kennzahlen in der [Workbench](workbench-and-reports.md#needs-attention) basieren:

| Einstellung | Standardwert | Funktion |
| --- | --- | --- |
| **Warranty expiry notice** | 30 | Wie viele Tage vor Ablauf einer Garantie die Erinnerungen einsetzen |
| **Perpetual maintenance expiry notice (days)** | 30 | Wie viele Tage vor Ablauf der Wartung einer unbefristeten Softwarelizenz die Erinnerungen einsetzen |
| **Subscription expiry notice (days)** | 7 | Wie viele Tage vor Verlängerung oder Ablauf eines Abonnements die Erinnerungen einsetzen |
| **Idle stock threshold** | 90 | Nach wie vielen Tagen im Lagerbestand ein Gerät als ungenutzt gilt |
| **Audit overdue threshold** | 365 | Nach wie vielen Tagen ohne Inventur ein Gerät eine Erinnerung auslöst |
| **Idle seat ratio** | 30% | Überschreitet der Anteil nicht zugewiesener Lizenzplätze diesen Wert, gilt die Softwarelizenz als ungenutzt |
| **Default stock minimum** | 5 | Standardmäßiger Mindestbestand für neue Lagerbestandsdatensätze |
| **Days to ready a joiner’s device** | 3 | Anzahl Tage nach Rückgabe oder Lieferung eines Geräts zum Zurücksetzen, Installieren und Beschriften; beim Onboarding wird damit geprüft, ob genug Vorlaufzeit bleibt |
| **Purchase lead time (days)** | 7 | Dauer von der Bestellung bis zur Lieferung in Tagen; daraus wird der späteste Bestelltermin bei einer Onboarding-Lücke zurückgerechnet |

## Nummernkreise

Legen Sie **Prefix**, **Width** und **Start** für die Nummern von Geräten, Bestellungen, Aussonderungen und Reparaturen fest. Die Standardpräfixe lauten `DE-`, `PO-`, `DP-` und `RP-` mit 6 Stellen beginnend ab 1, zum Beispiel `DE-000001`.

**Start** definiert den Mindestwert für die nächste Nummer; ein Herabsetzen setzt die laufende Nummerierung nicht zurück.

## MDM

Verbinden Sie Intune und Jamf Pro und konfigurieren Sie die Prüfregeln; siehe [Intune und Jamf verbinden](device-sync.md).

## Wo Sie weitere Einstellungen finden

| Gewünschte Einstellung | Ort |
| --- | --- |
| Mitglieder, Rollen und Berechtigungen | **Users** und **Roles & permissions** in den **System settings**; siehe [Rollen und Berechtigungen](roles-and-permissions.md) |
| Modelldienste, Skills, Geschäftsleitfaden und Nutzung | **AI** in den **System settings**; siehe [Agenten](agents.md) |
| Schalter, Modelle, Skills und Anweisungen der Agenten sowie das Eingabefeld **Ask box at the bottom of pages** | Die [Agents-Seite](agents.md#the-agents-page) im Menü |
| Benachrichtigungskanäle, Vorlagen und Versandprotokoll | **Notifications** in den **System settings**; siehe [Posteingang](inbox.md#inbox) |
| Freigaben abschalten oder einen blockierten Antrag lösen | **Approvals** in den **System settings**; siehe [Freigabe für Bestellungen](purchases.md#manage-approvals) |
| Theme, Logo und Erscheinungsbild der Oberfläche | **Appearance** in den **System settings** |
| Verlauf geplanter Aufgaben einsehen | **Schedules** in den **System settings** |

NocoITAM bringt vier geplante Geschäftsaufgaben mit, die ohne weitere Konfiguration laufen:

| Aufgabe | Zeitplan | Funktion |
| --- | --- | --- |
| **Device sync** | Täglich um 01:30 Uhr | Ruft die Geräteliste von verbundenen MDM-Plattformen ab und verknüpft Inventargeräte per Seriennummer |
| **People employment status update** | Täglich um 01:50 Uhr | Neue Mitarbeitende, deren Eintrittsdatum erreicht ist, werden auf aktiv gesetzt; Personen, deren Austrittsdatum erreicht ist, werden als ausgeschieden markiert |
| **Asset daily maintenance** | Täglich um 02:00 Uhr | Schreibt Ablaufdaten automatisch verlängernder Abonnements fort, gibt abgelaufene Reservierungen frei und versendet Benachrichtigungen zu überfälligen Ausleihen |
| **Asset monthly depreciation** | Am 1. jedes Monats um 03:00 Uhr | Berechnet Buchwert und kumulierte Abschreibung jedes Geräts gemäß seiner Abschreibungsmethode neu |
