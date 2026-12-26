---
title: FAQ und Fehlerbehebung
metaDescription: Nutzen Sie Ihren lokalen Coding-Agenten für schnelle Diagnosen und beheben Sie häufige Studio-Probleme bei Installation, Anmeldung, Runtimes, Parallelität, Git-Plattformen und Vorschauen.
---

Wenn ein Fehler auftritt, eine Aufgabe hängt oder eine Vorschau nicht funktioniert, lassen Sie am besten zuerst einen mit Studio verbundenen lokalen Coding-Agenten den Live-Status und die Protokolle prüfen – nutzen Sie anschließend die Checklisten unten, um die Ursache gezielt einzugrenzen.

## Zuerst Ihren lokalen Coding-Agenten fragen

Wenn Sie den lokalen Betrieb gemäß [Studio mit einem lokalen Agenten betreiben](../admin/local-agent-ops.md) eingerichtet (oder `nb-studio` wie unter [Im lokalen Coding-Agenten verwenden](../join/local-agent.md) verbunden) haben, müssen Sie nicht manuell durch Oberflächen und Terminalfenster suchen. Senden Sie Fehlersymptome, Aufgabenschlüssel und die kopierte **Request ID** direkt an Ihren lokalen Coding-Agenten, damit dieser Aufgabenstatus, aktuelle Läufe, Runtime-Zustand und geschwärzte Diagnoseprotokolle über `nb-studio` abfragt (fügen Sie niemals Passwörter, Tokens oder Geheimnisse in Prompts ein):

```prompt
Die Aufgabe PM-12 hängt in der Warteschlange eines Runners fest, und die Fehlermeldung zeigte die Request-ID req_xxx an. Nutze nb-studio (siehe https://docs.nocobase.com/de-DE/studio/reference/cli), um diese Aufgabe, die relevanten Runtimes und die letzten Läufe zu prüfen. Erkläre anschließend, warum sie blockiert ist und was ich als Nächstes tun sollte.
```

Bei komplexen Problemen, die sowohl den Studio-Server als auch Runner betreffen, kombinieren Sie die Diagnose in drei Schritten:

1. Klicken Sie in den Fehlerdetails auf **Copy request ID** und notieren Sie Aufgabenschlüssel, Runtime-Name und Zeitstempel.
2. Exportieren Sie ein automatisch geschwärztes Server- und Runtime-Protokollpaket unter **Settings › Diagnostics › Logs** oder per `nb-studio logs export` (siehe [Diagnoseprotokolle](../admin/logs.md)).
3. Führen Sie die Protokolle mit `nb-studio logs timeline` chronologisch anhand der Request-ID zusammen und übergeben Sie die erzeugte Datei `timeline.jsonl` zur Analyse an Ihren lokalen Coding-Agenten.

## Installation und Anmeldung

