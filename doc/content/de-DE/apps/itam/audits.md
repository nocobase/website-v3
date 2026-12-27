---
title: "Inventuren"
description: "Erstellen Sie Inventuraufgaben in NocoITAM nach Standort, Abteilung oder Kategorie, prüfen Sie Geräte einzeln und klären Sie anschließend jede Abweichung sowie nicht gefundene oder nicht erfasste Geräte."
---

Eine Inventuraufgabe prüft, ob die im Inventar geführten Geräte mit dem tatsächlichen Bestand vor Ort übereinstimmen. Inventuren beziehen sich ausschließlich auf Geräte; Mengenabweichungen bei Zubehör, Verbrauchsmaterial und Komponenten werden über [Adjust quantity](stock.md#stock-and-locations) am jeweiligen Bestandsdatensatz korrigiert. Die Liste **Audits** wird standardmäßig als Board mit einer Spalte pro Status angezeigt: Not started, In progress, To handle, Completed und Cancelled.

**Inventuraufgabe anlegen.** Wählen Sie in der Liste **Audits** den Punkt **New audit task**, geben Sie Name, Verantwortlichen (**Owner**), Ausführende (mindestens eine Person) und das geplante Datum ein und legen Sie den **Scope** fest: Filtern Sie nach Standort, Abteilung, Kategorie oder einzelnen Geräten – mindestens eine Bedingung ist erforderlich. Der Dialog zeigt unmittelbar an, wie viele Geräte im Umfang enthalten sind. Der **Owner** trägt die Gesamtverantwortung (standardmäßig der Ersteller), während die Ausführenden die eigentliche Zählung vor Ort durchführen.

**Inventur starten.** Mit dem Start erzeugt das System die Prüfpunkte aus dem aktuellen Bestand im festgelegten Umfang; danach lässt sich der Umfang nicht mehr ändern. Die Ausführenden werden im [Posteingang](inbox.md#inbox) benachrichtigt, und die Aufgabe erscheint in der Spalte **Auditing** auf ihrer [Workbench](workbench-and-reports.md#workbench) sowie auf der des **Owner**.

**Zählen.** Prüfen Sie unter **Audit items** die Geräte einzeln – suchen Sie sie nach Nummer, Name oder Seriennummer – und wählen Sie jeweils das Ergebnis aus:

| Ergebnis | Wann Sie es auswählen |
| --- | --- |
| **Matched** | Das Gerät ist vorhanden, und Standort, Zuweisung sowie Status stimmen mit dem Inventar überein |
| **Difference** | Das Gerät ist vorhanden, aber Standort, Zuweisung oder Status weichen vom Inventar ab. Erfassen Sie den tatsächlichen Befund; mindestens ein Wert muss vom Inventar abweichen |
| **Not found** | Das Gerät wurde vor Ort nicht aufgefunden |

Stoßen Sie vor Ort auf ein Gerät, das noch nicht im Inventar steht, erfassen Sie es über **Add unregistered device**. Der Zählfortschritt wird oberhalb der Prüfpunkte angezeigt, und Sie können nach gezählt, ungezählt sowie nach jedem einzelnen Ergebnis filtern.

**Inventur abschließen.** Die Aktion **Finish count** erscheint erst, wenn jedes Gerät gezählt wurde. Gibt es keine Abweichungen, wird die Aufgabe sofort abgeschlossen; liegen Abweichungen vor, wechselt sie in den Status „To handle“, und Sie klären jeden Fall einzeln:

| Abweichung | Klärung |
| --- | --- |
| **Difference** | **Update to what was counted**: schreibt den festgestellten Standort, die Zuweisung und den Status in den Gerätedatensatz zurück |
| **Not found** | **Mark lost**: markiert das Gerät als verloren; wird es später gefunden, lässt es sich wiederherstellen |
| **Unregistered** | **Register**: legt einen neuen Gerätedatensatz an |

Bei jedem Punkt können Sie stattdessen auch **Leave as is** wählen. Bei zahlreichen Abweichungen hilft **Explain the differences**: Asset Steward gruppiert die Fälle nach ihrer wahrscheinlichsten Ursache (Arbeitsplatz gewechselt, falscher Nutzer hinterlegt, in Reparatur, von ausscheidenden Mitarbeitenden nicht zurückgegeben, tatsächlich verloren usw.) und schlägt für jeden Fall das passende Vorgehen vor. Sobald alle Punkte geklärt sind, gilt die Aufgabe als abgeschlossen, und an jedem gezählten Gerät wird der Zeitpunkt dieser Inventur vermerkt.

Geräte, die seit einer bestimmten Anzahl von Tagen nicht mehr geprüft wurden, erscheinen unter **Needs attention** im Hinweis „Devices not audited for N days“; die Anzahl der Tage wird in den [Erinnerungsschwellenwerten](settings.md#reminder-thresholds) festgelegt. Abdeckungsgrad und Abweichungen jeder Inventur finden Sie unter **Audit results** in den [Berichten](workbench-and-reports.md#reports).
