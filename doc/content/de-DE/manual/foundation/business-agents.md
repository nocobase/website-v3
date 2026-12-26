---
title: Business-Agenten
metaDescription: "Integrierte Business-Agenten in NocoBase 3 nutzen und kombinieren: Betten Sie KI über den Standard-Chat hinaus direkt in Schaltflächen, Formulare, Hintergrund-Zeitpläne/Ereignisse oder eigene Assistenten-Widgets ein – auf Basis von Model services und Runtimes mit strikten Berechtigungsgrenzen."
---

**Business-Agenten** sind kombinierbare KI-Bausteine, die direkt in Ihre NocoBase-3-Anwendung integriert sind – ohne separates Chat-Frontend und ohne eigene Authentifizierungsschicht. Sie lassen sich nahtlos in jede Ansicht, Schaltfläche, jedes Formular oder Hintergrundprozesse einbetten, um Live-Daten abzufragen, Freigaben vorzuprüfen, Kundenantworten zu entwerfen, Inhalte per Klick zu übersetzen oder mehrstufige Fehleranalysen durchzuführen.

Drei Eigenschaften unterscheiden sie von eigenständigen Chat-Tools: Sie **verstehen den aktuellen Geschäftskontext**, sie **überschreiten niemals die Berechtigungen des aktiven Benutzers** (inklusive aller Rollen und Datensatz-Scopes), und **sensible Aktionen pausieren vor der Ausführung für eine menschliche Bestätigung** (während kritische Entscheidungen strikt Menschen vorbehalten bleiben).

- **Standardeinstieg**: Klicken Sie auf einer beliebigen Seite auf das Chat-Symbol oben rechts (oder drücken Sie `⌘J` / `Ctrl+J`), um das Seitenpanel zu öffnen; erweitern Sie es unter `/main/chat` zu **My chats**; verwalten Sie persönliche Vorgaben unter **Personal settings › Agent** (`/main/me/agent`).
- **Administration**: **System settings › AI › Agents** (`/main/settings/agents`).

## Möglichkeiten, Business-Agenten einzubetten

Das Seitenpanel oben rechts ist lediglich der **vorkonfigurierte Standardeinstieg**, längst nicht der einzige Weg. Wenn Sie Funktionen mit Ihrem Coding-Agenten entwickeln, können Sie Business-Agenten in nahezu jede Oberfläche oder Automatisierung einbinden:

| Einsatzform | Chat-Panel erforderlich? | Konkrete Beispiele |
| --- | --- | --- |
| **Ein-Klick-Geschäftsaktionen** | **Nein** | Ein Inline-**„Draft reply“** direkt unter einer Kunden-E-Mail (zieht Live-Aufträge und Lagerbestände in einen Entwurf zur Freigabe), eine **„Translate“**-Schaltfläche an Produkt- oder Ticketfeldern, **„Extract clauses“** für Verträge oder **KI-Formular-Vorausfüllung** (befüllt nur den lokalen Entwurf; abgeschickt wird manuell) |
| **Headless-Hintergrundautomatisierung** | **Nein** | Ein tägliches 8-Uhr-Briefing per Benachrichtigung; eine stille Vorprüfung, sobald ein Auftrag in die Freigabe geht, die Risikohinweise direkt am Datensatz vermerkt; asynchrone Tiefenanalysen, die an eine Coding-Agent-Laufzeit übergeben werden |
| **Eigene Widgets & Personas** | **Nach Wunsch** | Ein schwebender **Marken-Assistent** in der Ecke, eine **angeheftete Prüfkarte** direkt auf einer Freigabeseite oder eine **einzeilige Management-Frageleiste** über einem Dashboard – da UI-Komponenten bearbeitbarer Projektcode sind (siehe [UI-Komponentenbibliothek](ui-components.md)), ist jedes Interaktionsmuster möglich |
| **Standard-Seitenpanel & Vollbild-Chat** | **Sofort einsatzbereit** | Klicken Sie oben rechts auf das Symbol (`⌘J` / `Ctrl+J`) oder auf jeder Seite auf **Ask Agent**, um den aktiven Datensatz automatisch mitzugeben – inklusive Dateianhängen, isolierter Websuche, Inline-Bestätigungskarten und schreibgeschütztem Teilen von Snapshots |

