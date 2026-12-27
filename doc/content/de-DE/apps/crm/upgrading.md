---
title: "Upgrades und Upstream-Updates übernehmen"
description: "Wie Sie nach eigenen Anpassungen an NocoCRM neue Versionen aus dem Upstream einpflegen, Migrationskonflikte lösen und welche Dateien und Daten beim Upgrade erhalten bleiben müssen."
---

Sobald Sie NocoCRM angepasst haben, entwickeln sich Ihr eigener Code und das offizielle NocoCRM-Repository (im Folgenden „Upstream“) unabhängig voneinander weiter. Diese Seite erklärt, wie Sie neue Upstream-Versionen übernehmen und dabei Ihre eigenen Änderungen bewahren.

## Versionen und Tags

Jede NocoCRM-Version trägt im Repository ein Tag im Format `v1.0.0-beta.N`; siehe die [Tags-Seite auf GitHub](https://github.com/nocobase/NocoCRM/tags). Übernehmen Sie stets den Stand eines Tags statt eines beliebigen Commits auf dem `main`-Branch.

## Eine Docker-Installation aktualisieren

Wenn Sie NocoCRM per Docker installiert und den Code nicht verändert haben, folgen Sie der Anleitung unter [Upgrade](docker.md#upgrade) auf der Seite zum Docker-Deployment.

## Das NocoBase-Fundament aktualisieren

Jede NocoCRM-Version basiert auf einer bestimmten Version des NocoBase-Anwendungstemplates, festgehalten in `nocobase.defaultTemplateVersion` in der `package.json`. Sie ist unabhängig von der eigenen NocoCRM-Versionsnummer. Wenn Sie eine neue Upstream-Version einpflegen, wird das Fundament gleich mitaktualisiert – das ist der empfohlene Weg.

Benötigen Sie dringend eine Fehlerbehebung aus einer neueren NocoBase-Version, bevor der Upstream aktualisiert wurde, können Sie das Upgrade selbst vorziehen; siehe [NocoBase Core aktualisieren](../../core/developing-apps/upgrade-nocobase-core.md). Wenn Sie einen Coding-Agenten damit beauftragen, genügt der Auftrag „NocoBase aktualisieren“. Beim späteren Merge aus dem Upstream beachten Sie Folgendes:

- Bei `package.json`, `pnpm-lock.yaml` und dem Framework-Code (`client/routing/`, `client/layouts/` usw.) können Konflikte auftreten. Übernehmen Sie bei Abhängigkeitsversionen und `defaultTemplateVersion` jeweils die höhere Version und erzeugen Sie die Lockdatei mit `pnpm install` neu.
- Prüfen Sie nach dem Upgrade neben den üblichen Checks ausdrücklich, dass Agenten, E-Mail, Freigaben und Benachrichtigungen funktionieren, und führen Sie `pnpm exec vitest run tests/logic/authorization-assignment-safety.test.ts` aus.

## Eine neue Upstream-Version einpflegen

1. **Datensicherung erstellen**: Sichern Sie die Datenbank und das Verzeichnis `storage/`.
2. **Upstream-Repository hinzufügen** (nur einmalig erforderlich):

   ```bash
   git remote add upstream https://github.com/nocobase/NocoCRM.git
   ```

3. **Auf einem neuen Branch mergen**:

   ```bash
   git fetch upstream --tags
   git switch -c upgrade-nococrm
   git merge v1.0.0-beta.N
   ```

4. **Konflikte lösen**: Prüfen Sie für jede Konfliktdatei, was im Upstream geändert wurde und was aus Ihren eigenen Anpassungen stammt, und führen Sie die Absichten beider Seiten zusammen – überschreiben Sie nicht blind eine Seite durch die andere. Diesen Schritt können Sie einem Coding-Agenten übergeben, indem Sie ihm kurz erläutern, was Ihre Anpassungen umfassen.
5. **Abhängigkeiten installieren und Migrationen anwenden**:

   ```bash
   pnpm install
   pnpm nocobase db apply
   ```

6. **Prüfen**: Führen Sie `pnpm typecheck` und `pnpm test` aus, starten Sie anschließend die Anwendung und vergewissern Sie sich, dass Anmeldung, Ihre angepassten Seiten und Felder sowie die neuen Funktionen der Version wie erwartet laufen.
7. Sobald alles stimmt, mergen Sie den Branch zurück in Ihren Hauptbranch und führen das [Deployment](../../core/deployment/choose-a-deployment-method.md) wie gewohnt durch.

So laufen künftige Merges reibungsloser:

- Legen Sie eigene Erweiterungen nach Möglichkeit in neuen Dateien ab und ändern Sie große Upstream-Dateien so wenig wie möglich.
- Dokumentieren Sie bei jeder Änderung kurz den Grund, damit Sie Konflikte später fundiert auflösen können.
- Ändern Sie keinen Code für Einstellungen, die sich über die Oberfläche pflegen lassen (siehe unten).

## Worauf bei Migrationen zu achten ist

- **Upstream-Migrationen nicht verändern**: Eine bereits gemergte Migration ist Historie; nachträgliche Änderungen lösen einen Prüfsummenfehler aus.
- **Eigene Dateinamen für eigene Migrationen verwenden**: Nutzen Sie Zeitstempel, die sich von denen des Upstreams unterscheiden, und sprechende Namen für Ihre eigenen Migrationen, um Namenskonflikte auszuschließen.
- **Prüfsummen-Warnungen**: Gelegentlich korrigiert der Upstream eine bereits veröffentlichte Migration, etwa für die Kompatibilität mit PostgreSQL oder MySQL. Meldet der Start nach einem Upgrade eine abweichende Prüfsumme, führen Sie im Terminal `pnpm nocobase db repair` aus – am besten zunächst mit `--dry-run`, um die geplanten Änderungen vorab zu prüfen.
- **Freigabeablauf**: Haben sowohl Sie als auch der Upstream `approvals/deal/` geändert, vergleichen Sie beide Abläufe beim Merge von Hand. Nach dem Upgrade aktiviert eine Administratorin oder ein Administrator die neue Version unter **System settings › Approvals**.

## Anpassungen in der Datenbank

Die folgenden Einstellungen werden in der Datenbank gespeichert. Sie müssen beim Upgrade nicht gemergt werden und bleiben unverändert erhalten:

- Geschäftseinstellungen, benutzerdefinierte Felder, Rollen und Berechtigungssätze aus den **System settings**;
- der Geschäftsleitfaden sowie Modelle, Anweisungen und Schalter der Hintergrund-Agenten;
- über die Oberfläche angepasste Skills.

Ein integrierter Skill, den Sie bearbeitet haben, wird durch Upgrades nicht mehr automatisch aktualisiert. Wenn Sie neue Inhalte aus dem Upstream übernehmen möchten, vergleichen Sie den Stand unter **System settings › AI › Skills** mit `ai/skills/<name>/SKILL.md` im Repository und führen die Änderungen von Hand zusammen.

## Dateien, die beim Upgrade erhalten bleiben müssen

Die folgenden Dateien und Verzeichnisse liegen nicht im Repository und müssen bei einem Code-Upgrade unbedingt bewahrt werden:

- **`config.yml`**: Die darin enthaltenen `secrets.keys` verschlüsseln gespeicherte Modellschlüssel, API-Schlüssel, Postfach-Zugangsdaten und WhatsApp-Tokens. Ändern sich diese Schlüssel, lassen sich die gespeicherten Zugangsdaten nicht mehr entschlüsseln.
- **Umgebungsvariablen**: etwa `SECRETS_KEYS`, die Datenbankverbindung `DB_*` sowie `APP_BASE_PATH` und `APP_PUBLIC_ORIGIN`.
- **Das Verzeichnis `storage/`**: enthält die Standard-SQLite-Datenbank `storage/crm.sqlite` sowie hochgeladene Anhänge.

Das erstellte Deployment-Paket enthält weder Konfiguration noch Datenbank oder hochgeladene Dateien – bewahren Sie diese daher auch beim Ausrollen einer neuen Version auf.
