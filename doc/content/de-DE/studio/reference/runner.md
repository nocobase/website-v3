---
title: nocobase-runner CLI-Referenz
metaDescription: Installieren und verwalten Sie den Hintergrunddienst nocobase-runner, prüfen Sie Tools und Modelle, konfigurieren Sie Umgebungsvariablen und Speicherplatzrichtlinien, lesen Sie Protokolle und aktualisieren oder deinstallieren Sie Runner.
---

`nocobase-runner` ist der Hintergrunddienst auf jedem Runtime-Rechner. Er empfängt von Studio zugewiesene Aufgaben und Sitzungen, ruft lokale Coding-Tools auf und überträgt Statusaktualisierungen sowie Protokolle in Echtzeit zurück an den Server. Verwenden Sie [nb-studio](cli.md) zur Verwaltung von Projekten und Aufgaben und `nocobase-runner` für den Betrieb des Runners selbst.

Führen Sie Befehle auf dem Runner-Rechner immer als **derselbe Systembenutzer aus, unter dem der Runner-Dienst läuft**. Jeder Befehl außer Live-Log-Streams unterstützt `--json` für strukturierte Ausgaben, und über `nocobase-runner <subcommand> --help` lassen sich alle Flags einsehen.

## Installation und Dienstverwaltung

### Registrierung und Verbindung mehrerer Studio-Instanzen

Öffnen Sie für die Ersteinrichtung in Studio **Agent management › Runtimes** und klicken Sie auf **Add runtime**, um den einzeiligen Installationsbefehl zu erzeugen. Siehe [Runtimes](../configure/runtimes.md). Ein dedizierter Team-Runner sollte mindestens **16 vCPU / 32 GB RAM / 200 GB+ Speicher** bereitstellen (lokale Tests können mit **Parallelität 2 / 8 GB RAM** starten; siehe [Hardware- und Kapazitätsplanung](../setup/hardware.md)) und in einer isolierten VM oder einem Container laufen, da der Runner Coding-Tools mit den Rechten des aktuellen Systembenutzers ausführt.

Um einen bestehenden Runner mit einer weiteren Studio-Instanz zu verbinden oder nach dem Widerruf von Zugangsdaten erneut zu koppeln, registrieren Sie ihn mit einem neuen Einmal-Token:

```bash
nocobase-runner register --server https://studio.example.com/main --token '<registration-token>'
```

| Flag | Beschreibung |
| --- | --- |
| `--server` | Studio-URL einschließlich Anwendungspfad (in der Regel `/main`) |
| `--token` | Einmaliges Registrierungstoken aus **Add runtime** in Studio |
| `--name` | Anzeigename des Runners (Standard: Hostname des Rechners) |
| `--force` | Ersetzt eine aktive Registrierung für dieselbe Studio-Instanz (bei einer widerrufenen Registrierung nicht erforderlich) |

Ein einzelner Runner kann gleichzeitig bei mehreren Studio-Instanzen registriert sein; Parallelitätsgrenzen und Tool-Allowlists werden in jeder Studio-Instanz separat auf der Seite **Runtimes** gepflegt. Läuft der Runner bereits, stoppen und starten Sie ihn nach dem Hinzufügen einer Registrierung neu, damit die neue Verbindung übernommen wird.

### Starten, Stoppen und Hintergrunddienste

Befehle für den manuellen Lebenszyklus:

```bash
nocobase-runner start               # Im Hintergrund starten (mit --foreground im aktuellen Terminal ausführen)
nocobase-runner status              # Prozessstatus, verbundene Studio-Instanzen, Parallelitätseinstellungen und aktive Läufe anzeigen
nocobase-runner stop --timeout 60   # Kontrolliert beenden (Standard-Timeout: 30s) und Studio für die Neuplanung benachrichtigen
```

Auf Produktivsystemen installieren Sie den Runner als Benutzerdienst des Betriebssystems (`launchd` unter macOS, `systemd`-Benutzerdienst unter Linux; unter Windows führen Sie die Linux-Befehle in WSL Ubuntu aus):

```bash
nocobase-runner service install --dry-run   # Vorschau der Konfiguration vor der Dienstinstallation anzeigen
nocobase-runner service install             # Hintergrund-Benutzerdienst installieren und starten
nocobase-runner service uninstall           # Dienst stoppen und Definition entfernen (Binärdatei und Daten bleiben erhalten)
```

Mit `--label` lässt sich der Dienstname anpassen. Bei der Installation übernimmt der Dienst `PATH`, Proxy-Einstellungen, CA-Zertifikate und alle per `--pass-env` angegebenen Variablen der aktuellen Shell. Wenn sich `PATH` oder Proxy-Einstellungen im Terminal ändern – oder Coding-Tools zwar in Ihrer Shell funktionieren, vom Hintergrunddienst jedoch nicht gefunden werden –, führen Sie `nocobase-runner service install` aus einem funktionierenden Terminal erneut aus.

## Tool-Erkennung und Status

Der Runner installiert und meldet Coding-Tools wie Claude Code oder Codex nicht selbstständig an. Prüfen Sie bei fehlenden Tools oder Modellen folgende Punkte als Systembenutzer des Dienstes:

