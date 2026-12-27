---
title: "Geschäftseinstellungen"
description: "Unternehmensweite Geschäftseinstellungen in NocoCRM für Administratoren: Währung, Zeitzone, KI-Arbeitssprache, Rückführung von Leads in den Pool sowie Fristen für Erinnerungen und stagnierende Datensätze."
---

Administratoren legen die unternehmensweiten Geschäftsregeln von NocoCRM unter **System settings › Business settings** auf zwei Tabs fest: **Defaults** und **Time limits**. Über das Zahnrad-Symbol oben rechts öffnen Sie die **System settings**.

<span id="defaults"></span>
## Standardwerte

![Der Tab Defaults in den Business settings](https://static-docs.nocobase.com/v3/apps/crm/settings.webp)

| Einstellung | Funktion |
| --- | --- |
| **Currency** | Standardwährung für neue Deals. |
| **Business timezone** | Zeitzone für Fälligkeiten, überfällige Aufgaben und die tägliche Prüfung. |
| **AI working language** | Die Sprache, in der die Agenten schreiben, wenn sie eigenständig arbeiten – frei wählbar aus den 12 unterstützten Oberflächensprachen. Siehe [KI-Arbeitssprache](agents.md#ai-working-language). |
| **Stalled leads return to the lead pool** | Prüft einmal täglich und gibt stagnierende Leads zurück in den Lead-Pool, nachdem die verantwortliche Person am Vortag benachrichtigt wurde. Standardmäßig deaktiviert. Siehe [Der Lead-Pool](leads.md#the-lead-pool). |

Die anfängliche Währung und Zeitzone richten sich nach der Standardsprache des Systems: Bei Englisch sind dies US-Dollar und US Eastern Time.

<span id="time-limits"></span>
## Fristen

| Einstellung | Standardwert | Verwendet für |
| --- | --- | --- |
| **Task reminder (minutes before)** | 30 | Erinnerungen für Aufgaben mit fester Uhrzeit |
| **Opportunity close reminder (days before)** | 7 | **Closing soon** in der Übersicht sowie die tägliche Prüfung |
| **New lead uncontacted after (days)** | 2 | Neue Leads, bei denen die tägliche Prüfung feststellt, dass sie nicht rechtzeitig kontaktiert wurden |
| **Lead and opportunity stall threshold (days)** | 7 | **Stalled leads** und **Stalled opportunities**, die Rückführung von Leads in den Pool sowie die tägliche Prüfung |
| **Company inactivity threshold (days)** | 14 | **Quiet companies** in der Übersicht |
| **Nurture review after (days)** | 90 | Zeitpunkt, zu dem ein Lead in der Pflegephase erneut geprüft wird, wenn der Kunde keinen Termin genannt hat |

Der integrierte [Geschäftsleitfaden](agents.md#business-guidance) nutzt dieselben Tageswerte.

## Wo Sie weitere Einstellungen finden

| Gewünschte Einstellung | Ort in den System settings |
| --- | --- |
| Zusätzliche Felder für Firmen und Kontakte | **Custom fields**; siehe [Benutzerdefinierte Felder](custom-fields.md) |
| Mitglieder, Rollen und Berechtigungen | **Users** und **Roles & permissions**; siehe [Rollen und Berechtigungen](roles-and-permissions.md) |
| Modelldienste, Skills, Geschäftsleitfaden und Nutzung | **AI**; siehe [Agenten verwalten](agents.md) |
| Benachrichtigungskanäle, Vorlagen und Versandprotokoll | **Notifications**; siehe [Posteingang](inbox.md#inbox) |
| E-Mail-Anbieter und Synchronisierungsstatus | **Mailboxes**; siehe [E-Mail](mail.md) |
| WhatsApp-Nummern | **WhatsApp**; siehe [WhatsApp](whatsapp.md#connect-a-number) |
| Freigaben deaktivieren oder blockierte Anträge lösen | **Approvals**; siehe [Freigaben](approvals.md#who-can-approve) |
| Farbschema und Darstellung der Oberfläche | **Appearance** |
