---
title: Runtime-Tuning
metaDescription: Dimensionieren Sie Hardware und Parallelitäts-Slots für produktive Linux-Runner, konfigurieren Sie systemd, cgroup-Speichergrenzen, ZRAM und Thread-Limits und bündeln Sie mehrere Coding-Tools auf einem Host.
---

Im Produktivbetrieb entscheidet das Tuning Ihrer Runner-Hosts unmittelbar über Parallelitätsdurchsatz, Stabilität und Hardware-Effizienz. Dabei kommt es auf zwei Schwerpunkte an:

1. **Betriebssystem- und Runner-Dienst-Tuning**: Heben Sie Thread-, Dateideskriptor- und Node.js-Heap-Limits an und kombinieren Sie cgroup-Speichergrenzen mit `OOMPolicy=continue`, damit eine einzelne aus dem Ruder laufende Aufgabe niemals sämtliche anderen Läufe auf dem Host mitreißt.
2. **Mehrere Tools auf einer Runtime bündeln**: Installieren Sie die Coding-Tools und Modelle für Koordination, Entwicklung und unabhängiges Cross-Review auf demselben Host, damit eine Aufgabe vom ersten bis zum letzten Schritt denselben Checkout, denselben Abhängigkeitsbaum und denselben Build-Cache nutzt, statt auf mehreren Maschinen kalt zu starten.

Dieser Leitfaden richtet sich an gemeinsame Runner auf dedizierten Linux-VMs oder -Servern. Grundlagen zur Einrichtung und zu den UI-Steuerelementen finden Sie unter [Runtimes](runtimes.md), die CLI-Befehle unter [nocobase-runner-Befehle](../reference/runner.md).

## Tuning mit einem lokalen Coding-Agenten automatisieren

Sie müssen sich nicht per SSH auf jedem Host einloggen und Dateien von Hand bearbeiten. Richten Sie zuerst [Studio mit einem lokalen Agenten betreiben](../admin/local-agent-ops.md) ein (mit Studio verbunden und SSH-fähig für alle Runner-Hosts) und übergeben Sie diesen Leitfaden Ihrem lokalen Coding-Agenten, damit er jeden Host schreibgeschützt prüft, den Diff vorlegt und die Änderungen nach Ihrer Freigabe anwendet und verifiziert:

```prompt
Lies https://docs.nocobase.com/de-DE/studio/configure/runtime-tuning/ und prüfe bzw. optimiere diese Runtimes (<runner-1, runner-2>):
1. Prüfe auf jedem Host rein lesend: CPU, RAM, Festplatte, Swap/ZRAM, sysctl-Einstellungen (vm.swappiness, vm.page-cluster, kernel.threads-max), systemd-Drop-ins (MemoryHigh, MemoryMax, MemorySwapMax, OOMPolicy, LimitNPROC, TasksMax, NODE_OPTIONS), Linger-Status, min-free-disk sowie Installations- und Anmeldestatus unserer Coding-Tools (<Tools auflisten>), der Git-Plattform-CLI und von nocobase-runner.
2. Falls ein Coding-Tool fehlt oder nicht angemeldet ist oder ein Host noch nicht registriert wurde, führe mich zuerst durch Installation, Anmeldung und Registrierung.
3. Erstelle einen hostbezogenen Tuning-Plan samt exakten Dateiinhalten gemäß den Dimensionierungsregeln dieser Dokumentation. Warte auf meine Bestätigung, bevor du Änderungen anwendest, Dienste neu lädst und alles mit systemctl --user show, swapon --show sowie nb-studio runtime list verifizierst.
```

Die folgenden Abschnitte erläutern Hintergründe und Referenzwerte für manuelle Prüfungen oder die Ausführung durch einen Agenten.

## Hardware-Dimensionierung und Parallelitäts-Slots

### Host-Isolation und Basisausstattung

