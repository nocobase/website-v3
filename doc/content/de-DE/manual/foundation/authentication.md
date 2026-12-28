---
title: Authentifizierung
metaDescription: Erfahren Sie, welche Anmeldemethoden NocoBase unterstützt (Passwort, Enterprise-SSO, Social Login, 2FA, Passkeys, CLI, API-Schlüssel) sowie wie Registrierung, Passwortwiederherstellung, Sitzungssicherheit und Geräteverwaltung funktionieren.
---

Die **Authentifizierung** überprüft die Identität von Besuchern und wächst nahtlos mit – von der integrierten Passwort-Anmeldung über Enterprise-SSO, Social Logins, Zwei-Faktor-Authentifizierung (2FA) und Passkeys bis hin zu Selbstregistrierung, Passwort-Reset per E-Mail und geräteübergreifender Sitzungskontrolle. Zugriffsrechte nach der Anmeldung steuern [Rollen und Berechtigungen](roles-and-permissions.md), Benutzerkonten verwalten Sie unter [Benutzer](users.md).

- **Zugang für Administratoren**: **System settings › Authentication** (`/main/settings/authentication`)
- **Persönlicher Bereich**: **Personal settings › Account & security** (`/main/me/security`)

## Unterstützte Anmeldemethoden

| Kategorie | Enthaltene Methoden | Aktivierung |
| --- | --- | --- |
| **Integriert** | **E-Mail/Benutzername & Passwort**, **CLI-Geräteanmeldung** (Browser-Bestätigung unter `/device` für die [App-CLI](cli-and-mcp.md)), **[API-Schlüssel](api-keys.md)** | Sofort einsatzbereit |
| **Bei Bedarf aktivierbar** | **Enterprise-SSO** (Feishu, DingTalk, WeCom, Okta, Microsoft Entra ID sowie weitere OIDC-/SAML-Anbieter), **LDAP / Active Directory** (Rollenzuordnung und integrierter Verbindungstest), **Social Login** (Google, GitHub, Microsoft), **Zwei-Faktor-Authentifizierung (2FA)** (Authenticator-Apps + einmalige Wiederherstellungscodes), **Passkeys** (Fingerabdruck, Gesichtserkennung und Hardware-Sicherheitsschlüssel) | Coding-Agent bitten, Konfiguration/Code zu ergänzen und neu auszurollen (2FA und Passkeys führen zusätzlich Migrationen aus) |

![System settings › Authentication: 1 Tabs für Methoden und Richtlinien, 2 integrierte und bedarfsweise aktivierbare Methoden, 3 Übersicht der aktiven Anmeldeseite](https://static-docs.nocobase.com/v3/manual/foundation/authentication-methods-v2.webp)

1. **Tabs für Methoden und Richtlinien**: Prüfen Sie den Status unter **Sign-in methods** und passen Sie **Registration**, **Password & recovery** sowie **Sessions & security** online an (durch Umgebungsvariablen oder Deployment-Konfiguration gesperrte Einträge sind schreibgeschützt).
2. **Integrierte & bei Bedarf aktivierbare Methoden**: Zeigt Status und Quelle jeder Methode; klicken Sie auf **How to enable** oder **Add provider**, um einen vorbereiteten Prompt für Ihren Coding-Agenten zu kopieren.
3. **Übersicht der aktiven Anmeldeseite**: Zeigt noch vor dem Livegang exakt an, welche Formulare und Drittanbieter-Schaltflächen auf dem Anmeldebildschirm erscheinen.

## Registrierung, Passwortwiederherstellung und Sitzungsrichtlinien

- **Registration**: Schalten Sie Selbstregistrierung, automatische Anmeldung nach der Registrierung und E-Mail-Bestätigung ein oder aus und wählen Sie den E-Mail-Kanal aus [Benachrichtigungen](notifications.md) für Einladungen und Verifizierungen.
- **Password & recovery**: Legen Sie minimale und maximale Passwortlängen fest und aktivieren Sie **Reset password by email** mit dem gewünschten Mailer.
- **Sessions & security**: Konfigurieren Sie Sitzungsdauer, Aktualisierungsintervall, Sitzungsspeicher (Datenbank oder reiner Cache) und Login-Rate-Limiting und behalten Sie die Anzahl deaktivierter Benutzer und Dienstkonten im Blick. Zudem wird eine **erneute Authentifizierung für sensible Aktionen** unterstützt, die Benutzer vor Exporten, Kontodeaktivierungen oder sicherheitskritischen Änderungen erneut zur Identitätsbestätigung auffordert.

## Persönliche Sicherheit und angemeldete Geräte

Unter **Personal settings › Account & security** (`/main/me/security`) ändern Mitglieder ihr Passwort (optional mit Abmeldung aller anderen Geräte), prüfen und beenden aktive Browser- oder CLI-Sitzungen und verknüpfen oder trennen freigeschaltete SSO-/Social-Konten.

![Personal settings › Account & security mit Passwortänderung und aktiven angemeldeten Geräten](https://static-docs.nocobase.com/v3/manual/foundation/authentication-security-v2.webp)

## Administratorberechtigungen

Unter [Rollen und Berechtigungen](roles-and-permissions.md) trennt die Authentifizierungsverwaltung den Seitenzugriff von `authentication.settings` **View** und **Configure** (sensibel); beide setzen eine Browser-Anmeldesitzung voraus und lehnen API-Schlüssel ab.

## SSO oder 2FA mit dem Coding-Agenten einrichten

```prompt
Füge Feishu-SSO-Anmeldung zu dieser Anwendung hinzu. Erlaube nur Mitgliedern, die bereits unter Users eingeladen wurden, ihr Konto zu verknüpfen und sich anzumelden (keine automatische Kontoerstellung), und zeige auf der Anmeldeseite eine Feishu-Anmeldeschaltfläche an.
```

## Weiterführende Dokumentation

- Konten, Einladungen und administratives Beenden von Sitzungen: [Benutzer](users.md)
- E-Mail-Versand für Einladungen und Passwort-Resets konfigurieren: [Benachrichtigungen](notifications.md)
- Eingeschränkte Zugangsdaten für Skripte und Integrationen ausstellen: [API-Schlüssel](api-keys.md)
- Seitenzugriff, Geschäftsaktionen und Zeilenberechtigungen nach der Anmeldung steuern: [Rollen und Berechtigungen](roles-and-permissions.md)
- Entwicklerreferenz: [Entwickeln › Authentifizierung](../../develop/app/server/authentication.md)
