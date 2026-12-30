---
title: "Form capture"
description: "Der Agent Form capture überträgt eingefügten Text in das Formular für einen neuen Lead oder Deal und ergänzt eine neue Firma allein anhand ihres Namens aus dem Web."
---

Der Agent **Form capture** hilft Ihnen beim Ausfüllen des Formulars, wenn Sie einen Lead, einen Deal oder eine Firma anlegen: Er strukturiert eine eingefügte E-Mail, ein Chat-Protokoll oder Notizen direkt in das Lead- oder Deal-Formular oder recherchiert anhand des bloßen Firmennamens öffentliche Informationen im Web und füllt damit das Firmenformular aus. Er füllt lediglich das Formular aus. Sie prüfen die Angaben und speichern – er speichert niemals selbst etwas.

<span id="when-to-use-it"></span>
## Wann er zum Einsatz kommt

Der Agent **Form capture** hat keine Auslöser und läuft niemals von selbst. Solange er aktiviert ist, öffnen sich **New lead**, **New opportunity** und **New company** im Modus **Organise with AI**; wechseln Sie zu **Fill in a form**, um das Formular manuell auszufüllen.

Auf seiner Seite listet **Forms** diese drei Formulare jeweils mit eigenem Schalter auf. Ist ein Formular deaktiviert, öffnet sich beim Anlegen direkt das reguläre Formular ohne **Organise with AI**; sind alle drei deaktiviert, zeigt die Karte **Off** an. Standardmäßig können nur Administratoren diese Schalter ändern. Ist kein Modell konfiguriert, öffnet sich beim Anlegen ebenfalls direkt das Formular.

Da der Agent keine Vorschläge erstellt, besitzt er weder einen Laufverlauf noch eine Annahmequote.

<span id="new-lead"></span>
## Neuer Lead

Fügen Sie eine E-Mail, ein Chat-Protokoll oder Notizen von einer Messe oder einem Telefonat in **Text to organise** ein, und der Agent **Form capture** füllt das Formular aus. Nichts wird gespeichert, bevor Sie die Angaben prüfen und den Datensatz anlegen.

Für jede Anfrage legt er genau einen Lead an. Mehrere Personen derselben Firma, die sich zum selben Bedarf melden, werden zu einem einzigen Lead zusammengefasst: Die federführende Person wird als Kontakt des Leads eingetragen, die übrigen Personen samt den zugehörigen Angaben aus dem Text landen in **Original message** des Leads. Personen aus unterschiedlichen Firmen oder voneinander unabhängige Anfragen derselben Firma werden zu getrennten Leads. Mitarbeitende Ihrer eigenen Firma werden niemals als Leads angelegt.

![Organise with AI wandelt Messenotizen zu zwei Personen in einen Lead um, mit dem Originaltext neben dem Formular](https://static-docs.nocobase.com/v3/apps/crm/lead-capture.png)

Bei der Prüfung:

- Mit **Check** markierte Felder enthalten Werte, die im Text nicht ausdrücklich standen, etwa eine aus der Mitarbeitendenzahl geschätzte Unternehmensgröße. Leere Felder kamen im Text nicht vor.
- **Set for all** legt verantwortliche Person und Quelle für alle Leads gleichzeitig fest.
- **Possibly already in the CRM** listet Datensätze auf, die möglicherweise Duplikate sind, gekennzeichnet mit **(same person)** oder **(same company)**. Mit **Merge into it…** fügen Sie den eingefügten Text dem bestehenden Lead hinzu, statt einen neuen anzulegen; siehe [Doppelte Leads und Zusammenführen](leads.md#duplicate-leads-and-merging).
- Sie können **Your text** bearbeiten und **Organise again** ausführen oder einen Änderungswunsch unter **Tell AI what to change** eingeben, etwa „Quelle bei beiden auf Kundenempfehlung setzen“. Die KI ändert nur das, was Sie nennen, und behält Ihre eigenen Anpassungen bei.

Die Werte werden in der Sprache des eingefügten Texts eingetragen. Der eingefügte Text selbst wird nicht gespeichert. Nur die angehakten Leads werden erstellt; ist **Run Lead follow-up once created** aktiviert, prüft der Agent [Lead follow-up](lead-follow-up.md) jeden neuen Lead sofort im Anschluss.

## Neuer Deal

Fügen Sie einen Text ein – zum Beispiel die E-Mail eines Kunden zu einer Erweiterung, einer Verlängerung oder einer Ausschreibung –, und der Agent **Form capture** füllt den Deal aus: Name, Firma, Phase, Betrag und Währung, Abschlussdatum, Quelle, Geschäftsart und Beschreibung sowie die beteiligten Personen auf Kundenseite mit ihren Rollen.

- Die Firma wird mit einer bestehenden Firma abgeglichen, die Personen mit den Kontakten dieser Firma. Nicht gefundene Personen werden mit **New** markiert und zusammen mit dem Deal als Kontakte angelegt.
- Hat die Firma bereits offene Deals, weist die Prüfung darauf hin, damit derselbe Deal nicht doppelt angelegt wird.
- Die Phase wird anhand der Belege im Text eingeschätzt und fällt im Zweifel konservativ zugunsten der früheren Phase aus.
- Ein Betrag mit Einheit, wie „500k“, wird als vollständige Zahl eingetragen.

Bei Bedarf geben Sie Änderungen unter **Tell AI what to change** ein.

<span id="new-company"></span>
## Neue Firma

Wenn Sie eine Firma anlegen, geben Sie den **Company name** ein und ergänzen unter **What you know (optional)** bekannte Eckdaten wie Stadt oder Website. Der Agent **Form capture** durchsucht das Web (dies dauert etwa eine halbe Minute) und füllt das Firmenformular aus: offizieller Name, Website, LinkedIn-Seite, Branche, Mitarbeitendenzahl, Jahresumsatz, Standort und eine kurze Beschreibung.

- **Sources** listet die gelesenen Webseiten auf. Werte direkt von diesen Seiten werden nicht zur Prüfung markiert, abgeleitete Werte hingegen schon.
- **Already in the CRM** zeigt bereits vorhandene Firmen mit demselben Namen an.
- **Search again** startet die Suche erneut.

Die Websuche nutzt das Modell des Agenten **Form capture**; welche Modelle im Web suchen können, erfahren Sie unter [Websuche](agents.md#web-search).

## Strukturierung anpassen

Wählen Sie Modell, Skills und Anweisungen unter **Settings** auf der Seite von **Form capture**; siehe [Modelle, Skills und Anweisungen](agents.md#models-skills-and-instructions). Der Standard-Skill ist `form-capture`, der genau regelt, wie das Formular aus dem Text ausgefüllt wird – einschließlich der Frage, wann ein Feld mit **Check** markiert wird. Siehe [Skills](agents.md#skills).
