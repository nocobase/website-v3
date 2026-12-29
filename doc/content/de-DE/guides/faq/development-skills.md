---
title: "Muss ich für jede Aufgabe einen Skill auswählen? Was passiert bei Konflikten mit eigenen Skills?"
deprecated: true
---

In der Regel können Sie die fachliche Anforderung beschreiben, ohne jedes Mal manuell einen Skill auszuwählen. Ihr Coding-Agent muss Skill-Erkennung unterstützen und die Skills des Projekts lesen können. Eine automatische Auswahl ist jedoch nicht garantiert. Falls der Agent Projektkonventionen übersieht, weisen Sie ihn ausdrücklich an, die `AGENTS.md` des Projekts sowie den jeweiligen Skill zu lesen, und prüfen Sie das Ausführungsprotokoll.

V3-Anwendungen nutzen den projektlokalen Skill `nocobase-app-development` als zentralen Entwicklungseinstieg. No-Code-Plattform-Skills wie `nocobase-data-modeling` und `nocobase-ui-builder` dürfen nicht direkt auf eine V3-Core-Anwendung angewendet werden. Die aktuelle Anwendungsvorlage schließt global installierte NocoBase-2-Skills ausdrücklich aus. Siehe [Erste Anwendung entwickeln](../../getting-started/develop-your-first-app.md).

Eigene Skills können Geschäftsregeln, Designkonventionen und Abnahmekriterien ergänzen. Treten Widersprüche zwischen Anweisungen auf, prüfen Sie deren Versionen und Aufgabenbereiche und folgen Sie der Anweisungshierarchie Ihres Agenten. Es gibt keine allgemeine Regel, nach der NocoBase-Skills immer Vorrang haben. Pflegen Sie abgestimmte Teamregeln in projekteigenen Richtlinien, statt Skills zu bearbeiten, die durch die Synchronisierung von Abhängigkeiten erzeugt wurden.

In Studio werden globale, projektbezogene und Repository-Skills kombiniert, wobei bei identischem Skill-Namen der spezifischere Geltungsbereich Vorrang hat. Diese Einbindungsregel löst Widersprüche zwischen verschiedenen Skills jedoch nicht automatisch auf. Siehe [Studio-Skills](../../studio/project/skills.md).
