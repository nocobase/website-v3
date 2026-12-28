---
title: Anwendung erstellen
metaDescription: Lassen Sie den Agenten in einem leeren Verzeichnis eine NocoBase-Anwendung mit SQLite erstellen, melden Sie sich an, lernen Sie AGENTS.md, Regeln, Skills und App foundation kennen und erstellen Sie den ersten Git-Commit.
---

Auf dieser Seite erstellen Sie die ITAM-Anwendung `itam-lite`. Alle folgenden Seiten entwickeln direkt darauf weiter.

## 1. Skill zum Erstellen von Anwendungen installieren

```bash
npx skills@latest add nocobase/skills-v3 --skill nocobase-create-app -g
```

Wählen Sie bei der Abfrage das von Ihnen genutzte Coding-Tool aus. Dieser Skill dient ausschließlich zum Anlegen der Anwendung; sobald sie existiert, übernehmen die mit der Anwendung ausgelieferten Entwicklungs-Skills.

## 2. Anwendung vom Agenten erstellen lassen

Legen Sie ein leeres Verzeichnis `itam-lite` an und starten Sie darin eine Sitzung Ihres Coding-Agenten:

```prompt
Erstelle im aktuellen Verzeichnis eine NocoBase-3-Anwendung mit SQLite als Datenbank. Sobald sie läuft, teile mir die URL und das Anmeldekonto mit.
```

Der Agent prüft die Versionen von Node.js und pnpm, legt das Projekt an, installiert die Abhängigkeiten, erzeugt die Konfiguration, startet die Anwendung und teilt Ihnen die URL (zum Beispiel `http://127.0.0.1:13000/main/`) sowie die Zugangsdaten mit. Wenn Sie die Anwendung manuell erstellen möchten oder auf Probleme stoßen, lesen Sie im Core-Leitfaden [Anwendung erstellen](../getting-started/develop-your-first-app.md#create-and-start-the-application).

Melden Sie sich mit `nocobase` / `admin123` an – anschließend sehen Sie die Startseite.

![Die Startseite nach der Anmeldung](https://static-docs.nocobase.com/20261030-itam-lite-create-app-home.webp)

## 3. Vier Bestandteile des Projekts

| Ort | Was es ist | Gepflegt von |
| --- | --- | --- |
| `AGENTS.md` | Regeln und Wegweiser, die der Agent vor jeder Aufgabe liest: wohin Code gehört und welche Fähigkeiten direkt aus Plugins verwendet werden | Menschen und Agenten; möglichst knapp halten |
| `.agents/rules/` | Projektspezifische Konventionen dieser Anwendung, etwa Geschäftsregeln und Benennungen | Menschen und Agenten; wird zusammen mit dem Code committet |
| `.agents/skills/` | Entwicklungs-Skills, die aus den Abhängigkeiten passend zu den installierten Versionen synchronisiert werden | Automatisch synchronisiert; nicht manuell bearbeiten |
| App foundation | Die Seite **System settings › App foundation**, die alle genutzten Core-Fähigkeiten der Anwendung auflistet | NocoBase |

Öffnen Sie jetzt **App foundation** – dort sehen Sie Fähigkeiten wie Datenmodellierung, Benutzer und Organisationen, Berechtigungen, Benachrichtigungen sowie Workflows und Freigaben. Wenn Sie später das Geräteverzeichnis, Geräteanträge und Freigaben sowie Rollen und Berechtigungen umsetzen, nutzt der Agent diese Module direkt, statt sie neu zu programmieren.

![App foundation](https://static-docs.nocobase.com/20261030-itam-lite-create-app-foundation.webp)

## 4. Erster Commit

```prompt
Initialisiere ein Git-Repository und erstelle den ersten Commit.
```

`config.yml` (mit Geheimnissen), die SQLite-Datenbank, `node_modules/` und `.agents/skills/` sind bereits über `.gitignore` ausgeschlossen. Ab diesem Punkt committet der Agent nach jedem Schritt.

**Fertig, wenn**: Sie nach der Anmeldung als Administrator die Startseite sehen und `git log` den ersten Commit anzeigt.
