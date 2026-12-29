---
title: "Wie integriere ich bestehende Java-, Spring-Boot- oder andere Geschäftssysteme?"
deprecated: true
---

Behalten Sie Ihre bestehenden Systeme bei und lassen Sie eine Core-Anwendung deren APIs aufrufen, um Geschäftsseiten oder neue Funktionen zu ergänzen. So kann Spring Boot beispielsweise weiterhin die Qualitäts- und Anlagenservices verantworten, während die NocoBase-Anwendung Daten anzeigt, Aktionen übermittelt und Benutzerinteraktionen zusammenführt. Wo Integrationen umgesetzt werden, erfahren Sie unter [Serverseitige Services](../../core/developing-apps/server-business-services.md).

Nutzen Sie für Schreibvorgänge, die dem Originalsystem gehören, bevorzugt dessen API, damit Validierungen, Transaktionen und Geschäftsprozesse erhalten bleiben. Definieren Sie Kontenzuordnung, Berechtigungen, Wiederholungsversuche und die Behandlung doppelter Übermittlungen systemübergreifend. Eine lokale Datenbanktransaktion in NocoBase kann einen Aufruf eines externen Dienstes nicht automatisch einschließen.

Für den direkten Zugriff auf eine bestehende Datenbank verwenden Sie eine Verbindung mit `schemaManagement: 'external'`, sodass das ursprüngliche System die Hoheit über das Schema behält. `external` bedeutet nicht schreibgeschützt: Datenbank-Zugangsdaten und Anwendungsberechtigungen legen weiterhin den tatsächlichen Zugriff fest. Siehe [Bestehende Datenbank verbinden](../../core/developing-apps/existing-databases.md).

Eine bestehende Identitätsplattform lässt sich über den Erweiterungsmechanismus der [Authentifizierung](../../core/using-plugins/authentication/sign-in.md) anbinden, indem Anmeldung und Kontenzuordnung für das jeweilige Protokoll implementiert werden. Eine gemeinsame Identität synchronisiert fachliche Berechtigungen nicht automatisch; legen Sie die Autorisierungsgrenzen auf beiden Seiten klar fest.
