---
title: Erste Geschäftsfunktion entwickeln
metaDescription: Beschreiben Sie Ihrem Coding-Agenten ein Modul für Kundenaufträge in natürlicher Sprache und prüfen Sie anschließend Oberfläche, Datenbankschema, Rollenberechtigungen und Benachrichtigungen in der laufenden Anwendung.
---

Sobald Ihre Anwendung läuft, öffnen Sie Ihren Coding-Agenten im Projektverzeichnis und beschreiben Ihre erste Funktion in klarer Fachsprache. Das folgende Beispiel anhand von **Kundenaufträgen (Sales Orders)** zeigt den gesamten Ablauf von der Anforderung bis zur Abnahme.

## Anfordern und umsetzen

### Geschäftsregeln beschreiben und Plan prüfen

Konzentrieren Sie sich darauf, **wer die Funktion nutzt, welche Daten erfasst werden und welche Berechtigungen oder Benachrichtigungen gelten**. Sie müssen weder Datenbanktabellen noch API-Pfade oder interne Plugins benennen. Bitten Sie den Agenten zunächst um einen Entwurfsplan:

```prompt
Erstelle eine Funktion für Kundenaufträge (Sales Orders):
- Jeder Auftrag umfasst Auftragsnummer, Kunde, Auftragswert, Rabattprozentsatz, Status (Entwurf, In Freigabe, Freigegeben, Versendet, Abgeschlossen), Vertriebsmitarbeiter, Niederlassung und Auftragsdatum.
- Unterstütze Status-Tabs, eine Suche nach Auftragsnummer oder Kunde sowie einen Filter nach Niederlassung.
- Vertriebsmitarbeiter dürfen Aufträge anlegen, aber nur ihre eigenen Aufträge sehen und bearbeiten; Vertriebsleiter dürfen alle Aufträge einsehen und freigeben (Freigabe als sensible Aktion kennzeichnen).
- Sobald eine Freigabeentscheidung getroffen wird, soll der zuständige Vertriebsmitarbeiter eine In-App-Benachrichtigung erhalten.

Stelle zuerst den Entwurfsplan vor und warte auf meine Bestätigung, bevor du Code schreibst.
```

### Umsetzung durch den Coding-Agenten

Prüfen Sie die vorgeschlagenen Felder, Rollenbereiche und Schutzmaßnahmen für sensible Aktionen und geben Sie den Plan frei. Der Agent liest `AGENTS.md` sowie die Projekt-Skills und erstellt Migrationen, APIs, UI-Seiten, Berechtigungsregeln, Benachrichtigungsanbindung und Tests – dabei nutzt er das integrierte Anwendungsgerüst, die Authentifizierung, die Zugriffssteuerung und den Posteingang von NocoBase automatisch mit.

## In der laufenden Anwendung prüfen

Prüfen Sie das Ergebnis immer direkt im Browser, statt sich allein auf die Zusammenfassung des Agenten zu verlassen:

### Fachseite und Datenbankschema prüfen

1. Laden Sie die Anwendung neu und öffnen Sie **Orders** im linken Menü. Prüfen Sie Tabelle, Status-Tabs, Suche, Niederlassungsfilter und den Ablauf hinter **New order**.

![Seite „Orders“ im Hauptmenü mit Status-Tabs, Suche, Niederlassungsfilter und Schaltfläche „New order“](https://static-docs.nocobase.com/v3/manual/start/first-feature-orders-v2.webp)

2. Öffnen Sie **System settings › Database**, wählen Sie die Tabelle `orders` aus und kontrollieren Sie, ob Primärschlüssel, eindeutige Auftragsnummer, Standardwerte (`draft`, `0`) und Feldtypen dem Plan entsprechen.

![Prüfung von logischer Definition, Primärschlüssel, eindeutigem Index und Standardwerten der Tabelle „orders“ im Datenbank-Explorer](https://static-docs.nocobase.com/v3/manual/start/first-feature-db-v2.webp)

### Rollen und zeilenbezogene Datenbereiche prüfen

Öffnen Sie **System settings › Roles & permissions** und wählen Sie die Rolle für Vertriebsmitarbeiter (`sales_rep`):

- Prüfen Sie unter **Page access**, dass **Orders** freigegeben ist und die Administratoreinstellungen deaktiviert bleiben.
- Prüfen Sie unter **Business operations**, dass **Orders › View** auf **Records I Own** (nur eigene Datensätze) eingeschränkt ist, **Edit** auf **Same as view** steht und **Approve** als **Sensitive** markiert sowie deaktiviert ist.

![Prüfung der Aktionen unter „Orders“ und des Bereichs „Records I Own“ für die Rolle „sales_rep“ unter „Business operations“](https://static-docs.nocobase.com/v3/manual/start/first-feature-roles-v2.webp)

Melden Sie sich mit einem echten Vertriebsmitarbeiter-Konto an und bestätigen Sie, dass **System settings** ausgeblendet ist, nur die eigenen Aufträge erscheinen und fremde Aufträge weder geöffnet noch freigegeben werden können.

### Integrierte Benachrichtigungen bestätigen

Öffnen Sie **System settings › Notifications › Notification templates**, um zu prüfen, dass die neue Benachrichtigungsvorlage automatisch registriert wurde. Lösen Sie eine Freigabeentscheidung aus, melden Sie sich anschließend als Vertriebsmitarbeiter an und prüfen Sie im Posteingang (**Inbox**) in der oberen Leiste, ob die Nachricht mit funktionierendem Direktlink ankommt.

## Nächste Schritte

- Erfahren Sie, wie Sie mit HTML-Prototypen, konkretem Feedback und modellübergreifenden Reviews iterieren: [Kontinuierliche Entwicklung und Zusammenarbeit](../agent/workflow.md)
- Sehen Sie, wie Sie die Wiederverwendung integrierter Funktionen prüfen und Standardseiten lokal anpassen: [Integrierte Funktionen wiederverwenden und anpassen](../agent/built-in-capabilities.md)
- Nutzen Sie bewährte Vorlagen für den Alltag: [Häufige Prompts](../agent/prompts.md)
