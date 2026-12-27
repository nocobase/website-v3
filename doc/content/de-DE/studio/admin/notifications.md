---
title: Benachrichtigungen
metaDescription: Konfigurieren Sie SMTP- und Resend-E-Mail-Dienste, HTTPS-Web-Push-Benachrichtigungen sowie Feishu- und DingTalk-Webhook-Kanäle in der config.yml von Studio.
---

Studio benachrichtigt die zuständigen Mitglieder, sobald eine Aufgabe zur Prüfung bereitsteht, ein Agent eine Rückfrage stellt oder eine Freigabe erforderlich ist – so kommt die Zusammenarbeit nie ins Stocken. Über die integrierten In-App-Erinnerungen hinaus werden E-Mail-Versand, Web Push und Gruppen-Bot-Kanäle zentral auf dem Server in `config.yml` konfiguriert:

| Kanal | Erforderliche Serverkonfiguration | Am besten geeignet für |
| --- | --- | --- |
| In-App-Erinnerungen | Keine | Zähler-Badge unter **My tasks**, Hinweistöne und Desktop-Benachrichtigungen im Browser |
| E-Mail | `app.publicOrigin` und `mailers` in `config.yml` | Teameinladungen per E-Mail und Passwort-Zurücksetzen |
| Web Push | HTTPS, `app.publicOrigin` und `push` in `config.yml` | Zustellung von Aufgaben- und Sitzungserinnerungen auch bei geschlossenem Browser oder gesperrtem Smartphone |

