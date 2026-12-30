---
title: Erste Schritte
description: NocoReach installieren, ein Projekt anlegen, KI-Modelle und Datenquellen einrichten, einen lokalen Agenten verbinden und die erste Aufgabe abschließen.
---

Wenn Sie sich ohne Installation umschauen möchten, öffnen Sie die [Online-Demo](https://solutions.nocobase.com/reach/). Sie werden automatisch mit einem Demokonto angemeldet; die Daten sind fiktiv. Um NocoReach selbst zu betreiben, installieren Sie es wie unten beschrieben. NocoReach ist eine Open-Source-Anwendung auf Basis von NocoBase 3; der Quellcode liegt auf [GitHub](https://github.com/nocobase/NocoReach).

<span id="install"></span>
## Installation

### Mit Docker installieren

Dies ist der empfohlene Weg – sowohl zum Ausprobieren als auch für den Produktivbetrieb. Auf einem Rechner oder Server mit Docker (Linux, macOS oder Windows unter WSL) startet ein einziger Befehl NocoReach zusammen mit PostgreSQL:

```bash
curl -fsSL https://raw.githubusercontent.com/nocobase/NocoReach/main/scripts/get-nocoreach/install.sh | sh
```

Wenn Sie NocoReach zunächst testen möchten, verwenden Sie stattdessen diesen Befehl, der die [Demodaten](demo-data.md) mitinstalliert. Der erste Start dauert einige Minuten, weil die Demodaten erzeugt werden. Sie lassen sich nicht wieder entfernen; verwenden Sie ein System mit Demodaten daher nicht für die eigentliche Arbeit.

```bash
curl -fsSL https://raw.githubusercontent.com/nocobase/NocoReach/main/scripts/get-nocoreach/install.sh | sh -s -- --sample-data
```

Informationen zu weiteren Optionen, dem Zugriff von anderen Rechnern sowie zum Aktualisieren und Entfernen finden Sie unter [Mit Docker bereitstellen](docker.md).

<span id="run-from-the-source-code"></span>
### Aus dem Quellcode ausführen

Führen Sie NocoReach aus dem Quellcode aus, wenn Sie den Code ändern möchten. Sie benötigen Node.js 24 oder neuer sowie pnpm 11 (führen Sie `corepack enable` aus). Standardmäßig werden die Daten in einer SQLite-Datei gespeichert.

**Einem Coding-Agenten übergeben**: Öffnen Sie Claude Code, Codex, Cursor oder einen anderen Coding-Agenten in dem Ordner, in dem NocoReach liegen soll, und geben Sie ihm folgenden Auftrag:

```text
Install NocoReach from https://github.com/nocobase/NocoReach, set the default language to English, start it with demo data, and follow its AGENTS.md and README.
```

**Manuell installieren**: Führen Sie diese Befehle nacheinander in einem Terminal aus:

```bash
git clone https://github.com/nocobase/NocoReach.git
cd NocoReach
pnpm install
pnpm nocobase config init --dialect sqlite
APP_DEFAULT_LOCALE=en-US APP_SAMPLE_DATA=true pnpm dev
```

`APP_DEFAULT_LOCALE=en-US` legt Englisch als Standardsprache fest, und `APP_SAMPLE_DATA=true` lädt beim ersten Start die Demodaten. Lassen Sie diese Variable weg, um mit einer neuen Datenbank ohne Demodaten zu starten. Die Sprache der Oberfläche können Sie jederzeit im Kontomenü auf Deutsch umstellen.

Wie Sie NocoReach aus dem Quellcode auf einem Server bereitstellen oder mit PostgreSQL bzw. MySQL betreiben, erfahren Sie unter [Aus dem Quellcode bereitstellen](deploy-from-source.md).

## Anmelden

- **Docker**: Öffnen Sie die Adresse, die das Installationsskript am Ende ausgibt (in der Regel `http://127.0.0.1:13000/`), und melden Sie sich mit dem angezeigten Konto und Passwort an: `admin` und ein automatisch erzeugtes Passwort.
- **Quellcode**: Die Adresse steht im Terminal in der Zeile, die mit `Local:` beginnt – normalerweise `http://127.0.0.1:13000/main/`. Benutzername und Passwort finden Sie in `config.yml` unter `users.initialAdmin`; der Standardbenutzername ist `nocobase`.

Ist Port 13000 bereits belegt, wird automatisch ein anderer Port verwendet.

## Ein Projekt anlegen

Ein Projekt steht für eine Website oder ein Produkt und hat eigene Datenquellen, eine eigene tägliche Analyse sowie eigene Chancen und Aufgaben.

1. Klicken Sie oben auf der Seite auf den Projektnamen und wählen Sie **Projekt hinzufügen**.
2. Geben Sie **Projektname** und **Website-URL** ein und wählen Sie die **Sprache für KI-Inhalte**. Die tägliche Analyse, Chancen, Aufgabendokumente und das Projektgedächtnis werden in dieser Sprache verfasst.
3. Klicken Sie auf **Erstellen und Daten anbinden**.

![Der Dialog zum Hinzufügen eines Projekts mit Name, Website-URL und Sprache für KI-Inhalte](https://static-docs.nocobase.com/v3/apps/reach/en/new-project.webp)

## KI-Modelle einrichten

Die tägliche Analyse, Bearbeitung und Vorschläge sowie der Chatbereich verwenden Cloud-Modelle, die Sie nach Verbrauch direkt beim Modellanbieter bezahlen.

1. Öffnen Sie **KI-Team › Agent** und klicken Sie auf **Modelldienst verbinden**.
2. Wählen Sie einen Anbieter, fügen Sie den API-Schlüssel ein und speichern Sie, sobald der Test erfolgreich war.

Danach funktionieren alle drei sofort. Um für einen davon ein anderes Modell zu wählen, klicken Sie daneben auf **Einstellungen**; siehe [Agenten verwalten](agents.md#model-services).

<span id="connect-your-first-data-source"></span>
## Die erste Datenquelle verbinden

Öffnen Sie **Einstellungen › Datenquellen**. Es gibt drei Möglichkeiten, zu beginnen:

- **Datenquellen auf Ihrer Website finden**: Geben Sie die Adresse Ihrer Website ein und klicken Sie auf **Daten entdecken**. NocoReach liest die Startseite und ihre Links, listet gefundene Dokumentationsseiten, GitHub-Repositorys und Community-Foren auf und verbindet sie nach Ihrer Bestätigung.
- **Einen Agenten auf Ihrem Computer verwenden**: Klicken Sie auf **Anweisungen für Ihren Agenten kopieren** und fügen Sie sie in Claude Code oder Codex auf Ihrem Computer ein. Der Agent legt einen Verbindungsplan vor und verbindet nach Ihrer Bestätigung alles. Autorisierungen und Tokens geben Sie weiterhin selbst im Browser ein.
- **Einzeln verbinden**: Wählen Sie auf der Seite eine Datenquelle und klicken Sie auf **Verbinden**.

Beginnen Sie am besten mit **Website-Inhalte** und [Google](google.md). Für die erste genügt eine Adresse; die zweite liefert Traffic- und Suchdaten, auf denen der größte Teil der Analyse beruht. Zu den übrigen Datenquellen siehe [Datenquellen im Überblick](connections.md).

Sobald die Daten synchronisiert sind, klicken Sie unter **Erkenntnisse** auf **Analyse aktualisieren**, um die erste Analyse zu starten. Danach läuft sie täglich um 09:00 Uhr.

## Einen lokalen Agenten verbinden

Aufgaben wie das Schreiben eines Artikels oder das Ändern der Website führt Claude Code oder Codex auf Ihrem Computer oder Server aus, und zwar mit dem dort angemeldeten Konto.

1. Installieren Sie Claude Code oder Codex auf einem Computer, der dauerhaft eingeschaltet und online ist, und melden Sie sich an.
2. Öffnen Sie **KI-Team › Agent**, klicken Sie auf **Laufzeitumgebung hinzufügen** und führen Sie den angezeigten Befehl auf diesem Computer aus.
3. Sobald die Laufzeitumgebung online ist, aktivieren Sie den lokalen Agenten und legen ihn als Standard des Projekts fest.

Damit Agenten Ihre Website ändern können, verbinden Sie unter **Datenquellen** außerdem **Website-Quellcode (Git-Repository)**; um Artikel in einem CMS zu veröffentlichen, verbinden Sie **Blog-CMS**. Siehe [Veröffentlichungsziele](publishing-targets.md).

## Die erste Aufgabe abschließen

1. Öffnen Sie **Chancen**, wählen Sie eine aus und lesen Sie Wachstumspotenzial und Belege.
2. Klicken Sie auf **An Agenten übergeben**. NocoReach erstellt die Aufgabe und öffnet ihre Seite; Aufgabenbeschreibung und Belege sind bereits eingetragen.
3. Prüfen Sie Aufgabenbeschreibung, Ablaufplan und zu ändernde Seiten und klicken Sie auf **Starten**.
4. Wenn der Agent fertig ist, wechselt die Aufgabe zu **Bestätigung erforderlich**, und Sie werden benachrichtigt. Prüfen Sie das Ergebnis und bearbeiten Sie es direkt, fordern Sie Änderungen an oder geben Sie es frei.
5. Nach der Freigabe werden die Änderungen zusammengeführt und gehen live, oder der Artikel wird als Entwurf in Ihrem CMS gespeichert. NocoReach vergleicht an Tag 7 und Tag 28 die Daten vor und nach der Veröffentlichung; siehe [Ergebnisse](results.md).
