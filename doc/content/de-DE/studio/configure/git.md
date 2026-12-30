---
title: Git-Plattform-Integrationen
metaDescription: Verbinden Sie GitHub, GitLab, Gitee und Gitea mit Studio und konfigurieren Sie Repository-Zugriff, Webhooks, SSH-Schlüssel, die Git-Anmeldedaten-Reihenfolge sowie die Autorisierung persönlicher Konten.
---

Durch die Anbindung einer Git-Plattform kann Studio automatisch Repositories anlegen und klonen, Entwicklungs-Branches pushen, Pull oder Merge Requests öffnen und CI-Prüfergebnisse synchronisieren. Teamverbindungen werden unter **Settings › Integrations › Git** in den zwei Tabs **Connections** und **SSH keys** verwaltet.

![Git-Plattformverbindungen des Teams verwalten](https://static-docs.nocobase.com/studio-en-git-20261111-normal-2x.webp)

## Unterstützte Plattformen

Studio unterstützt vier Git-Plattformen. Authentifizierungsmethode, Transportprotokoll und erforderliche Runner-CLI im Überblick:

| Plattform | Unterstützte Instanzen | Team-Verbindungsmethode | Transport | Runner-CLI |
| --- | --- | --- | --- | --- |
| GitHub | github.com, GitHub Enterprise Server | GitHub App | HTTPS | `gh` |
| GitLab | gitlab.com, selbst gehostetes GitLab 14.1+ | Gruppen-Zugriffstoken oder persönliches Zugriffstoken | HTTPS / SSH | `glab` |
| Gitee | gitee.com | Persönliches Zugriffstoken | HTTPS / SSH | `gitee` |
| Gitea | Selbst gehostetes Gitea | Persönliches Zugriffstoken (optional OAuth2) | HTTPS / SSH | `gt` |

Verwendet Ihre selbst gehostete Instanz von GitHub Enterprise Server oder GitLab einen vom Standard abweichenden REST-API-Pfad, überschreiben Sie diesen pro Hostname unter `studio.git.apiBaseUrls` in `config.yml`. Siehe [Konfigurationsreferenz](../reference/config.md). Hinweise zur Installation und Prüfung von Coding-Tools und Plattform-CLIs auf Runnern finden Sie unter [Runtimes](runtimes.md).

Öffnen Sie nach dem Speichern einer Verbindung **Settings › Repository** in Ihrem Projekt und wählen Sie ein Repository zur Verknüpfung aus. Zur Anbindung einer bestehenden Codebasis siehe [Projekteinstellungen](../project/settings.md). Teilen sich mehrere Gruppen denselben Git-Server, klappen Sie auf jeder Verbindungskarte die Repository-Liste aus, um zu prüfen, welche Verbindung ein Projekt verwendet.

## GitHub verbinden

GitHub und GitHub Enterprise Server werden über eine GitHub App angebunden. Sie können diese in einem geführten Ablauf erstellen oder die Zugangsdaten einer bestehenden App manuell eintragen.

1. Öffnen Sie **Settings › Integrations › Git**, klicken Sie auf **Add connection** und wählen Sie **GitHub**.
2. Wählen Sie den App-Eigentümer: **My account** oder **Organization** (geben Sie bei einer Organisation deren Login-Namen aus `github.com/<login>` an).
3. Entscheiden Sie je nach Netzwerkerreichbarkeit über Webhooks: Aktivieren Sie sie, wenn GitHub Studio direkt über HTTPS erreichen kann; deaktivieren Sie sie für lokale Tests oder private Netze, sodass Studio stattdessen im Minutentakt abfragt.
4. Klicken Sie auf **Create on GitHub**, benennen Sie die App auf GitHub und bestätigen Sie die Erstellung.
5. Installieren Sie die App im Zielkonto bzw. in der Organisation, wählen Sie den Repository-Zugriff und kehren Sie zu Studio zurück.

![GitHub-Organisation verbinden und Webhooks nach Bedarf aktivieren](https://static-docs.nocobase.com/studio-en-github-connection-20261111-normal-2x.webp)

| Repository-Zugriff | Wann geeignet |
| --- | --- |
| All repositories | Studio soll automatisch neue Repositories erstellen und künftige Repositories direkt abdecken |
| Only select repositories | Sie möchten nur ausgewählte bestehende Repositories anbinden |

Wenn Sie bereits eine GitHub App besitzen, klicken Sie auf **Already have a GitHub App? Enter manually** und tragen deren Zugangsdaten ein. Um weitere Konten oder Organisationen anzubinden, die dieselbe App installieren, nutzen Sie **Add installation**. Erscheint ein neu angelegtes Repository nicht in Studio, prüfen Sie Installationsziel und Repository-Zugriffsumfang der App.

## GitLab, Gitee und Gitea verbinden

### GitLab

Empfohlen wird ein Gruppen-Zugriffstoken (erfordert die Rolle **Owner** in der Gruppe; auf GitLab.com setzen Gruppentokens Premium oder Ultimate voraus). Ab GitLab 14.1 können Sie alternativ das persönliche Zugriffstoken eines Gruppenmitglieds mit Zugriff auf die Ziel-Repositories nutzen.

1. Öffnen Sie in der Zielgruppe von GitLab **Settings › Access tokens**, erstellen Sie ein neues Token und wählen Sie den Scope `api`.
2. Wählen Sie die passende Rolle: **Developer** erlaubt das Pushen von Branches, Öffnen von Merge Requests und Auslesen von Pipelines; **Maintainer** ist erforderlich, wenn Studio Repository-Webhooks automatisch anlegen soll.
3. Legen Sie in Studio eine GitLab-Verbindung mit Host-URL, Gruppenpfad und Token an.

Am Beispiel von `https://git.example.com/gitlab/inventory-team/warehouse.git`:

| Studio-Feld | Beispielwert |
| --- | --- |
| Host | `https://git.example.com/gitlab` (behält einen etwaigen GitLab-Unterpfad bei) |
| Group | `inventory-team`, der URL-Pfad der Gruppe; bei Untergruppen der vollständige Pfad wie `inventory-team/apps` |
| Connection name | Eine eindeutige Bezeichnung für Ihr Team, z. B. `Inventory team` |

![GitLab-Host-URL und vollständigen Gruppenpfad eingeben](https://static-docs.nocobase.com/studio-en-gitlab-20261119-49dfcbb2d9.webp)

Prüfen Sie nach dem Speichern Gruppennamen und Ablaufdatum des Tokens auf der Verbindungskarte und verknüpfen Sie das Repository anschließend in den Projekteinstellungen.

### Gitee

Erstellen Sie auf `gitee.com` mit einem Konto, das Zugriff auf die Ziel-Repositories hat, ein persönliches Zugriffstoken mit den Scopes `user_info`, `projects`, `pull_requests` und `hook` und richten Sie anschließend eine Gitee-Verbindung in Studio ein. Derzeit wird ausschließlich `gitee.com` unterstützt; Pull Requests werden per Squash Merge zusammengeführt.

### Gitea

Geben Sie beim Anlegen einer Gitea-Verbindung in Studio die Instanz-URL (inklusive eines etwaigen Unterpfads, ohne `/api/v1`) sowie das persönliche Zugriffstoken eines dedizierten Kontos ein.

- Das Token muss die Scopes `write:user`, `write:organization`, `write:repository` und `write:issue` enthalten.
- Das Konto benötigt Zugriff auf die Ziel-Repositories; für die automatische Webhook-Erstellung sind zusätzlich Repository-Administratorrechte erforderlich.
- Auf den Ziel-Repositories muss Squash Merge aktiviert sein.

Sollen Mitglieder ihre Gitea-Konten per Browser-OAuth2 autorisieren können, legen Sie in Gitea eine OAuth2-Anwendung an und hinterlegen Sie die in Studio angezeigte Callback-URL sowie Client ID und Client Secret.

## Webhook-Konfiguration

Kann Ihre Git-Plattform Studio über HTTPS erreichen, aktivieren Sie Webhooks, um Echtzeit-Updates für Pull/Merge Requests, Tag-Pushes und CI-Prüfergebnisse zu erhalten. Läuft Studio in einem privaten Netzwerk oder auf einem lokalen Rechner ohne Rückkanal von der Git-Plattform, deaktivieren Sie Webhooks für diese Verbindung, sodass Studio Änderungen minütlich abruft.

Jede Verbindungskarte zeigt Verbindungsstatus, Anzahl erreichbarer Repositories und Webhook-Status. Rotieren Sie Plattform-Zugriffstokens rechtzeitig vor Ablauf, um Unterbrechungen bei Pipeline-Synchronisierung, Versionserkennung oder Aufgaben-Checkouts zu vermeiden.

## Verwaltung von SSH-Schlüsseln

Bei GitLab-, Gitee- und Gitea-Verbindungen lässt sich die Klonmethode auf **SSH** umstellen, sodass Runner Code über SSH abrufen und pushen. Pull/Merge Requests und CI-Prüfstatus nutzen weiterhin die Plattform-API-Zugangsdaten.

1. Erstellen oder bearbeiten Sie eine Verbindung unter **Settings › Integrations › Git** und stellen Sie die Klonmethode auf **SSH**.
2. Wählen Sie einen vorhandenen Schlüssel oder wechseln Sie zum Tab **SSH keys**, klicken auf **New key** und vergeben einen Namen.
3. Kopieren Sie den erzeugten öffentlichen Schlüssel und hinterlegen Sie ihn bei einem Bot-Konto auf der Git-Plattform mit Lese- und Schreibzugriff auf die Ziel-Repositories.
4. Beim Speichern einer neuen Verbindung wird automatisch ein SSH-Test ausgeführt. Klicken Sie beim Bearbeiten einer bestehenden Verbindung auf **Test SSH connection**, warten Sie das erfolgreiche Ergebnis ab und speichern Sie. Verknüpfte Projekte behalten ihre Repository-Zuordnungen.

![Gemeinsamen Schlüssel im Tab SSH keys der Git-Einstellungen erstellen](https://static-docs.nocobase.com/studio-en-ssh-20261126-1bb7b5be4e.webp)

Zeigt eine Verbindungskarte **SSH test pending**, prüfen Sie die Repository-Berechtigungen des Kontos mit dem öffentlichen Schlüssel sowie die SSH-URL des Repositorys und klicken Sie erneut auf **Test SSH connection**.

<span id="git-credential-order"></span>

## Reihenfolge der Git-Anmeldedaten

Wenn ein Agent in einer Aufgabe oder in **Meine Sitzungen** Git-Befehle ausführt (oder Plattform-CLIs wie `gh`, `glab`, `gt` oder `gitee` aufruft), wählt Studio die Anmeldedaten in dieser Reihenfolge aus:

| Szenario | Reihenfolge | Details |
| --- | --- | --- |
| In Studio verbundene Repositories (Aufgaben oder Sitzungen mit ausgewähltem Projekt) | **1. Persönliche Git-Autorisierung → 2. Team-/Organisations-Git-Verbindung** | Verwendet zuerst die persönliche Autorisierung des Aufgabeninhabers bzw. Sitzungsstarters unter **Account settings › Git** und fällt ohne Verknüpfung auf die Teamverbindung unter **Settings › Integrations › Git** zurück. Die lokale Git-Anmeldung auf dem Runner-Host wird nie verwendet. |
| Nicht in Studio verbundene Repositories (Sitzungen ohne Projekt oder externe Repositories ohne Verbindung) | **Vorhandene Git-Anmeldedaten auf dem Runner-Host** | Studio injiziert hierfür keine Anmeldedaten; Git und Plattform-CLIs nutzen direkt die auf dem Runner-Host konfigurierten Anmeldedaten. |

Bei in Studio verbundenen Repositories schlägt ein Schreibvorgang direkt mit einer Fehlermeldung fehl, wenn eine verknüpfte persönliche Git-Autorisierung abgelaufen oder widerrufen ist oder keine Schreibrechte auf das Repository hat – es erfolgt weder ein stilles Zurückfallen auf die Teamverbindung noch auf lokale Runner-Anmeldedaten.

## Autorisierung persönlicher Konten

Hat ein Mitglied in seinen Kontoeinstellungen kein persönliches Git-Konto verknüpft, pushen von ihm gestartete Agentenaufgaben Code und öffnen PRs/MRs standardmäßig über die Identität der Teamverbindung.

Um Mitgliedern Commits sowie PRs/MRs unter ihrem eigenen Git-Konto zu ermöglichen, aktivieren Sie die persönliche Autorisierung an der jeweiligen Teamverbindung:

- **Allow personal tokens**: Ist diese Option aktiv, können Mitglieder unter **Account settings › Git** ein persönliches Zugriffstoken hinterlegen, sodass Studio im Namen dieses Mitglieds auf Repositories zugreift. Ist sie deaktiviert, werden persönliche Tokens abgewiesen.
- **OAuth- / Gerätecode-Autorisierung**: Sobald in einer GitHub App Client ID und Client Secret (oder Device Flow) bzw. in einer Gitea-Verbindung eine OAuth2-Anwendung konfiguriert sind, autorisieren Mitglieder ihre persönlichen Konten per Browser-Anmeldung oder Gerätebestätigungscode.

Verknüpfte persönliche Konten benötigen weiterhin Schreibzugriff auf das Ziel-Repository. Konten mit reinem Lesezugriff können weder Branches pushen noch PRs oder MRs erstellen.
