---
title: "WhatsApp"
description: "Verbinden Sie Ihre WhatsApp-Business-Nummern mit NocoCRM, verknüpfen Sie Unterhaltungen mit Leads und Kontakten und antworten Sie direkt aus dem CRM."
---

NocoCRM empfängt Nachrichten an Ihre WhatsApp-Business-Nummern, verknüpft jede Unterhaltung mit einem Lead oder Kontakt und ermöglicht Ihrem Team, innerhalb des 24-Stunden-Fensters von WhatsApp zu antworten. Die Agenten lesen diese Unterhaltungen beim Nachfassen ebenfalls mit.

![Die WhatsApp-Seite mit Unterhaltungen, die auf eine Antwort warten](https://static-docs.nocobase.com/v3/apps/crm/whatsapp.webp)

<span id="connect-a-number"></span>
## Nummer verbinden

Ein Administrator verbindet Nummern über eine Meta-App:

1. Öffnen Sie **System settings › WhatsApp**.
2. Geben Sie auf der Registerkarte **Setup** das **App secret** der Meta-App ein und speichern Sie es.
3. Wählen Sie auf der Registerkarte **Numbers** die Schaltfläche **Add number**, tragen Sie **Phone number ID**, **WhatsApp Business Account ID** und **Access token** ein und wählen Sie den **Connection mode**:
   - **Coexistence** (empfohlen): Die Nummer bleibt in der WhatsApp-Business-App auf dem Smartphone nutzbar. Über die App gesendete Antworten werden ins CRM synchronisiert, und frühere Chats werden einmalig importiert.
   - **Cloud API only**: Die Nummer kann nicht mehr in der Smartphone-App genutzt werden.
4. Kehren Sie auf **Setup** zurück, kopieren Sie unter **Webhook** die **Callback URL** und das **Verify token** in die Meta-App und abonnieren Sie `messages`. Bei einer Coexistence-Nummer abonnieren Sie zusätzlich `smb_message_echoes` und `history`.

Sie können mehrere Nummern verbinden. Die Liste zeigt für jede Nummer die Qualitätsbewertung, das Nachrichtenlimit und die letzte Zustellung an; **Check** testet die Verbindung. Unter **Processing** auf der Registerkarte **Setup** sehen Sie, ob eingehende Zustellungen verarbeitet werden, und können fehlgeschlagene Zustellungen erneut versuchen. Eine Nummer mit vorhandenen Unterhaltungen lässt sich nicht entfernen. Handelt es sich nur um eine Testnummer, kann ein Administrator zunächst im Menü jeder Unterhaltung **Delete conversation** wählen und anschließend die Nummer entfernen. Eine gelöschte Unterhaltung lässt sich nicht wiederherstellen – führen Sie dies daher niemals bei echten Kundenunterhaltungen aus.

![Die WhatsApp-Seite unter System settings mit der Liste der verbundenen Nummern](https://static-docs.nocobase.com/v3/apps/crm/whatsapp-settings.webp)

## Unterhaltungen mit Datensätzen verknüpfen

Stimmt die Telefonnummer eines Kunden exakt mit einem Lead oder einem Kontakt überein, wird die Unterhaltung automatisch verknüpft. Alle übrigen Unterhaltungen erscheinen unter **Unlinked**. Öffnen Sie eine davon für folgende Aktionen:

- **Link to record**: Verknüpft die Unterhaltung mit einem Lead oder Kontakt. Nachrichten eines Kontakts erscheinen auch bei dessen Firma und Deals.
- **New lead**: Legt aus dem Chat einen neuen Lead an und verknüpft ihn.
- **Not a customer** oder **Mark as spam** sowie **Restore**, um beides rückgängig zu machen.

Bei mehreren Nummern filtern Sie die Liste über **All numbers** nach einzelnen Nummern.

## Antworten

Innerhalb von 24 Stunden nach der letzten Nachricht des Kunden können Sie eine Antwort schreiben oder eine Datei bis 20 MB anhängen. Das Antwortfeld zeigt an, wie viel Zeit vom Fenster noch verbleibt, und jede Nachricht zeigt den Status (gesendet, zugestellt, gelesen). Zum Antworten ist die Berechtigung **Send WhatsApp messages** erforderlich, über die beide Vertriebsrollen verfügen.

Solange noch niemand geantwortet hat, zeigt die Unterhaltung **Awaiting reply** sowie die Anzahl der Nachrichten an, die seit der letzten Antwort Ihres Teams eingegangen sind.

## WhatsApp an einem Datensatz

Die Registerkarte **WhatsApp** eines Leads, Kontakts, einer Firma oder eines Deals zeigt die zugehörigen Unterhaltungen an; die Zahl auf der Registerkarte gibt die Anzahl der Nachrichten an. Bei mehreren Kontakten wechseln Sie oben zwischen ihnen. **Open conversation** öffnet die Unterhaltung zum Antworten. Jede Unterhaltung fügt einen Eintrag zur Zeitleiste hinzu und zählt als Kundenkontakt.

![Die Registerkarte WhatsApp einer Firma mit der Unterhaltung eines Kontakts](https://static-docs.nocobase.com/v3/apps/crm/company-whatsapp.webp)

30 Minuten nach der letzten Nachricht des Kunden werden der Lead sowie die offenen Deals des Kunden nachgefasst; siehe [Lead follow-up](lead-follow-up.md) und [Opportunity follow-up](opportunity-follow-up.md). Beim Nachfassen werden bis zu 30 Nachrichten aus den letzten 180 Tagen gelesen.

Alle Personen, die einen Datensatz sehen dürfen, sehen auch dessen Unterhaltungen. Nicht verknüpfte Unterhaltungen sind für alle sichtbar, die die WhatsApp-Seite öffnen können.

## Noch nicht unterstützt

- Versand von Vorlagennachrichten außerhalb des 24-Stunden-Fensters. Bei einer Coexistence-Nummer antworten Sie stattdessen auf dem Smartphone.
- Nachrichten an Kunden, die nur über einen Benutzernamen bekannt sind.
- Zuweisung einer Unterhaltung an eine bestimmte Person sowie Benachrichtigungen über neue Nachrichten.
