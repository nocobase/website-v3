---
title: Aktualisieren und Upstream zusammenführen
description: Führen Sie nach eigenen Anpassungen neue Versionen von NocoReach zusammen, lösen Sie Konflikte und erfahren Sie, welche Dateien und Daten Sie beim Upgrade behalten müssen.
---

Sobald Sie NocoReach anpassen, entwickeln sich Ihr Code und das offizielle NocoReach-Repository (im Folgenden „Upstream“) getrennt weiter. Mit diesen Schritten übernehmen Sie eine neue Upstream-Version und behalten Ihre eigenen Änderungen.

Für ein mit Docker installiertes System, dessen Code Sie nicht geändert haben, siehe [Aktualisieren](docker.md#upgrade) unter Mit Docker bereitstellen.

## Versionen und Tags

Jede NocoReach-Version ist im Repository mit `v1.0.0-beta.N` getaggt; siehe die [Tag-Seite auf GitHub](https://github.com/nocobase/NocoReach/tags). `CHANGELOG.md` führt die Änderungen jeder Version auf. Führen Sie die Version eines Tags zusammen und keinen beliebigen Commit des Branches `main`.

Jede Version beruht auf einer bestimmten Version der NocoBase-Anwendungsvorlage, die in `package.json` unter `nocobase.defaultTemplateVersion` steht. Mit einer neuen Upstream-Version aktualisieren Sie daher auch NocoBase. Wie Sie nur NocoBase aktualisieren, erfahren Sie unter [Versionen aktualisieren](../../manual/operations/upgrade.md).

## Eine neue Version zusammenführen

1. **Sichern** Sie die Datenbank, `config.yml` und das Verzeichnis `storage/`.
2. **Upstream-Repository hinzufügen** (nur einmal):

   ```bash
   git remote add upstream https://github.com/nocobase/NocoReach.git
   ```

3. **Auf einem neuen Branch zusammenführen**:

   ```bash
   git fetch upstream --tags
   git switch -c upgrade-nocoreach
   git merge v1.0.0-beta.N
   ```

4. **Konflikte lösen**; siehe unten.
5. **Abhängigkeiten installieren und Migrationen ausführen**:

   ```bash
   pnpm install
   pnpm nocobase db apply
   ```

6. **Prüfen**: Führen Sie `pnpm typecheck` und `pnpm test` aus, starten Sie dann die Anwendung und vergewissern Sie sich, dass Anmeldung, Datensynchronisierung, tägliche Analyse, Aufgabenausführung und Ihre eigenen Anpassungen funktionieren.
7. Ist alles in Ordnung, führen Sie den Branch in Ihren Hauptbranch zusammen und [stellen](../../manual/operations/deployment/overview.md) wie gewohnt bereit.

Behalten Sie beim Upgrade Folgendes, da es nicht im Repository liegt:

- **`config.yml`** und Umgebungsvariablen: `secrets.keys` verschlüsselt Modellschlüssel, die Google-Autorisierung und die Zugangsdaten der Datenquellen; nach einer Änderung sind sie nicht mehr lesbar;
- **Das Verzeichnis `storage/`**: die Standarddatenbank SQLite und hochgeladene Dateien.

In der Oberfläche geänderte Regeln, Ablaufpläne, Skills, Rollen und das Projektwissen liegen in der Datenbank und bleiben beim Upgrade erhalten.

## Konflikte lösen

Klären Sie bei jeder betroffenen Datei zuerst, was Upstream und was Sie geändert haben, und erhalten Sie die Absicht beider Seiten; überschreiben Sie nicht einfach eine Seite mit der anderen. Sie können diesen Schritt einem Coding-Agenten übergeben und ihm mitteilen, was Sie angepasst haben.

- **Abhängigkeiten**: Übernehmen Sie in `package.json` die höhere der beiden Versionen und erzeugen Sie die Lockdatei mit `pnpm install` neu.
- **Migrationen**: Bearbeiten Sie die von Upstream nicht. Geben Sie Ihren eigenen andere Zeitstempel und Namen, an denen sie erkennbar sind. Wird nach einem Upgrade eine abweichende Prüfsumme gemeldet, führen Sie zuerst `pnpm nocobase db repair --dry-run` aus, um zu sehen, was geändert würde.
- **Übersetzungen**: Haben beide Seiten Texte ergänzt, behalten Sie die Einträge beider.

Schreiben Sie Anpassungen möglichst in neue Dateien, ändern Sie große Upstream-Dateien so wenig wie möglich und vermerken Sie an geänderten Stellen den Grund. Das erleichtert spätere Zusammenführungen.
