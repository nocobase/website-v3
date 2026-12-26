---
title: "Workbench und Berichte"
description: "Behalten Sie Risiken mit Handlungsbedarf und offene Team-Aufgaben auf der NocoITAM-Workbench im Blick und werten Sie Asset-, Kosten-, Software-Compliance- und Betriebsdaten in den Berichten aus."
---

<span id="workbench"></span>
## Die Workbench

Die **Workbench** ist die erste Seite nach der Anmeldung und beantwortet auf einen Blick die Frage, was jetzt ansteht. Ganz oben befindet sich der Bereich [Handlungsbedarf](#needs-attention), darunter folgen Ihre offenen Aufgaben, nach Arbeitsbereich in Spalten gegliedert:

![Die Workbench mit dem Bereich Needs attention oben und den nach Aufgabentyp geordneten Spalten darunter](https://static-docs.nocobase.com/v3/apps/itam/workbench.webp)

| Spalte | Inhalt |
| --- | --- |
| **To approve** | Bestellungen und Aussonderungen, die auf Freigabe warten |
| **Staff changes** | Neue Mitarbeitende mit noch unvollständiger Ausstattung sowie ausscheidende Mitarbeitende mit noch offenen Rücknahmen oder Übergaben |
| **Loans overdue** | Ausgeliehene Geräte, deren geplantes Rückgabedatum überschritten ist |
| **MDM review** | Geräte mit Abweichungen zu Intune oder Jamf sowie Geräte, die nur auf einer der beiden Seiten erfasst sind |
| **Purchasing** | Freigegebene Bestellungen, die noch bestellt werden müssen, sowie aufgegebene Bestellungen im Zulauf (überfällige Lieferungen zuerst) |
| **In repair** | Laufende Reparaturen |
| **Disposing** | Freigegebene Aussonderungen, die noch durchgeführt werden müssen |
| **Auditing** | Laufende Inventuraufgaben |

Über den Umschalter **All / Mine** legen Sie fest, wessen Aufgaben angezeigt werden – standardmäßig ist **Mine** aktiv:

- **To approve**, **Purchasing**, **In repair**, **Disposing** und **Auditing** zeigen nur Datensätze, die Sie selbst verantworten, die auf Ihre Freigabe warten oder bei denen Sie die Inventur durchführen.
- Bei den neuen Mitarbeitenden unter **Staff changes** sehen Sie nur jene, für die Sie als **Onboarding owner** eingetragen sind.
- Rücknahmen bei Austritten und überfällige Leihgaben betreffen das gesamte Team – daher sehen alle Teammitglieder sämtliche Einträge, wobei die eigenen Zuständigkeiten auf den Karten markiert sind.

Wechseln Sie auf **All**, um die offenen Aufgaben des gesamten Teams zu sehen, etwa um während einer Abwesenheit für eine Kollegin oder einen Kollegen einzuspringen. Die Kennzahlenleiste über den Spalten zeigt die jeweilige Anzahl pro Spalte; ein Klick springt direkt zur entsprechenden Spalte. Zudem können Sie zwischen Board- und Listenansicht wechseln. Ein Klick auf eine Karte öffnet den zugehörigen Datensatz; sobald dieser erledigt ist, verschwindet die Karte selbstständig von der Workbench. Die Zahl neben **Workbench** im Menü gibt die Gesamtzahl Ihrer eigenen offenen Aufgaben an.

<span id="needs-attention"></span>
## Handlungsbedarf

Der Bereich **Needs attention** fasst Risiken in Ihrem Bestand zusammen und wird bei jedem Öffnen anhand der aktuellen Daten neu berechnet. Jeder Eintrag nennt die Anzahl, die zugrunde liegende Regel und den ersten gefundenen Datensatz; beim Öffnen sehen Sie alle betroffenen Einträge. Regeln ohne Treffer werden ausgeblendet.

| Regel | Erläuterung |
| --- | --- |
| **Device warranty ends within N days** | Geräte im Einsatz, deren Garantie bald abläuft |
| **Subscriptions auto-renewing within N days** | Abonnements mit automatischer Verlängerung; wenn Sie nicht verlängern möchten, sollten Sie rechtzeitig kündigen (monatliche Verlängerungen sind ausgenommen) |
| **Subscriptions ending within N days** | Abonnements ohne automatische Verlängerung, die zum Stichtag auslaufen; bei weiterem Bedarf rechtzeitig verlängern |
| **Perpetual maintenance ending within N days** | Die unbefristete Lizenz selbst läuft nicht ab, wohl aber der Anspruch auf Support und Updates |
| **Subscriptions ended but still holding seats** | Nicht verlängerte Abonnements nach Vertragsende, denen noch Lizenzplätze zugewiesen sind |
| **Entitlements over-allocated** | Es sind mehr Lizenzplätze zugewiesen als vorhanden |
| **Subscriptions over N% idle seats** | Abonnements mit hohem Anteil ungenutzter Lizenzplätze, die Sie vor der Verlängerung reduzieren können |
| **Devices in stock over N days** | Verfügbare Geräte im Lagerbestand, die lange Zeit nicht genutzt wurden |
| **Devices not audited for N days** | Nicht ausgesonderte Geräte, die seit längerer Zeit nicht inventarisiert wurden |
| **Device department differs from the holder’s** | Die Eigentümerabteilung des Geräts weicht von der aktuellen Abteilung der nutzenden Person ab |
| **Accessories / Consumables / Components below minimum** | Der verfügbare Lagerbestand liegt unter dem Mindestbestand – jeweils getrennt nach Asset-Art gezählt |
| **Joiner items past their last order day** | Artikel für neue Mitarbeitende, bei denen der späteste Bestelltermin bereits verstrichen ist |

Die zugehörigen Tage und Prozentwerte legen Sie unter **Reminder thresholds** in den [Geschäftseinstellungen](settings.md#reminder-thresholds) fest.

<span id="reports"></span>
## Berichte

Unter **Reports** stehen zehn integrierte Berichte in vier Gruppen bereit:

| Gruppe | Berichte |
| --- | --- |
| **Assets** | **Overview** (die wichtigsten Kennzahlen), **Asset ledger** (alle Geräte, Lagerbestände und Softwarelizenzen samt Zuordnung und Kosten), **Distribution** (Aufschlüsselung nach Status, Kategorie, Standort, Abteilung und Alter) |
| **Cost** | **Costs & depreciation** (Beschaffungsausgaben, Buchwert, Abschreibungen im Zeitraum und Abonnementkosten), **IT cost per person** (Abschreibungen, Zubehör, Lizenzplätze und Abonnementkosten, umgelegt auf Personen und Abteilungen) |
| **Software and expiry** | **Warranty & expiry** (Garantien und Softwarelizenzen, die in den nächsten 12 Monaten auslaufen), **Software compliance** (Lizenzplätze und Zuweisungen inklusive Überbelegungen und ungenutzter Plätze) |
| **Operations** | **Repairs** (Ausfallraten nach Modell und Leistung der Reparaturdienstleister), **Audit results** (Abdeckung und Abweichungen je Inventur), **Changes** (Zugänge, Aussonderungen, Übergaben und Statuswechsel von Geräten im Zeitraum) |

Alle Berichte teilen sich eine einheitliche Filterleiste für Zeitraum (aktueller Monat, aktuelles Quartal, aktuelles Jahr oder benutzerdefiniert), Standort, Abteilung und Kategorie. Jeder Abschnitt wird als Diagramm dargestellt, die zugehörige Tabelle lässt sich ausklappen und über **Export CSV** exportieren. Über **Interpret this report** bitten Sie **Asset Steward**, den Bericht mit den aktuell gesetzten Filtern einzuordnen – einschließlich der wichtigsten Kennzahlen und Veränderungen, möglicher Auffälligkeiten und einer konkreten Handlungsempfehlung.
