---
title: "E-Mail"
description: "Verbinden Sie Ihr Postfach mit NocoCRM, sehen Sie Ihren E-Mail-Verkehr mit jedem Kunden direkt an dessen Datensätzen und versenden Sie E-Mails – einschließlich KI-Entwürfen."
---

Jede Person verbindet ihr eigenes Postfach. Sobald es verbunden ist, zeigt NocoCRM den E-Mail-Verkehr mit einem Kunden direkt am zugehörigen Lead, Kontakt, der Firma oder dem Deal an, und die Agenten lesen diese E-Mails beim Nachfassen mit.

## Ihr Postfach verbinden

Bevor jemand ein Postfach verbinden kann, wählt ein Administrator unter **System settings › Mailboxes** auf der Registerkarte **Providers** die Schaltfläche **Add Provider** und trägt entweder die IMAP-/SMTP-Server eines E-Mail-Dienstes ein oder richtet die Anmeldung mit einem Google- oder Microsoft-Konto ein. Für die Anmeldung über Google oder Microsoft muss vorab ein OAuth-Client bei Google bzw. Microsoft registriert werden, dessen Redirect-URL aus der Anwendungsadresse gefolgt von `/mail/oauth/callback` besteht – zum Beispiel `https://crm.example.com/main/mail/oauth/callback`.

So verbinden Sie Ihr Postfach:

1. Öffnen Sie **Communication › Mailboxes** und wählen Sie links **Mail settings**.
2. Klicken Sie auf **Connect account**, wählen Sie das Datum, ab dem Nachrichten importiert werden sollen, und anschließend den **Account type**.
3. Melden Sie sich mit Ihrem Google- oder Microsoft-Konto an; bei IMAP/SMTP geben Sie Ihre E-Mail-Adresse und Ihr Passwort ein. Viele E-Mail-Anbieter erfordern hier ein App-Passwort.
4. Wählen Sie nach dem Verbinden die Ordner aus, die synchronisiert werden sollen.

Ihre Zugangsdaten werden ausschließlich auf dem Server gespeichert. Postfächer werden jede Minute synchronisiert.

## Die Postfach-Seite

**Communication › Mailboxes** ist ein vollwertiges Postfach mit Ordnern, Suche, Entwürfen, Signaturen, Vorlagen und Labels. Die Zahl daneben im Menü zeigt Ihre ungelesenen E-Mails an.

![Die Postfach-Seite mit dem Posteingang eines verbundenen Kontos](https://static-docs.nocobase.com/v3/apps/crm/mail.webp)

## E-Mails an einem Datensatz

Die Registerkarte **Mail** eines Leads, Kontakts, einer Firma oder eines Deals listet die E-Mails auf, die Sie mit den zugehörigen Personen ausgetauscht haben:

- bei einem Lead oder Kontakt: E-Mails mit dessen E-Mail-Adresse;
- bei einer Firma: E-Mails mit ihren Kontakten sowie E-Mails mit Adressen unter der Domain ihrer Website (ausgenommen Domains öffentlicher E-Mail-Dienste);
- bei einem Deal: E-Mails mit dessen Kontakten; sind keine Kontakte hinterlegt, E-Mails mit den Kontakten der zugehörigen Firma.

![Die Registerkarte Mail eines Deals mit dem E-Mail-Verkehr seiner Kontakte](https://static-docs.nocobase.com/v3/apps/crm/deal-mail.webp)

Unterhalb Ihrer eigenen E-Mails zeigt die Registerkarte auch E-Mails zu diesem Datensatz aus den Postfächern von Kolleginnen und Kollegen an – jedoch nur als Zusammenfassung; öffnen darf sie ausschließlich die jeweilige Postfach-Eigentümerin bzw. der Eigentümer. Der E-Mail-Verkehr erscheint außerdem in der Zeitleiste des Datensatzes, und jeder Austausch zählt als Kundenkontakt.

Öffnen Sie eine Nachricht, um den gesamten Verlauf zu lesen und zu antworten; die Unterhaltung wird dabei als gelesen markiert. Sie können sie auch als ungelesen markieren, mit einem Stern versehen oder löschen. Über **Write email** verfassen Sie eine neue Nachricht an die Personen des Datensatzes. E-Mails, die Sie direkt aus einem Datensatz heraus versenden, werden dort als abgeschlossene E-Mail-Aufgabe protokolliert.

## Von der KI entworfene E-Mails senden

Wenn [Lead follow-up](lead-follow-up.md) oder [Opportunity follow-up](opportunity-follow-up.md) das Senden einer E-Mail vorschlägt, zeigt die Karte einen Entwurf mit **From**, **To**, **Cc**, **Subject** und **Message**. Bearbeiten Sie ihn direkt auf der Karte oder im E-Mail-Editor und senden Sie ihn über Ihr Postfach. Haben Sie noch kein Postfach verbunden, kopieren Sie den Entwurf stattdessen.

Auch der [Sales Expert](assistant.md) kann eine E-Mail in einen Plan aufnehmen, der Ihre Bestätigung erfordert. Keine E-Mail wird jemals versendet, bevor ein Mensch den Versand auslöst.

## Welche E-Mails die Agenten lesen

Beim Nachfassen lesen die Agenten die E-Mails der für den Datensatz verantwortlichen Person sowie von Kolleginnen und Kollegen, deren E-Mail-Verkehr mit dem Kunden dem Datensatz zugeordnet ist: die zehn aktuellsten Nachrichten mit den Personen des Datensatzes aus den letzten 180 Tagen – ohne Entwürfe und ohne zitierte Texte. Eine Antwort des Kunden erreicht den Datensatz innerhalb von ein bis zwei Minuten und löst das Nachfassen aus.