- **Runner von Studio isolieren**: Betreiben Sie Runner auf dedizierten Linux-VMs (empfohlen: Ubuntu 24.04 LTS) oder separaten Hosts, damit parallele Builds und Tests niemals die Reaktionsfähigkeit der Studio-Weboberfläche beeinträchtigen.
- **Hosts nicht zu kleinteilig aufteilen**: Jeder gemeinsame Runner verarbeitet mehrere parallele Sitzungen samt lokalen Builds, Typprüfungen und E2E-Tests. Starten Sie Produktiv-Runner mit mindestens **16 vCPU, 32 GB RAM und 200 GB+ Festplatte** (siehe [Hardware- und Kapazitätsplanung](../setup/hardware.md)). Auf physischen Hosts mit 64 GB+ RAM teilen Sie VMs auf mindestens 16 vCPU / 32 GB RAM auf und reservieren 6–8 GB für den Hypervisor.
- **Festplattengröße**: Eine **300-GB-SSD** deckt dauerhafte Produktivlast dank gemeinsamem Bare-Git-Cache, hardgelinkter Wiederverwendung von `.pnpm-store` und integrierter automatischer GC problemlos ab. Für lokale Tests auf dem Laptop gelten weiterhin Parallelität 2 und 8 GB RAM.

### Parallelitäts-Slots dimensionieren

**Max concurrency** unter **Agent Management › Runtimes** (intern und in der CLI als `slots` bezeichnet) begrenzt, wie viele Agenten-Ausführungsinstanzen gleichzeitig auf einem Host laufen. Jeder Schritt – Koordination, Implementierung, Review oder Sitzungszug – belegt 1 Slot und gibt ihn nach Abschluss wieder frei. Sind alle Slots belegt, warten neue Schritte in der Warteschlange oder werden an einen anderen freien Host weitergeleitet.

Da Entwicklungsläufe zwischen Wartezeiten auf Modellantworten und lokalen Builds oder Tests wechseln, kalkulieren Sie etwa 4 GB RAM pro paralleler Sitzung und nutzen Sie diese Richtwerte für `slots` und cgroup-Grenzen:

| Host-Ausstattung | Empfohlene Festplatte | Empfohlene `slots` | `MemoryHigh` | `MemoryMax` | `MemorySwapMax` | Einsatzszenario |
| --- | --- | --- | --- | --- | --- | --- |
| 16 vCPU / 32 GB RAM | 200–300 GB SSD | 6–8 (nach Lastbeobachtung bis 10–12) | `24G` | `26G` | `10G` | Standard-Produktiv-Runner (geteilt) |
| 16–32 vCPU / 64 GB RAM | 300 GB SSD | 12–14 | `50G` | `56G` | `16G` | Gemeinsamer Runner mit hoher Parallelität (oder Aufteilung in zwei 32-GB-VMs) |

Richtlinien zur Dimensionierung:

- Reservieren Sie mindestens **4–6 GB physischen RAM** für Betriebssystem, SSH und zentrale Daemons – setzen Sie `MemoryMax` niemals bis an den gesamten Host-RAM. Achten Sie außerdem darauf, dass `nutzbarer Gesamt-RAM − MemoryMax` deutlich über der Speicher-Pausenschwelle von Studio (standardmäßig 2 GiB) bleibt, und planen Sie zusätzliche Reserve ein, falls auf demselben Host eine lokale Datenbank (z. B. PostgreSQL) oder weitere dauerhafte Dienste laufen.
- Beginnen Sie auf einem neuen Host mit konservativer Parallelität, beobachten Sie Speicherspitzen in `journalctl` sowie die CPU-Last unter realem Betrieb und steigern Sie die Werte schrittweise.

## Betriebssystem- und systemd-Tuning

Betreiben Sie `nocobase-runner.service` unter einem dedizierten Nicht-Root-Benutzer über `systemd --user` und legen Sie sämtliche Anpassungen als Drop-in-Dateien unter `~/.config/systemd/user/nocobase-runner.service.d/*.conf` ab. Drop-ins bleiben bei automatischen Runner-Updates und bei `nocobase-runner service install` erhalten.

