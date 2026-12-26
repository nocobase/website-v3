---
title: "Rollen und Berechtigungen"
description: "Die integrierten Rollen in NocoITAM, was jede Rolle tun darf, welche Geschäftsregeln für alle gelten und wie Sie Mitglieder hinzufügen sowie Rollenberechtigungen anpassen."
---

In NocoITAM erhält ausschließlich das IT-Team Benutzerkonten. Mitarbeitende werden als Personen im Inventar geführt: Sie können Geräte, Lizenzplätze und Lagerbestände halten, melden sich aber nicht selbst im System an. Was eine Person in NocoITAM sehen und tun darf, richtet sich nach ihren Rollen; eine Person kann mehrere Rollen gleichzeitig besitzen, deren Berechtigungen sich addieren.

| Rolle | Befugnisse |
| --- | --- |
| **System administrator** | Alles: sämtliche Einstellungen, Benutzer und Rollen sowie Modelldienste, Skills und Nutzung unter **System settings › AI**. Nur diese Rolle darf Geräte löschen und kann Datensätze unabhängig von ihrem Geschäftsstatus entfernen (solange kein anderer Datensatz noch davon abhängt). |
| **IT Asset Manager** | Alle Aufgaben rund um das Inventar, einschließlich der Freigabe von Bestellungen und Aussonderungen sowie dem Löschen von Datensätzen. |
| **IT Support** | Dieselben Befugnisse wie **IT Asset Manager**, jedoch ohne Freigaben und ohne Löschen. |

**IT Support** und **IT Asset Manager** können dieselben Seiten öffnen. Beide Rollen sehen Kosten und Produktschlüssel, pflegen Stammdaten und Personen (einschließlich der Markierung als ausgeschieden), sehen Berichte, geplante Aufgaben und Geschäftseinstellungen ein und können den Geschäftsleitfaden sowie die Schalter der Agenten bearbeiten. Das bei der Installation angelegte Administratorkonto (`nocobase`) besitzt zusätzlich die Rolle **IT Asset Manager**, damit das erste Konto eines neuen Systems direkt als Freigebende oder verantwortliche Person ausgewählt werden kann.

Eine Person ohne Rolle kann sich zwar anmelden, sieht aber keinerlei Inventardaten.

Unabhängig von der Rolle gelten für alle folgende Geschäftsregeln:

- Eine Bestellung, Aussonderung oder Reparatur wird von ihrer **verantwortlichen Person** vorangebracht: Nur sie kann den Vorgang abschließen oder an jemand anderen übergeben.
- Nur die im Antrag benannten Freigebenden dürfen ihn freigeben; auch die Vorschläge des [Freigabe-Assistenten](approval-review.md) werden ausschließlich den Freigebenden angezeigt.
- Bei der Auswahl einer verantwortlichen oder freigebenden Person werden nur Konten gelistet, die eine Geschäftsrolle wie **IT Asset Manager** oder **IT Support** besitzen und nicht als ausgeschieden markiert sind.
- Wird eine Person als ausgeschieden markiert, wird das mit ihr verknüpfte Benutzerkonto automatisch deaktiviert – und wieder reaktiviert, falls der Austritt rückgängig gemacht wird. Das letzte Administratorkonto sowie Ihr eigenes Konto werden niemals deaktiviert.

**Mitglieder hinzufügen und Rollen zuweisen**

1. Öffnen Sie **System settings › Users** und klicken Sie auf **New user** – oder klicken Sie auf **Invite users** und geben Sie E-Mail-Adressen ein. Jede Adresse erhält einen sieben Tage gültigen Link zur Kontoerstellung.
2. Wählen Sie im Formular die Rollen für die Person aus.
3. Falls die Person zugleich im Inventar geführt wird, tragen Sie in ihrem Personendatensatz das Feld **Linked user account** ein, um Person und Benutzerkonto zu verknüpfen.

Die Selbstregistrierung ist standardmäßig deaktiviert.

**Berechtigungen einer Rolle anpassen**

Öffnen Sie **System settings › Roles & permissions** und bearbeiten Sie eine Rolle. Für jede Rolle legen Sie fest:

- Welche Seiten sie öffnen darf, gegliedert nach der Menüstruktur.
- Welche Geschäftsaktionen sie ausführen darf, geordnet nach Objekttyp: etwa Geräte zuweisen, zurücknehmen, übergeben, verleihen, reservieren, deren Status korrigieren und exportieren; Bestellungen einreichen, freigeben, bestellen und vereinnahmen; Lizenzplätze zuweisen und Produktschlüssel von Softwarelizenzen einsehen sowie Personen als ausgeschieden markieren.
- Welche Konfigurationsbereiche sie nutzen darf, etwa Geschäftseinstellungen und geplante Aufgaben.

Welche Seiten eine Rolle öffnen darf, wird getrennt davon gesteuert, was sie mit Datensätzen tun darf. Das Ausblenden einer Seite entzieht keine Aktionsberechtigung: Jede API prüft ihre Berechtigungen eigenständig.

Die beiden Geschäftsrollen werden nur einmalig bei der Installation angelegt, und Ihre Änderungen daran bleiben erhalten. Bei einem Upgrade werden in der neuen Version hinzugekommene Seiten automatisch beiden Rollen hinzugefügt.

> [!NOTE]
> Vergeben Sie die Geschäftsrollen nicht aus Bequemlichkeit an alle angemeldeten Benutzer und erweitern Sie nicht die integrierte Standardrolle Member der Plattform. Wenn jemand Zugriff benötigt, weisen Sie die passende Rolle ausdrücklich unter **Users** zu.
