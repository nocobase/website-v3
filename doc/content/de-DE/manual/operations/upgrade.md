---
title: "Versions-Upgrades"
metaDescription: "NocoBase aktualisieren oder auf Professional/Enterprise wechseln, indem Sie Ihren Coding-Agent im Anwendungs-Repository beauftragen – plus die vier Prüfpunkte für Menschen vor dem Deployment."
---

Um NocoBase zu aktualisieren oder von Community auf Professional bzw. Enterprise zu wechseln, beauftragen Sie den Coding-Agent in Ihrem Anwendungs-Repository. Er vergleicht Vorlagenänderungen, bewahrt Ihren Geschäftscode, aktualisiert Abhängigkeiten sowie Migrationen und führt Tests auf einem separaten Git-Branch aus. Ihre Aufgabe ist es, den Plan zu prüfen, die laufende Anwendung zu verifizieren und über Ihren gewohnten Ablauf zu deployen.

## Upgrade mit dem Coding-Agent

Committen Sie zuerst alle lokalen Änderungen, damit Ihr Git-Arbeitsverzeichnis sauber ist, und stellen Sie sicher, dass ein wiederherstellbares Produktions-Backup vorliegt.

### Auf eine neuere NocoBase-Version aktualisieren

Führen Sie diesen Prompt im Stammverzeichnis Ihrer Anwendung aus (ersetzen Sie „die neueste Version“ bei Bedarf durch eine konkrete Versionsnummer):

```prompt
Aktualisiere NocoBase in dieser Anwendung auf die neueste Version.

Prüfe das Projekt und erstelle mir zuerst einen Upgrade-Plan, ohne Dateien zu bearbeiten:
- Aktuelle Version und Zielversion
- Betroffene Vorlagendateien, Abhängigkeiten, Plugins sowie eventuell ausgelagerte (ejected) Seiten
- Alle Datenbankmigrationen oder Konfigurationsänderungen, die ich prüfen sollte

Sobald ich den Plan freigebe, führe das Upgrade auf einem neuen Git-Branch durch, behalte alle bestehenden Geschäftsfunktionen und Themes unverändert bei, führe die vollständige Test-Suite aus und berichte die Ergebnisse. Deploye noch nicht in Produktion.
```

### Auf Professional oder Enterprise wechseln

Sie können eine bestehende Community-Anwendung auf Professional oder Enterprise (oder von Professional auf Enterprise) umstellen und dabei sämtlichen Geschäftscode sowie alle Daten behalten. Melden Sie sich zuerst im Terminal an der kommerziellen Registry an (fügen Sie niemals Zugangsdaten in den Chat ein):

```bash
npm login --registry=https://pkg-v3.nocobase.com/ --scope=@nocobase
```

Beauftragen Sie anschließend Ihren Coding-Agent:

```prompt
Führe für diese Anwendung ein Upgrade auf die neueste Enterprise-Edition durch. Prüfe den Zugriff auf die kommerzielle Registry, die Versionskompatibilität sowie die erforderlichen Änderungen und erstelle mir zuerst einen Plan, ohne Dateien zu bearbeiten.
Nach meiner Bestätigung setze den Wechsel auf einem neuen Git-Branch um, behalte bestehende Geschäftsfunktionen und Daten unverändert bei und aktiviere Multi-app oder Multi-portal nicht automatisch.
```

## Vier Dinge, die Sie selbst prüfen sollten

Überlassen Sie den Merge dem Coding-Agent und behalten Sie an vier Stellen die menschliche Kontrolle:

1. **Den richtigen Ablauf wählen**:
   - Eigene Geschäftsänderungen ausliefern: normal bauen und deployen – siehe [Produktions-Deployment](deployment/overview.md).
   - Ein einzelnes Plugin aktualisieren: Coding-Agent mit dem Update dieses Plugins beauftragen – siehe [Plugins](../foundation/plugins.md).
   - NocoBase selbst aktualisieren oder die Edition wechseln: dieser Anleitung folgen.
2. **Den Upgrade-Plan prüfen**: Kontrollieren Sie vor der Freigabe der Änderungen, ob Geschäftsfunktionen, eigene Themes, ausgelagerte Dateien und ausstehende Datenbankmigrationen plausibel sind.
3. **In einer Testumgebung verifizieren**: Verlassen Sie sich nicht allein auf automatisierte Tests. Melden Sie sich sowohl mit Admin- als auch mit regulären Rollen an und prüfen Sie Bestandsdaten, Schreibvorgänge, Datei-Uploads/-Downloads sowie zentrale Berechtigungen, bevor Sie mergen und deployen.
4. **Vor dem Deployment sichern**: Ein Code-Rollback macht ausgeführte Datenbankmigrationen nicht rückgängig. Sichern Sie vor jedem Produktions-Update stets Datenbank, hochgeladene Dateien und `config.yml` (einschließlich `secrets.keys`).

## Referenz für manuelle Upgrades

Wenn Sie ohne Coding-Agent aktualisieren oder die zugrunde liegenden Befehle nachvollziehen möchten, klappen Sie die Übersicht unten auf oder lesen Sie die vollständige Anleitung unter [Entwickeln › Vorlagen-Upgrades und Kompatibilitätsprüfungen](../../develop/app/build.md#vorlagen-upgrades-und-kompatibilitätsprüfungen).

<details>
<summary>Manuelle Upgrade-Schritte (zum Aufklappen klicken)</summary>

1. **Basis- und Zielversion prüfen**: Lesen Sie `nocobase.templatePackage` und `nocobase.defaultTemplateVersion` in `package.json` aus und prüfen Sie die neueste Version mit `npm view <template-package>@latest version` (für kommerzielle Editionen `--@nocobase:registry=https://pkg-v3.nocobase.com/` ergänzen).
2. **Drei-Wege-Merge auf einem neuen Branch**: Legen Sie einen eigenen Git-Branch an, vergleichen Sie Basis- und Zielvorlage und mergen Sie die Upstream-Änderungen, während Geschäftslogik, Routen, Menüs und `config.yml` erhalten bleiben. Vermeiden Sie es, blind alle `@nocobase/*`-Pakete gleichzeitig hochzuziehen, und ändern Sie niemals bereits angewendete Migrationen.
3. **Abhängigkeiten installieren, ausgelagerte Einheiten prüfen und Migrationen im Dry-Run testen**:
   ```bash
   pnpm install && pnpm dedupe
   pnpm nocobase skills sync
   pnpm nocobase plugin eject --status
   pnpm nocobase db apply --dry-run --json
   pnpm nocobase db repair --dry-run --json
   ```
4. **Verifizieren und Basisversion aktualisieren**: Wenden Sie Migrationen im Staging an, führen Sie `pnpm check` aus, bis alles grün ist, aktualisieren Sie `nocobase.defaultTemplateVersion` in `package.json` und deployen Sie über Ihren regulären Produktionsablauf.

</details>

## Weiterführende Dokumentation

- Neue Releases bauen und deployen: [Überblick über das Produktions-Deployment](deployment/overview.md)
- Einzelne Plugins aktivieren oder aktualisieren: [Plugins](../foundation/plugins.md)
- `config.yml` und Laufzeiteinstellungen prüfen: [Anwendungskonfiguration](configuration.md)
- Vollständige Entwickler-Anleitung für Upgrades: [Entwickeln › Vorlagen-Upgrades und Kompatibilitätsprüfungen](../../develop/app/build.md#vorlagen-upgrades-und-kompatibilitätsprüfungen)
