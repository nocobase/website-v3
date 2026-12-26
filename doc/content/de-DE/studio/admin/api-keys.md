---
title: API-Schlüssel
metaDescription: Erstellen und verwalten Sie Organisationsschlüssel sowie persönliche Schlüssel für den programmgesteuerten Zugriff nach dem Prinzip der minimalen Rechtevergabe in CI-Pipelines, Skripten und Integrationen.
---

Mit API-Schlüsseln können Sie Studio programmgesteuert ohne Browser-Sitzung aufrufen – etwa um Build-Artefakte aus CI-Pipelines hochzuladen, Testanwendungen bereitzustellen oder geplante Berichts- und Health-Check-Skripte auszuführen. Jeder Schlüssel lässt sich nach Berechtigungsgruppen eingrenzen und nach dem Prinzip der minimalen Rechtevergabe auf bestimmte Projekte oder Anwendungen beschränken.

## Schlüsseltypen

Studio unterscheidet zwei Arten von API-Schlüsseln: **Organisationsschlüssel** für gemeinsame Team-Automatisierung und **persönliche Schlüssel** für individuelle Skripte.

| Typ | Verwaltet unter | Identitätsmodell und Berechtigungsumfang | Typische Anwendungsfälle |
| --- | --- | --- | --- |
| Organisationsschlüssel | **Settings › Members & permissions › API keys** | Eigenständige Service-Account-Identität unabhängig von einzelnen Mitgliedern; besitzt ausschließlich die am Schlüssel gewählten Berechtigungen | CI-Pipelines, langlebige Systemintegrationen, automatisierte Builds und Deployments |
| Persönlicher Schlüssel | **Account settings › API keys** | Handelt im Namen des erstellenden Mitglieds; die effektiven Berechtigungen entsprechen der Schnittmenge aus aktuellen Kontoberechtigungen und gewähltem Schlüsselumfang | Persönliche CLI-Skripte und Ad-hoc-Automatisierungstools |

- **Personalwechsel beeinträchtigen Organisationsschlüssel nicht**: Organisationsschlüssel sind von einzelnen Benutzerkonten entkoppelt und funktionieren auch dann weiter, wenn die erstellende Person das Team verlässt oder ihre Rolle wechselt. In Audit-Protokollen erscheint der Schlüsselname mit dem Hinweis **API key**.
- **Persönliche Schlüssel folgen den Kontoberechtigungen**: Verliert ein Mitglied eine Berechtigung oder wird sein Konto deaktiviert, verlieren alle zugehörigen persönlichen Schlüssel den entsprechenden Zugriff sofort.
- **Automatisch verwaltete Schlüssel für Repository-CI bevorzugen**: Nutzen Sie für CI-Berichte und automatisierte Deployments eines Repositorys nach Möglichkeit den automatisch verwalteten Organisationsschlüssel aus [Prüfungen](../configure/checks.md), statt Berechtigungsbereiche manuell zu pflegen.

## Schlüssel erstellen

Gehen Sie auf der jeweiligen Verwaltungsseite wie folgt vor, um einen Schlüssel mit minimalen Rechten auszustellen:

1. Klicken Sie auf **Create key** und vergeben Sie einen eindeutigen Namen samt Beschreibung.
2. Wählen Sie eine vordefinierte Berechtigungsvorlage oder stellen Sie Lese-, Schreib- und Verwaltungsrechte je Gruppe individuell zusammen und grenzen Sie den Geltungsbereich auf bestimmte Projekte oder Anwendungen ein.
3. Legen Sie eine Gültigkeitsdauer fest (Standard: 90 Tage).
4. Kopieren und sichern Sie den Klartextschlüssel unmittelbar nach dem Erstellen. Sobald der Dialog geschlossen wird, lässt sich der vollständige Schlüssel nicht erneut anzeigen.

