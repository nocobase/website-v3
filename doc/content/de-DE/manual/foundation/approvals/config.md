---
title: Freigabekonfiguration
description: "NocoBase-3-Freigaben konfigurieren: Basisinformationen, Formularfelder, Ablaufdesign, erweiterte Anpassung, Versionskontrolle mit Git-Auslieferung und Benachrichtigungen."
---

Wir empfehlen, Freigaben und komplexe Logik zuerst mit einem Agenten zu erstellen. Der Ablauf-Designer ergänzt dies um eine visuelle Übersicht und schnelle, gezielte Feinanpassungen:

- **Das Gesamtbild auf einen Blick prüfen**: Kontrollieren Sie Verzweigungsbedingungen, Feldberechtigungsmatrizen und Ereignisse direkt im Ablaufdiagramm und in strukturierten Ansichten.
- **Deterministische Detailänderungen schneller umsetzen**: Eine Freigabe umbenennen, einen Bearbeiter austauschen, eine einzelne Feldberechtigung anpassen, Benachrichtigungstexte bearbeiten oder eine Word-Druckvorlage hochladen – all das geht in der Oberfläche oft schneller und planbarer als per Chat.
- **Sofort vorschauen und durchspielen**: Prüfen Sie die aufgelösten Bearbeiter für beliebige Antragstellende, simulieren Sie Einreichungspfade und führen Sie automatisierte Tests vor dem Livegang aus.

