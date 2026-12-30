---
title: "Lead follow-up"
description: "Der Agent Lead follow-up prüft Leads und schlägt den nächsten Schritt vor. Außerdem schlägt er vor, wie doppelte Leads zusammengeführt werden."
---

Der Agent **Lead follow-up** liest sämtliche Informationen zu einem Lead: Felder, Aufgaben, Kommentare, E-Mails, WhatsApp-Nachrichten und verknüpfte Datensätze. Anschließend schlägt er den nächsten Schritt vor. Er ändert niemals etwas eigenständig. Der Vorschlag erscheint als Karte in der Zeitleiste des Leads und wartet auf der Seite [To decide](inbox.md) der verantwortlichen Person.

![Eine Lead-follow-up-Karte, die in der Zeitleiste eines Leads auf eine Entscheidung wartet](https://static-docs.nocobase.com/v3/apps/crm/lead-detail.webp)

## Wann er läuft

| Auslöser | Beschreibung |
| --- | --- |
| **A lead is created** | Über ein Formular, KI-Erfassung oder den **Sales Expert** angelegt. Importe und Demodaten lösen ihn nicht aus. |
| **The daily check** | Neue Leads ohne rechtzeitige Kontaktaufnahme, ins Stocken geratene Leads sowie Leads in der Pflegephase (Nurturing), die zur Wiedervorlage fällig sind |
| **A task is completed** | Eine Aufgabe am Lead wird abgeschlossen |
| **The customer writes** | Die E-Mail des Kunden wird in die Zeitleiste des Leads synchronisiert, oder es vergehen 30 Minuten nach der letzten WhatsApp-Nachricht des Kunden |
| **The company changes** | Jemand ändert den Firmennamen oder die Website des Leads |
| **Leads are merged** | Doppelte Leads wurden zusammengeführt |

Die Tagesfristen stammen aus den [Zeitlimits](settings.md#time-limits). Leads im [Lead-Pool](leads.md#the-lead-pool) werden erst nachgefasst, sobald jemand sie übernimmt. Um das Nachfassen manuell zu starten, klicken Sie oben im Lead auf **Run Lead follow-up**. Informationen zu den Schaltern und den Regeln der täglichen Prüfung finden Sie unter [Agenten verwalten](agents.md#automatic-triggers).

<span id="lead-card"></span>
## Lead-Karte

| Bereich | Inhalt |
| --- | --- |
| Urteil | **Follow up**, **Nurture**, **Convert** oder **Invalid** |
| **Grade** | Bewertung A, B oder C. Die Bewertung bleibt unverändert, solange kein neuer Sachverhalt sie ändert. |
| **Why** und **Reasons** | Grundlage des Urteils |
| **Edition** | Die zu empfehlende Edition gemäß Ihrem [Geschäftsleitfaden](agents.md#business-guidance) |
| **Next step** | Eine Aufgabe oder eine E-Mail: was zu tun ist, **To prepare**, **To ask** sowie ein **Email draft**, wenn der nächste Schritt eine E-Mail ist |
| **Since last time** | Was sich seit dem letzten Nachfassen geändert hat |
| Auslöser | Warum dieser Lauf gestartet wurde, zum Beispiel 7 Tage ohne Kontakt |

Vor dem Nachfassen kann der Agent **Lead follow-up** mit seinem Modell die Firma im Web recherchieren: wer sie ist, was sich zuletzt getan hat und ob sie Ihre Produkte nutzt. Einzelpersonen werden niemals recherchiert. Welche Modelle suchen können, erfahren Sie unter [Websuche](agents.md#web-search). Auf der Karte erscheint **Looked the company up on the web**; klappen Sie den Bereich auf, um die Ergebnisse samt Quellen zu lesen. Unter **Found on the web** und **Suggested field updates** haken Sie die Werte an, die übernommen werden sollen.

Wie Sie Karten grundsätzlich bearbeiten, beschreibt [Vorschläge bearbeiten](agents.md#handle-suggestions). Darüber hinaus gilt:

- Wenn der nächste Schritt eine E-Mail ist, können Sie den Entwurf bearbeiten und direkt aus Ihrem Postfach senden – oder selbst versenden. Nichts wird verschickt, bevor Sie auf **Send email** klicken.
- Das Übernehmen einer Konvertierung öffnet den Konvertierungsdialog; siehe [Leads](leads.md#convert-a-lead).

## Doppelte Leads zusammenführen

Wenn Sie doppelte Leads zusammenführen, erstellt der Agent **Lead follow-up** den Zusammenführungsvorschlag; siehe [Doppelte Leads und Zusammenführen](leads.md#duplicate-leads-and-merging). Das Anlegen eines Leads aus eingefügtem Text übernimmt der Agent [Form capture](form-capture.md#new-lead).

## Das Nachfassen anpassen

- Legen Sie unter [Zeitlimits](settings.md#time-limits) fest, ab wann ein Lead als „ins Stocken geraten“ oder „fällig“ gilt.
- Beschreiben Sie im [Geschäftsleitfaden](agents.md#business-guidance), was Sie verkaufen und zu welchen Preisen.
- Die Arbeitsmethode selbst steht im Skill `lead-follow-up`; siehe [Skills](agents.md#skills).
