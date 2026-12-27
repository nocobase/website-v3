---
title: Wissensdatenbank
metaDescription: "Speichern Sie Teamrichtlinien, Handbücher und Dateien in der NocoBase-3-Wissensdatenbank: Multi-Space-Struktur mit Vererbung, versioniertes Markdown, automatische Textextraktion, Änderungsvorschläge mit Review, Volltext- und optionale semantische Suche sowie dreistufige Berechtigungen."
---

NocoBase 3 bringt ein eigenständiges Modul für die **Wissensdatenbank (Knowledge base)** mit, damit Teams und Geschäfts-Agenten auf dieselben aktuellen Richtlinien, SOPs und Produkthandbücher zugreifen. Es **setzt keine KI- oder Agenten-Module voraus** – Sie können es rein als interne Dokumentationszentrale betreiben. In Kombination mit [Geschäfts-Agenten](business-agents.md) durchsuchen und zitieren Agenten Dokumente automatisch im Rahmen der Berechtigungen des jeweiligen Benutzers und reichen Änderungsvorschläge zur menschlichen Prüfung ein, anstatt Inhalte direkt zu überschreiben.

- **Verfügbarkeit**: In der Standard- und Enterprise-Vorlage vorinstalliert (standardmäßig deaktiviert); aktivierbar über [Plugins](plugins.md) oder per Anfrage an Ihren Coding-Agenten.
- **Standard-Einstieg**: **Knowledge** im Hauptmenü (`/main/knowledge`) oder direkt eingebettet in Projekt- und Geschäftsseiten.

## Arbeitsbereich und Spaces

