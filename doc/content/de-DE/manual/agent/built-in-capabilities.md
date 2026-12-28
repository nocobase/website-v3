---
title: Integrierte Funktionen wiederverwenden und anpassen
metaDescription: Erfahren Sie, wie Coding-Agenten aus rein fachlichen Prompts automatisch integrierte NocoBase-Funktionen wiederverwenden, wie Sie die Wiederverwendung in den Systemeinstellungen prüfen und wie Sie Standardfunktionen lokal anpassen.
---

Wenn Sie auf NocoBase entwickeln, müssen Sie **weder** Plugin-Namen auswendig lernen noch Datenbanktabellen, APIs oder interne Module in Ihren Prompts erwähnen. Beschreiben Sie einfach den fachlichen Bedarf in natürlicher Sprache – Ihr Coding-Agent bindet das Fundament automatisch ein.

## Automatische Wiederverwendung

NocoBase liefert Projektkonventionen und Skills mit. Beschreiben Sie Ihre Geschäftsregeln ganz normal, und Ihr Coding-Agent verknüpft sie mit den passenden Modulen des Fundaments:

| Ihre fachliche Anforderung | Wiederverwendete integrierte Funktion | Ihr Nutzen im Produktivbetrieb |
| --- | --- | --- |
| Vertriebsmitarbeiter sehen nur eigene Aufträge; Vertriebsleiter sehen alle und geben sie frei (sensible Aktion) | [Rollen & Berechtigungen](../foundation/roles-and-permissions.md) | Berechtigungen erscheinen in den Systemeinstellungen und greifen einheitlich in UI, Business-Agenten und CLI – anpassbar ohne Codeänderung |
| Vertriebsmitarbeiter bei Auftragsfreigabe benachrichtigen, optional zusätzlich per E-Mail oder Messenger | [Benachrichtigungen](../foundation/notifications.md) | Hinweise landen im Posteingang (**Inbox**) in der oberen Leiste; Administratoren bearbeiten Vorlagen, konfigurieren Kanäle, prüfen Protokolle und wiederholen Zustellungen |
| Anhänge an Aufträgen und Verträgen hochladen, in der Vorschau anzeigen und berechtigungsgeprüft abrufen | [Dateispeicher](../foundation/file-storage.md) | Später per Konfiguration von lokalem Speicher auf S3 oder OSS umstellbar, ohne den fachlichen Code anzufassen |
| Jeden Morgen überfällige Aufträge prüfen und Verantwortliche warnen | [Geplante Aufgaben](../foundation/schedules.md) | Administratoren sehen Zeitpläne, Ausführungsprotokolle, manuelle Auslösung, Wiederholungen und Pausen-Schalter an einer zentralen Stelle |

## Wiederverwendung stichprobenartig prüfen

Im regulären Entwicklungsbetrieb binden Coding-Agenten integrierte Funktionen über Skills automatisch ein. Dennoch können **gelegentliche Modell-Halluzinationen oder lange Gesprächskontexte** dazu führen, dass ein Agent ein integriertes Modul übergeht und eine vereinfachte Eigenlösung baut. Ein kurzer Blick in **System settings** während der Abnahme deckt dies sofort auf – ganz ohne Code zu lesen:

| Funktionsbereich | Erwartete Nutzung der integrierten Funktion | Warnsignal zur Nachbesserung |
| --- | --- | --- |
| **Berechtigungen & Datenbereiche** | Seiten und Aktionen erscheinen unter **Roles & permissions**, und Konten ohne Admin-Rechte bleiben sauber eingeschränkt | Es wurde nur eine Schaltfläche im Frontend ausgeblendet; keine entsprechenden Fachaktionen in den Rollen |
| **Benachrichtigungen** | Vorlage erscheint unter **Notifications › Notification templates** und liefert in den Posteingang (**Inbox**) der oberen Leiste | Es wurde eine eigene Benachrichtigungstabelle oder ein Popup ohne Eintrag in den Benachrichtigungseinstellungen erstellt |
| **Anhänge** | Eintrag erscheint unter **File storage › Features** mit Speicherziel und Zugriffsrichtlinie | Dateien werden direkt in ein nicht verwaltetes Verzeichnis außerhalb des Dateispeichers geschrieben |
| **Geplante Aufgaben** | Aufgabe erscheint unter **Schedules** mit Cron-Regel, Ausführungsverlauf und Aktivierungsschalter | Ein interner In-Process-Timer läuft unsichtbar für Administratoren |

![Automatisch registrierte fachliche Benachrichtigungsvorlagen unter „System settings › Notifications › Notification templates“](https://static-docs.nocobase.com/v3/manual/agent/verify-notifications-v2.webp)

![Registrierte Anhangstabellen, Speicherziele und Zugriffsrichtlinien unter „System settings › File storage › Features“](https://static-docs.nocobase.com/v3/manual/agent/verify-file-storage-v2.webp)

Wenn eine Funktion oberflächlich funktioniert, aber in **System settings** fehlt, fordern Sie die Korrektur einfach in natürlicher Sprache an:

```prompt
Die Erinnerung für die Auftragsfreigabe ist nicht an das integrierte Benachrichtigungszentrum angebunden. Entferne die eigene Benachrichtigungslösung und nutze das integrierte Benachrichtigungssystem der Anwendung, damit Administratoren Vorlagen und Kanäle in den System settings verwalten können.
```

## Optionale Funktionen bei Bedarf aktivieren

Über die Standardmodule hinaus enthält NocoBase optionale Plugins wie Freigaben, Wissensdatenbank, Vorlagendruck und Audit-Logs. Beschreiben Sie einfach den fachlichen Bedarf gegenüber Ihrem Coding-Agenten, damit er das passende Plugin aktiviert. Welche Plugins aktiviert oder verfügbar sind, sehen Sie jederzeit unter [Plugins](../foundation/plugins.md).

## Lokale Anpassung (Eject)

Integrierte Funktionen laufen sofort einsatzbereit, setzen Ihnen aber keine Grenzen bei individuellen Anforderungen. Wenn eine Standardansicht oder API angepasst werden muss – etwa um die Benutzertabelle um eine Personalnummer zu erweitern –, bearbeiten Sie niemals `node_modules`. Bitten Sie stattdessen Ihren Coding-Agenten, gezielt nur diese Einheit anzupassen:

```prompt
Ergänze die Benutzerliste und den Bearbeitungs-Drawer um ein Feld für die Personalnummer, indem du ausschließlich die Benutzeroberfläche der Benutzerverwaltung per Eject auslagerst, sodass alle übrigen integrierten Funktionen weiterhin regulär aktualisiert werden können.
```

Der Agent lagert ausschließlich diese eine Seite oder API-Route in Ihr Repository aus, sodass Sie sie frei weiterentwickeln können, während der Rest des Fundaments weiterhin reibungslos mit NocoBase aktualisiert wird.

## Nächste Schritte

- Aktivierte, vorinstallierte und kommerzielle Plugins prüfen: [Plugins](../foundation/plugins.md)
- Wiederverwendbare Prompts für Anforderungen, Abnahme und Upgrades kopieren: [Häufige Prompts](prompts.md)
- Entwicklerreferenz zu `plugin eject`-Verträgen und Upgrade-Kompatibilität: [Entwickeln › Quellcode-Anpassung](../../develop/plugins/delivery/source-customization.md)
