---
title: Wie eine Anforderung umgesetzt wird
metaDescription: Verfolgen Sie Lieferantenbewertung und -einstufung von Anfang bis Ende in Studio – von der Klärung der Geschäftsregeln und HTML-Prototypen bis zu modellübergreifendem Review, Live-Vorschau-Abnahme und Release.
---

Verlässliche, hochwertige Ergebnisse eines Agenten-Teams in Studio entstehen nicht dadurch, dass man alles blind abgibt und hofft, dass die KI schon richtig rät. Entscheidend sind **klare Grenzen zwischen Mensch und KI**:

- **Was KI besonders gut kann**: bestehende Codebasen einlesen, technische Entwürfe ausarbeiten, Frontend- und Backend-Code samt automatisierten Tests schreiben, Prüfungen ausführen, unabhängige modellübergreifende Reviews durchführen und auf konkretes Feedback hin schnell nachbessern.
- **Was Menschen verantworten müssen**: Geschäftsziele und Umfang festlegen, UI-Prototypen und Interaktionsdetails abnehmen, über Ausnahmen bei Geschäftsregeln entscheiden, in der Live-Vorschau aus Sicht echter Fachrollen testen und über den Release-Zeitpunkt entscheiden.

Begleiten Sie Einkaufsleiter Jordan dabei, wie eine Lieferantenverwaltungs-App um **Lieferantenbewertung und -einstufung** erweitert wird – ein praxisnaher Ablauf, der Nacharbeit auf ein Minimum reduziert.

::figure request-lifecycle | Von der Klärung von Regeln und Prototypen bis zur Auslieferung eines Releases bleiben sämtliche Entscheidungen und Ausführungen an derselben Aufgabe gebündelt

## Anforderung klären

Dieser Schritt hat den größten Einfluss auf das Endergebnis. Ein vager Prompt wie „baue eine Lieferantenbewertung mit Freigaben“ zwingt Agenten dazu, fehlende Regeln und Layouts selbst zu erfinden – was bei der Abnahme zu kostspieliger Nacharbeit führt.

