---
title: Zuverlässige Enterprise-Anwendungen mit NocoBase 3 entwickeln
metaDescription: NocoBase Core ist das Open-Source-Fundament für die Entwicklung und den Betrieb von Geschäftssystemen mit KI, und NocoBase Studio ist die Governance-Plattform, auf der Menschen und Agenten gemeinsam entwickeln.
deprecated: true
---

## Einführung

Wenn Sie ein Geschäftssystem per Vibe-Coding von einem Agenten erstellen lassen, steht die erste Version meist schnell – und dann treten diese Probleme auf:

1. Berechtigungen, Workflows, Freigaben und andere grundlegende Fähigkeiten müssen von Grund auf neu gebaut werden und sind oft unzuverlässig oder fehleranfällig.
2. Ein neues Modell, eine andere Person oder eine neue Sitzung bringt jeweils einen eigenen Programmierstil mit, sodass die Architektur nach und nach aus dem Ruder läuft.
3. Laufen viele Issues parallel, kommen Menschen nicht mehr hinterher, die Rückfragen und Änderungen der Agenten zu prüfen und zu bestätigen.
4. Anforderungskontext, Geschäftsregeln und gewonnene Erfahrungen sind über einzelne Sitzungen verstreut und gehen verloren, sobald Personen oder Agenten wechseln.

