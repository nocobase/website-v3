---
title: Zuerst ein System-Design-Dokument schreiben
metaDescription: Stimmen Sie den Entwurf für ITAM mit dem Agenten ab, legen Sie das Design-Dokument im Repository ab und formulieren Sie jede weitere Anforderung fachlich – wer sie nutzt, was zu tun ist und welche Regeln gelten.
---

Bitten Sie den Agenten nicht darum, das gesamte System in einem einzigen Satz zu generieren. „Baue ein IT-Asset-Management-System“ lässt Dutzende fachliche Fragen offen, sodass der Agent für Sie raten müsste. Stimmen Sie den Entwurf zuerst mit dem Agenten ab, halten Sie ihn als Dokument im Repository fest und beziehen Sie jede spätere Anforderung darauf.

## 1. Den Entwurf mit dem Agenten durchsprechen

Starten Sie eine neue Sitzung im Verzeichnis `itam-lite`:

```prompt
Ich möchte ein schlankes IT-Asset-Management-System aufbauen. Schreibe noch keinen Code; lass uns zuerst gemeinsam den Entwurf erarbeiten.
Drei Rollen: Mitarbeiter beantragen Geräte, Asset-Manager genehmigen die Anträge, und der IT-Support gibt die Geräte aus und pflegt sie im Verzeichnis.
Stelle mir alle Fragen, die ich entscheiden muss, gebündelt nach Themen und jeweils mit deiner Empfehlung.
```

Der Agent fragt Themenblock für Themenblock nach. In diesem Tutorial wurden folgende Entscheidungen getroffen:

| Frage des Agenten | Entscheidung |
| --- | --- |
| Welche Felder hat ein Gerät? Sind Inventarnummern und Seriennummern eindeutig? | Inventarnummer ist Pflicht und eindeutig; Seriennummer ist optional |
| Welche Anträge erfordern eine Freigabe? | Laptops und Mobiltelefone erfordern eine Freigabe; ebenso jeder Antrag einer Person, die bereits 2 Geräte in Verwendung hat. Administratoren können beides anpassen |
| Wer genehmigt und wer gibt aus? | Jeder Asset-Manager kann genehmigen, jedoch nicht seine eigenen Anträge; der IT-Support wählt zur Ausgabe ein Gerät aus dem Bestand |
| Was dürfen Mitarbeiter sehen? | Nur ihre eigenen Anträge und die ihnen zugewiesenen Geräte |
| Was liegt außerhalb des Umfangs dieser Version? | Einkauf, Reparaturen, Inventuren, Ausmusterung, Rückgaben, mehrstufige Freigaben sowie Import und Export |
| Gibt es ein Unternehmens-Designsystem? | Nein, die in NocoBase 3 integrierten Designkonventionen verwenden |

Wenn Ihr Unternehmen ein eigenes Designsystem hat (Farben, Schriftarten, Komponentenregeln), legen Sie die entsprechenden Dateien im Repository ab und weisen Sie den Agenten bereits in diesem Schritt darauf hin.

## 2. Den Entwurf schriftlich festhalten

```prompt
Schreibe den abgestimmten Entwurf in docs/design.md: Rollen, Daten, Workflows, Seiten, Berechtigungen sowie einen schrittweisen Umsetzungsplan mit Abnahmekriterien für jeden Schritt.
Trage das Dokument in AGENTS.md ein: vor jeder fachlichen Änderung lesen; wenn eine Anforderung den Entwurf ändert, zuerst das Dokument aktualisieren und dann den Code anpassen.
```

Das vom Agenten verfasste Dokument ist [docs/design.md](https://github.com/nocobase/docs-examples-v3/blob/main/apps/itam-lite/docs/design.md) im Beispiel-Repository. Sein letzter Abschnitt gliedert die Entwicklung in drei Schritte – genau die nächsten drei Seiten dieses Tutorials:

| Schritt | Lieferumfang | Fertig, wenn |
| --- | --- | --- |
| 1 Geräteverzeichnis | Gerätetabelle, APIs und Seiten | Geräte lassen sich anlegen, bearbeiten und durchsuchen; eine doppelte Inventarnummer wird direkt am Eingabefeld gemeldet; die Daten sind nach einem Neuladen weiterhin vorhanden |
| 2 Anträge und Freigabe | Anträge, Workflow, Benachrichtigungen, Workflow-Verwaltung | Ein Laptop-Antrag wird genehmigt und anschließend vom IT-Support ausgegeben, und das Gerät steht im Verzeichnis auf „In Verwendung“; ein Monitor-Antrag geht direkt auf „Bereit zur Ausgabe“; die Beteiligten erhalten In-App-Nachrichten |
| 3 Rollen und Berechtigungen | Drei Rollen und ihre Datenbereiche | Nach Anmeldung mit jedem der drei Konten entsprechen Sichtbarkeit und Aktionen der Berechtigungsmatrix; API-Aufrufe außerhalb der Rollenrechte werden abgelehnt |

Lesen Sie das Dokument sorgfältig durch und lassen Sie Unstimmigkeiten direkt vom Agenten korrigieren.

Für ein noch stärker strukturiertes Vorgehen können Sie [OpenSpec](https://github.com/Fission-AI/OpenSpec) (jede Änderung als Vorschlag, Entwurf und Aufgabenliste) oder [superpowers](https://github.com/obra/superpowers) (Brainstorming, Planung, anschließend Umsetzung) einsetzen.

## 3. Drei Punkte in jeder späteren Anforderung abdecken

Das Design-Dokument beschreibt das gesamte System. Jede einzelne Anforderung deckt drei Punkte in Fachsprache ab:

- Wer sie nutzt.
- Was geschehen soll.
- Die Regeln: Wer was darf und welche Daten nicht angetastet werden dürfen.

Dieselbe Anforderung auf zwei Arten formuliert:

```prompt
Geräte sollen zurückgegeben werden können.
```

```prompt
Ergänze im Geräteverzeichnis die Aktion „Zurückgeben“.
Der IT-Support klickt bei einem Gerät mit Status „In Verwendung“ auf „Zurückgeben“ und gibt den Rückgabestandort an; das Gerät wechselt auf „Auf Lager“ und der zugewiesene Benutzer wird entfernt.
Nur IT-Support und Asset-Manager dürfen Geräte zurückgeben, keine Mitarbeiter. Geräte mit Status „Auf Lager“, „In Reparatur“ oder „Ausgemustert“ dürfen nicht zurückgegeben werden.
```

Bei der ersten Formulierung muss der Agent raten, wer Geräte zurückgeben darf und wie sich der Status ändert. Bei der zweiten setzt der Agent die Vorgaben ohne Spekulation um, und der Plan wird deutlich klarer.

Lassen Sie sich bei größeren Anforderungen zuerst einen Plan vorschlagen und starten Sie erst nach Ihrer Bestätigung:

```prompt
Ändere noch keinen Code. Liste zuerst auf, welche Teile diese Änderung betrifft, welche Fragen ich entscheiden muss und wie du das Ergebnis verifizieren willst.
```

Weitere Hinweise zum Formulieren von Anforderungen und zur Abnahme finden Sie unter [Ihre Anwendung weiterentwickeln](../getting-started/develop-your-first-app.md#refine-and-continue-developing).

**Fertig, wenn**: das Repository `docs/design.md` enthält, das Dokument im Verzeichnis in `AGENTS.md` eingetragen ist und mit einem schrittweisen Umsetzungsplan samt Abnahmekriterien pro Schritt endet.
