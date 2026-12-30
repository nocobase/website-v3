---
title: "Was ist NocoSupport?"
description: "NocoSupport ist ein Open-Source-Support-Ticketsystem auf Basis von NocoBase 3 für Unternehmen mit Geschäftskunden. Tickets gehen per E-Mail, Kundenportal, Webformular, API sowie über die Chat-Apps ein, die Ihre Kunden bereits nutzen. Der Agent triagiert, recherchiert und entwirft Antworten, und Ihr Team entscheidet, was gesendet wird."
---

<figure class="crm-banner support-banner">
<div class="cb-text">
<img src="https://static-docs.nocobase.com/v3/apps/support/nocosupport-logo.svg" alt="NocoSupport" width="167" height="22">
<p><span>Das Support-Ticketsystem</span><span><b>für Menschen und Agenten</b></span></p>
</div>
<img class="cb-art" src="https://static-docs.nocobase.com/v3/apps/support/nocosupport-banner.svg" alt="" width="640" height="340">
</figure>

NocoSupport ist ein **Open-Source-Support-Ticketsystem** auf Basis von NocoBase 3 für Unternehmen mit Geschäftskunden. Tickets gehen per E-Mail, Kundenportal, Webformular, aus den eigenen Systemen Ihrer Kunden sowie über die Chat-Apps ein, die Ihre Kunden bereits nutzen. Die Fristen jedes Tickets richten sich nach dem vom Kunden gebuchten Service, und jede Antwort geht automatisch über denselben Kanal zurück, über den das Ticket eingegangen ist.

## Wie sich der Agent und Menschen die Arbeit teilen

| Der Agent | Ihr Team |
| --- | --- |
| Vergibt Tags und legt die Priorität fest, sobald ein neues Ticket eingeht, und findet Tickets der letzten 30 Tage, die dasselbe Problem melden | Passt die Angaben bei Bedarf an oder markiert ein Ticket als anderes Problem |
| Prüft aktuelle Tickets derselben Firma, ähnliche Tickets, die Wissensdatenbank, verknüpfte Aufgaben sowie die von Ihnen freigegebenen GitHub-Repositories und verfasst eine Recherche-Notiz mit Quellenangaben | Liest die Ergebnisse und entscheidet über das weitere Vorgehen |
| Fasst in zwei Sätzen zusammen, was der Kunde wünscht, auf wen das Ticket wartet und was als Nächstes zu tun ist | Führt den nächsten Schritt aus |
| Entwirft eine Antwort auf Basis der Wissensdatenbank, interner Notizen und der Recherche-Ergebnisse und gibt die verwendeten Quellen an | Sendet den Entwurf unverändert, bearbeitet ihn vor dem Versand oder lehnt ihn ab |
| Beantwortet Fragen, die die Wissensdatenbank bereits klären kann, und übergibt alles Weitere an Ihr Team | Testet die Funktion zunächst im Probebetrieb und aktiviert den Direktversand erst, wenn die Qualität stimmt |
| Übersetzt Kundennachrichten in Ihre Sprache und Ihre Antworten in die Sprache des Kunden | Prüft die Übersetzung vor dem Versand |
| Fasst jede Woche zusammen, welche Themen Kunden beschäftigen, und protokolliert Fragen, die nicht beantwortet werden konnten | Ergänzt die Wissensdatenbank |

Der Agent liest ausschließlich das, was Sie ihm ausdrücklich freigeben. Keine Nachricht an einen Kunden wird versendet, bevor ein Mensch auf Senden klickt – mit Ausnahme automatischer Antworten, sobald diese nach erfüllten Qualitätskriterien aktiviert wurden.

## Funktionsumfang von NocoSupport

- **Tickets**: [Tickets und Status](tickets.md), [Ein Ticket bearbeiten](ticket-page.md), [SLAs](services-and-sla.md) passend zum jeweiligen Service sowie automatische Zuweisung.
- **Kunden**: [Firmen und Kontakte](customers.md), deren gebuchte Services sowie das [Kundenportal](customer-portal.md), in dem Kunden ihre Tickets einreichen und verfolgen.
- **Zusammenarbeit**: [Aufgaben](tasks-and-approvals.md), [Freigaben](approvals.md), [Verfolgen von Issues in GitHub, Linear, Jira und NocoBase Studio](tasks-and-approvals.md#follow-external-issues) sowie die [Inbox](inbox.md).
- **Wissen**: die [Wissensdatenbank](knowledge.md), [Wissenslücken](knowledge-gaps.md) und [Insights](insights.md).
- **KI und der Agent**: die [Agenten-Seite](agents.md) mit [Triage und ähnlichen Tickets](triage-and-grouping.md), [Ticket-Recherche](investigation.md), [Zusammenfassungen und Antwortentwürfen](summary-and-drafts.md), [automatischen Antworten](auto-reply.md), dem [Ticket-Assistenten](ticket-assistant.md), [Übersetzung](translation.md) und [Evaluierungen](evaluations.md).
- **Kanäle**: [E-Mail](mail.md), das [Webformular](web-form.md), [Slack, Discord, Teams, Lark / Feishu, WhatsApp und WeChat Customer Service](chat-platforms.md), [API-Zugriff](api.md) sowie [Ticket push](ticket-push.md), das neue und überfällige Tickets in den Chatgruppen Ihres Teams postet. Eine Übersicht bietet [Kanäle und Gruppenzuordnung](channels.md).
- **Administration**: [Rollen und Berechtigungen](roles-and-permissions.md), [Geschäftskonfiguration](settings.md), [Ticket-Regeln](ticket-rules.md) und [Demodaten](demo-data.md).

Auf jeder Seite können Sie mit ⌘K (Strg+K unter Windows) nach Tickets, Aufgaben, Freigaben, Firmen und Kontakten anhand von Nummer, Titel oder Name suchen.

NocoSupport läuft selbst gehostet auf Ihrem eigenen Server, nutzt die von Ihnen gewählten KI-Modelle und bietet eine Oberfläche in 12 Sprachen. Da es eine NocoBase-Anwendung ist, können Sie es wie jede andere NocoBase-Anwendung in [Studio](../../studio/index.md) oder mit einem Coding-Agenten anpassen. Siehe [Entwicklungsübersicht](development.md).

## Online ausprobieren

In der [Online-Demo](https://solutions.nocobase.com/support/) läuft NocoSupport mit Demodaten. Sie werden beim Öffnen automatisch angemeldet; die Daten sind schreibgeschützt und werden täglich zurückgesetzt.

Um Ihr eigenes NocoSupport bereitzustellen, lesen Sie [Erste Schritte](get-started.md).
