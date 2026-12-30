---
title: Prüfungen
metaDescription: Wählen Sie für jedes Repository die Quelle für PR-Prüfungen, konfigurieren Sie Branch-Automatisierungsregeln und melden Sie externe CI-Ergebnisse samt Build-Protokollen an Studio.
---

Bevor Code zusammengeführt wird, holt Studio automatisierte Prüfergebnisse und Build-Protokolle des verknüpften Pull Requests direkt auf die Aufgabenseite, sodass der Verantwortliche alles an einem Ort bewerten kann. Die Prüfquelle jedes Repositorys wird unabhängig von seiner Build-Methode für [PR-Vorschauen](pr-previews.md) konfiguriert – so lässt sich Studio nahtlos mit der bestehenden CI-Infrastruktur Ihres Teams kombinieren.

## Prüfquelle auswählen

Öffnen Sie in Ihrem Projekt **Settings › Code repositories**, klicken Sie in der Zeile **Checks** des Ziel-Repositorys auf **Edit**, wählen Sie eine Prüfquelle und speichern Sie:

| Prüfquelle | Am besten geeignet für | Wie Ergebnisse nach Studio gelangen |
| --- | --- | --- |
| Agent self-check (Standard) | Neue Repositories oder Projekte ohne eigene CI | Der Ausführungs-Agent führt Projekt-Prüfskripte aus und meldet Ergebnisse per `nb-studio check report` |
| Code-host CI | Repositories mit bereits vorhandenen Pipelines in GitHub Actions, GitLab CI oder einem anderen unterstützten Host | Studio liest den Prüfstatus direkt vom verknüpften PR oder MR |
| External CI | Prüfungen in einem separaten CI-System wie Jenkins | Die Pipeline meldet Status und Build-Protokoll-URLs während des Laufs an Studio |

![GitHub Actions als Prüfquelle für ein Repository auswählen](https://static-docs.nocobase.com/studio-guide-en-checks-20261127-a6340eebb255.webp)

## Branch-Automatisierungsregeln

Unter **Branch rules** auf derselben Repository-Karte steuern Sie, wie Studio automatisch auf Prüfergebnisse und Merge-Konflikte reagiert:

- Ob fehlgeschlagene Pflichtprüfungen den Lead-Agenten automatisch aufwecken, um eine Behebung einzuleiten.
- Ob das Bestehen aller Prüfungen die Aufgabe automatisch in den nächsten Schritt weiterführt.
- Ob Merge-Konflikte in einem PR automatisch eine Konfliktlösung auslösen.
- Welche Prüfungen als **Advisory** markiert sind – Fehlschläge bei hinweisenden Prüfungen blockieren das reguläre Zusammenführen in Studio nicht, während jede nicht als Advisory geführte Prüfung als Pflichtprüfung gilt.

Die nativen Branch-Protection-Regeln Ihres Code-Hosts bleiben stets wirksam. Wenn Sie das automatische Aufwecken deaktivieren, kommentieren Sie die Aufgabe, sobald der Lead-Agent fortfahren soll.

## Ergebnisse aus externer CI melden

Nach Auswahl von **External CI** unter **Checks** können Sie den Einrichtungs-Prompt im Panel kopieren und das Repository von einem lokalen Coding-Agenten automatisch anpassen lassen – oder die manuellen Schritte ausklappen. Am Beispiel von Jenkins:

1. Erzeugen Sie im Panel einen Repository-CI-Schlüssel (wird nur einmal angezeigt, standardmäßig 90 Tage gültig). Legen Sie in Jenkins ein **Secret text**-Credential mit der ID `nb-studio-api-key` für die Pipeline an.
2. Committen Sie das generierte Skript `ci/nb-studio-check.sh` in das Repository und übernehmen Sie die erzeugten Umgebungsvariablen und Prüf-Stages aus dem `Jenkinsfile` in Ihre bestehende Pipeline: Setzen Sie `NB_STUDIO_URL` auf eine vom CI-Runner erreichbare Studio-URL und laden Sie `NB_STUDIO_API_KEY` aus dem angelegten Jenkins-Credential. Fehlt die CLI auf dem Runner, lädt und installiert das Skript automatisch eine passende Version von `nb-studio` von `NB_STUDIO_URL`.
3. Hinterlegen Sie in jeder Stage den tatsächlichen Testbefehl Ihres Projekts und geben Sie jeder Prüfung, die in Studio separat erscheinen soll, einen eigenen Namen. Um zum Beispiel eine Prüfung namens `test` zu melden:

```bash
sh ci/nb-studio-check.sh test pnpm test
```

Das Skript meldet vor der Ausführung `pending` und anschließend je nach Exit-Code Erfolg oder Fehlschlag zusammen mit dem Link zum Jenkins-Build-Protokoll. Committen Sie Ihre Änderungen, starten Sie die PR-Pipeline und prüfen Sie im Tab **Code & previews** der Aufgabe, dass `test` am neuesten Commit erscheint (**Not reported yet** bedeutet, dass die konfigurierte Quelle noch kein Ergebnis übermittelt hat).

Für andere eigenständige CI-Systeme wechseln Sie im Panel auf **Other CI**, verwenden dasselbe Meldeskript weiter und übergeben die Job-Protokoll-URL über `BUILD_URL`. Kann die CLI Repository oder Commit in Ihrer CI-Umgebung nicht automatisch erkennen, übergeben Sie `--repository` und `--sha` im Skript explizit an `nb-studio check report`.
