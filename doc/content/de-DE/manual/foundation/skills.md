---
title: Skills
metaDescription: "Verwalten Sie versionierte Agent-Skills-Pakete in NocoBase 3: erfahren Sie, wie Skills über globale Einbindung oder Geschäftsbereiche an Chat- und Coding-Agenten gekoppelt werden, bearbeiten Sie Pakete live oder per ZIP-Import/-Export und vergleichen oder rollen Sie Versionen sicher zurück."
---

Mit **Skills** bündeln Teams geschäftliche SOPs, SLA-Richtlinien, Freigabe-Checklisten, Standards für Kundenantworten und Hilfsskripte, damit Online-[Geschäfts-Agenten](business-agents.md) (sowohl Chat-Agenten als auch Coding-Agenten) konsistent denselben Regeln folgen – ohne Prompts in jeder Konversation zu wiederholen oder bei Richtlinienänderungen den Quellcode anpassen zu müssen.

- **Administration**: **System settings › AI › Skills** (`/main/settings/skills`)

![Liste unter System settings › AI › Skills mit Skill-Namen, Beschreibungen, Badges für globale Einbindung, Dateianzahl, Versionen und Zeitstempeln](https://static-docs.nocobase.com/v3/manual/foundation/agents/skills-list.webp)

## Wie Skills an Geschäfts-Agenten gekoppelt werden

In NocoBase 3 werden Skills nicht einzeln auf jeder Agenten-Detailseite ein- oder ausgeschaltet. Stattdessen greifen sie über ihren **Geltungsbereich (Scope)** auf zwei Wegen:

1. **Globale Einbindung mit einem Klick (gilt für jeden Online-Agenten)**:
   Öffnen Sie die Detailseite eines Skills und aktivieren Sie unter **Attachments** die Option **Global attachment** (wird sofort gespeichert). Ab diesem Zeitpunkt gilt:
   - Jede neue **Chat-Agent**-Konversation aus dem Chat-Panel lädt automatisch alle global eingebundenen Skills;
   - Jeder neue an eine Runtime übergebene **Coding-Agent**-Lauf erhält standardmäßig alle global eingebundenen Skills.
   Global eingebundene Skills tragen in der Liste das Badge **Global**.
2. **Gezielte Einbindung nach Modul, Projekt oder dediziertem Einstiegspunkt**:
   Soll eine Regel nur in einem bestimmten Kontext gelten – etwa `order-approval-check` ausschließlich für die Vorprüfung in der Auftragsfreigabe oder projektspezifische Konventionen nur innerhalb eines Projekts bzw. Arbeitsverzeichnisses –, lassen Sie **Global attachment** ausgeschaltet und bitten Ihren Coding-Agenten, den Skill an den gewünschten Geschäftsbereich, das Projekt oder den Einstiegspunkt zu binden. Alle aktiven Bindungen erscheinen unter **Attachments** auf der Skill-Detailseite.

### Vorrangregeln und bedarfsorientiertes Laden

- **Dreistufige Überschreibungsreihenfolge**: Binden mehrere Ebenen Skills mit demselben `name` ein, überschreibt die spezifischere Ebene die allgemeinere:
  ```text
  Global attachment → Business scope (module, project, or dedicated entry) → Workdir
  ```
- **Bedarfsgerechtes Laden**: Online-Agenten sehen zunächst nur `name` und `description` aus dem YAML-Frontmatter der `SKILL.md` jedes eingebundenen Skills und lesen den vollständigen Inhalt bzw. Dateien unter `references/` und `scripts/` erst dann, wenn die Aufgabe es erfordert – so bleiben irrelevante Regeln außerhalb des Prompt-Kontexts.

## Paketstruktur und Grenzwerte

Skills folgen dem offenen Verzeichnisstandard **Agent Skills** und unterstützen sowohl die direkte Bearbeitung in der Workbench als auch `.zip`-Import und -Export für Backups oder Migrationen:

- **`SKILL.md` (erforderlich)**: YAML-Frontmatter mit eindeutigem `name` (Ordnername) und `description` (beschreibt, wann Agenten den Skill lesen sollen), gefolgt von den Anweisungen (maximal `200 KB`).
- **`references/`, `scripts/`, `assets/` (optional)**: Referenztabellen, ausführbare Hilfsskripte und Vorlagendateien (bis zu 200 Begleitdateien, `5 MB` je Datei, `20 MB` gesamt pro Skill, maximal `25 MB` beim `.zip`-Upload). Dateien werden auf dem [Dateispeicher](file-storage.md) dedupliziert; leere Verzeichnisse werden nicht gespeichert.

## Versionsverlauf, Rollback und Berechtigungen

- **Unveränderliche Versionen & sicheres Rollback**: Jeder Speichervorgang und jeder ZIP-Import erzeugt eine neue Version mit optimistischer Konflikterkennung, und Online-Agenten lesen stets die aktuellste Version. Über **Compare** prüfen Sie Datei-für-Datei-Diffs; **Restore** speichert den gewählten Stand vorwärts als `vN+1`, ohne die Zwischenhistorie zu löschen.
- **Rollentrennung**: Ansehen, Exportieren und Vergleichen erfordern Leserechte auf Skills; Erstellen, Importieren, Löschen und das Umschalten der globalen Einbindung erfordern Verwaltungsrechte; das Bearbeiten bestehender Skills lässt sich zusätzlich über Geschäftsberechtigungen an Fachverantwortliche delegieren.

## Skills vs. Wissensdatenbank

- **[Skills](skills.md)**: Regeln und Abläufe, die Agenten vorgeben, *wie sie arbeiten sollen* (Freigabe-Checklisten, Antwort-Leitplanken, Ausgabeformate, Hilfsskripte) – bedarfsgerecht geladen nach Geltungsbereich und Beschreibung.
- **[Wissensdatenbank](knowledge.md)**: Referenzdokumentation, die sowohl *Menschen als auch Agenten* im Rahmen ihrer Berechtigungen durchsuchen (Unternehmensrichtlinien, Produkthandbücher, PDF-/Office-Dateien) – bei Bedarf abgerufen und zitiert.

## Skill per Coding-Agent erstellen und binden

```prompt
Erstelle einen Geschäfts-Skill namens order-approval-check, der unseren Freigabe-Agenten anweist, der Reihe nach zu prüfen, ob der Rabatt 15 % übersteigt, ob der Kunde mehr als 30 Tage überfällige Rechnungen hat und ob der Lagerbestand den Liefertermin abdeckt. Er soll einen strukturierten Block aus Zusammenfassung / Risiken / Empfehlung zurückgeben und niemals selbst im Namen des Freigebers freigeben oder ablehnen.
Binde ihn nicht global ein, sondern ausschließlich an den Einstiegspunkt des Freigabe-Agenten auf der Detailseite für Auftragsfreigaben.
```

## Weiterführende Dokumentation

- Online-Assistenten konfigurieren, die Skills nutzen: [Geschäfts-Agenten](business-agents.md)
- Durchsuchbare Teamrichtlinien und Referenzdateien speichern: [Wissensdatenbank](knowledge.md)
- Zugrunde liegenden Speicher für Skill-Dateien konfigurieren: [Dateispeicher](file-storage.md)
- Entwicklerhandbuch zur Skill-Scope-Bindung: [Entwickeln › Agents-Plugin](../../core/using-plugins/agents-and-knowledge/agents.md)
