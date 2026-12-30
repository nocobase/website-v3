---
title: Authentifizierung
metaDescription: "Erfahren Sie, welche Anmeldemethoden NocoBase unterstützt (Passwort, integrierte 2FA, Social Login, OIDC, Feishu/DingTalk/WeCom in Professional, Passkeys und LDAP) und wie Sie sie online verwalten, Sitzungsrichtlinien festlegen und persönliche Konten schützen."
---

Die **Authentifizierung** prüft, wer auf Ihre Anwendung zugreift. Unterstützt werden Passwörter, die integrierte Zwei-Faktor-Authentifizierung (2FA), Social Login, Single Sign-on für Unternehmen (OIDC), die Anmeldung über Arbeitsplattformen (Feishu / Lark, DingTalk und WeCom, ab Professional), Passkeys und LDAP. Hinzu kommen Selbstregistrierung, Passwortwiederherstellung per E-Mail und eine geräteübergreifende Sitzungsverwaltung. Was Benutzer nach der Anmeldung sehen und tun dürfen, regeln [Rollen und Berechtigungen](roles-and-permissions.md); Mitgliederkonten verwalten Sie unter [Benutzer](users.md).

- **Zugang für Administratoren**: **System settings › Authentication** (`/main/settings/authentication`)
- **Persönlicher Bereich**: **Personal settings › Account & security** (`/main/me/security`)
- **Editionen**: Passwort-Anmeldung, Zwei-Faktor-Authentifizierung (2FA), Social Login, Single Sign-on (OIDC), Passkeys, LDAP, Anmeldung über die Befehlszeile und API-Schlüssel sind ab der Community-Edition verfügbar. Die Anmeldung mit **Feishu / Lark, DingTalk und WeCom** sowie Benachrichtigungen über dieselben Apps gibt es ab Professional.

## Unterstützte Anmeldemethoden

| Kategorie | Enthaltene Methoden | Aktivierung |
| --- | --- | --- |
| **Standardmäßig aktiv** | **E-Mail und Passwort** (E-Mail oder Benutzername), **Anmeldung über die Befehlszeile** (Bestätigung unter `/device` für die [App-CLI](cli-and-mcp.md)), **[API-Schlüssel](api-keys.md)** | Sofort einsatzbereit und online ein- und ausschaltbar (mindestens eine eigenständige Anmeldemethode bleibt immer aktiv) |
| **Integriert, online konfigurierbar** | **Zwei-Faktor-Authentifizierung (2FA)** (Authenticator-App + einmalige Backup-Codes), **Social Login** (GitHub, Google, Microsoft, Apple, GitLab, Discord, Slack, WeChat, LINE), **Single Sign-on (OIDC)** (Okta, Microsoft Entra ID und weitere) | Im Tab **Authenticators** einschalten oder über **`+`** hinzufügen; gilt sofort nach dem Speichern, ohne Neustart |
| **Vorinstallierte Plugins** | **Passkeys** (in der Community-Edition vorinstalliert), **Feishu / Lark**, **DingTalk**, **WeCom** (ab Professional vorinstalliert) | Plugin aktivieren und neu starten, dann im Tab **Authenticators** online konfigurieren |
| **Bei Bedarf** | **LDAP / Active Directory** (Zuordnung von Verzeichnisgruppen zu Rollen, Verbindungstest), **Erneute Bestätigung bei sensiblen Aktionen** (SMS-Code und zweite Bestätigung) | Plugin bei Bedarf installieren und vom Coding-Agenten einbinden lassen |

## Anmeldemethoden online verwalten

**System settings › Authentication** enthält zwei Tabs: **Authenticators** und **Sessions & security**. Im Tab **Authenticators** verwalten Sie alle Anmeldemethoden an einem Ort: links die Liste, rechts die Einstellungen. Änderungen und Schalter wirken sofort und betreffen bereits angemeldete Mitglieder nicht.

