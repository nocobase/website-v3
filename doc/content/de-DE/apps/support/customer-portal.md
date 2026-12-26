---
title: "Kundenportal"
description: "Das Kundenportal von NocoSupport: Kunden reichen Tickets online ein, verfolgen ihren Fortschritt und markieren sie als gelöst – und so vergeben Sie Zugänge, setzen Passwörter zurück und sperren den Zugriff."
---

Das **Kundenportal** ist eine Website für Ihre Kunden: Deren Kontakte melden sich dort an, um Tickets einzureichen, den Fortschritt zu verfolgen, Ihrem Team zu antworten und zu bestätigen, wenn ein Problem gelöst ist. Es handelt sich um dieselbe Anwendung, die auch Ihr Team nutzt, erreichbar unter `<Anwendungsadresse>/portal`, zum Beispiel `https://support.example.com/main/portal`.

## Was Kunden im Portal tun können

- **Ein Ticket einreichen**: Kunden füllen **Subject** und **How can we help?** aus, wählen einen **Impact** (nur ich, einige meiner Kollegen, unser Geschäftsbetrieb steht still oder nicht sicher) und hängen bei Bedarf Dateien an. Der gewählte Impact bestimmt die anfängliche Priorität des Tickets; siehe [Priorität](tickets.md#priority).
- **Ihre Tickets ansehen**: Unter **Mine** stehen die selbst eingereichten Tickets; ist bei der Firma **Share tickets** aktiviert, gibt es zusätzlich **My company's**. Kunden können nach Status und Einreicher filtern sowie nach letzter Aktivität oder Erstellungszeitpunkt sortieren.
- **Dranbleiben**: Tickets mit einer neuen Antwort sind als **New reply** gekennzeichnet, und die Startseite zeigt an, wie viele Tickets auf eine Antwort des Kunden warten. Antwortet ein Kunde in einem Ticket, erscheint die Nachricht direkt in der Zeitleiste des Tickets.
- **Lösung bestätigen**: Ist das Problem behoben, klickt der Kunde auf **Mark as resolved**. Nach der Lösung öffnet eine Antwort innerhalb der Wiedereröffnungsfrist das Ticket erneut; auf ein geschlossenes Ticket kann nicht mehr geantwortet werden.
- **Konto und Passwort**: Das eigene Passwort lässt sich direkt im Portal ändern.

Die Startseite zeigt außerdem die **Support services** der Firma samt Gültigkeitszeitraum an.

Kunden sehen vereinfachte Status gegenüber Ihrem Team: **In progress**, **Waiting for you**, **Resolved** und **Closed**; siehe [Status](tickets.md#statuses). Interne Notizen, Verantwortliche und SLAs bleiben für Kunden unsichtbar.

![Das Kundenportal, in dem ein Kunde seine Tickets, seine gebuchten Services und Ticket-Zähler sieht](https://static-docs.nocobase.com/v3/apps/support/portal.webp)

## Kontakten Zugang gewähren

Das Portal bietet keine Selbstregistrierung. Ihr Team richtet die Zugänge für Kontakte ein:

1. Aktivieren Sie beim Kontakt **Portal sign-in**. Dafür benötigt der Kontakt eine E-Mail-Adresse und muss als beschäftigt markiert sein, und seine Firma muss aktiv sein.
2. Die E-Mail-Adresse des Kontakts dient als Anmeldename. Das System erzeugt ein **Initial password**, das nur dieses eine Mal angezeigt wird; übermitteln Sie es dem Kunden auf sicherem Weg.
3. Nach der Anmeldung kann der Kunde das Passwort unter **Account and password** ändern.

Vergisst ein Kunde sein Passwort, kann er es auf der Anmeldeseite zurücksetzen (dafür ist ein E-Mail-Dienst erforderlich), oder Ihr Team wählt beim Kontakt **Reset password**. Benötigt ein Kunde keinen Zugang mehr, deaktivieren Sie **Portal sign-in**. Portalkonten lassen sich nicht löschen; Sie können lediglich den Zugriff deaktivieren.

Öffnet ein Mitglied Ihres Teams `/portal`, erscheint der Hinweis „This page is for customers“, und umgekehrt kann ein Kundenkonto keine Seiten Ihres Teams aufrufen.

## Ein- und Ausschalten

Auf der Karte **Customer portal** unter **System settings › Connections** steuert **Turn on the support portal** das gesamte Portal und ist standardmäßig aktiviert. Unter **Manage** auf derselben Karte legen Sie auch die Zuordnung für [Priority by impact](tickets.md#priority) fest.

## Help center

Das **Help center** erfordert keine Anmeldung und ist unter `<Anwendungsadresse>/help` erreichbar. Kunden können dort die von Ihnen veröffentlichten Hilfeartikel durchsuchen und lesen; siehe [Help center](knowledge.md#help-center). Kunden, die kein Konto anlegen möchten, können Fragen außerdem über das [Webformular](web-form.md) einreichen.
