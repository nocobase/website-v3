---
title: Aus dem Quellcode bereitstellen
description: NocoReach aus dem Quellcode bauen und auf einem Server bereitstellen, Administrator, Verschlüsselungsschlüssel und Zugriffsadresse festlegen und mit PostgreSQL oder MySQL betreiben.
---

Stellen Sie NocoReach aus dem Quellcode bereit, wenn Sie den Code geändert haben. Andernfalls ist [Mit Docker bereitstellen](docker.md) einfacher.

## Bauen und bereitstellen

NocoReach wird wie jede andere NocoBase-Anwendung bereitgestellt; siehe [Produktive Bereitstellung im Überblick](../../manual/operations/deployment/overview.md). Empfohlen wird die [Bereitstellung mit PM2 (app-installer)](../../manual/operations/deployment/pm2.md); für den Betrieb hinter Nginx oder einem anderen Proxy siehe [Reverse Proxy und HTTPS konfigurieren](../../manual/operations/deployment/reverse-proxy.md). Sie können diese Arbeit auch einem Coding-Agenten übergeben.

Ein Produktivsystem beginnt mit einer neuen Datenbank ohne Demodaten; setzen Sie `APP_SAMPLE_DATA` daher nicht.

NocoReach läuft als einzelner Anwendungsprozess. Starten Sie nicht mehrere Prozesse mit derselben Datenbank, auch nicht mit PostgreSQL oder MySQL.

## Vor dem produktiven Einsatz konfigurieren

Legen Sie Folgendes in der `config.yml` der Anwendung oder über die entsprechenden Umgebungsvariablen fest:

- **Erster Administrator** (`users.initialAdmin` oder `INITIAL_ADMIN_USERNAME`, `INITIAL_ADMIN_EMAIL` und `INITIAL_ADMIN_PASSWORD`): das Konto für die erste Anmeldung. Ersetzen Sie das Beispielpasswort.
- **Verschlüsselungsschlüssel** (`secrets.keys` oder `SECRETS_KEYS`): Damit verschlüsselt NocoReach die gespeicherten Zugangsdaten, etwa Modellschlüssel, die Google-Autorisierung und die Tokens der Datenquellen. Legen Sie sie vor dem produktiven Einsatz fest und lassen Sie sie bei Upgrades unverändert.
- **Zugriffsadresse** (`APP_PUBLIC_ORIGIN` und `APP_BASE_PATH`): Domain und Pfad, die tatsächlich aufgerufen werden. Daraus wird die Rücksprungadresse für die Google-Autorisierung gebildet, und lokale Agenten verbinden sich darüber.

Der Server muss die verbundenen Datenquellen erreichen können. Ist dafür ein Proxy nötig, siehe [Proxy und ausgehender Zugriff](projects-network-schedules.md#proxy-and-outbound-access).

## PostgreSQL oder MySQL verwenden

NocoReach speichert Daten standardmäßig in SQLite und läuft auch mit PostgreSQL und MySQL. Die Datenbanktests des Repositorys verwenden PostgreSQL 16 und MySQL 8.4. Wählen Sie die Datenbank vor dem ersten Start: Bei einem späteren Wechsel werden die Daten nicht übernommen, die neue Datenbank ist zunächst leer.

1. Legen Sie eine leere Datenbank und ein Konto an, das darin Tabellen erstellen darf. Verwenden Sie bei MySQL den Zeichensatz `utf8mb4`.
2. Erzeugen Sie im NocoReach-Verzeichnis die Konfiguration für diese Datenbank:

   ```bash
   pnpm nocobase config init --dialect postgres   # oder mysql
   ```

   Ist `config.yml` bereits vorhanden, erzeugen Sie sie nicht neu: Ändern Sie nur die Datenbankverbindung und behalten Sie die ursprünglichen `secrets.keys`.
3. Tragen Sie die Verbindung wie unter [Datenbankverbindung konfigurieren](../../develop/app/database/connections-and-dialects.md#postgresql) beschrieben in `config.yml` ein und prüfen Sie sie mit `pnpm nocobase config check`. Auf einem Server haben die Umgebungsvariablen `DB_DIALECT`, `DB_HOST`, `DB_PORT`, `DB_DATABASE`, `DB_USERNAME`, `DB_PASSWORD` und `DB_SSL` Vorrang vor `config.yml`.
4. Starten Sie NocoReach oder bauen Sie es und stellen Sie es bereit. Die Tabellen werden beim ersten Start angelegt.

Der Build enthält die Treiber für SQLite und PostgreSQL. Stellen Sie für MySQL vor dem Bauen sicher, dass `@nocobase/db-mysql` in `package.json` unter `dependencies` steht und nicht nur unter `devDependencies`.
