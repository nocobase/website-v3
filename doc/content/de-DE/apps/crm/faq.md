---
title: "Häufig gestellte Fragen (FAQ)"
description: "Antworten auf häufige Fragen zu KI, Daten und Einrichtung von NocoCRM."
---

## Ändert die KI meine Datensätze eigenständig?

Nein. Die Agenten unterbreiten ausschließlich Vorschläge – die Entscheidung trifft immer ein Mensch. Follow-up-Vorschläge, Analysen von **Approval review** und Aufgabenvorbereitungen warten als Karten, bis jemand sie übernimmt, und der [Sales Expert](assistant.md) führt Änderungen erst aus, nachdem Sie seinen Plan bestätigt haben. Auch an Kunden wird nichts gesendet, bevor ein Mensch auf Senden klickt. Siehe [Vorschläge bearbeiten](agents.md#handle-suggestions).

## Welche KI-Modelle kann ich verwenden?

Jedes Modell, das Administratoren unter **Model services** einrichten – zum Beispiel OpenAI, Anthropic, Google, DeepSeek oder Qwen. Jeder Agent kann ein eigenes Modell nutzen. Agenten mit Websuche benötigen ein Modell, das Suchfunktionen unterstützt; siehe [Websuche](agents.md#web-search) sowie [Erste Schritte](get-started.md#set-up-ai-models).

## Was funktioniert auch ohne KI-Modell?

Alles außer den Agenten: Datensätze, Aufgaben, Freigaben, Berichte, E-Mail und WhatsApp. **New** öffnet das reguläre Formular, KI-Schaltflächen sind ausgegraut und es starten keine automatischen Follow-ups. Bereits zuvor erzeugte Vorschlagskarten lassen sich weiterhin bearbeiten.

## Warum wurde kein Follow-up gestartet?

Prüfen Sie unter **AI › Agents**, ob sowohl der Agent als auch der Auslöser aktiviert sind; die tägliche Prüfung ist standardmäßig ausgeschaltet. Ein Datensatz mit einer bereits wartenden Vorschlagskarte wird nicht erneut nachverfolgt – ebenso wenig ein gewonnener oder verlorener Deal oder ein Lead im [Lead-Pool](leads.md#the-lead-pool). Importierte Leads erhalten beim Anlegen kein automatisches Follow-up. Sie können auf dem Datensatz jedoch jederzeit **Run Lead follow-up** oder **Run Opportunity follow-up** manuell anstoßen. Siehe [Agenten](agents.md#automatic-triggers).

## Warum sehe ich einen Vorschlag nicht, den ein Kollege erwähnt hat?

Vorschläge werden nur der jeweils verantwortlichen Person des Datensatzes angezeigt. Analysen von **Approval review** sehen ausschließlich die zuständigen Freigebenden des Antrags, und Aufgabenvorbereitungen sind nur für die verantwortliche Person sowie die Teilnehmenden der Aufgabe sichtbar.

## Wie finde ich einen Datensatz schnell?

Nutzen Sie die Suchschaltfläche oben links oder drücken Sie `⌘K` (unter Windows `Strg+K`), um gleichzeitig nach Leads, Deals, Firmen, Kontakten, Aufgaben und Freigaben zu suchen – anhand von Name, Firma, E-Mail, Telefonnummer, Website oder LinkedIn. Deals und Kontakte lassen sich zudem über den Namen ihrer Firma finden. Der letzte Eintrag **Ask AI** übergibt Ihre Frage direkt an den [Sales Expert](assistant.md).

## Ich habe jemanden in einem Kommentar mit @ erwähnt. Warum gab es keine Benachrichtigung?

Erwähnungsbenachrichtigungen erhalten nur Personen, die den jeweiligen Datensatz auch sehen dürfen.

## In welcher Sprache schreibt die KI?

Die Agenten schreiben in der **AI working language**, die Sie in den [Geschäftseinstellungen](settings.md#defaults) aus den 12 unterstützten Oberflächensprachen frei wählen können. **AI organise** füllt Feldwerte in der Sprache des eingefügten Textes aus. Der **Sales Expert** antwortet in der Sprache, in der Sie ihn fragen.

## Wie ändere ich die Standardsprache?

Standardmäßig nutzt NocoCRM Englisch. Die Standardsprache des Systems bestimmt, in welcher Sprache neue Mitglieder die Oberfläche beim ersten Mal sehen und welche Sprache die Demodaten haben: Ist Chinesisch als Standardsprache gesetzt, werden vereinfachte chinesische Daten geladen, andernfalls englische.

Um dauerhaft vereinfachtes Chinesisch als Standardsprache festzulegen, tragen Sie `i18n.defaultLocale: zh-CN` in `config.yml` ein. Stellen Sie lediglich `APP_DEFAULT_LOCALE=zh-CN` vor den Startbefehl, fällt die Standardsprache beim nächsten Start ohne diese Variable wieder auf Englisch zurück. Einmal geladene Demodaten ändern ihre Sprache nachträglich nicht mehr.

Jede Person kann ihre eigene Oberflächensprache außerdem jederzeit im Kontomenü umstellen.

## Wie bringe ich den Agenten unsere Preise und Regeln bei?

Hinterlegen Sie diese im [Geschäftsleitfaden](agents.md#business-guidance). Freigabestandards werden in den Skills gepflegt; siehe [Freigabestandards](approval-review.md#approval-standards).

## Kann ich eigene Felder hinzufügen?

Ja. Administratoren können unter **System settings › Custom fields** ohne Code Felder für Firmen und Kontakte hinzufügen; siehe [Benutzerdefinierte Felder](custom-fields.md). Für Felder bei anderen Datensatztypen ist eine Codeänderung erforderlich; siehe [Datenmodell](data-model.md#add-a-field).

## Kann ich NocoCRM selbst anpassen?

Ja. NocoCRM ist eine Open-Source-Anwendung auf Basis von NocoBase – Sie können Felder, Seiten und Geschäftsregeln in [Studio](../../studio/index.md) oder mithilfe eines Coding-Agenten erweitern. Über Geschäftsleitfaden und Skills passen Sie das Verhalten der Agenten sogar ganz ohne Code an.

## Warum öffnet sich die Seite nach dem Start nicht?

Öffnen Sie exakt die Adresse aus der Ausgabe von `pnpm dev`, die mit `Local:` beginnt – einschließlich ihres Pfads, etwa `/main/`. Ist Port 13000 bereits belegt, weicht der Server auf einen anderen Port aus. Pro Projektverzeichnis darf nur eine Instanz von `pnpm dev` laufen; beenden Sie daher zuerst eine eventuell noch laufende Instanz.

## Warum ist der Assistent nicht verfügbar?

Die Meldung „The assistant is not available“ bedeutet, dass ihm noch kein Modell zugewiesen ist. Eine Administratorin oder ein Administrator richtet zunächst unter **System settings › AI › Model services** einen Modelldienst ein und wählt anschließend in den Einstellungen des **Sales Expert** die **Available models** aus; siehe [KI-Modelle einrichten](get-started.md#set-up-ai-models).

## Was mache ich, wenn ich das Administratorpasswort vergessen habe?

Eine andere Administratorin oder ein anderer Administrator setzt das Passwort unter **System settings › Users** über **Reset password** im Aktionsmenü des Kontos zurück. Bei einer lokalen Installation ohne weiteres Administratorkonto hinterlegen Sie unter `users.initialAdmin` in `config.yml` ein neues initiales Administratorpasswort und [beginnen mit einer leeren Datenbank von vorn](#how-do-i-start-over-with-an-empty-database).

## Warum funktionieren gespeicherte Schlüssel oder Postfächer nicht mehr?

NocoCRM verschlüsselt gespeicherte Modellschlüssel, Postfach-Tokens und WhatsApp-Tokens mit den Schlüsseln in `config.yml` (`secrets.keys`). Wurde `config.yml` verloren oder neu erzeugt, lassen sich die gespeicherten Zugangsdaten nicht mehr lesen. Stellen Sie die gesicherte `config.yml` wieder her oder geben Sie die Modellschlüssel erneut ein und verbinden Sie Postfächer sowie WhatsApp-Nummern neu.

<span id="how-do-i-start-over-with-an-empty-database"></span>
## Wie beginne ich mit einer leeren Datenbank von vorn?

Beenden Sie NocoCRM und löschen Sie den Ordner `storage/`, in dem die SQLite-Datenbank `storage/crm.sqlite` und die hochgeladenen Dateien liegen; behalten Sie `config.yml`. Beim nächsten Start wird eine leere Datenbank angelegt. Alle lokalen Daten werden dabei gelöscht. Wenn Sie PostgreSQL oder MySQL verwenden, leeren Sie zusätzlich die dortige Datenbank.
