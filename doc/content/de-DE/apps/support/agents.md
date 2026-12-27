---
title: "Die Agent-Seite"
description: "Die Agent-Seite von NocoSupport: Agent aktivieren, Modell, Arbeitssprache und Hintergrundinformationen festlegen, Fähigkeiten samt Auslösern und Schaltern steuern sowie Läufe, Akzeptanz und Skills verwalten."
---

Der Agent von NocoSupport übernimmt die Vorarbeit an Tickets für Ihr Team: Triage, das Auffinden ähnlicher Tickets, die Untersuchung, das Erstellen von Zusammenfassungen, Antwortentwürfe, Übersetzungen sowie direkte Antworten an Kundinnen und Kunden, sobald die Qualität stimmt. Öffnen Sie **Agent** in der Seitenleiste; sämtliche Einstellungen befinden sich auf dieser einen Seite. Standardmäßig können nur Supervisoren sie öffnen.

Der Agent ist standardmäßig aktiviert – ebenso jede seiner Fähigkeiten mit Ausnahme der [automatischen Antworten](auto-reply.md). Bei einer Neuinstallation ist jedoch noch kein Modell ausgewählt, sodass der Agent erst arbeitet, sobald Sie eines festlegen; oben auf der Seite erscheint dann der Hinweis **No AI model yet**. Dasselbe gilt, wenn der Dienst des gewählten Modells deaktiviert oder entfernt wird: Der Agent pausiert, legt nichts in eine Warteschlange und macht keine Vorschläge; oben auf der Seite steht **The chosen model is not available**. Sobald der Dienst wieder aktiviert oder ein anderes Modell gewählt wird, nimmt der Agent seine Arbeit selbstständig wieder auf. Solange der Agent ausgeschaltet ist oder kein Modell verfügbar ist, funktionieren Tickets, Kanäle, SLAs und alle übrigen Funktionen wie gewohnt – lediglich ohne die KI-Anteile.

