---
title: "Freigabe-Assistent"
description: "Wenn eine Bestellung oder Aussonderung zur Freigabe eingereicht wird, analysiert der Freigabe-Assistent die Anfrage für die freigebende Person, spricht eine Empfehlung aus und entwirft den Entscheidungskommentar."
---

Sobald eine Bestellung oder Aussonderung zur Freigabe eingereicht wird, liest der Freigabe-Assistent (**Approval assistant**) alle zugehörigen Datensätze mit den Berechtigungen der freigebenden Person aus, bewertet, ob und unter welchen Bedingungen freigegeben werden sollte, und entwirft den Entscheidungskommentar. Der Vorschlag ist ausschließlich für die freigebende Person sichtbar – weder die antragstellende Person noch andere können ihn einsehen. Die endgültige Entscheidung trifft immer die freigebende Person.

Welche Informationen der Freigabe-Assistent auswertet:

| Anfrage | Ausgewertete Daten |
| --- | --- |
| Bestellung | Grund, verantwortliche Person, Abteilung und Notizen; Modell bzw. Softwareprodukt, Stückzahl und Stückpreis jeder Position; sofort verfügbare Geräte im Lagerbestand und ungenutzte Geräte desselben Modells oder derselben Kategorie; Stückpreise desselben Modells aus früheren Bestellungen (wird ausgelassen, wenn die freigebende Person keine Preise sehen darf) |
| Aussonderung | Grund und Aussonderungsmethode; Kaufdatum, Buchwert und Reparaturhistorie jedes Geräts |
| Beides | Kürzlich entschiedene Anfragen derselben Art samt Entscheidungskommentaren; der [Geschäftsleitfaden](agents.md#business-guidance) |

**Wann er läuft**: automatisch, sobald eine Anfrage zur Freigabe eingereicht wird (Auslöser **Sent for approval**; zu den Schaltern siehe [Automatische Auslöser](agents.md#automatic-triggers)). Wartet eine Anfrage auf Ihre Freigabe und liegt noch kein Vorschlag vor, bietet der Bereich **Waiting on you** auf der Anfrageseite die Schaltfläche **Review** zum manuellen Start an; wurde eine Prüfung nicht abgeschlossen, erscheint **Review again**.

Die **Vorschlagskarte** erscheint sowohl unter [To decide](inbox.md#to-decide) als auch im Bereich **Waiting on you** auf der Seite der Anfrage:

| Bereich | Inhalt |
| --- | --- |
| Empfehlung | **Recommends approving** (Freigabe empfohlen), **Recommends approving on conditions** (Freigabe unter Auflagen empfohlen), **Recommends rejecting** (Ablehnung empfohlen) oder **Recommends asking for more** (Rückfrage / Nachforderung empfohlen), jeweils mit einer Zusammenfassung in einem Satz |
| **What is asked** | Stückzahl, Betrag oder Buchwert samt nachvollziehbarer Berechnung |
| **Conditions** | Bei einer Freigabe unter Auflagen die anzufügenden Bedingungen, z. B. „zuerst die 2 Geräte aus dem Lagerbestand zuweisen und nur die übrigen 3 bestellen“ |
| **Basis and details** | Standardmäßig eingeklappt. Enthält **Basis** (Begründung), **What could serve instead** (Alternativen aus Lagerbestand oder ungenutzten Geräten), **Earlier requests of the kind**, **Risks** und **To add** |
| **Decision comment** | Der vorformulierte Entscheidungskommentar, den Sie direkt anpassen können |

![Vorschlag des Freigabe-Assistenten unter To decide](https://static-docs.nocobase.com/v3/apps/itam/approval-suggestion.webp)

Die Hauptschaltfläche der Karte richtet sich nach der Empfehlung: **Approve** bei einer Empfehlung zur Freigabe (mit oder ohne Auflagen) und **Reject** bei einer Empfehlung zur Ablehnung oder Nachforderung. Ein Klick führt die Entscheidung zusammen mit dem Entscheidungskommentar aus. Für eine Ablehnung ist ein Kommentar Pflicht. Da es keinen eigenen Status für Rückfragen gibt, nennt der Kommentar bei fehlenden Angaben, was nachzureichen ist; die antragstellende Person überarbeitet die Anfrage anschließend und reicht sie erneut ein.

- **Dismiss**: Legt diesen Vorschlag beiseite. Die Anfrage wartet weiterhin auf Ihre Freigabe, und Sie entscheiden selbst auf der Anfrageseite.
- **Revise**: Geben Sie Ihre Vorgabe ein – etwa „nur 3 Stück bestellen“ – und klicken Sie auf **Adjust**. Der Freigabe-Assistent erstellt den Vorschlag nach Ihren Vorgaben neu und ersetzt den ursprünglichen Entwurf.

Wurde über die Anfrage bereits anderweitig entschieden oder wurde sie zurückgezogen, erhält der Vorschlag den Status **Handled elsewhere**. Beim Löschen einer Bestellung oder Aussonderung werden auch deren Vorschläge gelöscht.

**Bewertungskriterien anpassen**: Der Freigabe-Assistent besitzt keine fest einprogrammierten Betrags- oder Mengengrenzen. Hinterlegen Sie Budgets, Standardausstattung und Austauschzyklen im [Geschäftsleitfaden](agents.md#business-guidance) – diese Vorgaben stehen für ihn an erster Stelle. Seine Vorgehensweise ist im Skill `approval-review` definiert, den Sie unter **System settings › AI › Skills** anpassen können; Modell, Skills und Anweisungen konfigurieren Sie auf seiner Seite unter **Agents** – siehe [Modelle, Skills und Anweisungen](agents.md#models-skills-and-instructions). Wer freigeben darf, wird in den [Geschäftseinstellungen](settings.md#who-may-approve) festgelegt.
