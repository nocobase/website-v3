---
title: Runtimes
metaDescription: Verbinden und verwalten Sie gemeinsame oder persönliche Runner-Hosts, konfigurieren Sie 22 Coding-Tools, Parallelitäts- und Kontingentlimits, Git-CLI-Prüfungen, automatische Überlastpausen, Umgebungsvariablen und Planungsregeln.
---

Eine Runtime (Runner-Host) ist die Maschine, auf der Agenten tatsächlich Coding-Tools ausführen, Modellanmeldungen nutzen sowie Entwicklung, Builds und Tests abwickeln. Studio unterstützt 22 Coding-Tools sowohl auf vom Team verwalteten gemeinsamen Runtimes als auch auf persönlichen Rechnern und sorgt mit Parallelitätsgrenzen, Kontingentschwellen und Ressourcen-Überlastschutz für einen stabilen Betrieb.

> [!WARNING]
> Betreiben Sie jeden gemeinsamen und persönlichen Runner in einer virtuellen Maschine oder isolierten Umgebung. Agenten arbeiten mit vollen Rechten auf dem Host – eine Runtime ist keine Sandbox.

![Die Runtimes-Liste zeigt build-01 aufgrund hoher CPU-Last für neue Aufgaben pausiert](https://static-docs.nocobase.com/studio-en-runtimes-20261220-cd700c43ab.webp)

Informationen zur Runner-CLI (Registrierung, Protokolle, Updates und Deinstallation) finden Sie unter [nocobase-runner-Befehle](../reference/runner.md). Für Linux-Tuning mit systemd, cgroups und Speicheroptimierung auf Produktiv-Hosts siehe [Runtime-Tuning](runtime-tuning.md).

## Gemeinsame vs. persönliche Runtimes

Runtimes kennen zwei Geltungsbereiche: **Shared** und **Personal**:

| Geltungsbereich | Wer darf hinzufügen | Zulässige Aufgaben | Variablen und Vertraulichkeit |
| --- | --- | --- | --- |
| Shared | Mitglieder mit Berechtigung zur Runtime-Verwaltung | Führt Aufgaben für beliebige Mitglieder aus und übergibt Variablen sowie Secrets der jeweiligen anfordernden Person | Erhält gemeinsame Variablen; ideal für zentral verwaltete Modelle und Build-Kapazität |
| Personal | Jedes angemeldete Mitglied | Führt ausschließlich Aufgabenschritte und Runner-Agent-Sitzungen im Namen des Eigentümers aus | Als **Shared runtimes only** markierte Variablen werden niemals an persönliche Runtimes gesendet; möchte jemand anderes für einen Schritt Ihrer Aufgabe Ihre persönliche Runtime nutzen, müssen Sie dies bestätigen |

Nur der **Eigentümer** einer Runtime kann deren Namen, Parallelitätslimit, aktivierte Tools, lokale Richtlinien oder den Geltungsbereich bearbeiten (andere Benutzer sehen einen Hinweis, dass nur der Eigentümer Änderungen vornehmen darf).

Stellen mehrere Runtimes dasselbe Coding-Tool mit demselben Modell bereit, fasst **Agents** sie zu einem Eintrag zusammen. Welcher Host einen Schritt tatsächlich ausgeführt hat, zeigt die **Run history** der Aufgabe.

## Runtime installieren und verbinden

### Host-Voraussetzungen

| Anforderung | Details |
| --- | --- |
| Hardware | Starten Sie dedizierte Runner-Hosts mit 16 vCPU, 32 GB RAM und 200 GB+ Festplatte (empfohlen für Produktion: 300 GB SSD) und planen Sie 4 GB RAM pro paralleler Sitzung ein. Für einen lokalen Test genügen Parallelität 2 und 8 GB RAM. Siehe [Hardware- und Kapazitätsplanung](../setup/hardware.md). |
| Betriebssystem | macOS oder Linux (unter Windows mit WSL). |
| Basiswerkzeuge | Node.js 24+, Git und pnpm 11 (`npm install -g pnpm@11`) für NocoBase-Anwendungen. |
| Coding-Tools | Installieren Sie mindestens ein unterstütztes Coding-Tool, melden Sie es unter dem OS-Benutzer des Hintergrunddienstes an und prüfen Sie, dass es normal antwortet. |
| Netzwerk und Browser | Erreichbarkeit von Studio, Ihrem Git-Host, Modell-Endpunkten und Paket-Registries. Für Aufgaben mit UI-Verifizierung sind zusätzlich Chromium samt OS-Abhängigkeiten nötig. |

### Hinzufügen und installieren

1. Öffnen Sie **Agent Management › Runtimes** und klicken Sie auf **Add runtime**.
2. Wählen Sie den Geltungsbereich **Shared** oder **Personal** sowie die auf dem Rechner installierten Coding-Tools.
3. Setzen Sie **Max concurrency** (Standard: 3; starten Sie auf einem fabrikneuen Host mit 1 und erhöhen Sie den Wert erst nach bestätigter Stabilität).
4. Klicken Sie auf **Generate install command** und wählen Sie das Betriebssystem des Hosts.

![Gemeinsamen Geltungsbereich, installierte Coding-Tools und maximale Parallelität auswählen](https://static-docs.nocobase.com/studio-en-runtime-connect-20261111-normal-2x.webp)

Führen Sie die Installation auf dem Ziel-Host auf einem von zwei Wegen durch:

- **An einen lokalen Agenten delegieren**: Kopieren Sie den Installations-Prompt aus dem Dialog und übergeben Sie ihn einem Coding-Agenten auf dieser Maschine.
- **Manuell ausführen**: Kopieren Sie den Shell-Befehl und führen Sie ihn unter dem OS-Benutzer aus, der bei Ihren Coding-Tools angemeldet ist.

Der Befehl lädt `nocobase-runner` und die `nb-studio`-CLI von Ihrem Studio-Server herunter, registriert den Host und richtet den Hintergrunddienst ein. Er enthält ein kurzlebiges Einmal-Token – erzeugen Sie bei Ablauf ein neues und fügen Sie den vollständigen Befehl niemals in Dokumentationen, Screenshots oder öffentliche Chats ein.

### Verbindung prüfen

Kehren Sie zu **Runtimes** zurück und warten Sie, bis der Host **Online** meldet. Öffnen Sie die Details, um den Status jedes Tools zu prüfen:

| Tool-Status | Maßnahme |
| --- | --- |
| Signed in | Einsatzbereit für neue Aufgaben. |
| Sign-in required | Melden Sie das Tool auf dem Host als Service-Benutzer an und klicken Sie auf **Recheck**. |
| Not installed | Installieren Sie das Tool und stellen Sie sicher, dass es im `PATH` des Hintergrunddienstes liegt. |

Sobald die Tools **Signed in** anzeigen, aktivieren Sie die entsprechenden Agenten unter [Agenten-Team konfigurieren](agents.md).

![Online geschaltete gemeinsame Runtime mit angemeldetem Claude Code und Codex](https://static-docs.nocobase.com/studio-en-runtimes-20261220-cd700c43ab.webp)

## Unterstützte Coding-Tools

Studio unterstützt die Anbindung und den Wechsel zwischen **22 Coding-Tools** auf derselben Runtime:

- Claude Code, Codex, OpenCode, Pi, Antigravity CLI, DeepSeek Harness
- GitHub Copilot, Cursor, Qwen Code, Kimi CLI, CodeBuddy Code, Qoder CLI
- Goose, Auggie, Factory Droid, Kilo Code, Cline, Amp
- Mistral Vibe, Command Code, Gemini CLI, TRAE CLI

Der Eigentümer einer Runtime kann einzelne Tools jederzeit auf der Detailseite aktivieren oder deaktivieren. Zeigt ein Tool **Model unavailable**, klappen Sie den letzten Fehler auf, um Fehlermeldung und Laufprotokoll zu prüfen. Sobald das Konto- oder Modellproblem behoben ist, klickt der Runtime-Eigentümer auf **Restore model**.

> [!TIP] Tools von zwei oder mehr Anbietern auf derselben Runtime bündeln
> Vermeiden Sie es, getrennte Maschinen für getrennte Tools abzustellen. Wenn Sie alle für Koordination, Implementierung und unabhängiges Cross-Review benötigten Coding-Tools auf demselben Runner-Host installieren, nutzt jede Phase einer Aufgabe denselben Repository-Checkout, dieselben Abhängigkeiten und Build-Artefakte – das spart Wartezeit und Rechenleistung. Siehe [Mehrere Tools auf einer Runtime bündeln](runtime-tuning.md#multi-tool-same-host).

## Parallelitäts- und Kontingentlimits

### Parallelitätslimits

In den Runtime-Details legt der Eigentümer die hostweite **Max concurrency** (Standard: 3) sowie optional **Advanced: per-tool limits** fest. Eine Grenze pro Tool verhindert, dass ein einzelnes Abo oder lokales Tool alle Slots belegt, obwohl auf dem Host noch Kapazität frei ist.

Prüfen Sie vor dem Erhöhen der Parallelität den verfügbaren Speicher gemäß [Hardware- und Kapazitätsplanung](../setup/hardware.md) (4 GB pro paralleler Sitzung) sowie Build-Overhead und Modellkontingente. Zur Slot-Dimensionierung und zum OS-Tuning unter Linux siehe [Runtime-Tuning](runtime-tuning.md).

### Tool-Kontingente und Pausenschwellen

Klicken Sie in der Runtimes-Liste auf einen Kontingentwert – oder öffnen Sie die Runtime-Details –, um Auslastung und Rücksetzzeiten je Coding-Tool einzusehen.

Jede Tool-Zeile bietet eine **Pause threshold (%)**: Erreicht der Verbrauch diesen Prozentsatz, nimmt der Runner für dieses Tool keine neuen Aufgaben mehr an, ohne laufende Schritte zu unterbrechen, und nimmt die Arbeit nach dem Kontingent-Reset automatisch wieder auf.

## Prüfungen der Git-Plattform-CLIs

In den Runtime-Details zeigt **Git platform tools**, ob die zu jedem verbundenen Git-Anbieter passende CLI auf dem Host installiert und aktuell ist. Fehlt eine CLI oder ist sie veraltet, fordert Studio zur Installation oder Aktualisierung auf.

Führen Sie den passenden Prüfbefehl als OS-Service-Benutzer des Runners aus – die Ausgabe einer Versionsnummer bestätigt die Ausführbarkeit:

| Git-Plattform | Offizielle Installationsanleitung | Prüfbefehl |
| --- | --- | --- |
| GitHub | [GitHub CLI](https://cli.github.com/) | `gh --version` |
| GitLab | [GitLab CLI](https://docs.gitlab.com/cli/) | `glab --version` |
| Gitea | [Gitea CLI](https://docs.gitea.com/cli/installation/) | `gt --version` |
| Gitee | [Gitee CLI](https://gitee.com/oschina/gitee-cli) | `gitee --version` |

Auf dem Runner muss lediglich die passende CLI installiert sein – eine manuelle Git-Anmeldung auf dem Host ist nicht nötig. Für in Studio verbundene Repositories injiziert Studio die Anmeldedaten automatisch (zuerst persönliche Git-Autorisierung, sonst Teamverbindung). Lokale Git-Anmeldedaten auf dem Runner greifen nur bei nicht verbundenen Repositories oder Sitzungen ohne Projekt; siehe [Reihenfolge der Git-Anmeldedaten](git.md#git-credential-order).

<span id="resource-overload"></span>
<span id="set-resource-thresholds"></span>

## Automatische Überlastpause

Im Tab **System resources** der Runtime-Details sehen Sie Live-Werte für CPU-Auslastung, Load Average, verfügbaren Arbeitsspeicher und freien Platz auf dem Workspace-Datenträger (die orange Markierung auf dem Speicherbalken kennzeichnet die Mindestreserve). Für diesen Tab ist die Leseberechtigung für Runtimes erforderlich; aktualisieren Sie ältere Runner, falls sie noch keine Metriken melden.

![Systemressourcen mit hoher CPU-Last und den automatischen Erholungsbedingungen](https://static-docs.nocobase.com/studio-en-resources-20261220-c0677c94a7.webp)

Wird der Arbeitsspeicher knapp, die CPU überlastet oder fällt der freie Festplattenplatz unter die Reserve, pausiert der Runner automatisch die Annahme neuer Aufgaben und Builds, lässt aktive Arbeiten aber zu Ende laufen. Sobald die Kennzahlen wieder im sicheren Bereich liegen, nimmt er den Betrieb selbstständig wieder auf.

Eigentümer können jede Prüfung unter **System resources › Thresholds for new work** aktivieren oder anpassen, die darunter berechneten Erholungsbedingungen kontrollieren und auf **Save thresholds** klicken (**Restore defaults** setzt alle Prüfungen zurück und fällt wieder auf das lokale `min-free-disk` des Hosts zurück):

| Prüfung | Standard-Pausenbedingung | Standard-Erholungsbedingung |
| --- | --- | --- |
| Speicher-Überlastpause (standardmäßig nur unter Linux aktiv) | Verfügbarer Speicher < 2 GiB oder Speichernutzung ≥ 90 % | Verfügbarer Speicher ≥ 3,0 GiB und Speichernutzung ≤ 85 % |
| CPU-Überlastpause | 1-Minuten-Load pro Kern ≥ 1,5 und CPU-Auslastung ≥ 85 % (oder CPU-Auslastung ≥ 90 % in zwei aufeinanderfolgenden Meldungen, wenn kein Load verfügbar ist) | Load pro Kern ≤ 1,0 oder CPU-Auslastung ≤ 75 % |
| Pause bei wenig Speicherplatz | Freier Speicherplatz auf dem Workspace-Datenträger unter dem Minimum (konfigurierbar in GiB oder %) | Freier Speicherplatz steigt wieder über das Minimum |

![Minimal verfügbaren Arbeitsspeicher auf 4 GiB festlegen und Erholungsbedingungen vor dem Speichern bestätigen](https://static-docs.nocobase.com/studio-en-thresholds-20261220-3601cb3acd.webp)

Ist die ursprüngliche Runtime einer Aufgabe wegen Überlast pausiert, wartet der Schritt bis zu **90 Sekunden** in der Warteschlange, bevor Studio ihn auf eine andere geeignete Runtime umleitet.

## Umgebungsvariablen

Unter **Local variables** in den Runtime-Details zeigt Studio ausschließlich die Variablennamen an – die Werte verbleiben auf dem Runner-Host und werden niemals nach Studio hochgeladen.

Um Host-Umgebungsvariablen auf dem Runner hinzuzufügen, zu entfernen oder durchzureichen, nutzen Sie `nocobase-runner env set NAME` oder `--pass-env NAME`. Vollständige Syntax und Vorrangregeln finden Sie unter [nocobase-runner-Umgebungsvariablen](../reference/runner.md#environment-variables).

## Lokale Richtlinien und Wartung

In den Runtime-Details wird die aktive lokale Richtlinie des Runners (wie `min-free-disk`) schreibgeschützt angezeigt; Änderungen nehmen Sie direkt per CLI auf dem Host vor.

### Workspace-Verwaltung

Über den Tab **Workspaces** filtern Sie Aufgabenverzeichnisse nach Status. Stellen Sie vor dem manuellen Löschen eines Workspaces stets sicher, dass alle gewünschten Änderungen in das Remote-Repository gepusht wurden.

<span id="inspect-and-maintain"></span>

### Tägliche Wartung und Entfernen

Prüfen Sie den Dienststatus, starten/stoppen Sie den Runner oder aktualisieren Sie ihn direkt auf dem Host (beachten Sie, dass `stop` laufende Ausführungen unterbricht):

```bash
nocobase-runner status
nocobase-runner stop
nocobase-runner start
nocobase-runner update
```

Funktioniert ein Coding-Tool in Ihrer interaktiven Shell, erscheint in Studio aber als **Not installed**, installieren Sie den Hintergrunddienst aus genau dieser Shell heraus neu, damit er Umgebung und `PATH` korrekt übernimmt:

```bash
nocobase-runner service install
```

Zeigt eine Runtime **Paused**, prüfen Sie das Grund-Tag neben dem Status sowie die Reserven für Arbeitsspeicher, CPU und Festplatte unter **System resources**.

Um eine Runtime außer Betrieb zu nehmen, widerrufen Sie zuerst deren Zugangsdaten in Studio, bevor Sie den Runtime-Eintrag löschen (historische Laufprotokolle bleiben erhalten), und entfernen Sie Dienst samt Binärdatei anschließend auf dem Host per `nocobase-runner uninstall`. Registrieren Sie Ersatz-Hosts stets mit einem frischen Zugangs-Token – kopieren Sie niemals Zugangsdaten von einer anderen Maschine.

<span id="runtime-selection"></span>

## Planungsregeln

Studio wählt für jeden Schritt eine Runtime in folgender Reihenfolge aus:

- **Erstzuweisung**: Beim Start einer Aufgabe filtert Studio die für den Entwicklungsverantwortlichen verfügbaren Runtimes heraus, die das benötigte Tool samt Modell unterstützen und einen freien Slot haben.
- **Persönliche Präferenz**: Unter **Account settings › Agent › Runtime preference** wählen Sie **Automatic**, **Personal runtimes first** oder **Shared runtimes first**. Bei gesetzter Präferenz wartet der nicht bevorzugte Runtime-Typ in der Regel 1 zusätzliche Sekunde vor der Annahme.
- **Automatischer Lastausgleich**: Im Modus **Automatic** bewertet Studio die infrage kommenden Runtimes anhand freier Slots, verbleibendem Tool-Kontingent, verfügbarem Speicher, freiem Festplattenplatz sowie freier CPU-Kapazität und bevorzugt geringer ausgelastete Hosts mit mehr Reserve.
- **Schritt-Affinität**: Eine Aufgabe läuft niemals gleichzeitig auf zwei Runtimes. Folgeschritte bevorzugen die ursprüngliche Runtime, um Arbeitsverzeichnis und Build-Cache weiterzuverwenden. Ist diese voll, knapp an Arbeitsspeicher oder CPU-überlastet, wartet Studio bis zu **90 Sekunden**, bevor es den Host wechselt. Ist die ursprüngliche Runtime offline, hat zu wenig Festplattenplatz, kein Tool-Kontingent mehr oder fehlt das benötigte Tool bzw. Modell, übernimmt sofort eine andere geeignete Runtime.
