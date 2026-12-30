---
title: "Webformular"
description: "Das Webformular von NocoSupport ist eine öffentliche Seite ohne Anmeldung: Besucherinnen und Besucher tragen Name, E-Mail, Firma und Frage ein, Ihr Support-Team bestätigt die Anfrage als Ticket und die Unterhaltung läuft per E-Mail weiter. Das Formular lässt sich verlinken oder in Ihre Website einbetten."
---

Über das **Web form** können auch Personen ohne Konto im Kundenportal Fragen einreichen: Auf der öffentlichen „Support kontaktieren“-Seite füllen Besucherinnen und Besucher die Felder **Name**, **Email**, **Company**, **Subject** und **How can we help?** aus und senden die Anfrage ab. Anhänge unterstützt das Formular nicht.

![Das öffentliche Webformular mit Feldern für Name, E-Mail, Firma, Betreff und Anliegen](https://static-docs.nocobase.com/v3/apps/support/web-form.webp)

## Formular freischalten

Öffnen Sie in der Gruppe **Ticket channels** unter **System settings › Connections** den Eintrag **Web form**:

1. Wählen Sie unter **Form settings** das **Mailbox that answers** aus. Da Personen, die das Formular ausfüllen, ausschließlich per E-Mail Antworten erhalten können, müssen Sie zuerst [ein Support-Postfach verbinden](mail.md#connect-a-support-mailbox).
2. Aktivieren Sie **Open the form**. Standardmäßig ist das Formular geschlossen.
3. Aktivieren Sie optional **Acknowledgement**: Sobald eine Formularanfrage zu einem Ticket wird, erhält die anfragende Person eine Eingangsbestätigung aus dem gewählten Postfach, wobei `{{number}}` durch die Ticketnummer ersetzt wird.

Die **Address of the form** lautet `<Anwendungsadresse>/support-request`; Sie können diese Seite von Ihrer Website oder Ihren Hilfeseiten aus verlinken. Unter **Embed in a web page** erhalten Sie ein HTML-Snippet, das Sie in eine Seite Ihrer Website einfügen können, um das Formular direkt an dieser Stelle anzuzeigen. In der eingebetteten Ansicht erscheint kein NocoSupport-Logo, und die Sprache richtet sich nach dem Browser der besuchenden Person.

## Formularanfragen bearbeiten

Jede Einsendung geht zunächst als **Formularanfrage** in der Seitenleiste unter **Support › Channels › Web form** ein:

- Jede Anfrage verbleibt unter **Waiting**, bis ein Mitglied Ihres Support-Teams sie prüft: **Create ticket** (Firma und Kontakt auswählen oder neu anlegen) oder **Set aside**. Vor dieser Bestätigung wird keine E-Mail versendet, und der Agent bearbeitet die Anfrage nicht.
- Gehört die E-Mail-Adresse zu einem Kontakt einer aktiven Firma, zeigt die Anfrage diesen Kontakt und die Firma direkt an. Da das Formular E-Mail-Adressen nicht verifiziert, sollten Sie vor der Ticketerstellung kurz prüfen, ob die Anfrage plausibel ist.

Bearbeitete und zurückgestellte Anfragen finden Sie unter **Processed** und **Set aside**. Haben Sie eine Anfrage versehentlich zurückgestellt, bewegen Sie sie über **Process again** wieder zurück nach **Waiting**.

Das erzeugte Ticket erhält den Kanal **Web form**, und die weitere Unterhaltung findet per E-Mail statt – die Kundschaft antwortet einfach direkt auf die E-Mail. Siehe [E-Mail](mail.md).

Das Formular verfügt über einen Missbrauchsschutz: Bei zu vielen Einsendungen in kurzer Zeit erscheint der Hinweis „Too many requests have come in. Please try again later.“
