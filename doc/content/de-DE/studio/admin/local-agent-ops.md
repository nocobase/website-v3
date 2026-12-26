---
title: Studio mit einem lokalen Agenten betreiben
metaDescription: Verbinden Sie einen lokalen Coding-Agenten über nb-studio und SSH gleichzeitig mit NocoBase Studio und allen Runner-Hosts für Bereitstellung, Flottenprüfungen, Protokollanalysen, Tuning und Störungsbehebung.
---

Sobald Ihr Team mehr Projekte und Runner-Hosts in NocoBase Studio betreibt, treten drei typische Betriebsprobleme rasch zutage:

- Eine Aufgabe stockt oder schlägt fehl, und auf den ersten Blick ist unklar, ob sie in der Warteschlange steht, ein Modell-Ratenlimit erreicht, eine Codeprüfung fehlschlägt oder ein Runner-Host einen OOM-Kill auslöst.
- Online-Status, Parallelitätslast, freien Speicherplatz, Tool-Authentifizierung und Fehlerprotokolle über mehrere Runner-Hosts hinweg manuell zu prüfen, kostet viel Zeit.
- Das Einrichten neuer Runner, das Bereinigen von Workspaces oder das Ausrollen von Betriebssystem-Tuning zwingt zum ständigen Wechsel zwischen Studio-Oberfläche und SSH-Terminals – langsam und fehleranfällig.

Der effizienteste Weg für den Studio-Betrieb besteht nicht darin, CLI-Flags auswendig zu lernen. Verbinden Sie stattdessen **Ihren lokalen Coding-Agenten (Claude Code, Codex, OpenCode oder vergleichbare Tools) auf Ihrer Workstation gleichzeitig mit NocoBase Studio und jedem Runner-Host**, sodass er Bereitstellung, Flottenprüfungen, Protokollanalysen, System-Tuning und schnelle Gegenmaßnahmen an einer Stelle übernimmt.

Wenn Sie als Teammitglied lediglich zugewiesene Aufgaben einsehen, Anforderungen einreichen und Fortschritte im lokalen Terminal verfolgen möchten, lesen Sie [Studio in einem lokalen Coding-Agenten nutzen](../join/local-agent.md).

## Lokale Ops-Konsole in drei Schritten einrichten

Mit drei Schritten übernimmt Ihr lokaler Coding-Agent den Großteil der täglichen Administration:

1. **Mit NocoBase Studio verbinden**: Klicken Sie rechts oben in Studio auf Ihren Avatar, wählen Sie **Use Studio in an agent** und senden Sie den erzeugten Einrichtungsbefehl an Ihren lokalen Coding-Agenten. Dieser installiert die passende `nb-studio`-CLI, schließt die Browser-Anmeldung ab und richtet den offiziellen Skill `nb-studio-cli` ein.
2. **Mit allen Runner-Hosts verbinden**: Geben Sie Ihrem lokalen Agenten die SSH-Adressen, Benutzernamen, Ports und Schlüsselpfade Ihrer Runner-Hosts (einschließlich neu aufgesetzter Maschinen). Lassen Sie ihn `~/.ssh/config` mit kurzen Aliasen passend zu den Studio-Runtime-Namen (etwa `runner-1`, `runner-2`, `runner-3`) strukturieren und die passwortlose SSH-Verbindung zu jedem Host testen.
3. **Basisprüfung ausführen oder neue Hosts einrichten**: Teilen Sie diese Seite sowie [Runtime-Tuning](../configure/runtime-tuning.md) mit Ihrem lokalen Agenten und beauftragen Sie ihn mit einer schreibgeschützten Flottenprüfung oder der Einrichtung neuer Hosts:

```prompt
Ich bin mit Studio verbunden. Lies https://docs.nocobase.com/de-DE/studio/admin/local-agent-ops/, richte den SSH-Zugriff auf unsere Runner-Hosts ein und führe eine Basisprüfung durch:
1. Aktualisiere ~/.ssh/config mit Aliasen, die exakt unseren Studio-Runtime-Namen entsprechen (z. B. runner-1, runner-2, runner-3), und teste die passwortlose SSH-Verbindung zu jedem Host: <Host-Adressen, Benutzernamen und Schlüsselpfade>.
2. Falls ein Host noch nicht initialisiert ist, warte auf meinen Runtime-Installationsbefehl und meine Tool-Liste, damit du die Tools installieren, mich durch die Anmeldung führen und den Runner aus der Ferne registrieren kannst.
3. Sobald alle Hosts erreichbar sind, führe eine rein lesende Flottenprüfung durch und fasse Online-Status, Parallelitätslast, Systemressourcen, Tool-Authentifizierung und aktuelle Fehlerprotokolle zusammen.
Bleibe zunächst strikt schreibgeschützt. Bevor du Pakete installierst, Dienste neu startest, Daten löschst oder die Systemkonfiguration änderst, lege mir deinen Plan vor und warte auf meine Bestätigung.
```

