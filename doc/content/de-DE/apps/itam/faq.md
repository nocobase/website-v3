---
title: "Häufig gestellte Fragen (FAQ)"
description: "Antworten auf häufige Fragen zu KI, MDM, Daten und Konfiguration von NocoITAM."
---

## Ändert die KI das Inventar eigenständig?

Nein. Die Hintergrund-Agenten unterbreiten ausschließlich Vorschläge, und die verantwortliche Person entscheidet. Pläne, die [Asset Steward](assistant.md) vorschlägt, laufen erst nach Ihrer Bestätigung, und ein von **AI organise** ausgefülltes Formular wird erst geschrieben, wenn Sie es speichern. Zur Freigabe einreichen, freigeben, bestellen, eine Aussonderung ausführen und löschen kann ausschließlich ein Mensch auf den jeweiligen Seiten. Siehe [Vorschläge bearbeiten](agents.md#handle-suggestions).

## Welche KI-Modelle kann ich verwenden?

Jedes Modell, das eine Administratorin oder ein Administrator unter **System settings › AI › Model services** hinzufügt – etwa DeepSeek, OpenAI, Claude, Gemini oder Qwen. Jeder Agent auf der Seite **Agents** nutzt das Standard-Chatmodell des Systems, sofern Sie auf seiner Seite kein anderes auswählen; auf der Seite von Asset Steward legen Sie zudem fest, welche Modelle in Unterhaltungen genutzt werden dürfen. Für die Websuche ist ein Modelldienst von DeepSeek, OpenAI, Claude, Gemini oder Qwen über die offizielle Adresse des Anbieters erforderlich. Siehe [Modelle, Skills und Anweisungen](agents.md#models-skills-and-instructions).

## Was funktioniert ohne KI-Modell?

Alles außer den KI-Funktionen: das Inventar, Einkauf, Reparaturen, Inventuren, Aussonderungen, MDM-Synchronisierung und MDM-Prüfung, die **Workbench** sowie Berichte. Dialoge für neue Datensätze öffnen direkt das reguläre Formular, KI-Einstiegspunkte erscheinen nicht auf den Seiten, die Gesprächsschaltfläche oben rechts wird als nicht verfügbar angezeigt, und die Hintergrund-Agenten erzeugen keine Vorschläge.

## Warum hat der Freigabe-Assistent keinen Vorschlag erstellt?

Prüfen Sie zunächst unter **Agents**, ob der **Approval assistant** und sein Auslöser **Sent for approval** eingeschaltet sind und ob ein Modell verfügbar ist. Der Vorschlag wird ausschließlich den im Antrag genannten Freigebenden angezeigt – niemand sonst kann ihn sehen. Eine freigebende Person kann die Prüfung auf der Antragsseite jederzeit manuell über **Review** starten. Siehe [Freigabe-Assistent](approval-review.md).

## Warum sehe ich nichts zum Thema MDM?

Der Bereich **Management platform** auf der Geräteseite, der Synchronisierungsstatus in der Geräteliste und die MDM-Prüfung erscheinen erst, nachdem Intune oder Jamf Pro verbunden wurde. Verbinden Sie eine Plattform unter **System settings › Business settings › MDM** oder testen Sie die Demo-Plattformen in einer Installation mit [Demodaten](demo-data.md). Siehe [Intune und Jamf verbinden](device-sync.md).

## Warum lässt sich ein hochgeladenes Dokument nicht auslesen?

Die KI liest Text: Excel-, CSV-, Word-, textbasierte PDF- und einfache Textdateien funktionieren. Fotos, Scans sowie ältere `.xls`- und `.doc`-Dateien enthalten keinen direkt auslesbaren Text – fügen Sie deren Inhalt stattdessen als Text ein.

## Können sich Mitarbeitende in NocoITAM anmelden?

Nein. Ausschließlich das IT-Team besitzt Benutzerkonten. Mitarbeitende werden als Personen im Inventar geführt, denen Geräte, Zubehör und Lizenzplätze zugeordnet sind, melden sich jedoch nicht an. Scheidet eine Person aus, wird das mit ihr verknüpfte Benutzerkonto automatisch deaktiviert. Siehe [Rollen und Berechtigungen](roles-and-permissions.md).

## Wie finde ich schnell einen Datensatz?

Drücken Sie ⌘K (Strg+K unter Windows), um Geräte, Personen, Bestellungen und Stammdaten nach Name, Nummer oder Seriennummer zu durchsuchen – eine Suche nach „MacBook“ findet auch Geräte anhand ihres Modellnamens. Die Treffer sind nach Listen gruppiert, und die Chips oben zeigen an, wie viele Treffer jede Liste liefert: Wählen Sie einen Chip für weitere Treffer aus dieser Liste oder klicken Sie auf **All N in …**, um die Liste direkt mit Ihrem Suchbegriff gefiltert zu öffnen. Wechseln Sie zu **Ask AI**, um in eigenen Worten zu fragen und eine Antwort von Asset Steward zu erhalten.

## In welcher Sprache schreibt die KI?

Alles, was im Hintergrund erstellt wird (Diagnosen, **AI organise**, Vorschläge vom **Approval assistant** und Nachverfolgung von MDM-Abweichungen), erscheint in der **AI working language** aus **System settings › Business settings › General**. Asset Steward antwortet stets in der Sprache, in der Sie ihn fragen.

## Wie stelle ich vereinfachtes Chinesisch als Standardsprache ein?

Führen Sie vor dem ersten Start folgenden Befehl aus:

```bash
pnpm nocobase config set i18n.defaultLocale=zh-CN
```

Die Standardsprache des Systems legt fest, welche Oberflächensprache neue Mitglieder zuerst sehen. Sie bestimmt außerdem die Sprache der bei der Installation angelegten Kategorien, Standorte, Abteilungen und des Geschäftsleitfadens sowie die anfängliche Währung und Zeitzone (CNY und Shanghai-Zeit). Einmal angelegt, ändern sich diese Daten bei einem Sprachwechsel nicht mehr; Währung und Zeitzone können Sie später unter **General** anpassen. Jede Person kann ihre eigene Oberflächensprache jederzeit über das Kontomenü oben rechts umstellen.

## Gespeicherte Modellschlüssel oder MDM-Verbindungen funktionieren plötzlich nicht mehr?

Die Datei `config.yml` ist verloren gegangen oder wurde neu erzeugt, wodurch sich die für die Verschlüsselung genutzten `secrets.keys` geändert haben. Stellen Sie `config.yml` aus einer Datensicherung wieder her oder geben Sie die Modellschlüssel erneut ein und verbinden Sie die MDM-Plattformen neu.

## Die Seite öffnet sich nach dem Start nicht?

Öffnen Sie genau die Adresse aus der Zeile `Local:` in der Ausgabe von `pnpm dev`, einschließlich des Pfads wie `/main/`. Ist Port 13000 bereits belegt, weicht der Server auf einen anderen Port aus. Pro Verzeichnis darf nur ein `pnpm dev` laufen – beenden Sie daher zuerst eine noch laufende Instanz.

## Was mache ich, wenn ich das Administratorpasswort vergessen habe?

Eine andere Administratorin oder ein anderer Administrator setzt es unter **System settings › Users** über **Reset password** im Aktionsmenü des Kontos zurück. Auf einer lokalen Kopie ohne weiteres Administratorkonto legen Sie unter `users.initialAdmin` in `config.yml` ein neues initiales Administratorpasswort fest und [löschen die Daten, um von vorn zu beginnen](#how-do-i-clear-the-data-and-start-over).

<span id="how-do-i-clear-the-data-and-start-over"></span>
## Wie lösche ich alle Daten und beginne von vorn?

Beenden Sie NocoITAM und löschen Sie den Ordner `storage/`, in dem die SQLite-Datenbank `storage/itam.sqlite`, die hochgeladenen Dateien und die von der KI eingelesenen Dateien liegen; behalten Sie `config.yml`. Beim nächsten Start wird eine leere Datenbank erstellt und erneut mit den Initialdaten befüllt. Dabei werden sämtliche lokalen Daten gelöscht. Wenn Sie PostgreSQL oder MySQL verwenden, leeren Sie zusätzlich die dortige Datenbank.

## Wie bringe ich den Agenten unsere Regeln bei?

Hinterlegen Sie Ihre Standardausstattung, Budgets, Austauschzyklen und Freigabeanforderungen im [Geschäftsleitfaden](agents.md#business-guidance); die Arbeitsweisen der KI sind in den [Skills](agents.md#models-skills-and-instructions) beschrieben. Bearbeiten Sie beides unter **Business guidance** bzw. **Skills** in **System settings › AI**; zusätzlich lassen sich die Anweisungen jedes einzelnen Agenten direkt auf seiner Seite anpassen.

## Kann ich NocoITAM selbst verändern?

Ja. NocoITAM ist eine Open-Source-Anwendung auf Basis von NocoBase, sodass Sie Felder, Seiten und Regeln in [Studio](../../studio/index.md) oder mithilfe eines Coding-Agenten erweitern können. Über Geschäftsleitfaden und Skills passen Sie das Verhalten der Agenten sogar ganz ohne Code an. Siehe [Entwicklungsübersicht](development.md).