Der Ablauf-Designer ist Bestandteil von Pro; siehe [Pro installieren](quickstart.md#install-pro-optional).

Öffnen Sie unter **System settings › Approvals** im Tab **Flows** eine Freigabe, um den Designer zu starten, oder klicken Sie auf **New approval**, um neu zu beginnen. Änderungen werden automatisch in der im Kopf angezeigten Version gespeichert. Die Bearbeitung erfordert einen Desktop-Browser; mobile Browser bieten nur Lesezugriff.

## Basisinformationen

<span class="edition-badge professional" title="Verfügbar in der Professional- und Enterprise-Edition">Professional+</span>

- **Name, Symbol und Kategorie**: direkt im oberen Seitenbereich anpassbar.
- **Starteinstieg**: Startbeschreibung formulieren und festlegen, wer Anträge starten darf.
- **Antragsanzeige**: Legen Sie Titelvorlage, das Format für **Document number** und Zusammenfassungsfelder fest. Dokumentnummern kombinieren Datumsbestandteile (`{{YYYY}}`, `{{YY}}`, `{{MM}}`, `{{DD}}` mit beliebigen Trennzeichen) frei mit einem Laufnummern-Platzhalter (z. B. `{{0000}}`), setzen sich automatisch nach der kleinsten Datumseinheit zurück und werden live in der Vorschau angezeigt; beim ersten Einreichen vergeben, erscheinen sie in Listen, Details, Druckansichten, Exporten, Benachrichtigungen und der Suche (leer lassen, um Dokument-IDs anzuzeigen). Felder, die für einen Schritt verborgen sind, erscheinen dort nicht in der Zusammenfassung.
- **Druck**: Hinterlegen Sie eigene Word-Vorlagen (`.docx`) Ihres Unternehmens, befüllen Sie sie per Variablen mit den Freigabeinhalten und bestimmen Sie, wann und von wem sie gedruckt werden dürfen. Vorlagen werden zusammen mit der Version gespeichert; ohne Vorlage wird das integrierte Standarddokument verwendet. Das Drucken des Standarddokuments funktioniert auch dann weiter, wenn das Template-Print-Plugin nicht installiert oder registriert ist.

![Der Tab Basic information mit Starterkreis, Titelvorlage, Dokumentnummernformat und Vorschau der Aufgabenliste](https://static-docs.nocobase.com/v3/manual/foundation/approvals/designer-basic-20261231.webp)

### Wann Änderungen möglich sind

| Status der Version | Bearbeitbar? |
| --- | --- |
| Kandidat ohne bisherigen Antrag | Ja |
| Aktiv verwendet, noch kein Antrag | Direkt mit „Publish approval flows“; andernfalls zuerst kopieren |
| Mindestens ein Antrag eingegangen | Nein (einschließlich Personen); zuerst im Kopf auf **Copy as new version** klicken |

Ein Klick auf **Copy as new version** öffnet die Kopie direkt an demselben Schritt, sodass Sie nahtlos weiterarbeiten können. Neue Anträge folgen ihr erst, nachdem eine Person mit Veröffentlichungsberechtigung sich entscheidet, [die Version zu verwenden](config.md#versionskontrolle).

<span id="basic-information"></span>

## Formularfelder

<span class="edition-badge professional" title="Verfügbar in der Professional- und Enterprise-Edition">Professional+</span>

Klicken Sie auf **Add field**, um Felder einzeln anzulegen, oder auf **Import fields from a business table**, um sie aus einer Geschäftstabelle zu übernehmen. Beim Import werden ausschließlich die Feldeinstellungen kopiert; die Antragsdaten werden weiterhin separat gespeichert.

Für mehrzeilige Angaben – etwa Bestellpositionen – nutzen Sie ein Untertabellen-Feld. Es lässt sich Zeile für Zeile ausfüllen oder aus bestehenden Datensätzen einer Geschäftstabelle bestücken. Rechts neben der Liste können Sie das Formular in der Ansicht **Start form** direkt vorschauen und testen.

![Die Feldliste im Tab Form fields mit der Ansicht Start form daneben zum Vorschauen und Ausprobieren](https://static-docs.nocobase.com/v3/manual/foundation/approvals/designer-form-fields-20261225.webp)

## Ablaufdesign

<span class="edition-badge professional" title="Verfügbar in der Professional- und Enterprise-Edition">Professional+</span>

Klicken Sie im Ablaufdiagramm zwischen zwei Schritten auf **＋**, um einen Knoten einzufügen, und klicken Sie auf einen Knoten, um dessen Einstellungen zu öffnen.

![Das Diagramm im Tab Flow design: oben die Ansichten Diagram, Node list und Events, rechts das Knoten-Einstellungspanel](https://static-docs.nocobase.com/v3/manual/foundation/approvals/designer-flow-20261231.webp)

Details zu den einzelnen Knotentypen (Start, Freigabe, Bearbeitung, Verzweigung, parallele Freigabe, Kopie und Unterablauf), Bearbeiterregeln, Abstimmungsverfahren, Aktionen und Feldberechtigungen finden Sie unter [Knotentypen](nodes.md).

### Eine Person ersetzen

Bei einem Positionswechsel können Sie sowohl in Community als auch in Pro in der Ansicht **Node list** auf **Replace a person** klicken, um die betreffende Person in allen Knoten zu ersetzen, in denen sie direkt benannt ist.

- Geändert wird ausschließlich die aktuell geöffnete Version. Andere Versionen und andere Freigaben bleiben unberührt; kopieren Sie eine genutzte Version zuerst.
- Ersetzt werden nur direkt eingetragene Personen. Rollen und Abteilungen bleiben unverändert.
- Laufende Anträge bleiben bei ihren bisherigen Bearbeitern; nutzen Sie bei Bedarf eine [Aufgabenübergabe](manage.md#task-handover).

### Ereignisansicht und View changes

**Flow design** bietet drei Ansichten – **Diagram**, **Node list** und **Events** –, wobei Community ebenfalls die schreibgeschützte Ansicht **Events** enthält:

- **Events**: Listet auf, was die Freigabe zu welchem Zeitpunkt automatisch ausführt und welche Tabellen sie liest oder schreibt. Aktivieren Sie **Defined only**, um ungenutzte Zeitpunkte auszublenden. Klicken Sie in Pro auf **Ask the Agent to change it**, um Ereigniscode anzupassen; siehe [Entwickeln › Ereignisse](../../../develop/app/approvals/hooks.md) für Auslösezeitpunkte und Prüfpunkte.
- **View changes**: Ersetzt die eigenständige Code-Ansicht und fasst Versionsunterschiede, Code-Diffs und alle Paketdateien in einem einzigen Dialog **View changes** zusammen (erreichbar über **More actions** im Kopf, den Versionsverlauf, Änderungs-Badges im Diagramm oder den Aktivierungsdialog). Er bietet die Tabs **Changes**, **Code changes** und **All files** (oder **View source**, das direkt **All files** öffnet, wenn keine Vergleichsbasis vorliegt). Quelldateien sind schreibgeschützt; lassen Sie Anpassungen von einem Online- oder lokalen Agenten vornehmen. Was jede Datei bewirkt, finden Sie unter [Aufbau eines Freigabepakets](../../../develop/app/approvals/definition.md).

![Die Ansicht Events mit allen automatischen Aktionen nach Zeitpunkt samt Auslösern und den gelesenen oder beschriebenen Tabellen](https://static-docs.nocobase.com/v3/manual/foundation/approvals/approvals-events-20261225.webp)

## Erweiterte Anpassung

### Benutzerdefinierte Knotenseiten

Für mehrspaltige Layouts, Gruppierungen oder Live-Hinweise klicken Sie im Tab **Interface** des Knotens auf **Customize the interface with the Agent** oder beauftragen einen lokalen Agenten mit der Pflege. Zu Berechtigungen, Vorschau und Grenzen siehe [Grenzen und Fallback eigener Formularseiten](../../../develop/app/approvals/form-pages.md) (zu Host-Einrichtung und Entwickler-APIs siehe [Entwicklung eigener Formularseiten](../../../develop/app/approvals/form-pages.md)).

Falls eine benutzerdefinierte Seite nicht geladen werden kann, greift automatisch das Standardformular, sodass Bearbeiter den Vorgang dennoch abschließen können.

<span id="notification-overrides"></span>

### Ereignisse und Code-Erweiterungen

Wenn Standardformulare, integrierte Aktionen oder Standardbenachrichtigungen nicht ausreichen, lassen sich Freigaben auf Code-Ebene erweitern:

- **Ereignisse**: Regeln vor oder nach wichtigen Ereignissen prüfen, Geschäftstabellen aktualisieren oder externe Systeme synchronisieren – siehe [Entwickeln › Ereignisse](../../../develop/app/approvals/hooks.md).
- **Eigene Formularseiten (Pro+)**: Schrittformulare mit React und `@nocobase/approval-ui` gestalten – siehe [Entwickeln › Eigene Formularseiten](../../../develop/app/approvals/form-pages.md).
- **Eigene Aktionen, Benachrichtigungen, Knoten und programmatische Steuerung**: siehe [Entwickeln › Erweiterungsentwicklung](../../../develop/app/approvals/extensions.md).

## Versionskontrolle

NocoBase 3 bündelt Formularfelder, Knotenberechtigungen, Ablaufdiagramm, Bearbeiterregeln, abweichende Benachrichtigungen und Ereignisse jeder Freigabe in einer eigenständigen Version.

Wenn eine Freigabe geändert wird, fließen die Änderungen in eine neue Version, ohne die laufende zu beeinträchtigen – ein Administrator prüft und aktiviert sie gezielt. Bereits gestartete Anträge laufen nach ihrer ursprünglichen Version zu Ende.

<span id="version-states"></span>

### Versionsstatus

Eine Freigabe kann mehrere Versionen umfassen:

| Status | Bedeutung |
| --- | --- |
| Current | Neue Anträge folgen dieser Version; es ist stets nur eine Version aktiv |
| Candidate | Einsatzbereit, noch nicht als aktuelle Version aktiviert |
| Used | Hat bereits Anträge erhalten; nicht mehr bearbeitbar, aber wiederverwendbar |

Sobald zu einer Version ein Antrag eingegangen ist, wird sie einschließlich ihrer Personen schreibgeschützt. Laufende Anträge folgen ihren Regeln bis zum Abschluss, und die Regeln abgeschlossener Anträge bleiben nachvollziehbar. Wenn Änderungen nötig sind:

- **Pro**: Klicken Sie im Kopf auf **Copy as new version** und bearbeiten Sie Ablauf oder Personen in der Kopie.
- **Community**: Lassen Sie einen lokalen Agenten die Ablaufregeln im Repository ändern und erneut ausliefern; wenn Sie lediglich die Personen dieser Umgebung anpassen möchten, klicken Sie auf der Versionsseite auf **Copy as new version** (oder führen Sie `approvals versions copy` aus) und aktualisieren Sie die Personen in der Kopie.

![Versionsverlauf: V2 ist ein Entwurf, der auf seine Aktivierung wartet – mit Aktionen zum Vergleichen, Kopieren, Exportieren, Verwenden oder Löschen – und V1 ist die aktive Version](https://static-docs.nocobase.com/v3/manual/foundation/approvals/version-history-20261225.webp)

<span id="enable-an-approval"></span>

### Eine Freigabe aktivieren

**Enable** steuert, ob eine Freigabe gestartet werden darf. **Use this version** bestimmt, welcher Version neue Anträge folgen. Beide Schalter wirken unabhängig voneinander.

- Bei einer neu angelegten Freigabe ist V1 bereits die aktuelle Version. Prüfen Sie sie und klicken Sie im Kopf auf **Enable**, damit andere sie starten können. In Pro lassen sich beide Schritte verbinden, indem Sie beim Aktivieren von V1 **Also enable this approval flow** anhaken.
- Das Deaktivieren einer Freigabe stoppt ausschließlich neue Anträge. Laufende Anträge werden regulär zu Ende geführt.

![Der Pro-Bestätigungsdialog bei erstmaliger Aktivierung von V1 mit aktivierter Option Also enable this approval flow](https://static-docs.nocobase.com/v3/manual/foundation/approvals/enable-version-20261225.webp)

### Vor dem Livegang prüfen

Vergewissern Sie sich vor dem Einschalten einer neuen Version, dass sie wie gewünscht funktioniert:

- **Community**: Lassen Sie einen lokalen Agenten die Freigabe validieren und die automatisierten Tests ausführen; prüfen Sie anschließend das gemeldete Diff und die Testergebnisse.
- **Pro**: Durchlaufen Sie im Designer diese drei Schritte.

1. **Simulieren**: Geben Sie typische Beispieldaten ein, um die durchlaufenen Schritte und Bearbeiter zu prüfen. Es wird kein echter Antrag angelegt.
2. **Tests ausführen**: Öffnen Sie **More actions › Test results**, klicken Sie auf **Run tests** und stellen Sie sicher, dass alle Tests bestehen.
3. **Änderungen prüfen**: Öffnen Sie **View changes** über **More actions** im Kopf oder **Version history**, um **Changes**, **Code changes** und **All files** für Ablaufregeln, Feldberechtigungen, Personen, Datenzugriffe und Benachrichtigungen zu prüfen.

![Der Dialog View changes: Changes, Code changes und All files zwischen V2 und der aktuellen V1 an einer Stelle prüfen](https://static-docs.nocobase.com/v3/manual/foundation/approvals/compare-versions-20261231.webp)

Wenn alles stimmt, klicken Sie auf **Use this version**.

<span id="switch-and-roll-back"></span>

### Wechseln und zurücksetzen

Wechseln und Zurücksetzen funktionieren identisch. Beide erfordern die Berechtigung „Publish approval flows“ und können nicht von einem Agenten ausgeführt werden:

1. Öffnen Sie **Version history** der Freigabe und suchen Sie die gewünschte Kandidaten- oder Vorgängerversion.
2. Prüfen Sie Änderungen, Bearbeiter und Testergebnisse.
3. Klicken Sie auf **Use this version** und bestätigen Sie.

Ab sofort gestartete Anträge folgen dieser Version. Ein bereits geöffnetes Startformular übernimmt sie erst nach dem Neuladen.

Vor Ihrer Bestätigung zeigt Pro einen kompakten Dialog mit Risiken (einschließlich übergeordneter Freigaben, die diese Freigabe als Unterablauf starten, sowie hinzugefügter Datenschreibvorgänge), dem jüngsten Testergebnis und einer kompakten Änderungsübersicht; über **View all changes** öffnen Sie den vollständigen Vergleichsdialog:

![Der Pro-Bestätigungsdialog nach Klick auf Use this version mit Hinweis auf Unterablauf-Referenzen, Teststatus, Änderungsübersicht und View all changes](https://static-docs.nocobase.com/v3/manual/foundation/approvals/use-version-20261231.webp)

In Community kann bei einer früheren Version mit Geschäftsdaten-Zugriff der Hinweis erscheinen, dass sie neu gebaut werden muss. Weisen Sie einen lokalen Agenten an:

```prompt
Stelle die Spesenabrechnungs-Freigabe auf den Stand von V1 wieder her, prüfe sie und baue sie neu. Ich möchte diese Version wieder aktivieren.
```

Nach dem erneuten Release aktivieren Sie die Version wie gewohnt über den Versionsverlauf.

### Versionen löschen

- Unbenutzte Kandidatenversionen lassen sich löschen – die aktuelle Version sowie Versionen mit bestehenden Anträgen hingegen nicht.
- Das Löschen einer per Deployment angelieferten Kandidatenversion verwirft diese Auslieferung dauerhaft; ein Neustart stellt sie nicht wieder her. Um sie erneut bereitzustellen, lassen Sie den Agenten eine Änderung vornehmen und neu ausliefern.
- Eine komplette Freigabe lässt sich ebenfalls löschen, sofern noch keine Anträge vorliegen. Befindet sie sich weiterhin im Repository, importiert der nächste Start sie jedoch erneut – lassen Sie sie daher vom Agenten auch dort entfernen.

<span id="git-delivery"></span>

### Git-Auslieferung

Freigaben liegen im selben Repository wie der übrige Anwendungscode und werden gemeinsam damit ausgeliefert. Beide Editionen nutzen denselben Ablauf:

1. **Ändern**: Ein lokaler Agent passt die Freigabe an, validiert und testet sie.
2. **Mergen**: Prüfen Sie Diff und Testergebnisse, committen und mergen Sie.
3. **Ausrollen**: Beim Anwendungsstart wird eine geänderte Freigabe als Kandidatenversion und eine brandneue Freigabe als V1 angelegt.
4. **Aktivieren**: Ein Mensch prüft sie in der Zielumgebung und aktiviert die Kandidatenversion bzw. schaltet die neue Freigabe frei.

Die Auslieferung folgt drei Grundregeln:

- **Alles kommt als Kandidat an**: Ein Deployment erzeugt ausschließlich Kandidatenversionen und verändert niemals die laufende Version. Unveränderte Freigaben erzeugen keine neue Version.
- **Bearbeiter bleiben umgebungsspezifisch**: Der Ablauf wird mit dem Code ausgeliefert, die Bearbeiter werden je Umgebung festgelegt.
- **Online-Änderungen zuerst zurückführen**: Synchronisieren Sie im Designer vorgenommene Änderungen vor dem nächsten Release zurück ins Repository.

**Importregeln beim Start**

`pnpm build` prüft und paketiert alle Freigaben automatisch neu – Sie müssen keine Engineering-Befehle manuell ausführen (Befehle für Build und Prüfung finden Sie unter [Entwickeln › Lokale Befehle und Build-Prüfung](../../../develop/app/approvals/cli.md#lokale-engineering-befehle-und-build-prüfung)). Bei jedem Start prüft die Anwendung automatisch jede Freigabe im Deployment-Verzeichnis:

- **Neue Freigabe**: wird als V1 importiert und als aktuelle Version gesetzt, bleibt aber deaktiviert.
- **Geänderte Auslieferung**: erzeugt eine neue Kandidatenversion (oder verwendet eine identische Kandidatenversion wieder), ohne die aktuelle Version zu ändern.
- **Unveränderte Auslieferung**: wird übersprungen; reine Commit- oder Test-Änderungen erzeugen keine neue Version.
- **Fehlerhafte Freigabe**: wird beim Start protokolliert; die aktuelle Version bleibt unberührt und weitere Freigaben werden normal verarbeitet.

Das Löschen einer ausgelieferten Kandidatenversion verwirft diese Auslieferung, sodass Neustarts sie nicht erneut anlegen. Pro zeigt Importergebnisse unter **Git deliveries** an; in Community prüfen Sie die Startprotokolle oder führen `nocobase-app approvals versions list <key> --json` aus.

**Auslieferungen einsehen**

<span class="edition-badge professional" title="Verfügbar in der Professional- und Enterprise-Edition">Professional+</span>

Klappen Sie in **Version history** den Bereich **Git deliveries** auf, um Zeitpunkt, Commit und erzeugte Version jeder Auslieferung einzusehen. Wurde keine Version erstellt, ist dort der Grund vermerkt.

![Versionsverlauf mit aufgeklapptem Bereich Git deliveries: oben die importierten Kandidatenversionen mit V3, die auf ihre Aktivierung wartet, und darunter die aktive V2](https://static-docs.nocobase.com/v3/manual/foundation/approvals/git-deliveries-20261225.webp)

<span id="handlers-in-several-environments"></span>
**Bearbeiter in verschiedenen Umgebungen**

Der Ablauf wird mit der Anwendung ausgeliefert, die konkreten Bearbeiter hingegen je Umgebung hinterlegt – etwa Testkonten in der Testumgebung und die echte Führungskraft in Produktion.

- **Rollen bevorzugen**: Bei Ein- oder Austritten passen Sie lediglich die Rollenmitgliedschaften an, nicht den Ablauf.
- **Personen pro Umgebung an jedem Schritt überschreiben**: **Specific users** und im Designer namentlich gewählte Abteilungen werden ausschließlich für die aktuelle Umgebung gespeichert und beim Export ausgelassen. Sowohl in Community als auch in Pro kann eine Person mit „Configure approval participants“ die Standardpersonen jedes Schritts (Start, Freigabe, Bearbeitung oder Kopie) für die aktuelle Umgebung ersetzen; der Schritt zeigt dann **Modified in this environment** an und bietet **Restore default**. Unbenutzte Versionen lassen sich auch über das Terminal mit der [App-CLI](../cli-and-mcp.md) aktualisieren.
- **Keine echten Personen ins Repository**: Hinterlegen Sie in `env.json` ausschließlich Testkonten (verwenden Sie Test-Benutzernamen, die sich klar von echten Produktivkonten unterscheiden, damit es nie zu versehentlichen Übereinstimmungen kommt).

Online bereits ausgewählte Personen bleiben erhalten; ein Release befüllt ausschließlich noch leere Schritte. Eine Version ohne vollständige Bearbeiter lässt sich nicht aktivieren. Prüfen Sie die Bearbeiter, bevor Sie eine ausgelieferte Version aktivieren:

- **Pro (oder ein mit der App-CLI verbundener Agent)**: Bitten Sie den Agenten um eine rein lesende Prüfung auf fehlende oder deaktivierte Konten:

  ```prompt
  Prüfe die Kandidatenversion der Gerätebeschaffungs-Freigabe. Fehlt in irgendeinem Schritt ein Bearbeiter oder ist ein falsches bzw. deaktiviertes Konto zugewiesen? Nur prüfen, nichts ändern, und liste auf, was ich bereinigen muss.
  ```

- **Community über die App-CLI**: Melden Sie sich für die Zielumgebung bei `nocobase-app` an, schlagen Sie Benutzer-IDs nach, prüfen Sie die `revision` der Version sowie fehlende Schritte (kontrollieren Sie auch `unknownUsers` in den Startprotokollen) und weisen Sie Bearbeiter zu:

  ```bash
  nocobase-app approvals people list --q mike
  nocobase-app approvals versions get expense-claim 2 --json
  nocobase-app approvals versions env set expense-claim 2 --revision 0 --nodes '{"mgr":{"users":["<user ID>"]}}'
  ```

**Online-Änderungen synchronisieren**

<span class="edition-badge professional" title="Verfügbar in der Professional- und Enterprise-Edition">Professional+</span>

Im Designer vorgenommene Änderungen werden nicht automatisch ins Repository zurückgeschrieben. Würden Sie beim nächsten Release einfach die neue Kandidatenversion aktivieren, gingen diese Online-Änderungen verloren – führen Sie sie daher zuerst ins Repository zurück.

**Aus der Produktion**

1. Öffnen Sie in der Produktion die aktuelle Version und klicken Sie auf **More actions › Export package**, um eine ZIP-Datei herunterzuladen.
2. Legen Sie die Datei im Quellverzeichnis der Anwendung ab und senden Sie einem lokalen Agenten:

   ```prompt
   Dies ist die aus der Produktion exportierte Spesenabrechnungs-Freigabe. Vergleiche sie mit dem Stand im Repository und führe die Online-Änderungen zusammen, ohne echte Personen zu übernehmen. Prüfe das Ergebnis, führe die Tests aus und berichte mir, worin sich beide Stände unterschieden und wie du etwaige Konflikte gelöst hast.
   ```

3. Prüfen Sie das Diff, mergen und liefern Sie aus, und aktivieren Sie anschließend die neue Kandidatenversion in Produktion.

Eine Entwicklungsumgebung zum Zusammenführen direkt mit der Produktionsdatenbank zu verbinden, wird nicht empfohlen.

**Aus einer lokalen Entwicklungsdatenbank**

Wenn ein Ablauf im Designer der lokalen Anwendung bearbeitet wurde, weisen Sie einen lokalen Agenten an:

```prompt
Ich habe die Spesenabrechnungs-Freigabe im Designer meiner lokalen Anwendung geändert. Synchronisiere die aktuelle Version zurück ins Repository, ohne bereits dort vorhandene Änderungen zu verlieren.
```

Der Agent verwendet im Hintergrund `sync pull`, um die Version ins Repository zu übernehmen, und `sync push`, um Änderungen aus dem Repository in die lokale Entwicklungsdatenbank zurückzuschreiben – Sie müssen diese Befehle nicht manuell ausführen. Wurden beide Seiten verändert, listet der Agent die Konflikte auf, damit Ihr Team entscheiden kann, welche Version Vorrang hat. Manuelle Synchronisierungsbefehle finden Sie unter [Entwickeln › Lokale Dateien mit einer Version synchronisieren](../../../develop/app/approvals/cli.md#lokale-dateien-mit-einer-version-synchronisieren).

## Benachrichtigungen

Community und Pro nutzen beide die Standardbenachrichtigungen der Anwendung, die Sie pro Sprache in der Gruppe Approvals unter **System settings › Notifications › Notification templates** bearbeiten (mit einer gemeinsamen Standardvorlage für alle Kanäle sowie optionalen kanalspezifischen Überschreibungen). Änderungen wirken sofort für alle folgenden Zustellungen, einschließlich laufender Anträge; mit **Restore built-in text** stellen Sie den Standardtext wieder her.

- **Kanäle**: Standardmäßig folgen sie automatisch allen aktivierten Benachrichtigungskanälen der Anwendung, die einzelne Benutzer erreichen können (ausgenommen reine Gruppen-Bots), einheitlich für alle Freigabeereignisse einschließlich Kopien.
- **Überschreibungen je Ablauf und Knoten (Pro)**: Verwalten Sie Kanal- und Textüberschreibungen auf Freigabe- und Knotenebene gemeinsam im Tab **Notifications** des Designers, wobei Knotenregeln Vorrang vor Ablaufregeln haben. Community zeigt die Standardkanäle der Anwendung und aktiven Ereignisse im Tab **Notifications** der Version schreibgeschützt an.

### Integrierte Benachrichtigungsereignisse

| Benachrichtigung (Ereignisschlüssel) | Wann gesendet | Empfänger | Knoten-Überschreibung (Pro) |
| --- | --- | --- | --- |
| New task (`todo`) | Eine Aufgabe wird bearbeitbar, einschließlich nächster sequenzieller Mitzeichner, Weiterleitung oder Zuweisung | Bearbeiter der Aufgabe | Approval, Handling |
| Reminder (`urge`, Pro) | Eine Erinnerung wird protokolliert | Erinnerter Bearbeiter | Approval, Handling |
| Missing assignee (`unassigned`, Pro) | Kein Bearbeiter gefunden und der Ablauf übergibt an Administratoren | Freigabe-Administratoren | Approval, Handling |
| Copy (`cc`) | Ein Kopieknoten versendet Kopien | Personen in Kopie | Copy |
| Approved (`approved`) | Antrag genehmigt | Antragsteller | — |
| Rejected (`rejected`) | Antrag abgelehnt | Antragsteller | — |
| Returned for changes (`returned`) | Antrag zur Überarbeitung an Antragsteller zurückgewiesen | Antragsteller | — |
| Terminated (`terminated`) | Antrag von einem Administrator abgebrochen | Antragsteller | — |

- Vom Antragsteller ausgelöstes Zurückziehen oder Stornieren versendet keine Ergebnisbenachrichtigung.
- Zum Hinzufügen eigener Benachrichtigungsereignisse (etwa Fristerinnerungen oder Hinweise zu benutzerdefinierten Aktionen) siehe [Entwickeln › Benutzerdefinierte Benachrichtigungsereignisse registrieren](../../../develop/app/approvals/extensions.md#benutzerdefinierte-benachrichtigungsereignisse).

### Vorlagenvariablen und Feldsichtbarkeit

Benachrichtigungstitel und -texte unterstützen dynamische Platzhalter:

- **Antrags- und Schrittmetadaten**: `{{document.title}}`, `{{document.documentNo}}` (fällt auf `#<ID>` zurück, wenn kein Nummernformat festgelegt ist), `{{approval.name}}`, `{{node.name}}`, `{{action.comment}}`, `{{document.url}}` und `{{actor.nickname}}`.
- **Formularfelder**: `{{values.<field>}}`, beschränkt auf die für den Empfänger in diesem Schritt sichtbaren Felder; für den Empfänger verborgene Felder erscheinen niemals in der Benachrichtigung.
- **Lokalisierung und Sprachschlüssel**: Jeder Empfänger erhält die Vorlage in seiner bevorzugten Sprache (pro Sprache getrennt gespeichert); behalten Sie beim Umbenennen oder Verschieben von Knoten bestehende Sprachschlüssel bei, damit Überschreibungen auf Knotenebene zugeordnet bleiben.

### Ablauf- und knotenbezogene Benachrichtigungsüberschreibungen

<span class="edition-badge professional" title="Verfügbar in der Professional- und Enterprise-Edition">Professional+</span>

Alle Benachrichtigungsüberschreibungen auf Freigabe- und Knotenebene werden zentral im obersten Tab **Notifications** des Designers verwaltet (das Knotenpanel besitzt keinen eigenen Notifications-Tab mehr; stattdessen zeigt der untere Bereich des Knoten-Tabs **Settings** eine kompakte Übersicht **Notification settings**, die direkt zur passenden Regel-Seitenleiste springt):

- **Zustellkanäle**: Über eine dreistufige Richtlinienkarte wählen Sie **Use application defaults**, **Specify channels for this approval** oder **Turn off all notifications** (gespeicherte Regeln bleiben für ein späteres Wiedereinschalten erhalten). Darunter lassen sich über aktive Ereignis-Badges die globalen Standardtexte vorschauen oder mit einem Klick eigene Regeln anlegen.
- **Benutzerdefinierte Regeln**: Eine kompakte Tabelle listet alle Überschreibungen auf Freigabe- und Knotenebene an einer Stelle auf. Beim Bearbeiten einer Regel öffnet sich rechts eine Seitenleiste, in der Kanäle (der Freigabe folgen / Kanäle festlegen / nicht senden) und Nachrichtentext getrennt konfiguriert werden – standardmäßig als **Shared (all channels)**-Text mit optionalen kanalbezogenen Tabs (z. B. **Email**) und einer Live-Kanalvorschau darunter (E-Mails hängen den Dokumentlink automatisch an, wenn sie gemeinsamen Text ohne `{{document.url}}` übernehmen). Speichern Sie jede Sprache separat.

![Der Tab Notifications: oben die Richtlinienkarte für Zustellkanäle und aktive Ereignis-Badges, darunter eine einheitliche Tabelle Custom rules für Überschreibungen auf Freigabe- und Knotenebene](https://static-docs.nocobase.com/v3/manual/foundation/approvals/designer-notifications-20261231.webp)

![Seitenleiste für benutzerdefinierte Benachrichtigungsregeln: Konfiguration von Zustellkanälen, gemeinsamem oder kanalspezifischem Text und Live-Kanalvorschau](https://static-docs.nocobase.com/v3/manual/foundation/approvals/designer-notification-drawer-20261231.webp)