Wie einzelne Mitglieder Hinweistöne, Desktop-Benachrichtigungen sowie Smartphones oder Desktop-Browser unter **Account settings › Notifications** aktivieren, erfahren Sie unter [Mitglieder und Rollen](members-and-roles.md#personal-settings).

![Benachrichtigungen aktivieren und Geräte in den Benachrichtigungseinstellungen abonnieren](https://static-docs.nocobase.com/studio-en-notifications-20261111-normal-2x.webp)

<span id="invitation-email"></span>

## E-Mail-Dienst konfigurieren

Für den Versand von Mitgliedereinladungen und E-Mails zum Zurücksetzen von Passwörtern müssen sowohl die externe Basis-URL `app.publicOrigin` (Schema, Hostname und optionaler Port – ohne `/main`) als auch ein Mail-Dienst unter `mailers` in `config.yml` eingerichtet sein. Ist `mailers` ohne `app.publicOrigin` konfiguriert, versendet Studio keine E-Mails; Administratoren können Einladungslinks jedoch weiterhin manuell aus dem Einladungsdialog kopieren.

### Beispielkonfiguration für SMTP

```yaml
app:
  publicOrigin: https://studio.example.com

mailers:
  default: system
  system:
    provider: smtp
    host: smtp.example.com
    port: 587
    secure: false
    auth:
      user: notifications@example.com
      pass: replace-with-smtp-password
    from: "Studio <notifications@example.com>"

auth:
  emailAndPassword:
    enabled: true
    autoSignIn: false
    disableSignUp: true
  passwordReset:
    enabled: true
```

- Achten Sie darauf, dass `port`, TLS-Modus (`secure`) und Absenderadresse (`from`) den Vorgaben Ihres E-Mail-Anbieters entsprechen.
- Übergeben Sie das SMTP-Passwort im Produktivbetrieb über die Umgebungsvariable `MAILERS_SYSTEM_PASSWORD`. Die vollständige Übersicht aller Umgebungsvariablen zum Überschreiben finden Sie in der [Konfigurationsreferenz](../reference/config.md).

### Beispielkonfiguration für Resend

Wenn Sie Resend statt SMTP verwenden möchten, ersetzen Sie den Abschnitt `mailers` durch folgende Konfiguration (mischen Sie keine SMTP-Felder in einen Resend-Mailer):

```yaml
mailers:
  default: system
  system:
    provider: resend
    apiKey: replace-with-resend-api-key
    from: "Studio <notifications@example.com>"
```

Sowohl Einladungs- als auch Passwort-Reset-E-Mails nutzen standardmäßig `mailers.default`. Um beide über getrennte Mailer zu leiten, setzen Sie `users.invitations.mailer` und `auth.passwordReset.mailer` in `config.yml`.

### E-Mail-Versand anwenden und prüfen

Speichern Sie `config.yml`, stellen Sie sicher, dass der Container-Benutzer Leserechte besitzt, und erstellen Sie den Studio-Container neu:

```bash
docker compose up -d --force-recreate studio
```

Prüfen Sie anschließend beide E-Mail-Abläufe:

1. Öffnen Sie **Settings › Members & permissions › Members** und senden Sie eine Einladung an ein Testpostfach. Prüfen Sie, ob die E-Mail ankommt und ihr Link auf die korrekte Studio-URL verweist.
2. Melden Sie sich ab, klicken Sie auf der Anmeldeseite auf **Forgot password** und verifizieren Sie, dass die Reset-E-Mail eingeht und sich ein neues Passwort setzen lässt.

> [!NOTE]
> Die Bestätigung **Submitted** in der Oberfläche bedeutet lediglich, dass Studio die Anfrage entgegengenommen hat – nicht, dass die Nachricht das Postfach erreicht hat. Kommt keine E-Mail an, prüfen Sie Absenderautorisierung, Spam-Ordner und Serverprotokolle, und geben Sie niemals Protokollauszüge mit Passwörtern oder Reset-Links öffentlich weiter.

## Web Push konfigurieren

Web Push nutzt das standardisierte VAPID-Protokoll, damit Mitglieder auch bei geschlossenem Browser-Tab oder gesperrtem Smartphone Benachrichtigungen über offene Aktionen erhalten. Dafür sind zwei Voraussetzungen erforderlich:

1. **Studio über HTTPS bereitstellen**: `app.publicOrigin` muss eine extern erreichbare `https://`-Adresse sein. Unverschlüsselte `http://`-LAN-Adressen können keine Push-Abonnements registrieren (`localhost` funktioniert nur für die lokale Entwicklung).
2. **Dauerhaften VAPID-Privatschlüssel und Kontaktadresse konfigurieren**: Erzeugen Sie einen 32-Byte-P-256-Privatschlüssel (base64url-kodiert oder als 64 Hexadezimalzeichen), tragen Sie ihn unter `push.privateKey` in `config.yml` ein (oder übergeben Sie `WEB_PUSH_PRIVATE_KEY`) und setzen Sie `push.contact` auf eine Betriebs-E-Mail (`mailto:`) oder eine HTTPS-URL.

```yaml
push:
  privateKey: replace-with-32-byte-p256-private-key
  contact: mailto:admin@example.com
  # Optionaler Proxy, falls Ihr Server Browser-Push-Gateways nur über einen Proxy erreicht:
  # proxyUrl: socks5://proxy.example.com:1080
```

Ohne `push.privateKey` können Mitglieder in ihren Benachrichtigungseinstellungen keine Geräte abonnieren. Sobald Web Push aktiv ist, zeigen mobile und Desktop-Browser mit PWA-Unterstützung (Installation auf dem Home-Bildschirm) zusätzlich die Anzahl offener Einträge als Badge auf dem App-Symbol an. Über **Account settings › Notifications** können Mitglieder eine Test-Push-Nachricht senden, um die Gateway-Verbindung zu prüfen.

> [!WARNING] Privaten Push-Schlüssel sicher aufbewahren
> Eine Änderung von `push.privateKey` macht sämtliche bestehenden Geräte-Abonnements ungültig und zwingt alle Mitglieder zur erneuten Anmeldung. Sichern Sie diesen Schlüssel gemeinsam mit `secrets.keys` und committen Sie ihn niemals in ein Repository.

## Gruppen-Bots und weitere Kanäle

Neben dem integrierten In-App-Kanal (`type: in-app`) und dem E-Mail-Kanal (`type: email`) unterstützt `notification.channels` in `config.yml` Gruppen-Bot-Webhooks für Feishu (`feishu-webhook`) und DingTalk (`dingtalk-webhook`):

```yaml
notification:
  channels:
    inbox:
      type: in-app
    # Das Konfigurieren von mailers erzeugt nicht automatisch einen E-Mail-Benachrichtigungskanal; bei Bedarf explizit deklarieren:
    # system-email:
    #   type: email
    #   mailer: system
    # ops-feishu:
    #   type: feishu-webhook
    #   webhookUrl: https://open.feishu.cn/open-apis/bot/v2/hook/replace-with-token
    # ops-dingtalk:
    #   type: dingtalk-webhook
    #   webhookUrl: https://oapi.dingtalk.com/robot/send?access_token=replace-with-token
```

Die integrierten Zusammenarbeitsbenachrichtigungen von Studio verwenden standardmäßig In-App-Erinnerungen, E-Mail und Web Push. Das vollständige Schema zum Einbinden eigener oder erweiterter Kanäle finden Sie in der [Konfigurationsreferenz](../reference/config.md).
