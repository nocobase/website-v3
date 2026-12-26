---
title: "Software und Softwarelizenzen"
description: "Verwalten Sie Softwareprodukte und ihre Softwarelizenzen in NocoITAM: unbefristete Lizenzen und Abonnements, Personen oder Geräten zugewiesene Lizenzplätze, Verlängerungstermine und Wartungsende sowie Prüfungen auf überbelegte oder ungenutzte Lizenzplätze."
---

Eine Softwarelizenz beschreibt das Nutzungsrecht, das Sie für ein Softwareprodukt erworben haben. Es gibt zwei Arten:

- **Perpetual** (unbefristet): einmalig gekauft. Die Lizenz selbst läuft nie ab, lediglich die zugehörige Wartung endet irgendwann.
- **Subscription** (Abonnement): monatlich, quartalsweise oder jährlich bezahlt und am Verlängerungstermin entweder automatisch verlängert oder beendet. Auch zeitlich befristete Lizenzen werden als Abonnements geführt.

Beide Arten werden gemeinsam in der Liste **Entitlements** verwaltet; unbefristete Lizenzen und Abonnements bilden keine getrennten Datensatzbestände.

## Softwareprodukte

Ein Softwareprodukt beschreibt, welche Software Sie erworben haben. Produkte werden unter **Reference data › Software products** mit Name, Kategorie, Hersteller und Bereitstellungsart (On-Premises, SaaS oder beides) gepflegt. Beim Anlegen genügt es, Anbieter und Produktnamen einzugeben – etwa „Figma Professional“ –, dann ergänzt die KI die übrigen Angaben, sodass Sie nur noch prüfen und speichern müssen; siehe [Stammdaten](master-data.md).

Ein Softwareprodukt kann mehrere Softwarelizenzen besitzen, etwa zwei in unterschiedlichen Jahren erworbene Kontingente oder getrennte Abonnements für zwei Abteilungen. Kategorie und Hersteller einer Softwarelizenz werden vom zugehörigen Softwareprodukt übernommen und nicht separat eingegeben. Der Reiter **Entitlements** auf der Seite eines Softwareprodukts listet sämtliche zugehörigen Softwarelizenzen auf.

## Softwarelizenzen und Lizenzplätze

Beim Anlegen einer Softwarelizenz wählen Sie das Softwareprodukt, die Lizenzart und anschließend das **Licensing model**:

| Lizenzmodell | Zuweisung der Lizenzplätze | Zählung der Lizenzplätze |
| --- | --- | --- |
| **Per user** | Personen | Ja |
| **Per device** | Geräte | Ja |
| **Site license** | Keine Zuweisung | Nein |
| **Free** | Keine Zuweisung | Nein |

**Total seats** wird beim Anlegen der Softwarelizenz erfasst und lässt sich danach nicht direkt bearbeiten. Der Wert ändert sich ausschließlich auf zwei Wegen:

