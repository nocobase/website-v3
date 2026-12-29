---
title: Methoden und Erfahrung festhalten
metaDescription: Hinterlegen Sie die Richtlinien zum Asset-Management in der Wissensdatenbank, formulieren Sie die ITAM-Checkliste als Skill und werfen Sie einen Blick auf das von Agenten gepflegte Projektgedächtnis – damit Fachwissen und Arbeitsweisen jeden Wechsel von Personen oder Agenten überdauern.
deprecated: true
---

Die Regeln, die Xu Ning (der Fachkollege) festgelegt hat – etwa die Ausmusterungsfristen oder dass Abweichungen aus Inventuren von einem Menschen bestätigt werden müssen –, sind derzeit über Sitzungen und Kommentare zweier Issues verstreut. Studio bewahrt solches Wissen an drei Orten auf:

| | Was dort abgelegt wird | Wer es schreibt |
| --- | --- | --- |
| Wissensdatenbank | Wie das Geschäft funktioniert: Richtlinien, Regeln, zentrale Entscheidungen | Menschen |
| Skills | Wie gearbeitet wird: Entwicklungsstandards, Checklisten | Menschen |
| Projektgedächtnis | Vorgehensweisen, bei denen Agenten korrigiert wurden, und erkannte Fallstricke | Agenten |

## 1. Richtlinien zum Asset-Management in die Wissensdatenbank aufnehmen

Öffnen Sie **Development › Knowledge**, wählen Sie den Projektbereich `itam-lite`, legen Sie einen Ordner namens „Asset-Management-Richtlinien“ an und laden Sie Ihre bestehenden Richtliniendateien hoch oder erstellen Sie einen Artikel:

```markdown
# Regeln für Geräteanträge, Ausmusterung und Inventur

## Standardausstattung
- Neue Mitarbeiter erhalten einen Laptop und einen Monitor.
- Anträge über die Standardausstattung hinaus erfordern eine Begründung der Abteilungsleitung im Geräteantrag und werden vom Asset-Manager genehmigt.

## Ausmusterungsregeln
- Laptops können nach 4 Jahren und Monitore nach 5 Jahren ausgemustert werden. Davor muss der Schaden beschrieben und mit Fotos belegt werden.
- Ein Gerät, das sich noch bei einem Mitarbeiter befindet, kann nicht direkt ausgemustert werden. Es muss zuerst zurückgegeben werden.
- Ausgemusterte Geräte sind im Verzeichnis standardmäßig ausgeblendet und lassen sich über den Statusfilter anzeigen. Für Audits muss nachvollziehbar sein, wer den Antrag gestellt hat, wer ihn genehmigt hat und warum.

## Inventurplan
- Einmal pro Quartal findet eine Inventur in Teilbereichen nach Standort statt, und jeden Dezember eine Vollinventur.
- Bei einer Inventur festgestellte Abweichungen aktualisieren das Verzeichnis nicht automatisch. Der Asset-Manager bestätigt jede Abweichung einzeln vor der Übernahme.
```

Halten Sie nur Regeln und Entscheidungen fest, die sich nicht direkt aus dem Quellcode ablesen lassen. Damit Xu Ning die Richtlinien selbst pflegen kann, erteilen Sie Xu Ning für diesen Ordner die Berechtigung **Edit**. Details zu Bereichen, Berechtigungen und dem Lesezugriff von Agenten finden Sie unter [Wissensdatenbank](../studio/project/knowledge-base.md).

