---
title: Ihr erstes Projekt vorbereiten
metaDescription: Verbinden Sie nach der Studio-Bereitstellung einen Git-Anbieter, richten Sie eine gemeinsame Runtime ein, konfigurieren Sie den Lead-Agenten und initialisieren Sie Ihr erstes Projekt.
---

Nachdem Sie die [Produktivbereitstellung](install.md) abgeschlossen und [Studio mit einem lokalen Agenten betreiben](../admin/local-agent-ops.md) eingerichtet haben, führen Sie diese vier Schritte durch, um einen Git-Anbieter zu verbinden, eine gemeinsame Runtime online zu bringen, den Lead-Agenten zu prüfen und Ihr erstes Projekt zu initialisieren.

![Geschäftsanwendungen verwalten, Aufgabenfortschritt verfolgen und neue Projekte in der Projektliste anlegen](https://static-docs.nocobase.com/v3/studio/projects-list-en-20261225.webp)

## Einrichtung mit Ihrem lokalen Coding-Agenten ausführen (empfohlen)

Ihr lokaler Coding-Agent kann alle vier Schritte über `nb-studio` und SSH steuern – Git verbinden (GitHub, GitLab, Gitea oder Gitee), Ihren gemeinsamen Runner installieren und optimieren, die Einstellungen des Lead-Agenten prüfen sowie das erste Projekt anlegen und überwachen. Sie müssen nur an Autorisierungspunkten eingreifen, etwa beim Bestätigen der GitHub-App-Installation (oder Eingeben eines Tokens) sowie bei der erstmaligen Anmeldung an den Coding-Tools auf dem Runner.

```prompt
Lies https://docs.nocobase.com/de-DE/studio/setup/new-project/ und hilf mir, mein erstes Studio-Projekt vorzubereiten:
1. Prüfe oder erstelle meine Git-Verbindung mit nb-studio (<GitHub / GitLab / Gitea / Gitee, Konto oder URL>) und überprüfe den Repository-Zugriff.
2. Prüfe und verbinde meinen gemeinsamen Runtime-Host <runner-1> per SSH und stelle sicher, dass die benötigten Coding-Tools angemeldet sind und die Runtime online ist.
3. Überprüfe die Einstellungen für First choice und Fallback beim Lead-Agenten.
4. Erstelle mein erstes Projekt <projektname>, verfolge die Aufgabe „Initialize project“ bis zum Abschluss und bestätige die Schalter für Prüfungen und PR-Vorschauen.
```

Die folgenden Abschnitte dokumentieren jeden Schritt in der Oberfläche, sodass Sie ihn auch manuell ausführen oder die Arbeit des Agenten nachvollziehen können.

## Git-Plattform-Integrationen

Für tokenbasierte Anbieter (GitLab, Gitea, Gitee oder GitHub-Token) kann Ihr lokaler Coding-Agent die Verbindung direkt mit `nb-studio git connection create` anlegen und testen. Für die Einrichtung in der Oberfläche öffnen Sie **Settings › Integrations › Git**, klicken auf **Add connection** und wählen **GitHub** (für GitLab, Gitee oder Gitea siehe [Git-Plattform-Integrationen](../configure/git.md)):

1. Wählen Sie **My account** oder die gewünschte **Organization**. Läuft Studio in einem internen Netzwerk oder auf Localhost ohne Erreichbarkeit für öffentliche Webhooks, deaktivieren Sie Webhooks und nutzen Sie die geplante Abfrage.
2. Klicken Sie auf **Create on GitHub**, folgen Sie den Schritten zum Erstellen und Installieren der GitHub App und erteilen Sie unter **Repository access** den Zugriff **All repositories**, damit Studio neue Repositories automatisch anlegen und darauf zugreifen kann.
3. Kehren Sie zu Studio zurück und prüfen Sie, ob die Verbindungskarte **Connected** sowie die Anzahl der erreichbaren Repositories anzeigt.

## Gemeinsame Runtime verbinden

Bereiten Sie einen dedizierten Linux- oder macOS-Host vor (empfohlen: 16 vCPU, 32 GB RAM und 200 GB+ Speicher – siehe [Hardware- und Kapazitätsplanung](hardware.md); unter Windows verwenden Sie WSL). Installieren Sie unter dem Nicht-Root-Benutzer, der den Hintergrunddienst ausführt, **Node.js 24+**, **pnpm 11.11+**, **Git**, die passende Git-Plattform-CLI (z. B. `gh`) sowie mindestens ein Coding-Tool (Claude Code, Codex, OpenCode oder Pi).

Öffnen Sie in Studio **Agent Management › Runtimes**:

1. Klicken Sie auf **Add runtime** und setzen Sie **Scope** auf **Shared**.
2. Wählen Sie die auf diesem Host installierten Coding-Tools aus, starten Sie für die Erstprüfung mit einem konservativen Wert für **Max concurrency** und klicken Sie auf **Generate install command**.
3. Übergeben Sie den generierten Befehl Ihrem [lokalen Coding-Agenten](../admin/local-agent-ops.md#common-operations) zur Ausführung per SSH (oder führen Sie ihn direkt auf dem Host aus) und warten Sie, bis die Runtime **Online** und jedes Tool **Signed in** anzeigt.

> [!TIP] Tools von zwei oder mehr Anbietern auf derselben Runtime installieren
> Installieren Sie die Coding-Tools für Koordination, Implementierung und unabhängiges Cross-Review auf demselben Runner-Host. Wechselt eine Aufgabe zwischen Phasen das Modell, verwendet jeder Schritt denselben Repository-Checkout, dieselben Abhängigkeiten und Build-Artefakte weiter, statt auf einer anderen Maschine von vorn zu starten.

Sobald Ihre gemeinsame Produktiv-Runtime online ist, wenden Sie die Betriebssystem-Einstellungen aus [Runtime-Tuning](../configure/runtime-tuning.md) an. Alle Runtime-Optionen finden Sie unter [Runtimes](../configure/runtimes.md).

## Lead-Agenten konfigurieren

Sobald eine Runtime online geht, werden gängige Kombinationen aus **Coding-Tool · Modell** automatisch registriert. Öffnen Sie **Agent Management › Agents**:

1. Prüfen Sie, ob unter **Where it runs** Ihre neue gemeinsame Runtime aufgeführt ist. Die Standard-Rollenbeschreibungen genügen für den Einstieg.
2. Klicken Sie in der Karte **Lead Agent** oben auf der Seite auf **Settings**, wählen Sie ein leistungsstarkes Modell für Analyse und Planung als **First choice**, ergänzen Sie bei Verfügbarkeit ein **Fallback** und speichern Sie.

![First choice- und Fallback-Modelle für den Lead-Agenten konfigurieren](https://static-docs.nocobase.com/studio-en-coordinator-20261111-normal-2x.webp)

Wie Sie Modellzuständigkeiten und Laufgrenzen anpassen, lesen Sie unter [Agenten-Team konfigurieren](../configure/agents.md).

## Ihr erstes Projekt erstellen

Öffnen Sie **Development › Projects** und klicken Sie auf **New project** (die erstellende Person wird standardmäßig Projektleitung):

1. Geben Sie einen Projektnamen und eine Beschreibung ein (z. B. **Supplier Management**).
2. Wählen Sie unter **Code location** die Option **New repository**, wählen Sie Ihr verbundenes Git-Konto bzw. Ihre Organisation, geben Sie einen noch freien Repository-Namen ein und lassen Sie **Private repository** aktiviert.
3. Wählen Sie **NocoBase app** für die Initialisierung, behalten Sie **Default template** bei und klicken Sie auf **Create**.

![Privates Repository erstellen und mit der Standardvorlage für NocoBase-Apps initialisieren](https://static-docs.nocobase.com/studio-en-new-project-20261111-normal-2x.webp)

Studio legt automatisch die Aufgabe **Initialize project** an. Der Lead-Agent weist einem Ausführungs-Agenten zu, das Grundgerüst der NocoBase-Anwendung zu erstellen, Abhängigkeiten zu installieren und den initialen Commit in den Standard-Branch zu pushen. Das Projekt ist einsatzbereit, wenn:

- die Aufgabe **Initialize project** den Status **Done** hat,
- der Standard-Branch des Repositories den vollständigen Code der NocoBase-Anwendung enthält und
- die Projektübersicht das Banner **Complete project initialization** nicht mehr anzeigt.

![Projektübersicht mit Aufgabenfortschritt und Schnellzugriffen auf Einstellungen](https://static-docs.nocobase.com/studio-en-supplier-overview-20261111-normal-2x.webp)

Wenn Sie stattdessen ein bestehendes Repository einbinden möchten, wählen Sie es beim Erstellen des Projekts aus und lassen die Initialisierung deaktiviert – siehe [Projekteinstellungen](../project/settings.md).

Prüfen Sie nach der Initialisierung zwei unabhängige Schalter unter **Project settings › Repository**:

- **Checks**: Steht standardmäßig auf **Agent self-check**, sodass Aufgaben vor der Auslieferung auch ohne externe CI geprüft werden. Nutzen Sie bereits GitHub Actions oder ein anderes CI-System, wechseln Sie auf externe CI – siehe [Repository-Prüfungen](../configure/checks.md).
- **Preview environment**: Belassen Sie **Agent build**, wenn Prüfende die Oberfläche vor dem Merge testen sollen, oder wählen Sie **Do not build** für Repositories ohne Vorschaubedarf – siehe [PR-Vorschauen](../configure/pr-previews.md).

Nach abgeschlossener Initialisierung starten Sie die Umsetzung Ihrer Anforderungen über [Meine Sitzungen](../join/runner-agent.md) oder [Anforderung erstellen](../use/raise-a-request.md). Sobald Sie Teammitglieder einladen möchten, fahren Sie mit [Mitglieder und Rollen](../admin/members-and-roles.md) fort.
