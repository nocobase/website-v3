---
title: "Agenten"
description: "Die Seite Agents in NocoITAM: Asset Steward und die vier Hintergrund-Agenten, wann sie laufen, wie Sie mit ihren Vorschlägen umgehen und wie Sie Modelle, Skills, Anweisungen und den Geschäftsleitfaden einrichten."
---

NocoITAM umfasst einen interaktiven Agenten für den direkten Dialog – [Asset Steward](assistant.md) – sowie vier Agenten, die im Hintergrund arbeiten. Sie unterbreiten ausschließlich Vorschläge oder füllen Formulare vor; die Entscheidung über Annahme oder Speicherung liegt stets bei der verantwortlichen Person.

| Agent | Aufgabe | Wo die Ergebnisse erscheinen |
| --- | --- | --- |
| [Asset Steward](assistant.md) | Beantwortet Fragen zum Inventar und fasst gewünschte Änderungen in einem Plan zusammen, der erst nach Ihrer Bestätigung ausgeführt wird. | Im Gesprächsfenster, im Fragefeld am unteren Seitenrand und in der globalen Suche |
| [Freigabe-Assistent (Approval assistant)](approval-review.md) | Analysiert zur Freigabe eingereichte Bestellungen und Aussonderungen für die freigebende Person, gibt eine Empfehlung ab und entwirft den Entscheidungskommentar. | Unter **To decide** der freigebenden Person sowie im Bereich **Waiting on you** auf der Seite der Anfrage |
| [MDM-Abweichungs-Nachverfolgung (MDM difference follow-up)](mdm-follow-up.md) | Erstellt nach jedem MDM-Abgleich einen konkreten Maßnahmenplan für die festgestellten Abweichungen in der MDM-Prüfung. | Unter **To decide** für die Geräteverantwortlichen und IT-Asset-Manager sowie auf der Seite **MDM review** |
| [Onboarding-Vorschläge (Onboarding suggestions)](onboarding-suggestions.md) | Wählt Geräte, Zubehör und Softwarelizenzen aus dem Lagerbestand für neue Mitarbeitende aus und begründet jeden Vorschlag. | Auf der Karte **Onboarding** der jeweiligen neuen Mitarbeitenden |
| [Formularerfassung (Form capture)](form-capture.md) | Überträgt eingefügte oder hochgeladene Angebote, Lieferscheine, Rechnungen, Produktdatenblätter oder Reparaturberichte in Bestell-, Wareneingangs-, Modell-, Reparatur- oder Aussonderungsformulare. | Direkt im jeweils geöffneten Formular |

