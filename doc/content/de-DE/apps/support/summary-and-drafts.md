---
title: "Zusammenfassungen und Antwortentwürfe"
description: "Die Ticket-Zusammenfassung von NocoSupport nennt in zwei Sätzen Anliegen, Wartestatus und nächsten Schritt; Antwortentwürfe entstehen aus Wissensdatenbank, internen Notizen und Untersuchungsergebnissen zur direkten Verwendung, Bearbeitung oder Ablehnung."
---

<span id="ticket-summary"></span>
## Ticket-Zusammenfassung

Die Ticket-Zusammenfassung erscheint am unteren Ende der Zeitleiste direkt über dem Antwortfeld. In zwei Sätzen beschreibt sie, was die Kundin oder der Kunde möchte und auf wen das Ticket gerade wartet; ein abschließender Satz beginnt mit „Next:“ und benennt genau die eine nächste Aktion – etwa auf die Anfrage zu antworten, weitere Informationen anzufordern, eine verknüpfte Aufgabe nachzuverfolgen oder eine Freigabe anzustoßen.

- Sobald sich die Zeitleiste ändert, wird die Zusammenfassung neu erstellt: sofort, wenn jemand das Ticket geöffnet hat, andernfalls beim nächsten Öffnen.
- Über **Regenerate summary** lässt sie sich jederzeit manuell aktualisieren.
- Da die Zusammenfassung auch interne Notizen einbeziehen kann, ist sie ausschließlich für Ihr Team sichtbar – nicht für Kundinnen und Kunden.

Die Zusammenfassung wird in der [Arbeitssprache des Agenten](agents.md#basics) verfasst und kann in Ihre persönliche Sprache übersetzt werden.

![Die Ticket-Zusammenfassung am unteren Ende der Zeitleiste mit dem Anliegen der Kundin oder des Kunden und dem nächsten Schritt](https://static-docs.nocobase.com/v3/apps/support/ticket-page.webp)

<span id="draft-a-reply"></span>
## Antwort entwerfen

Klicken Sie neben dem Antwortfeld auf **Draft a reply**, damit der Agent einen Antwortentwurf für das Ticket erstellt:

1. Zunächst leitet er aus dem Ticket ab, wonach gesucht werden muss, und durchsucht anschließend in Ihrem Namen die Wissensdatenbank sowie externe Dokumente.
2. Auf Basis der gefundenen Artikel, der internen Notizen am Ticket, der Ergebnisse der [Untersuchung](investigation.md) und der Antworten aus gelösten ähnlichen Tickets verfasst er den Entwurf.
3. Der Entwurf wird in der Sprache der Kundin oder des Kunden erstellt; die genutzten Artikel werden unter **Sources:** aufgeführt.

Auf der Entwurfskarte haben Sie folgende Möglichkeiten:

- **Use and send**: den Entwurf unverändert an die Kundin oder den Kunden senden.
- **Edit**: den Text ins Antwortfeld übernehmen, um ihn vor dem Versand anzupassen.
- **Reject**: den Entwurf verwerfen.

Für besondere Situationen gelten zusätzliche Hinweise:

- Wenn die Wissensdatenbank die Antwort nicht belegt, erscheint am Entwurf der Hinweis „The knowledge base does not back this, so check it before sending.“ (nicht durch die Wissensdatenbank belegt – vor dem Versand prüfen), und die Frage wird gleichzeitig als [Wissenslücke](knowledge-gaps.md) erfasst.
- Geht nach Erstellung des Entwurfs eine neue Nachricht der Kundin oder des Kunden ein, wird der Entwurf als veraltet markiert.
- Interne Artikel können als Referenz dienen, doch der Entwurf übernimmt niemals deren Wortlaut in Nachrichten an Kundinnen und Kunden und erwähnt weder Kolleginnen und Kollegen noch interne Aufgaben oder die Nummern anderer Tickets.

Zitiert die Antwort einen Artikel aus dem Hilfe-Center, wird der Link zum Artikel am Ende der Antwort angehängt; siehe [Help center](knowledge.md#help-center).

Ein Antwortentwurf entsteht ausschließlich auf Klick – der Agent entwirft Antworten hier nicht selbstständig. Wenn der Agent direkt nach Eingang einer Kundennachricht eine Antwort vorbereiten soll, siehe [Automatische Antworten](auto-reply.md).

<span id="rules-for-writing-to-customers"></span>
## Regeln für Antworten an Kundinnen und Kunden

Antwortentwürfe und automatische Antworten folgen denselben Regeln, die im Skill `customer-voice` hinterlegt sind: wie eine Antwort formuliert wird, was nach außen kommuniziert werden darf und was intern im Team bleibt – etwa interne Notizen, interne Artikel, Namen von Kolleginnen und Kollegen, Aufgaben und Freigaben. Um den Tonfall der Antworten anzupassen, bearbeiten Sie diesen Skill unter **System settings › AI › Skills**.

## Akzeptanz

Auf der [Agent-Seite](agents.md#runs-and-acceptance) zeigt die Karte für Antwortentwürfe an, wie viele Entwürfe direkt übernommen, angepasst übernommen oder verworfen wurden. Wenn viele Entwürfe bearbeitet oder verworfen werden, prüfen Sie zunächst, ob in der Wissensdatenbank Inhalte fehlen, und passen Sie erst danach gegebenenfalls den Skill an.