![Arbeitsbereich der Wissensdatenbank mit Markierungen für Suche und Warteschlange für ausstehende Reviews, Multi-Space-Baum mit Zugriffsbeschränkung sowie versioniertes Markdown-Dokument mit Verifizierungsstatus](https://static-docs.nocobase.com/v3/manual/foundation/knowledge-workspace-annotated.webp)

1. **Suche und Warteschlange für ausstehende Reviews**: Mit `⌘K` / `Ctrl+K` starten Sie eine sofortige Space-übergreifende Suche; Redakteure prüfen eingehende Vorschläge von Teammitgliedern und Agenten unter **Pending review**.
2. **Multi-Space-Baum und Vererbung**: Strukturieren Sie Inhalte in Unternehmens-, Abteilungs-, Projekt- oder Kunden-Spaces mit Ordnern, Markdown-Artikeln und hochgeladenen Dateien (bis zu 4 Ebenen tief). Ein Geschäfts-Space kann einen gemeinsamen Unternehmens-Space **erben**, sodass Richtlinien ohne Duplizierung schreibgeschützt im Baum und in den Suchergebnissen erscheinen; zugangsbeschränkte Knoten sind mit einem Schloss-Symbol markiert.
3. **Versioniertes Markdown und Verifizierung**: Jeder Speichervorgang erzeugt eine unveränderliche Version mit Konfliktschutz sowie Inline- und Side-by-Side-Diffs. Redakteure können Dokumente als **Verified** markieren (Prüfer und Datum werden ohne neue Versionsnummer gespeichert), um veraltete Inhalte leicht zu erkennen, oder überholte Einträge jederzeit archivieren und wiederherstellen.

## Datei-Uploads und Prüfung von Änderungsvorschlägen

- **Verwaltete Uploads mit automatischer Textextraktion**: Ziehen Sie Dateien per Drag-and-drop hinein (gespeichert über [Dateispeicher](file-storage.md), Standardlimit `100 MiB`). Hintergrund-Worker extrahieren automatisch durchsuchbaren Text aus **PDF, DOCX/DOC, XLSX/XLS/XLSM, CSV, PPTX, TXT, MD und JSON**. Bilder und gescannte PDFs werden unverändert ohne OCR für die berechtigte Vorschau und den Download abgelegt.
- **Erst vorschlagen, nach Prüfung veröffentlichen**: Leser mit Vorschlagsrecht – oder in ihrem Auftrag handelnde Agenten – können Vorschläge vom Typ **new document**, **edit/replace** oder **still valid** inklusive Begründung einreichen. Redakteure prüfen Änderungen im Inline- oder Split-Diff und wählen **Accept** (erstellt eine neue Version) oder **Reject**; wurde das Dokument zwischenzeitlich geändert, verhindert eine Abweichungswarnung das Überschreiben neuerer Bearbeitungen.

![Review-Ansicht für einen Änderungsvorschlag in der Wissensdatenbank mit hervorgehobenen Zeilen-Diffs, Umschalter für Inline-/Split-Ansicht sowie Schaltflächen zum Ablehnen oder Annehmen](https://static-docs.nocobase.com/v3/manual/foundation/knowledge-proposal.webp)

## Volltextsuche und optionale semantische Indexierung

- **Integrierte Volltextsuche ab Werk**: Für den Einstieg sind weder eine Vektordatenbank noch ein LLM erforderlich. Artikel und extrahierte Dateitexte werden automatisch anhand der Überschriftenstruktur in Chunks zerlegt (ohne Codeblöcke oder Tabellen zu zerschneiden); Space-Administratoren können das Chunking anpassen und die Trefferqualität über **Search test** prüfen.
- **Optionaler globaler semantischer Index**: Wenn Ihre Wissensbasis wächst, konfigurieren Sie `knowledge.indexing` in `config.yml` und wählen ein Embedding-Modell aus [Modelldienste](models.md):
  - **`sqlite-vec`**: Speichert Vektoren in einer lokalen SQLite-Datei ganz ohne zusätzliche Dienste – ideal für Einzelinstanz-Setups.
  - **`pgvector`**: Teilt Vektoren über die PostgreSQL-Erweiterung `vector` – ideal für Multi-Instanz-Cluster.
- **Neuaufbau ohne Ausfallzeit**: Beim Aktivieren der Indexierung oder beim Modellwechsel wird der Index im Hintergrund neu aufgebaut (mit Retry pro Element), während der bisherige Index weiter aktiv bleibt. Ist die semantische Indexierung deaktiviert oder nicht erreichbar, läuft die Volltextsuche nahtlos weiter.

## Agenten-Integration und dreistufige Berechtigungen

Sind [Geschäfts-Agenten](business-agents.md) aktiviert, schlagen Agenten bei Fragen zu Richtlinien oder Abläufen automatisch passende Textstellen nach (für dedizierte Support-Rollen lässt sich auch eine Suche bei jeder Anfrage vorschreiben). Zugriffsregeln greifen einheitlich beim Durchsuchen, Suchen, Herunterladen und bei Agenten-Aufrufen:

| Stufe | Konfiguriert in | Steuert |
| --- | --- | --- |
| **Rollenberechtigungen** | [System settings › Roles and permissions](roles-and-permissions.md) | Menüzugriff sowie Aktionen **Read, Propose, Edit, Manage**, begrenzt auf zugehörige Spaces oder alle Spaces |
| **Knotenberechtigungen** | Dialog **Permissions** an jedem Ordner, Artikel oder jeder Datei | Erbt standardmäßig vom übergeordneten Knoten; wechseln Sie zu **Only people in this list**, um den Zugriff einzugrenzen (Schloss-Symbol wird angezeigt; Space-Administratoren behalten die Verwaltung) |
| **Globale Index-Berechtigungen** | [Rollen und Berechtigungen](roles-and-permissions.md) (Tab **System settings**) | Getrennte Rechte für **View, Configure und Rebuild** des anwendungsweiten semantischen Index |

**Leitplanken für Agenten**: Agenten übernehmen exakt die Space- und Knotenrechte des aufrufenden Benutzers, sehen weder zugangsbeschränkte noch archivierte Dokumente, können keine binären Originaldateien herunterladen und sind auf das Lesen sowie das Einreichen von Änderungsvorschlägen begrenzt (Standardlimit: maximal 3 pro Lauf) – sie können niemals direkt bearbeiten, archivieren, Berechtigungen ändern oder Vorschläge freigeben.

## Wissens-Spaces per Coding-Agent einrichten

```prompt
Aktiviere die Wissensdatenbank und füge sie der Hauptnavigation hinzu.
Erstelle einen Space „Unternehmensrichtlinien“, den alle lesen, aber nur Administratoren bearbeiten dürfen, sowie einen automatischen Wissens-Space für jedes Projekt, den Projektmitglieder bearbeiten können und der „Unternehmensrichtlinien“ erbt.
```

```prompt
Unser Online-Support-Assistent soll vor dem Beantworten von Kundenfragen den Wissens-Space „Produktdokumentation“ durchsuchen und die passenden Stellen zitieren. Wenn er einen veralteten Ablauf entdeckt, darf er ausschließlich einen Änderungsvorschlag mit Begründung zur Prüfung durch den Product Owner einreichen.
```

## Weiterführende Dokumentation

- Agenten im Rahmen von Benutzerberechtigungen Wissen suchen und zitieren lassen: [Geschäfts-Agenten](business-agents.md)
- Embedding- und Rerank-Modelle anbinden: [Modelldienste](models.md)
- Space-Aktionen und globale Index-Berechtigungen konfigurieren: [Rollen und Berechtigungen](roles-and-permissions.md)
- Dateispeicher und Upload-Limits festlegen: [Dateispeicher](file-storage.md)
- Status vorinstallierter Plugins prüfen: [Plugins](plugins.md)
- Entwicklerhandbuch für eigene Spaces und Einbettung: [Entwickeln › Knowledge-Plugin](../../core/using-plugins/agents-and-knowledge/knowledge.md)
