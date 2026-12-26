---
title: Diagnoseprotokolle
metaDescription: Exportieren Sie automatisch geschwärzte Server- und Runtime-Protokolle aus der Studio-Weboberfläche oder über die nb-studio CLI nach Zeitraum und Log-Level und führen Sie Zeitleisten lokal für die Fehleranalyse zusammen.
---

Bei API-Fehlern, fehlgeschlagenen Aufgabenläufen oder getrennten Runtimes müssen Administratoren sich nicht per SSH auf jedem Server und Runner einloggen, um Protokolldateien zusammenzusuchen. Unter **Settings › Diagnostics › Logs** – oder über `nb-studio logs export` – packen und laden Sie automatisch geschwärzte Server- und Runtime-Protokolle in einem Schritt herunter.

![Geschwärzte Diagnosepakete nach Zeitraum, Servermodul, Runtime und Log-Level unter Settings › Diagnostics › Logs exportieren](https://static-docs.nocobase.com/v3/studio/logs-en-20261225.webp)

## Serverprotokolle exportieren

Mitglieder mit Berechtigung für Diagnoseprotokolle (**Admin**, **Owner**, **System Admin** oder eine benutzerdefinierte Rolle mit Exportrecht) können direkt unter **Settings › Diagnostics › Logs** ein `.tar.gz`-Diagnosearchiv herunterladen:

1. **Datumsbereich auswählen**: Wählen Sie Start- und Enddatum in Ihrer lokalen Zeitzone (Standard: der vergangene Tag; die maximale Spanne wird durch `logging.file.retentionDays` begrenzt, standardmäßig 7 Tage).
2. **Server-Protokollquellen auswählen**:
   - **Application logs**: Serverstart, Aufgabenverteilung, Orchestrierung, Hintergrundjobs und Fehler-Stacktraces.
   - **Request logs**: HTTP-API-Statuscodes, Latenzen und Request-IDs.
3. **Minimales Log-Level wählen**: Standardmäßig **All**, oder filtern Sie auf `warn`, `error` und höher, um die Ausgabe einzugrenzen. Fehlgeschlagene Anfragen mit Request-ID bleiben auch bei gesetztem Filter erhalten.
4. Klicken Sie auf **Export**, um das `.tar.gz`-Archiv direkt in Ihren Browser zu streamen. Der Exportdialog zeigt den Live-Status je Quelle an (Sammeln, abgeschlossen, gekürzt usw.). Das Schließen des Dialogs unterbricht den Download nicht.

Jede Studio-Instanz erlaubt maximal 2 gleichzeitige Protokollexporte; weitere Anfragen fordern Sie auf, es kurz darauf erneut zu versuchen. Der Export erfordert eine interaktive Benutzeranmeldung – API-Schlüssel und Runner-Zugangsdaten sind für den Export von Diagnoseprotokollen nicht zugelassen.

## Runtime-Protokolle exportieren

Auf derselben Seite können Sie eine oder mehrere **Runtimes** auswählen, um das Hauptprotokoll jedes Runners zusammen mit den Aufgabenlauf-Protokollen des gewählten Zeitraums zu bündeln:

- **Sichtbarkeitsbereich**: Die Liste umfasst die **gemeinsamen Runtimes** des Workspace sowie die **eigenen persönlichen Runtimes** der exportierenden Person (einschließlich aktuell offline befindlicher Runtimes, wobei von Offline-Maschinen keine Protokolle live abgerufen werden können).
- **Status je Runtime**: Während des Exports meldet Studio den Sammelstatus jedes Runners – etwa in Warteschlange, warte auf Antwort, Upload läuft, abgeschlossen, gekürzt, offline, Zeitüberschreitung, nicht unterstützte Version oder Größenlimit überschritten.
- **Keine Filterung nach einzelner Aufgabe**: Runtime-Protokolle werden für den gesamten gewählten Datumsbereich erfasst, nicht auf eine einzelne Aufgabe gefiltert, und enthalten keine rohen Konversations-Event-Streams aus der Datenbank.

Alternativ exportieren Sie Server- und Runtime-Protokolle direkt im Terminal über eine per Browser-Geräteanmeldung authentifizierte `nb-studio`-CLI-Sitzung:

```bash
# Serverprotokolle und alle zugänglichen Runtime-Protokolle der letzten 3 Tage exportieren
nb-studio logs export --days 3 --out studio-logs.tar.gz

# Nach exaktem Zeitraum, minimalem Log-Level und einer bestimmten Runtime filtern
nb-studio logs export --since 2026-11-14 --until 2026-11-16 --app-log --runner shared --level warn --out studio-logs.tar.gz
```

## Zeitleisten zur Ursachenanalyse zusammenführen

Sobald das Diagnosearchiv vorliegt, führen Sie Serverprotokolle und Protokolle mehrerer Runner lokal mit `nb-studio logs timeline` chronologisch in einer einzigen JSONL-Datei zusammen – optional gefiltert nach Request-ID oder Log-Level:

```bash
nb-studio logs timeline studio-logs.tar.gz --out timeline.jsonl --level warn --request-id <request-id>
```

`nb-studio logs timeline` arbeitet vollständig offline – es verbindet sich nicht mit Studio und liest keine Anmeldedaten ein. Für die schichtübergreifende Fehleranalyse bewährt sich folgender Ablauf:

1. **Request-ID erfassen**: Erscheint in Studio eine Fehlermeldung, klicken Sie auf **Copy request ID** und notieren Sie Aufgabenschlüssel, beteiligte Runtime und Zeitstempel.
2. **Exportieren und Zeitleiste zusammenführen**: Exportieren Sie ein Diagnosepaket für das betreffende Datum und führen Sie `nb-studio logs timeline ... --request-id <request-id>` aus, um HTTP-Anfrage, Dispatch-Ereignisse und Runner-Ausführung nebeneinander zu prüfen.
3. **An einen lokalen Coding-Agenten zur Vier-Ebenen-Analyse übergeben**: Legen Sie das geschwärzte Archiv oder `timeline.jsonl` in einem lokalen Verzeichnis ab und lassen Sie Ihren lokalen Coding-Agenten (verbunden mit Studio und Runner-SSH) alle vier Protokollebenen korrelieren, um die Ursache einzugrenzen. Siehe [Studio mit einem lokalen Agenten betreiben](local-agent-ops.md).

## Schwärzung und Aufbewahrung

Studio schwärzt Server- und Runtime-Protokolle automatisch, bevor das Archiv ausgeliefert wird. Alle exportierten Daten werden ausschließlich auf den lokalen Rechner der ausführenden Person heruntergeladen und niemals extern übermittelt.

### Archivstruktur und Schwärzungsgrenzen

- **Verzeichnisstruktur**: Beim Entpacken enthält das Paket `server/` (Anwendungs- und Anfrageprotokolle des Servers), `runners/<runtime-name>/` (runnerbezogene Protokolle und Umgebungsübersichten), `environment.json` sowie `manifest.json` (mit Status je Quelle, Daten, Byte-Größen, fehlenden Tagen und eventuellen Kürzungshinweisen).
- **Schwärzungsgrenzen**: Secrets, Tokens, Passwörter und Zugangsdatendateien werden niemals exportiert. `environment.json` enthält ausschließlich Versionsnummern, Datenbankdialekt, OS- und Node.js-Versionen, Plugin-Listen sowie boolesche Feature-Flags – niemals konkrete Konfigurationswerte.
- **Export-Größenlimits**: Jeder Export ist auf insgesamt 300 MiB begrenzt (maximal 100 MiB pro Server-Protokollquelle und 20 MiB pro Runtime). Überschreitungen werden automatisch gekürzt und in `manifest.json` dokumentiert.

### Aufbewahrungsrichtlinie

Aufbewahrungsdauer und Speicherplatzlimits für Serverprotokolle werden unter `logging.file` in `config.yml` gesteuert (Standard: `7` Tage Aufbewahrung, `10` MiB pro Datei, `500` MiB gesamt) und lassen sich über `LOG_RETENTION_DAYS` und `LOG_MAX_TOTAL_MB` überschreiben. Siehe [Konfigurationsreferenz](../reference/config.md). Zum direkten Verfolgen von Runner-Protokollen auf einer Runner-Maschine siehe die [nocobase-runner CLI-Referenz](../reference/runner.md).
