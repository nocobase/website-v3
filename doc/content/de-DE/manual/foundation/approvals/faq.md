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

Der Antrag befindet sich möglicherweise nicht in einem für die Vorlage zugelassenen Status, oder Sie gehören nicht zum berechtigten Druckkreis. Bitten Sie einen Freigabe-Administrator, die [Druckeinstellungen](config.md#basisinformationen) im Designer zu prüfen.

## Freigabe-Administratoren

### „Approvals“ erscheint nicht in den Systemeinstellungen

Ihre Rolle benötigt sowohl Zugriff auf die Seite **Approvals** als auch mindestens eine Leseberechtigung. Siehe [Berechtigungen](manage.md#permissions).

### In der Community-Edition fehlt die Schaltfläche „New approval“

In Community erstellt und ändert ein [lokaler Agent](agent.md#freigaben-mit-einem-lokalen-agenten-konfigurieren) Freigaben direkt im Anwendungs-Repository. Um Freigaben innerhalb der Anwendung anzulegen, [installieren Sie Pro](quickstart.md#install-pro-optional).

### Abteilungen und Führungskräfte fehlen bei der Bearbeiterauswahl

Diese Optionen erscheinen, sobald das Abteilungs-Plugin aktiviert ist; der Antragsteller benötigt außerdem eine Primärabteilung. Direkte Führungskräfte setzen das Abteilungs-Plugin der Enterprise-Edition voraus. In der Community-Edition legt ein lokaler Agent diese Regeln im Freigabepaket fest, mit Pro lassen sie sich auch im Designer auswählen. Siehe [Bearbeiterregeln](nodes.md#freigabe).

### Beim Feldimport fehlt eine Tabelle

Bitten Sie eine Entwicklerin oder einen Entwickler, die Tabelle zu registrieren, und stellen Sie sicher, dass Sie Leserecht darauf besitzen. Systemtabellen wie Benutzer oder Dateien können nicht importiert werden.

### Warum kann ich diese Version nicht bearbeiten?

Für diese Version wurde bereits mindestens ein Antrag eingereicht, daher ist sie einschließlich ihrer Personen eingefroren. Klicken Sie im Kopf auf **Copy as new version** und bearbeiten Sie die Kopie (sowohl Community als auch Pro unterstützen das Kopieren einer genutzten Version zum Anpassen von Personen); siehe [Versionsstatus](config.md#versionskontrolle). Das direkte Bearbeiten einer aktiven, nicht eingefrorenen Version erfordert außerdem die Berechtigung **Publish approval flows**.

### Ich habe eine neue Version ausgerollt oder importiert – warum folgen neue Anträge noch der alten?

Nachdem eine neue Version in der Umgebung angekommen ist, muss ein Mensch sie noch aktiv umschalten. Drei Aktionen erfüllen jeweils einen eigenen Zweck:

- **Code ausrollen / Freigabepaket importieren**: legt lediglich eine Kandidatenversion an und beeinflusst die aktive Version nicht. Der Paketimport erfordert Pro.
- **Use this version**: ein Mensch aktiviert die neue Version; ab diesem Zeitpunkt folgen neu gestartete Anträge ihr.
- **Freigabe aktivieren**: erlaubt Benutzern das Starten von Anträgen, wechselt aber keine Versionen.

Prüfen Sie die Kandidatenversion und klicken Sie auf **Use this version**. Siehe [Wechseln und zurücksetzen](config.md#versionskontrolle).

### Wie prüfe ich vor der Aktivierung, welche Geschäftsdaten eine Version liest oder schreibt?

Der Pro-Bestätigungsdialog listet alle hinzugefügten oder entfernten Datenzugriffe auf. Erscheint ein Eintrag als Sternchen (`*`), klären Sie mit einem Entwickler, welche Daten genau betroffen sind.

### Nach einer Aufgabenübergabe erhält die ursprüngliche Person weiterhin neue Freigaben

Eine [Aufgabenübergabe](manage.md#task-handover) verschiebt ausschließlich bereits bestehende Aufgaben. Passen Sie zusätzlich die Rollen der Person an – und falls ein Ablauf sie direkt nennt, [ersetzen Sie sie auch dort](config.md#ablaufdesign).

## Fehlerbehebung bei Konfiguration und Start

### `config check` meldet, dass `approvals` kein bekannter Abschnitt ist

Der Konfigurationsabschnitt für Freigaben ist noch nicht registriert (`config set` meldet ebenfalls `UNKNOWN_KEY`). Führen Sie im Stammverzeichnis der Anwendung `pnpm nocobase plugin register approvals` (oder `pnpm nocobase plugin register approvals approvals-pro` für Pro) erneut aus, um den Konfigurationsabschnitt zu registrieren.

### Änderungen an `approvals` in `config.yml` zeigen keine Wirkung

Eine passende Umgebungsvariable `APPROVALS_*` (wie `APPROVALS_UI_PACKAGES` oder `APPROVALS_DIR`) ist in der Umgebung gesetzt und ersetzt den Wert aus `config.yml` vollständig. Aktualisieren oder entfernen Sie die Umgebungsvariable und starten Sie die Anwendung neu.

### Der Start schlägt mit `APPROVALS_… is set but empty` fehl

Die Umgebungsvariable ist mit einer leeren Zeichenkette definiert. Leere Werte übernehmen weder `config.yml` noch Standardwerte und verhindern den Start der Anwendung. Entfernen Sie die Variable oder setzen Sie einen gültigen Wert und starten Sie neu.

## Häufige Fehlercodes

Die folgende Tabelle listet Laufzeitfehlercodes auf, die im täglichen Betrieb, in der Administration oder beim Deployment auftreten können. Fehlercodes für das Erstellen von Freigabepaketen, Hook-Typprüfungen und die Kompilierung eigener Formularseiten finden Sie unter [Entwickeln › Entwicklungs- und Kompilierungsfehlercodes](../../../develop/app/approvals/cli.md#entwicklungs--und-kompilierungsfehlercodes).

| Fehlercode | Bedeutung und Maßnahme |
| --- | --- |
| `NOT_INITIATOR` / `NOT_PARTICIPANT` / `APPROVAL_DISABLED` | Außerhalb des Starterkreises, kein Beteiligter oder Betrachter des Antrags oder die Freigabe ist deaktiviert |
| `ACTION_NOT_ALLOWED` / `WITHDRAW_NOT_ALLOWED` / `COMMENT_REQUIRED` / `FIELD_NOT_WRITABLE` | Aktion am Knoten deaktiviert, Rückzugsregel verbietet das Zurückziehen, Pflichtkommentar fehlt oder schreibgeschütztes/verborgenes Feld übermittelt |
| `URGE_TOO_FREQUENT` / `DOCUMENT_CHANGED` / `APPROVAL_BUSY` | Innerhalb der letzten Stunde bereits erinnert (Pro), Antrag wurde von jemand anderem geändert (neu laden und wiederholen) oder Import bzw. Versionswechsel läuft |
| `NO_ASSIGNEE` | Kein Bearbeiter gefunden und die Richtlinie für vakante Bearbeiter steht auf Fehlschlagen; Rolle oder Bearbeiter ergänzen und erneut versuchen |
| `ENV_MISSING` / `ENV_UNUSED` | Einem Schritt fehlen Bearbeiter in dieser Umgebung (vor der Aktivierung zuweisen) oder die Personendatei enthält noch ungenutzte Einträge |
| `VERSION_ACTIVE` / `VERSION_FROZEN` | Die aktive Version kann nicht direkt von einem Agenten bearbeitet werden, und genutzte Versionen sind unveränderlich; zuerst als neue Version kopieren |
| `HOOK_REJECTED` / `HOOK_FAILED` | Eine Ereignisprüfung hat die Aktion abgelehnt, oder ein synchrones Ereignis bzw. eine externe Funktion ist fehlgeschlagen und wurde zurückgerollt |
| `CODE_NOT_ALLOWED` / `CONFIRMATION_REQUIRED` / `PERMISSION_DENIED` | Fehlende Berechtigung „Edit approval code“ oder andere erforderliche Berechtigung, oder ein Online-Agent hat einen bestätigungspflichtigen Befehl ausgeführt |
| `PARALLEL_INVALID` / `SUBFLOW_INVALID` / `NUMBERING_INVALID` | Weniger als zwei parallele Zweige, ungültige Zielfreigabe oder Feldzuordnung beim Unterablauf bzw. ungültiges Dokumentnummernformat |
| `REFERENCE_NOT_FOUND` / `PEOPLE_NOT_PORTABLE` | Referenzierte Abteilung oder Rolle fehlt in dieser Umgebung (blockiert die Aktivierung) oder `flow.json` nennt umgebungsspezifische Benutzer-/Abteilungs-IDs (Warnung) |
| `KEY_EXISTS` | Freigabeschlüssel ist bereits vergeben; wählen Sie einen anderen Schlüssel |