- Beim [Wareneingang](purchases.md#receiving) einer Bestellung werden die gekauften Lizenzplätze einer bestehenden Softwarelizenz hinzugebucht oder als neue Softwarelizenz angelegt.
- Für Änderungen außerhalb der Beschaffung nutzen Sie **Adjust seats**: Geben Sie an, wie viele Lizenzplätze hinzugefügt oder entfernt werden und aus welchem Grund; die Änderung wird in der Historie protokolliert. Die Anzahl der bereits zugewiesenen Lizenzplätze bildet die Untergrenze – ziehen Sie zunächst Lizenzplätze zurück, bevor Sie darunter reduzieren.

Wählen Sie im Reiter **Seats** der Softwarelizenz **Assign seat** und je nach Lizenzmodell eine Person oder ein Gerät. Bei einem Abonnement-Lizenzplatz lässt sich zusätzlich ein Benutzerkonto festhalten; geben Sie eine Person, ein Konto oder beides an. Ein Lizenzplatz kann einen eigenen Schlüssel besitzen; ist keiner hinterlegt, gilt der **Shared key** der Softwarelizenz. Schlüssel sind standardmäßig verborgen – über **Show key** blenden Sie sie bei Bedarf ein. Wird ein Lizenzplatz nicht mehr benötigt, ziehen Sie ihn mit **Reclaim** zurück.

Scheidet ein Lizenzinhaber aus, wird sein Lizenzplatz im Reiter **Seats** als „Left“ markiert, und die Seite der Softwarelizenz weist Sie darauf hin, alle betroffenen Lizenzplätze zurückzuziehen. Sie können diese auch gesammelt mit den übrigen Assets unter **In their name** auf der Personenseite zurücknehmen; siehe [Offboarding und Rückgabe](people.md#offboarding-and-handover).

## Abonnements und Verlängerungen

Die Kosten eines Abonnements ergeben sich aus **Billing**, **Billing cycle** und **Unit price**:

- **Per seat**: Der Stückpreis entspricht dem Preis pro Lizenzplatz und Abrechnungszeitraum.
- **Flat fee**: Der Stückpreis entspricht dem Gesamtpreis pro Abrechnungszeitraum. Standortlizenzen (**Site license**) und kostenlose Abonnements (**Free**) werden pauschal abgerechnet.

Daraus berechnet das System die **Annualised cost** – maßgeblich sind dabei die gekauften, nicht die zugewiesenen Lizenzplätze.

Das **Renewal date** ist der Tag, an dem der laufende Zeitraum endet, und **Auto-renews** legt fest, was an diesem Tag geschieht:

- Ist die Option aktiviert, belastet der Anbieter Sie am Verlängerungstermin automatisch, und sobald das Datum verstrichen ist, schiebt das System den Termin um einen Zeitraum weiter.
- Ist die Option deaktiviert, endet das Abonnement am Verlängerungstermin. Sind danach noch Lizenzplätze zugewiesen, erscheint der Hinweis „Subscriptions ended but still holding seats“.

Unter **Needs attention** auf der [Workbench](workbench-and-reports.md#needs-attention) warnt das System frühzeitig vor drei Arten von Fristen, die jeweils unterschiedliches Handeln erfordern:

| Erinnerung | Was zu tun ist |
| --- | --- |
| **Subscriptions auto-renewing within N days** | Es erfolgt automatisch eine neue Abrechnung. Wenn Sie nicht verlängern möchten, kündigen Sie rechtzeitig. Monatliche Verlängerungen sind ausgenommen |
| **Subscriptions ending within N days** | Die automatische Verlängerung ist aus, das Abonnement endet also zu diesem Datum. Wenn Sie es weiter nutzen möchten, verlängern Sie jetzt |
| **Perpetual maintenance ending within N days** | Die Lizenz selbst läuft nicht ab; es enden lediglich Support und Updates |

Vor einer Verlängerung zeigt die Erinnerungskarte außerdem die aktiv genutzten Lizenzplätze sowie jene, die noch bei ausscheidenden oder ausgeschiedenen Mitarbeitenden liegen – so können Sie fundiert entscheiden, wie viele Plätze Sie verlängern. Wie viele Tage im Voraus gewarnt wird, legen Sie in den [Erinnerungsschwellenwerten](settings.md#reminder-thresholds) fest.

## Compliance-Prüfungen

Bei jeder Zuweisung oder Rücknahme eines Lizenzplatzes berechnet das System den Status unter **Compliance** neu:

| Status | Bedeutung |
| --- | --- |
| **Compliant** | Es sind nicht mehr Lizenzplätze zugewiesen als vorhanden, und es liegen nicht zu viele ungenutzt brach |
| **Over-allocated** | Es sind mehr Lizenzplätze zugewiesen als vorhanden |
| **Idle** | Der Anteil ungenutzter Lizenzplätze am Gesamtbestand überschreitet den Schwellenwert (**Idle seat ratio**) |

Softwarelizenzen ohne Lizenzplatzzählung (**Site license**, **Free**) sind stets konform (**Compliant**). Überbelegte Softwarelizenzen und Abonnements mit zu vielen freien Lizenzplätzen erscheinen unter **Needs attention**; der Bericht **Software compliance** unter [Berichte](workbench-and-reports.md#reports) listet für jede Softwarelizenz Gesamtbestand und Zuweisungen samt den überbelegten und ungenutzten Positionen auf.

Die Compliance-Prüfung vergleicht ausschließlich gekaufte mit zugewiesenen Lizenzplätzen. NocoITAM scannt weder die auf Geräten installierte Software noch misst es die tatsächliche Nutzungsintensität einzelner Lizenzplätze.
