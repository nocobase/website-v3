---
title: "Erste Schritte"
description: "Erste Schritte mit NocoSupport: Probieren Sie die Online-Demo aus, installieren Sie NocoSupport mit Docker oder aus dem Quellcode und richten Sie es für Ihr Support-Team ein."
---

Wenn Sie sich ohne Installation umschauen möchten, öffnen Sie die [Online-Demo](https://solutions.nocobase.com/support/). Sie werden automatisch mit einem Demokonto angemeldet; die Daten sind fiktiv und können nicht geändert werden. Um NocoSupport selbst zu betreiben, installieren Sie es wie unten beschrieben. NocoSupport ist eine Open-Source-Anwendung auf Basis von NocoBase 3; der Quellcode liegt auf [GitHub](https://github.com/nocobase/NocoSupport).

<span id="install"></span>
## Installation

### Mit Docker installieren

Dies ist der empfohlene Weg – sowohl zum Ausprobieren als auch für den Produktivbetrieb. Auf einem Rechner oder Server mit installiertem Docker (Linux, macOS oder Windows unter WSL) startet ein einziger Befehl NocoSupport zusammen mit PostgreSQL:

```bash
curl -fsSL https://raw.githubusercontent.com/nocobase/NocoSupport/main/scripts/get-nocosupport/install.sh | sh
```

Wenn Sie NocoSupport zunächst testen möchten, installieren Sie es stattdessen mit Demodaten: dem Support-Team eines fiktiven Softwareanbieters samt Kunden, Tickets aus allen Kanälen, Aufgaben, Freigaben und Artikeln der Wissensdatenbank; siehe [Demodaten](demo-data.md). Die Demodaten lassen sich nicht wieder entfernen; verwenden Sie diese Installation daher nicht für den produktiven Einsatz.

```bash
curl -fsSL https://raw.githubusercontent.com/nocobase/NocoSupport/main/scripts/get-nocosupport/install.sh | sh -s -- --sample-data
```

Die Standardsprache ist Englisch, ebenso die Demodaten. Ergänzen Sie `--lang zh-CN` für vereinfachtes Chinesisch. Informationen zu weiteren Optionen, dem Zugriff von anderen Rechnern sowie zum Aktualisieren und Entfernen finden Sie unter [Mit Docker bereitstellen](docker.md).

<span id="run-from-the-source-code"></span>
### Aus dem Quellcode ausführen

Starten Sie NocoSupport aus dem Quellcode, wenn Sie Änderungen am Code vornehmen möchten. Sie benötigen Node.js 24 oder neuer sowie pnpm 11 (führen Sie `corepack enable` aus); standardmäßig werden die Daten in einer SQLite-Datei gespeichert.

**Einem Coding-Agenten übergeben**: Öffnen Sie Claude Code, Codex, Cursor oder einen anderen Coding-Agenten in dem Ordner, in dem NocoSupport liegen soll, und geben Sie ihm folgenden Auftrag:

```text
Install NocoSupport from https://github.com/nocobase/NocoSupport, set the default language to English, start it with demo data, and follow its AGENTS.md and README.
```

Der Agent klont das Repository, installiert die Abhängigkeiten, erzeugt die Konfiguration und startet NocoSupport mit Demodaten.

**Manuell installieren**: Führen Sie diese Befehle nacheinander in einem Terminal aus:

```bash
git clone https://github.com/nocobase/NocoSupport.git
cd NocoSupport
pnpm install
pnpm nocobase config init --dialect sqlite
APP_SAMPLE_DATA=true pnpm dev
```

`APP_SAMPLE_DATA=true` lädt beim ersten Start die Demodaten; lassen Sie die Variable weg, um mit einer leeren Datenbank ohne Demodaten zu starten. Die Standardsprache ist Englisch, und auch die Demodaten sind auf Englisch verfasst. Für vereinfachtes Chinesisch führen Sie `pnpm nocobase config set i18n.defaultLocale=zh-CN` vor dem ersten `pnpm dev` aus: Diese Einstellung wirkt nur beim ersten Start, und die Demodaten werden dann auf vereinfachtem Chinesisch angelegt.

Wie Sie NocoSupport aus dem Quellcode auf einem Server bereitstellen oder mit PostgreSQL bzw. MySQL betreiben, erfahren Sie unter [Aus dem Quellcode bereitstellen](deploy-from-source.md).

## Anmelden

- **Docker**: Öffnen Sie die Adresse, die das Installationsskript am Ende ausgibt (in der Regel `http://127.0.0.1:13000/`), und melden Sie sich mit dem angezeigten Konto und Passwort an: `admin` und ein automatisch erzeugtes Passwort.
- **Quellcode**: Der Coding-Agent nennt Ihnen die Adresse; bei einer manuellen Installation finden Sie sie im Terminal in der Zeile, die mit `Local:` beginnt – normalerweise `http://127.0.0.1:13000/main/`. Melden Sie sich mit dem Benutzernamen `nocobase` und dem Passwort `admin123` an.

Ist Port 13000 bereits belegt, wird automatisch ein anderer Port verwendet. Mit den Demodaten können Sie sich außerdem als Mitglied des Demo-Support-Teams anmelden oder das Kundenportal als Kunde öffnen; siehe [Demodaten](demo-data.md).

<span id="set-up-ai-models"></span>
## KI-Modelle einrichten

Nur der Agent benötigt einen Modelldienst; alle anderen Funktionen arbeiten ohne KI-Modell.

1. Fügen Sie unter **System settings › AI › Models** einen Modelldienst hinzu und tragen Sie dessen Schlüssel ein – zum Beispiel DeepSeek, OpenAI, Claude, Gemini oder Qwen.
2. Öffnen Sie **Agent** in der Seitenleiste, wählen Sie ein Modell aus und speichern Sie.

Der Agent ist standardmäßig aktiviert und beginnt sofort zu arbeiten, sobald Sie ein Modell ausgewählt haben. Ticket-Inhalte werden an den Anbieter des ausgewählten Modells übermittelt. Was die einzelnen Fähigkeiten leisten, erfahren Sie unter [Die Agenten-Seite](agents.md).

## Vor dem produktiven Einsatz

Ein Produktivsystem läuft auf einem Server mit einer frischen Datenbank ohne Demodaten. Einstellungen, die Sie lokal auf Ihrem Rechner getestet haben, werden dabei nicht übernommen – führen Sie daher die folgenden Schritte direkt auf Ihrem Server-System aus, nachdem Sie dort die [KI-Modelle eingerichtet](#set-up-ai-models) haben.

### Services und Regeln einrichten

1. Legen Sie unter **System settings › Service catalog** die Arbeitszeiten sowie die Zielzeiten für jede Priorität passend zu Ihren angebotenen Services fest und wählen Sie einen Standard-Service; siehe [Services und SLA](services-and-sla.md).
2. Erstellen Sie unter **Tags** die von Ihnen häufig genutzten Tags und legen Sie unter **Assignment rules** fest, an wen neue Tickets gehen; siehe [Geschäftskonfiguration](settings.md).
3. Passen Sie unter **System settings › Ticket rules** die Wiedereröffnungsfrist sowie die Erinnerung und automatische Schließung für Tickets an, die auf eine Kundenantwort warten; siehe [Ticket-Regeln](ticket-rules.md).
4. Hinterlegen Sie unter **Agent** in der Seitenleiste den **Background**: Ihr Unternehmen, Produkte und Editionen, Servicerichtlinien und weitere Grundlagen. Der Agent bezieht diese Informationen bei seiner Arbeit für Ihr Team ein; siehe [Die Agenten-Seite](agents.md#basics).

### Teammitglieder hinzufügen

NocoSupport bietet keine Selbstregistrierung. Legen Sie unter **System settings › Users** Konten für Ihr Support-Team an oder versenden Sie Einladungen und weisen Sie jeder Person die Rolle **Agent** oder **Supervisor** zu; siehe [Rollen und Berechtigungen](roles-and-permissions.md).

### Kunden erfassen

Legen Sie unter **Customers** in der Seitenleiste Firmen und Kontakte an und erfassen Sie im Tab **Services** der jeweiligen Firma die gebuchten Services samt Laufzeiten; siehe [Firmen und Kontakte](customers.md). Damit Kunden Tickets online einreichen und verfolgen können, aktivieren Sie beim jeweiligen Kontakt **Portal sign-in**; siehe [Kundenportal](customer-portal.md).

### Kanäle verbinden

Verbinden Sie unter **System settings › Connections** Ihr Support-Postfach, das Webformular, die gewünschten Chat-Plattformen sowie die API; siehe [Kanäle und Gruppenzuordnung](channels.md). Eine Gruppe oder ein Chat auf einer Chat-Plattform muss zunächst einer Firma zugeordnet werden, bevor dortige Nachrichten zu Tickets dieser Firma werden.

### Wissensdatenbank vorbereiten

Verfassen Sie Hilfeartikel unter **Knowledge** in der Seitenleiste oder binden Sie Ihre bestehende Produktdokumentation unter **External documents** ein; siehe [Wissensdatenbank](knowledge.md). Sowohl Antwortentwürfe als auch automatische Antworten stützen sich auf diese Inhalte.
