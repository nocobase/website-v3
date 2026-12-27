---
title: "Upgrades"
description: "Wie Sie nach eigenen Anpassungen an NocoITAM neue Versionen einpflegen, das NocoBase-Fundament aktualisieren und welche Dateien und Daten beim Upgrade erhalten bleiben müssen."
---

Sobald Sie NocoITAM angepasst haben, entwickeln sich Ihr eigener Code und das offizielle NocoITAM-Repository (im Folgenden „Upstream“) getrennt weiter. Diese Seite erklärt, wie Sie eine neue Upstream-Version übernehmen und dabei Ihre eigenen Änderungen bewahren. Wenn Sie lediglich einen neuen Build ausrollen möchten, siehe [Deployment](../../core/deployment/choose-a-deployment-method.md).

**Versionen und Tags**

Jede NocoITAM-Version trägt im Repository ein Tag im Format `v1.0.0-beta.N`; siehe die [Tags-Seite auf GitHub](https://github.com/nocobase/NocoITAM/tags). Mergen Sie stets den Stand eines Tags statt eines beliebigen Commits auf dem `main`-Branch.

**Eine Docker-Installation aktualisieren**

Wenn Sie NocoITAM per Docker installiert und den Code nicht verändert haben, siehe [Upgrade](docker.md#upgrade) unter „Mit Docker bereitstellen“.

**Das NocoBase-Fundament aktualisieren**

Jede NocoITAM-Version baut auf einer bestimmten Version des NocoBase-Anwendungstemplates auf, vermerkt unter `nocobase.defaultTemplateVersion` in `package.json`. Sie ist unabhängig von der eigenen Versionsnummer von NocoITAM. Wenn Sie eine neue Upstream-Version mergen, wird das Fundament gleich mitaktualisiert – das ist der empfohlene Weg.

Benötigen Sie dringend eine Fehlerbehebung aus einer neueren NocoBase-Version, bevor der Upstream nachgezogen hat, können Sie selbst vorab aktualisieren; siehe [NocoBase Core aktualisieren](../../core/developing-apps/upgrade-nocobase-core.md). Wenn Sie einen Coding-Agenten beauftragen, genügt der Auftrag „NocoBase aktualisieren“. Beim späteren Merge aus dem Upstream beachten Sie Folgendes:

- Bei `package.json`, `pnpm-lock.yaml` und dem Framework-Code (`client/routing/`, `client/layouts/` usw.) können Konflikte auftreten. Übernehmen Sie bei Abhängigkeitsversionen und `defaultTemplateVersion` jeweils die höhere Version und erzeugen Sie die Lockdatei mit `pnpm install` neu.
- Prüfen Sie nach dem Upgrade neben den üblichen Checks ausdrücklich, dass Asset Steward, MDM-Synchronisierung, Freigaben und Benachrichtigungen funktionieren, und führen Sie `pnpm exec vitest run tests/server/authorization-assignment-safety.test.ts` aus.

**Eine neue Upstream-Version einpflegen**

1. **Datensicherung erstellen**: Sichern Sie die Datenbank und das Verzeichnis `storage/`.
2. **Upstream-Repository hinzufügen** (nur einmalig erforderlich):

   ```bash
   git remote add upstream https://github.com/nocobase/NocoITAM.git
   ```

3. **Auf einem neuen Branch mergen**:

   ```bash
   git fetch upstream --tags
   git switch -c upgrade-nocoitam
   git merge v1.0.0-beta.N
   ```

4. **Konflikte lösen**: Klären Sie für jede Konfliktdatei, was der Upstream geändert hat und was aus Ihren eigenen Anpassungen stammt, und führen Sie die Absichten beider Seiten zusammen – überschreiben Sie nicht blind eine Seite durch die andere. Diesen Schritt können Sie einem Coding-Agenten übergeben, indem Sie ihm mitteilen, an welchen Stellen Sie Anpassungen vorgenommen haben.
5. **Abhängigkeiten installieren und Migrationen ausführen**:

   ```bash
   pnpm install
   pnpm nocobase db apply
   ```

6. **Prüfen**: Führen Sie `pnpm typecheck` und `pnpm test` aus, starten Sie anschließend die Anwendung und vergewissern Sie sich, dass Anmeldung, Ihre angepassten Seiten und Felder sowie die neuen Funktionen der Version funktionieren. Starten Sie sie idealerweise einmal auf einer Kopie Ihrer Produktionsdatenbank, nicht nur auf einer leeren Datenbank.
7. Sobald alles stimmt, mergen Sie den Branch zurück in Ihren Hauptbranch und deployen wie gewohnt.

So gelingen künftige Merges noch reibungsloser:

- Legen Sie eigene Erweiterungen nach Möglichkeit in neuen Dateien ab und ändern Sie große Upstream-Dateien so wenig wie möglich.
- Halten Sie bei jeder Änderung kurz den Grund fest, damit Sie Konflikte später sicher auflösen können.
- Ändern Sie keinen Code für Anpassungen, die sich über die Oberfläche erledigen lassen; siehe [Anpassung](customization.md).

**Worauf bei Migrationen zu achten ist**

- **Upstream-Migrationen nicht verändern**: Eine bereits gemergte Migration ist Historie; nachträgliche Änderungen führen zu einem Prüfsummenfehler.
- **Eigene Dateinamen für eigene Migrationen verwenden**: Der Zeitstempel im Dateinamen muss sich von denen des Upstreams unterscheiden, und der Name sollte erkennen lassen, dass die Migration von Ihnen stammt, um Namenskonflikte zu vermeiden.
- **Prüfsummen-Warnungen**: Gelegentlich überarbeitet der Upstream eine bereits veröffentlichte Migration. Meldet der Start nach einem Upgrade eine abweichende Prüfsumme, führen Sie im Terminal `pnpm nocobase db repair` aus.
- **Abläufe sind pro Version eingefroren**: Wenn sowohl Sie als auch der Upstream eine neue Ablaufversion für Geräte, Bestellungen, Reparaturen, Inventuren oder Aussonderungen hinzugefügt haben, vergleichen Sie beide Definitionen beim Merge von Hand.
- **Neue Versionen von Freigabeabläufen werden manuell aktiviert**: Hat der Upstream einen Ablauf unter `approvals/` aktualisiert, aktiviert eine Administratorin oder ein Administrator die neue Version nach dem Upgrade unter **System settings › Approvals**.
- **Gelöschte oder umbenannte Felder**: Die Anwendung kann nicht starten, wenn eine gespeicherte Rollenberechtigung auf ein nicht existierendes Feld verweist; solche Änderungen erfordern daher stets eine Migration, die auch die Berechtigungen anpasst.

**Anpassungen in der Datenbank**

Die folgenden Einstellungen liegen in der Datenbank. Sie müssen beim Upgrade nicht gemergt werden und bleiben unverändert erhalten:

- Geschäftseinstellungen: allgemeine Einstellungen, Auswahlkreis der Freigebenden, Erinnerungsschwellenwerte, Nummernkreise sowie MDM-Verbindungen und Prüfregeln;
- die persönlichen Tabelleneinstellungen jeder Person sowie die Standard-Tabelleneinstellungen für alle;
- Rollen, Berechtigungen und Benutzer;
- Geschäftsleitfaden, Schalter, Modelle, Skills und Anweisungen der Agenten auf der Seite **Agents** sowie Modelldienste;
- Stammdaten wie erweiterte Felder von Kategorien und Onboarding-Kits;
- über die Oberfläche angepasste Skills.

Ein integrierter Skill, den Sie bearbeitet haben, wird bei Upgrades nicht mehr automatisch aktualisiert. Wenn Sie die neuen Inhalte aus dem Upstream übernehmen möchten, vergleichen Sie den Stand unter **System settings › AI › Skills** mit `ai/skills/<name>/SKILL.md` im Repository und führen Sie die Änderungen von Hand zusammen.

**Dateien, die beim Upgrade erhalten bleiben müssen**

Die folgenden Dateien und Verzeichnisse liegen nicht im Repository; bewahren Sie sie bei einem Code-Upgrade unverändert auf:

- **`config.yml`**: Die darin hinterlegten `secrets.keys` verschlüsseln gespeicherte Modellschlüssel und geheime MDM-Clientschlüssel. Ändern sich diese Schlüssel, lassen sich die Zugangsdaten nicht mehr entschlüsseln und müssen neu eingegeben werden.
- **Umgebungsvariablen**: etwa `SECRETS_KEYS`, die Datenbankverbindung `DB_*` sowie `APP_BASE_PATH` und `APP_PUBLIC_ORIGIN`.
- **Das Verzeichnis `storage/`**: die Standard-SQLite-Datenbank `storage/itam.sqlite` sowie hochgeladene Anhänge und Modellbilder.

Ein erstelltes Deployment-Paket enthält weder Konfiguration noch Datenbank oder hochgeladene Dateien – bewahren Sie diese daher auch beim Deployment einer neuen Version auf.
