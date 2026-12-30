---
title: Skills
metaDescription: Verwalten Sie Ausführungs-Workflows, reguläre Team-Skills und Plugin-verwaltete Skills – von Erstellung und Versionierung bis zur Zuordnung zu Projekten oder Qualitätsdimensionen.
---

Skills bündeln Entwurfskonventionen, Coding-Standards, mehrstufige Workflows und Qualitäts-Checklisten Ihres Teams als wiederverwendbare Bausteine, sodass Agenten bei jedem Lauf konsistente Praktiken befolgen – ganz ohne wiederholte Anweisungen.

![Reguläre Skills in der Skill-Bibliothek](https://static-docs.nocobase.com/studio-en-skills-20261126-bbe0105444.webp)

## Skill-Arten

Unter **Agent Management › Skills** sind Skills nach Einsatzzweck und Pflegemodell in drei Kategorien unterteilt:

| Kategorie | Zweck | Pflege und Editionsverfügbarkeit |
| --- | --- | --- |
| Workflows | Definieren den gesamten schrittweisen Lebenszyklus von Entwicklung und Review bis zur Auslieferung | Die integrierten Workflows **Standard** und **Lightweight** sind schreibgeschützt; Professional und Enterprise Edition unterstützen das Erstellen benutzerdefinierter Workflows |
| Reguläre Skills | Steuern einzelne Phasen (wie Entwurf, Implementierung, Review oder Kommentarstil) und werden in jeden Lauf geladen | Teams können sie erstellen, importieren, versionieren und exportieren; bearbeitete integrierte reguläre Skills behalten die angepasste Team-Version bei |
| Plugin-verwaltet | Spezialisierte Skills, die über Plugins ausgeliefert werden, z. B. integrierte Qualitätstest-Dimensionen und -Verfahren | Schreibgeschützt; werden automatisch mit dem Plugin aktualisiert |

Für integrierte Skills gelten je nach Herkunft zwei Schutzregeln:

- **Integrierte Workflows und Plugin-verwaltete Skills**: Immer schreibgeschützt, um zentrale Auslieferungs-Workflows und die Qualitätstest-Engine zu schützen. Um Schritte oder Prüfungen anzupassen, erstellen Sie einen neuen benutzerdefinierten Workflow oder regulären Skill und binden ihn in Ihren Projekt- oder Qualitätseinstellungen ein.
- **Integrierte reguläre Skills**: Lassen sich an die Konventionen Ihres Teams anpassen. Nach einer Änderung bleibt Ihre eigene Version erhalten und wird bei künftigen Studio-Upgrades nicht überschrieben.

## Skills erstellen und importieren

1. Öffnen Sie **Agent Management › Skills** und klicken Sie auf **New skill**.
2. Geben Sie `name`, `description` sowie die eigentlichen Anweisungen des Skills ein und fügen Sie bei Bedarf Referenzdateien oder Skripte hinzu (strukturiert rund um `SKILL.md` und Begleitdateien).
3. Alternativ können Sie ein ZIP-Paket im Agent-Skills-Format importieren.

Wenn ein Agent im Auftrag eines Mitglieds Team-Skills abfragt oder aktualisiert, hält er sich strikt an die Skill-Berechtigungen dieses Mitglieds. Schreibgeschützte Skills können weder über die Benutzeroberfläche noch durch einen Agenten bearbeitet werden.

## Versionen veröffentlichen

Nach dem Bearbeiten eines Team-Skills klicken Sie auf **Save new version**, um ihn zu veröffentlichen. Über die Versionshistorie prüfen Sie jederzeit frühere Stände oder exportieren ein ZIP-Archiv als Sicherung bzw. für die Migration zwischen Instanzen.

So stellen Sie einen bearbeiteten integrierten regulären Skill wieder auf automatische Systemaktualisierungen um:

1. Öffnen Sie die Details des Skills und prüfen Sie im Diff die Unterschiede zwischen Ihrer Team-Version und der neuesten integrierten Version.
2. Exportieren Sie vorab eine ZIP-Sicherung, falls Sie Ihre Anpassungen aufbewahren möchten.
3. Klicken Sie auf **Sync to latest built-in**. Sobald der Inhalt mit der integrierten Version übereinstimmt, aktualisieren künftige Studio-Upgrades den Skill wieder automatisch.

## Skills zuordnen

Ordnen Sie Skills genau auf der Ebene zu, auf der sie greifen sollen:

- **Bestehende Projekte**: Legen Sie den Standard-Workflow und dauerhaft aktive reguläre Skills des Projekts unter [Workflows](workflows.md) fest.
- **Alle Projekte (global)**: Für Standards, die jedes Projekt einhalten muss, aktivieren Sie die globale Zuordnung in den Details des regulären Skills.
- **Standards für neue Projekte**: Klicken Sie in den Details eines Workflows auf **Set as default for new projects** (es kann immer nur ein Standard-Workflow aktiv sein). Aktivieren Sie in den Details regulärer Skills pro Skill die Option **Auto-attach to new projects**.
- **Qualitätsdimensionen**: In der Enterprise Edition binden Sie eigene Skills in den [Qualitätseinstellungen](../quality/settings.md) an einzelne Qualitätsdimensionen. Jeder Testlauf fixiert die zum Startzeitpunkt aktiven Skill-Versionen, sodass spätere Änderungen erst für künftige Läufe gelten.
