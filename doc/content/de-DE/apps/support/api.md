---
title: "API-Zugang"
description: "Ermöglichen Sie es dem eigenen System Ihrer Kundschaft, über die NocoSupport-API Tickets zu erstellen, Nachrichten im Namen der Kundschaft zu senden, Antworten und Anhänge Ihres Support-Teams abzurufen sowie Änderungen per Webhook zu empfangen. Jeder Zugang gehört zu genau einer Firma."
---

Manche Kundinnen und Kunden möchten Tickets direkt aus ihren eigenen Systemen heraus einreichen – etwa über einen Menüpunkt „Hersteller-Support kontaktieren“ in ihrem ERP oder internen Portal. Mit **API access** stellen Sie dafür gezielte Endpunkte bereit: Tickets erstellen, Nachrichten im Namen eines Kundenkontakts senden sowie Antworten und Anhänge abrufen.

## Zugang anlegen

Öffnen Sie in der Gruppe **Ticket channels** unter **System settings › Connections** den Eintrag **API access**, fügen Sie einen neuen Zugang hinzu, geben Sie den Namen des fremden Systems ein und wählen Sie die zugehörige Firma aus. Nach dem Speichern wird der Schlüssel **nur dieses eine Mal** angezeigt; geben Sie ihn zur sicheren Aufbewahrung an das Entwicklungsteam der Kundschaft weiter. Danach zeigt die Liste nur noch die ersten Zeichen des Schlüssels sowie den Zeitpunkt der letzten Verwendung.

Jeder Zugang gehört zu genau einer Firma und kann ausschließlich auf Tickets zugreifen, die diese Firma über die API angelegt hat. Tickets aus dem Portal, aus E-Mails, manuell von Ihrem Team erfasste Tickets sowie interne Mitarbeiterfunktionen bleiben unzugänglich. Wird die Firma auf inaktiv gesetzt, funktionieren ihre Zugänge nicht mehr.

![Die Seite API access mit den Zugängen zweier Kundensysteme und der Prioritätszuordnung je Auswirkungsstufe](https://static-docs.nocobase.com/v3/apps/support/api-access.webp)

## Endpunkte

Übergeben Sie den Schlüssel im Request-Header `x-api-key`. Jeder Schreibaufruf enthält zudem einen `Idempotency-Key`: Ein wiederholter Aufruf mit demselben Schlüssel innerhalb von 24 Stunden liefert das Ergebnis des ersten Aufrufs zurück, sodass keine doppelten Tickets entstehen.

| Endpunkt | Zweck |
| --- | --- |
| `POST /api/integration/tickets` | Ticket für einen Kontakt erstellen, optional mit der Kennung des fremden Systems (`externalId`) und der Auswirkung (`impact`) |
| `GET /api/integration/tickets` | Tickets auflisten, optional gefiltert nach Änderungszeitpunkt oder `externalId` |
| `GET /api/integration/tickets/:id` | Einzelnes Ticket abrufen |
| `GET /api/integration/tickets/:id/messages` | Nachrichten eines Tickets abrufen |
| `POST /api/integration/tickets/:id/messages` | Nachricht im Namen des Ticket-Kontakts senden |
| `POST /api/integration/files` | Anhang hochladen, um beim Erstellen eines Tickets oder Senden einer Nachricht darauf zu verweisen |
| `GET /api/integration/files/:id` | Anhang eines Tickets oder einer Nachricht herunterladen |

Die Endpunkte geben ausschließlich Informationen zurück, die auch für die Kundschaft sichtbar sind: den Ticketstatus (in Bearbeitung, wartet auf Sie, gelöst, geschlossen), die Nachrichten der Kundschaft und die Antworten Ihres Teams. Interne Notizen, zuständige Personen, SLAs und Aufgaben werden niemals ausgeliefert. Eine über die API gesendete Nachricht wirkt wie eine Portalnachricht: Ein auf Kundenrückmeldung wartendes Ticket geht zurück in Bearbeitung, und ein gelöstes Ticket wird innerhalb der Wiedereröffnungsfrist erneut geöffnet.

Die vollständige Feldreferenz finden Sie in der API-Dokumentation Ihrer Anwendung unter `<Anwendungsadresse>/api/swagger/docs`.

## Ratenbegrenzung

Standardmäßig darf jeder Zugang pro Minute höchstens 300 Lesezugriffe, 60 Schreibzugriffe und 30 Uploads ausführen. Darüber hinaus liefert die API den Statuscode `429` mit dem Header `Retry-After`, sodass das aufrufende System warten und den Aufruf wiederholen kann. Die Spalte **Last refused** auf der Seite **API access** zeigt abgelehnte Anfragen an. Die Grenzwerte lassen sich über Server-Umgebungsvariablen anpassen.

## Webhooks

Statt regelmäßig abzufragen (Polling), kann das angebundene System Änderungen direkt abonnieren. Richten Sie dazu im Aktionsmenü des Zugangs einen Webhook ein: Empfangsadresse, gewünschte Ereignisse und Aktivierungsschalter. Das Signatur-Secret wird beim ersten Speichern nur einmal angezeigt.

| Ereignis | Zeitpunkt des Versands |
| --- | --- |
| `ticket.created` | Die Firma hat über die API ein Ticket erstellt |
| `ticket.statusChanged` | Der für die Kundschaft sichtbare Status hat sich geändert |
| `message.created` | Die Kundschaft hat eine Nachricht gesendet oder Ihr Team hat geantwortet |
| `ping` | Sie lösen in den Einstellungen einen Test aus |

Eine Benachrichtigung übermittelt ausschließlich die Ticket- und Nachrichtennummern, nicht jedoch deren Inhalte; das angebundene System ruft die Details nach dem Empfang über die Endpunkte ab. Jede Benachrichtigung ist mit dem Signatur-Secret signiert, und das empfangende System muss Signatur und Zeitstempel prüfen. Schlägt die Zustellung fehl, wird sie achtmal über einen Zeitraum von 1 Minute bis 12 Stunden erneut versucht; danach können Sie die Benachrichtigung in den Einstellungen manuell erneut senden. Die Empfangsadresse muss eine öffentlich erreichbare `https`-Adresse sein.