## Studio und Runner-Hosts gemeinsam verbinden

Ein lokaler Coding-Agent kann Störungen vom Symptom bis zur Ursache zurückverfolgen, weil er im selben Konversationskontext Zugriff auf Studio und jeden einzelnen Runner-Host besitzt:

::figure studio-local-ops-console | Ein lokaler Coding-Agent verbindet sich über die nb-studio CLI mit Studio und direkt per SSH mit allen Runner-Hosts

| Ziel | Mechanismus | Möglichkeiten |
| --- | --- | --- |
| Studio-Server | `nb-studio`-CLI + offizieller Skill `nb-studio-cli` | Aufgabenfortschritt, Routing von Lead-Agent und Ausführungs-Agenten, Runtime-Online-Status, Parallelitäts-Slots, Tool-Authentifizierung und freien Speicherplatz prüfen; zusammengeführte Diagnoseprotokolle exportieren; Kontingent- oder Nicht-verfügbar-Sperren von Modellen zurücksetzen; Bug-Aufgaben anlegen und kommentieren. |
| Runner-Hosts | Passwortloses SSH mit standardisierter `~/.ssh/config` (in privaten Netzen über VPN, Tailscale oder WireGuard) | Runner-Daemon-Logs, laufspezifische Logs, `journalctl`-Speicherspitzen, Kernel-OOM-Einträge, laufende Prozessbäume und Workspaces auslesen; nach Bestätigung Betriebssystem-Tuning anwenden, verwaiste Prozesse beenden oder Speicherplatz freigeben. |

## Mit Studio verbinden

Stellen Sie sicher, dass **Node.js 24+**, **npm** und mindestens ein lokaler Coding-Agent auf Ihrer Workstation installiert sind.

1. Melden Sie sich in Studio an, klicken Sie rechts oben auf Ihren Avatar und wählen Sie **Use Studio in an agent**.
2. Kopieren Sie die einzeilige Einrichtungsanweisung und fügen Sie sie in Ihren lokalen Coding-Agenten ein.
3. Der Agent lädt die passende `nb-studio`-CLI von Ihrer Studio-Instanz herunter und öffnet eine Autorisierungsseite im Browser. Prüfen Sie den Code und geben Sie den Zugriff frei; anschließend verifiziert der Agent mit `whoami` Ihre Identität und installiert den Skill `nb-studio-cli`.

