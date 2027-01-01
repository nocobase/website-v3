---
title: Mit Agenten arbeiten
description: "Lokale Coding-Agenten und Online-Agenten zum Erstellen, Ändern und Testen von NocoBase-3-Freigaben einsetzen und Grenzen bei der Unterstützung offener Aufgaben verstehen."
---

In NocoBase 3 empfehlen wir, Freigaben zuerst mit einem **Agenten** zu entwerfen und zu orchestrieren. In der Community-Edition arbeitet ein lokaler Agent im Anwendungs-Repository; Pro ergänzt den [Ablauf-Designer](config.md) für visuelle Prüfungen und gezielte Feinanpassungen.

Die Orchestrierung von Freigaben mit einem Agenten bietet vier zentrale Vorteile:

- **Versteht Geschäftssemantik direkt**: Beschreiben Sie Rollen, mehrstufige Bedingungsverzweigungen und Feldberechtigungen in natürlicher Sprache, um den gesamten Ablauf zu erzeugen, ohne jeden Knoten einzeln zu konfigurieren. Nicht genannte Details werden nach gängiger Praxis ergänzt, und Unklarheiten werden vor der Umsetzung geklärt.
- **Erzeugt und führt automatisierte Tests aus**: Jede Geschäftsregel wird in einen automatisierten Testfall übersetzt und ausgeführt. So werden Verzweigungsgrenzen und Berechtigungen vor der Freigabe überprüft, ohne bestehende Regeln zu gefährden.
- **Unterstützt Erweiterungen auf Code-Ebene und eigene Frontends**: Über vorgefertigte Formulare und Knoten hinaus können Agenten [Ereignisse](../../../develop/app/approvals/hooks.md) (Community unterstützt grundlegende Ereignisse; Pro ergänzt externe DB und asynchrone Synchronisierung) und [eigene Formularseiten](../../../develop/app/approvals/form-pages.md) (Pro) schreiben, und Entwickler können [benutzerdefinierte Freigabeaktionen](../../../develop/app/approvals/extensions.md#benutzerdefinierte-freigabeaktionen) ergänzen.
- **Nachvollziehbare Änderungen mit menschlicher Freigabe**: Jede Änderung liefert ein klares Diff, eine Testzusammenfassung und einen Datenzugriffsbericht – das Aktivieren oder Wechseln von Versionen erfordert jedoch stets eine Bestätigung durch einen Menschen.

Beide Optionen nutzen dasselbe zugrunde liegende Definitionsformat für Freigaben. Wählen Sie anhand Ihres Workflows und Ihrer Edition:

| Kriterium | Lokaler Agent | Online-Agent (Pro+) |
| --- | --- | --- |
| Arbeitsumgebung | Quellverzeichnis der Anwendung (z. B. Claude Code, Codex) | Administrationsoberfläche im Browser |
| Bearbeitetes Ziel | Freigabe-Quelldateien im Git-Repository | Freigabeversion in der laufenden Umgebung |
| Wirksamwerden | Committen, bauen und per [Git-Auslieferung](config.md#versionskontrolle) ausrollen, dann manuell aktivieren | Im Designer prüfen und anschließend per **Use this version** aktivieren |
| Erweiterungen | Grundlegende Ereignisse, eigene Aktionen; externe DB-Ereignisse und Formularseiten (Pro) | Ereignisse, Formularseiten, Feldvervollständigung |
| Voraussetzungen | Quellverzeichnis der Anwendung und ein Coding-Agent | [Pro installieren](quickstart.md#install-pro-optional) und ein Chat-Modell unter **System settings › AI › Model services** aktivieren |
| Edition | Community und Pro | Pro |

Verwenden Sie einen **lokalen Agenten**, wenn Freigaben gemeinsam mit dem Anwendungscode entwickelt, in Pull Requests geprüft, über mehrere Umgebungen ausgerollt oder um neue benutzerdefinierte Freigabeaktionen erweitert werden. Nutzen Sie den **Online-Agenten**, wenn Administratoren direkt in einer laufenden Umgebung Freigaben erstellen, iterieren oder Feldbezeichnungen vervollständigen möchten.

## Freigaben mit einem lokalen Agenten konfigurieren

Ein lokaler Agent arbeitet im Quellverzeichnis der Anwendung in vier Phasen:

1. **Anforderung formulieren**: Beschreiben Sie im Quellverzeichnis in natürlicher Sprache, welche Freigabe erstellt oder geändert werden soll.
2. **Erzeugen und testen**: Der Agent erstellt oder aktualisiert die Freigabedateien und führt im Hintergrund automatisch die Engineering-Befehle für statische Prüfungen und isolierte automatisierte Tests aus – Sie müssen keine CLI-Befehle manuell starten. Bei mehrdeutigen Regeln fragt er nach, statt Annahmen zu treffen.
3. **Vorschau und Review**: Prüfen Sie Formular und Ablauf in der lokalen Anwendung und kontrollieren Sie in der Antwort des Agenten sowie im Pull Request zwei Punkte (siehe [Aufbau eines Freigabepakets](../../../develop/app/approvals/definition.md), um zu prüfen, welche Dateien geändert wurden):
   - **Diff**: Änderungen beschränken sich auf die Zielfreigabe; Felder, Schritte, Bedingungen und Bearbeiter stimmen. Achten Sie besonders auf neu hinzugekommene Lese- oder Schreibzugriffe auf Geschäftsdaten.
   - **Testergebnisse**: Jede Geschäftsregel ist durch einen Testfall abgedeckt und alle Tests laufen erfolgreich durch.
4. **Ausliefern und aktivieren**: Mergen Sie die Änderungen, rollen Sie sie per [Git-Auslieferung](config.md#versionskontrolle) aus und führen Sie in der Zielumgebung vor dem Aktivieren die Schritte unter [Vor dem Livegang prüfen](config.md#versionskontrolle) durch.

Lässt sich das Code-Diff nicht direkt überblicken, lassen Sie es vom Agenten zusammenfassen:

```prompt
Fasse diese Änderung in verständlicher Fachsprache zusammen und nenne mir für jede meiner Anforderungen den zugehörigen Testfall sowie dessen Ergebnis.
```

### Anforderungen beschreiben

Ganz gleich, ob Sie mit einem lokalen oder einem Online-Agenten arbeiten – wenn Sie vorab fünf Punkte abdecken, vermeiden Sie Nacharbeit:

- **Wer startet**: alle Benutzer oder bestimmte Rollen.
- **Wer gibt frei**: wer jeden Schritt bearbeitet und ob eine einzelne Freigabe ausreicht oder alle zustimmen müssen.
- **Bedingungen**: welche Schritte je nach Betrag, Typ oder Abteilung greifen, inklusive eindeutiger Grenzen (z. B. ob „über 50.000“ den Wert 50.000 einschließt).
- **Feldsichtbarkeit und Bearbeitbarkeit**: welche Felder in welchem Schritt sichtbar, bearbeitbar oder verborgen sein sollen.
- **Folgeaktionen nach Abschluss**: wer in Kopie genommen oder benachrichtigt wird und ob Geschäftsdaten aktualisiert werden sollen.

Nicht ausdrücklich genannte Details ergänzt der Agent nach bewährter Praxis und listet sie in seiner Antwort auf. Fehlt eine passende Rolle oder tragen mehrere Personen denselben Namen, fragt der Agent zuerst nach.

### Referenz für häufige Prompts

Die folgenden Beispiele beziehen sich auf eine Freigabe zur Gerätebeschaffung. Öffnen Sie beim Einsatz des Online-Agenten zuerst die betreffende Freigabe im Designer, bevor Sie Folge-Prompts senden.

| Szenario | Beispiel-Prompt | Erwartetes Ergebnis und Hinweise |
| --- | --- | --- |
| Freigabe erstellen | Erstelle eine Freigabe für Gerätebeschaffungen. Antragstellende tragen Artikelname, Menge, Gesamtbetrag, Wunschtermin und Begründung ein und können Angebote anhängen. Zuerst gibt die Rolle Abteilungsleitung frei, danach die Rolle Finanzen. Nach der Freigabe erhält das Einkaufsteam eine Kopie. | Erstellt eine vollständige Freigabe mit Formularfeldern, zwei aufeinanderfolgenden Freigabeschritten, einem Kopieschritt und Basistests. |
| Zusätzlichen Schritt ab hohem Betrag ergänzen | Bei Beschaffungen mit einem Gesamtbetrag über 50.000 füge nach Finanzen eine Freigabe durch die Geschäftsführung hinzu. Bis einschließlich 50.000 bleibt alles wie bisher. | Fügt eine Betragsverzweigung und den Schritt Geschäftsführung hinzu – samt Grenztests unter, gleich und über 50.000. |
| Freigabe durch Abteilungsleitung | Ändere den ersten Schritt so, dass die Leitung der Abteilung des Antragstellers freigibt. Hat diese Abteilung keine Leitung, suche in der übergeordneten Abteilung weiter. | Ermittelt die Leitung über die Primärabteilung des Antragstellers und eskaliert bei Vakanz nach oben. Setzt das Abteilungs-Plugin voraus. |
| Feldberechtigungen festlegen | Finanzen darf beim Freigeben den Gesamtbetrag ändern und Anhänge ergänzen. Abteilungsleitung und Geschäftsführung haben nur Leserecht. Die Begründung soll für das Einkaufsteam in der Kopie nicht sichtbar sein. | Setzt verdeckte, schreibgeschützte und bearbeitbare Rechte pro Schritt. Alle Personen desselben Schritts sehen dieselben Felder; bei abweichenden Sichten schlägt der Agent getrennte Schritte vor. |
| Geschäftsdaten nach Freigabe aktualisieren | Wenn ein Einkauf genehmigt wird, ziehe den Betrag vom Budget der antragstellenden Abteilung ab; bei Ablehnung oder Stornierung bleibt das Budget unverändert. | Erzeugt ein Freigabeereignis zum Abziehen des Budgets bei Freigabe oder listet Voraussetzungen auf, falls die Budgettabelle fehlt. Siehe [Entwickeln › Ereignisse](../../../develop/app/approvals/hooks.md). |
| Prüfen, warum eine Version nicht nutzbar ist | Warum kann diese Version der Gerätebeschaffungs-Freigabe noch nicht verwendet werden? Liste auf, was fehlt und wo die jeweiligen Angaben ergänzt werden müssen. | Der Online-Agent prüft die Version in der aktuellen Umgebung; der lokale Agent prüft die Repository-Dateien. Zu fehlenden Bearbeitern siehe [Bearbeiter in verschiedenen Umgebungen](config.md#versionskontrolle). |

## Freigaben mit dem Online-Agenten konfigurieren

<span class="edition-badge professional" title="Verfügbar in der Professional- und Enterprise-Edition">Professional+</span>

Der Online-Agent steht an drei Stellen in der Administrationsoberfläche zur Verfügung:

- **Freigabe erstellen**: Klicken Sie im Tab **Flows** der Freigabeverwaltung auf **Describe it to the Agent**.
- **Freigabe ändern**: Klicken Sie im Designer auf **Ask Agent**; er erkennt automatisch, welche Freigabe und Version geöffnet ist.
- **Felder vervollständigen**: Klicken Sie unter **Form fields** auf **Complete with Agent**, um lokalisierte Beschriftungen, Optionstexte und Darstellungsstile für bestehende Felder ergänzen zu lassen.

![Anfrage an den Online-Agenten in der Freigabeverwaltung zum Erstellen einer Gerätebeschaffungs-Freigabe; das Panel listet auf, was der Agent tun darf und was nicht](https://static-docs.nocobase.com/v3/manual/foundation/approvals/agent-create-request-20261225.webp)

Nach der Umsetzung meldet der Agent, was aktualisiert wurde, ob alle Prüfungen bestanden wurden und welchen Pfad typische Beispieldaten nehmen. Wenn ein Durchgang Dateien des Freigabepakets bearbeitet hat, erscheint unter der Antwort eine Karte **Changes this turn** (mit den geänderten Dateien sowie hinzugefügten/entfernten Zeilen, 30 Tage lang aufbewahrt); klicken Sie auf eine Datei, um den einheitlichen Dialog **View changes** nur für diesen Durchgang zu öffnen, samt Umschalter auf alle Änderungen gegenüber der aktiven Version:

![Antwort des Agenten mit Testergebnissen, anpassbaren Standardwerten und Schritten zur Übergabe an Menschen](https://static-docs.nocobase.com/v3/manual/foundation/approvals/agent-reply-20261225.webp)

Prüfen Sie das Ergebnis anschließend in drei Schritten im Designer (am Beispiel des V2-Entwurfs der Spesenabrechnung):

1. **Version und Ablauf prüfen**: Vergewissern Sie sich, dass die Versionsnummer zur Antwort des Agenten passt (①), Bedingung und Betrag Ihrer Vorgabe entsprechen (②) und prüfen Sie jeden mit `Changed` markierten Schritt (③); klicken Sie auf ein Änderungs-Badge oder im Kopf auf **More actions › View changes**, um vollständige strukturierte Änderungen, Code-Diffs und alle Dateien zu prüfen.

   ![Ein V2-Entwurf im Designer mit hervorgehobener Versionsnummer, Betragsbedingung und Finanz-Mitzeichnungsschritt](https://static-docs.nocobase.com/v3/manual/foundation/approvals/agent-review-version-20261226.webp)

2. **Testergebnisse prüfen**: Öffnen Sie **More actions › Test results**, klicken Sie auf **Run tests** und stellen Sie sicher, dass kein Test fehlgeschlagen ist (①) und jede Regel abgedeckt ist (②).

   ![Der Dialog mit den Testergebnissen samt Anzahl bestandener Tests und hervorgehobener Testfallliste](https://static-docs.nocobase.com/v3/manual/foundation/approvals/agent-review-tests-20261226.webp)

3. **Änderungsübersicht prüfen und aktivieren**: Eine Person mit „Publish approval flows“ klickt auf **Use this version** und prüft vor der Bestätigung Risiken (einschließlich Unterablauf-Referenzen und hinzugefügter Datenzugriffe), Teststatus und die kompakte Änderungsübersicht – und klickt bei Bedarf für eine dateiweise Prüfung auf **View all changes**.

   ![Der Bestätigungsdialog vor der Aktivierung von V2 mit Hinweis auf Unterablauf-Referenzen, Teststatus, Änderungsübersicht und View all changes](https://static-docs.nocobase.com/v3/manual/foundation/approvals/use-version-20261231.webp)

Bestätigen Sie die Aktivierung, wenn alles stimmt; andernfalls brechen Sie ab und verfeinern den Ablauf weiter mit dem Agenten.

<span id="online-agent-permissions-and-limits"></span>

### Berechtigungen und Grenzen des Online-Agenten

<span class="edition-badge professional" title="Verfügbar in der Professional- und Enterprise-Edition">Professional+</span>

Der Online-Agent handelt in Ihrem Auftrag und überschreitet niemals Ihre eigenen Rechte. Zusätzlich zu Ihren Benutzerberechtigungen muss ein Administrator unter **Action permissions** des Agenten **Custom scope** wählen und die benötigten Berechtigungen vergeben:

| Geplante Aktion | Auszuwählende Berechtigungen |
| --- | --- |
| Freigaben und Versionen ansehen | View approval flows |
| Anträge anderer Benutzer ansehen | View all approvals |
| Abläufe erstellen und ändern (ohne Code) | View approval flows, Manage approval flows |
| Ereignis-Hooks und Code für eigene Schrittseiten schreiben | View approval flows, Manage approval flows, Edit approval code |
| Nur Bearbeiter dieser Umgebung anpassen | View approval flows, Configure approval participants |

> [!NOTE]
> Mit „Follow current user (business operations only)“ besitzt der Agent keinerlei Freigabeverwaltungsrechte und kann Freigaben nicht einmal ansehen. „Edit approval code“ erlaubt das Schreiben von Ereignis-Hooks mit Datenbankzugriff auf Systemebene, und „Publish approval flows“ steuert die Versionsaktivierung und Freigabe-Aktivierung – beides sind kritische Berechtigungen und sollten ausschließlich Systemadministratoren gewährt werden.

Für den Agenten gelten dieselben Berechtigungsprüfungen wie für Menschen. Mit „View all approvals“ kann er zum Beispiel Anträge anderer Benutzer lesen. Bestätigungspflichtige Befehle muss ein Mensch abschließen; der Online-Agent kann sie auch mit der Berechtigung nicht ausführen und verweist stattdessen auf die jeweilige Seite:

- Eine Version verwenden oder eine Freigabe aktivieren bzw. deaktivieren (auch wenn „Publish approval flows“ vergeben ist).
- Eine Freigabe importieren oder eine Freigabe bzw. Version löschen.
- Einen Antrag abbrechen, eine Aufgabenübergabe ausführen, Unterablauf-Probleme beheben oder eine externe Synchronisierung wiederholen.

Für die Online-Bearbeitung gelten außerdem folgende Grenzen:

- Beim Bearbeiten einer aktiven Version kopiert der Agent sie in eine neue Kandidatenversion, statt die laufende Version direkt zu verändern.
- Eine Version, für die bereits ein Antrag eingereicht wurde, lässt sich nicht bearbeiten; kopieren Sie sie und bearbeiten Sie die Kopie.
- Bilder und ähnliche Binärdateien können weder gelesen noch erzeugt werden.
- Neue Sitzungen nutzen standardmäßig 200 Modellschritte pro Durchlauf (konfigurierbar über `approvals.agentMaxSteps`), und jeder einzelne Befehl läuft maximal 10 Sekunden; teilen Sie umfangreiche Änderungen auf mehrere Anfragen auf.

## Offene Aufgaben mit Agenten unterstützen

<span class="edition-badge professional" title="Verfügbar in der Professional- und Enterprise-Edition">Professional+</span>

Geschäftsagenten können Prüfer und Administratoren bei offenen Freigabeaufgaben unterstützen, während endgültige Entscheidungen stets bei Menschen bleiben:

- **Vorprüfung und Kommentarentwürfe**: In Geschäftsanwendungen mit konfiguriertem Freigabe-Prüfagenten bewertet der Agent eingereichte Anträge anhand von Richtlinien, hebt Risiken hervor und entwirft Kommentare für den zuständigen Prüfer.
- **Schreibgeschützte Prüfung und Übergabevorschau**: Berechtigte Agenten können Anträge lesen, Benutzer suchen, den Status von Kandidatenversionen prüfen und die Auswirkungen einer Aufgabenübergabe vorab anzeigen.
- **Endgültige Entscheidungen nur durch Menschen**: Freigeben, Ablehnen, Zurückweisen, Aktivieren von Versionen, Importieren/Löschen von Freigaben und Ausführen einer Aufgabenübergabe erfordern immer eine menschliche Bestätigung.
