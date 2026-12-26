---
title: "Anpassung"
description: "Was Sie in NocoSupport ohne Codeänderungen anpassen können – Services, Tags, Zuweisungsregeln, Ticketregeln, Eingangsbestätigungen, Hintergrund und Skills des Agenten sowie Rollen – und wo Sie ansetzen, wenn Codeänderungen nötig sind."
---

Viele Anpassungen erfordern keinen Code: Sie nehmen sie direkt in der Oberfläche vor, sie werden in der Datenbank gespeichert und bleiben bei Upgrades unverändert erhalten. Prüfen Sie zunächst, ob die folgenden Möglichkeiten bereits ausreichen.

## In der Oberfläche anpassen

| Was Sie anpassen möchten | Wo |
| --- | --- |
| Ihre angebotenen Services, Arbeitszeiten und Zielwerte pro Priorität | **System settings › Service catalog**; siehe [Services und SLA](services-and-sla.md) |
| Ticket-Kategorien | **Tags**; siehe [Geschäftseinstellungen](settings.md#tags) |
| Wer neue Tickets erhält | **Assignment rules**; siehe [Geschäftseinstellungen](settings.md#assignment-rules) |
| Frist zum Wiederöffnen sowie Erinnerung und automatisches Schließen bei Tickets, die auf den Kunden warten | **System settings › Ticket rules**; siehe [Ticketregeln](ticket-rules.md) |
| Name, Logo, Standardsprache und Theme | **System settings › Appearance** |
| Welche Priorität den einzelnen Kundenauswirkungen zugeordnet wird | **Manage** auf der Karte **Customer portal** auf der Seite **Connections**; siehe [Priorität](tickets.md#priority) |
| Text der Eingangsbestätigungen | Einstellungen des jeweiligen Kanals; siehe [Eingangsbestätigungen](settings.md#acknowledgements) |
| Was der Agent über Ihre Firma, Produkte und Richtlinien weiß | **Background** auf der **Agent**-Seite; siehe [Die Agent-Seite](agents.md#basics) |
| Arbeitsweise des Agenten und Tonalität seiner Antworten | **System settings › AI › Skills**; siehe [Skills](agents.md#skills) |
| Welche Fähigkeiten aktiviert sind und auf welcher Stufe **Automatic replies** steht | Die Fähigkeiten auf der **Agent**-Seite; siehe [Automatische Antworten](auto-reply.md) |
| Wer welche Berechtigungen hat | **System settings › Roles & permissions**; siehe [Rollen und Berechtigungen](roles-and-permissions.md) |
| Welche Tickets in Gruppen Ihres Teams gepusht werden | **System settings › Ticket push**; siehe [Ticket push](ticket-push.md) |
| Inhalte des **Help center** | **Knowledge** in der Seitenleiste; siehe [Wissensdatenbank](knowledge.md) |

Prüfen Sie nach der Änderung eines Skills die Auswirkungen anhand von [Evaluierungen](evaluations.md).

## Code anpassen

Wenn Sie neue Felder, Seiten, Kanäle oder Agenten-Fähigkeiten benötigen, ändern Sie den Code. Wir empfehlen, diese Aufgabe einem Coding-Agenten im NocoSupport-Verzeichnis zu übergeben. Formulieren Sie dazu einfach das fachliche Ziel klar, zum Beispiel:

- „Füge Tickets das Feld ‚Betroffene Version‘ hinzu, das Kunden beim Einreichen im Portal auswählen können, und zeige es auf der Ticketseite sowie in der Liste an.“
- „Füge einen Kanal hinzu, der unser eigenes Live-Chat-System anbindet.“
- „Ergänze die wöchentlichen Insights um die Anzahl der Tickets, die jede Support-Mitarbeiterin bzw. jeder Support-Mitarbeiter bearbeitet hat.“

Der Agent liest die Konventionen in `AGENTS.md` und `.agents/rules/`, ermittelt alle betroffenen Stellen und ergänzt Migrationen, Berechtigungen, übersetzte Texte und Tests. Informationen zur Codestruktur und zu den wichtigsten Befehlen finden Sie in der [Entwicklungsübersicht](development.md).

Beachten Sie bei eigenen Änderungen Folgendes:

- **Texte**: Sämtliche Oberflächentexte liegen in `client/locales/`, und alle 12 Sprachen müssen gepflegt werden.
- **Berechtigungen**: Neue Geschäftsobjekte und Aktionen müssen im Rolleneditor registriert werden – mit sinnvollen Standardberechtigungen für die Rollen **Agent** und **Supervisor**.
- **Agent**: Texte für Kunden folgen dem Skill `customer-voice`; eine neue Fähigkeit benötigt einen eigenen Skill, einen eigenen Schalter und ein eigenes Eval-Set.
- **Daten**: Falls eine neue Geschäftstabelle Demodaten enthält, stellen Sie sicher, dass das Zurücksetzen der Demodaten sie ebenfalls berücksichtigt.

## Künftige Upgrades erleichtern

Legen Sie eigene Anpassungen nach Möglichkeit in neuen Dateien ab, verändern Sie große Upstream-Dateien so wenig wie möglich und dokumentieren Sie an geänderten Stellen kurz den Grund. So entstehen beim Einpflegen neuer Versionen von NocoSupport deutlich weniger Konflikte; siehe [Upgrades](upgrading.md).
