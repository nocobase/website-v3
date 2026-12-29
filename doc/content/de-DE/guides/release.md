---
title: In Produktion freigeben
metaDescription: "Am Beispiel des Go-lives der Geräteinventur: Nach dem Merge in die von Studio gehostete Staging-Umgebung deployen, die auslieferungsreifen Issues auswählen und im Repository taggen, anschließend mit dem Deployment-Leitfaden von Studio auf dem eigenen Server ausrollen und die laufende Produktivversion festhalten."
deprecated: true
---

Da das Projekt nun in Studio verwaltet wird, zeigt die Seite **Releases** des Projekts jeden Schritt auf dem Weg in die Produktion: In welcher Umgebung sich eine Änderung befindet, welche Issues zu einem Release gehören und welche Version aktuell produktiv läuft.

Studio hostet ausschließlich die Preview- und Staging-Umgebungen. Die Produktion läuft auf Ihrem eigenen Server. Studio verbindet sich nicht dorthin, sondern stellt lediglich einen Deployment-Leitfaden bereit und protokolliert, welche Version produktiv im Einsatz ist.

| Phase | Wo sie läuft | Wann sie aktualisiert wird |
| --- | --- | --- |
| Preview | Gehostet von Studio | Bei jedem PR, bereits eingerichtet in [Das Projekt in Studio einbinden](bring-into-studio.md) |
| Staging | Gehostet von Studio | Nach jedem Merge, gebaut und bereitgestellt durch CI |
| Release | Das Code-Repository | Sobald Sie im Repository ein Tag erstellen, das einer Release-Linie entspricht |
| Production | Ihr eigener Server | Bereitstellung anhand des Deployment-Leitfadens, anschließend Erfassung der Version in Studio |