![Die Wissensdatenbank: Bereiche und Ordner links, Dokumente rechts](https://static-docs.nocobase.com/20261028205037978.png)

**Fertig, wenn**: der Agent auf die Frage „Nach wie vielen Jahren kann ein Laptop ausgemustert werden?“ in einer Sitzung mit 4 Jahren antwortet und angibt, dass er diesen Artikel zitiert.

## 2. Einen Skill schreiben: die ITAM-Checkliste

Bei jeder Abnahme melden Sie sich mit verschiedenen Rollen an, um Berechtigungen zu prüfen und sicherzustellen, dass Änderungen am Verzeichnis nachvollziehbar bleiben. Formulieren Sie diese Prüfung als Skill, sodass sowohl entwickelnde als auch prüfende Agenten systematisch dagegen testen.

Lassen Sie Ihren lokalen Coding-Agenten zunächst einen Entwurf erstellen:

```prompt
Lies den Quellcode von itam-lite sowie die Lieferberichte der Issues zur Geräteinventur und Geräteausmusterung und entwirf einen Skill namens itam-checklist: die Berechtigungs- und Audit-Trail-Anforderungen, gegen die jede Änderung an diesem System geprüft werden muss. Nimm nur Konventionen auf, die spezifisch für dieses Projekt gelten.
```

Das Ergebnis sieht etwa folgendermaßen aus:

```markdown
---
name: itam-checklist
description: Beim Entwickeln, Selbsttesten oder Prüfen jeder Änderung in itam-lite lesen, die Geräte, Geräteanträge, Ausmusterungen oder Inventuren betrifft. Listet die Berechtigungs- und Audit-Trail-Anforderungen auf, gegen die dieses System geprüft werden muss.
---

# ITAM-Checkliste

## Alle drei Rollen prüfen
- Mitarbeiter: sieht ausschließlich die ihm zugewiesenen Geräte und hat keinen Zugriff auf Inventuren oder Ausmusterungen.
- IT-Support: bearbeitet Geräteanträge, trägt Prüfergebnisse bei Inventuren ein und stellt Ausmusterungsanträge, darf aber nichts genehmigen.
- Asset-Manager: genehmigt Geräteanträge und Ausmusterungen, startet und beendet Inventuren und bestätigt Inventurabweichungen.
- Melde dich für jedes Abnahmeszenario mit mindestens zwei der betroffenen Rollen an und hänge Screenshots an den Lieferbericht an.

## Änderungen am Verzeichnis müssen nachvollziehbar bleiben
- Wenn sich Status, Standort oder zugewiesene Person eines Geräts ändert, muss nachvollziehbar sein, wer die Änderung vorgenommen hat, wann sie erfolgte und welcher Antrag sie ausgelöst hat.
- Gerätedatensätze dürfen niemals direkt gelöscht werden. Beim Ausmustern ändert sich der Status, der Datensatz bleibt erhalten.

## Die Wissensdatenbank legt die Geschäftsregeln fest
- Standardausstattung, Ausmusterungsfristen und Inventurplan richten sich nach dem Dokument „Regeln für Geräteanträge, Ausmusterung und Inventur“ in der Wissensdatenbank. Nicht schätzen und nicht fest im Code hinterlegen.
```

Sobald der Inhalt passt, lassen Sie den Agenten den Skill in Studio eintragen:

```prompt
Verwende nb-studio, um itam-checklist als Studio-Skill anzulegen und ihn dem Projekt itam-lite zuzuweisen.
```

Anschließend erscheint er unter **Agent management › Skills** und wird in den Einstellungen von `itam-lite` unter **Project settings › Default skills** aufgeführt.

![Die Skill-Liste: integrierte Skills und eigene Team-Skills](https://static-docs.nocobase.com/20261028210018195.png)

Skills lassen sich auf drei Ebenen zuweisen: global, pro Projekt und pro Repository. Siehe [Skills](../studio/project/skills.md).

![Globale Zuweisung und automatische Zuweisung an neue Projekte in den Skill-Details](https://static-docs.nocobase.com/20261028210517252.png)

![Standard-Skills in den Projekteinstellungen](https://static-docs.nocobase.com/20261029152525192.png)

![Standard-Skills lassen sich auch auf ein einzelnes Repository beschränken](https://static-docs.nocobase.com/20261029152621517.png)

**Fertig, wenn**: beim nächsten Issue mit Gerätebezug der prüfende Agent Rollenberechtigungen und Audit-Trails gegen die Checkliste verifiziert und der Lieferbericht Screenshots aus Sicht mehrerer Rollen enthält.

## 3. Das Projektgedächtnis ansehen

Das Projektgedächtnis pflegen Agenten selbstständig. Es liegt im Repository unter `.nb-studio/memory/`, wird zusammen mit dem PR committet und geprüft, und Claude wie Codex lesen dieselbe Kopie. Einsehen können Sie es unter **Development › Project memory**, zum Beispiel:

| Typ | Beispiel |
| --- | --- |
| Feedback | Inventurabweichungen aktualisieren das Verzeichnis nicht automatisch; die Aktualisierung erfolgt erst nach Bestätigung durch den Asset-Manager |
| Project | Das Ausmustern eines Geräts ändert dessen Status, statt den Datensatz zu löschen, weil Audits die Historie benötigen |
| Reference | Ausmusterungsfristen und Inventurplan richten sich nach „Regeln für Geräteanträge, Ausmusterung und Inventur“ in der Wissensdatenbank |

![Projektgedächtnis: Ansicht nach Projekt und Repository, filterbar nach Typ](https://static-docs.nocobase.com/20261028205613068.png)

Wenn sich Agenten eine Regel merken sollen, weisen Sie den Agenten direkt im Issue darauf hin. Siehe [Projektgedächtnis](../studio/project/project-memory.md).

**Fertig, wenn**: die Richtlinien zum Asset-Management in der Wissensdatenbank stehen und `itam-checklist` dem Projekt `itam-lite` zugewiesen ist.