Um genau diese Probleme zu lösen, führt NocoBase 3 [NocoBase Core](https://www.nocobase.com/core/) und [NocoBase Studio](https://www.nocobase.com/studio/) ein. Damit können Unternehmen im Zeitalter der KI-Agenten schnell ihre eigenen Enterprise-Anwendungen entwickeln und gleichzeitig die oben genannten Schwierigkeiten vermeiden. Am Beispiel eines IT-Asset-Managements führt dieses Tutorial durch den gesamten Ablauf – von der Einrichtung der Umgebung über Entwicklung und Deployment mit Core bis zur Teamzusammenarbeit in Studio. Wenn Sie lediglich in 15 Minuten Ihre erste laufende Anwendung sehen möchten, starten Sie mit [Ihre erste Anwendung entwickeln](../getting-started/develop-your-first-app.md).

## Core: das Open-Source-Fundament für die Entwicklung und den Betrieb von Geschäftssystemen mit KI

**Gemeinsame Basisfunktionen müssen nicht neu entwickelt und geprüft werden.** Über 30 bewährte Fähigkeiten – darunter Benutzer und Berechtigungen, Daten und Dateien, Workflows und Freigaben, Nachrichten sowie KI und Agenten – sind sofort einsatzbereit und werden von NocoBase laufend gepflegt und weiterentwickelt. Eine Übersicht der Funktionen finden Sie unter [NocoBase Core](../core/using-plugins/overview.md).

**Eine einheitliche Architektur und feste Konventionen.** Jede neue Anwendung bringt eine feste Projektstruktur mit, in der Seiten, APIs, Migrationen und Tests jeweils ihren klaren Platz haben. `AGENTS.md` sowie die mit den Paketen ausgelieferten Skills legen fest, wohin Fachcode gehört und welche Funktionen direkt übernommen werden. Unabhängig von Person, Modell oder Sitzung entwickelt der Agent stets nach denselben Regeln. Siehe [Projektstruktur](../core/developing-apps/project-structure.md).

Welche Core-Fähigkeiten eine Anwendung nutzt, sehen Sie unter **System settings › App foundation**. Siehe [App foundation](../core/using-plugins/application-support/foundation.md).

![App foundation: die Core-Fähigkeiten, die die Anwendung nutzt](https://static-docs.nocobase.com/20261030-itam-lite-ego-preview-foundation-2x.webp)

## Studio: die Governance-Plattform, auf der Menschen und Agenten gemeinsam entwickeln

**Das Agenten-Team treibt Aufgaben eigenständig voran.** Claude Code, Codex und weitere Coding-Tools verbinden sich als Agenten-Team mit Studio. Der Lead-Agent weist Entwurf, Entwicklung, Tests und Reviews entsprechend den Stärken der jeweiligen Agenten zu, und mehrere Issues laufen gleichzeitig auf jeweils eigenen Branches. Bei jedem Issue sehen Sie auf einen Blick, wie weit es ist, wer gerade daran arbeitet und welcher Schritt als Nächstes folgt.

**Menschen treffen die wichtigen Entscheidungen.** Ergebnisse gelangen erst dann zu einer Person, wenn Tests und Review bestanden sind. Sie prüfen Lieferbericht, Screenshots und Vorschau und nehmen das Ergebnis entweder ab oder geben es zur Überarbeitung zurück. Auch Fachexperten ohne Programmierkenntnisse können Anforderungen direkt einreichen, Fragen entscheiden und Ergebnisse abnehmen.

**Methoden und Erfahrung bleiben im Team.** Skills beschreiben, wie gearbeitet wird, die Wissensdatenbank bewahrt Fachdokumente auf, und das Projektgedächtnis hält fest, was Agenten gelernt haben – sodass die nächste Person oder der nächste Agent die Arbeit nahtlos fortführen kann. Siehe [Was ist Studio](../studio/index.md).

Core allein genügt, um eine vollständige Anwendung zu entwickeln und produktiv auszuliefern. Nehmen Sie Studio hinzu, sobald Ihr Team mehrere Projekte parallel betreut oder Fachkollegen direkt mitarbeiten sollen.

> [!NOTE] Studio-Editionen
> Die Studio Community Edition ist kostenlos nutzbar; Sie benötigen also keine kommerzielle Edition, um den gesamten Durchlauf zur Teamzusammenarbeit und Auslieferung in Teil 2 nachzuvollziehen. Erweiterte Funktionen wie Mehrrollen- und benutzerdefinierte Workflows, Deployment-Freigaben und Qualitätsmanagement stehen in den Editionen Professional und Enterprise zur Verfügung. Siehe [Preise](https://www.nocobase.com/pricing/).

## Das Beispiel dieses Tutorials: IT-Asset-Management

Im Folgenden kurz ITAM genannt. Das Unternehmen stellt Mitarbeitern Laptops und Monitore zur Verfügung, muss wissen, wo sich jedes Gerät befindet, wem es zugewiesen ist und welchen Status es hat, und Geräteanträge erfordern eine Freigabe. Es gibt drei Rollen:

| Rolle | Aufgaben im System |
| --- | --- |
| Mitarbeiter | Sieht die ihm zugewiesenen Geräte ein und reicht Geräteanträge ein |
| IT-Support | Bearbeitet Geräteanträge, gibt Geräte aus, nimmt sie zurück und hält den Gerätestatus aktuell |
| Asset-Manager | Pflegt das Geräteverzeichnis, genehmigt Anträge und organisiert Inventuren |

In Teil 1 entstehen das Geräteverzeichnis, Geräteanträge samt Freigabe sowie die Berechtigungen für alle drei Rollen. In Teil 2 lässt das Team eine Geräteinventur vom Agenten-Team entwickeln und bindet den Asset-Manager direkt in die Zusammenarbeit ein.

Der Quellcode des Tutorials liegt in [nocobase/docs-examples-v3](https://github.com/nocobase/docs-examples-v3/tree/main/apps/itam-lite). Ein umfassenderes IT-Asset-Management-System zeigt die [NocoITAM-Online-Demo](https://solutions.nocobase.com/itam/).

## Fahrplan des Tutorials

### Einstieg

1. [Zuverlässige Enterprise-Anwendungen mit NocoBase 3 entwickeln](build-reliable-enterprise-apps.md): diese Seite.
2. [Entwicklungsumgebung vorbereiten](../manual/start/create-and-start.md): Node.js, pnpm und Git installieren.
3. [Agenten und Modell auswählen](../manual/start/create-and-start.md): Coding-Tool und Modell wählen.

### Teil 1: Eine Anwendung mit Core entwickeln

4. [Anwendung erstellen](create-app.md): Die Anwendung vom Agenten anlegen, starten, sich anmelden und den ersten Commit erstellen.
5. [Zuerst ein System-Design-Dokument schreiben](write-a-design-doc.md): Mit dem Agenten abstimmen, was ITAM leisten soll, und dies als Design-Dokument festhalten.
6. [Erste Funktion: das Geräteverzeichnis](first-feature-devices.md): Geräte erfassen, durchsuchen und ihren Status verfolgen.
7. [Geräteanträge und Freigabe](requests-and-approval.md): Mitarbeiter stellen Geräteanträge, und nach der Freigabe werden Geräte ausgegeben.
8. [Rollen und Berechtigungen](roles-and-permissions.md): Festlegen, was jede der drei Rollen sehen und tun darf.
9. [Die Arbeit des Agenten abnehmen](accept-agent-work.md): Ergebnisse des Agenten prüfen und Änderungen anfordern.
10. [Anwendung bereitstellen](deploy.md): Die Anwendung auf einem Server deployen.

### Teil 2: Studio im Team nutzen

11. [Das Projekt in Studio einbinden](bring-into-studio.md): Das ITAM-Code-Repository mit einem Studio-Projekt verknüpfen.
12. [Eine Anforderung an das Agenten-Team übergeben](agent-team-request.md): Die Geräteinventur vom Agenten-Team umsetzen lassen.
13. [Fachkollegen einbinden](business-colleagues.md): Den Asset-Manager einladen, selbst Anforderungen zu stellen, Fragen zu beantworten und Ergebnisse abzunehmen.
14. [Methoden und Erfahrung festhalten](capture-knowledge.md): Arbeitsweisen und Fachwissen in Skills, Wissensdatenbank und Projektgedächtnis sichern.
15. [In Produktion freigeben](release.md): In eine Testumgebung deployen, ein Release taggen und auf eigenen Servern bereitstellen.

### Best Practices

- [Anforderungen schärfen und im Alltag mit Studio arbeiten](best-practices.md): Bewährte Gewohnheiten, um Anforderungen zu präzisieren, Projektfragen zu klären und klare Vorgaben aus anderen Teams einzuholen.
- [Studio mit einem lokalen Agenten betreiben](../studio/admin/local-agent-ops.md): Verbinden Sie Ihre Workstation mit Studio und allen Runtime-Hosts, damit ein lokaler Coding-Agent Maschinen einbinden, Logs prüfen und Probleme beheben kann.
- [Studio-Runtimes für Multi-Agenten-Betrieb optimieren](../studio/configure/runtime-tuning.md): Betriebssystem- und systemd-Tuning sowie Multi-Agenten-Co-Location auf einem Host für hohen Durchsatz, geringeren Ressourcenverbrauch und weniger verschwendete Tokens.

### Anhang

- [Häufige Prompts](../manual/agent/prompts.md): Alle im Tutorial verwendeten Prompts an einem Ort.
- [NocoBase Core aktualisieren](../core/developing-apps/upgrade-nocobase-core.md): Core mithilfe des Upgrade-Skills auf die neueste Version aktualisieren.
