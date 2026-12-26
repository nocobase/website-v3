---
title: "Mit Asset Steward chatten"
description: "Stellen Sie Asset Steward Fragen zu Ihrem Inventar und lassen Sie gewünschte Änderungen in einen Plan übersetzen, der nach Ihrer Bestätigung ausgeführt wird."
---

**Asset Steward** ist der interaktive Agent in NocoITAM. Er schlägt Informationen im Inventar nach, beantwortet Ihre Fragen und schlägt bei Änderungsbedarf einen konkreten Plan vor, der erst nach Ihrer Bestätigung ausgeführt wird. Dabei liest er das Inventar exakt mit Ihren eigenen Berechtigungen.

So öffnen Sie **Asset Steward**:

- **Kopfzeile**: Über die Gesprächsschaltfläche oben rechts oder mit `⌘J` öffnen Sie das Gesprächsfenster am rechten Rand. Auf Smartphones ist dies der einzige Einstieg.
- **Fragefeld**: Auf den meisten Seiten befindet sich unten ein Eingabefeld („Ask anything…“); ein Klick zeigt passende Beispielfragen für die aktuelle Seite. Stellen Sie eine Frage auf einer Datensatzseite, weiß Asset Steward automatisch, welcher Datensatz gemeint ist. Auf der Workbench, auf den Gesprächsseiten und in den Systemeinstellungen erscheint das Fragefeld nicht. Administratorinnen und Administratoren können **Ask box at the bottom of pages** auf der Seite von Asset Steward für alle deaktivieren – siehe [Modelle, Skills und Anweisungen](agents.md#models-skills-and-instructions).
- **Globale Suche**: Drücken Sie `⌘K` (Strg+K unter Windows) und wechseln Sie zu **Ask AI**; die Antwort von Asset Steward erscheint direkt im Suchfenster. Die Frage wird wie jedes andere Gespräch gespeichert, und mit **Keep asking** führen Sie den Dialog im Gesprächsfenster fort.

![Das Gesprächsfenster, geöffnet auf der Seite Agents](https://static-docs.nocobase.com/v3/apps/itam/chat-panel.webp)

![Antwort von Asset Steward direkt in der globalen Suche](https://static-docs.nocobase.com/v3/apps/itam/global-search-ai.webp)

Vom Gesprächsfenster aus gelangen Sie zur Gesprächsübersicht, in der Sie vergangene Gespräche einsehen und archivieren können. Ein leeres Gespräch begrüßt Sie im Namen von Asset Steward. Jedes neue Gespräch startet mit dem auf der Seite von Asset Steward festgelegten **Default model**; während des Gesprächs können Sie jederzeit auf ein anderes verfügbares Modell wechseln. Siehe [Modelle, Skills und Anweisungen](agents.md#models-skills-and-instructions).

Ist kein Modell verfügbar, wird die Gesprächsschaltfläche als nicht verfügbar markiert – samt Hinweis, **System settings › AI › Model services** zu prüfen. Schaltet eine Administratorin oder ein Administrator Asset Steward auf der [Seite Agents](agents.md#the-agents-page) aus, werden Fragefeld, Gesprächsschaltfläche und KI-Schnelleinstiege auf den Seiten ausgeblendet, und neue Gespräche lassen sich nicht mehr starten. In der Online-Demo können Sie keine neuen Gespräche beginnen, aber die enthaltenen Beispielgespräche lesen.

## Fragen zu Ihren Assets stellen

Asset Steward kann Geräte, Lagerbestände, Softwarelizenzen, Bestellungen, Reparaturen, Inventuren, Aussonderungen, Mitarbeitende und Stammdaten auslesen. Außerdem kann er Kennzahlen zählen und summieren, den verfügbaren Lagerbestand prüfen sowie die Onboarding-Ausstattung neuer Mitarbeitender und MDM-Abweichungen einsehen. Beispiele:

- „Sollte dieses Gerät repariert oder ersetzt werden?“
- „Welche Abonnements stehen bald zur Verlängerung an?“
- „Sind Softwarelizenzen überbelegt?“
- „Welche Assets haben kürzlich ausgeschiedene Mitarbeitende noch nicht zurückgegeben?“
- „Wer in der Entwicklungsabteilung hat noch keinen Monitor?“

Asset Steward sieht ausschließlich Datensätze und Felder, auf die Sie selbst Zugriff haben: Wenn Sie keine Kosten einsehen dürfen, sieht auch der Agent sie nicht. Im Gespräch wird in einer knappen Zeile angezeigt, welche Aktion er ausgeführt hat – etwa „Searched the register“ oder „Counted the figures“.

Über **Attach files** können Sie Dateien anhängen und Fragen dazu stellen. Verfügt das genutzte Modell über Websuche, kann Asset Steward auch online recherchieren und die verwendeten Quellen verlinken – siehe [Modelle, Skills und Anweisungen](agents.md#models-skills-and-instructions).

Asset Steward antwortet in der Sprache Ihrer Frage und orientiert sich an den Unternehmensregeln aus dem [Geschäftsleitfaden](agents.md#business-guidance).

## Änderungen ausführen lassen

Asset Steward ändert das Inventar niemals eigenmächtig. Wenn etwas angepasst werden soll, schlägt er im Gespräch einen **Plan** vor. Jeder Schritt entspricht einer einzelnen Aktion, etwa „Assign DE-000012 to Li Na“:

1. Prüfen Sie jeden Schritt; über **Show details** blenden Sie die genauen Parameter ein.
2. Entfernen Sie den Haken bei Schritten, die Sie nicht ausführen möchten.
3. Klicken Sie auf **Carry out**, um die ausgewählten Schritte auszuführen, oder auf **Decline**, um den gesamten Plan zu verwerfen.

Mögliche Aktionen in einem Plan:

| Objekt | Aktionen |
| --- | --- |
| Geräte | Zuweisen, ausleihen, zurücknehmen, übertragen, reservieren, Status korrigieren |
| MDM | Plattformgerät verknüpfen, Verknüpfung lösen, vom Inventar ausschließen, Abweichung ignorieren, Gerät als nicht verwaltungspflichtig markieren |
| Softwarelizenzen | Lizenzplätze zuweisen, Lizenzplätze zurückholen, Anzahl der Lizenzplätze ändern, automatische Verlängerung ändern |
| Lagerbestand | Einbuchen, ausgeben / verbauen, zurücknehmen / ausbauen |
| Vorgänge | Bestellung entwerfen, Aussonderung entwerfen, Wareneingang buchen |
| Datensätze | Datensatz anlegen, Modell oder Softwareprodukt aktualisieren |

Ein Plan wird sowohl beim Erstellen als auch bei der Ausführung gegen Ihre Berechtigungen geprüft. Die Schritte laufen nacheinander in Ihrem Namen durch; wird ein Schritt abgewiesen, stoppt der Plan an dieser Stelle, bereits erledigte Schritte bleiben bestehen und die Karte zeigt an, bis wohin die Ausführung kam. Ein Plan verfällt nach einem Tag. Über einen Plan durchgeführte Änderungen erscheinen im Änderungsverlauf des Datensatzes mit dem Vermerk **Proposed by Asset Steward**.

Das Einreichen zur Freigabe, Freigeben, Bestellen, Stornieren, Ausführen von Aussonderungen und Löschen sind grundsätzlich nicht Bestandteil eines Plans – diese Aktionen erfolgen stets direkt auf den jeweiligen Seiten.

<span id="ai-on-the-pages"></span>
## KI direkt auf den Seiten

Manche Aufgaben bringen Dokumente mit sich oder verlangen eine fachliche Einschätzung; hier unterstützt die KI direkt auf der jeweiligen Seite: Sie füllt das Formular vor, und Sie prüfen und speichern die Angaben. Diese Einstiege erscheinen als Textschaltflächen mit ✨ oder als eigener Reiter – jedoch nur, wenn ein Modell verfügbar ist und Sie die entsprechende Berechtigung besitzen. Die Einstiege **AI organise**, **Parse a document**, **Receive from delivery note**, **Refine**, Diagnosen und **Record quote** gehören zur [Formularerfassung](form-capture.md), die Administratorinnen und Administratoren je Formulargruppe deaktivieren können.

| Ort | Einstieg | Aufgabe der KI |
| --- | --- | --- |
| Neue Bestellung | **AI organise** | Wandelt eine eingefügte Bestellanforderung, E-Mail oder ein hochgeladenes Angebot in eine Bestellung um und ordnet die Positionen bestehenden Modellen und Softwareprodukten zu. Siehe [Formulare mit AI organise ausfüllen](form-capture.md#ai-organise). |
| Positionen eines Bestellentwurfs | **Parse a document** | Liest Angebote, Rechnungen und ähnliche Dokumente aus und ergänzt sie als Bestellpositionen. |
| Aufgegebene Bestellung | **Receive from delivery note** | Liest den Lieferschein aus und trägt Stückzahlen, Seriennummern und Garantieangaben für den Wareneingang ein. Siehe [Wareneingang per Lieferschein](form-capture.md#receiving-from-delivery-notes). |
| Neues Modell, Softwareprodukt, neuer Hersteller oder neue Kategorie | **AI organise** | Ergänzt die übrigen Felder anhand des Namens und recherchiert bei Bedarf im Web. |
| Detailseite eines Modells, Softwareprodukts, Herstellers oder einer Kategorie | **Refine** | Prüft den Datensatz, vervollständigt fehlende Angaben und korrigiert Fehler. |
| Freigabe einer Bestellung oder Aussonderung | **Review** | Analysiert die Anfrage für die freigebende Person. Siehe [Freigabe-Assistent](approval-review.md). |
| Neue Reparatur | **Repair diagnosis** | Schätzt Fehlerart und Reparaturweg ein und empfiehlt Reparatur oder Austausch. Siehe [Reparaturen](repairs.md). |
| Laufende Reparatur | **Record quote** | Liest das Angebot des Dienstleisters aus, setzt es ins Verhältnis zum Gerätewert und empfiehlt Reparatur oder Austausch. |
| Abschluss einer Reparatur | **AI organise** | Liest Reparaturbericht oder Rechnung aus und trägt Ergebnis, Kosten und durchgeführte Arbeiten ein. |
| Neue Aussonderung | **Disposal diagnosis** | Füllt Grund, Methode und Datenlöschung vor und weist auf Geräte hin, die nicht ausgesondert werden sollten. Siehe [Aussonderungen](disposals.md). |
| Ausführung einer Aussonderung | **AI organise** | Liest Verwertungs- oder Datenvernichtungsnachweis aus und trägt Empfänger, Datum, Betrag und Löschverfahren ein. |
| Karte **Onboarding** auf einer Personenseite | **Choose** | Wählt Geräte, Zubehör und Softwarelizenzen aus dem Lagerbestand für neue Mitarbeitende aus und begründet die Wahl. Siehe [Onboarding-Vorschläge](onboarding-suggestions.md). |
| MDM-Prüfung (**MDM review**) | **MDM difference follow-up** | Überführt Abweichungen in einen konkreten Maßnahmenplan. Siehe [MDM-Abweichungs-Nachverfolgung](mdm-follow-up.md). |
| Berichte (**Reports**) | **Interpret this report** | Ordnet den aktuellen Bericht in einem Gespräch ein. Siehe [Workbench und Berichte](workbench-and-reports.md#reports). |
| Inventurpositionen | **Explain the differences** | Gruppiert Abweichungen in einem Gespräch nach wahrscheinlicher Ursache und schlägt das weitere Vorgehen vor. Siehe [Inventuren](audits.md). |

Werte, bei denen die KI unsicher ist, werden mit **Check** markiert. Gespeichert wird erst, wenn Sie selbst auf Speichern klicken; danach erscheinen die von der KI ausgefüllten Änderungen im Datensatzverlauf mit dem Hinweis **AI suggested**. Die Auswahl von Ausstattung für neue Mitarbeitende lässt sich auf der [Seite Agents](agents.md#the-agents-page) über **Onboarding suggestions** ausschalten.
