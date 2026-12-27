---
title: FAQ
description: Häufige Fragen von Antragstellenden, Bearbeitern und Freigabe-Administratoren sowie konkrete Lösungen.
---

## Antragstellende und Bearbeiter

### Eine Freigabe fehlt unter „Start an approval“

Die Freigabe ist noch nicht aktiviert, oder Sie gehören nicht zum berechtigten Starterkreis. Wenden Sie sich an einen Freigabe-Administrator.

### Ein Entwurf meldet, die Freigabe wurde aktualisiert

Für die Freigabe gilt inzwischen eine neue Version. Ergänzen Sie neu hinzugekommene Angaben wie im Hinweis beschrieben; dort aufgeführte veraltete Inhalte werden nicht mehr übermittelt.

### Ändern sich frühere Anträge, wenn ein verknüpfter Geschäftsdatensatz später geändert wird?

Nein. Beim Einreichen speichert der Antrag den Zustand des ausgewählten Datensatzes zu genau diesem Zeitpunkt, und die Bearbeiter sehen diesen Snapshot. Spätere Änderungen am Geschäftsdatensatz wirken sich nicht auf bereits eingereichte Anträge aus.

### Warum kann ich einen Antrag nicht zurückziehen?

Möglicherweise lässt die Freigabe kein Zurückziehen zu, oder jemand hat den Antrag bereits bearbeitet – auch eine Übergabe oder das Hinzufügen eines Mitzeichners zählt als Bearbeitung. Fahren Sie mit der Maus über die Schaltfläche, um den Grund anzuzeigen. Die genauen Regeln finden Sie unter [Zurückziehen oder stornieren](center.md#withdraw-or-cancel).

### Die Erinnerungs-Schaltfläche ist nicht verfügbar

Erinnerungen sind Teil von Pro. Ein Antrag kann höchstens einmal pro Stunde erinnert werden und nach seinem Abschluss gar nicht mehr.

### Es erscheint die Meldung, der Antrag wurde geändert

Jemand anderes hat den Vorgang zuerst bearbeitet. Laden Sie die Seite neu und versuchen Sie es erneut; Ihr bereits eingegebener Kommentar bleibt erhalten.

### Warum hat jemand anderes einen mir zugewiesenen Antrag bearbeitet?

Eventuell haben Sie eine Vertretung eingerichtet, oder ein Administrator hat diesen Schritt weitergeleitet bzw. Ihre offenen Aufgaben übergeben. Das Aktivitätsprotokoll des Antrags weist die genaue Aktion aus.

### Eine Unternehmens-Druckvorlage fehlt

Der Antrag befindet sich möglicherweise nicht in einem für die Vorlage zugelassenen Status, oder Sie gehören nicht zum berechtigten Druckkreis. Bitten Sie einen Freigabe-Administrator, die [Druckeinstellungen](designer.md#basic-information) im Designer zu prüfen.

## Freigabe-Administratoren

### „Approvals“ erscheint nicht in den Systemeinstellungen

Ihre Rolle benötigt sowohl Zugriff auf die Seite **Approvals** als auch mindestens eine Leseberechtigung. Siehe [Berechtigungen](manage.md#permissions).

### In der Community-Edition fehlt die Schaltfläche „New approval“

In Community erstellt und ändert ein [lokaler Agent](design-with-agent.md#local-orchestration-and-review) Freigaben direkt im Anwendungs-Repository. Um Freigaben innerhalb der Anwendung anzulegen, [installieren Sie Pro](quickstart.md#install-pro-optional).

### Abteilungen und Führungskräfte fehlen bei der Bearbeiterauswahl

Diese Optionen sind Teil von Pro und setzen zusätzlich das Abteilungs-Plugin voraus. Siehe [Bearbeiterregeln](designer.md#handler-rules).

### Beim Feldimport fehlt eine Tabelle

Bitten Sie eine Entwicklerin oder einen Entwickler, die Tabelle zu registrieren, und stellen Sie sicher, dass Sie Leserecht darauf besitzen. Systemtabellen wie Benutzer oder Dateien können nicht importiert werden.

### Warum kann ich diese Version nicht bearbeiten?

Für diese Version wurde bereits mindestens ein Antrag eingereicht, daher müssen Änderungen in einer neuen Version erfolgen. Siehe [Versionsstatus](versions.md#version-states).

### Ich habe eine neue Version ausgerollt oder importiert – warum folgen neue Anträge noch der alten?

Nachdem eine neue Version in der Umgebung angekommen ist, muss ein Mensch sie noch aktiv umschalten. Drei Aktionen erfüllen jeweils einen eigenen Zweck:

- **Code ausrollen / Freigabepaket importieren**: legt lediglich eine Kandidatenversion an und beeinflusst die aktive Version nicht. Der Paketimport erfordert Pro.
- **Use this version**: ein Mensch aktiviert die neue Version; ab diesem Zeitpunkt folgen neu gestartete Anträge ihr.
- **Freigabe aktivieren**: erlaubt Benutzern das Starten von Anträgen, wechselt aber keine Versionen.

Prüfen Sie die Kandidatenversion und klicken Sie auf **Use this version**. Siehe [Wechseln und zurücksetzen](versions.md#switch-and-roll-back).

### Wie prüfe ich vor der Aktivierung, welche Geschäftsdaten eine Version liest oder schreibt?

Der Pro-Bestätigungsdialog listet alle hinzugefügten oder entfernten Datenzugriffe auf. Erscheint ein Eintrag als Sternchen (`*`), klären Sie mit einem Entwickler, welche Daten genau betroffen sind.

### Nach einer Aufgabenübergabe erhält die ursprüngliche Person weiterhin neue Freigaben

Eine [Aufgabenübergabe](manage.md#task-handover) verschiebt ausschließlich bereits bestehende Aufgaben. Passen Sie zusätzlich die Rollen der Person an – und falls ein Ablauf sie direkt nennt, [ersetzen Sie sie auch dort](designer.md#replace-a-person).
