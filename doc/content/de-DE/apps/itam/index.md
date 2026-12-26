---
title: "Über NocoITAM"
description: "NocoITAM ist ein Open-Source-System für IT-Asset-Management auf Basis von NocoBase 3. Es verwaltet Geräte, Lagerbestände und Softwarelizenzen von der Beschaffung bis zur Aussonderung – unterstützt von Agenten, die dem IT-Team bei der Prüfung von Bestellungen, dem Abgleich von MDM-Abweichungen und der Vorbereitung von Geräten für neue Mitarbeitende helfen."
---

<figure class="crm-banner itam-banner">
<div class="cb-text">
<img src="https://static-docs.nocobase.com/v3/apps/itam/nocoitam-logo.svg" alt="NocoITAM" width="152" height="22">
<p><span>Agenten bleiben dran.</span> <span>IT-Assets <b>in Ordnung</b>.</span></p>
</div>
<img class="cb-art" src="https://static-docs.nocobase.com/v3/apps/itam/nocoitam-banner.svg" alt="" width="640" height="340">
</figure>

NocoITAM ist ein **Open-Source-System für IT-Asset-Management** auf Basis von NocoBase 3. Es führt Geräte, Zubehör, Verbrauchsmaterial, Komponenten und Softwarelizenzen in einem einzigen Inventar zusammen – von der Beschaffung über Wareneingang, Zuweisung, Ausleihe, Reparaturen und Inventuren bis zur Aussonderung –, wobei für jeden Datensatz die vollständige Historie erhalten bleibt.

## Wie Agenten und Team die Arbeit teilen

| Die Agenten | Ihr Team |
| --- | --- |
| Prüfen bei jeder zur Freigabe eingereichten Bestellung oder Aussonderung, ob Lagerbestand oder ungenutzte Geräte den Bedarf decken, vergleichen frühere Preise sowie ähnliche Anfragen und geben eine Empfehlung samt formuliertem Kommentar ab | Freigeben oder ablehnen |
| Erstellen nach der nächtlichen Synchronisierung mit Intune und Jamf konkrete Maßnahmenpläne für Geräte mit Abweichungen zum Inventar und senden diese an den Geräteverantwortlichen oder die Asset-Manager | Die auszuführenden Schritte abhaken oder den Plan zurückstellen |
| Wandeln eingefügte oder hochgeladene Bestellanforderungen, Angebote und Lieferscheine strukturiert in eine Bestellung oder ein Wareneingangsformular um | Prüfen und anschließend speichern oder vereinnahmen |
| Wählen passende Geräte aus dem Lagerbestand für neue Mitarbeitende aus und begründen ihre Auswahl | Reservieren, zuweisen oder ein anderes Gerät auswählen |
| Diagnostizieren Reparatur- und Aussonderungsanträge, wägen anhand des Lieferantenangebots Reparatur gegen Ersatzbeschaffung ab und lesen Reparaturberichte sowie Recyclingzertifikate aus | Entscheiden, ob weiter repariert oder ausgesondert wird, und die Aussonderung durchführen |
| Ergänzen beim Anlegen eines Modells oder Softwareprodukts technische Spezifikationen und Support-Daten direkt aus dem Web | Prüfen und speichern |
| Beantworten Fragen im Chat und schlagen konkrete Änderungen vor | Den vorgeschlagenen Plan auf seiner Karte bestätigen |

Die Vorschläge der Hintergrund-Agenten warten in [To decide](inbox.md#to-decide) sowie direkt an den jeweiligen Datensätzen auf Sie – nichts wird geändert, bevor ein Mensch entscheidet. Was die Agenten über Ihr Unternehmen wissen, entnehmen sie dem [Geschäftsleitfaden](agents.md#business-guidance), den Ihr Administrator pflegt.

## Funktionsumfang von NocoITAM

- **Inventar**: [Geräte](devices.md), einzeln verwaltet; [Zubehör, Verbrauchsmaterial und Komponenten](stock.md), nach Stückzahl verwaltet; sowie [Software und Softwarelizenzen](entitlements.md) einschließlich unbefristeter Lizenzen und Abonnements.
- **Tagesgeschäft**: [Beschaffung](purchases.md) mit Freigaben, [Reparaturen](repairs.md), [Inventuren](audits.md) und [Aussonderungen](disposals.md).
- **Personen**: die jedem Mitarbeitenden zugeordneten Assets, die Ausstattung neuer Mitarbeitender sowie die Rücknahme von Assets bei ausscheidenden Mitarbeitenden; siehe [Personen, Ein- und Austritte](people.md).
- **Workbench und Berichte**: Risiken mit Handlungsbedarf, anstehende Aufgaben des Teams sowie zehn Berichte; siehe [Workbench und Berichte](workbench-and-reports.md).
- **Stammdaten**: Kategorien, Modelle, Softwareprodukte, Hersteller, Lieferanten, Standorte, Abteilungen und Personen; siehe [Stammdaten](master-data.md).
- **KI und Agenten**: die [Agenten](agents.md), der [Chat mit Asset Steward](assistant.md), die im Hintergrund arbeitenden Agenten [Approval assistant](approval-review.md), [Nachverfolgung von MDM-Abweichungen](mdm-follow-up.md) und [Onboarding-Vorschläge](onboarding-suggestions.md) sowie [AI organise](form-capture.md), das Dokumente direkt in Formulare überträgt.
- **Geräteverwaltungsplattformen**: Anbindung von Microsoft Intune und Jamf Pro mit Abgleich der dortigen Geräte gegen das Inventar über die Seriennummer; siehe [Intune und Jamf anbinden](device-sync.md).
- **Administration**: [Rollen und Berechtigungen](roles-and-permissions.md), [Geschäftseinstellungen](settings.md), [Import und Export](import-and-export.md) sowie [Demodaten](demo-data.md).

Drücken Sie auf einer beliebigen Seite ⌘K (Strg+K unter Windows), um sämtliche Datensätze zu durchsuchen.

NocoITAM läuft selbst gehostet auf Ihrem eigenen Server und nutzt das KI-Modell Ihrer Wahl. Da es eine NocoBase-Anwendung ist, können Sie es wie jede andere NocoBase-Anwendung anpassen – in [Studio](../../studio/index.md) oder mithilfe eines Coding-Agenten; siehe [Entwicklungsübersicht](development.md).

## Online ausprobieren

In der [Online-Demo](https://solutions.nocobase.com/itam/) läuft NocoITAM mit Demodaten. Sie werden automatisch angemeldet; die Daten sind schreibgeschützt und werden täglich zurückgesetzt.

Um Ihr eigenes NocoITAM bereitzustellen, lesen Sie [Erste Schritte](get-started.md).