1. Führen Sie `nocobase-runner status` aus und stellen Sie sicher, dass die Zielverbindung zu Studio online ist und die erkannten Tools sowie Parallelitätskontingente stimmen.
2. Prüfen Sie, ob die Coding-Tools und erforderlichen Git-Plattform-CLIs (`gh`, `glab`, `gt`, `gitee`) im `PATH` des Benutzers ausführbar und angemeldet sind.
3. Wenn Sie Tool-Pfade oder Proxy-Einstellungen angepasst haben, führen Sie `nocobase-runner service install` erneut aus und prüfen Sie den Status noch einmal.

### Zwischen mitgeliefertem und System-Node.js/pnpm wechseln

Standardmäßig stellt der Runner Agenten sein eigenes mitgeliefertes Node.js und pnpm bereit. Um stattdessen die im `PATH` des Hosts installierten Versionen zu verwenden:

```bash
nocobase-runner config set agent-tools system   # Node.js / pnpm aus dem Host-PATH verwenden
nocobase-runner config set agent-tools runner   # Mitgelieferte Versionen des Runners wiederherstellen
```

Änderungen greifen für alle danach gestarteten Aufgaben.

### Gemeldete Modelllisten anpassen

Verfügbare Modelle werden normalerweise automatisch aus dem jeweiligen Coding-Tool erkannt. Um die an Studio gemeldeten Modelle manuell zu ergänzen oder zu entfernen (hier am Beispiel von `codex` – ersetzen Sie den Namen nach Bedarf durch Ihr Tool):

| Befehl | Zweck |
| --- | --- |
| `nocobase-runner config models codex show` | Manuelle Überschreibungen und integrierte Fallback-Liste anzeigen |
| `nocobase-runner config models codex add '<model-id>'` | Eine Modell-ID zur gemeldeten Liste hinzufügen |
| `nocobase-runner config models codex remove '<model-id>'` | Ein Modell aus der gemeldeten Liste entfernen |
| `nocobase-runner config models codex reset` | Alle manuellen Überschreibungen für dieses Tool zurücksetzen |

Aktualisierungen werden beim nächsten Heartbeat an Studio übertragen. Das manuelle Hinzufügen eines Modells ändert nur die gemeldete Liste – das Konto des Coding-Tools muss weiterhin Zugriff auf dieses Modell haben.

<span id="env-and-policy"></span>
<span id="environment-variables"></span>

## Umgebungsvariablen und Richtlinien

### Runner-lokale Aufgabenvariablen konfigurieren

Speichern Sie sensible oder rechnerspezifische Variablen lokal auf dem Runner für Aufgaben, die diese anfordern. Werte verlassen den Runner niemals – Studio erhält lediglich die Variablennamen, und `env list` verbirgt Klartextwerte:

```bash
nocobase-runner env set API_BASE_URL https://api.example.com --server https://studio.example.com/main
nocobase-runner env list --server https://studio.example.com/main
nocobase-runner env unset API_BASE_URL --server https://studio.example.com/main
```

Ohne `--server` gilt die Änderung für alle auf dem Rechner registrierten Studio-Verbindungen. Übergeben Sie Geheimnisse per Standardeingabe, damit sie nicht im Shell-Verlauf landen:

```bash
printf '%s' "$SERVICE_API_KEY" | nocobase-runner env set SERVICE_API_KEY --server https://studio.example.com/main
```

Um vorhandene Shell-Variablen an den Runner-Prozess durchzureichen, geben Sie `--pass-env NAME` bei `start` oder `service install` beliebig oft an.

### Umgebungsvariablen für Runner-Verzeichnisse

| Umgebungsvariable | Beschreibung |
| --- | --- |
| `NOCOBASE_RUNNER_HOME` | Verzeichnis für Runner-Status, Registrierungen, Caches und Protokolle (Standard: `~/.nocobase-runner`) |
| `NOCOBASE_RUNNER_WORK_ROOT` | Wurzelverzeichnis für Agenten-Checkouts und Arbeitsverzeichnisse (Standard: `~/.nocobase-runner-work` oder `<HOME>-work`, wenn `NOCOBASE_RUNNER_HOME` angepasst ist) |

Status- und Arbeitsverzeichnis dürfen sich nicht überschneiden. Verwenden Sie bei `service install` und allen späteren Wartungsbefehlen konsistent dieselben Verzeichnis-Umgebungsvariablen.

### Speicherplatzschwellen und automatische Artefaktbereinigung

Konfigurieren Sie den lokalen Speicherplatzschutz und die Bereinigung wiederherstellbarer Abhängigkeiten über `nocobase-runner config set <key> <value>` (Änderungen wirken sofort ohne Neustart):

