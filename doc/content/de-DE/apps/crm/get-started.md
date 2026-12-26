---
title: "Erste Schritte"
description: "Erste Schritte mit NocoCRM: Probieren Sie die Online-Demo aus, installieren Sie NocoCRM mit Docker oder aus dem Quellcode und richten Sie es für Ihr Team ein."
---

Wenn Sie sich ohne Installation umschauen möchten, öffnen Sie die [Online-Demo](https://solutions.nocobase.com/crm/). Sie werden automatisch mit einem Demokonto angemeldet; die Daten sind fiktiv und können nicht geändert werden. Um NocoCRM selbst zu betreiben, installieren Sie es wie unten beschrieben. NocoCRM ist eine Open-Source-Anwendung auf Basis von NocoBase 3; der Quellcode liegt auf [GitHub](https://github.com/nocobase/NocoCRM).

<span id="install"></span>
## Installation

### Mit Docker installieren

Dies ist der empfohlene Weg – sowohl zum Ausprobieren als auch für den Produktivbetrieb. Auf einem Rechner oder Server mit installiertem Docker (Linux, macOS oder Windows unter WSL) startet ein einziger Befehl NocoCRM zusammen mit PostgreSQL:

```bash
curl -fsSL https://raw.githubusercontent.com/nocobase/NocoCRM/main/scripts/get-nococrm/install.sh | sh
```

Wenn Sie NocoCRM zunächst testen möchten, installieren Sie es stattdessen mit Demodaten – einem fiktiven Vertriebsteam samt Kunden, Deals, Aufgaben und Freigaben; siehe [Demodaten](demo-data.md). Die Demodaten lassen sich nicht wieder entfernen; verwenden Sie diese Installation daher nicht für den produktiven Einsatz.

```bash
curl -fsSL https://raw.githubusercontent.com/nocobase/NocoCRM/main/scripts/get-nococrm/install.sh | sh -s -- --sample-data
```

Informationen zu weiteren Optionen, dem Zugriff von anderen Rechnern sowie zum Aktualisieren und Entfernen finden Sie unter [Mit Docker bereitstellen](docker.md).

<span id="run-from-the-source-code"></span>
### Aus dem Quellcode ausführen

Starten Sie NocoCRM aus dem Quellcode, wenn Sie Änderungen am Code vornehmen möchten. Sie benötigen Node.js 24 oder neuer sowie pnpm 11 (führen Sie `corepack enable` aus); standardmäßig werden die Daten in einer SQLite-Datei gespeichert.

**Einem Coding-Agenten übergeben**: Öffnen Sie Claude Code, Codex, Cursor oder einen anderen Coding-Agenten in dem Ordner, in dem NocoCRM liegen soll, und geben Sie ihm folgenden Auftrag:

```text
Install NocoCRM from https://github.com/nocobase/NocoCRM, set the default language to English, start it with demo data, and follow its AGENTS.md and README.
```

Der Agent klont das Repository, installiert die Abhängigkeiten, erzeugt die Konfiguration und startet NocoCRM mit Demodaten.

**Manuell installieren**: Führen Sie diese Befehle nacheinander in einem Terminal aus:

```bash
git clone https://github.com/nocobase/NocoCRM.git
cd NocoCRM
pnpm install
pnpm nocobase config init --dialect sqlite
APP_DEFAULT_LOCALE=en-US APP_SAMPLE_DATA=true pnpm dev
```

`APP_DEFAULT_LOCALE=en-US` legt Englisch als Standardsprache fest, und `APP_SAMPLE_DATA=true` lädt beim ersten Start die Demodaten. Lassen Sie diese Variable weg, um mit einer leeren Datenbank ohne Demodaten zu starten.

Wie Sie NocoCRM aus dem Quellcode auf einem Server bereitstellen oder mit PostgreSQL bzw. MySQL betreiben, erfahren Sie unter [Aus dem Quellcode bereitstellen](deploy-from-source.md).

## Anmelden

- **Docker**: Öffnen Sie die Adresse, die das Installationsskript am Ende ausgibt (in der Regel `http://127.0.0.1:13000/`), und melden Sie sich mit dem angezeigten Konto und Passwort an: `admin` und ein automatisch erzeugtes Passwort.
- **Quellcode**: Der Coding-Agent nennt Ihnen die Adresse; bei einer manuellen Installation finden Sie sie im Terminal in der Zeile, die mit `Local:` beginnt – normalerweise `http://127.0.0.1:13000/main/`. Melden Sie sich mit dem Benutzernamen `nocobase` und dem Passwort `admin123` an.

Ist Port 13000 bereits belegt, wird automatisch ein anderer Port verwendet. Mit den Demodaten können Sie sich außerdem als eine der vier fiktiven Vertriebspersonen anmelden; siehe [Demodaten](demo-data.md).

<span id="set-up-ai-models"></span>
## KI-Modelle einrichten

Die KI-Funktionen von NocoCRM benötigen einen Modelldienst. Eine neue Installation enthält noch keinen – legen Sie daher zuerst unter **System settings › AI › Model services** einen Modelldienst an.

![Die Seite Model services mit einem eingerichteten DeepSeek-Dienst](https://static-docs.nocobase.com/v3/apps/crm/models.webp)

Öffnen Sie anschließend **AI › Agents**:

- Wählen Sie in den **Settings** des **Sales Expert** die **Available models** aus. Mindestens ein Modell muss ausgewählt sein, sonst kann niemand eine Unterhaltung starten.
- Ein Hintergrund-Agent ohne festgelegtes Modell verwendet automatisch das erste Modell aus den Modelldiensten. Wenn ein bestimmter Agent ein anderes Modell nutzen soll, wählen Sie es in den **Settings** auf der jeweiligen Agenten-Seite aus.

## Vor dem produktiven Einsatz

Ein Produktivsystem läuft auf einem Server mit einer frischen Datenbank ohne Demodaten. Einstellungen, die Sie lokal auf Ihrem Rechner getestet haben, werden dabei nicht übernommen – führen Sie daher die folgenden Schritte direkt auf Ihrem Server-System aus.

### Ihr Unternehmen beschreiben

1. Legen Sie unter **System settings › Business settings** die Währung, die Geschäftszeitzone und die Arbeitssprache der KI fest und passen Sie bei Bedarf die Fristen für Erinnerungen und stagnierende Datensätze an; siehe [Geschäftseinstellungen](settings.md).
2. Beschreiben Sie unter **System settings › AI › Business guidance** Ihr Unternehmen: was Sie verkaufen, welche Editionen und Preise es gibt und wer Ihre Zielkunden sind. Die Agenten nennen Kunden niemals einen Preis, der dort nicht hinterlegt ist; siehe [Geschäftsleitfaden](agents.md#business-guidance).
3. Wenn Sie Kundeninformationen erfassen möchten, für die NocoCRM standardmäßig kein Feld vorsieht, legen Sie [benutzerdefinierte Felder](custom-fields.md) an.

### Teammitglieder hinzufügen

Legen Sie unter **System settings › Users** neue Benutzer an oder laden Sie Teammitglieder ein und weisen Sie ihnen die Rolle **Salesperson** oder **Sales manager** zu. Da Sales Manager über Freigaben entscheiden, benötigen Sie mindestens eine Person mit dieser Rolle; siehe [Rollen und Berechtigungen](roles-and-permissions.md#add-members-and-assign-roles).

### Postfächer verbinden

Jedes Teammitglied verbindet sein eigenes E-Mail-Postfach unter **Communication › Mailboxes**. Sobald ein Postfach verbunden ist, erscheinen die mit Kunden ausgetauschten E-Mails direkt an den zugehörigen Datensätzen, und die Agenten beziehen sie beim Nachfassen mit ein; siehe [E-Mail](mail.md).

### Daten importieren

Um Ihre bestehenden Kunden zu übernehmen, [importieren Sie CSV-Dateien](import-and-export.md) für Leads, Firmen, Kontakte und Deals.

Sobald Ihr Team Leads anlegt und Aktivitäten dokumentiert, erscheinen die ersten Vorschläge der [Lead-Nachverfolgung](lead-follow-up.md) und [Deal-Nachverfolgung](opportunity-follow-up.md) unter [**To decide**](inbox.md).
