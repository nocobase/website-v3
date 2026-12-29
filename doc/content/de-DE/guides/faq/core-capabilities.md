---
title: "Besteht NocoBase 3 nur aus Skills? Muss ich Benutzer, Organisationen und Berechtigungen selbst bauen?"
deprecated: true
---

NocoBase Core stellt die Anwendungslaufzeit, Basisbibliotheken wie die Datenbankschicht sowie Plugins für Authentifizierung, Benutzer, Autorisierung, Dateien und Benachrichtigungen bereit. Skills leiten einen Agenten dabei an, diese Funktionen korrekt zu nutzen. Die laufende Anwendung basiert weiterhin auf Core und ist weit mehr als eine Sammlung von Prompts.

Die Standardvorlage registriert die Plugins für Authentifizierung, Benutzer und Autorisierung und enthält vorbereitete Verwaltungsmodule für Benutzer und Rollen. Binden Sie die Verwaltungsseiten im Zuge der Anwendungsentwicklung ein. Anmeldung und Autorisierung müssen Sie nicht neu entwickeln; wohl aber müssen Sie Geschäftsoperationen und Datenbereiche definieren und serverseitig in Ihren APIs durchsetzen. Die Regel „Vertriebsmitarbeiter dürfen nur ihre eigenen Kunden bearbeiten“ muss beispielsweise den Datenzugriff auf dem Server einschränken und darf nicht lediglich Schaltflächen ausblenden. Siehe [Authentifizierung, Berechtigungen und Datenbereiche](../../core/developing-apps/authentication-and-permissions.md).

Benutzer und Rollen ersetzen noch keine vollständige Organisationsstruktur. Modellieren Sie Abteilungen, Positionen, abteilungsübergreifende Zusammenarbeit und die zugehörigen Datenbereiche passend zu Ihrem Unternehmen oder integrieren Sie ein bestehendes Organisationssystem. Gehen Sie nicht davon aus, dass eine neue Anwendung dieselben Abteilungsverwaltungsfunktionen wie NocoBase 2 mitbringt.

Eine Übersicht über verfügbare Funktionen und deren Aktivierung finden Sie im [Plugin-Verzeichnis](../../core/reference/plugins.md) und unter [Plugins verwalten](../../core/developing-apps/manage-plugins.md).
