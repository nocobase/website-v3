---
title: Versionen und Releases
description: Erfahren Sie, was eine Freigabeversion umfasst, wie Sie Freigaben aktivieren, vor dem Livegang prüfen, Versionen wechseln, zurücksetzen und löschen, per Git in alle Umgebungen ausliefern und Online-Änderungen zurücksynchronisieren.
---

NocoBase 3 bündelt Formularfelder, Knotenberechtigungen, Ablaufdiagramm, Bearbeiterregeln, abweichende Benachrichtigungen und Geschäftsdaten-Hooks jeder Freigabe in einer eigenständigen Version.

Wenn eine Freigabe geändert wird, fließen die Änderungen in eine neue Version, ohne die laufende zu beeinträchtigen – ein Administrator prüft und aktiviert sie gezielt. Bereits gestartete Anträge laufen nach ihrer ursprünglichen Version zu Ende.

<span id="version-states"></span>
## Versionsstatus

Eine Freigabe kann mehrere Versionen umfassen:

| Status | Bedeutung |
| --- | --- |
| Current | Neue Anträge folgen dieser Version; es ist stets nur eine Version aktiv |
| Candidate | Einsatzbereit, noch nicht als aktuelle Version aktiviert |
| Used | Hat bereits Anträge erhalten; nicht mehr bearbeitbar, aber wiederverwendbar |

Sobald zu einer Version ein Antrag eingegangen ist, lässt sie sich nicht mehr bearbeiten. Laufende Anträge folgen ihren Regeln bis zum Abschluss, und die Regeln abgeschlossener Anträge bleiben nachvollziehbar. Wenn Änderungen nötig sind:

- **Pro**: Klicken Sie auf **Copy as new version** und bearbeiten Sie die Kopie.
- **Community**: Lassen Sie einen lokalen Agenten die Freigabe im Repository ändern. Ein erneutes Release erzeugt eine neue Kandidatenversion.

