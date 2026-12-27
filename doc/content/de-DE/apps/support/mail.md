---
title: "E-Mail"
description: "Verbinden Sie Ihr Support-Postfach per Gmail, Microsoft 365 oder IMAP/SMTP mit NocoSupport: Kunden-E-Mails werden zu Tickets, Antworten landen wieder im ursprünglichen Ticket, und nicht automatisch zuordenbare E-Mails lassen sich manuell in Tickets umwandeln oder ignorieren."
---

Sobald Ihr Support-Postfach (zum Beispiel `support@example.com`) mit NocoSupport verbunden ist, werden eingehende Kunden-E-Mails zu Tickets, Antworten der Kundschaft landen wieder im ursprünglichen Ticket, und Antworten Ihres Support-Teams werden direkt über dieses Postfach versendet.

<span id="connect-a-support-mailbox"></span>
## Support-Postfach verbinden

Öffnen Sie in der Gruppe **Ticket channels** unter **System settings › Connections** den Eintrag **Email** und fügen Sie Ihr Support-Postfach hinzu:

- **Gmail** oder **Microsoft 365**: Folgen Sie der Anleitung auf der Seite zur Autorisierung.
- **IMAP/SMTP**: Tragen Sie IMAP- und SMTP-Server samt Ports, die durchgehende TLS-Nutzung sowie Benutzername und Passwort ein. Legen Sie unter **Sent copies** fest, ob der Mailserver oder NocoSupport Kopien gesendeter E-Mails speichert: Antworten von Kundinnen und Kunden werden anhand der gesendeten E-Mails den Tickets zugeordnet – wenn Ihr Server per SMTP versendete E-Mails nicht speichert, wählen Sie NocoSupport.

Das System prüft alle 15 Sekunden auf neue E-Mails. Für jedes Support-Postfach lassen sich zusätzlich folgende Optionen festlegen:

| Einstellung | Beschreibung |
| --- | --- |
| **Sender display name** | Der Absendername, den Ihre Kundschaft bei empfangenen E-Mails sieht |
| Standardwerte für neue Tickets | Standard-Service, Priorität und Tags für neu erstellte Tickets |
| **Ignored senders** | E-Mails von diesen Adressen oder Domains erzeugen keine Tickets |
| **Send an acknowledgement for new tickets** | Sendet automatisch eine Eingangsbestätigung, sobald ein neues Ticket erstellt wird; siehe [Eingangsbestätigungen](settings.md#acknowledgements) |

Unter **Mail activity** sehen Sie alle über dieses Postfach empfangenen und gesendeten E-Mails sowie deren Verarbeitung.

## Wie E-Mails zu Tickets werden

- **Neue E-Mail**: Gehört die Absenderadresse zu einem Kontakt einer aktiven Firma, entsteht daraus ein neues Ticket für diesen Kontakt.
- **Antwort**: Beantwortet eine E-Mail eine bestehende Ticket-E-Mail oder enthält ihr Betreff eine Ticketnummer, erscheint sie auf der Zeitleiste dieses Tickets. Ein gelöstes Ticket wird bei einer Antwort innerhalb der Wiedereröffnungsfrist automatisch wieder geöffnet.
- **Cc**: Cc-Empfänger der E-Mail werden erfasst und bei Antworten beibehalten.

E-Mails von automatischen Absendern wie `noreply` und `mailer-daemon` sowie Nachrichten, deren Betreff auf eine automatische Antwort oder eine Unzustellbarkeitsmeldung hinweist, werden automatisch herausgefiltert und erzeugen keine Tickets.

<span id="waiting-mail"></span>
## Wartende E-Mails

E-Mails, die das System nicht eindeutig zuordnen kann, landen in der Seitenleiste unter **Support › Channels › Mail**, damit Ihr Support-Team darüber entscheiden kann. Häufige Gründe sind:

- Unbekannter Absender: Die E-Mail-Adresse gehört zu keinem Kontakt.
- Der Kontakt ist nicht mehr beschäftigt oder die Firma ist inaktiv.
- Die beantwortete E-Mail existiert nicht im System – etwa weil die Kundschaft auf eine Nachricht aus einem persönlichen Postfach geantwortet hat oder die Ticketnummer im Betreff nicht existiert.
- Die Ticketnummer im Betreff und die Antwortkette der E-Mail verweisen auf unterschiedliche Tickets.
- Die Wiedereröffnungsfrist des ursprünglichen Tickets ist bereits abgelaufen.

Wählen Sie eine E-Mail aus, um folgende Aktionen auszuführen:

- **Create ticket**: **Add to ticket** (einem bestehenden Ticket hinzufügen) oder **Create a new ticket** (neues Ticket anlegen). Wählen Sie Firma und Kontakt aus; existiert der Absender noch nicht als Kontakt, können Sie einen **New contact** erstellen oder die Adresse einem bestehenden Kontakt hinzufügen.
- **Ignore mail**: Wählen Sie unter **Ignore**, ob nur diese E-Mail, alle E-Mails von dieser Adresse oder alle E-Mails von dieser Domain ignoriert werden sollen. Ignorierte E-Mails werden in „Ignored“ verschoben und lassen sich jederzeit erneut verarbeiten.

E-Mails, bei deren Verarbeitung ein Fehler auftritt, werden bei jeder neuen Postfachprüfung automatisch erneut verarbeitet; zusätzlich können Sie jederzeit auf **Retry** klicken.

![Wartende E-Mails mit dem jeweiligen Grund, warum sie nicht automatisch zu einem Ticket wurden](https://static-docs.nocobase.com/v3/apps/support/pending-mail.webp)

## Antworten

Antwortet ein Mitglied Ihres Support-Teams in einem Ticket, wird die E-Mail von diesem Support-Postfach direkt in den ursprünglichen E-Mail-Verlauf gesendet, sodass die Kundschaft einfach darauf antworten kann. Schlägt der Versand fehl, wird dies am Ticket vermerkt, ein erneuter Versuch ist möglich und die antwortende Person wird benachrichtigt (**Reply not delivered**).

Sobald ein Support-Postfach deaktiviert ist, können zugehörige Tickets nicht mehr per E-Mail beantwortet werden; ein entsprechender Hinweis erscheint im Antwortfeld.
