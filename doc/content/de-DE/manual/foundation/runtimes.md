---
title: Runtimes
metaDescription: "Verbinden Sie nocobase-runner-Hosts für Online-Coding-Agenten mit 22 Coding-Tools – inklusive persönlicher und geteilter Scopes, Parallelitätslimits, automatischer Kontingent-Pause und Festplattenschutz."
---

**Runtimes (`nocobase-runner`)** bilden das **Ausführungs-Host- und Coding-Tool-Fundament** für Online-**Coding-Agenten** – neben [Modelldienste](models.md), die Chat-Agenten antreiben. Durch das Anbinden eigener Server, VMs oder Entwicklerrechner können Online-Coding-Agenten lokal angemeldete Coding-Tools steuern, um Code zu analysieren, Tests auszuführen, die App-CLI aufzurufen und komplexe mehrstufige Entwicklungsaufgaben zu übernehmen.

Wenn Ihr Team ausschließlich LLM-gestützte [Chat-Agenten](business-agents.md) einsetzt, benötigen Sie keine Runtimes.

- **Administration**: **System settings › AI › Runtimes** (`/main/settings/runtimes`)
- **Persönliche Runtimes**: Jedes angemeldete Mitglied kann seinen eigenen Arbeitsplatzrechner ohne Admin-Rechte direkt unter **Personal settings › Agent** (`/main/me/agent`) anbinden.

![Liste unter System settings › AI › Runtimes mit geteilten Servern und persönlichen Arbeitsplätzen samt Online-Status, aktiver Parallelität, angemeldeten Coding-Tools, Freigabebereich und Runtime-Version](https://static-docs.nocobase.com/v3/manual/foundation/ai-runtimes.webp)

## Unterstützte Coding-Tools und Scopes

Zweiundzwanzig verbreitete Coding-Tools werden ab Werk unterstützt (darunter Claude Code, Codex, OpenCode, Cursor, Gemini CLI, Antigravity CLI, Qwen Code und Kimi CLI; Codex und Claude Code sind standardmäßig vorausgewählt). Jede Runtime besitzt einen expliziten Geltungsbereich (Scope):

- **Personal**: Nimmt ausschließlich Läufe an, die vom Eigentümer ausgelöst wurden, und erhält nur dessen Umgebungsvariablen – ideal für den eigenen Arbeitsplatz oder Entwicklungsrechner.
- **Shared**: Nimmt Läufe von allen Teammitgliedern an. Nur Administratoren mit Runtime-Verwaltungsrecht können geteilte Runtimes anlegen, oder ein Eigentümer stuft eine persönliche Runtime nach einer Sicherheitsbestätigung hoch.

> [!WARNING] Eine Runtime ist keine Sandbox
> Coding-Tools laufen mit den vollen lokalen Rechten des Betriebssystem-Benutzers, der `nocobase-runner` ausführt. Betreiben Sie geteilte oder produktive Runtimes in dedizierten VMs, Containern oder isolierten Hosts – niemals auf Arbeitsplätzen mit vertraulichen persönlichen Dateien oder auf primären Produktions-Datenbankservern.

## Host verbinden und produktiv schalten

1. **Runtime anlegen und Einmal-Token erzeugen**: Klicken Sie auf **Add runtime**, wählen Sie den Scope (Personal / Shared), die zulässigen Coding-Tools und die maximale Parallelität (Standard `3`, Bereich `1–64`, optional mit Limits pro Tool), um ein **10 Minuten gültiges Einmal-Registrierungstoken** zu erstellen.
2. **Auf dem Zielrechner installieren und registrieren**: Übergeben Sie den generierten Prompt an einen Agenten auf dem Host, um **Node.js 24+**, Tool-Anmeldung und Daemon-Einrichtung (macOS `launchd` / Linux `systemd`) zu prüfen, oder führen Sie den Einzeiler-Installer unter `macOS`, `Linux` oder `Windows (WSL)` aus.
3. **Coding-Agenten aktivieren**: Sobald der Host online ist, meldet er seine angemeldeten Coding-Tools und verfügbaren Modelle automatisch. Öffnen Sie **[System settings › AI › Agents](business-agents.md)**, klicken Sie auf **Add agent**, wählen Sie **Coding Agent** und haken Sie das gewünschte Tool und Modell an.

> [!WARNING] App-CLI vorbereiten
> Eine als online angezeigte Runtime bedeutet nur, dass der Host verbunden ist. Um eine Unterhaltung zu bearbeiten, installiert ein Online-Coding-Agent zusätzlich das Paket der App-CLI aus Ihrer Anwendung. Fehlt das Paket, bricht die Unterhaltung vor der ersten Antwort mit `cliUnavailable` ab.
>
> - **Produktion**: `pnpm build` paketiert die App-CLI automatisch.
> - **Lokale Entwicklung**: `pnpm dev` paketiert sie nicht. Führen Sie zuerst `pnpm nocobase cli build --universal` im Stammverzeichnis der Anwendung aus; ein Neustart der Anwendung ist danach nicht nötig.

## Leitplanken im Betrieb

- **Kontingentüberwachung und automatische Pause**: Tools, die Nutzungsfenster melden, zeigen Live-Auslastung und Reset-Zeiten an; legen Sie pro Tool einen Schwellenwert unter **Pause at** (`1–100%`) fest, um bis zum Reset keine neuen Läufe mehr anzunehmen.
- **Festplattenschutz und Workspace-Erhalt**: Fällt der freie Speicherplatz unter die Sicherheitsgrenze, pausiert der Host das Annehmen neuer Läufe (laufende Aufgaben werden nicht abgebrochen) und behält Workspaces mit uncommitteten Änderungen, damit keine Arbeit verloren geht.
- **Host-seitige Richtlinie und Selbst-Updates**: Zulässige Repositories und durchgereichte Umgebungsvariablen in `~/.nocobase-runner/policy.json` werden lokal auf dem Host gepflegt und in der Oberfläche schreibgeschützt angezeigt (geheime Werte werden niemals hochgeladen). Daemons aktualisieren sich zwischen Läufen selbst oder per `nocobase-runner update`.
- **Widerruf und Zuständigkeit**: Aktive Hosts müssen vor dem Löschen zuerst **widerrufen (revoked)** werden (macht Tokens ungültig und reiht wartende Läufe neu ein). Name, Parallelität und Kontingentgrenzen verwaltet der Eigentümer; Administratoren können Tools auf geteilten Hosts umschalten, Kontingentsperren aufheben oder jeden Host im Notfall widerrufen.

## Weiterführende Dokumentation

- Gemeldete Coding-Tools als Online-Assistenten aktivieren: [Geschäfts-Agenten](business-agents.md)
- Cloud- und lokale LLMs für Chat-Agenten und Wissensdatenbank anbinden: [Modelldienste](models.md)
- Preisregeln oder `$0`-Abo-Regeln für Coding-Tools festlegen: [Nutzung und Preise](usage.md)
- Gemeinsame SOPs und Regeln für Online-Agenten pflegen: [Skills](skills.md)
- App-CLI installieren und nutzen oder per MCP verbinden: [CLI und MCP](cli-and-mcp.md)
- Entwicklerhandbuch zu Konfiguration, Paketierung und Verteilung der App-CLI: [Entwickeln › App-CLI](../../develop/app/cli/app-cli.md)
