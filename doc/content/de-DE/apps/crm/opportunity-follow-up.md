---
title: "Opportunity follow-up"
description: "Der Agent Opportunity follow-up prüft Deals und schlägt den nächsten Schritt vor. Außerdem prüft er die Konditionen und schlägt einzuholende Freigaben vor."
---

Der Agent **Opportunity follow-up** liest sämtliche Informationen zu einem Deal: Felder, Firma, Kontakte, Aufgaben, Kommentare, Freigaben, E-Mails und WhatsApp-Nachrichten. Anschließend schlägt er den nächsten Schritt vor. Er berücksichtigt auch die [Firmensignale](company-signals.md) der letzten 30 Tage. Er ändert niemals etwas eigenständig. Der Vorschlag erscheint als Karte in der Zeitleiste des Deals und wartet auf der Seite [To decide](inbox.md) der verantwortlichen Person.

![Eine Opportunity-follow-up-Karte mit Empfehlung, Konditionen und nächstem Schritt](https://static-docs.nocobase.com/v3/apps/crm/opportunity-detail.webp)

## Wann er läuft

| Auslöser | Beschreibung |
| --- | --- |
| **An opportunity is opened** | Ein Deal wird angelegt – direkt oder durch Konvertierung eines Leads |
| **The daily check** | Ins Stocken geratene Deals, Deals mit nahendem oder überschrittenem Abschlussdatum, pausierte Deals, die wieder aufgenommen werden sollen, sowie Deals, zu deren Firma Neuigkeiten vorliegen |
| **A task is completed** | Eine Aufgabe am Deal wird abgeschlossen |
| **Its approvals are decided** | Alle gemeinsam eingereichten Freigaben wurden entschieden |
| **The customer writes** | Die E-Mail des Kunden wird in die Zeitleiste des Deals synchronisiert, oder es vergehen 30 Minuten nach der letzten WhatsApp-Nachricht des Kunden |

Die Tagesfristen stammen aus den [Zeitlimits](settings.md#time-limits). Gewonnene und verlorene Deals werden nicht mehr nachgefasst. Um das Nachfassen manuell zu starten, klicken Sie oben im Deal auf **Run Opportunity follow-up**. Informationen zu den Schaltern und den Regeln der täglichen Prüfung finden Sie unter [Agenten verwalten](agents.md#automatic-triggers).

<span id="opportunity-card"></span>
## Deal-Karte

| Bereich | Inhalt |
| --- | --- |
| Empfehlung | **Advance** in die nächste Phase, **Keep at it**, **Pause** (mit einer Aufgabe zur Wiederaufnahme) oder **Mark lost** (mit Begründung) |
| Zuversicht | **Likely**, **Possible** oder **Unlikely** |
| **Risks** | Was den Deal zum Scheitern bringen könnte |
| **Terms** | Jede vom Kunden gewünschte Kondition, markiert als **Within the standard**, **Approved**, **Awaiting approval**, **Rejected** oder **Needs approval** |
| **Approvals to request** | Konditionen außerhalb der [Freigabestandards](approval-review.md#approval-standards); mit der Übernahme werden sie bei der Vertriebsleitung eingereicht |
| **Contacts and roles** | Die beteiligten Personen auf Kundenseite und ihre Rolle bei der Entscheidung |
| **Suggested changes** | Betrag, Währung, erwartetes Abschlussdatum und weitere Felder |
| **Next step** | Eine Aufgabe oder eine E-Mail, wie auf der [Lead-Karte](lead-follow-up.md#lead-card) |

Ist das Firmenprofil des Deals unvollständig (fehlen Website, Branche, Größe, Standort oder Kurzbeschreibung) und wurde es in den letzten 90 Tagen nicht recherchiert, nutzt der Agent **Opportunity follow-up** vor dem Nachfassen sein Modell für eine Websuche zur Firma. Auf der Karte erscheint **Looked the company up on the web**, und Sie können die gefundenen Werte anhaken, um sie in die Firma zu übernehmen. Welche Modelle suchen können, erfahren Sie unter [Websuche](agents.md#web-search).

Solange auch nur eine Kondition eine Freigabe erfordert oder noch auf eine Entscheidung wartet, stuft der Agent den Deal nicht in die Phase **Contract** oder **Won** hoch.

Wie Sie Karten grundsätzlich bearbeiten, beschreibt [Vorschläge bearbeiten](agents.md#handle-suggestions). **Accept and submit** reicht die aufgeführten Freigaben ein. Sagen Sie dem Kunden diese Konditionen erst zu, wenn sie freigegeben wurden.

## Das Nachfassen anpassen

- Legen Sie unter [Zeitlimits](settings.md#time-limits) fest, ab wann ein Deal als ins Stocken geraten gilt und wann das erwartete Abschlussdatum geprüft wird.
- Beschreiben Sie im [Geschäftsleitfaden](agents.md#business-guidance), was Sie verkaufen, zu welchen Preisen und wann eine Freigabe nötig ist.
- Die Arbeitsmethode selbst steht im Skill `opportunity-follow-up`, einschließlich der Verkaufsphasen und der Nachweise, die jede Phase erfordert; siehe [Skills](agents.md#skills).
