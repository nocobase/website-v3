---
title: "Aus dem Quellcode bereitstellen"
description: "Erstellen Sie NocoCRM aus dem Quellcode und stellen Sie es auf einem Server bereit, richten Sie Administratorkonto und Verschlüsselungsschlüssel ein und nutzen Sie PostgreSQL oder MySQL."
---

Stellen Sie NocoCRM aus dem Quellcode bereit, wenn Sie den Code von NocoCRM angepasst haben. Andernfalls ist [Mit Docker bereitstellen](docker.md) der einfachere Weg.

## Bauen und bereitstellen

Stellen Sie NocoCRM wie jede andere NocoBase-Anwendung bereit; siehe [Überblick über das Produktions-Deployment](../../manual/operations/deployment/overview.md). Empfohlen wird [Deployment mit PM2 (app-installer)](../../manual/operations/deployment/pm2.md); hinter Nginx oder einem anderen Proxy hilft [Reverse-Proxy und HTTPS konfigurieren](../../manual/operations/deployment/reverse-proxy.md). Sie können diesen Schritt auch einem Coding-Agenten übergeben.

Ein Produktivsystem startet mit einer neuen Datenbank ohne Demodaten – setzen Sie `APP_SAMPLE_DATA` daher nicht. Wenn Sie PostgreSQL oder MySQL nutzen möchten, richten Sie die Datenbank vor dem Build ein; siehe [PostgreSQL oder MySQL verwenden](#use-postgresql-or-mysql).

## Vor dem Produktivstart konfigurieren

Legen Sie die folgenden Werte in der `config.yml` der Anwendung oder über die entsprechenden Umgebungsvariablen fest:

- **Initialer Administrator** (`users.initialAdmin` bzw. `INITIAL_ADMIN_USERNAME`, `INITIAL_ADMIN_EMAIL` und `INITIAL_ADMIN_PASSWORD`): das Konto für die erste Anmeldung. Ersetzen Sie unbedingt das Beispielpasswort.
- **Verschlüsselungsschlüssel** (`secrets.keys` bzw. `SECRETS_KEYS`): NocoCRM verschlüsselt damit gespeicherte Zugangsdaten wie Modell-API-Schlüssel, Postfach-Tokens und WhatsApp-Tokens. Legen Sie die Schlüssel vor dem Produktivstart fest und behalten Sie sie bei späteren Aktualisierungen unverändert bei.

<span id="use-postgresql-or-mysql"></span>
## PostgreSQL oder MySQL verwenden

Standardmäßig speichert NocoCRM seine Daten in SQLite, unterstützt aber auch PostgreSQL und MySQL (MariaDB nutzt den MySQL-Treiber). Treffen Sie die Datenbankwahl vor dem ersten Start: Ein späterer Wechsel überträgt keine vorhandenen Daten, und die neue Datenbank beginnt leer.

1. Legen Sie eine leere Datenbank und ein Benutzerkonto an, das dort Tabellen erstellen darf. Verwenden Sie bei MySQL den Zeichensatz `utf8mb4`.
2. Erzeugen Sie im NocoCRM-Ordner die Konfiguration für die gewählte Datenbank:

   ```bash
   pnpm nocobase config init --dialect postgres   # oder mysql
   ```

   Ein Build enthält standardmäßig die Treiber für SQLite und PostgreSQL; der MySQL-Treiber ist zunächst nur für Entwicklung und Tests installiert, und `--dialect mysql` übernimmt ihn zusätzlich in die Abhängigkeiten des Builds. Falls bereits eine `config.yml` existiert, überschreibt `--force` sie mitsamt den Verschlüsselungsschlüsseln – führen Sie diesen Schritt daher aus, bevor Sie Schlüssel oder Zugangsdaten hinterlegen.
3. Tragen Sie die Verbindungsdaten wie unter [Datenbankverbindungen und Dialekte](../../develop/app/database/connections-and-dialects.md#postgresql) beschrieben in `config.yml` ein und prüfen Sie die Verbindung mit `pnpm nocobase config check`. Auf einem Server überschreiben die Umgebungsvariablen `DB_DIALECT`, `DB_HOST`, `DB_PORT`, `DB_DATABASE`, `DB_USERNAME` und `DB_PASSWORD` die Werte aus `config.yml`.
4. Starten Sie NocoCRM bzw. bauen und deployen Sie die Anwendung. Beim ersten Start werden die Tabellen automatisch angelegt.
