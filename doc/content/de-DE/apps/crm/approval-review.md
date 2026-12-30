---
title: "Approval review"
description: "Der Agent Approval review prüft Freigabeanträge anhand der Freigabestandards und erstellt für die freigebende Person eine Empfehlung samt Entwurf für den Entscheidungskommentar."
---

Sobald jemand einen Freigabeantrag einreicht, analysiert der Agent **Approval review** den Antrag anhand Ihrer Freigabestandards und erstellt eine Empfehlung für die freigebende Person. Nur die Personen, an die der Antrag gerichtet ist, können diese Empfehlung sehen – weder die antragstellende Person noch Administratoren, die selbst nicht zu den Freigebenden gehören. Sie wartet außerdem auf deren Seite [To decide](inbox.md).

![Ein Freigabeantrag mit einer Approval-review-Karte für die freigebende Person](https://static-docs.nocobase.com/v3/apps/crm/approval-detail.webp)

## Wann er läuft

Der Agent läuft automatisch, sobald ein Freigabeantrag eingereicht wird (Auslöser **An approval is submitted**). Für eine erneute Analyse klicken Sie im Antrag auf **Run Approval review**. Den zugehörigen Schalter finden Sie unter [Agenten verwalten](agents.md#automatic-triggers).

## Empfehlungskarte

| Bereich | Inhalt |
| --- | --- |
| Empfehlung | **Approve**, **Approve on conditions**, **Reject** oder **Ask for more** |
| **Why** | Die Begründung in wenigen Sätzen |
| **Asked vs standard** | Vergleich der beantragten Konditionen mit dem Standard sowie Auswirkung auf den Betrag |
| **Conditions** | Auflagen, mit denen eine Freigabe verbunden werden sollte |
| **Grounds** | Die Fakten, auf denen die Empfehlung beruht |
| **Taken together** | Die übrigen Freigaben desselben Deals im Gesamtbild |
| **Earlier requests** | Ähnliche, bereits entschiedene Anträge |
| **Risks** und **To add** | Was schiefgehen könnte und was im Antrag noch fehlt |
| **Decision comment** | Ein Entwurf für Ihren Entscheidungskommentar |

Mit **Approve as advised** oder **Reject as advised** treffen Sie die Entscheidung direkt mit dem entworfenen Kommentar. Sie können auch selbst auf der Antragsseite entscheiden. Informationen zu **Ignore**, **Adjust** und **Discuss** finden Sie unter [Vorschläge bearbeiten](agents.md#handle-suggestions).

Wird der Antrag an anderer Stelle entschieden oder zurückgezogen, wird die Empfehlung als nicht mehr zutreffend markiert. Wie Anträge eingereicht und entschieden werden, lesen Sie unter [Freigaben](approvals.md).

<span id="approval-standards"></span>
## Freigabestandards

Die Freigabestandards sind in zwei [Skills](agents.md#skills) hinterlegt: `approval-review` und `opportunity-follow-up`. **Opportunity follow-up** nutzt sie, um zu beurteilen, welche Konditionen eine Freigabe erfordern. Die mitgelieferten Skills enthalten die untenstehenden Beispielstandards. Passen Sie diese an die Regeln Ihres Unternehmens an:

| Kondition | Im Standard | Freigabepflichtig |
| --- | --- | --- |
| Rabatt | Bis 10 % | Über 10 % |
| Zahlungsbedingungen | Vollständige Zahlung innerhalb von 30 Tagen | Alle abweichenden Regelungen |
| Vertragsbedingungen | Standardvertrag | Abweichende Bedingungen |
| Lieferzusagen | Keine | Verbindlicher Go-live-Termin oder individuelle Funktionen |

Wenn Sie die Standards ändern, passen Sie beide Skills identisch an.
