---
title: Mitglieder, Rollen und API-Schlüssel
description: Laden Sie Mitglieder in Projekte ein, legen Sie mit Rollen fest, was sie tun können, erstellen Sie eigene Rollen und verwalten Sie persönliche und Organisationsschlüssel.
---

Mitglieder erhalten ihre Berechtigungen über Rollen. Diese bestimmen, welche Projekte sie sehen und was sie tun können. Für den Chat-Agenten und API-Schlüssel gelten dieselben Berechtigungen.

## Mitglieder einladen

Klicken Sie unter **Einstellungen › Mitglieder & Rollen** auf **Mitglied einladen**, geben Sie bis zu 50 E-Mail-Adressen auf einmal ein, getrennt durch Zeilenumbrüche, Kommas oder Leerzeichen, und wählen Sie die Projekte. Ein Einladungslink gilt 7 Tage. Ist der E-Mail-Versand nicht eingerichtet, kopieren Sie den Link und senden ihn selbst.

![Die Mitgliederseite mit den Rollen und Projekten der Mitglieder](https://static-docs.nocobase.com/v3/apps/reach/en/members.webp)

Wer die Einladung annimmt, tritt mit der Rolle **Mitglied** bei. Danach können Sie Rollen und Projekte ändern, das Passwort zurücksetzen oder die Person entfernen. Noch nicht angenommene Einladungen finden Sie im Tab **Ausstehende Einladungen**.

<span id="roles-and-what-they-can-do"></span>
## Rollen und ihre Möglichkeiten

Es gibt drei integrierte Rollen:

| Rolle | Projekte | Möglichkeiten |
| --- | --- | --- |
| **Systemadministrator** | Alle | Alles, einschließlich der Systemeinstellungen |
| **Fachadministrator** | Alle | Alle Fachfunktionen von NocoReach und deren Verwaltung |
| **Mitglied** | Eigene Projekte | Daten ansehen, Recherchen und Analysen ausführen, Aufgaben erstellen und bearbeiten, Datenquellen nutzen und konfigurieren |

Eine Person kann mehrere Rollen haben; ihre Berechtigungen summieren sich.

<span id="custom-roles"></span>
## Eigene Rollen

Erstellen Sie im Tab **Rollen** eine Rolle, wählen Sie die Projekte, für die sie gilt, und haken Sie an, was sie erlaubt:

- **Projektarbeit**: Daten ansehen, Recherchen und Analysen ausführen, Aufgaben erstellen und bearbeiten sowie Projekteinstellungen ändern;
- **Datenquellen**: für jede Datenquelle getrennt, ob sie genutzt und ob sie konfiguriert werden darf;
- **Verwaltung**: Projekte erstellen sowie Mitglieder und Rollen, Organisationsschlüssel, Skills, KI-Team, Netzwerk und mehr verwalten.

![Das Formular für eine neue Rolle mit Projektbereich und Möglichkeiten](https://static-docs.nocobase.com/v3/apps/reach/en/role-form.webp)

Geben Sie zum Beispiel externen Beratern eine Rolle, die nur Daten ansehen darf, oder der Content-Redaktion eine, die Aufgaben bearbeiten, aber keine Datenquellen ändern darf. Eine Rolle, die Mitgliedern noch zugewiesen ist, kann nicht gelöscht werden.

<span id="personal-and-organization-keys"></span>
## Persönliche und Organisationsschlüssel

Andere Systeme und Coding-Agenten greifen mit einem API-Schlüssel auf NocoReach zu, der im Anfrage-Header `x-api-key` übermittelt wird. Erstellen Sie ihn unter **Einstellungen › API-Schlüssel**:

- **Persönliche Schlüssel**: stehen für Sie und haben nie mehr Berechtigungen als Ihre Rollen;
- **Organisationsschlüssel**: stehen für das Team und eignen sich für Automatisierungen. Sie bleiben gültig, auch wenn die Person, die sie erstellt hat, ausscheidet, und werden von Administratoren mit entsprechender Berechtigung verwaltet.

![Das Formular für einen neuen API-Schlüssel mit Projektbereich, Berechtigung und Ablauf](https://static-docs.nocobase.com/v3/apps/reach/en/api-key.webp)

Beim Erstellen wählen Sie Projektbereich, Berechtigung (lesen, lesen und schreiben oder Fachadministration) und Gültigkeit: 1–365 Tage, standardmäßig 90. Der Schlüssel wird nur einmal angezeigt; speichern Sie ihn sofort. Wenn Sie einen Schlüssel erneuern, wird der alte sofort ungültig.
