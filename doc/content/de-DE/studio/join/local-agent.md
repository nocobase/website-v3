---
title: Studio über einen lokalen Coding-Agenten nutzen
metaDescription: Verbinden Sie Claude Code, Codex, OpenCode oder einen anderen lokalen Coding-Agenten über nb-studio mit NocoBase Studio, um Aufgaben zu prüfen, Anforderungen anzulegen und die Auslieferung in natürlicher Sprache zu verfolgen.
---

Wenn Sie bevorzugt direkt in einem **Coding-Agenten auf Ihrem eigenen Rechner** arbeiten (etwa lokal installiertes Claude Code, Codex, OpenCode oder Pi), können Sie diesen über die CLI `nb-studio` mit dem NocoBase Studio Ihres Teams verbinden. Nach der Verbindung bleiben Sie einfach in Ihrer lokalen Konversation, um offene Aufgaben abzufragen, lokale Dokumente in Studio-Anforderungen umzuwandeln, Blockaden zu analysieren oder Antworten in natürlicher Sprache zu posten – während die eigentliche Programmierung, automatisierte Prüfungen und modellübergreifende Reviews weiterhin auf den geteilten Runtimes Ihres Teams laufen.

Wenn Sie als Team-Administrator Runner bereitstellen, Cluster prüfen, Protokolle auswerten und Studio über Ihren lokalen Coding-Agenten optimieren möchten, lesen Sie [Studio mit einem lokalen Agenten betreiben](../admin/local-agent-ops.md).

## Voraussetzungen

- **Node.js 24+** und **npm** lokal installiert.
- Mindestens ein lokaler Coding-Agent installiert und angemeldet.
- Netzwerkzugriff auf die Studio-URL Ihres Teams sowie ein aktives Studio-Konto.

## In einem Schritt verbinden

1. Melden Sie sich in Studio an, öffnen Sie oben rechts das Avatar-Menü und wählen Sie **Use Studio in your agent**.
2. Kopieren Sie den erzeugten Einrichtungs-Prompt und fügen Sie ihn direkt in Ihren lokalen Coding-Agenten ein.
3. Der Agent lädt die passende Version der `nb-studio`-CLI von Ihrer Studio-Instanz herunter und gibt eine Browser-Autorisierungs-URL aus. Öffnen Sie diesen Link im Browser, um die Anmeldung zu bestätigen (lassen Sie den Terminalbefehl laufen, bis die Autorisierung abgeschlossen ist).
4. Nach erfolgreicher Autorisierung verifiziert der Agent Ihre Identität und installiert automatisch den offiziellen Skill `nb-studio-cli`.

![Einrichtungsanweisungen für Studio in den lokalen Coding-Agenten kopieren](https://static-docs.nocobase.com/v3/studio/local-agent-connect-en-20261225.webp)

> [!NOTE] Link-Ablauf und Berechtigungen
> Der Download-Link im Einrichtungs-Prompt läuft nach 30 Minuten ab; erzeugen Sie bei Bedarf einfach über das Avatar-Menü einen neuen. Anmeldedaten werden im Schlüsselbund Ihres Betriebssystems statt in Klartextdateien gespeichert. `nb-studio` setzt strikt Ihre persönlichen Kontoberechtigungen durch und greift niemals auf nicht freigegebene Projekte zu.

## Tägliche Abläufe in natürlicher Sprache

Nach der Verbindung müssen Sie keine CLI-Flags auswendig lernen – sprechen Sie einfach in normaler Sprache mit Ihrem lokalen Coding-Agenten:

```prompt
Prüfe, welche Studio-Aufgaben auf mich warten, und liste sie nach Dringlichkeit auf.
```

```prompt
Lies docs/supplier-rating.md und erstelle für die darin enthaltenen Anforderungen Aufgaben im Projekt „Supplier Management“. Belasse sie zunächst im Backlog, ohne sie zu starten.
```

```prompt
Prüfe, was PUR-23 blockiert, und nenne mir die Geschäftsregeln, die noch geklärt werden müssen. Poste noch keinen Kommentar.
```

Sie können auch beliebige Studio-Aufgaben-URLs direkt aus Ihrem Browser einfügen, damit Ihr lokaler Agent den Aufgabenkontext liest, die Lage analysiert oder einen Antwortentwurf formuliert.

## Status prüfen und Umgebungen wechseln

Um Ihre Anmeldung manuell zu prüfen, die vom verbundenen Server unterstützten Befehle einzusehen oder im Terminal zwischen mehreren Studio-Instanzen zu wechseln, führen Sie aus:

```bash
nb-studio whoami
nb-studio docs
nb-studio profile list
nb-studio profile use <profile-name>
nb-studio update
```

Alle Unterbefehle und Optionen finden Sie in der [nb-studio-CLI-Referenz](../reference/cli.md). Wenn Sie lieber direkt im Browser mit einem Agenten auf der Runtime Ihres Teams chatten möchten, nutzen Sie [My Sessions](runner-agent.md).