![Organisationsschlüssel erstellen und Berechtigungsumfang auswählen](https://static-docs.nocobase.com/studio-en-api-key-create-20261111-normal-2x.webp)

### Gängige Berechtigungsvorlagen

| Vorlage | Zulässige Aktionen |
| --- | --- |
| **CI deploy** | Build-Artefakte hochladen, Deployments auslösen und Anwendungsoperationen für ausgewählte Apps ausführen |
| **CI upload** | Ausschließlich Build-Artefakte für ausgewählte Apps hochladen, ohne Berechtigung zum Bereitstellen |
| **Read only** | Projekte, Aufgaben, Berichte und Anwendungsdetails im freigegebenen Bereich lesen |

### Schutz vor Rechteausweitung

- **Keine Rechteausweitung**: Beim Erstellen oder Bearbeiten eines Schlüssels können Sie nur Berechtigungen vergeben, über die Sie selbst verfügen, und den Zugriff ausschließlich auf Projekte und Anwendungen beschränken, auf die Sie selbst Zugriff haben.
- **Keine Verwaltung von Schlüsseln, Konten oder Protokollen**: Kein API-Schlüssel darf andere Schlüssel erstellen, rotieren oder widerrufen, Mitgliederkonten verwalten, Rollen bearbeiten oder Diagnoseprotokolle exportieren.
- **Geschützte Umgebungen erfordern weiterhin menschliche Freigabe**: Selbst mit der Berechtigung **CI deploy** kann ein API-Schlüssel nicht direkt in eine geschützte Umgebung bereitstellen – er kann lediglich eine Deployment-Anforderung einreichen, die eine freigabeberechtigte Person in Studio freigibt.

## Schlüssel rotieren und widerrufen

Über die Schlüsselliste steuern Sie den gesamten Lebenszyklus von Organisations- und persönlichen Schlüsseln:

- **Berechtigungen bearbeiten**: Bei Organisationsschlüsseln lassen sich Berechtigungsgruppen sowie Projekt- und Anwendungsbereiche anpassen, ohne den Schlüsselwert zu ändern.
- **Rotieren**: Behält Schlüsselname, Berechtigungsumfang und Identität bei und erzeugt einen neuen geheimen Schlüsselwert. Der bisherige Wert wird sofort ungültig – aktualisieren Sie Ihre CI-Secrets oder Skripte umgehend.
- **Deaktivieren und aktivieren**: Sperrt API-Aufrufe mit diesem Schlüssel vorübergehend; nach abgeschlossener Fehleranalyse oder bei erneutem Bedarf können Sie ihn wieder aktivieren.
- **Löschen**: Widerruft den Schlüssel dauerhaft und entfernt seine Berechtigungen, während der Schlüsselname in historischen Audit-Protokollen erhalten bleibt.

Organisationsschlüssel führen ein vollständiges Aktivitätsprotokoll über Erstellung, Umbenennung, Berechtigungsänderungen, Rotation, Deaktivierung und Löschung. Bei Repository-verwalteten CI-Schlüsseln wird das zugehörige Quell-Repository in der Liste angezeigt; das manuelle Deaktivieren oder Löschen unterbricht CI-Meldungen und automatisierte Deployments für dieses Repository sofort.

### Empfehlungen für Governance und Sicherheit

- **Erstellung persönlicher Schlüssel bei Bedarf einschränken**: Möchte Ihr Team verhindern, dass reguläre Mitglieder persönliche Schlüssel anlegen, entziehen Sie deren Rolle unter [Mitglieder und Rollen](members-and-roles.md) die Berechtigung zur Erstellung persönlicher API-Schlüssel. Vorhandene eigene Schlüssel können Mitglieder weiterhin einsehen und widerrufen.
- **Schlüssel über Umgebungsvariablen übergeben**: Übergeben Sie `NB_STUDIO_SERVER` und `NB_STUDIO_API_KEY` in CI-Pipelines über den Secret Manager Ihres CI-Systems an `nb-studio` (siehe [nb-studio CLI-Referenz](../reference/cli.md)). Committen Sie niemals Klartextschlüssel in Repositories und geben Sie sie nicht in Build-Protokollen aus.