| Symptom | Was zu prüfen und zu beheben ist |
| --- | --- |
| Domain lädt, zeigt aber keine Anmeldeseite | Prüfen Sie, ob die URL `/main/` enthält (z. B. `https://studio.example.com/main/`), und kontrollieren Sie Container-Zustand sowie Weiterleitungsregeln im Reverse-Proxy. Siehe [Studio bereitstellen](../setup/install.md) |
| Anmeldung mit dem initialen Admin-Konto schlägt fehl | Prüfen Sie `INITIAL_ADMIN_USERNAME` und das bei der Erstinitialisierung gesetzte Passwort; nachträgliches Ändern dieser Umgebungsvariablen setzt kein bestehendes Konto zurück |
| Container startet wiederholt neu | Führen Sie `docker compose logs --tail=100 studio` aus und prüfen Sie die `config.yml`-Syntax, die Datenbankverbindung sowie die Schreibrechte auf das Verzeichnis `storage` |
| CLI bleibt nach Browser-Freigabe abgemeldet | Lassen Sie `nb-studio login` im Terminal weiterlaufen, bis die Freigabe im Browser abgeschlossen ist; ist der Code abgelaufen, starten Sie den Befehl für einen neuen Code erneut |
| Einladung zeigt **Email not sent** | Kopieren Sie den Einladungslink aus dem Dialog, um das Mitglied sofort an Bord zu holen, und prüfen Sie anschließend `app.publicOrigin`, `mailers` und `users.invitations.mailer` in `config.yml`. Siehe [Benachrichtigungen](../admin/notifications.md#invitation-email) |
| Einzelne erweiterte Menüpunkte fehlen | Stellen Sie sicher, dass Ihr Konto die erforderliche Rolle und Seitenberechtigungen im Zielprojekt besitzt (siehe [Mitglieder und Rollen](../admin/members-and-roles.md)). Der Zugriff auf den Quality-Arbeitsbereich hängt zudem von der Studio-Instanzkonfiguration und den Projektberechtigungen ab – siehe [Qualitätsmanagement](../quality/overview.md) |

## Runtimes und Parallelität

| Symptom | Was zu prüfen und zu beheben ist |
| --- | --- |
| Runtime wird als **Offline** angezeigt | Führen Sie auf dem Runner als Systembenutzer des Dienstes `nocobase-runner status` aus, um Hintergrunddienst, Netzwerkverbindung und Studio-URL zu prüfen |
| Coding-Tool fehlt oder ist abgemeldet | Wechseln Sie zum Systembenutzer des Dienstes, installieren und melden Sie das Coding-Tool an und starten Sie die Tool-Erkennung auf der Seite **Runtimes** in Studio neu |
| Tool funktioniert im Terminal, aber nicht im Hintergrunddienst | Führen Sie in einem Terminal, in dem das Tool funktioniert, `nocobase-runner service install` erneut aus, um `PATH` und Proxy-Variablen neu zu erfassen |
| Aufgabe bleibt in **Backlog** stehen, statt fortzufahren | Klicken Sie auf **Start**, um sie an den Lead-Agenten zu übergeben, und prüfen Sie Vorgängeraufgaben, Projektinitialisierungsstatus sowie Warteschlangengründe |
| Aufgabe bleibt in der Warteschlange, obwohl andere Runner frei sind | Öffnen Sie die Ansicht **Agent queue** unter [Meine Aufgaben](../use/my-tasks.md#agent-queue), um den Wartegrund zu sehen – prüfen Sie, ob der ursprüngliche Runner ausgelastet ist, noch ein anderer Schritt derselben Aufgabe läuft oder überhaupt ein aktiver Runner das benötigte Tool und Modell angemeldet hat. Siehe [Runtime-Tuning](../configure/runtime-tuning.md) |
| Runner ist online, zeigt aber **Paused** | Prüfen Sie, ob neben dem Status Hinweise wie **Low disk**, **Low memory** oder **High CPU** stehen, und folgen Sie den Hinweisen unter [Runtime-Tuning](../configure/runtime-tuning.md). Bei knappem Speicherplatz bereinigen Sie alte Arbeitsverzeichnisse mit `nocobase-runner gc`. Dedizierte Team-Runner sollten mindestens **16 vCPU / 32 GB RAM / 200 GB+ Speicher** haben; lokale Tests starten am besten mit **Parallelität 2 / 8 GB RAM** (siehe [Hardware- und Kapazitätsplanung](../setup/hardware.md)) |
| Kontingent des Coding-Tools erschöpft oder Rate-Limit erreicht | Wird eine Rücksetzzeit gemeldet, wartet die Aufgabe automatisch. Nach drei aufeinanderfolgenden Rate-Limit-Fehlern kann die verantwortliche Person fortfahren, den Agenten wechseln oder die Runtime wechseln; noch nicht gepushter Code bleibt sicher im Arbeitsverzeichnis des ursprünglichen Runners erhalten. Siehe [Fortschritt verfolgen](../use/follow-progress.md) |

## Git-Plattformen und Vorschauen

### GitHub, GitLab und Repository-Berechtigungen

- **Webhook-Fehler in privaten Netzwerken**: Wenn Ihre Git-Plattform keine private Studio-Adresse erreichen kann, deaktivieren Sie Webhooks für diese Verbindung unter **Settings › Integrations › Git**, damit Studio stattdessen im Minutentakt abfragt.
- **Neues Repository fehlt in der Liste**: Prüfen Sie, ob Ihre GitHub App mit Zugriff auf **All repositories** installiert ist oder das neue Repository explizit ausgewählt wurde, und verknüpfen Sie es anschließend in den [Projekteinstellungen](../project/settings.md).
- **Persönliches Git-Konto kann keine PRs pushen**: Hat ein verknüpftes persönliches Konto nur Lesezugriff oder ist die Autorisierung abgelaufen, schlagen Schreibvorgänge direkt fehl, statt still auf die Teamverbindung zurückzufallen. Gewähren Sie Schreibrechte, autorisieren Sie das Konto neu oder entfernen Sie die Verknüpfung, um die Teamverbindung zu nutzen.
- **Git- oder CLI-Anmeldung auf dem Runner-Host wird ignoriert**: Für in Studio verbundene Repositories nutzen Agenten ausschließlich **persönliche Git-Autorisierung → Team-/Organisationsverbindung** und nie die lokale Anmeldung des Runner-Hosts. Lokale Runner-Anmeldedaten gelten nur für nicht verbundene Repositories oder Sitzungen ohne Projekt; siehe [Reihenfolge der Git-Anmeldedaten](../configure/git.md#git-credential-order).

| GitLab-Symptom | Was zu prüfen ist |
| --- | --- |
| Beim Speichern der Verbindung meldet Studio, das Token sehe die Gruppe nicht | Vergleichen Sie den GitLab-Bereitstellungs-Unterpfad und die exakte Schreibweise des vollständigen Gruppenpfads mit der Repository-URL; prüfen Sie besitzende Gruppe, Ablaufdatum und den Scope `api` des Tokens |
| Verbindung wirkt intakt, aber Checkout schlägt mit `HTTP Basic: Access denied` fehl | Klappen Sie die Repository-Liste der Verbindungskarte auf, um zu prüfen, welche Verbindung und Klonmethode das Projekt nutzt; bei aktiver persönlicher Git-Autorisierung prüfen Sie zusätzlich die Berechtigungen dieses persönlichen Kontos auf dem privaten Repository |
| Aufgabe meldet fehlende Plattform-CLI (z. B. `glab: command not found`) | Prüfen Sie die CLI auf dem ausführenden Runner als Systembenutzer des Dienstes und führen Sie `nocobase-runner service install` erneut aus, um den `PATH` des Dienstes zu aktualisieren |
| Prüfung fehlgeschlagen, aber Job-Protokolle lassen sich nicht lesen | Stellen Sie sicher, dass der Fehler aus GitLab CI stammt und Projektpfad, MR-Nummer sowie Konto über Leserechte für Pipelines verfügen. Sie können dies direkt auf dem Runner mit `glab ci get --merge-request <mr-number> -R <repo-path>` und `glab ci trace <job-id> -R <repo-path>` überprüfen |
| Manuelles Verknüpfen einer MR liest die MR nicht oder zeigt keine Prüfungen | Prüfen Sie Repository-Pfad und MR-Nummer und stellen Sie sicher, dass die GitLab-Verbindung von Studio sowohl die MR als auch deren Pipelines lesen darf |

Informationen zu Token-Scopes anderer Plattformen, SSH-Schlüsseltests, Anmeldedaten-Reihenfolge und Schaltern für persönliche Autorisierung finden Sie unter [Git-Plattform-Integrationen](../configure/git.md).

### Prüfungen, PR-Vorschauen und Auslieferung

- **Es erscheinen keine Prüfergebnisse**: Prüfen Sie die konfigurierte Prüfquelle des Repositories – Code-Host-CI, externe CI und Agenten-Selbstprüfungen arbeiten unabhängig und mischen keine Ergebnisse. Siehe [Repository-Prüfungen](../configure/checks.md).
- **Es wird keine PR-Vorschau erstellt**: Vergewissern Sie sich, dass in der Aufgabe **No preview environment** nicht aktiviert ist und der PR nicht das Label `no-preview` trägt; prüfen Sie danach Build-Modus des Repositories, Build-Datensätze für den letzten Commit sowie die Verbindung von CI zu Studio. Siehe [PR-Vorschauen](../configure/pr-previews.md).
- **Bereitstellung schlägt mit `BUILD_TARGET_MISMATCH` fehl**: Das hochgeladene Build-Artefakt passt nicht zu Betriebssystem/Architektur oder Node.js-Version der gehosteten Zielumgebung. Erstellen Sie das Artefakt neu für die in der Fehlermeldung angegebene Zielplattform und Node.js-Version und laden Sie es erneut hoch.
- **PR ist gemergt, die Aufgabe aber nicht abgeschlossen**: Warten Sie den nächsten Webhook oder Abfragezyklus ab und stellen Sie sicher, dass alle mit der Aufgabe verknüpften PRs gemergt sind. Beheben Sie zuvor etwaige Merge-Konflikte, den Draft-Status oder fehlgeschlagene Pflichtprüfungen.
- **Bereitstellung wartet weiterhin auf Freigabe oder die Produktivversion ist veraltet**: Geschützte Umgebungen erfordern die Freigabe durch eine berechtigte Person. Erfassen Sie nach der Bereitstellung in Produktion die Produktivversion auf der Seite **Releases** des Projekts, um den Auslieferungsstatus zu aktualisieren – siehe [Releases-Übersicht](../release/overview.md).
