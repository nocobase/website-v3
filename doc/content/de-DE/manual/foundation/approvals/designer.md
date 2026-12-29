---
title: Ablauf-Designer
minimumEdition: professional
description: Formulare, Ablaufknoten, Bearbeiter, Feldberechtigungen und Benachrichtigungen im Freigabe-Designer einrichten, vor dem Livegang prüfen und simulieren und gezielt entscheiden, welche Aufgaben ein Agent übernehmen sollte.
---

Wir empfehlen, Freigaben und komplexe Logik zuerst mit einem Agenten zu erstellen. Der Ablauf-Designer ergänzt dies um eine visuelle Übersicht und schnelle, gezielte Feinanpassungen:

- **Das Gesamtbild auf einen Blick prüfen**: Kontrollieren Sie Verzweigungsbedingungen, Feldberechtigungsmatrizen und Ereignis-Hooks direkt im Ablaufdiagramm und in strukturierten Ansichten.
- **Deterministische Detailänderungen schneller umsetzen**: Eine Freigabe umbenennen, einen Bearbeiter austauschen, eine einzelne Feldberechtigung anpassen, Benachrichtigungstexte bearbeiten oder eine Word-Druckvorlage hochladen – all das geht in der Oberfläche oft schneller und planbarer als per Chat.
- **Sofort vorschauen und durchspielen**: Prüfen Sie die aufgelösten Bearbeiter für beliebige Antragstellende, simulieren Sie Einreichungspfade und führen Sie automatisierte Tests vor dem Livegang aus.