![System settings › Authentication: 1 Tabs für Anmeldemethoden und Sitzungen, 2 Liste der Anmeldemethoden mit Schaltfläche zum Hinzufügen, 3 Einstellungen mit sofort wirksamem Schalter, 4 Tabs für Passwort, Registrierung und Wiederherstellung](https://static-docs.nocobase.com/v3/manual/foundation/authentication-two-pane-20261229-en.webp)

1. **Tabs für Anmeldemethoden und Sitzungen**: **Authenticators** verwaltet alle Anmeldemethoden; unter **Sessions & security** legen Sie Anmeldedauer, Sitzungsspeicher und die Begrenzung der Anmeldeanfragen fest.
2. **Liste und Schaltfläche `+`**: Der Punkt neben jedem Eintrag zeigt, ob die Methode aktiv ist. Über **`+`** oberhalb der Liste fügen Sie Social Login, OIDC, Passkeys oder eine Arbeitsplattform hinzu. Ist ein vorinstalliertes Plugin noch nicht aktiviert, zeigt die Seite einen einzeiligen Befehl zum Kopieren an. Selbst hinzugefügte Methoden löschen Sie über das Menü neben dem Eintrag (wird eine davon von einem Benachrichtigungskanal verwendet, lösen Sie zuerst die Verknüpfung).
3. **Einstellungen und Schalter**: Der Schalter oben wirkt sofort. Damit sich niemand aussperrt, lässt sich die letzte eigenständige Anmeldemethode weder ausschalten noch löschen. Bei OIDC und Arbeitsplattformen können Sie vor dem Speichern auf **Test connection** klicken; die Callback-URL zum Kopieren zeigt die Seite direkt an.
4. **Richtlinien für E-Mail und Passwort**: Wählen Sie **Email & password**, um drei Tabs anzupassen: **Sign-in & password** (Anmeldung mit Benutzername, Passwortlänge), **Registration & invitations** (Selbstregistrierung, direkte Anmeldung nach der Registrierung, E-Mail-Bestätigung) und **Password recovery** (Wiederherstellung per E-Mail und Auswahl des Mailers). Durch das Deployment gesperrte Einstellungen sind schreibgeschützt.

- **Zwei-Faktor-Authentifizierung (2FA) einschalten**: Wählen Sie links **Two-factor authentication** und schalten Sie sie ein. Bei Bedarf passen Sie **Name in the authenticator app** und **Trust devices for (days)** (`0–365`, Standard `30`) an; ein Neustart ist nicht nötig. 2FA ist nicht für alle verpflichtend: Mitglieder richten sie unter **Account & security** selbst ein. Bei Anmeldung per SSO, Social Login, LDAP oder Passkey entfällt dieser Schritt.
- **Anmeldeseite bleibt aktuell**: Eingeschaltete Drittanbieter und Passkeys erscheinen automatisch auf der Anmeldeseite. Ist eine andere Methode verfügbar und schalten Sie **Email & password** aus, wird das Passwortformular ausgeblendet.

## Anmeldung mit Feishu, DingTalk und WeCom

<span class="edition-badge professional" title="Verfügbar in der Professional- und Enterprise-Edition">Professional+</span>

Die Plugins für Feishu / Lark, DingTalk und WeCom sind in Professional und Enterprise vorinstalliert, aber standardmäßig nicht aktiviert.

### Aktivieren und online konfigurieren

1. Führen Sie im Anwendungsverzeichnis den Befehl für Ihre Plattform aus (oder klicken Sie unter **System settings › Authentication** auf **`+`** und geben Sie den kopierten Befehl an Ihren Coding-Agenten weiter):

```bash
pnpm nocobase plugin register feishu    # Feishu / Lark
pnpm nocobase plugin register dingtalk  # DingTalk
pnpm nocobase plugin register wecom     # WeCom
```

2. Starten Sie die Anwendung neu.
3. Klicken Sie unter **System settings › Authentication** auf **`+`** und wählen Sie die Plattform. Tragen Sie die Zugangsdaten ein und hinterlegen Sie die Callback-URL wie auf der Seite beschrieben. Ist **Test connection** erfolgreich, klicken Sie auf **Add and turn on**. Die Anmeldung ist sofort verfügbar.

![Feishu / Lark unter System settings › Authentication einrichten: 1 Verbindungstest und Ein-/Aus-Schalter, 2 Callback-URL, 3 Plattform und App-Zugangsdaten, 4 automatische Anmeldung im Client](https://static-docs.nocobase.com/v3/manual/foundation/authentication-im-platform-20261229-en.webp)

### Benötigte Berechtigungen je Plattform

**Feishu / Lark**

Öffnen Sie Ihre App in der Entwicklerkonsole von Feishu / Lark und aktivieren Sie unter **Permissions & Scopes** die Benutzer- und App-Berechtigungen getrennt (beide Arten sind voneinander unabhängig). Veröffentlichen Sie nach jeder Änderung eine neue Version und legen Sie fest, wer die App nutzen darf:

| Berechtigung | Scope | Erforderlich | Zweck |
| --- | --- | --- | --- |
| E-Mail-Adresse des Benutzers lesen | `contact:user.email:readonly` | Ja | Benutzerberechtigung; übernimmt bei der Anmeldung die echte E-Mail-Adresse |
| User ID des Benutzers lesen | `contact:user.employee_id:readonly` | Wenn als Benutzerkennung `user_id` gewählt ist | Benutzerberechtigung; liest `user_id` |
| Nachrichten als App senden | `im:message:send_as_bot` | Für Benachrichtigungen per Direktnachricht | App-Berechtigung; die Bot-Funktion muss ebenfalls aktiv sein |
| User ID über Telefonnummer oder E-Mail ermitteln | `contact:user.id:readonly` | Optional | App-Berechtigung; findet für Benachrichtigungen nicht verknüpfte Mitglieder über die Telefonnummer |

**DingTalk**

Öffnen Sie Ihre App in der Entwicklerkonsole von DingTalk und aktivieren Sie in der Berechtigungsverwaltung die folgenden Berechtigungen. Legen Sie außerdem den Zugriffsbereich auf das Adressbuch und die Sichtbarkeit der App fest, und veröffentlichen Sie nach jeder Änderung eine Version:

| Berechtigung | Scope | Erforderlich | Zweck |
| --- | --- | --- | --- |
| Persönliche Kontaktdaten lesen | `Contact.User.Read` | Ja | Liefert Name, Bild und E-Mail-Adresse bei der Anmeldung im Browser |
| Mitgliederdaten lesen | `qyapi_get_member` | Für die Micro-App-Anmeldung oder Benachrichtigungen | Liefert Mitgliederdetails in der Micro-App und ermöglicht Benachrichtigungen an verknüpfte Konten |
| Persönliche Daten wie die E-Mail-Adresse | `fieldEmail` | Optional | Liefert bei der Micro-App-Anmeldung die echte E-Mail-Adresse neuer Benutzer |
| Mitglieder über die Telefonnummer finden | `qyapi_get_member_by_mobile` | Optional | Findet für Arbeitsbenachrichtigungen nicht verknüpfte Mitglieder über die Telefonnummer |
| Telefonnummern der Mitarbeiter | `fieldMobile` | Optional | Ergänzt die vorige Berechtigung für die Suche per Telefonnummer |

**WeCom**

Öffnen Sie in der WeCom-Verwaltungskonsole unter **App Management › Apps** Ihre selbst erstellte App und nehmen Sie diese Einstellungen vor:

| Einstellung / Berechtigung | Erforderlich | Zweck |
| --- | --- | --- |
| Sichtbarkeitsbereich | Ja | Legt fest, welche Mitglieder und Abteilungen sich anmelden und App-Nachrichten empfangen können |
| Vertrauenswürdige IP-Adressen | Ja | Lässt die ausgehende IP Ihres Servers (oder Proxys) zu; fehlt sie, meldet WeCom den Fehler `60020` |
| Sensible Felder (E-Mail, geschäftliche E-Mail, Bild) | Optional | Übernimmt bei der Anmeldung im Client nach Zustimmung des Mitglieds die echte E-Mail-Adresse und das Bild |
| Berechtigung zur Adressbuchabfrage | Optional | Findet für Benachrichtigungen nicht verknüpfte Mitglieder über die bestätigte Telefonnummer oder E-Mail-Adresse |

### Allgemeine Regeln

- **Mehrere Apps und automatische Anmeldung**: Sie können für dieselbe Plattform mehrere Anmeldemethoden hinzufügen, aber nur eine pro Plattform darf Benutzer im Client automatisch anmelden.
- **Neue Benutzer und Kontoverknüpfung**: Unter **New users** wählen Sie **Create a user** (Standard; bei DingTalk ist zusätzlich eine **CorpId** nötig, damit sich nur Mitglieder Ihrer Organisation anmelden können) oder **Only linked users may sign in**. Konten werden nie anhand der E-Mail-Adresse zusammengeführt: Bestehende Mitglieder melden sich zuerst auf anderem Weg an und verknüpfen das Konto dann unter **Account & security**. Wenn Sie den Namen einer Anmeldemethode oder zentrale Identitätsfelder ändern, gehen bestehende Verknüpfungen verloren.
- **Zugangsdaten für Benachrichtigungen wiederverwenden**: Ist die Anmeldemethode eingerichtet, können Sie unter [Benachrichtigungen](notifications.md) einen Kanal für Feishu-Direktnachrichten, DingTalk-Arbeitsbenachrichtigungen oder WeCom-Nachrichten hinzufügen. Er nutzt dieselben Zugangsdaten, das Secret müssen Sie nicht erneut eingeben.

## Passkeys

Mit Passkeys melden Sie sich per Fingerabdruck, Gesichtserkennung oder Hardware-Sicherheitsschlüssel statt mit einem Passwort an. Sie sind standardmäßig nicht verfügbar; aktivieren Sie zuerst das Plugin:

1. Führen Sie im Anwendungsverzeichnis aus:

```bash
pnpm nocobase plugin register auth-passkey
```

2. Starten Sie die Anwendung neu.
3. Klicken Sie unter **System settings › Authentication** auf **`+`**, fügen Sie **Passkey** hinzu und schalten Sie die Methode ein.

![Passkeys unter System settings › Authentication einrichten: 1 Anmeldemethode Passkey, 2 Ein-/Aus-Schalter, 3 im Browser angezeigter Name](https://static-docs.nocobase.com/v3/manual/foundation/authentication-passkey-20261229-en.webp)

- Browser unterstützen Passkeys nur über HTTPS oder auf `localhost` (nicht über IP-Adressen). Bei der Anmeldung mit einem Passkey wird kein 2FA-Code abgefragt.
- Danach können Mitglieder ihre eigenen Passkeys unter **Personal settings › Account & security** hinzufügen, umbenennen oder löschen. Mindestens eine andere Anmeldemethode muss verfügbar bleiben; Passkeys allein reichen nicht aus.

Die Anmeldeseite zeigt automatisch alle eingeschalteten Methoden an (ab drei Drittanbieter- und Passkey-Optionen nur noch deren Symbole):

![Anmeldeseite: 1 Formular für Konto und Passwort, 2 Schaltflächen für Feishu, DingTalk und WeCom, 3 Anmeldung mit Passkey](https://static-docs.nocobase.com/v3/manual/foundation/authentication-login-20261229-en.webp)

## Sitzungs- und Sicherheitsrichtlinien

Unter **System settings › Authentication › Sessions & security** verwalten Sie Sitzungen und den Schutz der Anmeldung:

- **Sitzungen**: Passen Sie **Stay signed in for** (Anmeldedauer), **Refresh interval** (Aktualisierungsintervall), **Stored in** (Datenbank oder nur Cache) und **Cookie cache** an.
- **Begrenzung der Anmeldeanfragen**: Schalten Sie die Begrenzung ein oder aus und legen Sie **Time window** (Zeitfenster) und **Requests per window** (Anfragen pro Zeitfenster) fest.
- **Schlüssel, Cookies und gesperrte Konten**: Prüfen Sie den Status der Signaturschlüssel, die Cookie-Sicherheit und die Verschlüsselung von Drittanbieter-Tokens sowie die Anzahl der **Disabled users** (deaktivierte Benutzer) und **Service accounts** (Dienstkonten).
- **Erneute Bestätigung bei sensiblen Aktionen**: Mit aktiviertem Verifizierungs-Plugin müssen Mitglieder ihre Identität vor riskanten Aktionen erneut bestätigen, etwa vor dem Export sensibler Daten oder dem Deaktivieren wichtiger Konten.

## Persönliche Sicherheit und angemeldete Geräte

Mitglieder verwalten ihre Sicherheitseinstellungen selbst unter **Personal settings › Account & security** (`/main/me/security`):

- **Profil und Passwort**: Anzeigenamen und Passwort ändern, auf Wunsch mit gleichzeitiger Abmeldung auf anderen Geräten.
- **Verknüpfte Konten**: Verfügbare Konten für Unternehmens-SSO, Feishu / DingTalk / WeCom und soziale Netzwerke ansehen, verknüpfen oder trennen (die einzige verbleibende Anmeldemöglichkeit lässt sich nicht trennen).
- **Zwei-Faktor-Authentifizierung und Passkeys**: Erscheinen, sobald ein Administrator sie einschaltet. Mitglieder scannen einen QR-Code mit ihrer Authenticator-App und speichern Backup-Codes oder erzeugen neue. Oder sie klicken auf **Add passkey** und folgen der Aufforderung für Fingerabdruck, Gesicht, Displaysperre oder Sicherheitsschlüssel.
- **Angemeldete Geräte**: Alle aktiven Browser- und Befehlszeilensitzungen ansehen, einzelne beenden oder mit **Sign out of all other devices** alle anderen Geräte abmelden.

![Personal settings › Account & security: 1 Verknüpfung von Drittanbieterkonten, 2 Zwei-Faktor-Authentifizierung, 3 Verwaltung der Passkeys, 4 angemeldete Geräte](https://static-docs.nocobase.com/v3/manual/foundation/authentication-security-20261229-en.webp)

## Administratorberechtigungen

Unter [Rollen und Berechtigungen](roles-and-permissions.md) ist der Zugriff auf die Authentifizierungsseite von den Berechtigungen **View** und **Configure** (sensibel) für ihre Einstellungen getrennt. Beide gelten nur in einer angemeldeten Browsersitzung; API-Schlüssel werden abgelehnt.

## Authentifizierung mit dem Coding-Agenten einrichten

```prompt
Aktiviere die vorinstallierten Plugins für Feishu und Passkeys und sag mir danach, was ich in der Verwaltung noch einrichten muss.
```

```prompt
Binde die Anmeldung über das Active Directory unseres Unternehmens an, ordne die Gruppe Sales-East der Rolle Vertriebsmitarbeiter zu und behalte die Passwort-Anmeldung als Ausweichmöglichkeit bei.
```

## Weiterführende Dokumentation

- Mitgliederkonten verwalten, Einladungen senden und Sitzungen administrativ beenden: [Benutzer](users.md)
- E-Mail-Versand sowie Benachrichtigungskanäle für Feishu, DingTalk und WeCom einrichten: [Benachrichtigungen](notifications.md)
- Zugangsdaten für Skripte und Integrationen ausstellen: [API-Schlüssel](api-keys.md)
- Konfiguration und Erweiterung der Authentifizierung für Entwickler: [Entwickeln › Authentifizierung](../../develop/app/server/authentication.md)