![Versionsverlauf: V2 ist ein Entwurf, der auf seine Aktivierung wartet – mit Aktionen zum Vergleichen, Kopieren, Exportieren, Verwenden oder Löschen – und V1 ist die aktive Version](https://static-docs.nocobase.com/v3/manual/foundation/approvals/version-history-20261225.webp)

<span id="enable-an-approval"></span>
## Eine Freigabe aktivieren

**Enable** steuert, ob eine Freigabe gestartet werden darf. **Use this version** bestimmt, welcher Version neue Anträge folgen. Beide Schalter wirken unabhängig voneinander.

- Bei einer neu angelegten Freigabe ist V1 bereits die aktuelle Version. Prüfen Sie sie und klicken Sie im Kopf auf **Enable**, damit andere sie starten können. In Pro lassen sich beide Schritte verbinden, indem Sie beim Aktivieren von V1 **Also enable this approval flow** anhaken.
- Das Deaktivieren einer Freigabe stoppt ausschließlich neue Anträge. Laufende Anträge werden regulär zu Ende geführt.

![Der Pro-Bestätigungsdialog bei erstmaliger Aktivierung von V1 mit aktivierter Option Also enable this approval flow](https://static-docs.nocobase.com/v3/manual/foundation/approvals/enable-version-20261225.webp)

## Vor dem Livegang prüfen

Vergewissern Sie sich vor dem Einschalten einer neuen Version, dass sie wie gewünscht funktioniert:

- **Community**: Lassen Sie einen lokalen Agenten die Freigabe validieren und die automatisierten Tests ausführen; prüfen Sie anschließend das gemeldete Diff und die Testergebnisse.
- **Pro**: Durchlaufen Sie im Designer diese drei Schritte.

1. **Simulieren**: Geben Sie typische Beispieldaten ein, um die durchlaufenen Schritte und Bearbeiter zu prüfen. Es wird kein echter Antrag angelegt.
2. **Tests ausführen**: Öffnen Sie **More actions › Test results**, klicken Sie auf **Run tests** und stellen Sie sicher, dass alle Tests bestehen.
3. **Vergleichen**: Klicken Sie in **Version history** neben der neuen Version auf **Compare with current**, um Änderungen an Ablauf, Bearbeitern und Datenzugriffen zu prüfen.

![Vergleich von V2 mit V1: Änderungen aufgeschlüsselt nach Knoten, Einstellungen, Texten und Dateien](https://static-docs.nocobase.com/v3/manual/foundation/approvals/compare-versions-20261225.webp)

Wenn alles stimmt, klicken Sie auf **Use this version**.

<span id="switch-and-roll-back"></span>
## Wechseln und zurücksetzen

Wechseln und Zurücksetzen funktionieren identisch. Beide erfordern die Berechtigung „Manage approval flows“ und können nicht von einem Agenten ausgeführt werden:

1. Öffnen Sie **Version history** der Freigabe und suchen Sie die gewünschte Kandidaten- oder Vorgängerversion.
2. Prüfen Sie Änderungen, Bearbeiter und Testergebnisse.
3. Klicken Sie auf **Use this version** und bestätigen Sie.

Ab sofort gestartete Anträge folgen dieser Version. Ein bereits geöffnetes Startformular übernimmt sie erst nach dem Neuladen.

Vor Ihrer Bestätigung zeigt Pro an, was sich gegenüber der aktuellen Version geändert hat, welche Geschäftsdaten gelesen oder geschrieben werden und wie die letzten Tests ausgefallen sind:

![Der Pro-Bestätigungsdialog nach Klick auf Use this version mit Testergebnis und Übersicht der Änderungen gegenüber der aktuellen Version](https://static-docs.nocobase.com/v3/manual/foundation/approvals/use-version-20261225.webp)

In Community kann bei einer früheren Version mit Geschäftsdaten-Zugriff der Hinweis erscheinen, dass sie neu gebaut werden muss. Weisen Sie einen lokalen Agenten an:

```prompt
Stelle die Spesenabrechnungs-Freigabe auf den Stand von V1 wieder her, prüfe sie und baue sie neu. Ich möchte diese Version wieder aktivieren.
```

Nach dem erneuten Release aktivieren Sie die Version wie gewohnt über den Versionsverlauf.

## Versionen löschen

- Unbenutzte Kandidatenversionen lassen sich löschen – die aktuelle Version sowie Versionen mit bestehenden Anträgen hingegen nicht.
- Das Löschen einer per Deployment angelieferten Kandidatenversion verwirft diese Auslieferung dauerhaft; ein Neustart stellt sie nicht wieder her. Um sie erneut bereitzustellen, lassen Sie den Agenten eine Änderung vornehmen und neu ausliefern.
- Eine komplette Freigabe lässt sich ebenfalls löschen, sofern noch keine Anträge vorliegen. Befindet sie sich weiterhin im Repository, importiert der nächste Start sie jedoch erneut – lassen Sie sie daher vom Agenten auch dort entfernen.

<span id="git-delivery"></span>
## Git-Auslieferung

Freigaben liegen im selben Repository wie der übrige Anwendungscode und werden gemeinsam damit ausgeliefert. Beide Editionen nutzen denselben Ablauf:

1. **Ändern**: Ein lokaler Agent passt die Freigabe an, validiert und testet sie.
2. **Mergen**: Prüfen Sie Diff und Testergebnisse, committen und mergen Sie.
3. **Ausrollen**: Beim Anwendungsstart wird eine geänderte Freigabe als Kandidatenversion und eine brandneue Freigabe als V1 angelegt.
4. **Aktivieren**: Ein Mensch prüft sie in der Zielumgebung und aktiviert die Kandidatenversion bzw. schaltet die neue Freigabe frei.

Die Auslieferung folgt drei Grundregeln:

- **Alles kommt als Kandidat an**: Ein Deployment erzeugt ausschließlich Kandidatenversionen und verändert niemals die laufende Version. Unveränderte Freigaben erzeugen keine neue Version.
- **Bearbeiter bleiben umgebungsspezifisch**: Der Ablauf wird mit dem Code ausgeliefert, die Bearbeiter werden je Umgebung festgelegt.
- **Online-Änderungen zuerst zurückführen**: Synchronisieren Sie im Designer vorgenommene Änderungen vor dem nächsten Release zurück ins Repository.

### Importregeln beim Start

`pnpm build` prüft und paketiert alle Freigaben automatisch neu – Sie müssen keine Engineering-Befehle manuell ausführen (Befehle für Build und Prüfung finden Sie unter [Entwicklerreferenz › Lokale Befehle und Build-Prüfung](reference/cli.md#lokale-engineering-befehle-und-build-prüfung)). Bei jedem Start prüft die Anwendung automatisch jede Freigabe im Deployment-Verzeichnis:

- **Neue Freigabe**: wird als V1 importiert und als aktuelle Version gesetzt, bleibt aber deaktiviert.
- **Geänderte Auslieferung**: erzeugt eine neue Kandidatenversion (oder verwendet eine identische Kandidatenversion wieder), ohne die aktuelle Version zu ändern.
- **Unveränderte Auslieferung**: wird übersprungen; reine Commit- oder Test-Änderungen erzeugen keine neue Version.
- **Fehlerhafte Freigabe**: wird beim Start protokolliert; die aktuelle Version bleibt unberührt und weitere Freigaben werden normal verarbeitet.

Das Löschen einer ausgelieferten Kandidatenversion verwirft diese Auslieferung, sodass Neustarts sie nicht erneut anlegen. Pro zeigt Importergebnisse unter **Git deliveries** an; in Community prüfen Sie die Startprotokolle oder führen `nocobase-app approvals versions list <key> --json` aus.

### Auslieferungen einsehen

<span class="edition-badge professional" title="Verfügbar in der Professional- und Enterprise-Edition">Professional+</span>

Klappen Sie in **Version history** den Bereich **Git deliveries** auf, um Zeitpunkt, Commit und erzeugte Version jeder Auslieferung einzusehen. Wurde keine Version erstellt, ist dort der Grund vermerkt.

![Versionsverlauf mit aufgeklapptem Bereich Git deliveries: oben die importierten Kandidatenversionen mit V3, die auf ihre Aktivierung wartet, und darunter die aktive V2](https://static-docs.nocobase.com/v3/manual/foundation/approvals/git-deliveries-20261225.webp)

<span id="handlers-in-several-environments"></span>
### Bearbeiter in verschiedenen Umgebungen

Der Ablauf wird mit der Anwendung ausgeliefert, die konkreten Bearbeiter hingegen je Umgebung hinterlegt – etwa Testkonten in der Testumgebung und die echte Führungskraft in Produktion.

- **Rollen bevorzugen**: Bei Ein- oder Austritten passen Sie lediglich die Rollenmitgliedschaften an, nicht den Ablauf.
- **Wenn es eine konkrete Person sein muss**: In Pro wählt eine Person mit der Berechtigung „Configure approval participants“ sie im Designer der jeweiligen Umgebung aus. In Community (oder über das Terminal) weisen Sie Bearbeiter für unbenutzte Versionen über die [App-CLI](../cli-and-mcp.md) zu.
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

### Online-Änderungen synchronisieren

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

Der Agent verwendet im Hintergrund `pull`, um die Version ins Repository zu übernehmen, und `push`, um Änderungen aus dem Repository in die lokale Entwicklungsdatenbank zurückzuschreiben – Sie müssen diese Befehle nicht manuell ausführen. Wurden beide Seiten verändert, listet der Agent die Konflikte auf, damit Ihr Team entscheiden kann, welche Version Vorrang hat. Manuelle Synchronisierungsbefehle finden Sie unter [Entwicklerreferenz › Lokale Dateien mit einer Version synchronisieren](reference/cli.md#lokale-dateien-mit-einer-version-synchronisieren).