Der Ablauf-Designer ist Bestandteil von Pro; siehe [Pro installieren](quickstart.md#install-pro-optional).

Öffnen Sie unter **System settings › Approvals** im Tab **Flows** eine Freigabe, um den Designer zu starten, oder klicken Sie auf **New approval**, um neu zu beginnen. Änderungen werden automatisch in der im Kopf angezeigten Version gespeichert. Die Bearbeitung erfordert einen Desktop-Browser; mobile Browser bieten nur Lesezugriff.

## Wann Änderungen möglich sind

| Status der Version | Bearbeitbar? |
| --- | --- |
| Noch nie ein Antrag eingegangen | Ja |
| Aktiv verwendet, noch kein Antrag | Ja, wirksam ab dem nächsten Antrag |
| Mindestens ein Antrag eingegangen | Nein, zuerst kopieren |

Klicken Sie auf **Copy as new version** und bearbeiten Sie die Kopie. Neue Anträge folgen ihr erst, nachdem ein Mensch sich entscheidet, [die Version zu verwenden](versions.md#switch-and-roll-back).

<span id="basic-information"></span>
## Basisinformationen

- **Name, Symbol und Kategorie**: direkt im oberen Seitenbereich anpassbar.
- **Starteinstieg**: Startbeschreibung formulieren und festlegen, wer Anträge starten darf.
- **Antragsanzeige**: Titel- und Zusammenfassungsfelder konfigurieren. Felder, die für einen Schritt verborgen sind, erscheinen dort nicht in der Zusammenfassung.
- **Druck**: Hinterlegen Sie eigene Word-Vorlagen (`.docx`) Ihres Unternehmens, befüllen Sie sie per Variablen mit den Freigabeinhalten und bestimmen Sie, wann und von wem sie gedruckt werden dürfen. Vorlagen werden zusammen mit der Version gespeichert; ohne Vorlage wird das integrierte Standarddokument verwendet.

![Der Tab Basic information mit Starteinstieg und Antragsanzeige](https://static-docs.nocobase.com/v3/manual/foundation/approvals/designer-basic-20261225.webp)

## Formularfelder

Klicken Sie auf **Add field**, um Felder einzeln anzulegen, oder auf **Import fields from a business table**, um sie aus einer Geschäftstabelle zu übernehmen. Beim Import werden ausschließlich die Feldeinstellungen kopiert; die Antragsdaten werden weiterhin separat gespeichert.

Für mehrzeilige Angaben – etwa Bestellpositionen – nutzen Sie ein Untertabellen-Feld. Es lässt sich Zeile für Zeile ausfüllen oder aus bestehenden Datensätzen einer Geschäftstabelle bestücken. Rechts neben der Liste können Sie das Formular in der Ansicht **Start form** direkt vorschauen und testen.

![Die Feldliste im Tab Form fields mit der Ansicht Start form daneben zum Vorschauen und Ausprobieren](https://static-docs.nocobase.com/v3/manual/foundation/approvals/designer-form-fields-20261225.webp)

## Ablaufdiagramm

Klicken Sie im Ablaufdiagramm zwischen zwei Schritten auf **＋**, um einen Knoten einzufügen, und klicken Sie auf einen Knoten, um dessen Einstellungen zu öffnen.

![Das Diagramm im Tab Flow design: eine Manager-Prüfung und eine betragsabhängige Finanzprüfung mit den Einstellungen des Startknotens rechts](https://static-docs.nocobase.com/v3/manual/foundation/approvals/designer-flow-20261225.webp)

### Knotentypen

| Knoten | Zweck |
| --- | --- |
| Start | Einreichen des Antrags |
| Approval | Freigeben, ablehnen oder zurückweisen |
| Handling | Angaben ergänzen und fortfahren |
| Condition branch | Abhängig von Bedingungen unterschiedliche Pfade wählen |
| Copy | Personen zur Kenntnis informieren |

- Zweige werden von links nach rechts geprüft; der erste zutreffende Zweig greift. Trifft keiner zu, wird der Standardzweig gewählt.
- Am Startknoten konfigurieren Sie zudem Entwürfe, das Zurückziehen, das Zusammenfassen wiederholter Freigaben sowie das Verhalten bei vakantem Bearbeiter (**When no assignee is found** in der Oberfläche) oder wenn Bearbeiter und Antragsteller identisch sind.

<span id="handler-rules"></span>
### Bearbeiterregeln

Klicken Sie in einem Freigabe- oder Bearbeitungsknoten auf **Add people**. Mehrere Optionen lassen sich kombinieren.

| Gruppe | Option | Wer bearbeitet |
| --- | --- | --- |
| Bezug zum Antragsteller | Superiors | Direkte Führungskraft oder N Ebenen höher |
| Bezug zum Antragsteller | Department leaders | Eigene Abteilung oder N Ebenen höher |
| Bezug zum Antragsteller | Department members | Eigene Abteilung oder N Ebenen höher |
| Bestimmte Personen | Users with a role | Alle aktuellen Inhaber der jeweiligen Rolle |
| Bestimmte Personen | Specific users | Ausgewählte Personen, nur in dieser Umgebung |
| Bestimmte Personen | Leaders or members of specific departments | Personen in den ausgewählten Abteilungen |
| Aus dem Formular | User field | Die vom Antragsteller ausgewählte Person |

- Hat eine Abteilung keine Leitung, bestimmt **When nobody leads it**, ob weiter oben gesucht (**Look further up**) oder der Schritt als unbesetzt behandelt wird (**Treat as vacant**). Leitet der Antragsteller selbst die Abteilung, übernimmt die Leitung der übergeordneten Abteilung.
- Die Auswahl nach Abteilung oder Führungskraft setzt das Abteilungs-Plugin sowie eine Primärabteilung beim Antragsteller voraus. **Direct superiors first** benötigt zusätzlich die Funktion für direkte Führungskräfte der Enterprise-Edition.
- Klicken Sie auf **Preview users** und wählen Sie unter **Preview as if started by** eine Person aus, um zu prüfen, wer deren Antrag bearbeiten würde und wie diese Person ermittelt wurde.

![Einstellungen des Knotens Manager-Prüfung: das geöffnete Menü Add people mit seinen drei Optionsgruppen neben Preview users](https://static-docs.nocobase.com/v3/manual/foundation/approvals/designer-assignee-20261225.webp)

> [!NOTE]
> Pflegen Sie Freigaben, die Bearbeiter nach Abteilung oder Führungskraft ermitteln, im Designer der Zielumgebung. Offline-Prüfungen und Repository-Builds laden das Abteilungs-Plugin nicht, und Abteilungs-IDs unterscheiden sich je Umgebung – diese Regeln lassen sich daher nicht über das Anwendungs-Repository bauen; siehe [Umgebungsisolation für Abläufe und Bearbeiter](reference/files.md#umgebungsisolation-für-abläufe-und-bearbeiter).

<span id="replace-a-person"></span>
### Eine Person ersetzen

Bei einem Positionswechsel klicken Sie in der Ansicht **Node list** auf **Replace a person**, um die betreffende Person in allen Knoten zu ersetzen, in denen sie direkt benannt ist.

- Geändert wird ausschließlich die aktuell geöffnete Version. Andere Versionen und andere Freigaben bleiben unberührt.
- Ersetzt werden nur direkt eingetragene Personen. Rollen und Abteilungen bleiben unverändert.
- Laufende Anträge bleiben bei ihren bisherigen Bearbeitern; nutzen Sie bei Bedarf eine [Aufgabenübergabe](manage.md#task-handover).

### Freigabemethoden

Wenn mehrere Personen gemeinsam freigeben, legen Sie fest, wann ein Schritt als freigegeben gilt:

| Methode | Wann der Schritt als freigegeben gilt |
| --- | --- |
| Any one | Eine Person gibt frei |
| Everyone | Alle geben frei, optional in fester Reihenfolge |
| By ratio or by count | Die festgelegte Quote oder Mindestanzahl ist erreicht |

### Zulässige Aktionen und Personenkreis

Legen Sie einzeln fest, ob in diesem Schritt abgelehnt, zurückgewiesen, weitergeleitet, delegiert und ein Mitzeichner hinzugefügt werden darf und ob ein Kommentar verpflichtend ist. Verfügt die Anwendung über [benutzerdefinierte Freigabeaktionen](reference/extensions.md#benutzerdefinierte-freigabeaktionen), aktivieren Sie diese ebenfalls hier.

Klicken Sie auf **Set people**, um einzugrenzen, wer Weiterleitungen empfangen, als Mitzeichner hinzugefügt werden oder Aufgaben über eine Administrator-Neuzuweisung bzw. Aufgabenübergabe übernehmen darf. Am Startknoten können Sie einen Standard-Personenkreis für die gesamte Freigabe festlegen (einschließlich **Exclude the applicant**) und diesen bei einzelnen Schritten überschreiben; „Specific users“ innerhalb eines Personenkreises werden je Umgebung separat gespeichert.

![Zulässige Aktionen im Knoten Finanzprüfung: Ablehnen, Zurückweisen, benutzerdefinierte Aktionen, Weiterleiten mit Personenkreis, Vertretung und Hinzufügen von Mitzeichnern](https://static-docs.nocobase.com/v3/manual/foundation/approvals/designer-actions-20261225.webp)

### Feldberechtigungen

Stellen Sie im Tab **Fields** eines Knotens jedes Feld auf verborgen, schreibgeschützt, bearbeitbar oder verpflichtend.

- Das erstmalige Starten und das Überarbeiten nach einer Rückweisung werden getrennt konfiguriert.
- Neue Felder sind beim Starten und Überarbeiten bearbeitbar und in allen anderen Schritten schreibgeschützt. Verbergen Sie vertrauliche Felder in den Schritten, die sie nicht sehen sollen.
- Alle Personen desselben Schritts sehen exakt dieselben Felder. Teilen Sie einen Schritt in zwei auf, wenn unterschiedliche Sichten erforderlich sind.

![Der Tab Fields des Knotens Finanzprüfung, in dem jedes Feld als verborgen, schreibgeschützt, bearbeitbar oder Pflichtfeld eingestellt werden kann](https://static-docs.nocobase.com/v3/manual/foundation/approvals/designer-permissions-20261225.webp)

### Benutzerdefinierte Knotenseiten

Für mehrspaltige Layouts, Gruppierungen oder Live-Hinweise klicken Sie im Tab **Interface** des Knotens auf **Customize the interface with the Agent** oder beauftragen einen lokalen Agenten mit der Pflege. Zu Berechtigungen, Vorschau und Grenzen siehe [Grenzen und Fallback eigener Formularseiten](reference/form-pages.md) (zu Host-Einrichtung und Entwickler-APIs siehe [Entwicklung eigener Formularseiten](reference/form-pages.md)).

Falls eine benutzerdefinierte Seite nicht geladen werden kann, greift automatisch das Standardformular, sodass Bearbeiter den Vorgang dennoch abschließen können.

<span id="notification-overrides"></span>
## Abweichende Benachrichtigungen

Ohne eigene Einstellungen verwendet eine Freigabe die [Standardbenachrichtigungen](manage.md#default-notifications) der Anwendung. Um Empfänger, Kanäle oder Texte anzupassen, überschreiben Sie diese an einer von zwei Stellen:

- **Für die gesamte Freigabe**: im Tab **Notifications** des Designers.
- **Für einen einzelnen Schritt**: im Tab **Notifications** des jeweiligen Knotens – diese Einstellung hat Vorrang vor der gesamten Freigabe.

Mit **Insert variable** fügen Sie Antragstitel, Schrittnamen oder Kommentare ein. Die Vorschau darunter verwendet Beispieldaten. Speichern Sie jede Sprache separat.

![Der Tab Notifications mit Übersicht über Empfänger, Kanäle und Textquelle je Ereignis](https://static-docs.nocobase.com/v3/manual/foundation/approvals/designer-notifications-20261225.webp)

## Ereignis- und Code-Ansichten

Im Bereich **Flow design** stehen zwei zusätzliche Ansichten zur Prüfung einer Freigabe bereit. Sie sind exklusiv im Pro-Designer verfügbar; Community bietet lediglich ein schreibgeschütztes Diagramm und die Knotenliste.

Der Quelltext in beiden Ansichten ist schreibgeschützt – Änderungen an Ereignis-Hooks und Code-Logik überlassen Sie dem Online- oder einem lokalen Agenten. Lediglich `flow.json` lässt sich im rechten Knotenpanel direkt anpassen.

- **Events**: Zeigt, was die Freigabe zu welchem Zeitpunkt automatisch ausführt und welche Tabellen dabei gelesen oder beschrieben werden. Aktivieren Sie **Defined only**, um ungenutzte Zeitpunkte auszublenden. Für Änderungen klicken Sie auf **Ask the Agent to change it**; Zeitpunkte und Prüfpunkte finden Sie unter [Mechanismen und Grenzen von Geschäftsdaten-Hooks](reference/hooks.md).
- **Code**: Zeigt alle Dateien der Freigabe samt Suche und Unterschieden zur aktuellen Version; was jede Datei bewirkt, finden Sie unter [Aufbau eines Freigabepakets](reference/files.md). Ist `flow.json` geöffnet, erscheinen rechts die Einstellungen des passenden Knotens.

![Die Ansicht Events mit allen automatischen Aktionen nach Zeitpunkt samt Auslösern und den gelesenen oder beschriebenen Tabellen](https://static-docs.nocobase.com/v3/manual/foundation/approvals/approvals-events-20261225.webp)

## Vor dem Livegang

1. **Prüfhinweise beheben**: Die Kopfzeile zeigt an, wie viele Punkte noch offen sind. Öffnen Sie die Liste, springen Sie direkt zur jeweiligen Stelle und beheben Sie das Problem. Für Codeänderungen klicken Sie auf **Fix with Agent**.
2. **Simulieren**: Geben Sie mehrere typische Datensätze ein, um zu prüfen, welche Schritte durchlaufen werden und wer sie bearbeitet. Dabei wird kein echter Antrag erzeugt.
3. **Tests ausführen**: Öffnen Sie **More actions › Test results** und klicken Sie auf **Run tests**, um sicherzustellen, dass alle bestehenden Regeln weiterhin greifen.

Wenn alle Prüfungen bestanden sind, klicken Sie auf **Use this version**; die vollständigen Schritte zum Vergleichen, Wechseln und Zurücksetzen finden Sie unter [Vor dem Livegang prüfen](versions.md#vor-dem-livegang-prüfen).

![Simulation einer Einreichung: Nach der Dateneingabe werden die durchlaufenen Schritte und Bearbeiter angezeigt](https://static-docs.nocobase.com/v3/manual/foundation/approvals/approvals-sim-20261225.webp)

## Designer oder Agent

| Im Designer erledigen | Einem Agenten überlassen |
| --- | --- |
| Name, Beschreibung, Druckvorlagen | Neue Freigaben und umfassende Umbauten |
| Felder und Knoten hinzufügen oder entfernen | Bedingungen über mehrere Felder hinweg |
| Bearbeiter und Feldberechtigungen | Validierungen und automatische Berechnungen |
| Benachrichtigungskanäle und -texte | Aktualisieren von Geschäftsdaten |
| Vorschau, Simulation und Testläufe | Benutzerdefinierte Seiten und Aktionen |

Wie Sie Anforderungen am besten formulieren, erfahren Sie unter [Mit einem Agenten entwerfen](design-with-agent.md).
