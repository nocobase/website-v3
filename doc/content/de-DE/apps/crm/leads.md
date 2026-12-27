---
title: "Leads"
description: "Leads in NocoCRM anlegen und nachverfolgen – von New über Working und Nurturing bis Invalid oder Converted –, über den Lead-Pool teilen und Duplikate zusammenführen."
---

Ein Lead ist eine noch nicht qualifizierte Verkaufschance. Sie fassen so lange nach, bis Sie den Lead in eine Firma, einen Kontakt und einen Deal konvertieren – oder entscheiden, dass er ungültig ist bzw. später weiterbetreut werden soll.

![Das Leads-Board mit den Spalten New, Working, Nurturing und Converted](https://static-docs.nocobase.com/v3/apps/crm/leads.webp)

## Einen Lead anlegen

Beim Anlegen eines Leads können Sie eine E-Mail, einen Chatverlauf oder Notizen einfügen und das Formular von der KI ausfüllen lassen (siehe [Formularerfassung](form-capture.md#new-lead)) oder die Felder selbst ausfüllen. Belassen Sie den Originalwortlaut des Kunden im Feld **Original message**, denn darauf bauen die späteren Nachfassvorschläge auf.

Ein Lead enthält außerdem die [benutzerdefinierten Felder](custom-fields.md), die Ihre Administration für Firmen und Kontakte hinzugefügt hat. Um jemand anderem die Zuständigkeit zuzuweisen, benötigen Sie die Berechtigung **Assign records to others**; siehe [Rollen und Berechtigungen](roles-and-permissions.md).

## Einen Lead nachverfolgen

| Status | Bedeutung |
| --- | --- |
| **New** | Bisher hat noch niemand Kontakt aufgenommen. |
| **Working** | In Bearbeitung. Ein Lead wechselt automatisch auf **Working**, sobald eine zugehörige Aufgabe abgeschlossen, ein Kommentar hinzugefügt oder eine E-Mail bzw. WhatsApp-Nachricht ausgetauscht wird; das bloße Planen einer Aufgabe zählt nicht. |
| **Nurturing** | Aktuell kein Bedarf; später erneut melden. |
| **Converted** | In eine Firma, einen Kontakt und einen Deal konvertiert. Dieser Status wird ausschließlich durch [Konvertieren des Leads](#convert-a-lead) erreicht. |
| **Invalid** | Wird nicht weiterverfolgt, versehen mit einem **Invalid reason**. |

Dokumentieren Sie jede Interaktion mit dem Kunden als Kommentar oder abgeschlossene Aufgabe – der Agent für die [Lead-Nachverfolgung](lead-follow-up.md) schlägt auf dieser Grundlage den nächsten Schritt vor.

Wenn Sie den Vorschlag **Nurture** aus der Nachverfolgung annehmen, wird automatisch eine Wiedervorlage-Aufgabe geplant: entweder zum vom Kunden genannten Zeitpunkt oder nach der unter [Fristen](settings.md#time-limits) festgelegten Anzahl von Tagen (standardmäßig 90). Sobald diese Aufgabe fällig ist, nimmt der tägliche Durchlauf den Lead wieder auf. Stellen Sie einen Lead manuell auf **Nurturing**, wird keine Wiedervorlage geplant.

<span id="the-lead-pool"></span>
## Der Lead-Pool

Leads ohne zuständige Person liegen im Lead-Pool, aus dem sie jedes Mitglied des Vertriebsteams übernehmen kann. Wählen Sie oberhalb der Lead-Liste den Reiter **Pool**, um gezielt diese Leads anzuzeigen.

![Der Reiter Pool in der Lead-Liste, in dem jeder Lead übernommen werden kann](https://static-docs.nocobase.com/v3/apps/crm/lead-pool.webp)

- **Claim**: Klicken Sie in der Liste oder im Datensatz auf **Claim**, und der Lead gehört Ihnen. Es gibt keine Obergrenze dafür, wie viele Leads Sie übernehmen dürfen. Nach der Übernahme können Sie den Lead bearbeiten und nachverfolgen.
- **Release to pool**: Geben Sie einen Lead, den Sie nicht weiterverfolgen können, über **Release to pool** frei und nennen Sie den Grund; dieser wird auf der Zeitleiste protokolliert. Personen mit der Berechtigung **Assign records to others** können jeden beliebigen Lead zurückgeben; die bisher zuständige Person wird darüber benachrichtigt. Konvertierte und ungültige Leads lassen sich nicht zurückgeben.
- **Zuweisen**: Mit der Berechtigung **Assign records to others** können Sie einem Lead im Pool direkt eine zuständige Person zuweisen oder einen Lead ohne zuständige Person anlegen.

Sobald ein Lead in den Pool gelangt, werden wartende KI-Vorschläge verworfen, und die Agenten verfolgen ihn erst wieder, wenn ihn jemand übernimmt.

### Stagnierende Leads automatisch zurückgeben

Aktiviert die Administration in den [Geschäftseinstellungen](settings.md#defaults) die Option **Stalled leads return to the lead pool**, prüft das System täglich um 08:30 Uhr alle Leads und gibt diejenigen in den Pool zurück, bei denen länger als die Stagnationsfrist (standardmäßig 7 Tage) kein Kontakt stattfand und nichts geplant ist. Die zuständige Person wird am Vortag informiert: Durch eine Kontaktaufnahme oder eine neu geplante Aufgabe an diesem Tag bleibt der Lead bei ihr. Diese Option ist standardmäßig deaktiviert.

<span id="duplicate-leads-and-merging"></span>
## Doppelte Leads und Zusammenführung

Offene Leads gelten als mögliche Duplikate, wenn sie dieselbe E-Mail-Adresse, Telefonnummer oder dasselbe LinkedIn-Profil haben – oder denselben Namen bei ähnlichem Firmennamen. Oben im Datensatz erscheint dann die Karte **Possible duplicate leads** mit dem Hinweis auf die Übereinstimmung und der Schaltfläche **Merge**.

Beim Zusammenführen wählen Sie aus, welcher Lead erhalten bleibt und welcher Feldwert bei Abweichungen übernommen wird; die KI macht dazu einen Vorschlag und begründet ihn. Aufgaben, Kommentare und Anhänge des anderen Leads werden auf den beibehaltenen Lead übertragen, anschließend wird der andere Lead gelöscht und seine bisherigen Werte werden auf der Zeitleiste des beibehaltenen Leads protokolliert. Zum Zusammenführen benötigen Sie Bearbeitungsrechte für beide Leads.

Wenn Sie einen Lead per KI-Strukturierung anlegen und bereits ein Lead für dieselbe Person existiert, können Sie die neuen Angaben direkt in diesen bestehenden Lead zusammenführen, statt ein Duplikat anzulegen.

<span id="convert-a-lead"></span>
## Einen Lead konvertieren

Zum Konvertieren benötigt ein Lead eine zuständige Person – übernehmen Sie einen Lead aus dem Pool daher zuerst. Sobald feststeht, dass eine echte Verkaufschance besteht, wählen Sie im Lead **Convert**. Firma, Kontakt und Deal können jeweils neu angelegt oder mit einem bestehenden Datensatz verknüpft werden: NocoCRM ordnet Firmen anhand von Name oder Website-Domain und Kontakte anhand von E-Mail-Adresse, Telefonnummer oder gleichem Namen zu und verknüpft eindeutige Treffer automatisch. Beim Verknüpfen mit einem bestehenden Datensatz werden nur leere Felder ergänzt, sofern Sie keine Felder zum Überschreiben markieren.

![Der Dialog zum Konvertieren eines Leads mit den Bereichen für Firma und Kontakt](https://static-docs.nocobase.com/v3/apps/crm/lead-convert.webp)

Eine neu angelegte Firma startet im Status **Qualified**, ein neuer Deal in der Phase **Qualification**. Ein konvertierter Lead wird schreibgeschützt, und seine Aufgaben werden auf die Firma und den Deal übertragen.