| Einstellung | Standard | Beschreibung |
| --- | --- | --- |
| `min-free-disk` | `5G` | Minimal freizuhaltender Speicherplatz (akzeptiert Größen wie `20G`, Prozentwerte wie `10%` oder `off`). Neue Aufgaben pausieren, wenn der freie Platz nach einer Bereinigung weiterhin unter dem Schwellenwert liegt |
| `artifact-ttl` | `24h` | Leerlaufzeit eines Arbeitsverzeichnisses, bevor wiederherstellbare Abhängigkeiten und Build-Ordner bereinigt werden (akzeptiert `30m`, `2d` oder `off`) |
| `artifact-patterns` | `node_modules,.next,.turbo` | Kommagetrennte Liste der regelmäßig zu bereinigenden Verzeichnisnamen; `default` stellt die Standardwerte wieder her |

Ist für die Runtime in der Studio-Oberfläche ein Speicherplatz-Schwellenwert hinterlegt (siehe [Runtime-Tuning](../configure/runtime-tuning.md)), hat die Studio-Einstellung Vorrang vor lokalem `min-free-disk`. Ein Klick auf **Restore defaults** in Studio aktiviert wieder die lokale Einstellung.

## Protokolle und Speicherplatzbereinigung

### Lokale Runner-Protokolle prüfen

Das Hauptprotokoll des Runners liegt standardmäßig unter `~/.nocobase-runner/logs/runner.log`. So lesen Sie es in Echtzeit aus:

| Befehl | Zweck |
| --- | --- |
| `nocobase-runner logs` | Die letzten 100 Zeilen des Runner-Protokolls anzeigen |
| `nocobase-runner logs --lines 200` | Eine benutzerdefinierte Zeilenanzahl anzeigen |
| `nocobase-runner logs --follow` | Neue Protokolleinträge live streamen |
| `nocobase-runner logs --run '<run-id>'` | Vollständiges Protokoll eines einzelnen Laufs anzeigen (`<run-id>` über `status` ermitteln) |

Wenn Sie Runner-Aktivitäten mit Studio-Serverprotokollen abgleichen möchten, exportieren Sie stattdessen ein automatisch geschwärztes Diagnosepaket aus Studio; siehe [Diagnoseprotokolle](../admin/logs.md).

### Alte Arbeitsverzeichnisse manuell bereinigen

Wenn der Speicherplatz knapp wird oder Sie alte Arbeitsverzeichnisse freigeben möchten, prüfen Sie vor dem Löschen immer zuerst die Vorschau:

```bash
nocobase-runner gc                    # Alle Arbeitsverzeichnisse und Bereinigungskandidaten anzeigen
nocobase-runner gc --ended --apply    # Arbeitsverzeichnisse von Aufgaben löschen, die Studio als abgeschlossen markiert
```

Weitere Filter sind `--older-than 14d` (nach Leerlaufalter) und `--subject '<task-key>'` (nach Aufgabenschlüssel). Bei Kombination mehrerer Filter müssen alle Bedingungen zutreffen.

> [!WARNING] Manuelle Bereinigung löscht Arbeitsverzeichnisse endgültig
> Arbeitsverzeichnisse abgeschlossener Aufgaben werden auch dann gelöscht, wenn sie nicht committete Dateien oder nicht gepushte Commits enthalten. Andere Arbeitsverzeichnisse mit nicht gepushten Änderungen erfordern `--force`. Aktiv genutzte Arbeitsverzeichnisse werden niemals gelöscht. Prüfen Sie die Vorschau und pushen Sie gewünschte Änderungen, bevor Sie `--apply` ausführen.

## Aktualisieren und deinstallieren

### Runner aktualisieren

Über das Setup-Skript installierte Runner aktivieren standardmäßig automatische Updates und aktualisieren sich zwischen Aufgaben passend zum verbundenen Studio-Server:

```bash
nocobase-runner update --check        # Prüfen, ob Studio eine neuere Version anbietet
nocobase-runner update                # Sofort aktualisieren und neu starten (bei mehreren Studio-Instanzen --server angeben)
nocobase-runner update --auto off     # Automatische Updates deaktivieren (--auto on zum erneuten Aktivieren; greift nach Neustart)
```

Ein manuelles `update` startet den Runner-Dienst neu und kann laufende Aufgaben unterbrechen – führen Sie es möglichst in einer Leerlaufphase aus.

### Abmelden und deinstallieren

Um die Verbindung zu einer einzelnen Studio-Instanz zu trennen:

```bash
nocobase-runner stop
nocobase-runner unregister --server https://studio.example.com/main
```

`unregister` entfernt ausschließlich lokale Zugangsdaten und löscht den Runtime-Datensatz in Studio nicht – widerrufen und löschen Sie die nicht mehr genutzte Runtime auch in Studio. Bedient der Runner weiterhin andere Studio-Instanzen, setzen Sie den Betrieb mit `nocobase-runner start` fort.

Prüfen Sie vor einer vollständigen Deinstallation den Bereinigungsumfang mit `--dry-run`:

```bash
nocobase-runner uninstall --dry-run
nocobase-runner uninstall             # Dienst stoppen und Binärdatei entfernen; Registrierungen, Protokolle und Arbeitsverzeichnisse bleiben erhalten
nocobase-runner uninstall --purge     # Zusätzlich Konfiguration, Caches, Protokolle und alle Agenten-Arbeitsverzeichnisse entfernen
```
