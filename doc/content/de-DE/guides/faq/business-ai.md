---
title: "Wie füge ich meiner Anwendung einen KI-Assistenten hinzu? Kann ich KI-Mitarbeiter wiederverwenden?"
deprecated: true
---

Das Agents-Plugin erweitert eine Geschäftsanwendung um KI-Konversationen, Modellanbindungen, Skills und Tool-Aufrufe. Es richtet sich an die Benutzer der Anwendung und erfüllt damit einen anderen Zweck als ein Coding-Agent, der Quellcode in Ihrem Entwicklungsverzeichnis bearbeitet. Siehe [Agents-Plugin](../../core/using-plugins/agents-and-knowledge/agents.md).

Registrieren Sie das Plugin, binden Sie Chat- und Verwaltungsoberflächen ein, konfigurieren Sie ein verfügbares Modell und legen Sie fest, welche Geschäftstools der Assistent aufrufen darf. Um beispielsweise Aufträge abzufragen, binden Sie ein Tool für Auftragsabfragen ein und begrenzen dessen Datenbereich anhand der tatsächlichen Identität des Aufrufers. Das Anbinden eines Modells gibt Geschäftsdaten nicht automatisch frei. Fügen Sie das [Wissensdatenbank-Plugin](../../core/using-plugins/agents-and-knowledge/knowledge.md) hinzu, wenn Wissensdokumente durchsucht und abgerufen werden sollen.

Die Konfiguration eines KI-Mitarbeiters aus NocoBase 2 lässt sich nicht einfach als V3-Plugin aktivieren. Übernehmen Sie dessen Aufgabenbereich und Prompts als fachliche Anforderungen, binden Sie Tools, Wissen und Berechtigungen jedoch über die V3-Schnittstellen neu an und überprüfen Sie sie. Gehen Sie nicht davon aus, dass bestehende Konfigurationen oder Gesprächsverläufe direkt importiert werden können.

Nach dem Deployment benötigt die Business-KI weiterhin Zugriff auf ihren Modelldienst sowie die zugehörige Konfiguration. Das Konto des Entwicklungs-Agenten konfiguriert nicht automatisch Modelle für die Produktivanwendung.