### Linger und selbstheilende Neustarts aktivieren

Stellen Sie sicher, dass der Benutzerdienst beim Booten startet und ohne interaktive Anmeldesitzung weiterläuft:

```bash
sudo loginctl enable-linger "$USER"
loginctl show-user "$USER" | grep -E 'State|Linger'
# Erwartete Ausgabe: State=active / Linger=yes
```

Belassen Sie diese zentralen Neustart-Direktiven in der Haupt-Unit:

```ini
[Unit]
Description=NocoBase runner
After=network-online.target
StartLimitIntervalSec=0

[Service]
Restart=always
RestartSec=60
StandardOutput=null
StandardError=journal
KillMode=mixed
```

- `StartLimitIntervalSec=0` in Verbindung mit `Restart=always` verhindert, dass vorübergehende Ausfälle das Neustartlimit von systemd auslösen und der Dienst dauerhaft gestoppt bleibt.
- `KillMode=mixed` beendet zuerst geordnet den Hauptprozess und räumt danach verbleibende Kindprozessbäume auf.
- Belassen Sie in `~/.nocobase-runner/settings.json` die Einstellungen `"autoUpdate": true` und `"agentTools": "runner"`, damit jeder Host einheitlich die vom Runner verwaltete Node- und pnpm-Toolchain nutzt.

### cgroup-Speichergrenzen und OOM-Isolation

Laufen mehrere Aufgaben mit TypeScript-Kompilierung (`tsc`), Vite-Bundling oder Playwright-Browsertests gleichzeitig, kann ein einzelner außer Kontrolle geratener Prozess den Speicher sprunghaft ansteigen lassen:

- **Ohne cgroup-Grenzen**: Ein speicherleckender Build kann den gesamten Host-RAM aufbrauchen, SSH blockieren und die gesamte VM unbenutzbar machen.
- **Nur mit `MemoryMax` (ohne `OOMPolicy=continue`)**: systemd nutzt standardmäßig `OOMPolicy=stop` und beendet bei einem cgroup-OOM den gesamten `nocobase-runner.service` – und damit sämtliche gesunden Parallelläufe auf diesem Host.

Legen Sie für einen 32-GB-Runner-Host zwei Drop-in-Dateien an (skalieren Sie die Werte für andere Host-Größen entsprechend der obigen Tabelle):

`~/.config/systemd/user/nocobase-runner.service.d/memory.conf`:

```ini
[Service]
MemoryHigh=24G
MemoryMax=26G
MemorySwapMax=10G
```

`~/.config/systemd/user/nocobase-runner.service.d/oom.conf`:

```ini
# Bei OOM nur den verursachenden Prozess beenden statt den gesamten Runner-Dienst zu stoppen
[Service]
OOMPolicy=continue
```

- `MemoryHigh` ist das weiche Limit, das proaktive Speicherfreigabe und Drosselung auslöst.
- `MemoryMax` bildet die harte Obergrenze, damit Betriebssystem und SSH jederzeit reaktionsfähig bleiben.
- `OOMPolicy=continue` sorgt dafür, dass der Kernel ausschließlich den verursachenden Kindprozess beendet, während Runner-Daemon und alle parallelen Aufgaben weiterlaufen.

### ZRAM und Festplatten-Swap-Puffer

Um kurzfristige Speicherspitzen von TypeScript, Node.js und Vite geschmeidig abzufedern, kombinieren Sie hochpriorisiertes ZRAM mit einer niedriger priorisierten Festplatten-Swapdatei:

1. **`zram-tools` aktivieren** (`/etc/default/zramswap`):

   ```ini
   ALGO=zstd
   PERCENT=50
   PRIORITY=100
   ```

   50 % des RAM als `zstd`-komprimierter Swap mit Priorität `100` komprimieren JS- und Build-Speicherseiten effizient bei minimaler Latenz und ohne Festplatten-I/O-Engpässe.