Darüber hinaus unterstützt die KI Sie direkt auf einzelnen Seiten, beispielsweise bei der Reparaturdiagnose – siehe [KI direkt auf den Seiten](assistant.md#ai-on-the-pages).

<span id="the-agents-page"></span>
## Die Seite Agents

Öffnen Sie im Menü den Punkt **Agents**. Unter **Ask** finden Sie **Asset Steward**, darunter unter **Works in the background** jeweils eine Karte für die vier Hintergrund-Agenten.

![Die Seite Agents mit jeweils einer Karte für Asset Steward und jeden Hintergrund-Agenten](https://static-docs.nocobase.com/v3/apps/itam/agents.webp)

Jede Karte zeigt den Schalter des Agenten und seinen aktuellen Status: **On**, **Manual only** (der Agent ist aktiviert, aber alle automatischen Auslöser sind deaktiviert) oder **Off**. Bei Hintergrund-Agenten werden zudem die Läufe der letzten 30 Tage und der Zeitpunkt des letzten Laufs angezeigt; bei Agenten mit entscheidungspflichtigen Vorschlägen kommt die Annahmequote hinzu, bei **Form capture** stattdessen die Formulargruppen, in denen der Agent aktiv ist. Ein Klick auf eine Karte öffnet die Detailseite des jeweiligen Agenten mit seinen Einstellungen und dem Laufprotokoll.

Solange noch kein KI-Modell eingerichtet ist, erscheint oben der Hinweis **No AI model is set up yet** – für Administratorinnen und Administratoren direkt mit dem Link **Set up model services**.

Zum Ein- und Ausschalten von Agenten sowie zum Ändern ihrer Konfiguration ist die Berechtigung zum Bearbeiten der Geschäftseinstellungen erforderlich, über die IT-Asset-Manager und IT-Support standardmäßig verfügen. Andere Nutzerinnen und Nutzer sehen Modell und Skills der Hintergrund-Agenten, können sie jedoch nicht ändern.

<span id="automatic-triggers"></span>
## Automatische Auslöser

Auf der Detailseite von **Approval assistant** und **MDM difference follow-up** listet **Runs automatically** die jeweiligen Auslöser mit eigenen Schaltern auf; standardmäßig sind alle aktiv. Mit dem Hauptschalter auf der Karte schalten Sie den gesamten Agenten ein oder aus.

| Agent | Auslöser | Zeitpunkt der Ausführung |
| --- | --- | --- |
| **Approval assistant** | **Sent for approval** | Sobald eine Bestellung oder Aussonderung an die freigebende Person übermittelt wird |
| **MDM difference follow-up** | **After an MDM sync** | Nach dem nächtlichen Abgleich um 01:30 Uhr sowie nach einem manuellen Klick auf **Sync now** in den MDM-Einstellungen |

Unabhängig von den Schaltern können Sie beide Agenten jederzeit manuell anstoßen: Freigebende klicken auf der Anfrageseite auf **Review** oder **Review again**; auf der Seite **MDM review** klicken Sie auf **MDM difference follow-up** oder auf einer bestehenden Nachverfolgungskarte auf **Run again**.

Die beiden übrigen Agenten besitzen keine automatischen Auslöser:

- **Onboarding suggestions** läuft ausschließlich dann, wenn der **Onboarding owner** auf **Choose** klickt – siehe [Onboarding-Vorschläge](onboarding-suggestions.md).
- Auf der Seite von **Form capture** sind unter **Where it is used** die Bereiche **Purchasing**, **Receiving**, **Catalog**, **Repairs** und **Disposals** jeweils mit eigenem Schalter aufgeführt – siehe [Einsatzbereiche](form-capture.md#where-it-is-used).

Ein Lauf, der nach 10 Minuten nicht abgeschlossen ist, wird als fehlgeschlagen gewertet.

<span id="handle-suggestions"></span>
## Umgang mit Vorschlägen

Die Vorschläge von **Approval assistant** und **MDM difference follow-up** erscheinen als übersichtliche Karten. Im Menü unter [To decide](inbox.md#to-decide) sind alle für Sie offenen Vorschläge gebündelt. Dieselbe Karte finden Sie auch direkt am Datensatz: beim Freigabe-Assistenten unter **Waiting on you** unterhalb des Anfragetitels, bei der MDM-Abweichungs-Nachverfolgung im passenden Reiter von **MDM review**.

| Agent | Ihre Möglichkeiten |
| --- | --- |
| **Approval assistant** | Den vorformulierten Entscheidungskommentar bearbeiten und **Approve** oder **Reject** wählen; mit **Dismiss** den Vorschlag verwerfen und selbst entscheiden; oder **Revise** anklicken, Ihre Änderungswünsche formulieren und den Vorschlag neu erstellen lassen. Siehe [Freigabe-Assistent](approval-review.md). |
| **MDM difference follow-up** | Die auszuführenden Schritte anhaken und **Carry out** klicken; mit **Not now** den Plan zurückstellen; und die zusätzlich aufgelisteten manuellen Punkte selbst bearbeiten. Siehe [MDM-Abweichungs-Nachverfolgung](mdm-follow-up.md). |

Bis zu Ihrer Entscheidung wird am Inventar nichts geändert. Übernommene Änderungen werden in Ihrem Namen und mit Ihren Berechtigungen ausgeführt. Ein noch unbearbeiteter Vorschlag wird durch einen neueren Vorschlag zum selben Datensatz ersetzt. Wurde über die Anfrage bereits anderweitig entschieden oder wurde sie zurückgezogen, erhält der Vorschlag den Status **Handled elsewhere**.

<span id="models-skills-and-instructions"></span>
## Modelle, Skills und Anweisungen

### Modelldienste

Richten Sie unter **System settings › AI › Model services** Modelldienste wie DeepSeek, OpenAI, Claude, Gemini oder Qwen ein und hinterlegen Sie die zugehörigen API-Schlüssel.

Modelldienste lassen sich alternativ unter `ai.llmServices` in der Datei `config.yml` des Servers definieren. Existiert beim Start der Anwendung auf der Seite **Model services** noch kein gleichnamiger Dienst, wird er einmalig aus der Konfiguration angelegt; danach ist allein die Seite **Model services** maßgeblich, und spätere Änderungen in `config.yml` bleiben wirkungslos. Schlüssel werden verschlüsselt gespeichert, wofür `secrets.keys` in `config.yml` gesetzt sein muss.

### Asset Steward

Klicken Sie auf der Seite **Agents** auf **Asset Steward**, nehmen Sie Ihre Änderungen auf der Karte **Settings** vor und klicken Sie auf **Save**:

| Einstellung | Wirkung |
| --- | --- |
| **Available models** | Legt fest, welche Modelle aus den aktivierten Modelldiensten in Gesprächen genutzt werden dürfen. Mindestens ein Modell muss ausgewählt sein. |
| **Default model** | Das Modell, mit dem ein neues Gespräch beginnt; im Gespräch kann jederzeit gewechselt werden. **Automatic** wählt das erste verfügbare Modell. |
| **Ask box at the bottom of pages** | Blendet das Fragefeld am unteren Seitenrand für alle ein. Ist es deaktiviert, öffnen Sie Asset Steward über die Gesprächsschaltfläche oben rechts. |

Standardmäßig dürfen nur Systemadministratorinnen und -administratoren die verfügbaren Modelle und das Standardmodell ändern.

Der Schalter neben dem Namen von **Asset Steward** deaktiviert den Agenten für alle: Das Fragefeld, die Gesprächsschaltfläche oben rechts und die KI-Schnelleinstiege auf den Seiten werden ausgeblendet, und es können keine neuen Gespräche gestartet werden.

### Hintergrund-Agenten

Jeder Hintergrund-Agent verfügt auf seiner Detailseite über eine Karte **Settings**. Änderungen greifen nach einem Klick auf **Save**:

- **Model**: **Default** nutzt das in Klammern angezeigte Standard-Chatmodell des Systems; alternativ können Sie für diesen Agenten ein eigenes Modell festlegen.
- **Skill**: Die Skills aus der Skill-Bibliothek, denen der Agent nach seinen Anweisungen folgt. Standardmäßig sind die jeweils eigenen Skills des Agenten ausgewählt; ohne ausgewählten Skill arbeitet er ausschließlich nach seinen Anweisungen.
- **Instructions**: Die Ausgangsanweisungen für jeden Lauf. Sie können diese frei anpassen.

Mit **Restore the default** stellen Sie die ursprünglichen Skills oder Anweisungen wieder her.

![Die Seite des Freigabe-Assistenten](https://static-docs.nocobase.com/v3/apps/itam/approval-assistant.webp)

### Websuche

Für die Websuche wird die integrierte Suchfunktion des jeweiligen Modells über den API-Schlüssel des Modelldienstes genutzt. Sie funktioniert mit Modelldiensten von DeepSeek, OpenAI, Claude, Gemini und Qwen über die offiziellen Endpunkte der Anbieter; selbst gehostete Modelle unterstützen keine Websuche.

Mit einem entsprechenden Modell recherchiert **AI organise** beim Anlegen von Modellen, Softwareprodukten oder Herstellern zunächst im Web, und **Asset Steward** kann online nachschlagen und die herangezogenen Seiten verlinken. Ohne Websuche stützen sich diese Funktionen allein auf das eigene Modellwissen, worauf Asset Steward ausdrücklich hinweist.

### Skills

Ein Skill beschreibt im Markdown-Format die Arbeitsweise, der ein Agent folgt. NocoITAM bringt folgende Skills mit:

| Skill | Verwendung |
| --- | --- |
| `approval-review` | **Approval assistant** |
| `device-sync` | **MDM difference follow-up**; auch **Asset Steward** nutzt ihn, um MDM-Abweichungen zu erläutern |
| `form-capture` | **Form capture**: neue Bestellungen, Hersteller und Kategorien sowie **Parse a document** bei Bestellentwürfen |
| `product-lookup` | **Form capture**: Anlegen oder Überarbeiten von Modellen und Softwareprodukten |
| `delivery-matching` | **Form capture**: Wareneingang anhand von Lieferscheinen |
| `onboarding` | **Asset Steward** bei der Vorbereitung der Ausstattung für neue Mitarbeitende |
| `offboarding` | **Asset Steward** bei der Rücknahme von Assets ausscheidender Mitarbeitender |

**Onboarding suggestions** bildet seine Vorgehensweise direkt in seinen Anweisungen ab und besitzt keinen eigenen Skill. Jedes Formular liest jeweils nur den passenden Skill von **Form capture**.

Unter **System settings › AI › Skills** können Sie Skills einsehen und bearbeiten. Jeder Speichervorgang erzeugt eine neue Version; die Agenten nutzen stets die aktuellste. Bei einem Upgrade von NocoITAM werden unveränderte integrierte Skills automatisch aktualisiert, während von Ihnen angepasste Skills unverändert erhalten bleiben.

<span id="ai-working-language"></span>
### Arbeitssprache der KI

Alles, was die Hintergrundfunktionen erzeugen – Reparatur- und Aussonderungsdiagnosen, **AI organise**, Vorschläge des Freigabe-Assistenten und die MDM-Abweichungs-Nachverfolgung –, wird in der **AI working language** verfasst, die im [Reiter General](settings.md#general) eingestellt ist. **Asset Steward** antwortet stets in der Sprache, in der Sie Ihre Frage stellen.

<span id="business-guidance"></span>
## Geschäftsleitfaden

Der Geschäftsleitfaden beschreibt die internen Regeln Ihres Unternehmens: Wer Sie sind, welche Standardausstattung gilt, welche Budgets und Austauschzyklen gelten und was freigegeben werden muss. **Asset Steward** berücksichtigt ihn in jedem Gespräch, und auch die Hintergrund-Agenten richten sich danach.

![Die Seite für den Geschäftsleitfaden](https://static-docs.nocobase.com/v3/apps/itam/guidance.webp)

Öffnen Sie **System settings › AI › Business guidance** und klicken Sie auf **Edit**; auch die Schaltfläche **Business guidance** oben rechts auf der Seite **Agents** führt direkt dorthin. Sie formulieren den Leitfaden in Markdown. Nach dem Speichern gilt er ab dem nächsten Gespräch und dem nächsten Lauf. Lassen Sie das Feld leer, wenn kein Leitfaden verwendet werden soll.

Eine Neuinstallation enthält ein Beispiel in der Systemsprache mit den folgenden Abschnitten, die Sie an die Regeln Ihres Unternehmens anpassen können:

- **Onboarding**: Vorhandenen Lagerbestand vor Neukäufen nutzen, Geräte vor dem Eintrittsdatum reservieren und am ersten Arbeitstag zuweisen. Die Standardausstattung selbst wird unter **Onboarding kits** in **Reference data › Departments** gepflegt.
- **Ersetzen oder reparieren**: Herstellergarantie während der Laufzeit nutzen; Laptops und Desktops ab einem Alter von 4 Jahren oder bei häufigen Reparaturen nach Garantieablauf bevorzugt ersetzen; Aussonderung vorschlagen, wenn ein Reparaturangebot mehr als die Hälfte des Buchwerts ausmacht.
- **Beschaffung und Freigabe**: Bestellungen und Aussonderungen sind beide freigabepflichtig; vor dem Zukauf von Software zuerst ungenutzte Lizenzplätze zurückholen; bei kostspieligen Geräten und Abonnements eine klare Begründung verlangen.
- **Offboarding**: Sämtliche Assets am letzten Arbeitstag einziehen, Konten in den Administrationskonsolen der jeweiligen Software deaktivieren und Geräte vor einer Neuzuweisung oder Aussonderung sicher löschen.
- **Benennung**: Das Namensschema für Gerätenamen.

Mit **Restore default** stellen Sie das Ausgangsbeispiel wieder her; Ihre bisherigen Texte gehen dabei unwiderruflich verloren.

Der Geschäftsleitfaden dient als Orientierung für die KI und ist keine technisch erzwungene Systemregel. Wenn Sie dort etwa festhalten, dass „eine einzelne Bestellung über 50.000 von der Geschäftsführung freigegeben werden muss“, richtet der Freigabe-Assistent seine Empfehlungen zwar danach aus, der eigentliche Freigabeprozess ändert sich dadurch jedoch nicht. Wer als freigebende Person ausgewählt werden kann, wird in den [Geschäftseinstellungen](settings.md#who-may-approve) festgelegt.

Standardmäßig können sowohl IT-Asset-Manager als auch IT-Support den Geschäftsleitfaden bearbeiten.

## Leistung und Protokolle

Auf den Seiten von **Approval assistant**, **MDM difference follow-up** und **Onboarding suggestions** zeigt der Bereich **How it did** die Läufe und Fehler der letzten 7 oder 30 Tage an. Bei **Approval assistant** und **MDM difference follow-up** erscheinen zusätzlich **Accepted**, **Dismissed**, **Waiting** sowie die **Acceptance rate** (der Anteil der angenommenen an allen bearbeiteten Vorschlägen).

Darunter listet **Runs** die Läufe der letzten 90 Tage zu Datensätzen auf, für die Sie Leserecht haben – die neuesten zuerst und nach Status filterbar. Den konkreten Inhalt eines Vorschlags sehen ausschließlich die entscheidungsbefugten Personen; alle anderen sehen lediglich den Status des Laufs. Bei fehlgeschlagenen Läufen wird die Ursache genannt, etwa ein fehlendes Modell, eine nicht auswertbare Modellantwort oder eine Zeitüberschreitung.

**Form capture** führt kein eigenes Laufprotokoll; stattdessen zeigt seine Seite die Auswertung zum Wareneingang per Lieferschein – siehe [Wareneingang per Lieferschein](form-capture.md#receiving-from-delivery-notes). Sämtliche Modellaufrufe werden unter dem Namen des jeweiligen Agenten in **System settings › AI › Usage** protokolliert.
