---
title: "Aussonderungen"
description: "Beantragen Sie in NocoITAM die Aussonderung eines oder mehrerer Geräte, führen Sie sie nach der Freigabe durch und dokumentieren Sie Empfänger, Erlöse, Kosten sowie die Datenlöschung."
---

Eine Aussonderung entfernt Geräte nach erfolgter Freigabe aus dem aktiven Inventar – durch Verschrottung, Verkauf, Spende, Rückgabe an den Leasinggeber oder Ausbuchung bei Verlust. Aussonderungen betreffen ausschließlich Geräte; im Gerät verbaute Komponenten und zugewiesene Softwarelizenzplätze werden bei Freigabe der Aussonderung automatisch zurückgebucht bzw. eingezogen. Die Liste **Disposals** wird standardmäßig als Board mit einer Spalte pro Status angezeigt: Draft, Pending approval, Approved, Rejected und Executed.

**Aussonderung anlegen.** Wählen Sie auf einer Geräteseite **Request disposal**, um genau dieses Gerät auszusondern; möchten Sie mehrere Geräte gemeinsam aussondern, wählen Sie in der Liste **Disposals** den Punkt **New disposal request** und fügen die Geräte hinzu. Endet eine [Reparatur](repairs.md) mit dem Entschluss, nicht zu reparieren, gelangen Sie ebenfalls direkt von dort zur Aussonderung.

| Feld | Inhalt |
| --- | --- |
| **Owner** | Die für die Nachverfolgung zuständige Person aus der IT, standardmäßig der Ersteller |
| **Reason** | End of life, Damaged beyond repair, Uneconomical to repair, Insufficient performance, Lost, Lease ended, Other |
| **Devices to dispose of** | Die auszusondernden Geräte (mindestens eines) |
| **Method** | Scrap, Sale, Donation, Return to lessor, Loss write-off, Other |
| **Recipient** | Wählen Sie einen Lieferanten aus oder geben Sie den Namen eines anderen Empfängers an |
| **Data wipe** | Wiped, Not wiped oder Not required; bei „Wiped“ zusätzlich die Methode: Format, Secure erase oder Physical destruction |

Über **Disposal diagnosis** bereitet Asset Steward Ihre Beschreibung strukturiert auf, füllt Grund, Methode und Datenlöschung aus und weist auf Geräte hin, die noch nicht ausgesondert werden sollten – etwa solche mit laufender Garantie, hohem Buchwert oder Leasingvertrag. Wird ein Gerät noch von Intune oder Jamf verwaltet, erinnert das Formular daran, es zuerst im MDM aus der Ferne zu löschen oder zu sperren.

**Freigabe.** Sie können eine Aussonderung als Entwurf speichern oder direkt einen Freigeber wählen und **Submit for approval** klicken. Der Freigabeprozess funktioniert genauso wie bei Bestellungen: Sie bestimmen einen Freigeber, der [Approval assistant](approval-review.md) bereitet eine Empfehlung samt Kommentar vor, und der Freigeber wählt **Approve** oder **Reject** (bei Ablehnung ist ein Kommentar Pflicht); siehe [Freigabe für Bestellungen](purchases.md#approval). Eine zur Freigabe eingereichte Aussonderung muss vor Änderungen über **Withdraw** zurückgezogen werden und wechselt zurück in den Entwurfsstatus; eine abgelehnte Aussonderung lässt sich überarbeiten und mit **Resubmit for approval** erneut einreichen.

Nach der Freigabe erhalten die aufgeführten Geräte den Status **Pending disposal** und können nicht mehr zugewiesen werden; verbaute Komponenten und zugewiesene Lizenzplätze werden automatisch zurückgebucht bzw. eingezogen. Ab diesem Zeitpunkt lassen sich nur noch Empfänger und Angaben zur Datenlöschung ändern.

**Aussonderung durchführen.** Sobald die Geräte tatsächlich übergeben wurden, wählen Sie **Execute disposal** und tragen Aussonderungsdatum, Erlöse, Kosten, die ausführende Person (standardmäßig Sie selbst) sowie den endgültigen Umgang mit den Daten ein. Sie können das Recyclingzertifikat oder den Nachweis über die Datenvernichtung hochladen – die KI übernimmt Empfänger, Datum, Beträge und Löschmethode und gleicht die Seriennummern auf dem Zertifikat mit den Geräten in der Aussonderung ab. Nach der Durchführung wechseln die Geräte auf **Disposed** und bleiben dauerhaft schreibgeschützt.

Durchgeführt wird die Aussonderung vom Einreicher oder vom Freigeber. Aussonderungen, die auf Freigabe oder Durchführung warten, erscheinen in den Spalten **To approve** und **Disposing** auf der [Workbench](workbench-and-reports.md#workbench).
