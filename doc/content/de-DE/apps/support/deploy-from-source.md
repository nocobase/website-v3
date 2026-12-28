---
title: "Aus dem Quellcode bereitstellen"
description: "Erstellen Sie NocoSupport aus dem Quellcode und stellen Sie es auf einem Server bereit, richten Sie Administratorkonto, Verschlüsselungsschlüssel und öffentliche Adresse ein und nutzen Sie PostgreSQL oder MySQL."
---

Stellen Sie NocoSupport aus dem Quellcode bereit, wenn Sie den Code von NocoSupport angepasst haben. Andernfalls ist [Mit Docker bereitstellen](docker.md) der einfachere Weg.

## Bauen und bereitstellen

Stellen Sie NocoSupport wie jede andere NocoBase-Anwendung bereit; siehe [Überblick über das Produktions-Deployment](../../manual/operations/deployment/overview.md). Empfohlen wird [Deployment mit PM2 (app-installer)](../../manual/operations/deployment/pm2.md); hinter Nginx oder einem anderen Proxy hilft [Reverse-Proxy und HTTPS konfigurieren](../../manual/operations/deployment/reverse-proxy.md). Sie können diesen Schritt auch einem Coding-Agenten übergeben.

Ein Produktivsystem startet mit einer neuen Datenbank ohne Demodaten – setzen Sie `APP_SAMPLE_DATA` daher nicht. Wenn Sie PostgreSQL oder MySQL nutzen möchten, richten Sie die Datenbank vor dem Build ein; siehe [PostgreSQL oder MySQL verwenden](#use-postgresql-or-mysql).

<span id="configure-before-going-live"></span>
## Vor dem Produktivstart konfigurieren

Legen Sie vor dem ersten Start die folgenden Werte in der `config.yml` der Anwendung oder über die entsprechenden Umgebungsvariablen fest:

- **Standardsprache** (`i18n.defaultLocale` bzw. `APP_DEFAULT_LOCALE`): die Sprache, die neue Mitglieder zuerst sehen. Ohne diese Einstellung ist Englisch voreingestellt; für vereinfachtes Chinesisch setzen Sie beispielsweise `zh-CN`.
- **Initialer Administrator** (`users.initialAdmin` bzw. `INITIAL_ADMIN_USERNAME`, `INITIAL_ADMIN_EMAIL` und `INITIAL_ADMIN_PASSWORD`): das Konto für die erste Anmeldung. Ersetzen Sie unbedingt das Beispielpasswort.
- **Verschlüsselungsschlüssel** (`secrets.keys` bzw. `SECRETS_KEYS`): NocoSupport verschlüsselt damit gespeicherte Modellschlüssel, Postfachpasswörter und Verbindungsdaten für Plattformen. Legen Sie die Schlüssel vor dem Produktivstart fest, sichern Sie sie zuverlässig und behalten Sie sie bei späteren Aktualisierungen unverändert bei. Gehen sie verloren, müssen diese Zugangsdaten erneut eingegeben werden.
- **Öffentliche Adresse** (`app.publicOrigin` bzw. `APP_PUBLIC_ORIGIN`): die Adresse, unter der das System von außen erreichbar ist – ohne Pfadangabe. Fehlt dieser Wert, wird das Speichern im Browser verweigert; auch Links zu Help-center-Artikeln in Antworten sowie die Callback-Adressen der einzelnen Plattformen hängen davon ab.

Für die Passwortwiederherstellung im Kundenportal, Benachrichtigungs-E-Mails und ähnliche Funktionen ist ein versandfähiger E-Mail-Dienst erforderlich, der unter `mail.providers` in `config.yml` konfiguriert wird.

<span id="use-postgresql-or-mysql"></span>
## PostgreSQL oder MySQL verwenden

Standardmäßig speichert NocoSupport seine Daten in SQLite, unterstützt aber auch PostgreSQL und MySQL (MariaDB nutzt den MySQL-Treiber). Treffen Sie die Datenbankwahl vor dem ersten Start: Ein späterer Wechsel überträgt keine vorhandenen Daten, und die neue Datenbank beginnt leer.

1. Legen Sie eine leere Datenbank und ein Benutzerkonto an, das dort Tabellen erstellen darf. Verwenden Sie bei MySQL den Zeichensatz `utf8mb4`.
2. Erzeugen Sie im NocoSupport-Ordner die Konfiguration für die gewählte Datenbank:

   ```bash
   pnpm nocobase config init --dialect postgres   # oder mysql
   ```

   Ein Build enthält standardmäßig die Treiber für SQLite und PostgreSQL; bei MySQL übernimmt dieser Befehl zusätzlich den MySQL-Treiber in die Abhängigkeiten des Builds. Falls bereits eine `config.yml` existiert, überschreibt `--force` sie mitsamt den Verschlüsselungsschlüsseln – führen Sie diesen Schritt daher aus, bevor Sie Schlüssel oder Zugangsdaten hinterlegen.
3. Tragen Sie die Verbindungsdaten wie unter [Datenbankverbindungen und Dialekte](../../develop/app/database/connections-and-dialects.md#postgresql) beschrieben in `config.yml` ein und prüfen Sie die Verbindung mit `pnpm nocobase config check`. Auf einem Server überschreiben die Umgebungsvariablen `DB_DIALECT`, `DB_HOST`, `DB_PORT`, `DB_DATABASE`, `DB_USERNAME` und `DB_PASSWORD` die Werte aus `config.yml`.
4. Starten Sie NocoSupport bzw. bauen und deployen Sie die Anwendung. Beim ersten Start werden die Tabellen automatisch angelegt.
