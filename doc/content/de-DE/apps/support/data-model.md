---
title: "Datenmodell"
description: "Die wichtigsten Datentabellen von NocoSupport: Kunden und Services, Tickets und Zeitleisten, Aufgaben und Freigaben, Kanäle, der Agent und Wissen sowie deren Zusammenhänge."
---

Sämtliche Datentabellen von NocoSupport liegen in der Hauptdatenbank der Anwendung und werden durch die Migrationen in `database/main/migrations/` erstellt. Die wichtigsten Tabellen sind im Folgenden nach Bereichen gegliedert. Sie können jedes Feld schreibgeschützt unter **System settings › Database** durchsuchen oder die generierten Definitionen in `database/main/collections/` einsehen.

## Kunden und Services

| Tabelle | Inhalt |
| --- | --- |
| `companies` | Kundenfirmen |
| `contacts` | Kontakte, jeweils einer Firma zugeordnet; ein Kontakt mit Zugang zum Kundenportal ist mit einem Anmeldekonto verknüpft |
| `services` | Servicekatalog: Arbeitszeiten, Zielwerte für jede Priorität sowie Schwellenwert für gefährdete SLAs |
| `companyServices` | Von Firmen gebuchte Services samt Start- und Enddatum |

## Tickets

| Tabelle | Inhalt |
| --- | --- |
| `tickets` | Tickets: Nummer, Titel, Firma, Kontakt, Kanal, Priorität, Bearbeiter, Service sowie die gespeicherten SLA-Ziele und Fristen |
| `ticketEntries` | Ticket-Zeitleisten: Kundennachrichten, Antworten, interne Notizen und Aktivitäten |
| `ticketSubstatuses` | Die fünf Ticketstatus |
| `tags`, `ticketTags` | Tags sowie die Zuordnung, welche Tickets welche Tags tragen |
| `ticketParticipants` | Ticket-Beteiligte |
| `ticketNextResponses` | Zielwert und Ergebnis jeder Runde der nächsten Antwort |
| `assignmentRules` | Zuweisungsregeln |

Tickets und Zeitleisten werden stets über die Services der Anwendung geschrieben, und jeder Eintrag in der Zeitleiste hält fest, wer ihn verfasst hat. Ändern Sie diese Tabellen nicht direkt an den Services vorbei.

## Aufgaben und Freigaben

| Tabelle | Inhalt |
| --- | --- |
| `tasks`, `taskEntries` | Aufgaben sowie deren Kommentare und Aktivitäten |
| `ticketTaskLinks` | Verknüpfungen zwischen Aufgaben und Tickets |
| `issueLinks` | Externe Issues, denen Aufgaben folgen, sowie der zuletzt eingelesene Stand |
| `approvalFlowDocuments`, `approvalFlowTasks`, `approvalFlowEvents` | Freigaben, wer darüber entscheiden muss und was damit geschehen ist; diese Tabellen gehören zum Approvals-Plugin |

## Kanäle

| Tabelle | Inhalt |
| --- | --- |
| `supportMailboxes`, `supportMailThreads`, `supportMailMessages` | Support-Postfächer, E-Mail-Verläufe und einzelne E-Mails |
| `supportFormRequests` | Anfragen aus dem Webformular |
| `supportApiClients`, `supportWebhookDeliveries` | API-Zugänge und Protokolle der Webhook-Zustellungen |
| `support<Platform>Connections` | Eigene Einstellungen von NocoSupport für die jeweilige Plattformverbindung, zum Beispiel `supportGithubConnections` |
| `messaging*` | Gruppen, Chats, Nachrichten und versandbereite Antworten von Chat-Plattformen |
| `supportImPeople`, `supportImChatContacts` | Zuordnung, welchen Kontakten die Personen in Chats entsprechen |
| `channelNotificationRules` | **Ticket push**-Regeln |

## Der Agent und Wissen

| Tabelle | Inhalt |
| --- | --- |
| `supportAgentRuns` | Jeder Lauf des Agenten: Fähigkeit, Auslöser, Status, verwendete Skill-Version und wer die Einstellung aktiviert hat |
| `supportAgentSuggestions` | Ergebnisse des Agenten sowie die menschliche Entscheidung dazu, etwa übernommen, angepasst oder abgelehnt |
| `supportAgentGroups` | Gruppen ähnlicher Tickets |
| `supportKnowledgeGaps` | Wissenslücken (**Knowledge gaps**) |
| `supportKnowledgeSources`, `supportKnowledgePages` | Externe Dokumentquellen und die eingelesenen Seiten |
| `supportInsights` | Wöchentliche **Insights** |
| `supportTranslations`, `supportTextTranslations` | Übersetzungen von Nachrichten und Inhalten |
| `supportEvalRuns`, `supportEvalJobs` | Evaluierungsdatensätze sowie über die Oberfläche gestartete Evaluierungen |
| `supportSettings` | Einstellungen von NocoSupport, etwa Schalter und Stufen des Agenten |

Die Artikel der Wissensdatenbank selbst liegen in den Tabellen des Knowledge-Plugins, Modelldienste und Skills in den Tabellen des Agents-Plugins.

## Demodaten

`supportDemoRecords` und `supportDemoState` halten fest, welche Datensätze durch die Demodaten angelegt wurden, damit der Demo-Modus beim Zurücksetzen genau diese wieder entfernen kann.
