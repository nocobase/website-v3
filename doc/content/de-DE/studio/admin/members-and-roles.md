---
title: Mitglieder und Rollen
metaDescription: Laden Sie Studio-Mitglieder ein und verwalten Sie deren Konten, prüfen Sie die Berechtigungsmatrix der integrierten Rollen, konfigurieren Sie benutzerdefinierte Rollen und verstehen Sie die Berechtigungsgrenzen von Agenten.
---

Die rollenbasierte Zugriffskontrolle von Studio ermöglicht Teams eine einheitliche Verwaltung von Onboarding, Kontostatus und Betriebsgrenzen – und steuert präzise, worauf jedes Mitglied und jeder Agent in Projekten, Aufgaben, Runtimes, der Wissensdatenbank und den Systemeinstellungen zugreifen darf. Die Verwaltung von Mitgliedern und Rollen befindet sich unter **Settings › Members & permissions**. Workspace-weite Standardwerte wie das Präfix für Aufgabenschlüssel, die Standardrolle für neue Mitglieder und gemeinsame Labels finden Sie unter [Workspace-Einstellungen](workspace.md).

![Mitgliederkonten, Rollen und Status einsehen](https://static-docs.nocobase.com/studio-en-members-20261111-normal-2x.webp)

## Mitglieder einladen

Administratoren und Owner können neue Mitglieder unter **Settings › Members & permissions › Members** einladen. Damit Einladungs-E-Mails automatisch versendet werden, konfigurieren Sie zuerst Ihre öffentliche Basis-URL und einen Mail-Anbieter in `config.yml`; siehe [Benachrichtigungen](notifications.md#invitation-email).

1. Öffnen Sie **Settings › Members & permissions › Members** und klicken Sie auf **Invite members**.
2. Geben Sie eine oder mehrere E-Mail-Adressen getrennt durch Zeilenumbrüche, Kommas oder Leerzeichen ein (bis zu 50 Adressen pro Durchgang).
3. Wählen Sie die Projekte aus, denen die eingeladenen Personen als Projektmitglieder hinzugefügt werden sollen, und klicken Sie auf **Send invitations**.

![E-Mail-Adressen von Mitgliedern eingeben und Projekte für den Beitritt auswählen](https://static-docs.nocobase.com/studio-en-invite-20261111-normal-2x.webp)

Ist kein Mail-Dienst konfiguriert oder schlägt der E-Mail-Versand fehl, zeigt Studio **Email not sent** an. Klicken Sie auf **Copy invitation link**, um den Link direkt weiterzugeben. Einladungslinks bleiben 7 Tage gültig. Sobald eine eingeladene Person den Link öffnet und Namen sowie Passwort festlegt, tritt sie automatisch mit der unter [Workspace-Einstellungen](workspace.md) festgelegten Standardrolle bei.

<span id="personal-settings"></span>

## Einladung annehmen und persönliche Einstellungen

Beim Öffnen eines Einladungslinks bestätigt das neue Mitglied die eingeladene E-Mail-Adresse, gibt seinen Namen an und legt ein Passwort (mindestens 8 Zeichen) für die Anmeldung fest. Besteht für diese E-Mail-Adresse bereits ein Konto, melden Sie sich zuerst am bestehenden Konto an, bevor Sie den Einladungslink öffnen.

Nach der Anmeldung klicken Sie rechts oben auf Ihren Avatar und öffnen **Account settings**, um sieben persönliche Bereiche zu konfigurieren:

| Bereich | Konfigurationsmöglichkeiten |
| --- | --- |
| Profile | Anzeigename und Benutzername aktualisieren. Zum Ändern Ihrer verknüpften E-Mail-Adresse wenden Sie sich an einen Workspace-Owner |
| Account & security | Anmeldepasswort ändern. Beim Speichern werden automatisch alle anderen aktiven Gerätesitzungen abgemeldet |
| Preferences | Oberflächensprache, Farbschema und Anzeigedichte umstellen; wird sitzungsübergreifend synchronisiert |
| Notifications | Hinweistöne, Desktop-Benachrichtigungen und Geräte-Push-Benachrichtigungen ein- oder ausschalten (Push erfordert HTTPS; auf dem iPhone fügen Sie Studio zuerst über Safari zum Home-Bildschirm hinzu – siehe [Benachrichtigungen](notifications.md)) |
| Agent | **Runner preference** (**Auto**, **Prefer shared runtimes** oder **Prefer personal runtimes**) und **Commit attribution** festlegen (folgt standardmäßig den Projekteinstellungen; optional lässt sich der Agent als Co-Autor ausweisen) |
| API keys | [Persönliche Schlüssel](api-keys.md) erstellen, um Studio-APIs unter Ihrer eigenen Identität aufzurufen |
| Git | Ein persönliches Git-Konto verbinden (über OAuth, Gerätecode oder persönliches Zugriffstoken, abhängig von den Einstellungen unter [Git-Plattform-Integrationen](../configure/git.md)), damit Branch-Pushes, PRs und Merges Ihrem persönlichen Konto zugeordnet werden |

![Oberflächensprache und Anzeigeeinstellungen konfigurieren](https://static-docs.nocobase.com/studio-en-preferences-20261111-normal-2x.webp)

![Persönliche Git-Einstellungen und Verbindungsanforderungen](https://static-docs.nocobase.com/studio-en-personal-git-20261111-normal-2x.webp)

Die persönliche Git-Autorisierung ist optional. Bei in Studio verbundenen Repositories verwenden Agenten in Aufgaben und **Meine Sitzungen** die Reihenfolge **persönliche Git-Autorisierung → Team-/Organisationsverbindung** und greifen nicht auf lokale Anmeldedaten des Runners zurück (siehe [Reihenfolge der Git-Anmeldedaten](../configure/git.md#git-credential-order)). Nach dem Onboarding können Mitglieder direkt in [Meine Sitzungen](../join/runner-agent.md) oder [Eine Anforderung einreichen](../use/raise-a-request.md) mitarbeiten.

## Kontoverwaltung

Die Mitgliederliste unterstützt die Suche nach Name, Benutzername oder E-Mail-Adresse sowie die Filterung zwischen aktiven und deaktivierten Konten.

| Kontoaktion | Standardmäßig berechtigte Rollen |
| --- | --- |
| Mitgliederliste und Rollen einsehen | Member, Admin, Owner, System Admin |
| Mitglieder einladen, Rollen zuweisen, Rollen definieren | Admin, Owner, System Admin |
| Profile anderer Konten bearbeiten, Konten deaktivieren/aktivieren, Passwörter anderer zurücksetzen | Owner, System Admin |
| Rolle **Owner** vergeben oder entziehen | Owner, System Admin |

- **Deaktivieren und aktivieren**: Das Deaktivieren eines Kontos blockiert sofort jede Anmeldung, beendet aktive Sitzungen und macht alle persönlichen [API-Schlüssel](api-keys.md) des Mitglieds ungültig; historische Aufgaben, Kommentare und Commits bleiben vollständig erhalten. Durch erneutes Aktivieren stellen Sie den Zugriff jederzeit wieder her.
- **Passwörter ändern und zurücksetzen**: Mitglieder ändern ihr eigenes Passwort unter **Account settings › Account & security**. Owner und System Admins können das Passwort anderer Mitglieder über die Mitgliederliste zurücksetzen.
- **Schutz hochprivilegierter Konten**: Studio verhindert das Entfernen des letzten Owners. Nur ein System Admin darf ein System-Admin-Konto bearbeiten, und nur ein Owner oder System Admin darf ein Owner-Konto ändern.

## Integrierte Rollen und Berechtigungsmatrix

Studio bringt vier integrierte Rollen mit, die von der täglichen Zusammenarbeit bis zur instanzweiten Administration reichen:

| Rolle | Verantwortungsbereich |
| --- | --- |
| Member | Aufgaben in zugänglichen Projekten einreichen, verfolgen und abnehmen, selbst geleitete Projekte verwalten sowie persönliche Runtimes verbinden und warten |
| Admin | Workspace-Einstellungen, gemeinsame Runtimes, Agenten, Git-Verbindungen, Organisationsschlüssel, Diagnoseprotokolle, Mitgliedereinladungen und Rollen verwalten |
| Owner | Alle Admin-Rechte zuzüglich Bearbeiten von Mitgliederprofilen, Deaktivieren/Aktivieren von Konten, Zurücksetzen fremder Passwörter sowie Vergeben/Entziehen der Rolle **Owner** |
| System Admin | Initiales Administratorkonto mit vollen Instanzrechten; Rolle und Kontostatus sind systemgeschützt und in der regulären Rollenliste nicht änderbar |

Die folgende Tabelle fasst die Standardberechtigungen der integrierten Rollen für gängige Fach- und Systemvorgänge zusammen:

| Funktionsbereich | Member | Admin | Owner | System Admin |
| --- | --- | --- | --- | --- |
| Aufgaben einsehen und bearbeiten | Zugängliche Projekte und zugehörige Aufgaben | Alle | Alle | Alle |
| Projekteinstellungen und Projektwissen | Selbst geleitete Projekte | Alle | Alle | Alle |
| Projekte und Aufgaben löschen | Nicht erlaubt | Erlaubt | Erlaubt | Erlaubt |
| Systemwissen verwalten | Nur bei Freigabe | Alle | Alle | Alle |
| Runtimes | Persönliche Runtimes verbinden und warten | Gemeinsame Runtimes verwalten | Gemeinsame Runtimes verwalten | Alle |
| Agenten- und Skill-Konfiguration | Aktivierte Funktionen nutzen | Verwalten | Verwalten | Verwalten |
| Git-Verbindungen und Organisationsschlüssel | Nicht erlaubt | Verwalten | Verwalten | Verwalten |
| Persönliche API-Schlüssel | Über Rollenschalter gesteuert | Erlaubt | Erlaubt | Erlaubt |
| Export von Diagnoseprotokollen | Nicht erlaubt | Erlaubt | Erlaubt | Erlaubt |
| Mitglieder einladen und Rollen verwalten | Nicht erlaubt | Erlaubt | Erlaubt | Erlaubt |
| Andere Profile bearbeiten, Konten deaktivieren, fremde Passwörter zurücksetzen | Nicht erlaubt | Nicht erlaubt | Erlaubt | Erlaubt |
| Rolle **Owner** vergeben oder entziehen | Nicht erlaubt | Nicht erlaubt | Erlaubt | Erlaubt |

Selbst wenn ein reguläres Mitglied (Member) über Berechtigungen für Aufgabenaktionen verfügt, bleibt der Zugriff stets durch die **Projektsichtbarkeit** begrenzt – es sieht ausschließlich öffentliche Projekte sowie Projekte, denen es angehört.

## Benutzerdefinierte Rollen

Für eine feinere Zugriffskontrolle öffnen Sie **Settings › Members & permissions › Roles**, erstellen eine neue Rolle oder duplizieren eine integrierte Rolle als Ausgangspunkt und passen Berechtigungen in drei Dimensionen an: **Pages**, **Settings** und **Business actions**.

![Teamrollen einsehen und pflegen](https://static-docs.nocobase.com/studio-en-roles-20261111-normal-2x.webp)

- **Geltungsbereiche für Fachaktionen**: Bieten typischerweise **None**, **Related** und **All**. Die genaue Bedeutung von **Related** hängt von der jeweiligen Aktion ab und wird direkt im Berechtigungseditor erläutert (z. B. nur Projekte, in denen das Mitglied Projektleiter ist).
- **Seiten- und Einstellungsrechte sinnvoll kombinieren**: Seitenberechtigungen steuern die Sichtbarkeit von Navigationseinträgen, während Fach- und Einstellungsberechtigungen den eigentlichen Lese- bzw. Schreibzugriff regeln. Soll ein Mitglied beispielsweise die Seiten Agents, Runtimes, Skills oder Usage nutzen, gewähren Sie zuerst den Seitenzugriff und erteilen anschließend nach Bedarf Lese- oder Verwaltungsrechte für einzelne Einstellungen (wie Modellpreise).
- **Voraussetzungen zum Löschen einer Rolle**: Weisen Sie vor dem Löschen alle Mitglieder mit dieser Rolle einer anderen Rolle zu und stellen Sie sicher, dass sie nicht als **Default role for new members** ausgewählt ist.
- **Rollenverwaltungsrechte absichern**: Wer Rollen definieren oder zuweisen darf, kann sich selbst oder anderen erweiterte Rechte einräumen. Beschränken Sie diese Berechtigungen auf Administratoren, die für Zugriffs-Governance verantwortlich sind.

<span id="agent-permission-boundaries"></span>

## Berechtigungsgrenzen von Agenten

Führt ein Agent eine Aufgabe oder Sitzung aus, unterliegt er stets gleichzeitig **den aktuellen Berechtigungen der auslösenden Person** und **der Positivliste der für Agenten zulässigen Aktionen** (Aufgaben handeln in der Regel im Namen des Aufgabenverantwortlichen, Sitzungen im Namen des Mitglieds, das sie gestartet hat). Agenten können niemals über die Rechte der auslösenden Person hinausgehen oder rein menschliche Hochrisiko- oder Freigabeaktionen ausführen:

| Fähigkeit | Lead-Agent | Ausführungs-Agent | Details |
| --- | --- | --- | --- |
| Übergänge des Aufgabenstatus | Nur zwischen **In progress**, **Blocked** und **In review** | Kann den Aufgabenstatus nicht ändern | Backlog-Aufgaben erfordern, dass ein Mensch auf **Start** klickt; die Abnahme erfordert die Bestätigung des Verantwortlichen oder das Zusammenführen aller verknüpften PRs |
| Branches, Pushes und PRs | Koordiniert und delegiert | Kann Branches committen, Code pushen und PRs öffnen | Kann weder Aufgaben abnehmen noch PRs im Namen eines Menschen zusammenführen |
| Veröffentlichen von PR-Vorschauen | Koordiniert und delegiert | Abhängig von der Repository-Konfiguration | Wird durch Ausführungs-Agenten veröffentlicht, wenn das Repository **Agent build** nutzt; siehe [PR-Vorschauen](../configure/pr-previews.md) |
| Aktionen in der Wissensdatenbank | Lesen, bearbeiten und verwalten im Rahmen der Rechte der auslösenden Person | Lesen, bearbeiten und verwalten im Rahmen der Rechte der auslösenden Person | Kann Wissenseinträge nicht im Namen eines Menschen archivieren; kann das Archivieren von Anhängen per `nb-studio kb offer` vorschlagen – siehe [Wissensdatenbank](../project/knowledge-base.md) |
| Projektspeicher (Project Memory) | Liest als Kontext | Aktualisiert im Rahmen von Aufgaben-PRs | Entwickelt sich kontinuierlich über PR-Reviews und Merges weiter; siehe [Projektspeicher](../project/project-memory.md) |
| Mitglieder, Rollen, API-Schlüssel und Diagnoseprotokolle | Nicht erlaubt | Nicht erlaubt | Ausschließlich autorisierten menschlichen Konten über die Weboberfläche oder eine persönliche CLI-Sitzung vorbehalten |

> [!TIP] Dieselben Grenzen gelten für lokale Coding-Agenten
> Ein über `nb-studio` mit Studio verbundener lokaler Coding-Agent handelt unter Ihrer persönlichen Kontoidentität und Ihren Berechtigungen. Er kann weder auf nicht freigegebene Projekte zugreifen noch Aktionen jenseits Ihrer Rolle ausführen. Siehe [In einem lokalen Coding-Agenten nutzen](../join/local-agent.md).
