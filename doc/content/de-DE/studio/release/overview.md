---
title: Releases
metaDescription: Verfolgen Sie PR-Vorschauen, Test-Deployments, Git-Tag-Versionspfade und Build-Artefakte auf der Seite Releases, erhalten Sie Anleitungen für den Produktivbetrieb, erfassen Sie Live-Versionen und verwalten Sie Rollbacks.
---

Die Projektseite **Releases** bündelt die gesamte Auslieferungs-Pipeline nach dem Merge an einem Ort. Prüfen Sie PR-Vorschauen, den aktuellen Stand in Testumgebungen, Git-Tag-Versionspfade und Build-Artefakte – und erfassen Sie nach der Bereitstellung auf Ihrer eigenen Infrastruktur die aktive Produktivversion, damit alle Beteiligten genau wissen, welche abgeschlossenen Aufgaben bereits live sind und welche noch auf die Auslieferung warten.

![PR-Vorschauen, Test-Deployments und Versionsauslieferung eines Projekts verfolgen](https://static-docs.nocobase.com/studio-en-project-releases-20261111-normal-2x.webp)

## Auslieferungs-Pipeline

Öffnen Sie **Releases** in der Seitenleiste und wählen Sie ein Projekt, um die Auslieferung über vier Phasen hinweg zu verfolgen:

| Phase | Was angezeigt wird | Hauptaktion |
| --- | --- | --- |
| Preview | Isolierte Vorschau-Apps und Build-Status für jeden PR | Änderungen vor dem Merge prüfen; siehe [PR-Vorschauen](../configure/pr-previews.md) |
| Test | Der Commit oder die Version, die aktuell in jeder Test-App läuft | Integrierte Änderungen nach dem Merge prüfen; siehe [Umgebungen](../admin/environments.md) |
| Release | Nach Versionspfad gruppierte Git-Tag-Versionen samt bereitstellbaren Artefakten | Release-Befehle erzeugen, Artefakte herunterladen oder in Test bereitstellen |
| Production | Die vom Team erfasste Live-Version | Bereitstellungsanleitungen abrufen und nach dem Deployment [die Produktivversion erfassen](#record-a-production-version) |

Studio hostet Vorschau- und Test-Apps, während **die Produktion auf Ihren eigenen Servern läuft – Studio protokolliert dort lediglich die Live-Version**. Projektleitungen erhalten Erinnerungen zu ausstehenden Änderungen, und fehlgeschlagene Deployments oder Freigaben für geschützte Umgebungen landen im [Posteingang](../use/my-tasks.md#inbox).

## Versionspfade konfigurieren

Studio erkennt Versionen automatisch anhand von Git-Tags und berechnet, welche Aufgaben in welcher Version enthalten sind. Versionspfade legen fest, welche Tags derselben Release-Linie angehören.

![Versionen, enthaltene Aufgaben und bereitstellbare Build-Artefakte prüfen](https://static-docs.nocobase.com/studio-en-versions-20261111-normal-2x.webp)

1. Öffnen Sie **Project Settings › Code repositories** und bearbeiten Sie **Version tracks**.
2. Wählen Sie ein aus den vorhandenen Tags Ihres Repositories vorgeschlagenes Präfix oder geben Sie ein Wildcard-Muster ein, das auf `*` endet (z. B. `v*` oder `release-beta/*`).
3. Ein Repository kann mehrere Versionspfade enthalten, sofern sich deren Muster nicht überschneiden. Aktivieren Sie das Ausblenden von Präfixen für übersichtlichere Versionsbezeichnungen (z. B. `1.2.0` statt `release-beta/1.2.0`).

Hat Ihr Repository noch keine Tags, pushen Sie Ihr erstes Versions-Tag, um die Nachverfolgung zu starten. Wenn Sie Versionspfad-Regeln später anpassen, berechnet Studio automatisch neu, welche Aufgaben zu welchen Versionen gehören – bestehende Artefakte und die Deployment-Historie bleiben dabei erhalten.

## Versionen erstellen und Artefakte verknüpfen

### Versions-Tag erstellen und pushen

1. Wählen Sie Ihr Projekt auf der Seite **Releases** aus und klicken Sie auf **How to release**.
2. Wählen Sie den Versionspfad, den Ziel-Branch und den freizugebenden Commit (Sie können den aktuell in einer Test-App laufenden Commit übernehmen oder einen vollständigen Commit-SHA einfügen).
3. Prüfen Sie die Liste der in dieser Version enthaltenen Aufgaben sowie abgeschlossene Aufgaben, die noch nicht enthalten sind.
4. Bestätigen Sie die Versionsnummer, kopieren Sie die erzeugten Git-Befehle und erstellen und pushen Sie das Tag in Ihrem Repository.

Studio erkennt neu gepushte Tags über Webhooks und geplante Synchronisierung. Vor dem Erstellen eines Releases können Sie einen [Release-Test](../quality/runs.md) gegen die ausstehenden Aufgaben ausführen und dessen Bericht sowie offene Punkte vor der Auslieferung prüfen.

### Build-Artefakte verknüpfen und ausstehende Releases verfolgen

Jede Version lässt sich mit einem Anwendungs-Tarball oder einem Container-Image verknüpfen:

- **Anwendungs-Tarball**: Mit `pnpm build --tar` für NocoBase-Apps erstellt – ideal für den gemeinsamen App-Host von Studio oder die Installation auf einem Produktivserver per Installer.
- **Container-Image**: Von Ihrer CI-Pipeline oder einem Coding-Agenten gebaut und in eine Registry gepusht – ideal für Docker-Testumgebungen oder produktive Container-Plattformen.

Öffnen Sie eine beliebige Version, um verknüpfte Artefakte einzusehen, Tarballs herunterzuladen oder ein Test-Deployment auszulösen. Die Ansicht **Pending release** listet abgeschlossene Aufgaben auf, die noch nicht in Produktion sind, und zeigt jeweils an, ob sie bereits in einer Testumgebung laufen.

## Anleitung für den Produktivbetrieb

Wählen Sie unter **Releases** ein Projekt aus und öffnen Sie **Deployment guide** in der Karte **Production**. Projektleitungen wählen eine Version mit verfügbarem Artefakt aus, um Befehle für die Erstinstallation oder ein Upgrade zu erzeugen – oder einen fertigen Prompt für einen lokalen Coding-Agenten zu kopieren:

![Anleitungen für die Produktivbereitstellung abrufen und die Live-Version erfassen](https://static-docs.nocobase.com/studio-en-production-guide-20261111-normal-2x.webp)

| Methode | Zielumgebung | Funktionsweise |
| --- | --- | --- |
| Docker | Docker und Compose | Baut ein Image aus dem Artefakt oder zieht ein registriertes Image und startet die App |
| Installer | Node.js 24 und PM2 | Installiert oder aktualisiert die App mit `@nocobase/app-installer` |

Wir empfehlen, Images innerhalb Ihrer eigenen Infrastruktur zu bauen und bereitzustellen, damit Produktivkonfiguration, Datenbanken und Geheimnisse strikt unter Ihrer Kontrolle bleiben. Erstellen Sie vor jedem Upgrade ein Backup Ihrer Produktivdatenbank und prüfen Sie anschließend Anmeldung sowie geschäftskritische Abläufe.

Für eine automatisierte Ausführung können Sie die Bereitstellungsanleitung an einen lokalen Coding-Agenten mit Zugriff auf Ihren Produktivserver übergeben. Studio selbst stellt niemals direkt in Produktion bereit.

<span id="record-a-production-version"></span>

## Produktivversion erfassen

Nachdem Sie Ihre Produktivumgebung bereitgestellt und verifiziert haben, erfassen Sie die ausgelieferte Version am Ende der Bereitstellungsanleitung – oder wählen Sie **Record as production version** im Aktionsmenü der jeweiligen Version.

Studio berechnet, welche abgeschlossenen Aufgaben in diesem Git-Commit enthalten sind, und markiert sie als produktiv. Das Erfassen protokolliert lediglich die vom Team bestätigte Produktivversion und löst kein Deployment aus.

## Neuberechnung bei einem Produktiv-Rollback

Wenn Sie die Produktion zurücksetzen müssen, gehen Sie in dieser Reihenfolge vor:

1. Stellen Sie auf Ihrem Produktivserver das vorherige Container-Image wieder her oder führen Sie mit dem Installer ein Rollback auf die Zielversion durch.
2. Falls das Upgrade Datenbankmigrationen enthielt, stellen Sie zusätzlich das Datenbank-Backup aus dem Zustand vor dem Upgrade wieder her.
3. Sobald die Produktion wieder sauber läuft, erfassen Sie die zurückgerollte Versionsnummer in Studio.

Studio berechnet sofort die Commit-Abstammung gegenüber der erfassten Produktivversion neu: Änderungen, die in der Live-Version nicht mehr enthalten sind, verlieren ihre Produktivmarkierung und kehren in **Pending release** zurück, während der Status **Done** der einzelnen Aufgaben unverändert bleibt.
