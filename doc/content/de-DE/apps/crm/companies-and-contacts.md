---
title: "Firmen und Kontakte"
description: "Verwalten Sie Firmen und Ansprechpersonen Ihrer Kunden in NocoCRM und behalten Sie Neuigkeiten im Blick, die die Agenten im Web über sie finden."
---

Eine Firma (in der Oberfläche **Companies**) ist eine Organisation, mit der Sie Geschäfte machen – etwa ein Kunde, ein Interessent oder ein Partner; ein Kontakt (**Contacts**) ist eine Person, mit der Sie dort zusammenarbeiten. Ein Deal gehört zu einer Firma, und die zugehörigen Kontakte sind stets Personen dieser Firma.

Wenn die Standardfelder nicht ausreichen, kann Ihre Administration [benutzerdefinierte Felder](custom-fields.md) für Firmen und Kontakte hinzufügen.

## Firmen

| Status | Bedeutung |
| --- | --- |
| **Prospect** | Interesse noch nicht bestätigt. Standardstatus jeder neuen Firma. |
| **Qualified** | Verfolgenswert. Eine Firma, die beim Konvertieren eines Leads entsteht, startet in diesem Status. |
| **Customer** | Hat gekauft. Wird automatisch gesetzt, sobald einer der zugehörigen Deals gewonnen wird. |
| **Inactive** | Derzeit keine laufende Geschäftsbeziehung. |
| **Churned** | Der Kunde ist abgesprungen, versehen mit einem **Churn reason**. |

Wenn Sie eine Firma anlegen, genügt es, ihren Namen einzutragen – der **Form capture Agent** ergänzt die übrigen Angaben aus dem Web; siehe [Formularerfassung](form-capture.md#new-company). Die Reiter **Mail** und **WhatsApp** einer Firma umfassen auch die Unterhaltungen ihrer Kontakte.

![Die Detailseite einer Firma mit Kurzbeschreibung, Zeitleiste und Details einschließlich der Karte Signals](https://static-docs.nocobase.com/v3/apps/crm/company-detail.webp)

### Firmensignale

Die Karte **Signals** an einer Firma zeigt aktuelle Finanzierungsrunden, Neueinstellungen, Wechsel in der Geschäftsführung, wichtige Meldungen und Risiken an, die der Agent für [Firmensignale](company-signals.md) im Web gefunden hat. Nicht relevante Einträge können Sie verwerfen. Klicken Sie unter dem Firmennamen auf **Check now**, um sofort zu suchen, oder auf **Watch**, um die Firma in den täglichen Durchlauf aufzunehmen.

## Kontakte

Kontakte haben keinen eigenen Status; zwei Kennzeichen unterscheiden sie: **Employed** und **Primary contact**. Über die Karte **Company** an einem Kontakt können Sie die Angaben der Firma direkt bearbeiten.

![Die Kontaktliste](https://static-docs.nocobase.com/v3/apps/crm/contacts.webp)

Solange ein Kontakt noch Deals seiner aktuellen Firma zugeordnet ist, lässt sich seine Firmenzugehörigkeit nicht ändern; entfernen Sie den Kontakt zuvor aus diesen Deals.
