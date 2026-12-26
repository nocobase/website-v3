---
title: Benachrichtigungen
metaDescription: "Erfahren Sie, welche 5 Benachrichtigungskanäle NocoBase unterstützt (In-App, E-Mail, Feishu-/DingTalk-Bots, SMS, Web-Push) – inklusive Vorlagen, Zustellprotokollen, persönlichen Einstellungen und dem Posteingang."
---

**Benachrichtigungen (Notifications)** versenden bei System- oder Geschäftsereignissen Einweg-Meldungen über den In-App-Posteingang, E-Mail, Chat-Bots, SMS und Browser-Push – ergänzt um persönliche Einstellungen und einen zentralen Posteingang. Davon getrennt sind persönliche Postfächer und Kunden-E-Mail-Threads, die über [E-Mail](mail.md) verwaltet werden.

- **Administration**: **System settings › Notifications** (`/main/settings/notifications`)
- **Persönliche Einstellungen**: **Personal settings › Notifications** (`/main/me/notifications`)
- **Posteingang**: Posteingang-Symbol in der oberen Leiste und `/main/inbox`

## Unterstützte Benachrichtigungskanäle

| Kanal | Zentrale Konfiguration | Hinweise |
| --- | --- | --- |
| **In-app** | Standardmäßig integriert | Wird live per **WebSocket** an den Posteingang in der oberen Leiste und `/main/inbox` zugestellt (Zähler ungelesener Nachrichten aktualisieren sich sofort ohne Polling) und unterstützt direkte Inline-Geschäftsaktionen |
| **Email** | **SMTP**- oder **Resend**-Zugangsdaten und Absender | Wird auch für Passwort-Resets und Benutzereinladungen genutzt; konfigurieren Sie `app.publicOrigin` für Deep-Links |
| **Feishu / DingTalk bot** | Webhook-URL und optionales Signatur-Secret | Sendet Text- und Link-Nachrichten an einen Gruppenchat |
| **SMS** | Signatur, Vorlagen-ID und Schlüssel für Alibaba Cloud oder Tencent Cloud | Erfordert eine vorab genehmigte Anbietervorlage mit den Variablen `title` und `body` |
| **Web push** | VAPID-Privatschlüssel und Kontakt unter **Runtime configuration** | Stellt Meldungen auch bei geschlossenem Tab zu; eine Schlüsselrotation macht bestehende Abonnements ungültig |

Unter **System settings › Notifications › Channels** fügen Sie Kanäle hinzu, bearbeiten, deaktivieren und testen sie direkt online (Testnachrichten erscheinen in den **Delivery logs**). In `config.yml` deklarierte Kanäle lassen sich in der Oberfläche überschreiben und jederzeit auf den Ursprungszustand zurücksetzen; per Umgebungsvariable gesetzte Felder sind schreibgeschützt.

![System settings › Notifications › Channels mit Status und Zustellzahlen für den integrierten Posteingang und Web-Push](https://static-docs.nocobase.com/v3/manual/foundation/notifications-channels-v2.webp)

## Vorlagen, Zustellprotokolle und Laufzeitkonfiguration

- **Benachrichtigungsvorlagen**: Listet alle fachlich registrierten Vorlagen, Kanalrichtlinien (erforderlich, standardmäßig aktiv, standardmäßig inaktiv oder vom Absender gewählt) sowie das 7-Tage-Volumen auf. Bei anpassbaren Vorlagen bearbeiten Administratoren Titel und Text pro Sprache mit Variablen-Einfügung und Live-Vorschau.

![System settings › Notifications › Notification templates nach Kategorien gruppiert mit Kanalrichtlinien](https://static-docs.nocobase.com/v3/manual/agent/verify-notifications-v2.webp)

- **Zustellprotokolle (Delivery logs)**: Filtern Sie einzelne Zustellversuche nach Status (failed, retrying, unknown, pending, accepted), Kanal und Zeitraum. Fehlgeschlagene Zustellungen lassen sich mit Begründung erneut versuchen; bei dem Status **unknown** prüfen Sie vor dem erneuten Versand zuerst den Zielkanal.
- **Laufzeitkonfiguration (Runtime configuration)**: Passen Sie Wiederholungsversuche (Standard `1`), Wiederholungsintervall (Standard `5` s), Ratenbegrenzungen pro Benutzer und Web-Push-VAPID-Schlüssel an und prüfen Sie das aktive Job-Queue-Backend.

## Persönliche Einstellungen und Posteingang

- **Persönliche Einstellungen (`/main/me/notifications`)**: Mitglieder schalten optionale Kanäle pro Benachrichtigungskategorie ein oder aus (Pflichtkanäle bleiben gesperrt) und registrieren Browser-Push-Geräte über HTTPS (unter iOS/iPadOS muss die App zuvor in Safari zum Home-Bildschirm hinzugefügt werden).
- **Posteingang (`/main/inbox`)**: Filtern Sie nach **Pending**, **Unread** oder **All**, markieren Sie Einträge als gelesen, springen Sie direkt zu verknüpften Datensätzen oder lösen Sie von Plugins registrierte Inline-Aktionen aus (z. B. eine Anfrage direkt freigeben oder ablehnen).

![Posteingang-Arbeitsbereich mit den Filtern Pending und Unread links und den Nachrichtendetails rechts](https://static-docs.nocobase.com/v3/manual/foundation/notifications-inbox-v2.webp)

## Administrationsberechtigungen

Unter [Rollen und Berechtigungen](roles-and-permissions.md) trennt die Benachrichtigungsverwaltung den Seitenzugriff von **View**, **Manage** (Testen, Wiederholen, Vorlagentexte bearbeiten – sensibel) und **Configure** (Kanäle und Laufzeiteinstellungen ändern – sensibel).

## Benachrichtigungen per Coding-Agent verdrahten

```prompt
Füge zwei Benachrichtigungen für Einkaufsfreigaben hinzu:
1. Beim Einreichen werden die Freigeber benachrichtigt (In-App verpflichtend, E-Mail standardmäßig aktiv, Web-Push standardmäßig inaktiv), mit Link zur Freigabeseite und Inline-Aktionen zum Freigeben oder Ablehnen direkt im Posteingang.
2. Nach Freigabe oder Ablehnung wird der Antragsteller standardmäßig per In-App und E-Mail benachrichtigt.
Verhindere doppelte Meldungen bei wiederholten Ereignissen und ermögliche Administratoren, die Vorlagentexte in den Systemeinstellungen pro Sprache anzupassen.
```

## Weiterführende Dokumentation

- Persönliche und Team-Postfächer: [E-Mail](mail.md)
- Benachrichtigungsberechtigungen vergeben: [Rollen und Berechtigungen](roles-and-permissions.md)
- Entwicklerreferenzen: [Entwickeln › Benachrichtigungen](../../core/using-plugins/notifications/notification.md) · [Anbieter](../../core/using-plugins/notifications/providers.md) · [In-App](../../core/using-plugins/notifications/in-app.md) · [Web-Push](../../core/using-plugins/notifications/web-push.md)
