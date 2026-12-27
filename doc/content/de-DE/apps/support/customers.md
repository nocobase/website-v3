---
title: "Firmen und Kontakte"
description: "Verwalten Sie Kundenfirmen, Kontakte und deren gebuchte Services in NocoSupport und erfahren Sie, wie Kontakte Personen in Chat-Kanälen zugeordnet werden."
---

NocoSupport richtet sich an Unternehmen mit Geschäftskunden: Jedes Ticket gehört zu einer Firma und einem ihrer Kontakte, und die Zielzeiten des Tickets richten sich nach den Services, die diese Firma gebucht hat. Öffnen Sie **Customers** in der Seitenleiste; über die Tabs am oberen Seitenrand wechseln Sie zwischen **Companies** und **Contacts**.

## Firmen

Zu einer Firma werden die Stammdaten des Kunden gespeichert: vollständiger Name, Kurzname, Typ (Direktkunde, Partner, Distributor oder Sonstiges), Branche, Land oder Region, Stadt und Adresse, Website, LinkedIn, Jahresumsatz, Mitarbeiterzahl, Beschreibung, Verantwortlicher und Logo.

- **Status**: **Active** oder **Inactive**. E-Mails von einer inaktiven Firma werden nicht direkt zu Tickets, sondern bleiben zur manuellen Bearbeitung durch das Support-Team liegen; außerdem können sich ihre Kontakte nicht im Kundenportal anmelden.
- **Share tickets**: Ist diese Option aktiviert, sehen die Kontakte der Firma im [Kundenportal](customer-portal.md) neben ihren eigenen auch die von ihren Kollegen eingereichten Tickets.

Jede Zeile der Firmenliste zeigt die offenen Tickets der Firma an, farblich markiert nach dem kritischsten Fall: Rot, wenn mindestens ein SLA verletzt ist, und Gelb-Orange, wenn mindestens ein Ticket gefährdet ist. Beim Überfahren mit der Maus sehen Sie, wie viele Tickets verletzt, gefährdet und dringend sind. Außerdem zeigt die Liste den aktuellen Service der Firma samt Hinweis, wenn der Service bald abläuft oder bereits abgelaufen ist.

Die Detailseite einer Firma enthält die Tabs **Contacts**, **Services**, **Tickets**, **Tasks** und **Attachments**.

![Eine Firmenseite mit der Ticketliste der Firma und ihren Stammdaten](https://static-docs.nocobase.com/v3/apps/support/company.webp)

<span id="contacts"></span>
## Kontakte

Kontakte sind die Ansprechpersonen einer Firma, die sich an Ihren Support wenden: Name, Firma, Telefonnummer, E-Mail-Adresse, Position, Verantwortlicher sowie die Angabe, ob die Person noch im Unternehmen beschäftigt ist. Jede Firma kann einen Kontakt als **Primary contact** festlegen; dieser wird mit einem Stern neben dem Namen gekennzeichnet.

In der Kontaktliste und in den Kontakten einer Firma genügt ein Klick auf eine Telefonnummer oder E-Mail-Adresse, um sie zu kopieren.

Unter **Channels** in den Kontaktdetails sind die Identitäten des Kontakts auf den einzelnen Chat-Plattformen aufgeführt. Meldet sich jemand zum ersten Mal in einer Gruppe, sucht das System bei der Firma nach einem Kontakt mit diesem Namen und legt einen neuen Kontakt an, falls keiner gefunden wird. Ist eine Zuordnung fehlerhaft, können Sie sie über **Let go** lösen und anschließend über **Match** dem richtigen Kontakt zuweisen.

Damit sich ein Kontakt im [Kundenportal](customer-portal.md) anmelden kann, aktivieren Sie für diesen Kontakt **Portal sign-in**.

<span id="services-a-company-buys"></span>
## Gebuchte Services einer Firma

Im Tab **Services** auf der Detailseite einer Firma erfassen Sie die gebuchten Services: Wählen Sie einen Service aus dem [Servicekatalog](services-and-sla.md) und tragen Sie **Start date** sowie **End date** ein.

Der Status eines Services ändert sich automatisch anhand dieser Daten: **Not started**, **Active**, **Expiring soon** (läuft innerhalb von 30 Tagen ab) und **Expired**. Zwei Services dürfen sich zeitlich nicht überschneiden.

Ein neues Ticket verwendet für sein SLA den aktiven Service der Firma; gibt es keinen aktiven Service, greift der Standard-Service. Support-Mitarbeitende können für ein einzelnes Ticket auch manuell einen anderen Service auswählen.

Standardmäßig dürfen Support-Mitarbeitende die Services einer Firma einsehen, während Supervisors Services hinzufügen, ändern und löschen können.

## Löschen

Supervisors können Firmen und Kontakte löschen; Support-Mitarbeitende können sie nur anlegen und bearbeiten. Für eine Firma, mit der Sie nicht mehr zusammenarbeiten, können Sie den Status auf **Inactive** setzen, statt sie zu löschen – so bleiben ihre Tickets und Nachrichten erhalten.