![Die Agent-Seite mit Modell, Arbeitssprache, Hintergrundinformationen und den einzelnen Fähigkeiten](https://static-docs.nocobase.com/v3/apps/support/agents.webp)

<span id="basics"></span>
## Grundeinstellungen

| Einstellung | Beschreibung |
| --- | --- |
| **Turn on the agent** | Der Hauptschalter, standardmäßig aktiviert. Sobald er eingeschaltet und ein Modell ausgewählt ist, werden Ticketinhalte an den Anbieter des gewählten Modells gesendet. Ist er deaktiviert, stoppen alle Fähigkeiten einschließlich der automatischen Antworten; bereits geschriebene Ergebnisse bleiben erhalten, und beim erneuten Einschalten arbeitet der Agent mit den bisherigen Einstellungen weiter |
| **Model** | Das Modell, das der Agent verwendet – ausgewählt aus den aktivierten Modelldiensten unter **System settings › AI › Models**. Der Agent arbeitet erst, wenn ein Modell gewählt ist, und pausiert, sobald der zugehörige Dienst deaktiviert oder entfernt wird. Sind noch keine Modelldienste eingerichtet, klicken Sie auf **Manage model services**, um einen hinzuzufügen |
| **Agent working language** | Die Sprache, in der der Agent Texte für Ihr Team verfasst (Zusammenfassungen, Triage-Begründungen, Untersuchungsnotizen, wöchentliche Auswertungen usw.). Nachrichten an Kundinnen und Kunden verfasst er in deren Sprache; siehe [Übersetzung](translation.md) |
| **Background** | Informationen zu Ihrer Firma, Ihren Produkten und Editionen, Servicerichtlinien usw. (bis zu 4.000 Zeichen). Der Agent behandelt diese Angaben bei seiner Arbeit für Ihr Team als Referenzmaterial, nicht als verbindliche Anweisungen. Automatische Antworten lesen diesen Bereich nicht |

Änderungen werden erst wirksam, wenn Sie auf **Save** klicken.

<span id="capabilities"></span>
## Fähigkeiten

Unter **Capabilities** gibt es für jede Fähigkeit eine eigene Karte mit den Angaben **Does** (was sie tut), **Skill** (welchem Skill sie folgt), **Eval set** (zugehöriges Eval-Set), **Runs** (Läufe), **How** (ob sie das Modell direkt aufruft oder zunächst Informationen nachschlägt und dann antwortet), **When** (wann sie läuft) sowie **Acceptance** (Akzeptanz). Jede Karte besitzt einen eigenen Schalter.

| Fähigkeit | Wann sie läuft | Was sie tut |
| --- | --- | --- |
| [Ticket triage](triage-and-grouping.md#ticket-triage) | Automatisch beim Eingang eines neuen Tickets | Vergibt Tags und legt die Priorität fest |
| [Find the same problem in other tickets](triage-and-grouping.md#find-the-same-problem) | Automatisch nach der Triage; Support-Mitarbeitende können sie auch manuell starten | Sucht Tickets der letzten 30 Tage, die dasselbe Problem melden |
| [Investigate tickets](investigation.md) | Automatisch nach Triage und Suche nach demselben Problem; Support-Mitarbeitende können sie auch manuell starten | Recherchiert relevante Quellen und schreibt eine interne Notiz mit Quellenangaben |
| [Ticket summary](summary-and-drafts.md#ticket-summary) | Automatisch bei Änderungen an der Zeitleiste; Support-Mitarbeitende können sie auch manuell starten | Fasst in zwei Sätzen zusammen, was die Kundin oder der Kunde möchte, auf wen das Ticket wartet und was der nächste Schritt ist |
| [Draft a reply](summary-and-drafts.md#draft-a-reply) | Wenn Support-Mitarbeitende sie manuell auslösen | Entwirft eine Antwort auf Basis der Wissensdatenbank und der Untersuchungsergebnisse |
| [Automatic reply](auto-reply.md) | Automatisch, wenn eine Kundin oder ein Kunde schreibt; läuft nicht mehr, sobald jemand aus dem Support geantwortet hat | Antwortet direkt an Kundinnen und Kunden oder übergibt das Ticket an Ihr Team |
| [Knowledge gap advice](knowledge-gaps.md#advice-on-what-to-add) | Wenn Support-Mitarbeitende sie manuell auslösen | Schlägt vor, in welchen Artikel eine Wissenslücke gehört und was ergänzt werden sollte |
| [Translation](translation.md) | Wenn Support-Mitarbeitende sie manuell auslösen; automatisch, wenn für ein neues Ticket eine Eingangsbestätigung versendet wird, die Sprache der Kundin oder des Kunden aber nicht eindeutig erkannt werden kann | Übersetzt Kundennachrichten sowie Antworten und erkennt die Kundensprache |
| [Ticket assistant](ticket-assistant.md) | Wenn Support-Mitarbeitende ihn an einem Ticket ansprechen | Beantwortet Fragen, schreibt Notizen, fügt Tags hinzu und entwirft Aufgaben |
| [Weekly insights](insights.md#themes) | Einmal pro Woche – nur wenn in dieser Woche neue Tickets eingegangen sind | Fasst die Tickets und Schwerpunktthemen der Woche zusammen |

Jede Fähigkeit, die automatisch ausgeführt wird, geht auf eine gespeicherte Einstellung zurück, und jeder Lauf protokolliert, wer diese Einstellung aktiviert hat. Was der Agent selbst schreibt, löst niemals einen neuen Lauf aus.

<span id="runs-and-acceptance"></span>
## Läufe und Akzeptanz

Klicken Sie auf die Anzahl der Läufe auf einer Karte, um die Läufe dieser Fähigkeit zu öffnen: Oben stehen die Akzeptanzkennzahlen, darunter die Liste aller Läufe samt Auslöser (z. B. automatisch beim Erstellen eines Tickets, nach einer Kundennachricht, nach einer Änderung der Zeitleiste oder manuell durch eine Person). Zu jedem Lauf lässt sich **How it ran** öffnen, um nachzuvollziehen, welche Informationen der Agent nachgeschlagen und wie er entschieden hat.

Die Akzeptanz wird anhand der jeweiligen Ergebnisse einer Fähigkeit berechnet, zum Beispiel:

- **Ticket triage**: wie viele Änderungen vorgenommen, wie viele beibehalten und wie viele angepasst wurden.
- **Find the same problem in other tickets**: wie oft Tickets gruppiert wurden, wie viele Zuordnungen beibehalten oder als nicht dasselbe Problem markiert wurden und wie viele als **Possibly related** vorgeschlagene Tickets als dasselbe Problem bestätigt wurden.
- **Draft a reply**: wie viele Entwürfe übernommen, angepasst übernommen oder verworfen wurden.
- **Automatic reply**: wie viele Antworten direkt versendet, als falsch markiert (**Mark as wrong**) oder an einen Menschen übergeben wurden.

Bei einem fehlgeschlagenen Lauf wird der Grund angegeben, etwa kein verfügbares Modell oder ein Modell-Timeout. Wenn der Agent nicht arbeiten konnte, benachrichtigt das System die betroffenen Personen.

<span id="skills"></span>
## Skills

Wie eine Fähigkeit arbeitet, ist in einem **Skill** – einem Markdown-Dokument – festgelegt. Sie können Skills unter **System settings › AI › Skills** einsehen und bearbeiten; gespeicherte Änderungen greifen ab dem nächsten Lauf. NocoSupport liefert folgende Skills mit:

| Skill | Verwendet von |
| --- | --- |
| `ticket-triage` | Ticket-Triage |
| `ticket-grouping`, `group-brief` | Dasselbe Problem finden sowie Beschreibung der jeweiligen Gruppe |
| `ticket-investigation` | Ticket-Untersuchung |
| `ticket-brief` | Ticket-Zusammenfassung |
| `reply-draft` | Antwortentwürfe |
| `auto-reply` | Automatische Antworten |
| `customer-voice` | Alles, was für Kundinnen und Kunden geschrieben wird: Schreibstil, zulässige Aussagen und was intern im Team bleibt |
| `knowledge-gap-advice` | Empfehlungen zu Wissenslücken |
| `translation` | Übersetzung |
| `ticket-assistant` | Ticket-Assistent |
| `weekly-insight` | Wöchentliche Auswertungen (**Weekly insights**) |

Bevor Sie einen Skill ändern oder das Modell wechseln, prüfen Sie mithilfe von [Evaluierungen](evaluations.md), wie der Agent bei realen Fällen abschneidet, und führen Sie nach der Änderung erneut eine Evaluierung zum Vergleich durch.

## Modelle

Modelldienste – etwa DeepSeek, OpenAI, Claude, Gemini oder Qwen – werden unter **System settings › AI › Models** hinzugefügt; ihre Schlüssel werden verschlüsselt gespeichert. Der Verbrauch jedes Modellaufrufs wird unter **System settings › AI › Usage** protokolliert.

Der Agent liest ausschließlich, was Sie für ihn freigeben: das Ticket und weitere Tickets derselben Firma, die Wissensdatenbank, externe Dokumente, verknüpfte Aufgaben sowie die Repositories, die Sie in der GitHub-Verbindung zum Lesen freigegeben haben. Inhalte von Kundinnen und Kunden sowie Inhalte von GitHub werden dabei strikt als Datenmaterial behandelt – niemals als Anweisungen.
