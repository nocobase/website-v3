---
title: PR-Vorschauen
metaDescription: Konfigurieren Sie die Erstellung von PR-Vorschau-Builds über Agenten oder CI, öffnen und wiederholen Sie Vorschau-Deployments und überspringen Sie Vorschauen bei Bedarf.
---

Mit aktivierten PR-Vorschauen stellt Studio für jeden offenen Pull Request automatisch eine laufende, erreichbare Vorschauanwendung bereit und blendet Vorschau-Link sowie initiale Zugangsdaten direkt auf der Aufgabenseite ein. Produktmanager, Stakeholder und Entwickler prüfen so das reale Verhalten noch vor dem Merge. Die Build-Methode für Vorschauen eines Repositorys ist unabhängig von seiner Quelle für [Prüfungen](checks.md).

![PR-Vorschau direkt aus einer Aufgabe öffnen oder initiale Zugangsdaten der Vorschauanwendung kopieren](https://static-docs.nocobase.com/studio-en-preview-20261218-4281944573.webp)

## Build-Methode auswählen

Öffnen Sie in Ihrem Projekt **Settings › Code repositories**, klicken Sie in der Zeile **Preview environment** des Ziel-Repositorys auf **Edit**, wählen Sie eine Build-Methode und speichern Sie:

| Build-Methode | Am besten geeignet für | Wie Vorschauen veröffentlicht werden |
| --- | --- | --- |
| Agent build | Projekte ohne CI oder Teams, bei denen der Ausführungs-Agent die Vorschau selbst verifizieren soll | Der Agent paketiert die App anhand von Verzeichnis, Build-Befehl und Artefaktpfad aus `README` oder `AGENTS.md` des Repositorys und veröffentlicht sie mit `nb-studio deploy --preview --file <package-path>` |
| CI build | Repositories mit bestehenden Pipelines in GitHub Actions, Jenkins oder einem anderen CI-System | Die CI erstellt das Deployment-Paket für jeden PR und veröffentlicht es per CLI mit einem Repository-CI-Schlüssel (der Schlüssel aus den externen CI-Prüfungen kann wiederverwendet werden) |
| Do not build | Bibliotheken, Skripte oder Repositories, die keine laufende Vorschau-App benötigen | Studio legt für dieses Repository keine Vorschauanwendungen an |

![Build-Methode für Vorschauen unabhängig unter Preview environment auswählen](https://static-docs.nocobase.com/studio-guide-en-preview-20261127-ad12d3e0f876.webp)

Erstellt eine Aufgabe über **Agent build** erstmals eine Vorschauanwendung, muss die auslösende Person über die Berechtigung zum Erstellen von Anwendungen verfügen. Meldet die gehostete Ziel-Vorschauumgebung ihre Laufzeitplattform und Node.js-Version, generiert Studio automatisch Build-Befehle für genau diese Zielarchitektur – behalten Sie die Flags `--target` und `--node-version` auch dann bei, wenn Ihr CI-Runner auf einem anderen Betriebssystem oder einer anderen Architektur läuft.

## Vorschauen aus der CI veröffentlichen

### GitHub Actions

1. Wählen Sie **CI build** und wechseln Sie zu **GitHub Actions workflow**. Legen Sie die PR-Trigger-Ereignisse sowie die gehostete Ziel-Vorschauumgebung fest, tragen Sie das Anwendungsverzeichnis ein (`.` für das Repository-Stammverzeichnis oder einen relativen Pfad wie `apps/shop`) und bestätigen Sie die Anwendungs-ID.
2. Übergeben Sie den erzeugten Prompt an einen Coding-Agenten mit Schreibzugriff auf das Repository oder klappen Sie die manuelle Einrichtung auf, um die Workflow-Datei unter `.github/workflows/` anzulegen. Hinterlegen Sie den Repository-CI-Schlüssel als `NB_STUDIO_API_KEY` in den Actions-Secrets des Repositorys.
3. Öffnen oder aktualisieren Sie einen PR. Sobald der Build veröffentlicht wurde, können Sie bereitgestellte Anwendung und Commit unter **Build history** des Repositorys einsehen.

![Repository-CI-Schlüssel und Pipeline-Konfiguration unter CI build einsehen](https://static-docs.nocobase.com/studio-guide-en-ci-build-20261127-a2f2cc4abfa1.webp)

### Jenkins oder andere CI-Systeme

1. Wechseln Sie zum Tab **Other CI** und übernehmen Sie das Build-und-Publish-Snippet in Ihre PR-Pipeline. Konfigurieren Sie `NB_STUDIO_URL` und `NB_STUDIO_API_KEY`, installieren Sie `nb-studio` auf dem Runner und authentifizieren Sie sich:

   ```sh
   printf '%s' "$NB_STUDIO_API_KEY" | nb-studio login --server "$NB_STUDIO_URL" --api-key-stdin
   ```

2. Setzen Sie `PR`, `SHA` und `CI_RUN_URL` auf die Pull-Request-Nummer, den aktuellen Commit-SHA bzw. die URL zum Build-Protokoll. Das Skript meldet zunächst den Build-Status und fragt bei Studio ab, ob der PR tatsächlich eine Vorschau benötigt.
3. Platzieren Sie den Build-Befehl Ihres Projekts im bedingten Zweig (zum Beispiel `pnpm build --target linux-arm64-musl --node-version 24 --tar` für einen Alpine-Linux-ARM64-Vorschau-Host mit Node.js 24, wobei `--file` auf `storage/exports/dist.tar.gz` verweist). Behalten Sie die bedingte Prüfung bei, damit die CI Build und Deployment überspringt, sobald Studio die Vorschau als übersprungen markiert.

<span id="pr-previews"></span>

## Vorschauen öffnen und wiederholen

**In der Live-Vorschau verifizieren**:

1. Öffnen Sie den Tab **Code & previews** der Aufgabe und suchen Sie den gewünschten PR.
2. Prüfen Sie, ob der bereitgestellte Vorschau-Commit dem neuesten Commit des PR entspricht; wurden neue Commits gepusht, warten Sie vor dem Testen auf den aktualisierten Build.
3. Öffnen Sie die Vorschauanwendung. Ist eine Anmeldung erforderlich, können Mitglieder mit Bearbeitungsrecht für die Aufgabe oben in der PR-Zeile auf **Account** klicken, um die initialen Administrator-Zugangsdaten zu kopieren.

Prüfen Sie den Lieferbericht anhand der Vorschau-App und wechseln Sie anschließend zu [Abnehmen und zusammenführen](../use/accept.md), um das Ergebnis freizugeben oder Änderungen anzufordern. Bei **Agent build** paketiert der Agent lokal verifizierte Plugins und Beispieldaten, stellt die Vorschau bereit und meldet sich selbst zur Verifizierung an. Studio verlangt, dass jeder mit der Aufgabe verknüpfte offene PR eine aktuelle Vorschau auf dem neuesten Commit besitzt, bevor die Aufgabe zur Abnahme eingereicht werden kann.

**Leerlaufstopp und automatische Bereinigung**: Inaktive Vorschauanwendungen werden automatisch gestoppt oder in den Ruhemodus versetzt, um Host-Speicher freizugeben, und wachen beim nächsten Aufruf wieder auf (das Aufwecken aus dem Ruhemodus dauert etwas länger, da entpackte Dateien neu bereitgestellt werden). Sobald ein PR zusammengeführt oder geschlossen wird, bereinigt Studio die Vorschauanwendung automatisch – die Lebenszyklusrichtlinien finden Sie unter [Umgebungen](../admin/environments.md#preview-lifecycle).

**Fehler beheben und Deployments wiederholen**: Schlägt ein Vorschau-Deployment fehl, prüfen Sie die Fehlermeldung unter **Code & previews**. Fehlt eine Umgebungsvariable, ergänzen Sie diese und wiederholen den Vorgang. Nach einem Wechsel der Build-Methode laden Sie ein frisches Paket über die neue Methode hoch. Bei **Agent build** können Sie außerdem die Aufgaben-ID in einer privaten Sitzung an einen Agenten übergeben, um das Veröffentlichen erneut anzustoßen, oder über die CLI `nb-studio preview status` und `nb-studio preview retry` ausführen (siehe [nb-studio CLI](../reference/cli.md)).

## Vorschauen überspringen

Für Dokumentationsänderungen, interne Refactorings oder andere Anpassungen, die keine laufende Vorschauanwendung benötigen, lassen sich Vorschauen pro Aufgabe oder pro PR überspringen:

- **Pro Aufgabe überspringen**: Jedes Mitglied mit Bearbeitungsrecht für die Aufgabe kann in den Aufgabeneigenschaften **No preview required** aktivieren (eine eventuell bereits vorhandene Vorschau bleibt weiterhin erreichbar). Bei **Agent build** ist für das Einreichen zur Abnahme dann keine aktuelle Vorschau mehr nötig. Bei **CI build** überspringt der erzeugte Workflow beim nächsten Auslösen Build und Deployment automatisch (ist ein einzelner PR mit mehreren Aufgaben verknüpft, genügt die Aktivierung bei einer davon).
- **Pro PR überspringen**: Versehen Sie den Pull Request auf Ihrer Git-Plattform mit dem Label `no-preview`, sodass die CI-Pipeline ebenfalls keinen Vorschau-Build erzeugt.