2. **Eine 4–8 GB große `/swapfile` auf der Festplatte** mit niedrigerer Priorität (etwa `10` oder `-2`) als Sicherheitsnetz für Extremspitzen vor einem harten OOM anlegen.
3. **Swappiness und Readahead anpassen** (`/etc/sysctl.d/99-swappiness.conf`):

   ```ini
   vm.swappiness = 20
   vm.page-cluster = 0
   ```

   `vm.swappiness = 20` hält aktive Arbeitsmengen im RAM, bis der Speicherdruck steigt; `vm.page-cluster = 0` deaktiviert Multi-Page-Readahead und vermeidet unnötige Dekomprimierung bei wahlfreien ZRAM-Zugriffen.

> [!NOTE]
> Viele Cloud-Images und minimale VM-Vorlagen werden ohne Swap (`SWAP: 0B`) ausgeliefert, wodurch `MemorySwapMax` wirkungslos bleibt. Prüfen Sie nach dem Bereitstellen eines Hosts mit `swapon --show`, ob sowohl `zram0` als auch `/swapfile` aktiv sind.

### Thread-, Prozess- und File-Watch-Limits

Jeder aktive Slot startet einen ganzen Baum aus Prozessen und Threads (`nb-r-worker`, den Coding-Agenten, `pnpm`, `tsx`, `vite`, mehrere `esbuild`-Worker, mehrfädiges `tsc` sowie Testprozesse). Auf manchen 28–32-GB-VM-Images setzt Linux `kernel.threads-max` standardmäßig auf rund `6800`, wodurch systemds Standard-`TasksMax` von 15 % bereits bei etwa `1022` greift – und unter Parallelität `fork`- oder `pthread_create`-Fehler (`EAGAIN`) auslöst.

Heben Sie sowohl das Kernel-Limit als auch das Service-Drop-in an (vermeiden Sie `systemctl --user set-property` für `TasksMax`, da dies beim Klonen von VMs oder Synchronisieren von Drop-in-Ordnern leicht übersehen wird):

1. Globales Kernel-Thread-Limit in `/etc/sysctl.d/99-nocobase-runner-threads.conf` erhöhen und mit `sudo sysctl --system` anwenden:

   ```ini
   kernel.threads-max = 65536
   ```

2. Prozess- und cgroup-Task-Limits in `~/.config/systemd/user/nocobase-runner.service.d/tasks.conf` anheben:

   ```ini
   [Service]
   LimitNPROC=8192
   TasksMax=4096
   ```

Prüfen Sie zusätzlich diese Standard-Richtwerte:

- `LimitNOFILE=1048576` für parallele Datei-I/O in großen Repositories.
- `vm.max_map_count=1048576` für umfangreiche Memory-Mappings von Datenbanken und Runtimes.
- Laufen auf einem Host häufig mehrere `vite`- oder `tsx watch`-Instanzen parallel, ergänzen Sie `fs.inotify.max_user_instances = 1024` und `fs.inotify.max_user_watches = 524288` unter `/etc/sysctl.d/`.

### Node.js-Heap-Limit

Große TypeScript-Monorepos stoßen bei vollständigen Builds oder Typprüfungen häufig an das Standard-Heap-Limit von Node.js (~4 GB). Heben Sie es per Drop-in an:

`~/.config/systemd/user/nocobase-runner.service.d/node-heap.conf`:

```ini
[Service]
Environment="NODE_OPTIONS=--max-old-space-size=8192"
```

Mit dem äußeren cgroup-Limit `MemoryMax` und `OOMPolicy=continue` erhalten aufwendige Build-Schritte genug Spielraum, ohne die Host-Stabilität zu gefährden.

### Neu laden und verifizieren

Laden Sie systemd nach dem Anlegen aller Drop-ins neu, starten Sie den Runner neu und prüfen Sie die wirksamen Werte:

```bash
systemctl --user daemon-reload
systemctl --user restart nocobase-runner.service
systemctl --user show nocobase-runner.service \
  -p OOMPolicy -p MemoryHigh -p MemoryMax -p MemorySwapMax \
  -p TasksMax -p LimitNPROC -p LimitNOFILE -p KillMode
```

## Abhängigkeits-Caching und Speicherbereinigung

`nocobase-runner` bringt integrierte Cache-Wiederverwendung und Garbage Collection mit, um die Festplattenbelegung langfristig stabil zu halten:

- **Gemeinsamer Abhängigkeits-Store (`.pnpm-store`)**: Liegt unter `~/.nocobase-runner-work/.pnpm-store` und verknüpft Pakete per Hardlink über alle Aufgaben auf dem Host – das senkt sowohl Speicherbedarf als auch Installationszeit drastisch.
- **Gemeinsamer Bare-Repository-Cache (`repos`)**: Liegt unter `~/.nocobase-runner/repos` und stellt lokale Git-Objekte für Checkouts und Submodul-Initialisierungen bereit, ohne die gesamte Historie wiederholt abzurufen.
- **Geplante automatische GC**:
  - Entfernt `.task`- und `.manager.task`-Verzeichnisse automatisch nach Aufgabenabschluss und bereinigt den gemeinsamen `.pnpm-store`.
  - Entfernt neu erzeugbare Verzeichnisse (`node_modules`, `.next`, `.turbo` usw.) aus Workspaces, die länger als `artifact-ttl` (Standard: 24h) ungenutzt waren, behält jedoch alle Quelldateien.
  - Überspringt jeden Workspace mit ungepushten Commits oder lokalen Änderungen, sodass niemals Arbeit verloren geht.
  - Setzen Sie eine zu Ihrer SSD passende Speicherreserve – z. B. `nocobase-runner config set min-free-disk 15G` – passend zur [automatischen Überlastpause](runtimes.md#resource-overload) von Studio.

<span id="multi-tool-same-host"></span>

## Mehrere Tools auf einer Runtime bündeln

Betriebssystem-Tuning hält jeden Host stabil; **das Bündeln von zwei oder mehr Coding-Tools und Modellen auf jedem Runner-Host** macht den täglichen Ablauf schnell. Laufen Koordination, Design, Implementierung und unabhängiges Cross-Review auf demselben Host, nutzt jede Phase den bereits vorhandenen Repository-Checkout, installierte Abhängigkeiten und Build-Artefakte weiter – wiederholte Kaltstarts entfallen und sowohl Wartezeiten als auch Ressourcenverbrauch sinken spürbar.

### Warum Hosts nicht nach Agent getrennt werden sollten

Werden Hosts nach Tool oder Modell getrennt (etwa Host A für Review-Tools und Host B für Coding-Tools), springt jede Aufgabe im Standard-Workflow (Koordination → Design → Implementierung → unabhängiges Cross-Review → Nachbesserung → Abnahmetest) ständig zwischen Maschinen hin und her:

::figure studio-runtime-co-location | Hostübergreifende Übergaben bei nach Agenten getrennten Hosts gegenüber der Bündelung mehrerer Tools in einem Workspace auf einem Runtime-Host

| Dimension | Nach Agent getrennte Hosts (hostübergreifender Wechsel) | Gebündelte Tools auf einem Host (ein Workspace-Kreislauf) |
| --- | --- | --- |
| Geschwindigkeit | Jeder Host-Wechsel erzwingt einen Kaltstart: frischer Checkout, Submodul-Init, `pnpm install` und Neubau – mehrere Minuten Verlust pro Runde. | Die Umgebung wird einmal initialisiert; Reviews, Fixes und Tests nutzen bestehende Abhängigkeiten und Build-Ergebnisse sofort weiter. |
| Speicher und Cache | Eine Aufgabe dupliziert Workspaces und `node_modules` über mehrere Maschinen hinweg und verschlechtert die Cache-Trefferquote. | Ein Workspace pro Aufgabe, hohe `.pnpm-store`-Wiederverwendung und saubere GC auf einem Host nach Abschluss. |
| Token-Verbrauch | Host-Wechsel und kalter Kontext zwingen Agenten dazu, Repository-Struktur und Build-Skripte erneut zu erkunden. | Phasengerechtes Routing und Wiederverwendung warmer Sitzungen minimieren wiederholtes Einlesen des Repositorys. |
| Verfügbarkeit | Fällt ein spezialisierter Host aus oder ist ausgelastet, stockt jede Review- oder Entwicklungsphase im gesamten Team. | Jeder Runner-Host ist austauschbar und kann eine Aufgabe vollständig abwickeln, einschließlich modellübergreifendem Review. |

### Leitlinien für Phasen-Routing und Cross-Review

Kombinieren Sie kommerzielle oder Open-Source-Tools passend zu Ihrem Budget und Ihren Compliance-Vorgaben. Entscheidend ist, unter [Agenten-Team konfigurieren](agents.md) klare Zuständigkeiten zu definieren und den gesamten Werkzeugsatz auf jedem Host zu installieren:

| Phase | Worauf es ankommt | Routing-Empfehlung |
| --- | --- | --- |
| Koordination | Verlässliche Workflow-Treue, präzises Auswerten von Review-Feedback und CI-Status | Ein zuverlässiges Primärmodell als Lead-Agent plus ein zweites Tool/Modell als Fallback. |
| Design und tiefes Debugging | Starkes Schlussfolgern und Abdeckung von Randfällen | Ein Modell mit hohem Reasoning-Niveau einplanen, um den Entwurf vor dem Schreiben von Code abzusichern. |
| Routine-Entwicklung und Refactoring | Stetige Engineering-Ausführung, souveräner Umgang mit langen Kontexten, gutes Preis-Geschwindigkeits-Verhältnis | Dem Haupt-Implementierungs-Agenten zuweisen; UI-lastige Aufgaben einem Modell mit Stärke im Frontend-Detail geben. |
| Unabhängiges Cross-Review und Abnahme | Frischer Blick ohne Implementierungs-Bias | Ein Modell niemals seinen eigenen Code prüfen lassen – ein anderer Anbieter oder ein anderes Modell prüft direkt im selben Workspace. |

Beispielhafte Tool-Kombinationen:

- **Multi-kommerzieller Stack**: Installieren Sie Claude Code, Codex und Antigravity CLI auf jedem Host – etwa Codex für umfangreiche Implementierung und Koordination, Claude Code für Frontend-Arbeit und kritische Reviews sowie Antigravity CLI für Architekturdesign, schwieriges Debugging und unabhängiges Cross-Review.
- **Open-Source- oder Hybrid-Stack**: Kombinieren Sie OpenCode oder DeepSeek Harness (mit Open-Weights-Modellen) auf jedem Host mit einem starken Reasoning-Tool – offene Modelle übernehmen Routine-Implementierung und Tests, das zweite Modell übernimmt Design und direktes Cross-Review im selben Workspace.

Halten Sie sich bei der Wiederverwendung von Sitzungen an diese Gewohnheiten, um den Token-Verbrauch schlank zu halten:

- **Aufeinanderfolgende Korrekturen durch denselben Implementierer**: Nutzen Sie die warme Sitzung im selben Workspace weiter, wenn Review-Kommentare oder CI-Fehler auf demselben PR/Branch behoben werden.
- **Erstes unabhängiges Review oder neue Anforderung**: Starten Sie sauber mit `--fresh-session`, um aufgeblähten Kontext und Bestätigungsfehler zu vermeiden.
- **Nachprüfung von Blockern im selben Review-Zyklus**: Verwenden Sie die ursprüngliche Review-Sitzung nur für inkrementelle Diffs (`old_sha..new_sha`) wieder und begrenzen Sie dies auf höchstens 2 Runden.

### Multi-Tool-Setup auf jedem Host prüfen

- **Gemeinsamer OS-Benutzer und `PATH`**: Installieren Sie alle Coding-Tools (wie `claude`, `codex`, `agy`, `opencode`, `dsh`) unter demselben Betriebssystembenutzer, der `nocobase-runner` ausführt, und stellen Sie sicher, dass sie im `PATH` des Dienstes liegen (z. B. `~/.local/bin`).
- **Nicht-interaktive Authentifizierung**: Melden Sie jedes Tool unter diesem Service-Benutzer an – oder übergeben Sie Zugangsdaten über `nocobase-runner env set` bzw. verwaltete Host-Umgebungsvariablen. Committen Sie niemals Zugangsdaten in Repositories.
- **Einheitliches Setup in Studio prüfen**: Öffnen Sie **Agent Management › Runtimes** und bestätigen Sie, dass auf jedem gemeinsamen Host alle Workflow-Tools aktiviert sind und **Signed in** anzeigen.

## Checkliste für neue Runtimes

Übergeben Sie diese Checkliste Ihrem lokalen Coding-Agenten oder Betriebsteam bei jeder Bereitstellung eines neuen Runner-Hosts:

- [ ] **Isolation und Hardware**: Dedizierte Linux-VM (empfohlen: Ubuntu 24.04 LTS), getrennt von Studio, mit mindestens 16 vCPU, 32 GB RAM und 200 GB+ Festplatte (empfohlen: 300 GB SSD).
- [ ] **Service-Benutzer und Linger**: Dedizierter Nicht-Root-Benutzer mit aktiviertem `sudo loginctl enable-linger "$USER"` (`State=active`, `Linger=yes` verifiziert).
- [ ] **Abgestufter Speicherpuffer**: `zramswap` (`ALGO=zstd`, `PERCENT=50`, `PRIORITY=100`), 4–8 GB `/swapfile`, `vm.swappiness=20` und `vm.page-cluster=0` aktiv in `swapon --show`.
- [ ] **Kernel-Thread- und Watch-Limits**: `/etc/sysctl.d/99-nocobase-runner-threads.conf` (`kernel.threads-max = 65536`) per `sudo sysctl --system` aktiviert sowie bei Bedarf erhöhte Werte für `fs.inotify.max_user_instances` und `fs.inotify.max_user_watches`.
- [ ] **Alle Coding-Tools und Git-CLIs**: Sämtliche für Koordination, Entwicklung und Review benötigten Tools sowie die passenden Git-CLIs (`gh`, `glab`, `gt` usw.) installiert, nicht-interaktiv authentifiziert und im `PATH` des Dienstes.
- [ ] **Registrierung und Basiskonfiguration**: Mit einem frischen Studio-Token registriert; `settings.json` enthält `"autoUpdate": true` und `"agentTools": "runner"`; `nocobase-runner config set min-free-disk 15G` gesetzt (Standard ist lediglich `5G`).
- [ ] **Vier systemd-Drop-ins**: `memory.conf` (mit 4–6 GB Reserve oberhalb der Speicher-Pausenschwelle von Studio), `oom.conf` (`OOMPolicy=continue`), `tasks.conf` (`LimitNPROC=8192`, `TasksMax=4096`) und `node-heap.conf` (`NODE_OPTIONS=--max-old-space-size=8192`).
- [ ] **Neu geladen und verifiziert**: `systemctl --user show nocobase-runner.service` bestätigt, dass `OOMPolicy`, `MemoryHigh`, `MemoryMax`, `MemorySwapMax`, `TasksMax` und `LimitNPROC` aktiv sind.
- [ ] **Studio-Einstellungen**: Geltungsbereich auf **Shared** gesetzt, alle Workflow-Tools aktiviert und `slots` passend zum Host-RAM gewählt.
- [ ] **End-to-End-Funktionstest**: `nb-studio runtime list --json` meldet den Host online mit `authenticated: true` für jedes Tool, und eine Testaufgabe durchläuft sowohl Implementierung als auch unabhängiges Cross-Review innerhalb eines einzigen Workspaces auf diesem Host.
