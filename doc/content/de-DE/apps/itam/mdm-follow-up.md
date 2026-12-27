---
title: "MDM-Abweichungs-Nachverfolgung"
description: "Nach jedem MDM-Abgleich fasst die MDM-Abweichungs-Nachverfolgung alle Unterschiede zwischen Inventar und MDM in einem Plan zusammen, den die Verantwortlichen prüfen und ausführen können."
---

Die [MDM-Prüfung](device-sync.md#mdm-review) listet alle Geräte auf, bei denen Inventar und MDM voneinander abweichen. Die MDM-Abweichungs-Nachverfolgung (**MDM difference follow-up**) erarbeitet daraufhin Gerät für Gerät einen konkreten Lösungsvorschlag. Geräte, deren im MDM geführte nutzende Person vom Inventar abweicht, gehen an die jeweilige geräteverantwortliche Person; Datensätze, die nur im MDM vorhanden sind und im Inventar fehlen, sowie Geräte ohne Verantwortliche gehen an die IT-Asset-Manager. Jeder Punkt wird begründet, und bei unklaren Fällen überlässt der Agent die Entscheidung bewusst einem Menschen. Der Agent arbeitet mit dem Skill `device-sync` und richtet sich nach dem [Geschäftsleitfaden](agents.md#business-guidance). Modell, Skills und Anweisungen werden auf seiner Seite unter **Agents** eingestellt – siehe [Modelle, Skills und Anweisungen](agents.md#models-skills-and-instructions).

**Wann er läuft**: nach jedem vollständig abgeschlossenen MDM-Abgleich (Auslöser **After an MDM sync**, der sowohl den nächtlichen Abgleich um 01:30 Uhr als auch einen manuellen Klick auf **Sync now** abdeckt; zu den Schaltern siehe [Automatische Auslöser](agents.md#automatic-triggers)). Bricht ein Abgleich unterwegs ab, läuft der Agent nicht. Sie können ihn außerdem jederzeit manuell starten: Hat ein Reiter der MDM-Prüfung noch keine Nachverfolgungskarte, klicken Sie neben der Reiterbeschreibung auf **MDM difference follow-up**; existiert bereits eine Karte, klicken Sie dort auf **Run again**. Ein manuell gestarteter Lauf wertet nur Ihre eigenen Punkte neu aus – wenn Sie IT-Asset-Manager sind, aktualisiert er zusätzlich den gemeinsamen Bereich für alle IT-Asset-Manager.

**Wo die Ergebnisse erscheinen**: Jeder der drei Reiter der MDM-Prüfung (**Mismatched**, **Only in MDM**, **Only on the register**) wird getrennt ausgewertet und nach Zuständigkeit aufgeteilt:

- **Your devices**: Abweichungen bei Geräten, die Sie selbst verantworten.
- **For the asset managers**: Datensätze, die nur im MDM stehen, sowie Geräte ohne Verantwortliche. Jede IT-Asset-Managerin und jeder IT-Asset-Manager erhält eine eigene Ausfertigung.

![Ein Nachverfolgungsplan auf der Seite MDM review](https://static-docs.nocobase.com/v3/apps/itam/mdm-review-plan.webp)

Jeder Plan erscheint als eigener Eintrag unter [To decide](inbox.md#to-decide); öffnen Sie ihn, wird der zugehörige Reiter der MDM-Prüfung direkt daneben eingeblendet. In der Liste der MDM-Prüfung tragen alle von einem Plan abgedeckten Zeilen ein ✨-Symbol. Fahren Sie mit dem Mauszeiger darüber, sehen Sie „Asset Steward suggests: …“ samt Begründung, und die vorgeschlagene Aktion steht direkt als Schaltfläche in dieser Zeile bereit.

Schritte, die sich direkt aus einem Plan heraus ausführen lassen:

| Abweichung | Mögliche Schritte |
| --- | --- |
| Nur im MDM (**Only in MDM**) | Neues Gerät im Inventar anlegen und der nutzenden Person aus dem MDM an deren Bürostandort zuweisen; mit einem bestehenden Gerät verknüpfen; vom Inventar ausschließen |
| Abweichende nutzende Person | An die im MDM eingetragene Person übertragen oder zuweisen |
| Abweichender Status | Status korrigieren – jedoch niemals auf „verloren“ |
| Nur im Inventar (**Only on the register**) | Als nicht über MDM verwaltungspflichtig markieren |
| Beliebige Abweichung | Stand des Inventars beibehalten und diese Abweichung ignorieren |

Alle Fälle, die zunächst eine Rückprüfung erfordern, direkt im MDM erledigt werden müssen (etwa die Registrierung des Geräts auf der Plattform) oder denen kein Lagerort zugewiesen werden kann, weil für die nutzende Person kein Bürostandort hinterlegt ist, erscheinen unter **For a person to handle** – jeweils mit Begründung.

**Einen Plan bearbeiten**:

1. Prüfen Sie jeden Schritt; über **Show details** sehen Sie die Parameter und können unerwünschte Schritte abwählen.
2. Klicken Sie auf **Carry out N steps**, um die ausgewählten Schritte in Ihrem Namen und mit Ihren Berechtigungen auszuführen – oder auf **Not now**, um den Plan zurückzustellen.
3. Kümmern Sie sich um die verbleibenden Punkte wie unter **For a person to handle** beschrieben.

Alternativ können Sie den Plan überspringen und direkt in den Zeilen der MDM-Prüfung handeln. Sobald ein Eintrag aus der Liste verschwindet, wird der zugehörige Schritt im Plan als **Settled** markiert und nicht mehr ausgeführt; sind alle Einträge erledigt, schließt sich der Plan selbstständig mit **All settled**. Einen zuvor abgewählten Schritt können Sie später auf derselben Karte erneut anhaken und ausführen, solange das Gerät noch in der Liste steht.

Ein Plan verfällt nach einem Tag, und der nächste Abgleich ersetzt jeden noch nicht bearbeiteten Plan durch einen neuen. Das System merkt sich nicht, welche Abweichungen „schon einmal angesehen“ wurden: Jeder Lauf bewertet sämtliche aktuell in der MDM-Prüfung gelisteten Abweichungen neu. Bereits behobene Fälle sind nicht mehr enthalten, zurückgestellte erscheinen wieder.

IT-Asset-Manager können zudem die Nachverfolgungen anderer Geräteverantwortlicher eingeklappt unter **Other owners’ follow-ups** einsehen – allerdings nur lesend, da jede verantwortliche Person ihre eigenen Fälle bearbeitet.

Die MDM-Abweichungs-Nachverfolgung markiert niemals ein Gerät als verloren und nimmt keinerlei Änderungen auf der MDM-Plattform vor.
