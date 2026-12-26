---
title: Workspace-Einstellungen
metaDescription: Konfigurieren Sie das Standardpräfix für Aufgabenschlüssel, die Standardrolle für neue Mitglieder und gemeinsame Workspace-Labels für alle Projekte in Studio.
---

Unter **Settings › Workspace** verwalten Administratoren und Owner Workspace-weite Standardwerte – darunter das Standardpräfix für Aufgabenschlüssel, die Rolle für neu eingeladene Mitglieder sowie gemeinsame Aufgaben-Labels über alle Projekte hinweg. Informationen zu Mitgliederkonten und Berechtigungsrichtlinien finden Sie unter [Mitglieder und Rollen](members-and-roles.md).

## Allgemeine Einstellungen

Öffnen Sie **Settings › Workspace › General**, um globale Standardwerte für Ihr Team festzulegen:

![Standardpräfix für Aufgabenschlüssel und Rolle für neue Mitglieder unter Settings › Workspace › General konfigurieren](https://static-docs.nocobase.com/v3/studio/workspace-general-en-20261225.webp)

| Einstellung | Beschreibung |
| --- | --- |
| Task key prefix | Das Standardpräfix für neu erstellte Projekte (zum Beispiel erzeugt `NB` die Schlüssel `NB-1`, `NB-2` usw.). Einzelne Projekte können dieses Präfix unter [Projekteinstellungen](../project/settings.md) überschreiben. Eine Änderung des globalen Präfixes benennt bestehende Aufgaben nicht um |
| Default role for new members | Die Rolle, die automatisch zugewiesen wird, wenn ein eingeladenes Mitglied seine Einladung annimmt und dem Workspace erstmals beitritt (Standard: **Member**). Die Zuweisung erfolgt einmalig beim Beitritt und lässt sich später unter [Mitglieder und Rollen](members-and-roles.md) ändern oder entziehen |

> [!NOTE] Löschen einer als Standard festgelegten Rolle
> Ist eine benutzerdefinierte Rolle aktuell als **Default role for new members** ausgewählt, wählen Sie auf dieser Seite zuerst eine andere Standardrolle, bevor Sie die Rolle aus der Rollenliste löschen.

## Globale Labels

Unter **Settings › Workspace › Labels** erstellen und pflegen Sie gemeinsame Labels, die in jedem Projekt zur Kategorisierung von Aufgaben, zum Filtern von Ansichten und zur Auswertung von Lieferkennzahlen zur Verfügung stehen.

![Gemeinsame Labels unter Settings › Workspace › Labels erstellen und verwalten](https://static-docs.nocobase.com/v3/studio/workspace-labels-en-20261225.webp)

- **Nach klaren Dimensionen strukturieren**: Definieren Sie einen übersichtlichen Satz an Labels nach Geschäftsbereich, Modul, Dringlichkeit oder Änderungsart mit eindeutig unterscheidbaren Farben, damit Teammitglieder in [Meine Aufgaben](../use/my-tasks.md) und unter **Development › Tasks** schnell filtern können.
- **Automatische Synchronisierung bei Änderungen**: Das Umbenennen oder Umfärben eines Labels aktualisiert sofort alle damit versehenen Aufgaben. Beim Löschen wird ausschließlich das Label selbst entfernt – Aufgaben bleiben unberührt.
- **Verwaltung über die CLI**: Über `nb-studio` angemeldete Mitglieder mit den erforderlichen Berechtigungen können Workspace-Labels auch per `nb-studio label` abfragen und verwalten. Siehe [nb-studio CLI-Referenz](../reference/cli.md).
