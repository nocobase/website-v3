---
title: "Agenten verwalten"
description: "Der Sales Expert von NocoCRM und seine sechs Hintergrund-Agenten: wann sie laufen, wie Sie mit ihren Vorschlägen umgehen und wie Administratoren Modelle, Skills, Anweisungen und den Geschäftsleitfaden konfigurieren."
---

NocoCRM verfügt über einen Agenten, mit dem Sie direkt sprechen können – den [Sales Expert](assistant.md) – sowie über sechs Agenten, die im Hintergrund arbeiten. Jeder Hintergrund-Agent übernimmt eine klar definierte Aufgabe und legt seine Ergebnisse als Vorschläge ab, über die ein Mensch entscheidet.

Öffnen Sie im Menü **AI › Agents**. Der **Sales Expert** befindet sich unter **Ask**, die sechs Arbeits-Agenten stehen unter **Works in the background**. Jeder Agent hat eine Karte, die anzeigt, ob er aktiviert ist, wie viele Läufe gerade aktiv sind, wie viele Läufe und welche Annahmequote er in den letzten 30 Tagen erreicht hat und wann er zuletzt lief. **Form capture** arbeitet nur während des Anlegens eines Datensatzes, daher zeigt seine Karte keine dieser Kennzahlen an.

![Die Seite Agents mit einer Karte für den Sales Expert und jeden Arbeits-Agenten](https://static-docs.nocobase.com/v3/apps/crm/agent-work.webp)

| Agent | Aufgabe |
| --- | --- |
| [Lead follow-up](lead-follow-up.md) | Prüft einen Lead und schlägt den nächsten Schritt vor, recherchiert bei Bedarf die Firma des Leads im Web und schlägt vor, wie doppelte Leads zusammengeführt werden können. |
| [Opportunity follow-up](opportunity-follow-up.md) | Prüft einen Deal und schlägt den nächsten Schritt vor, recherchiert bei Bedarf die Firma des Deals im Web, prüft die Konditionen und schlägt einzuholende Freigaben vor. |
| [Approval review](approval-review.md) | Analysiert einen Freigabeantrag für die freigebende Person – inklusive Empfehlung und Entwurf für den Entscheidungskommentar. |
| [Task preparation](task-preparation.md) | Bereitet die verantwortliche Person am Morgen einer Aufgabe vor und strukturiert das Ergebnis, sobald Sie die Aufgabe abschließen. |
| [Company signals](company-signals.md) | Durchsucht das Web täglich nach Neuigkeiten zu Kundenfirmen, trägt sie auf der Firmenseite ein und benachrichtigt die zuständigen Personen. |
| [Form capture](form-capture.md) | Überträgt eingefügten Text in das Formular für einen neuen Lead oder Deal und füllt eine neue Firma allein anhand ihres Namens aus dem Web aus. |

<span id="automatic-triggers"></span>
## Automatische Auslöser

Auf der Seite eines Agenten sind unter **Runs automatically** alle Auslöser mit jeweils eigenem Schalter aufgeführt. Der Schalter rechts neben dem Seitentitel steuert den gesamten Agenten; Sie können ihn auch direkt auf der Karte umschalten. Sind alle Auslöser deaktiviert, zeigt die Karte **Manual only** an. Standardmäßig können nur Administratoren diese Schalter ändern.

Alle Auslöser sind standardmäßig aktiviert – mit Ausnahme von **The daily check**. Die tägliche Prüfung läuft einmal jeden Morgen und ist standardmäßig deaktiviert; wonach sie sucht, steht auf der jeweiligen Seite des Agenten. **Form capture** hat keine Auslöser und wird pro Formular ein- oder ausgeschaltet; siehe [Form capture](form-capture.md#when-to-use-it).

Unabhängig von den Schaltern können Sie jeden Agenten jederzeit manuell starten: Klicken Sie in einem Datensatz auf die Schaltfläche **Run** gefolgt vom Namen des Agenten, zum Beispiel **Run Lead follow-up**. Für **Company signals** klicken Sie unter dem Firmennamen auf **Check now**.

<span id="handle-suggestions"></span>
## Vorschläge bearbeiten

Ein Vorschlag erscheint als Karte in der Zeitleiste des Datensatzes und wartet auf der Seite [To decide](inbox.md) der verantwortlichen Person.

- Die Schaltfläche zum Übernehmen beschreibt konkret, was passiert, etwa **Accept and plan the contact** oder **Accept and advance**. **Accept all** listet zunächst alle geplanten Aktionen auf. Vor dem Übernehmen können Sie Name, Zeitpunkt, verantwortliche Person und Beschreibung einer geplanten Aufgabe anpassen.
- Mit **Ignore** legen Sie den Vorschlag beiseite.
- Geben Sie Ihre Änderungswünsche unter **Tell AI what to change** ein, und der Agent überarbeitet die Karte nach Ihren Vorgaben.
- **Discuss** öffnet den [Sales Expert](assistant.md) mit angehängtem Datensatz und angehängter Karte. Dabei wird nichts geändert.

Jede übernommene Änderung wird am Datensatz als von Ihnen bestätigter KI-Vorschlag protokolliert. Eine noch nicht bearbeitete Karte wird durch einen neueren Vorschlag ersetzt.

<span id="models-skills-and-instructions"></span>
## Modelle, Skills und Anweisungen

Standardmäßig nehmen Administratoren diese Einstellungen unter **Settings** auf der Seite eines Agenten vor:

- **Model**: Der Agent verwendet das hier ausgewählte Modell. Ist keines ausgewählt, nutzt er das erste Modell aus den Modelldiensten. Auf der Seite des **Sales Expert** legen Sie stattdessen fest, welche Modelle in Unterhaltungen verfügbar sind und welches Modell neue Unterhaltungen standardmäßig nutzen; siehe [Unterhaltungsmodelle auswählen](assistant.md#choose-the-conversation-models).
- **Skills**: Die Skills, denen jeder Lauf folgt. Sie können mehrere aus der Skill-Bibliothek auswählen. Standardmäßig sind die eigenen Skills des Agenten ausgewählt; ist kein Skill ausgewählt, arbeitet der Agent allein anhand seiner Anweisungen.
- **Instructions**: Die Vorgaben, die der Agent bei jedem Lauf zuerst beachtet. Geänderte Anweisungen lassen sich mit **Restore the default** zurücksetzen.

Alle anderen Benutzenden sehen zwar das Modell und die Skills eines Agenten, aber nicht dessen Anweisungen, und können nichts davon ändern.

Das Modell muss innerhalb von 8 Minuten antworten, sonst gilt der Lauf als fehlgeschlagen. Modelle mit langen Reasoning-Phasen laufen eher in ein Timeout. Tritt dies häufiger auf, wechseln Sie zu einem schnelleren Modell.

<span id="web-search"></span>
### Websuche

Vier Agenten durchsuchen das Web: **Company signals** prüft Firmenneuigkeiten, **Form capture** ergänzt eine neue Firma, und **Lead follow-up** sowie **Opportunity follow-up** recherchieren vor dem Nachfassen die jeweilige Firma. Jeder Agent sucht mit seinem eigenen Modell, und der Suchverbrauch wird unter dem Namen dieses Agenten erfasst. Auch der [Sales Expert](assistant.md#ask-and-look-things-up) sucht im Web, wenn Sie in einer Unterhaltung **Search the web** aktivieren – mit dem dort ausgewählten Modell.

Die Websuche funktioniert nur, wenn der Modelldienst OpenAI, Anthropic, Google, DeepSeek, Alibaba Cloud (Qwen) oder Ollama Cloud ist und über die offizielle Adresse des Anbieters genutzt wird. Suchanfragen mit Modellen anderer Anbieter schlagen fehl.

<span id="business-guidance"></span>
## Geschäftsleitfaden

Der Geschäftsleitfaden (**Business guidance**) beschreibt, wie Ihr Unternehmen verkauft: was Sie anbieten, zu welchen Preisen, wann nachgefasst wird und wann eine Freigabe erforderlich ist. Jeder Agent außer **Company signals** stützt sich darauf.

![Die Seite Business guidance](https://static-docs.nocobase.com/v3/apps/crm/guidance.webp)

Öffnen Sie **System settings › AI › Business guidance** und klicken Sie auf **Edit**; auch die Schaltfläche **Business guidance** oben rechts auf der Seite **AI › Agents** führt direkt dorthin. Der Leitfaden wird in Markdown verfasst. Der mitgelieferte Leitfaden ist eine Vorlage:

- **Company profile**: Ihr Firmenname, Produkte und Leistungen, Editionen und Preise, Zielkunden und typische Entscheider. Die KI nennt einem Kunden niemals einen Preis, der hier nicht hinterlegt ist.
- **Follow-up and approvals**: Wie schnell ein neuer Lead kontaktiert werden soll, ab wann ein Lead oder Deal als ins Stocken geraten gilt, wann das erwartete Abschlussdatum geprüft wird und wann eine Freigabe empfohlen werden soll. Die Tagesfristen richten sich nach den [Zeitlimits](settings.md#time-limits).
- **Record boundaries**: Was die KI nicht raten oder versprechen darf und dass jede Änderung erst auf eine menschliche Bestätigung wartet.

**Restore the default** stellt die Vorlage wieder her; Ihre eigenen Inhalte lassen sich danach nicht wiederherstellen. Standardmäßig können nur Administratoren den Geschäftsleitfaden bearbeiten.

<span id="ai-working-language"></span>
## KI-Arbeitssprache

Wählen Sie diese in den [Geschäftseinstellungen](settings.md#defaults) aus den 12 Sprachen der Benutzeroberfläche aus. Die Hintergrund-Agenten verfassen ihre Karten, Freigabeanalysen, KI-strukturierten Antworten und Aufgabentitel in dieser Sprache, damit alle KI-Einträge im Team einheitlich lesbar sind. Solange Sie keinen eigenen Geschäftsleitfaden hinterlegt haben, folgt auch der mitgelieferte Leitfaden dieser Sprache. Der **Sales Expert** antwortet hingegen in der Sprache, in der Sie ihn ansprechen.

<span id="skills"></span>
## Skills

Ein Skill ist eine in Markdown beschriebene Arbeitsmethode, der ein Agent folgt. NocoCRM liefert folgende Skills mit:

| Skill | Verwendet von |
| --- | --- |
| `lead-follow-up` | **Lead follow-up** |
| `opportunity-follow-up` | **Opportunity follow-up**, einschließlich der Verkaufsphasen und der Nachweise, die jede Phase erfordert |
| `approval-review` | **Approval review**, einschließlich der Freigabestandards |
| `task-preparation` | **Task preparation** |
| `company-signals` | **Company signals** |
| `form-capture` | **Form capture** |

Sie können Skills unter **System settings › AI › Skills** anzeigen und bearbeiten oder auf der Seite eines Agenten auf den Namen eines Skills klicken, um ihn direkt zu öffnen. Jedes Speichern erstellt eine neue Version; ältere Versionen lassen sich vergleichen und wiederherstellen. Nach dem Speichern verwendet der Agent sofort die aktuelle Version.

Bei einem Upgrade von NocoCRM werden unveränderte integrierte Skills durch die neue Version ersetzt. Sobald jemand einen integrierten Skill gespeichert, wiederhergestellt, umbenannt oder gelöscht hat, lässt das Upgrade ihn unberührt.

## Leistung

Der Bereich **How it did** auf der Seite eines Agenten zeigt die Kennzahlen der letzten 7 Tage, der letzten 30 Tage oder des gesamten Zeitraums: **Runs**, übernommene, ignorierte und fehlgeschlagene Vorschläge sowie die **Acceptance rate** (den Anteil der bearbeiteten Vorschläge, die übernommen wurden). **Company signals** zeigt stattdessen **Checks**, **Signals found**, **Dismissed**, **Failed checks** und **Dismiss rate**.

Darunter listet **Runs** alle Läufe für Datensätze auf, die Sie sehen dürfen – die neuesten zuerst. Sie können die Liste nach Status filtern, etwa nach **Waiting**, um noch offene Vorschläge zu finden.

Solange Läufe aktiv sind, zeigen sowohl **Agents** im Menü als auch die Karte des jeweiligen Agenten deren Anzahl an. Modellaufrufe werden unter dem Namen des jeweiligen Agenten unter **System settings › AI › Usage** protokolliert.
