---
title: "KI-Strukturierung und Wareneingang per Lieferschein"
description: "Nutzen Sie AI organise, um Bestellungen, Modelle und weitere Formulare aus eingefügtem Text oder hochgeladenen Dokumenten ausfüllen zu lassen, und den Wareneingang per Lieferschein, um Lieferdokumente automatisch einzulesen – Sie prüfen alles vor dem Speichern."
---

Die KI in NocoITAM kann Formulare für Sie vorausfüllen: Sie überführt Unterlagen wie Bestellanforderungen, Angebote und Lieferscheine strukturiert in das jeweilige Formular, und Sie prüfen, korrigieren und speichern die Angaben. Sie speichert niemals eigenständig Daten und legt keine neuen Stammdaten an. Diese Aufgabe übernimmt **Form capture**, einer der Agenten auf der [Seite Agents](agents.md#the-agents-page). Voraussetzung ist ein verfügbares KI-Modell. Modell, Skills und Anweisungen werden auf der Seite des Agenten eingerichtet – siehe [Modelle, Skills und Anweisungen](agents.md#models-skills-and-instructions).

Sie können Inhalte als Text einfügen oder Dateien hochladen bzw. per Drag-and-drop ablegen – auch mehrere gleichzeitig. Die KI verarbeitet textbasierte Inhalte: Excel, CSV, Word, textbasierte PDFs und reine Textdateien werden unterstützt. Fotos, Scans sowie ältere `.xls`- und `.doc`-Dateien enthalten keinen direkt lesbaren Text; fügen Sie deren Inhalt stattdessen als Text ein. Hochgeladene Dateien werden am jeweiligen Datensatz als Anhänge aufbewahrt.

<span id="where-it-is-used"></span>
## Einsatzbereiche

Auf der Seite von **Form capture** unter **Agents** zeigt der Bereich **Where it is used** nach Gruppen geordnet, welche Formulare der Agent unterstützt. Jede Gruppe hat einen eigenen Schalter; standardmäßig sind alle aktiviert:

| Gruppe | Formulare |
| --- | --- |
| **Purchasing** | Bestellungen und Bestellpositionen |
| **Receiving** | Wareneingang per Lieferdokument |
| **Catalog** | Modelle, Softwareprodukte, Hersteller, Kategorien und deren Felder |
| **Repairs** | Erfassung von Reparaturen, Reparaturberichten und Angeboten |
| **Disposals** | Erfassung von Aussonderungen und zugehörigen Nachweisen |

![Die Seite von Form capture mit den Formulargruppen rechts](https://static-docs.nocobase.com/v3/apps/itam/form-capture.webp)

Ist eine Gruppe ausgeschaltet, bieten die zugehörigen Formulare keine KI-Eingabe mehr an und werden wie gewohnt manuell ausgefüllt. Schalten Sie **Form capture** über seinen Hauptschalter auf der Karte ab, werden alle Gruppen gleichzeitig deaktiviert. Für das Ändern der Schalter ist die Berechtigung zum Bearbeiten der Geschäftseinstellungen erforderlich.

<span id="ai-organise"></span>
## Formulare mit AI organise ausfüllen

Ist ein Modell verfügbar, öffnen sich die folgenden Dialoge standardmäßig im Reiter **AI organise**; über **Fill in a form** daneben wechseln Sie jederzeit zum manuellen Ausfüllen:

| Neu anlegen | Ihre Eingabe | Was die KI ausfüllt |
| --- | --- | --- |
| **Purchase order** | Bestellanforderung, E-Mail, Angebot oder Rechnung | Grund, Lieferant, Abteilung, Daten und Notizen sowie Modell bzw. Softwareprodukt, Stückzahl und Stückpreis je Position |
| **Model**, **Software product** | Hersteller und Modellbezeichnung, z. B. „Dell OptiPlex 7010 SFF“ | Kategorie, Modellnummer, Spezifikation, Garantiedauer in Monaten sowie Erscheinungs-, End-of-Sale- und End-of-Support-Daten u. a. |
| **Manufacturer** | Name des Herstellers | Website, Support-URL, Support-Telefonnummer und E-Mail-Adresse |
| **Category** | Name der Kategorie, optional ergänzt um einen Satz zum Einsatzzweck | Übergeordnete Kategorie, Regeln, Standardwerte und erweiterte Felder |

![AI organise beim Anlegen einer Bestellung](https://static-docs.nocobase.com/v3/apps/itam/purchase-ai-organise.webp)

Prüfen Sie das Formular nach dem Ausfüllen:

- Felder mit der Markierung **Check** sind Angaben, bei denen die KI unsicher war; sobald Sie den Wert ändern, verschwindet der Hinweis.
- Modelle, Softwareprodukte, Lieferanten, Abteilungen und ähnliche Verknüpfungen werden ausschließlich mit bereits im Inventar vorhandenen Datensätzen abgeglichen – über die Modellnummer oder einen exakt übereinstimmenden Namen. Nicht zuordenbare Positionen erscheinen neben dem Formular; wählen Sie dort einen bestehenden Datensatz aus oder legen Sie über **New model** bzw. **New software product** zunächst einen neuen Eintrag an und fügen Sie die Position anschließend hinzu. Fehlt der im Text genannte Lieferant in der Liste, erscheint unter dem Feld ein Hinweis mit der Schaltfläche **New vendor**. Die KI ordnet niemals einen unbekannten Artikel zwangsweise einem ähnlichen Eintrag zu – ein M4-Modell wird also beispielsweise nicht als vorhandenes M3-Modell eingetragen.
- Möchten Sie Korrekturen vornehmen lassen, tragen Sie Ihre Änderungswünsche unter **Tell the AI what to change** ein und klicken auf **Adjust**; die KI wertet die Ausgangsunterlagen zusammen mit dem aktuellen Formularstand erneut aus.
- Vor dem Speichern wird nichts ins Inventar übernommen. Gespeicherte KI-Einträge erscheinen im Änderungsverlauf des Datensatzes mit dem Vermerk **AI suggested**.

Beim Anlegen eines Modells, Softwareprodukts oder Herstellers sucht die KI zunächst online und listet die herangezogenen Webseiten unter **Read from** auf; Datumswerte werden nur eingetragen, wenn sie tatsächlich auf diesen Seiten stehen. Unterstützt das verwendete Modell keine Websuche, greift es ausschließlich auf sein eigenes Wissen zurück – prüfen Sie in diesem Fall jeden einzelnen Wert sorgfältig. Oberhalb des Formulars werden vorhandene Datensätze mit identischer Nummer oder ähnlichem Namen angezeigt, um Duplikate zu vermeiden. Ist der im Text genannte Hersteller nicht vorhanden, legt die KI ihn nicht selbst an; neben dem Hinweis können Sie stattdessen auf **New manufacturer** klicken.

Bei einem bestehenden Modell, Softwareprodukt, Hersteller oder einer bestehenden Kategorie klicken Sie auf der Detailseite auf **Refine**: Die KI prüft den Datensatz, vervollständigt Lücken und korrigiert Unstimmigkeiten. Geänderte Werte sind mit **Changed** markiert; beim Überfahren mit der Maus wird der ursprüngliche Wert angezeigt. Erst mit dem Speichern wird der Datensatz aktualisiert.

Bei einer Bestellung im Entwurf oder nach Ablehnung können die verantwortliche oder erstellende Person neben den Positionen auf **Parse a document** klicken und ein Angebot, eine Rechnung oder ein ähnliches Dokument auswählen; die ausgelesenen Positionen werden direkt zu den bearbeiteten Bestellpositionen hinzugefügt.

Die Arbeitsweise von **AI organise** ist im Skill `form-capture` beschrieben, die Recherche von Modellen und Softwareprodukten im Skill `product-lookup`. Beide lassen sich unter **System settings › AI › Skills** anpassen, und auf der Seite von **Form capture** legen Sie fest, welche Skills der Agent nutzt. Auch Reparaturen und Aussonderungen können Dokumente auslesen – etwa Reparaturberichte, Rechnungen und Angebote bei Reparaturen sowie Verwertungs- oder Datenvernichtungsnachweise bei Aussonderungen; siehe [Reparaturen](repairs.md) und [Aussonderungen](disposals.md).

<span id="receiving-from-delivery-notes"></span>
## Wareneingang per Lieferschein

Sobald eine Bestellung aufgegeben oder teilweise geliefert ist, bietet ihre Positionskarte die Schaltfläche **Receive from delivery note**. Wählen Sie die Lieferscheindatei aus – der Dialog **Receive** öffnet sich und startet das Auslesen automatisch. Alternativ können Sie den Text des Lieferscheins direkt in den Dialog einfügen oder eine Datei per Drag-and-drop ablegen bzw. hochladen.

Anhand der Bestellpositionen füllt die KI die aktuell gelieferte Stückzahl, die Seriennummer jedes Geräts sowie das Garantieende aus. Enthält der Lieferschein eine Garantieangabe (z. B. „36 Monate Garantie“), wird das Enddatum ausgehend vom Lieferdatum berechnet; fehlt sie, bleibt das Feld leer und das System berechnet das Datum aus der am Modell hinterlegten Garantiedauer. Jeder von der KI ausgefüllte Wert trägt ein ✨-Symbol; beim Überfahren mit der Maus sehen Sie die zugehörige Stelle auf dem Lieferschein. Ändern Sie den Wert, verschwindet das Symbol.

Bereits während des Auslesens prüfen feste Regeln das Ergebnis der KI und weisen unter **Delivery note checks** auf Unstimmigkeiten hin:

- Stimmt eine Modellnummer auf dem Lieferschein mit der Modellnummer einer Bestellposition überein, hat die Modellnummer stets Vorrang – selbst wenn die KI anders entschieden hätte.
- Gehört eine Modellnummer zu einer Position, weicht die Artikelbezeichnung aber deutlich ab, bleibt diese Position zur manuellen Prüfung leer.
- Waren, die zu keiner Bestellposition passen, sowie Softwarelizenz-Positionen werden lediglich aufgelistet und niemals erzwungen übernommen.
- Ein Hinweis erscheint, wenn die Bestellnummer auf dem Lieferschein von dieser Bestellung abweicht, weniger geliefert wurde als noch offen ist oder die Anzahl der Seriennummern nicht zur Stückzahl passt.
- Überlieferungen über die offene Menge hinaus, innerhalb derselben Lieferung doppelt vorkommende Seriennummern sowie bereits im Inventar vorhandene Seriennummern werden durch die Regeln blockiert und lassen sich nicht einbuchen.

Haben Sie alle Angaben geprüft, klicken Sie auf **Receive N items** – erst dann wird der Wareneingang ins Inventar geschrieben. Wenn Sie den Dialog schließen, wird das Ausleseergebnis verworfen. Im Verlauf des Wareneingangs wird festgehalten, welcher Lieferschein zugrunde lag.

Wie die KI Lieferscheine auswertet, ist im Skill `delivery-matching` festgelegt. Für Administratorinnen und Administratoren zeigt die Karte **Receiving from delivery notes** auf der Seite von **Form capture** unter **Agents** die Zuständigkeitsgrenzen und die Ergebnisse an:

| Aktion | Zuständigkeit |
| --- | --- |
| Lieferschein auslesen, Bestellpositionen zuordnen, Formular vorausfüllen | Automatisch |
| Wareneingang buchen (ins Inventar schreiben) | Mensch |
| Abweichungen klären: Mindermengen, Fehlartikel oder nicht zuordenbare Zeilen | Mensch |

Der Bereich **Acceptance** zählt, wie viele Lieferscheine ausgelesen wurden, wie viele davon eingebucht, verworfen oder fehlgeschlagen sind, wie viele von der KI ausgefüllte Werte unverändert übernommen, geändert oder entfernt wurden und wie viele Werte manuell ergänzt wurden. Darunter sind die letzten Auslesevorgänge aufgelistet.
