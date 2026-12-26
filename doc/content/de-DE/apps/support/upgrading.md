---
title: "Upgrades"
description: "Wie Sie nach eigenen Anpassungen an NocoSupport neue Versionen einpflegen, die NocoBase-Plattform aktualisieren und welche Dateien und Daten beim Upgrade erhalten bleiben müssen."
---

Sobald Sie NocoSupport angepasst haben, entwickeln sich Ihr eigener Code und das offizielle NocoSupport-Repository (im Folgenden „Upstream“) unabhängig voneinander weiter. Diese Seite erklärt, wie Sie neue Upstream-Versionen übernehmen und dabei Ihre eigenen Änderungen bewahren. Wenn Sie lediglich einen neuen Build ausrollen möchten, siehe [Deployment](../../core/deployment/choose-a-deployment-method.md).

**Eine Docker-Installation aktualisieren**

Wenn Sie NocoSupport mit Docker installiert und den Code nicht verändert haben, lesen Sie den Abschnitt [Upgrade](docker.md#upgrade) unter „Mit Docker bereitstellen“.

**Versionen und Tags**

Jede Version von NocoSupport trägt im Repository ein Tag im Format `v1.0.0-beta.N`; die Übersicht finden Sie auf der [Tags-Seite auf GitHub](https://github.com/nocobase/NocoSupport/tags). Wir empfehlen, stets die Version eines Tags zu mergen statt eines beliebigen Commits auf dem `main`-Branch.

**Die NocoBase-Plattform aktualisieren**

Jede Version von NocoSupport basiert auf einer Version des NocoBase-Anwendungstemplates, festgehalten unter `nocobase.defaultTemplateVersion` in der `package.json` – unabhängig von der eigenen Versionsnummer von NocoSupport. Wenn Sie eine neue Upstream-Version einpflegen, wird die Plattform automatisch mitaktualisiert; das ist der empfohlene Weg.

Benötigen Sie dringend eine Fehlerbehebung aus einer neueren NocoBase-Version, bevor der Upstream aktualisiert wurde, können Sie das Upgrade selbst vorziehen; siehe [NocoBase Core aktualisieren](../../core/developing-apps/upgrade-nocobase-core.md). Wenn Sie einen Coding-Agenten damit beauftragen, genügt der Hinweis „NocoBase aktualisieren“. Beim späteren Merge aus dem Upstream beachten Sie Folgendes:

- Bei `package.json`, `pnpm-lock.yaml` und dem Framework-Code (`client/routing/`, `client/layouts/` usw.) können Konflikte auftreten. Übernehmen Sie bei Abhängigkeitsversionen und `defaultTemplateVersion` jeweils die höhere Version und erzeugen Sie die Lockdatei mit `pnpm install` neu.
- Vergewissern Sie sich nach dem Upgrade neben den üblichen Prüfungen, dass E-Mail-Versand und -Empfang, Chat-Kanäle, der Agent, die SLA-Berechnung und Benachrichtigungen funktionieren, und führen Sie `pnpm exec vitest run tests/server/authorization-assignment-safety.test.ts` aus.

**Eine neue Upstream-Version einpflegen**

1. **Datensicherung erstellen**: Sichern Sie die Datenbank und das Verzeichnis `storage/`.
2. **Upstream-Repository hinzufügen** (nur einmalig erforderlich):

   ```bash
   git remote add upstream https://github.com/nocobase/NocoSupport.git
   ```

3. **Auf einem neuen Branch mergen**:

   ```bash
   git fetch upstream --tags
   git switch -c upgrade-nocosupport
   git merge v1.0.0-beta.N
   ```

4. **Konflikte lösen**: Ermitteln Sie bei jeder Konfliktdatei, was der Upstream geändert hat und was aus Ihren eigenen Anpassungen stammt, und führen Sie die Absichten beider Seiten zusammen – überschreiben Sie nicht einfach eine Seite durch die andere. Diesen Schritt können Sie einem Coding-Agenten übergeben, indem Sie ihm nennen, an welchen Stellen Ihre Anpassungen eingreifen.
5. **Abhängigkeiten installieren und Migrationen anwenden**:

   ```bash
   pnpm install
   pnpm nocobase db apply
   ```

6. **Prüfen**: Führen Sie `pnpm typecheck` und `pnpm test` aus, starten Sie anschließend die Anwendung und prüfen Sie, ob Anmeldung, Ihre angepassten Seiten und Felder sowie die Funktionen der neuen Version wie erwartet laufen. Idealerweise starten Sie die Anwendung einmal auf einer Kopie Ihrer Produktivdatenbank – nicht nur auf einer leeren Datenbank.
7. Sobald alles stimmt, mergen Sie den Branch zurück in Ihren Hauptbranch und deployen wie gewohnt.

So gelingen künftige Merges leichter:

- Legen Sie eigene Anpassungen nach Möglichkeit in neuen Dateien ab und ändern Sie große Upstream-Dateien so wenig wie möglich.
- Dokumentieren Sie an geänderten Stellen kurz den Grund, damit Sie Konflikte später zuverlässig beurteilen können.
- Ändern Sie keinen Code für Einstellungen, die sich in der Oberfläche vornehmen lassen; siehe [Anpassung](customization.md).

**Worauf bei Migrationen zu achten ist**

- **Upstream-Migrationen nicht verändern**: Bereits gemergte Migrationen sind Historie; Änderungen daran führen zu Prüfsummenfehlern.
- **Eigene Dateinamen für eigene Migrationen verwenden**: Der Zeitstempel im Dateinamen sollte sich von dem des Upstreams unterscheiden, und der Name sollte erkennen lassen, dass die Migration von Ihnen stammt, um Namenskonflikte zu vermeiden.
- **Prüfsummen-Warnungen**: Gelegentlich überarbeitet der Upstream eine bereits veröffentlichte Migration. Meldet der Start nach einem Upgrade eine abweichende Prüfsumme, führen Sie im Terminal `pnpm nocobase db repair` aus.
- **Gelöschte oder umbenannte Felder**: Verweisen gespeicherte Rollenberechtigungen auf ein Feld, das nicht mehr existiert, kann die Anwendung nicht starten. Solche Änderungen müssen daher von einer Migration begleitet werden, die die Berechtigungen aktualisiert.

- **Freigaben aus v1.0.0-beta.96 oder früher**: Freigaben laufen nun auf dem Approvals-Plugin von NocoBase. Beim Upgrade werden die alten Freigabedatensätze gelöscht und nicht konvertiert – sichern Sie daher zuerst die Datenbank und exportieren Sie alle Einträge, die Sie aufbewahren möchten.

**Anpassungen, die in der Datenbank gespeichert sind**

Die folgenden Einstellungen werden in der Datenbank gespeichert. Sie müssen beim Upgrade nicht gemergt werden und bleiben unverändert erhalten:

- Servicekatalog, Tags, Zuweisungsregeln und **Ticket push**-Regeln;
- Ticketregeln, etwa die Frist zum Wiederöffnen;
- Name, Logo und weitere Einstellungen unter **Appearance**;
- Verbindungen und Einstellungen jedes Kanals, einschließlich von Ihnen geänderter Eingangsbestätigungen;
- Rollen und Berechtigungen sowie Benutzer;
- Einstellungen auf der **Agent**-Seite: Schalter, Modell, Arbeitssprache, Hintergrund und Stufe jeder Fähigkeit sowie Modelldienste;
- in der Oberfläche angepasste Skills.

Ein integrierter Skill, den Sie geändert haben, wird durch Upgrades nicht mehr automatisch aktualisiert. Um neue Inhalte aus dem Upstream zu übernehmen, vergleichen Sie ihn unter **System settings › AI › Skills** mit `ai/skills/<name>/SKILL.md` im Repository und führen die Änderungen von Hand zusammen. Eingangsbestätigungen, die Sie nicht bearbeitet haben, werden auf den Text der neuen Version aktualisiert.

**Dateien, die beim Upgrade erhalten bleiben müssen**

Beim Aktualisieren des Codes liegen folgende Dateien und Daten nicht im Repository und müssen unverändert erhalten bleiben:

- **`config.yml`**: Der darin enthaltene Abschnitt `secrets.keys` verschlüsselt gespeicherte Modellschlüssel, Postfachpasswörter und Plattform-Zugangsdaten. Ändern sich die Schlüssel, lassen sich diese Zugangsdaten nicht mehr entschlüsseln und müssen neu eingegeben werden.
- **Umgebungsvariablen**: etwa `SECRETS_KEYS`, die Datenbankverbindung `DB_*` sowie `APP_BASE_PATH` und `APP_PUBLIC_ORIGIN`.
- **Das Verzeichnis `storage/`**: die Standard-SQLite-Datenbank `storage/database.sqlite` sowie hochgeladene Anhänge.

Ein erstelltes Deployment-Paket enthält weder Konfiguration noch Datenbank oder hochgeladene Dateien – bewahren Sie diese daher auch beim Ausrollen einer neuen Version auf.