![Die von Studio erzeugte Einrichtungsanweisung kopieren und an den lokalen Coding-Agenten senden](https://static-docs.nocobase.com/v3/studio/local-agent-connect-en-20261225.webp)

- **Sichere Speicherung von Zugangsdaten**: Anmeldedaten landen im Schlüsselbund des Betriebssystems statt in Klartextdateien, und die CLI übernimmt strikt die Berechtigungen Ihres Kontos.
- **Dynamische Befehlserkennung**: Die verfügbaren `nb-studio`-Befehle passen sich an die Serverversion und Ihre Berechtigungen an. Mit installiertem Skill prüft der Agent zunächst `nb-studio --help` sowie `nb-studio docs <command>` und nutzt `--json` für strukturierte Ausgaben.
- **Mehrere Umgebungen und Updates**: Wenn Sie sowohl Staging- als auch Produktivinstanzen von Studio betreiben, wechseln Sie Profile oder übergeben Sie `--profile` explizit, und führen Sie nach einem Studio-Upgrade `nb-studio update` aus:

```bash
nb-studio profile list
nb-studio profile use <profile-name>
nb-studio --profile <profile-name> runtime list --json
nb-studio update
```

### Hilfreiche `nb-studio`-Betriebsbefehle

Sie müssen diese Befehle nicht manuell eintippen – wenn Sie wissen, welche Möglichkeiten existieren, können Sie Ihren Agenten gezielt anweisen (die vollständige Befehlsübersicht finden Sie in der [nb-studio CLI-Referenz](../reference/cli.md)):

| Ziel | Befehl |
| --- | --- |
| Aktuelle Identität sowie vorhandene oder fehlende Berechtigungen prüfen | `nb-studio whoami --json`, `nb-studio whoami --missing` |
| Alle Runtimes mit Status, Slots, Tool-Auth und Speicherplatz auflisten | `nb-studio runtime list --json` |
| Letzte Läufe auf einer Runtime einsehen | `nb-studio runtime runs <runtime-id> --json` |
| Aktive Arbeiten und Workspace-Speicherbedarf auf einer Runtime prüfen | `nb-studio runtime work <runtime-id>`, `nb-studio runtime workspaces <runtime-id>` |
| Agenten-Routing und Konfiguration des Lead-Agenten prüfen | `nb-studio agent list --json`, `nb-studio project-manager get --json` |
| Behobene Kontingent- oder Modell-Sperren zurücksetzen | `nb-studio runtime quota clear ...`, `nb-studio runtime model clear ...` |
| Diagnoseprotokolle für Studio und einen bestimmten Runner exportieren | `nb-studio logs export --out diag.tar.gz --days 1 --runner runner-1` |
| Diagnosearchiv in eine einheitliche JSONL-Zeitleiste zusammenführen | `nb-studio logs timeline diag.tar.gz --request-id <request-id>` |

## Direktes SSH zu Runner-Hosts konfigurieren

Die Statusansicht von Studio zeigt nicht immer Fehler auf Betriebssystemebene wie Kernel-OOM-Kills, Thread-Limit-Fehler (`EAGAIN`), verwaiste Dev-Server im Arbeitsspeicher oder Verzeichnisberechtigungsprobleme an. Über passwortloses SSH kann Ihr lokaler Agent einen Studio-Lauf direkt bis auf den Host verfolgen.

Halten Sie sich bei der SSH-Konfiguration an drei Konventionen:

- **Studio-Runtime-Namen exakt spiegeln**: Vergeben Sie in `~/.ssh/config` für jeden Host genau denselben Alias wie unter **Agent Management › Runtimes** (z. B. `runner-1`, `runner-2`, `runner-3`), damit der Agent bei Warnmeldungen sofort auf den richtigen Host wechseln kann.
- **Dedizierter Schlüssel und Keepalives**: Verwenden Sie einen eigenen `ed25519`-Schlüssel, `IdentitiesOnly yes` und `ServerAliveInterval 30`, um Verbindungsabbrüche bei Prüfungen zu vermeiden.
- **Privates Netzwerk**: Verbinden Sie sich mit internen oder im Büro betriebenen Runnern über Unternehmens-VPN, Tailscale oder WireGuard – exponieren Sie SSH niemals direkt im öffentlichen Internet.

Beispiel für `~/.ssh/config`:

```text
Host runner-1
    HostName <runner-1-host-or-ip>
    User <runner-user>
    IdentityFile ~/.ssh/id_ed25519
    IdentitiesOnly yes
    StrictHostKeyChecking accept-new
    ServerAliveInterval 30
    ServerAliveCountMax 6

Host runner-2
    HostName <runner-2-host-or-ip>
    User <runner-user>
    IdentityFile ~/.ssh/id_ed25519
    IdentitiesOnly yes
    StrictHostKeyChecking accept-new
    ServerAliveInterval 30
    ServerAliveCountMax 6

Host runner-3
    HostName <runner-3-host-or-ip>
    User <runner-user>
    IdentityFile ~/.ssh/id_ed25519
    IdentitiesOnly yes
    StrictHostKeyChecking accept-new
    ServerAliveInterval 30
    ServerAliveCountMax 6
```

## Vier Protokollebenen für die Fehleranalyse

Die Gliederung der Studio- und Runner-Protokolle in vier Ebenen beschleunigt die Ursachenanalyse für Menschen und Agenten gleichermaßen:

| Ebene | Zugriff | Typischer Einsatz |
| --- | --- | --- |
| L1 Einheitliche Zeitleiste | `nb-studio logs export` + `nb-studio logs timeline` | Führt Studio-Server- und Runner-Protokolle in einer einzigen JSONL-Zeitleiste zusammen, um eine Anfrage oder Aufgabenübergabe hostübergreifend nachzuverfolgen (siehe [Diagnoseprotokolle](logs.md)). |
| L2 Runner-Daemon-Protokolle | Remote `~/.nocobase-runner/logs/runner.YYYY-MM-DD.000000.log` (oder `nocobase-runner logs`) | Heartbeat-Ausfälle, Claim-Timeouts, Worker-Exit-Codes, geplante GC-Läufe und Cache-Bereinigungen. |
| L3 Laufbezogene Protokolle | Remote `~/.nocobase-runner/logs/runs/YYYY-MM-DD/<runId>.log` | Repository-Checkout, Branches und Submodule, Übergabe von Tool-Zugangsdaten und Fehler einzelner Agentenprozesse. |
| L4 OS- und Kernel-Protokolle | Remote `journalctl --user -u nocobase-runner`, `dmesg` | cgroup-Speicher- und Swap-Spitzen, Kernel-OOM-Killer-Ereignisse, Service-Exit-Codes und Neustartzähler. |

<span id="common-operations"></span>

## Häufige Betriebsaufgaben

Sobald Studio und SSH verbunden sind, können Sie diese sechs Routineaufgaben in normalem Deutsch an Ihren lokalen Coding-Agenten übergeben.

### Neue gemeinsame Runtime bereitstellen

```prompt
Richte den neuen Host runner-3 als gemeinsame Runtime für NocoBase Studio ein:
1. Installiere unsere benötigten Coding-Tools (<z. B. Claude Code, Codex, OpenCode, Antigravity CLI>) unter dem Runner-Service-Benutzer und prüfe, ob alle im PATH des Hintergrunddienstes liegen.
2. Führe die Anmeldung bzw. Einrichtung der Zugangsdaten für jedes Tool durch – sobald eine Browser-Autorisierung oder ein Einmalcode nötig ist, sende mir den Link und die Schritte.
3. Installiere, registriere und starte nocobase-runner mit diesem Befehl: <Installationsbefehl aus Agent Management › Runtimes › Add runtime einfügen>.
4. Wende das Betriebssystem- und systemd-Tuning aus https://docs.nocobase.com/de-DE/studio/configure/runtime-tuning/ an (liste vorab alle geplanten Änderungen zur Freigabe auf) und prüfe anschließend mit nb-studio runtime list, dass runner-3 online ist und alle Tools angemeldet sind.
```

### Flottenweiter Gesundheitscheck

```prompt
Prüfe alle aktiven gemeinsamen Runtimes (runner-1, runner-2, runner-3) sowohl über nb-studio als auch per SSH:
1. Studio-Seite: Online-Status, Parallelitäts-Slots vs. aktive Läufe, aktivierte Tools und Anmeldestatus, freier Speicherplatz.
2. Host-Seite: CPU-Last, RAM- und Swap/ZRAM-Auslastung, Festplattenbelegung sowie etwaige OOM-Kills oder Dienstneustarts der letzten 24 Stunden.
3. Konfigurationsabweichungen: Prüfe, ob systemd-Speicherlimits, OOMPolicy, Thread-Limits, TasksMax und NODE_OPTIONS auf allen Hosts identisch sind.
Gib eine Übersichtstabelle aus, die Auffälligkeiten oder Abweichungen hervorhebt. Rein lesend – nichts verändern.
```

### Stockende oder fehlgeschlagene Aufgabe analysieren

```prompt
Aufgabe PM-123 macht seit einiger Zeit keinen Fortschritt mehr. Analysiere das Problem rein lesend, ohne den Aufgabenstatus zu verändern:
1. Lies mit nb-studio die Aufgabendetails, Kommentare und letzten Läufe aus und ermittle, welche Runtime zuständig war.
2. Exportiere bei Bedarf die heutigen Diagnoseprotokolle für diese Runtime und filtere sie mit logs timeline.
3. Verbinde dich per SSH mit dem Runtime-Host und prüfe das laufspezifische Protokoll, den Workspace-Zustand sowie den aktiven Prozessbaum.
Sage mir, ob die Ursache eine Codeprüfung, ein Modell-Ratenlimit oder ein Ressourcenproblem auf dem Host ist, und empfiehl die nächsten Schritte.
```

### Runtime-Tuning über alle Hosts ausrollen

Nutzen Sie [Runtime-Tuning](../configure/runtime-tuning.md), um Betriebssystem- und systemd-Einstellungen über Ihre gesamte Flotte hinweg anzugleichen:

```prompt
Vergleiche runner-1, runner-2 und runner-3 mit https://docs.nocobase.com/de-DE/studio/configure/runtime-tuning/ und melde fehlende Betriebssystem- oder systemd-Tuning-Einstellungen je Host.
Zeige zunächst den Diff pro Host sowie die exakten Dateiinhalte an. Nach meiner Bestätigung wende die Änderungen an, lade die Dienste neu und verifiziere, dass jede Einstellung wirksam ist.
```

### Schnelle Störungsbehebung

- **Knapper Speicherplatz**: Lassen Sie den Agenten `nb-studio runtime workspaces <id>` ausführen, um große oder noch nicht gepushte Workspaces aufzuspüren, prüfen Sie die Bereinigung auf dem Host vorab mit `nocobase-runner gc` und führen Sie nach Ihrer Freigabe `nocobase-runner gc --ended --apply` aus.
- **Verwaiste Dev- oder Testprozesse**: Lassen Sie den Agenten per SSH Prozesse identifizieren, die noch zu abgeschlossenen Workspaces gehören (z. B. liegengebliebene `vite`-, `tsx`- oder Test-Runner-Prozesse), und gezielt nur diesen Prozessbaum beenden, ohne andere aktive Läufe auf demselben Host zu stören.
- **Kontingent- oder Modellsperren aufheben**: Sobald Tool-Authentifizierung oder Kontingent auf dem Host wiederhergestellt sind, setzt der Agent per `nb-studio runtime quota clear` oder `nb-studio runtime model clear` die Planung sofort wieder fort.

### Bug-Aufgabe direkt aus einer Analyse anlegen

Deckt die Fehleranalyse einen Bug im Projektcode, in Build-Skripten oder im Plattform-Setup auf, legen Sie die Aufgabe direkt aus derselben Konversation heraus an:

```prompt
Bereinige die eben gefundenen Fehlerprotokolle und Reproduktionsschritte von sensiblen Daten und erstelle dann mit nb-studio eine Bug-Aufgabe im passenden Projekt (belasse sie in der Planung – noch nicht starten), damit das Agenten-Team von Studio sie beheben kann.
```

## Sicherheit und Betriebsdisziplin

Halten Sie vier Leitplanken ein, wann immer ein lokaler Coding-Agent Ihre Flotte betreibt:

1. **Zuerst lesen, jede Änderung bestätigen**: Statusprüfungen, Protokollexporte und Ursachenanalysen lassen sich bedenkenlos sofort ausführen. Verlangen Sie stets eine Vorschau und Ihre ausdrückliche Freigabe, bevor `nocobase-runner.service` neu gestartet (unterbricht laufende Aufgaben), `gc --apply` ausgeführt, `/etc/sysctl.d` bearbeitet, Parallelitätslimits geändert oder Zugangsdaten widerrufen werden.
2. **Geheimnisse schwärzen**: Host-Umgebungsvariablen und Konfigurationsdateien können Modellzugangsdaten oder API-Schlüssel enthalten. Weisen Sie den Agenten ausdrücklich an, Tokens, Secrets, Passwörter und interne Privatadressen zu schwärzen, bevor er Ausgaben zusammenfasst oder Studio-Aufgaben erstellt.
3. **Aktives Profil prüfen**: Ist Ihre Workstation sowohl mit Staging- als auch mit Produktivinstanzen verbunden, prüfen Sie vor Befehlen `nb-studio whoami` oder übergeben Sie `--profile` explizit.
4. **Persönliche Zugangsdaten nicht auf gemeinsame Hosts kopieren**: Ihr lokales `nb-studio` speichert Ihre persönlichen Administrator-Zugangsdaten. Behalten Sie es ausschließlich auf Ihrer eigenen Workstation und kopieren Sie es niemals auf gemeinsame Runner-Hosts.

Sobald Ihre lokale Ops-Konsole einsatzbereit ist, fahren Sie mit [Ihr erstes Projekt vorbereiten](../setup/new-project.md) fort oder wechseln Sie zu [Runtime-Tuning](../configure/runtime-tuning.md), um Ihre Produktiv-Runner zu härten und mehrere Coding-Tools gemeinsam auf einem Host zu betreiben.
