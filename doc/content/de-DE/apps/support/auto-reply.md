---
title: "Automatische Antworten"
description: "Die automatische Antwortfunktion von NocoSupport beantwortet Kundenanfragen, für die die Wissensdatenbank eine Lösung hat, und übergibt den Rest an Ihr Team. Sie läuft zunächst im Testbetrieb und sendet erst dann direkt, wenn der Anteil unverändert übernommener Antworten den Schwellenwert erreicht."
---

**Automatic reply** richtet sich direkt an Ihre Kundschaft: Sobald eine Kundennachricht eingeht, entscheidet der Agent, ob er direkt antworten kann. Falls ja, bereitet er eine Antwort vor; falls nicht, übergibt er das Ticket an Ihr Support-Team und nennt den Grund. Dafür gibt es drei Stufen:

| Stufe | Verhalten |
| --- | --- |
| **Off** | Standardeinstellung. Keine automatischen Antworten |
| **On trial** | Erstellt lediglich Antwortentwürfe, die vor dem Versand durch das Support-Team bestätigt werden |
| **Send directly** | Antwortet der Kundschaft direkt. Kann erst aktiviert werden, nachdem der Schwellenwert im Testbetrieb erreicht wurde |

Wählen Sie die gewünschte Stufe auf der Karte **Automatic reply** auf der [Agenten-Seite](agents.md#capabilities).

## Was automatisch beantwortet wird

Automatische Antworten decken ausschließlich folgende Fälle ab:

- belegte Antworten auf Grundlage hinterlegter Quellen;
- Höflichkeitsfloskeln, etwa wenn sich jemand bedankt;
- einmaliges Nachfragen nach fehlenden Informationen pro Ticket.

Alles andere geht an Ihr Support-Team – zum Beispiel wenn die Kundschaft ausdrücklich nach einem Menschen verlangt, unzufrieden ist, das Anliegen Gebühren, Verträge oder Sicherheit betrifft, keine Support-Frage vorliegt, dieselbe Frage wiederholt gestellt wird, die Wissensdatenbank keine Antwort liefert oder eine Freigabe erforderlich ist. Bei der Übergabe an einen Menschen vermerkt der Agent den Grund im Ticket und benachrichtigt die zuständige Person (**Agent hands over**).

Für automatische Antworten liest der Agent ausschließlich das **Help center** (sofern es aktiviert ist) und [externe Dokumente](knowledge.md#external-documents). Interne Artikel und Hintergrundinformationen auf der Agenten-Seite werden nicht herangezogen – alles, was an die Kundschaft geht, stammt somit aus öffentlichen Quellen.

Sobald ein Mitglied Ihres Support-Teams persönlich auf ein Ticket geantwortet hat, erstellt der Agent für dieses Ticket keine weiteren automatischen Antworten. Dasselbe gilt, sobald die Kundschaft nach einem Menschen fragt.

## Testbetrieb (On trial)

Im Testbetrieb erscheint die vom Agenten vorbereitete Antwort im Ticket als Karte **Automatic reply · On trial**. Support-Mitarbeitende können den Vorschlag direkt übernehmen und senden, vor dem Versand bearbeiten oder ablehnen – genau wie bei [Antwortentwürfen](summary-and-drafts.md#draft-a-reply). Die Karte zeigt außerdem an, ob diese Antwort bei aktiviertem Direktversand automatisch gesendet oder an einen Menschen übergeben worden wäre – etwa weil keine Quelle vorliegt oder bereits einmal nachgefragt wurde.

![Eine im Testbetrieb automatisch vorbereitete Antwort oberhalb des Antwortfelds mit dem verlinkten Artikel aus dem Help center](https://static-docs.nocobase.com/v3/apps/support/reply-draft.webp)

## Direktversand aktivieren

Bevor der Direktversand aktiviert werden kann, muss der Schwellenwert erreicht sein. Die Spalte **Sending directly** zeigt den aktuellen Stand:

- **Replies decided**: Anzahl der letzten Testantworten, die vom Support-Team übernommen oder angepasst wurden; standardmäßig mindestens 30.
- **Sent as drafted**: Anteil der Antworten, die unverändert gesendet wurden; standardmäßig mindestens 90 %.

Beide Werte lassen sich anpassen: 20 bis 500 Antworten sowie 70 % bis 100 %. Erst wenn der Schwellenwert erfüllt ist, können Sie **Send directly** auswählen.

Nach der Aktivierung wird jede Antwort vor dem Versand erneut geprüft. Fällt die Quote unter den Schwellenwert, wechselt die Funktion automatisch zurück in den Testbetrieb. Antworten ohne Quelle oder eine zweite Nachfrage beim Kunden werden selbst bei aktiviertem Direktversand einem Menschen überlassen.

**Sender name** legt fest, welcher Absendername bei direkt gesendeten Antworten auf der Zeitleiste des Tickets erscheint; standardmäßig ist „Agent“ eingestellt.

## Nach dem Versand

Direkt gesendete Antworten erscheinen auf der Zeitleiste des Tickets. Hält ein Mitglied Ihres Support-Teams eine Antwort für fehlerhaft, lässt sie sich über die Aktionen der Nachricht mit **Mark as wrong** kennzeichnen; dies fließt in die Kennzahlen für den Direktversand ein.

Die Quote **without problems** auf der Karte **Automatic reply** weist aus, wie viele der direkt gesendeten Antworten nicht als fehlerhaft markiert wurden – zusammen mit der Gesamtzahl gesendeter, als fehlerhaft markierter und an einen Menschen übergebener Antworten.
