---
title: "Deals"
description: "Verfolgen Sie Deals in NocoCRM über alle Phasen hinweg – mit Betrag, voraussichtlichem Abschlussdatum, Kontakten und deren Rollen – und markieren Sie sie als gewonnen, verloren oder pausiert."
---

Ein Deal (in der Oberfläche **Opportunities**) ist eine bestätigte Verkaufschance: Eine Firma hat einen klaren Bedarf und spricht mit Ihnen über ein konkretes Geschäft. Sie führen den Deal durch die einzelnen Phasen, bis er gewonnen oder verloren ist. Sie können einen Deal direkt anlegen oder beim [Konvertieren eines Leads](leads.md#convert-a-lead) erzeugen.

![Das Opportunities-Board mit einer Spalte für jede Phase](https://static-docs.nocobase.com/v3/apps/crm/opportunities.webp)

## Phasen

Jeder Phase ist eine Abschlusswahrscheinlichkeit zugeordnet, die in den [Berichten](overview-and-reports.md#reports) für die gewichtete Pipeline herangezogen wird.

| Phase | Abschlusswahrscheinlichkeit | Ein Deal befindet sich in dieser Phase, wenn |
| --- | --- | --- |
| **Initial contact** | 10 % | Ein Kontakt besteht und erstes Interesse zeigt. |
| **Qualification** | 25 % | Der Kunde genannt hat, was er benötigt, in welchem Umfang und welche Bereitstellung oder Edition infrage kommt. |
| **Validation** | 45 % | Eine Demo, ein Proof of Concept oder ein Test stattgefunden hat und Rückmeldung vorliegt. |
| **Proposal** | 60 % | Ein formelles Angebot versendet wurde. |
| **Negotiation** | 75 % | Preis, Zahlungsbedingungen, Lizenzierung oder Vertragsbedingungen verhandelt werden. |
| **Contract** | 90 % | Alle Konditionen vereinbart sind, Abweichungen vom Standard freigegeben wurden und der Vertrag beim Kunden zur Unterschrift liegt. |
| **Won** | 100 % | Der unterschriebene Vertrag zurück ist. |
| **Lost** | 0 % | Der Deal verloren wurde. |
| **Paused** | 0 % | Der Deal vorerst ruht. |

Der Agent für die [Deal-Nachverfolgung](opportunity-follow-up.md#opportunity-card) schlägt Phasen anhand dieser Kriterien vor. Solange noch Konditionen auf eine Freigabe warten, schlägt er weder **Contract** noch **Won** vor.

Wenn Sie einen Deal als verloren markieren, müssen Sie einen Verlustgrund angeben; beim Pausieren ist ein Grund erforderlich, und Sie können optional ein voraussichtliches Wiederaufnahmedatum eintragen. Wird ein Deal gewonnen, wechselt der Status der zugehörigen Firma automatisch auf **Customer**.

## Kontakte und ihre Rollen

Die Kontakte eines Deals stammen aus der zugehörigen Firma. Jeder Kontakt wird mit seiner Rolle im Entscheidungsprozess gekennzeichnet: Decision maker, Champion, Evaluator, Influencer, End user, Blocker oder Other.

![Die Detailseite eines Deals mit Nachfasskarte, Reitern und Details](https://static-docs.nocobase.com/v3/apps/crm/opportunity-detail.webp)

## Freigaben

Verlangt der Kunde einen Rabatt, besondere Zahlungsbedingungen oder andere Konditionen außerhalb Ihrer Standards, beantragen Sie auf dem Reiter **Approvals** des Deals eine Freigabe; siehe [Freigaben](approvals.md).

## Erinnerungen an das Abschlussdatum

Deals, deren voraussichtliches Abschlussdatum bevorsteht oder bereits überschritten ist, erscheinen in der [Übersicht](overview-and-reports.md#overview) und werden im täglichen Durchlauf nachverfolgt. Wie viele Tage als „bevorstehend“ gelten, wird unter [Fristen](settings.md#time-limits) festgelegt (standardmäßig 7).
