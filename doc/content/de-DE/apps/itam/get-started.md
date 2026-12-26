---
title: "Erste Schritte"
description: "Erste Schritte mit NocoITAM: Probieren Sie die Online-Demo aus, installieren Sie das System per Docker oder aus dem Quellcode und richten Sie es für Ihr IT-Team ein."
---

Wenn Sie sich zunächst ohne Installation umsehen möchten, öffnen Sie die [Online-Demo](https://solutions.nocobase.com/itam/). Sie werden automatisch an einem Demo-Konto angemeldet; die Daten sind fiktiv und können nicht geändert werden. Um NocoITAM selbst zu betreiben, installieren Sie es wie unten beschrieben. NocoITAM ist eine Open-Source-Anwendung auf Basis von NocoBase 3; den Quellcode finden Sie auf [GitHub](https://github.com/nocobase/NocoITAM).

<span id="install"></span>
## Installation

### Mit Docker installieren

Dies ist der empfohlene Weg – sowohl zum Ausprobieren als auch für den Produktivbetrieb. Auf einem Rechner oder Server mit installiertem Docker (Linux, macOS oder Windows in WSL) startet ein einziger Befehl NocoITAM zusammen mit PostgreSQL:

```bash
curl -fsSL https://raw.githubusercontent.com/nocobase/NocoITAM/main/scripts/get-nocoitam/install.sh | sh
```

Zum Ausprobieren können Sie stattdessen die Demodaten mitinstallieren: ein fiktives Unternehmen mit rund vierzig Mitarbeitenden samt Geräten, Lagerbeständen, Softwarelizenzen, Bestellungen, Reparaturen, Inventuren und Aussonderungen sowie Demo-Instanzen für Intune und Jamf; siehe [Demodaten](demo-data.md). Die Demodaten lassen sich nachträglich nicht entfernen – nutzen Sie diese Installation daher nicht für den Produktivbetrieb.

```bash
curl -fsSL https://raw.githubusercontent.com/nocobase/NocoITAM/main/scripts/get-nocoitam/install.sh | sh -s -- --sample-data
```

Weitere Optionen, den Zugriff von anderen Rechnern sowie Hinweise zu Upgrade und Deinstallation finden Sie unter [Mit Docker bereitstellen](docker.md).

<span id="run-from-the-source-code"></span>
### Aus dem Quellcode ausführen

Starten Sie NocoITAM aus dem Quellcode, wenn Sie den Code selbst anpassen möchten. Sie benötigen Node.js 24 oder neuer sowie pnpm 11 (führen Sie `corepack enable` aus); standardmäßig werden die Daten in einer SQLite-Datei gespeichert.

**An einen Coding-Agenten übergeben**: Öffnen Sie Claude Code, Codex, Cursor oder einen anderen Coding-Agenten in dem Ordner, in dem NocoITAM liegen soll, und geben Sie folgende Anweisung:

```text
Install NocoITAM from https://github.com/nocobase/NocoITAM, set the default language to English, start it with demo data, and follow its AGENTS.md and README.
```

Der Agent klont das Repository, installiert die Abhängigkeiten, erzeugt die Konfiguration und startet NocoITAM mit Demodaten.

**Manuell installieren**: Führen Sie im Terminal nacheinander folgende Befehle aus:

```bash
git clone https://github.com/nocobase/NocoITAM.git
cd NocoITAM
pnpm install
pnpm nocobase config init --dialect sqlite
pnpm nocobase config set i18n.defaultLocale=en-US
APP_SAMPLE_DATA=true pnpm dev
```

`i18n.defaultLocale=en-US` legt Englisch als Standardsprache fest: Die initialen Kategorien, Standorte, Abteilungen, der Geschäftsleitfaden und die Demodaten werden auf Englisch mit US-Dollar und US-Ostküstenzeit angelegt. Diese Einstellung greift nur beim ersten Start, wenn die Datenbank erstellt wird. `APP_SAMPLE_DATA=true` fügt beim ersten Start die Demodaten hinzu; lassen Sie diese Variable weg, um mit einer leeren Datenbank ohne Demodaten zu starten.

Wie Sie NocoITAM aus dem Quellcode auf einem Server bereitstellen oder mit PostgreSQL bzw. MySQL betreiben, beschreibt [Aus dem Quellcode bereitstellen](deploy-from-source.md).

## Anmelden

- **Docker**: Öffnen Sie die Adresse, die der Installer am Ende anzeigt – in der Regel `http://127.0.0.1:13000/` – und melden Sie sich mit dem angezeigten Konto und Passwort an: `admin` sowie das generierte Passwort.
- **Quellcode**: Der Coding-Agent nennt Ihnen die Adresse; bei einer manuellen Installation steht sie im Terminal in der Zeile mit `Local:`, normalerweise `http://127.0.0.1:13000/main/`. Melden Sie sich mit dem Benutzernamen `nocobase` und dem Passwort `admin123` an.

Ist Port 13000 bereits belegt, wird automatisch ein anderer Port gewählt. Mit Demodaten können Sie sich auch mit einem der Demo-Konten des IT-Teams anmelden, um das System aus Sicht der jeweiligen Rolle kennenzulernen; siehe [Demodaten](demo-data.md).

## KI-Modelle einrichten

Nur Asset Steward und die Hintergrund-Agenten benötigen einen Modelldienst; alle übrigen Funktionen arbeiten ohne KI. Bei einer Neuinstallation ist noch kein Dienst hinterlegt – fügen Sie daher zunächst unter **System settings › AI › Model services** einen Modelldienst mit zugehörigem Schlüssel hinzu, zum Beispiel DeepSeek, OpenAI, Claude, Gemini oder Qwen.

Asset Steward, die Hintergrund-Agenten und die KI-Helfer in der gesamten Anwendung verwenden das Standard-Chatmodell des Systems, bis Sie für einen einzelnen Agenten auf seiner Seite unter **Agents** ein anderes Modell festlegen. Für die Websuche wird ein suchfähiges Modell benötigt, etwa DeepSeek, OpenAI, Claude, Gemini oder Qwen über die offizielle Anbieteradresse; siehe [Modelle, Skills und Anweisungen](agents.md#models-skills-and-instructions).

## Vor dem Produktiveinsatz

Ein Produktivsystem läuft auf einem Server mit einer frischen Datenbank ohne Demodaten. Was Sie lokal auf Ihrem Rechner eingerichtet haben, wird dabei nicht übernommen – führen Sie daher die folgenden Schritte direkt auf dem Produktivserver aus.

### Unternehmen beschreiben

1. Legen Sie unter **System settings › Business settings** Währung, Zeitzone, KI-Arbeitssprache sowie die Personen fest, die Bestellungen und Aussonderungen freigeben dürfen (standardmäßig der **IT Asset Manager**). Passen Sie bei Bedarf die Erinnerungsschwellenwerte und Nummernkreise an. Siehe [Geschäftseinstellungen](settings.md).
2. Dokumentieren Sie unter **System settings › AI › Business guidance** die Regeln Ihres Unternehmens: Unternehmensgröße und Standorte, die Standardausstattung je Rolle, Austauschzyklen, Budgets und Freigabegrenzen. Asset Steward und sämtliche Agenten arbeiten nach diesem Leitfaden; siehe [Geschäftsleitfaden](agents.md#business-guidance).
3. Vervollständigen Sie unter **Reference data** die Kategorien, Modelle, Lieferanten, Standorte und Abteilungen und definieren Sie die Onboarding-Ausstattungen für Abteilungen und Positionen; siehe [Stammdaten](master-data.md) und [Personen, Ein- und Austritte](people.md#onboarding-kits-and-preparing-joiners).

### Teammitglieder anlegen

Die Selbstregistrierung ist standardmäßig deaktiviert. Legen Sie unter **System settings › Users** Konten für Ihr IT-Team an oder versenden Sie Einladungen und weisen Sie die Rolle **IT Asset Manager** oder **IT Support** zu; siehe [Rollen und Berechtigungen](roles-and-permissions.md). Reguläre Mitarbeitende benötigen kein Benutzerkonto – sie werden als Personen unter **Reference data › People** geführt.

### Geräteverwaltungsplattformen anbinden

Wenn Sie Computer und Smartphones über Microsoft Intune oder Jamf Pro verwalten, binden Sie diese unter **System settings › Business settings › MDM** an. Nach der Einrichtung synchronisiert das System jede Nacht die Geräteliste und gleicht sie anhand der Seriennummer mit dem Inventar ab; Geräte mit Abweichungen erscheinen unter **MDM review**; siehe [Intune und Jamf anbinden](device-sync.md).

### Daten importieren

Um Ihr bestehendes Inventar zu übernehmen, [importieren Sie CSV-Dateien](import-and-export.md) in den jeweiligen Listen. Verknüpfte Datensätze werden über ihren Namen zugeordnet – importieren Sie daher zuerst die Stammdaten wie Standorte, Abteilungen, Personen und Modelle und anschließend Geräte, Lagerbestände und Softwarelizenzen.

Personen, deren Eintrittsdatum beim Anlegen mehr als 30 Tage zurückliegt, werden als Bestandsmitarbeitende geführt und durchlaufen kein Onboarding. Sobald Ihre Assets erfasst sind, erscheinen Risiken wie Ablaufdaten, Überbelegungen oder knappe Lagerbestände unter **Needs attention** auf der [Workbench](workbench-and-reports.md#needs-attention).
