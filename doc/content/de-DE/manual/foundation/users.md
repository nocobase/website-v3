---
title: Benutzer
metaDescription: "Verwalten Sie Mitgliederkonten, versenden Sie Einladungen, weisen Sie Rollen zu, setzen Sie Passwörter zurück, widerrufen Sie aktive Sitzungen und deaktivieren Sie Konten unter System settings › Users."
---

**Benutzer (Users)** verwaltet den gesamten Kontolebenszyklus von Teammitgliedern samt Einladungen, Rollenzuweisungen und Sitzungssteuerung. Anmeldemethoden und Sitzungsrichtlinien befinden sich unter [Authentifizierung](authentication.md), während Seiten- und Datenberechtigungen unter [Rollen und Berechtigungen](roles-and-permissions.md) geregelt werden.

- **Administration**: **System settings › Users** (`/main/settings/users`)
- **Einladung annehmen**: `/invite/:token` (unterstützt sowohl Neuregistrierungen als auch bestehende Konten)

## Mitglieder hinzufügen und Rollen zuweisen

![System settings › Users mit Liste der Mitgliederkonten, Status, zugewiesenen Rollen sowie den Aktionen New user und Invite](https://static-docs.nocobase.com/v3/manual/foundation/users-list-v2.webp)

Zwei Wege, neue Mitglieder hinzuzufügen:

- **New user**: Legt direkt ein Konto mit Name, Benutzername, E-Mail, Initialpasswort und Rollen an – ideal für die Ersteinrichtung oder Testkonten.
- **Invite users**: Erzeugt Sammeleinladungen per E-Mail inklusive vorab zugewiesener Rollen. Ist ein E-Mail-Kanal konfiguriert, werden Einladungs-E-Mails automatisch versendet; andernfalls wird die Einladung dennoch erstellt und berechtigte Administratoren können den Einladungslink direkt kopieren (ein erneutes Generieren macht den vorherigen Link ungültig).

> [!TIP] Einladungen setzen kein E-Mail-Plugin voraus
> Einladungs-E-Mails nutzen den System-Mailer aus [Benachrichtigungen](notifications.md); Sie müssen das bidirektionale [E-Mail](mail.md)-Plugin dafür nicht aktivieren.

Profiländerungen und Rollenzuweisungen werden atomar in einer Transaktion gespeichert, und Administratoren dürfen ausschließlich Rollen innerhalb ihres eigenen Berechtigungsrahmens zuweisen. Neue Geschäftsrollen werden niemals automatisch allen angemeldeten Benutzern hinzugefügt.

## Kontoaktionen im Vergleich

| Aktion | Wirkung | Wann einsetzen |
| --- | --- | --- |
| **Reset password** | Legt direkt ein neues Passwort fest | Mitglied hat sein Passwort vergessen und der E-Mail-Reset ist deaktiviert |
| **Revoke sessions** | Meldet den Benutzer sofort aus allen Browsern und CLI-Geräten ab; eine erneute Anmeldung bleibt möglich | Verdacht auf verlorenes Gerät oder kompromittiertes Token |
| **Disable** | Blockiert die Anmeldung und macht persönliche [API-Schlüssel](api-keys.md) ungültig; jederzeit umkehrbar | Austritt, Pause eines externen Dienstleisters oder vorübergehende Sperre |
| **Delete** | Erfordert explizite Bestätigung; bewahrt die historische Datensatzzuordnung und hält E-Mail/Benutzername reserviert (verhindert das Löschen des eigenen Kontos oder des letzten Root-Admins) | Dauerhafte Entfernung eines Kontos |

Beim ersten Start mit leerer Datenbank legt NocoBase den initialen Administrator gemäß `users.initialAdmin` in `config.yml` an; ändern Sie das Standardpasswort vor dem Produktivgang.

## Benutzer per Coding-Agent in Geschäftsmodulen wiederverwenden

```prompt
Füge Support-Tickets ein Feld „Zuständig“ hinzu, das die Systembenutzer wiederverwendet und nur aktive Mitglieder mit den Rollen „Support-Agent“ oder „Support-Leitung“ auflistet. Lege außerdem zwei Beispielkonten in diesen Rollen für Abnahmetests an.
```

Wenn Sie der Benutzeransicht zusätzliche Spalten wie Personalnummer oder Eintrittsdatum hinzufügen möchten, bitten Sie Ihren Coding-Agenten, ausschließlich die Users-UI-Einheit per Eject auszulagern, damit alle übrigen integrierten Module weiterhin regulär aktualisiert werden.

## Weiterführende Dokumentation

- Abteilungen, Positionen und Berichtslinien pflegen: [Organisation](organization.md)
- Konten und Abteilungen aus LDAP / Active Directory synchronisieren: [Benutzersynchronisierung](user-sync.md)
- Seiten-, Aktions- und Zeilenberechtigungen konfigurieren: [Rollen und Berechtigungen](roles-and-permissions.md)
- Anmeldemethoden, Selbstregistrierung und Geräteverwaltung einrichten: [Authentifizierung](authentication.md)
- Entwicklerreferenz: [Entwickeln › Authentifizierung](../../develop/app/server/authentication.md)