Bevor die Entwicklung startet, stimmen Sie drei Punkte mit einem Runner-Agenten in **My Sessions** ab (nach demselben Prinzip wie [Kontinuierliche Entwicklung und Zusammenarbeit](../../manual/agent/workflow.md#align-on-scope-and-prototype-in-html) im NocoBase-Handbuch):

1. **Umfang nach Geschäftskreislauf abgrenzen und Fachfakten statt Implementierungsdetails nennen**: Sie müssen für den Agenten weder Datenbanktabellen noch APIs entwerfen. Klären Sie stattdessen, wer die Funktion nutzt, wie Regeln berechnet werden, wie Randfälle behandelt werden, ob Bestandsdaten betroffen sind und wann die Abnahme als bestanden gilt. Jordan legt fest:
   - **Bewertungsgewichtung**: 40 % Termintreue, 40 % Qualitätsquote und 20 % Preis, abgebildet auf die Stufen A, B und C.
   - **Standardregel für neue Lieferanten**: Neue Lieferanten ohne Bestellhistorie starten in Stufe B und werden nach drei Monaten Zusammenarbeit anhand ihrer Punktzahl neu eingestuft.
   - **Abgrenzung des Umfangs**: Freigabeprüfungen gelten nur für neue Bestellungen bei Lieferanten der Stufe C; historische Bestellungen lösen keine nachträgliche Freigabe aus.
2. **Für UI-Änderungen zuerst einen einseitigen HTML-Prototyp erstellen**: Tabellenspalten, die Platzierung von Stufen-Badges und Filterinteraktionen lassen sich allein über Text kaum sauber abstimmen. Bitten Sie den Agenten um einen einseitigen HTML-Prototyp und öffnen Sie die interaktive **Page preview** direkt in der Studio-Sitzung oder am Aufgabenanhang (siehe [Wissensdatenbank](../project/knowledge-base.md)). So schärfen Sie Informationsdichte und Interaktionen an einer echten Oberfläche, bevor eine einzige Zeile Produktivcode entsteht.
3. **Aufgabenbeschreibung vor dem Start prüfen**: Sobald Regeln, Prototyp und Abnahmeszenarien feststehen, lässt Jordan sie vom Agenten in der Aufgabe **PUR-23, Lieferantenbewertung und -einstufung** strukturieren, prüft die Details und klickt auf **Start**, um die Umsetzung an den Lead-Agenten zu übergeben.

![Der Runner-Agent fasst abgestimmte Regeln und Prototypen vor dem Start in einer Aufgabe zur Prüfung zusammen](https://static-docs.nocobase.com/v3/studio/sessions-active-en-20261225.webp)

Für kleinere, klar umrissene Anforderungen können Sie eine Aufgabe auch direkt über ein Formular anlegen. Siehe [Anforderung erstellen](../use/raise-a-request.md).

## Entwurf und Regelklärung

Berührt eine Änderung Datenmodelle, modulübergreifendes Verhalten oder Berechtigungen, beauftragt der Lead-Agent zunächst einen Agenten mit starkem Architekturverständnis mit einem Umsetzungsplan. Dieser liest die Einkaufsrichtlinie und das Bewertungsschema aus der Wissensdatenbank, um genau zu bestimmen, welche Module anzupassen sind und wie sich die integrierten Freigabefunktionen von NocoBase wiederverwenden lassen, statt blind Code zu schreiben.

![Der Lead-Agent weist den Entwurf einem analysestarken Agenten samt Fachdokumenten und Prüfkriterien zu](https://static-docs.nocobase.com/studio-en-req-dispatch-20261111-normal-2x.webp)

**Die KI stoppt und fragt nach, sobald eine Lücke in den Geschäftsregeln auftaucht**: Beim Entwurf bemerkt der Agent, dass die bestehende Einkaufsrichtlinie lediglich besagt „Bestellungen über 50.000 $ erfordern die Freigabe der Einkaufsleitung“, aber nichts zu kleineren Bestellungen unter 50.000 $ bei Lieferanten der Stufe C regelt. Statt zu raten, setzt der Lead-Agent die Aufgabe auf **Blocked** und zeigt oben in **My Tasks** eine **Needs you**-Karte an.

Jordan antwortet mit einer klaren fachlichen Entscheidung (wenn Sie bei einer Abwägung unsicher sind, bitten Sie den Agenten zunächst um Optionen samt Vor- und Nachteilen):

> Alle Bestellungen bei Lieferanten der Stufe C erfordern unabhängig vom Betrag eine Freigabe. Für alle übrigen Lieferanten gilt weiterhin der Betragsschwellenwert.

![Die Karte „Needs you“ führt die Geschäftsregel auf, die auf eine Bestätigung durch den Verantwortlichen wartet](https://static-docs.nocobase.com/studio-en-req-blocked-20261111-normal-2x.webp)

Sobald Jordan antwortet, nimmt der Lead-Agent die Aufgabe wieder auf und übergibt die Implementierung an einen Ausführungs-Agenten.

## Entwicklung

Der Ausführungs-Agent arbeitet auf einer Runtime in einem isolierten Arbeitsverzeichnis und Aufgaben-Branch. Auf Basis der Daten-, Berechtigungs- und Freigabefunktionen von NocoBase implementiert er die Punkteberechnung, aktualisiert die Lieferantenliste, ergänzt die Bestellfreigabeprüfung, schreibt automatisierte Tests und öffnet einen PR.

![Die Aufgabendetails zeigen den aktiven Ausführungsstatus, Lieferhinweise und den gesamten Zusammenarbeitsverlauf](https://static-docs.nocobase.com/v3/studio/task-detail-en-20261225.webp)

Sobald der PR geöffnet wird, laufen die für das Repository konfigurierten automatisierten Prüfungen. Deckt der erste Testlauf auf, dass „neue Lieferanten eine leere Stufe statt der Standardstufe B erhalten“, schickt der Lead-Agent die Fehlerprotokolle direkt zurück an den Ausführungs-Agenten, bis alle Prüfungen grün sind – ganz ohne manuelle Überwachung im Terminal.

## Review und Abnahme

Sind die automatisierten Prüfungen bestanden, beauftragt der Lead-Agent ein Modell **eines anderen Anbieters** mit einem unabhängigen modellübergreifenden Review des PR. Dabei prüft dieses insbesondere Berechnungsformeln, Risiken einer Rechteausweitung, Randfälle und Testabdeckung, um blinde Flecken einzelner Modelle aufzudecken.

![Der Ausführungs-Agent behebt Fehler aus den Prüfungen, und ein Modell eines anderen Anbieters schließt ein unabhängiges Review ab](https://static-docs.nocobase.com/studio-en-review-thread-20261111-normal-2x.webp)

Haben sowohl die Prüfungen als auch das Review bestanden, wechselt die Aufgabe in den Status **In Review** – begleitet von einem Lieferbericht, der fachliche Änderungen, Prüfergebnisse und etwaige nicht verifizierte Punkte zusammenfasst.

![Der Lieferbericht fasst fachliche Änderungen und Prüfergebnisse zusammen, sodass der Verantwortliche mergen oder nachbessern lassen kann](https://static-docs.nocobase.com/studio-en-req-accept-20261111-normal-2x.webp)

**Bestandene automatisierte Tests garantieren noch kein fachlich korrektes Verhalten – prüfen Sie das Ergebnis immer selbst in der Live-Vorschau**:

1. **Kernabläufe in der PR-Vorschau testen**: Öffnen Sie die Live-PR-Vorschau direkt auf der Aufgabenseite und prüfen Sie, ob die Oberfläche dem freigegebenen HTML-Prototyp entspricht (siehe [PR-Vorschauen](../configure/pr-previews.md)).
2. **In echte Fachrollen wechseln und Berechtigungen prüfen**: Klicken Sie sich nicht einfach als Administrator durch und mergen dann sofort. Jordan meldet sich als regulärer Einkäufer an, erstellt eine Testbestellung über 10.000 $ bei einem Lieferanten der Stufe C (und prüft, ob sie an die Einkaufsleitung zur Freigabe geht) sowie eine Bestellung über 10.000 $ bei einem Lieferanten der Stufe A (und prüft, ob sie direkt durchgeht), und kontrolliert anschließend, ob eingeschränkte Rollen Bewertungsfelder einsehen oder bearbeiten können.
3. **Mit konkreten Fakten zurückweisen**: Verhält sich etwas unerwartet, klicken Sie auf **Send back** und nennen vier Angaben – **welches Konto Sie genutzt haben, welche Schritte Sie ausgeführt haben, was Sie tatsächlich gesehen haben und was Sie erwartet haben**. Vermeiden Sie vage Hinweise wie „das stimmt nicht“; faktisches Feedback ermöglicht es dem Agenten meist, den Fehler in einem einzigen Durchgang zu beheben.

![Die PR-Vorschaukarte zeigt Build-Status, Vorschaulink und Anmeldedaten](https://static-docs.nocobase.com/studio-en-req-preview-20261111-normal-2x.webp)

Wenn alles passt, klickt Jordan auf **Merge**. Der PR wird in den Hauptbranch zusammengeführt und die Aufgabe wechselt automatisch auf **Done**. Details finden Sie unter [Abnehmen und mergen](../use/accept.md) sowie [Fortschritt verfolgen](../use/follow-progress.md).

## Release und Wissenssicherung

Nach dem Merge deployt die Repository-CI die neuesten Änderungen in die Testumgebung. Unter **Releases** prüft die Projektleitung die ausstehenden Aufgaben und nimmt diese Änderung in **v1.4.0** auf. Sobald das Team **v1.4.0** auf dem eigenen Produktivserver bereitstellt und die Produktivversion in Studio dokumentiert, ist die Anforderung nachvollziehbar als live erfasst. Siehe [Releases](../release/overview.md).

![Releases verknüpft die Testumgebung, v1.4.0 und den Eintrag der Produktivversion](https://static-docs.nocobase.com/studio-en-supplier-releases-20261111-normal-2x.webp)

Parallel werden die bestätigte Regel („alle Bestellungen bei Lieferanten der Stufe C erfordern unabhängig vom Betrag eine Freigabe“) sowie die Quelle der Bewertungsgewichtungen im [Projektgedächtnis](../project/project-memory.md) abgelegt und mit dem PR gemergt, während langfristige Richtlinien und Referenzdokumente in der [Wissensdatenbank](../project/knowledge-base.md) gepflegt werden. Wenn künftig jemand anfordert „Zahlungsziele nach Lieferantenstufe anpassen“, wendet das Agenten-Team diese Regeln automatisch wieder an – selbst wenn sich die verantwortliche Person oder das zugrunde liegende Modell ändert.

![Das Projektgedächtnis speichert die Freigaberegel für Stufe C und die Quelle der Bewertungsgewichtungen](https://static-docs.nocobase.com/studio-en-supplier-memory-20261111-normal-2x.webp)
