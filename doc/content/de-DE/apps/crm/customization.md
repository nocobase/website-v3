---
title: "Häufige Anpassungen"
description: "Seiten und Berichte in NocoCRM ergänzen, Freigaben und Berechtigungen anpassen, Skills und Anweisungen der Agenten ändern und sehen, welche Dateien jeweils betroffen sind."
---

Diese Seite fasst die häufigsten Anpassungen zusammen und zeigt, an welcher Stelle sie vorgenommen werden. Für Änderungen an Feldern, Auswahloptionen oder Tabellen siehe [Datenmodell](data-model.md#changing-the-data-model). Viele Anpassungen lassen sich direkt über die Oberfläche ohne Code vornehmen. Wenn Code geändert werden muss, übergeben Sie die Aufgabe am besten einem Coding-Agenten: Er folgt der Datei `AGENTS.md` im Repository für alle Details und Prüfungen.

## Regeln vor Codeänderungen

- **Alle Texte über Übersetzungsdateien pflegen**: Jede Zeichenkette der Oberfläche liegt in `client/locales/crm/`. `index.ts` enthält Englisch und Chinesisch, die übrigen 10 Sprachen haben jeweils eine eigene Datei; fehlt ein Eintrag, schlägt die Typprüfung fehl. Texte, die von der KI geschrieben werden (Aufgabennamen, Phasenbezeichnungen, Plantitel, der integrierte Geschäftsleitfaden usw.), liegen in `server/locales/crm-ai/texts/` – eine Datei für jede der 12 Sprachen –, und ein Test stellt sicher, dass alle Sprachen vollständig sind. Siehe [Lokalisierung](../../core/developing-apps/localization.md).
- **Endpunkte sichern sich selbst ab**: Jeder neue `/api`-Endpunkt führt eigene Anmelde- und Berechtigungsprüfungen durch, ist in der API-Dokumentation deklariert und nutzt die einheitliche Fehlerstruktur. Siehe [HTTP-Routen und APIs](../../core/developing-apps/apis-and-services.md) sowie [Authentifizierung, Berechtigungen und Datenbereiche](../../core/developing-apps/authentication-and-permissions.md).
- **Tests gehören in `tests/`**: Testen Sie jeden Endpunkt angemeldet, abgemeldet und ohne ausreichende Berechtigung.

## Eine Seite oder einen Bericht hinzufügen

**Seiten**

1. Erstellen Sie die Seitenkomponente in `client/pages/` als Default-Export; siehe [Seiten, Routen und Navigation](../../core/developing-apps/pages-routes-and-navigation.md). Besitzt die Seite eigene Unterseiten oder Hilfsdateien, legen Sie einen Ordner mit `index.tsx` an.
2. Deklarieren Sie die Route in `client/routes.ts`: Name, Pfad, `auth: 'required'`, `authz: page('<name>')`, ein per Lazy Loading eingebundener `componentLoader` sowie `navigation` für die gewünschte Menügruppe. Einstellungsseiten werden in `client/pages/settings/routes.ts` deklariert.
3. Benötigt die Seite Serverdaten, ergänzen Sie einen Endpunkt in `server/routes/`, registrieren ihn in `server/routes/crm.ts` und nehmen seinen Pfad in `server/routes/crm-paths.ts` auf, damit die Anmeldeprüfung greift. Legen Sie die Geschäftslogik in einen Service unter `server/providers/crm/` und lesen Sie Daten über `CrmService` im Kontext der aktuellen Person, damit Datensatzberechtigungen gelten.
4. **Seite für Vertriebsrollen sichtbar machen**: Eine Seite ohne Freigabe können nur Administratoren öffnen. Tragen Sie die Seite in `crmPages` in `server/providers/crm/resources.ts` ein – bei Neuinstallationen wird sie dann automatisch freigeschaltet. Die Berechtigungssätze bestehender Systeme werden nicht überschrieben; dort aktiviert eine Administratorin oder ein Administrator die Seite unter **System settings › Roles & permissions**.

**Berichte**

Die bestehenden Berichte werden in `server/providers/crm/reports.ts`, `statistics.ts` und `dashboard.ts` berechnet, über `/api/dashboard` ausgeliefert und in `client/components/crm/dashboard-reports.tsx` dargestellt. Um einen Bericht hinzuzufügen, ergänzen Sie dort eine Berechnungsfunktion, nehmen deren Ergebnis in die Endpunkt-Antwort auf, fügen eine Diagrammkarte hinzu und pflegen die zugehörigen Texte.

## Freigaben und Berechtigungen anpassen

**Anpassungen über die Oberfläche**

| Gewünschte Änderung | Wo vorzunehmen |
| --- | --- |
| Wer freigeben darf | **System settings › Users**: Weisen Sie Mitgliedern die Rolle **Sales manager** zu; jede Person mit dieser Rolle ist freigabeberechtigt |
| Felder für Firmen und Kontakte | **System settings › Custom fields**; siehe [Benutzerdefinierte Felder](custom-fields.md) |
| Rollen einzelner Personen | **System settings › Users** |
| Befugnisse je Rolle | **System settings › Roles & permissions**: Anzeigen, Erstellen, Bearbeiten und Löschen pro Datensatztyp samt Geltungsbereich; Vertriebsfunktionen wie Zuweisen, Freigeben, Exportieren und WhatsApp-Versand sowie Seitenfreigaben |
| Wann eine Freigabe erforderlich ist | **System settings › AI › Skills**: Passen Sie die Freigabestandards in den beiden Skills `opportunity-follow-up` und `approval-review` einheitlich an. **Opportunity follow-up** prüft anhand dieser Regeln, welche Konditionen eine Freigabe erfordern, und **Approval review** leitet daraus seine Empfehlung ab |

Die Freigabestandards sind Leitlinien für die Agenten, keine technisch erzwungenen Sperren: Im Code erzwingt nichts eine Freigabe, bevor ein Deal in die nächste Phase wechseln kann.

**Was Codeänderungen erfordert**

- **Freigabeschritte und Freigebende**: Der Ablauf ist in `approvals/deal/` definiert und wird vom Approvals-Plugin ausgeführt. Nach einer Änderung erscheint die neue Version als Kandidat, den Administratoren unter **System settings › Approvals** aktivieren; laufende Anträge werden noch nach der Version abgeschlossen, mit der sie gestartet wurden.
- **Freigabestatus und Übergänge**: in `server/providers/crm/approvals.ts`, verknüpft mit dem Ablauf in `approval-flow.ts`.
- **Freigabethemen**: Passen Sie die Themenoptionen in `schema.ts`, die Texte in `client/locales/crm/` sowie die Themenbezeichnungen (`topicNames`) jeder Sprache in `server/locales/crm-ai/texts/` an.
- **Standard-Berechtigungssätze für den Vertrieb**: definiert in `crmPermissionSet` in `resources.ts`. Der Seed schreibt sie einmalig bei der Erstinstallation und überschreibt sie bei späteren Starts nie wieder. Jedes neue Objekt und jede neue Aktion erscheint auf der Seite für Rolleneinstellungen, sobald sie in `resources.ts` registriert sind.
- **Nach Berechtigungsänderungen prüfen**: Führen Sie `pnpm exec vitest run tests/logic/authorization-assignment-safety.test.ts` aus. Vergeben Sie keine Geschäftsberechtigungen pauschal an alle angemeldeten Benutzer und erweitern Sie nicht die integrierte Member-Rolle.

Weitere Details finden Sie unter [Rollen und Berechtigungen](roles-and-permissions.md) und [Freigaben](approvals.md).

## Skills und Anweisungen der Agenten ändern

NocoCRM verfügt über sieben Agenten: den **Sales Expert** für Unterhaltungen sowie sechs Hintergrund-Agenten – **Lead follow-up**, **Opportunity follow-up**, **Approval review**, **Task preparation**, **Company signals** und **Form capture**. Alle laufen auf dem Agents-Plugin.

**Anpassungen über die Oberfläche**

| Gewünschte Änderung | Wo vorzunehmen |
| --- | --- |
| Inhalt der Methoden-Skills | **System settings › AI › Skills**; Änderungen wirken sofort |
| Modell, Skills und Anweisungen eines Hintergrund-Agenten | **AI › Agents**: Agenten öffnen und unter **Settings** anpassen |
| Wann ein Hintergrund-Agent automatisch startet | Schalter des jeweiligen Agenten unter **AI › Agents** |
| Unternehmensvorstellung, Produktpreise, Nachfass-Rhythmus | **System settings › AI › Business guidance**; gilt für Unterhaltungen und alle Hintergrundläufe außer **Company signals** |
| KI-Arbeitssprache | **System settings › Business settings** |
| Verfügbare Modelle für Unterhaltungen | **Available models** beim **Sales Expert** unter **AI › Agents** |
| Modelldienste | **System settings › AI › Model services** |

Ein integrierter Skill, den Sie geändert haben, wird bei einem Upgrade von NocoCRM nicht mehr überschrieben. Unveränderte Skills werden beim Start der neuen Version automatisch auf den neuen Stand aktualisiert.

**Was Codeänderungen erfordert**

- **Ausgangsinhalt der integrierten Skills**: in `ai/skills/<name>/SKILL.md` (insgesamt sechs). Um einen weiteren Skill hinzuzufügen, legen Sie einen Ordner an, tragen den Namen in `METHOD_SKILLS` in `server/providers/crm-agents/skill.ts` ein und schreiben den Code, der ihn einliest.
- **System-Prompt des Sales Expert**: wird im Code zusammengesetzt und lässt sich nicht über die Oberfläche bearbeiten. Die Basisanweisungen liegen in `crm-agents/preset.ts`, die Gesprächsregeln in `rules.ts` und die Methoden zum Abfragen und Vorschlagen von Änderungsplänen in `skill.ts`.
- **Arbeitsweise der Hintergrund-Agenten**: Die gemeinsamen Regeln stehen in `crm-agents/background.ts`. Die Prompts der einzelnen Agenten liegen unter `server/providers/crm/`: `lead-evaluation.ts`, `opportunity-evaluation.ts`, `approval-review.ts`, `task-preparation.ts`, `company-signals.ts` und `form-capture.ts`. Die spezifische Logik für die Formulare neuer Leads und neuer Deals befindet sich in `lead-capture.ts` und `opportunity-capture.ts`.

Unabhängig von Ihren Anpassungen gilt stets: Ein Agent ändert Daten nur über einen Änderungsplan, der erst nach menschlicher Bestätigung ausgeführt wird, und er sieht ausschließlich dieselben Daten wie die aktuell angemeldete Person.

Weitere Informationen finden Sie unter [Agenten](agents.md).
