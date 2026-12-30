---
title: "Aus dem Quellcode bereitstellen"
description: "Erstellen Sie NocoITAM aus dem Quellcode und stellen Sie es auf einem Server bereit, konfigurieren Sie Sprache, Administrator, Verschlüsselungsschlüssel sowie Adresse und betreiben Sie es mit PostgreSQL oder MySQL."
---

Stellen Sie NocoITAM aus dem Quellcode bereit, wenn Sie den Code von NocoITAM selbst angepasst haben. Andernfalls ist [Mit Docker bereitstellen](docker.md) der einfachere Weg.

## Erstellen und bereitstellen

Stellen Sie NocoITAM wie jede andere NocoBase-Anwendung bereit; siehe [Überblick über das Produktions-Deployment](../../manual/operations/deployment/overview.md). Der empfohlene Weg ist [Deployment mit PM2 (app-installer)](../../manual/operations/deployment/pm2.md); für den Betrieb hinter Nginx oder einem anderen Proxy siehe [Reverse-Proxy und HTTPS konfigurieren](../../manual/operations/deployment/reverse-proxy.md). Sie können diese Aufgabe auch einem Coding-Agenten übergeben.

Ein Produktivsystem startet mit einer frischen Datenbank ohne Demodaten – setzen Sie `APP_SAMPLE_DATA` daher nicht. Wenn Sie PostgreSQL oder MySQL nutzen möchten, richten Sie die Datenbank vor dem Build ein; siehe [PostgreSQL oder MySQL verwenden](#use-postgresql-or-mysql).

## Vor dem Produktivstart konfigurieren

Legen Sie vor dem ersten Start folgende Werte in der `config.yml` der Anwendung oder über die entsprechenden Umgebungsvariablen fest:

- **Standardsprache** (`i18n.defaultLocale` oder `APP_DEFAULT_LOCALE`): die Sprache, in der die Startdaten angelegt werden. Ohne Angabe wird Englisch verwendet; mit `zh-CN` werden die Startdaten auf vereinfachtem Chinesisch angelegt.
- **Erster Administrator** (`users.initialAdmin` oder `INITIAL_ADMIN_USERNAME`, `INITIAL_ADMIN_EMAIL` und `INITIAL_ADMIN_PASSWORD`): das Konto für die erste Anmeldung. Ersetzen Sie unbedingt das Beispielpasswort.
- **Verschlüsselungsschlüssel** (`secrets.keys` oder `SECRETS_KEYS`): NocoITAM verschlüsselt damit gespeicherte Modellschlüssel und MDM-Zugangsdaten. Legen Sie die Schlüssel vor dem Produktivstart fest, bewahren Sie ein sicheres Backup auf und ändern Sie sie bei Upgrades nicht. Gehen sie verloren, müssen alle betroffenen Zugangsdaten neu hinterlegt werden.
- **Öffentliche Adresse** (`app.publicOrigin` oder `APP_PUBLIC_ORIGIN`): die Adresse, unter der das System erreichbar ist, ohne Pfadangabe. Fehlt diese Einstellung, wird das Speichern im Browser verweigert.

<span id="use-postgresql-or-mysql"></span>
## PostgreSQL oder MySQL verwenden

Standardmäßig speichert NocoITAM seine Daten in SQLite, unterstützt aber ebenso PostgreSQL und MySQL (MariaDB nutzt den MySQL-Treiber). Wählen Sie die Datenbank vor dem ersten Start: Ein späterer Wechsel übernimmt keine vorhandenen Daten, und die neue Datenbank startet leer.

1. Legen Sie eine leere Datenbank sowie ein Konto an, das darin Tabellen erstellen darf. Verwenden Sie bei MySQL den Zeichensatz `utf8mb4`.
2. Erzeugen Sie im NocoITAM-Verzeichnis die Konfiguration für die gewählte Datenbank:

   ```bash
   pnpm nocobase config init --dialect postgres   # oder mysql
   ```

   Ein Build enthält bereits die Treiber für SQLite und PostgreSQL; der MySQL-Treiber ist standardmäßig nur für Entwicklung und Tests installiert und wird durch `--dialect mysql` ebenfalls in die Build-Abhängigkeiten aufgenommen. Existiert bereits eine `config.yml`, ersetzt `--force` sie samt den darin enthaltenen Verschlüsselungsschlüsseln – führen Sie diesen Schritt daher aus, bevor Sie Schlüssel speichern.
3. Tragen Sie die Verbindungsdaten gemäß [Datenbankverbindungen und Dialekte](../../develop/app/database/connections-and-dialects.md#postgresql) in `config.yml` ein und prüfen Sie sie mit `pnpm nocobase config check`. Auf einem Server überschreiben die Umgebungsvariablen `DB_DIALECT`, `DB_HOST`, `DB_PORT`, `DB_DATABASE`, `DB_USERNAME` und `DB_PASSWORD` die Werte in `config.yml`.
4. Starten Sie NocoITAM oder erstellen und deployen Sie die Anwendung. Beim ersten Start werden die Tabellen automatisch angelegt.