![Die Seite Releases des Projekts: die Phasen Preview, Staging, Release und Production mit den zur Freigabe anstehenden Issues darunter](https://static-docs.nocobase.com/20261030-studio-project-releases.webp)

## 1. Nach dem Merge in Staging bereitstellen

In der Staging-Umgebung testet das Team Änderungen vor dem Go-live. Ein Administrator richtet gehostete Umgebungen unter **Hosted environments** ein. Siehe [Umgebungen bereitstellen](../studio/admin/environments.md).

Öffnen Sie im Projekt `itam-lite` die Seite **Releases** und klicken Sie in der Spalte **Staging** auf **Deployment guide**. Geben Sie `itam-lite-staging` als App-ID ein, wählen Sie die Staging-Umgebung aus und klicken Sie in der Zeile **Connect CI** auf **Connect CI**. Ab diesem Zeitpunkt baut und überträgt die CI des Repositories nach jedem Merge ein Artefakt und stellt es automatisch in Staging bereit.

![Staging bereitstellen: an einen Agenten übergeben, CI verbinden oder Befehle selbst ausführen](https://static-docs.nocobase.com/20261030-studio-staging-deploy.webp)

Sobald die Verbindung steht, aktualisiert sich Staging nach dem nächsten PR-Merge. Bitten Sie Xu Ning (den Fachkollegen), den realen Ablauf einmal auf Staging durchzuspielen: eine Inventur für einen Standort starten, jemanden aus dem IT-Support mehrere Geräte prüfen lassen, die Inventur beenden und Ergebnis sowie Abweichungsliste kontrollieren. Fällt dabei etwas auf, legen Sie in Studio ein neues Issue an.

**Fertig, wenn**: die Spalte **Staging** auf der Seite **Releases** die auf Staging laufende Version anzeigt und Xu Ning dort eine vollständige Inventur durchgespielt hat.

## 2. Ausstehende Issues für das Release prüfen

Der Bereich **Pending release** am unteren Ende der Seite **Releases** listet abgeschlossene, aber noch nicht freigegebene Issues auf, und die Spalte **Where it is** zeigt, ob jedes davon bereits **In staging** oder **Not deployed yet** ist. Prüfen Sie vor einem Release hier, was tatsächlich live geht. Aktuell erscheinen hier die Issues für Geräteinventur und Geräteausmusterung.

## 3. Eine Release-Linie einrichten

Eine Release-Linie legt fest, welche Git-Tags als Release zählen – zum Beispiel `v*`. Öffnen Sie im Projekt **Settings › Code repositories**, bearbeiten Sie **Release lines** für `itam-lite` und tragen Sie `v*` ein. Ohne eingerichtete Release-Linie fordert Sie die Spalte **Release** auf, zunächst eine anzulegen.

## 4. Das Release taggen und veröffentlichen

Klicken Sie in der Spalte **Release** auf **How to publish**:

1. Wählen Sie das Repository `itam-lite` und die Release-Linie `v*`.
2. Wählen Sie unter **Based on staging environment** die soeben eingerichtete Staging-Umgebung aus. Ziel-Commit ist der Commit, der aktuell auf Staging läuft.
3. Bei Bedarf können Sie **Suggested tag** anpassen, zum Beispiel auf `v1.1.0`.
4. Prüfen Sie **Included issues** sowie die nicht enthaltenen Issues und vergewissern Sie sich, dass sowohl Geräteinventur als auch Geräteausmusterung enthalten sind.
5. Klicken Sie auf **Copy commands** und führen Sie die Befehle im Repository `itam-lite` aus.

![Ein Release veröffentlichen: Release-Linie und Staging-Umgebung wählen, enthaltene Issues prüfen und Tag-Befehle kopieren](https://static-docs.nocobase.com/20261030-studio-publish-pending.webp)

Sobald das Tag gepusht wurde, erkennt Studio es automatisch und aktualisiert den Status der enthaltenen Issues.

**Fertig, wenn**: das Repository das Tag `v1.1.0` besitzt, die Spalte **Release** diese Version anzeigt und Geräteinventur sowie Geräteausmusterung nicht mehr unter **Pending release** stehen.

## 5. Auf Ihrem eigenen Server bereitstellen

Klicken Sie in der Spalte **Production** auf **Deployment guide**, wählen Sie die Version `v1.1.0` und entscheiden Sie sich passend zu Ihrem Server für **Docker** oder **Installer**. In Teil 1 wurde Docker verwendet, wählen Sie also Docker.

Empfohlen wird **Let your agent deploy it**: Kopieren Sie den Prompt in Ihren Coding-Agenten. Dieser benötigt SSH-Zugriff auf den Server. Er lädt das Artefakt herunter, baut das Image, erzeugt die Konfiguration, sichert vor dem Upgrade die Datenbank und prüft abschließend die Erreichbarkeit der Anwendung.

![Der Deployment-Leitfaden: Version und Methode wählen und den Prompt an den Agenten übergeben](https://static-docs.nocobase.com/20261030-studio-deploy-guide.webp)

Nach Abschluss des Deployments klicken Sie auf **I have deployed it — record as v1.1.0**. Die Spalte **Production** zeigt anschließend an, welche Version produktiv läuft und wie viele Versionen sie hinter dem neuesten Stand liegt.

> [!NOTE] Ihr erstes Release in Studio
> Solange für die Produktion noch keine Version erfasst ist, liefert der Deployment-Leitfaden die Befehle für eine Erstinstallation. Da `itam-lite` bereits in Teil 1 bereitgestellt wurde, ergänzen Sie bei der Übergabe des Prompts an Ihren Coding-Agenten: `itam-lite` läuft bereits auf dem Server; behandle diesen Vorgang daher als Upgrade, sichere zuerst die Datenbank und behalte die bestehende Konfiguration und Daten bei.

Nur die Projektleitung darf den Deployment-Leitfaden einsehen und die ausgerollte Version erfassen.

**Fertig, wenn**: in der Produktivumgebung von `itam-lite` die Version `v1.1.0` läuft, die Spalte **Production** genau diese Version protokolliert und der Asset-Manager die erste Quartalsinventur produktiv starten kann.