### Beispiel 1: Direkt in eine Geschäftsseite eingebettet (ohne Chat-Panel)

In Team Mail prüft der Sales Agent bei einer Kundenanfrage zu Lieferterminen automatisch Aufträge und Lagerpläne und legt einen Antwortentwurf mit dem Hinweis **Waiting for you** direkt unter der E-Mail ab – die Vertriebsmitarbeiterin öffnet kein Chat-Panel, sondern prüft und versendet direkt:

![Eingebetteter Business-Agent in einem E-Mail-Verlauf: Der Sales Agent erstellt anhand von Auftrags- und Bestandsdaten einen Lieferantwort-Entwurf mit dem Status Waiting for you – ganz ohne Chat-Panel](https://static-docs.nocobase.com/v3/manual/foundation/ai-maildraft.webp)

### Beispiel 2: Vorprüfung im Seitenpanel mit Inline-Bestätigung

Für tiefergehende Prüfungen klicken Sie auf einer Auftragsfreigabe auf **Ask Agent**, um das angedockte Seitenpanel zu öffnen. Der Approval Agent prüft automatisch Auftrag, Kundenkreditlimit und Lagerbestand und hält vor schreibenden Aktionen – wie dem Anlegen einer Nachbestellung – an einer Karte **Waiting for your confirmation** an:

![Detailseite einer Auftragsfreigabe mit dem Approval Agent im Seitenpanel, der Rabatt, Kundenkreditlimit und Bestand prüft und vor dem Anlegen einer Nachbestellung an einer Inline-Bestätigungskarte pausiert](https://static-docs.nocobase.com/v3/manual/foundation/ai-panel-context.webp)

Beim Wechsel in den Vollbildmodus unter `/main/chat` bleiben ungesendete Entwürfe, bis zu 10 Anhänge und der Seitenkontext vollständig erhalten. Unterstützte offizielle Modelle bieten eine isolierte Websuche per Klick (Geschäftsdaten verlassen niemals das System an Suchmaschinen), und abgeschlossene Beiträge lassen sich als widerrufbare **schreibgeschützte Snapshots** mit angemeldeten Teammitgliedern teilen.

![Vollbild-Arbeitsbereich My chats mit Konversationsfiltern links sowie aktivem Gesprächsverlauf und Modellsteuerung rechts](https://static-docs.nocobase.com/v3/manual/foundation/agents/chat-workspace.webp)

## Chat-Agent und Coding-Agent

NocoBase 3 stellt zwei Online-Agententypen bereit – **Chat Agent** und **Coding Agent** –, getragen von zwei parallelen Fundamenten: **[Modelldienste](models.md)** und **[Laufzeiten](runtimes.md)**. Aktivieren Sie entweder einen Typ oder betreiben Sie beide nebeneinander:

| Agententyp | Paralleles Fundament | Ausführungsort | Ideal für | Lebenszyklus |
| --- | --- | --- | --- | --- |
| **Chat Agent** | Chat-Modelle aus **[Modelldienste](models.md)** (Cloud-LLMs oder lokales Ollama / vLLM) | Integrierte isolierte Sandbox des App-Servers – **keine zusätzlichen Maschinen nötig** | Fachfragen, Ein-Klick-Übersetzen/-Extrahieren/-Entwerfen, berechtigungsgefilterte Abfragen, KI-Formular-Vorausfüllung, Websuche, geplante/ereignisgesteuerte Auswertungen | Bearbeitbar, deaktivierbar oder löschbar (Verlauf bleibt schreibgeschützt erhalten) |
| **Coding Agent** | Coding-Tools aus **[Laufzeiten](runtimes.md)** (Claude Code, Codex usw. auf Servern/VMs/Laptops) | Verbundener Laufzeit-Host | Mehrstufige technische Analysen, Ausführen der App-CLI, Lesen/Ändern von Code und Logs, Ausführen von Tests, asynchrone Aufträge | Bearbeitbar oder deaktivierbar (nicht löschbar) |

Beide teilen sich dieselben Sicherheitsgrenzen, [Skills](skills.md), die [Wissensdatenbank](knowledge.md) und die Erfassung unter [Nutzung und Preise](usage.md).

## Einrichtung und Konfiguration

### 1. Fundament anbinden

- **Schnellstart mit Chat-Agenten**: Fügen Sie unter **[Modelldienste](models.md)** einen Anbieter hinzu und wählen Sie ein oder mehrere Chat-Modelle aus. Beim Speichern entstehen automatisch passende **Chat Agents**, die sofort für das Standard-Chatpanel sowie für eigene Schaltflächen oder Hintergrundabläufe bereitstehen.
- **Coding-Agenten aktivieren**: Verbinden Sie unter **[Laufzeiten](runtimes.md)** einen Server, eine VM oder eine Workstation mit angemeldeten Coding-Tools und klicken Sie auf der Seite **Agents** auf **Add agent**, um das gemeldete Tool und Modell freizuschalten.

### 2. Standards, Nutzerkreis und Berechtigungen konfigurieren

Verwalten Sie alle Chat- und Coding-Agenten unter **System settings › AI › Agents**:

![Seite System settings › AI › Agents mit Markierungen für Team-Standard-Agent, Typ- und Statusfilter sowie die Liste der Chat- und Coding-Agenten](https://static-docs.nocobase.com/v3/manual/foundation/ai-agents.webp)

1. **Team default Agent**: Wird für neue Chats genutzt, sofern ein Mitglied keinen persönlichen Standard gewählt hat. Zur Auswahl stehen ausschließlich aktivierte Agenten mit Zugriff für alle Mitglieder (ohne Festlegung greift der erste verfügbare Chat Agent).
2. **Typ- und Statusfilter**: Filtern Sie nach Chat / Coding sowie nach Enabled / Disabled. Deaktivierte Agenten verschwinden aus neuen Chats, während bestehende Verläufe erhalten bleiben und jederzeit wieder aktiviert werden können.
3. **Agenten-Einstellungen**: Öffnen Sie einen Agenten, um seine zwei Tabs zu bearbeiten:
   - **Basic settings**: Anzeigename, Kurzbeschreibung des Spezialgebiets (hilft Benutzern bei der Auswahl), Reasoning-Aufwand, **Who can chat** (alle Mitglieder oder bestimmte Rollen) sowie **Web search** (nur Chat Agent) bzw. **Coding tool permission mode** (`Read and plan` / `Edit code` / `Unrestricted`, nur Coding Agent).
   - **Action permissions**: Standardmäßig **Follow current user (business actions only)** – übernimmt exakt die Geschäftsrechte des Aufrufers, schließt jedoch Systemeinstellungen aus. Wechseln Sie auf **Custom scope** (inkl. integrierter Nur-Lese-Presets), um erlaubte Aktionen weiter einzugrenzen.

### 3. Mit Skills und Wissensdatenbank kombinieren

- **Geschäfts-SOPs anbinden ([Skills](skills.md))**: Die Detailseiten einzelner Agenten besitzen **keine agentenspezifische Skill-Auswahl**. Skills greifen über ihren **Geltungsbereich**: Aktivieren Sie **Global attachment** unter **System settings › AI › Skills**, damit jede neue Chat-Agent-Konversation und jeder Coding-Agent-Lauf den Skill automatisch erhält. Soll ein Skill nur für ein bestimmtes Modul, Projekt oder einen gezielten Einstiegspunkt (z. B. die Vorprüfung einer Auftragsfreigabe oder eine bestimmte Schaltfläche) gelten, lassen Sie die globale Zuordnung aus und bitten Ihren Coding-Agenten, den Skill an diesen Geschäftsbereich zu binden.
- **Teamdokumentation anbinden ([Wissensdatenbank](knowledge.md))**: Hinterlegen Sie Richtlinien, Handbücher und PDF-/Office-Dateien in der Wissensdatenbank, damit Agenten im Rahmen der Benutzerberechtigungen automatisch verbindliche Textstellen durchsuchen und zitieren, ohne Quelldokumente direkt zu verändern.
- **Persönliche Einstellungen**: Jedes angemeldete Mitglied kann unter **Personal settings › Agent** (`/main/me/agent`) seinen persönlichen Standard-Agenten, Reasoning-Aufwand und seine bevorzugte Laufzeit festlegen sowie die eigene 30-Tage-Nutzung einsehen.

## Sicherheitsgrenzen

Unabhängig davon, ob ein Agent im Chat-Panel, über eine Inline-Schaltfläche, ein eigenes Assistenten-Widget oder im Hintergrund läuft, erzwingt der Server bei jedem Lauf drei feste Grenzen:

1. **Schnittmenge statt Rechteausweitung**: Der effektive Zugriff ist stets die Schnittmenge aus den erlaubten Aktionen des Agenten und den eigenen Rechten des aktiven Benutzers. Alles, was der Aufrufer selbst nicht sehen oder ausführen darf, bleibt unerreichbar.
2. **Zeilenbezogene Datenscopes gelten immer**: Abfragen durchlaufen exakt die Datenregeln des Aufrufers – eine Regionalleitung sieht nur Aufträge ihrer Region, ein Support-Mitarbeiter nur zugewiesene Tickets.
3. **Menschliche Bestätigung und `humanOnly`-Schranken**: Sensible Tools (etwa E-Mails versenden, Nachbestellungen anlegen oder zentrale Datensätze ändern) pausieren und warten auf die ausdrückliche Freigabe des Aufrufers. Als `humanOnly` markierte Hochrisikoaktionen (z. B. endgültige Freigabeentscheidungen, Tickets schließen oder Sicherheitseinstellungen ändern) sind für jeden Agenten gesperrt.

## Business-Agenten mit dem Coding-Agenten einbetten

Beschreiben Sie Ihrem Coding-Agenten genau, wo und wie KI auftauchen soll – Sie sind nicht auf das Standard-Seitenpanel beschränkt:

```prompt
Füge zwei schlanke KI-Interaktionen hinzu, ohne ein Chat-Panel zu öffnen:
1. Ergänze in den Produkt- und Support-Ticket-Formularen eine Schaltfläche „Übersetzen“, die im Hintergrund einen Chat-Agenten aufruft, um Titel und Beschreibung ins Englische zu übersetzen und zur menschlichen Prüfung in den ungespeicherten Entwurf einzutragen;
2. Lasse den Sales-Agenten unter eingehenden Kunden-E-Mails automatisch anhand von Live-Auftrags- und Lagerbestandsdaten einen Antwortentwurf erstellen, markiert mit „Waiting for you“, damit der Vertrieb ihn prüft und manuell absendet.
```

```prompt
Füge auf der Detailseite der Auftragsfreigabe eine Schaltfläche „Ask Agent“ hinzu, sodass der Approval-Agent automatisch den aktuellen Auftrag, das Kundenkreditlimit und die Zahlungshistorie lädt, Risiken vorprüft und Hinweise anheftet.
Bei knappem Lagerbestand darf er eine Nachbestellung vorschlagen, die erst ausgeführt wird, nachdem der Prüfer auf einer Inline-Bestätigungskarte auf „Approve“ geklickt hat. Die endgültige Freigabe oder Ablehnung muss strikt humanOnly bleiben.
```

```prompt
Füge unten rechts im Vertriebs-Arbeitsbereich einen einklappbaren Assistenten-Avatar („Sales Copilot“) für schnelle Rückfragen zur Kundenbetreuung hinzu; plane außerdem einen Analytics-Agenten ein, der jeden Morgen um 8:00 Uhr still im Hintergrund läuft und das Tagesbriefing jeder Niederlassung per In-App-Benachrichtigung an die Leitung sendet.
```

## Weiterführende Dokumentation

- Cloud- und lokale LLMs anbinden (Fundament für Chat-Agenten): [Modelldienste](models.md)
- Hosts und Coding-Tools anbinden (Fundament für Coding-Agenten): [Laufzeiten](runtimes.md)
- Geschäfts-SOPs und Skill-Geltungsbereiche verwalten: [Skills](skills.md)
- Teamdokumente berechtigungskonform durchsuchen und zitieren lassen: [Wissensdatenbank](knowledge.md)
- Teamweiten Token-Verbrauch und dynamische Kostenschätzungen verfolgen: [Nutzung und Preise](usage.md)
- Frontend-Komponenten und Interaktions-Layouts anpassen: [UI-Komponentenbibliothek](ui-components.md)
- Anwendungs-APIs für externe KI-Clients freigeben: [CLI und MCP](cli-and-mcp.md)
- Entwicklerleitfaden für eigene Agenten, Kontexte und Tools: [Entwickeln › Agents-Plugin](../../core/using-plugins/agents-and-knowledge/agents.md)
