---
title: "Anpassung"
description: "Passen Sie NocoITAM an Ihren Betrieb an: was sich direkt in der Oberfläche einstellen lässt und welche Stellen im Code bei Änderungen an Seiten, Berechtigungen, Abläufen und Agenten relevant sind."
---

Viele Anpassungen lassen sich direkt über die Oberfläche vornehmen, ohne eine Zeile Code zu ändern. Wenn dennoch Code angepasst werden muss, empfehlen wir, dies einem Coding-Agenten zu übergeben, der anhand von `AGENTS.md` im Repository alle Details und Prüfungen berücksichtigt. Wie Sie Felder ändern oder Tabellen ergänzen, lesen Sie unter [Datenmodell](data-model.md#change-the-data-model).

**Was sich direkt in der Oberfläche anpassen lässt**

| Gewünschte Anpassung | Wo |
| --- | --- |
| Zusätzliche Angaben für eine bestimmte Asset-Art erfassen | **Reference data › Categories**: die **Extended fields** der jeweiligen Kategorie bearbeiten |
| Standardausstattung für neue Mitarbeitende | **Reference data › Departments**: die **Onboarding kits** der jeweiligen Abteilung und Position |
| Nummernformate, Erinnerungstage, Währung und Zeitzone | **System settings › Business settings**; siehe [Geschäftseinstellungen](settings.md) |
| Wer Bestellungen und Aussonderungen freigeben darf | **System settings › Business settings › General**; siehe [Wer freigeben darf](settings.md#who-may-approve) |
| MDM-Verbindungen und Prüfregeln | **System settings › Business settings › MDM**; siehe [Intune und Jamf verbinden](device-sync.md) |
| Rollen einzelner Personen und Befugnisse je Rolle | **System settings › Users** und **System settings › Roles & permissions**; siehe [Rollen und Berechtigungen](roles-and-permissions.md) |
| Unternehmensregeln, Standardausstattung, Budgets und Austauschzyklen | **System settings › AI › Business guidance** – gilt für alle Agenten |
| Arbeitsweise der KI | **System settings › AI › Skills** sowie Skills und Anweisungen jedes Agenten auf seiner Seite unter **Agents**; Änderungen greifen sofort |
| Wann Hintergrund-Agenten eigenständig laufen und welche Formulare **AI organise** anbieten | Die Schalter unter **Agents** |
| Welches Modell verwendet wird | Auf der jeweiligen Seite des Agenten unter **Agents**; standardmäßig das Standard-Chatmodell aus **System settings › AI › Model services** |
| In welcher Sprache die KI schreibt | **AI working language** unter **System settings › Business settings › General** |
| Standardspalten, Sortierung und Filter einer Liste | **Table settings** direkt in der Liste; siehe [Tabelleneinstellungen](devices.md#table-settings) |

Ein integrierter Skill, den Sie bearbeitet haben, wird bei künftigen Upgrades nicht mehr automatisch überschrieben; unveränderte Skills werden beim Start einer neuen Version automatisch auf den neuen Stand aktualisiert.

**Regeln vor Codeänderungen**

- **Alle Texte werden lokalisiert**: Jede Zeichenkette der Oberfläche liegt in `client/locales/`, mit einer eigenen Datei für jede der 12 Sprachen. Siehe [Lokalisierung](../../core/developing-apps/localization.md).
- **APIs sichern sich selbst ab**: Jede neue `/api`-Route prüft Anmeldung und Berechtigungen eigenständig, ist in der API-Dokumentation deklariert und nutzt die standardisierte Fehlerstruktur. Die Geschäftslogik gehört in die Services unter `server/providers/itam/`. Siehe [HTTP-Routen und APIs](../../core/developing-apps/apis-and-services.md) und [Authentifizierung, Berechtigungen und Datenbereiche](../../core/developing-apps/authentication-and-permissions.md).
- **Tests gehören nach `tests/`**: Testen Sie jede API angemeldet, abgemeldet und ohne Berechtigung.

**Eine Seite hinzufügen**

1. Erstellen Sie die Seitenkomponente in `client/pages/itam/` und exportieren Sie sie als Default-Export; siehe [Seiten, Routen und Navigation](../../core/developing-apps/pages-routes-and-navigation.md).
2. Deklarieren Sie Route und Menüplatzierung in `client/routes.ts`. Jede Seite mit Menüeintrag wird automatisch zu einer Seitenberechtigung, identifiziert über ihren Routennamen.
3. Benötigt die Seite Serverdaten, ergänzen Sie eine API in `server/routes/itam/` und lagern Sie die Geschäftslogik in einen Service aus.
4. Machen Sie die Seite für die IT-Rollen sichtbar: Rollenberechtigungen bestehender Installationen werden nicht überschrieben; nehmen Sie die Seite daher entweder in `ADDED_PAGES` in `server/providers/itam/reconcile-grants.ts` auf (dann wird sie beim Start ergänzt) oder lassen Sie sie von einer Administratorin bzw. einem Administrator unter **System settings › Roles & permissions** aktivieren.

**Berechtigungen und Abläufe anpassen**

- **Neue Geschäftsaktion**: Ergänzen Sie sie in den `actions` der Tabelle in `server/providers/itam/collections.ts` samt dem Text für den Berechtigungstitel. Daraus liest die Seite für Rolleneinstellungen die vergebbaren Aktionen.
- **Status und Übergänge**: Definiert in `server/lifecycles/`. Bestehende Datensätze verweisen auf Version 1 einer Definition; legen Sie für Änderungen an Status, Übergängen oder Bedingungen stets eine neue Version an, statt Version 1 zu verändern.
- **Freigabeabläufe**: Freigaben von Bestellungen und Aussonderungen laufen über das Approvals-Plugin mit den Abläufen in `approvals/purchase-order` und `approvals/disposal`. Die Schlüssel der Abläufe sowie die Namen der verwendeten Funktionen werden mit jeder Freigabe gespeichert und dürfen daher nicht umbenannt werden. Eine neue Version eines Ablaufs muss eine Administratorin oder ein Administrator unter **System settings › Approvals** aktivieren.
- **Standardberechtigungen der beiden Geschäftsrollen**: Die Seed-Daten schreiben sie genau einmal bei der Erstinstallation; spätere Starts überschreiben sie nicht. Führen Sie nach Berechtigungsänderungen `pnpm exec vitest run tests/server/authorization-assignment-safety.test.ts` aus. Vergeben Sie keine Geschäftsberechtigungen an alle angemeldeten Benutzer und erweitern Sie nicht die integrierte Rolle Member.

**Agenten anpassen**

| Gewünschte Änderung | Ort |
| --- | --- |
| Ursprungsinhalt der integrierten Skills | `ai/skills/<name>/SKILL.md`. Wenn Sie einen bereits ausgelieferten Skill ändern, fügen Sie den Hash der abgelösten Version in `server/providers/itam-agents/shipped-skills.ts` hinzu, damit unveränderte installierte Skills automatisch aktualisiert werden |
| Anweisungen und Werkzeuge von Asset Steward | `server/providers/itam-agents/`: Basisanweisungen in `preset.ts`, Arbeitsweise in `skill.ts`, Werkzeuge in `assistant.ts`, Abfragen in `reads.ts` |
| Standardanweisungen der Hintergrund-Agenten (auf jeder Agenten-Seite überschreibbar) | Gemeinsame Regeln in `server/providers/itam-agents/work-agents.ts`; Freigabe-Assistent in `server/providers/itam/approval-review.ts`, Nachverfolgung von MDM-Abweichungen in `device-sync-followup.ts` |
| **AI organise**, Diagnosen und Dokumentenanalyse | `server/providers/itam/ai-reading.ts` |
| Aktionen, die ein Plan enthalten darf | `server/providers/itam/ai-writes.ts` und `server/routes/itam/ai-records.ts` |

Sowohl für den **Approval assistant** als auch für die Nachverfolgung von MDM-Abweichungen gibt es Evaluierungsfälle (`server/providers/itam/evals/`). Bevor Sie einen Skill, Anweisungen oder das Modell ändern, rufen Sie mit einem Konto mit Berechtigung für die Geschäftseinstellungen `POST /api/itam/ai/evals/approval-review` oder `POST /api/itam/ai/evals/device-sync` auf. Der Endpunkt prüft alle Fälle gegen das aktuelle Standard-Chatmodell und meldet, wie viele bestanden haben und wo Probleme aufgetreten sind.

Unabhängig von Ihren Anpassungen gilt stets: Alles, was ein Agent schreibt, läuft über einen Plan oder Vorschlag und wird erst nach menschlicher Bestätigung ausgeführt – und ein Agent sieht immer exakt dieselben Daten wie die aktuell angemeldete Person. Weitere Informationen finden Sie unter [Agenten](agents.md).
