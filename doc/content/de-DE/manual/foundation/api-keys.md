---
title: API-Schlüssel
metaDescription: Vergleichen Sie persönliche API-Schlüssel und Systemschlüssel in NocoBase, stellen Sie Zugangsdaten nach dem Prinzip der minimalen Rechte aus, prüfen Sie Mitgliederschlüssel, legen Sie globale Regeln fest und beheben Sie API-Authentifizierungsfehler.
---

Wenn Skripte, CI/CD-Pipelines, BI-Synchronisierungen, Drittanbieterdienste, die [App-CLI](cli-and-mcp.md) oder MCP-Clients ohne Browser-Sitzung auf Ihre Anwendung zugreifen, erfolgt die Authentifizierung über den Header `x-api-key`. Alle Anfragen mit API-Schlüssel durchlaufen dieselben serverseitigen Prüfungen wie [Rollen und Berechtigungen](roles-and-permissions.md).

- **Persönliche Schlüssel**: **Personal settings › Personal API keys** (`/main/me/api-keys`)
- **Administration**: **System settings › API keys** (`/main/settings/api-keys`)

## Persönliche Schlüssel vs. Systemschlüssel

Betreiben Sie Produktivintegrationen niemals mit einem persönlichen Schlüssel (sie fallen aus, sobald die betreffende Person das Unternehmen verlässt), und geben Sie umgekehrt keinen Systemschlüssel für ein persönliches Skript aus (es fehlt die benutzerspezifische Datentrennung):

| Kriterium | Persönliche Schlüssel | Systemschlüssel |
| --- | --- | --- |
| **Identität** | Handelt als Benutzer: **aktuelle Benutzerberechtigungen ∩ ausgewählte Scopes** | Eigenes Dienstkonto und eigenes Berechtigungsset (imitiert nicht den Verantwortlichen) |
| **Personalwechsel** | Automatisch ungültig oder eingeschränkt, wenn das Konto deaktiviert wird oder Rollen verliert | Der zugewiesene Verantwortliche erhält nur Ablauf-/Inaktivitätshinweise; **läuft beim Ausscheiden weiter** |
| **Berechtigungen nachträglich ändern** | Nein (neuen Schlüssel ausstellen und alten widerrufen) | Jederzeit online bearbeitbar mit vollständigem Änderungsverlauf |
| **Zeilenebene (Row-Level Scope)** | Folgt dem Benutzer, optional auf bestimmte Datensätze einschränkbar | **All** oder **Specific records** (Einschränkungsregeln gelten weiterhin) |
| **Typischer Einsatz** | Persönliche Skripte, lokales Debugging, persönlicher CLI-/MCP-Zugriff | ERP-/CRM-Synchronisierung, BI-Feeds, gemeinsame Produktiv-CI/CD |

Für beide Schlüsseltypen gelten drei feste Grenzen: **kein Seitenzugriff**, **keine Ausführung von `humanOnly`-Aktionen** und **kein Erstellen, Rotieren oder Widerrufen anderer Schlüssel**.

## Ausstellung, Rotation und Governance

### Persönliche Schlüssel

Jeder angemeldete Benutzer kann seine eigenen Schlüssel einsehen und widerrufen; zum Erstellen und Rotieren ist die Berechtigung **Create personal API keys** erforderlich. Wählen Sie nur die wirklich benötigten Aktionen aus – der Klartext wird beim Erstellen oder Rotieren nur einmal angezeigt. Geht ein Schlüssel verloren, rotieren Sie ihn direkt an Ort und Stelle.

### Systemschlüssel und Prüfung von Mitgliederschlüsseln

Administratoren verwalten anwendungsweite Systemschlüssel unter **System settings › API keys** und prüfen oder widerrufen riskante bzw. inaktive Mitgliederschlüssel unter **Review member keys** (ohne den Klartext einzusehen).

![System settings › API keys zur Verwaltung von Integrations-Systemschlüsseln, Verantwortlichen und Änderungsverlauf](https://static-docs.nocobase.com/v3/manual/foundation/api-keys-system-v2.webp)

### Globale Schlüsselregeln

Unter **Key rules** definieren Sie organisationsweite Vorgaben für neu erstellte oder rotierte Schlüssel (schreibgeschützt, wenn sie durch Umgebungsvariablen oder `config.locked` gesperrt sind):

![System settings › API keys › Key rules zur Konfiguration von Berechtigungsrichtlinien, maximaler/standardmäßiger Gültigkeit und automatischer Deaktivierung bei Inaktivität](https://static-docs.nocobase.com/v3/manual/foundation/api-keys-rules-v2.webp)

- Deaktivieren Sie standardmäßig persönliche Schlüssel mit „Same permissions as me“, sodass Scopes explizit ausgewählt werden müssen;
- Begrenzen Sie die maximale und standardmäßige Lebensdauer persönlicher Schlüssel (Standard: `90` Tage);
- Deaktivieren Sie inaktive Schlüssel optional nach 30–180 Tagen automatisch und benachrichtigen Sie den Verantwortlichen eine Woche vorab.

## APIs aufrufen und Fehler beheben

```bash
# Einen für Scoped-API-Schlüssel freigegebenen Endpunkt aufrufen
curl -H "x-api-key: <your-api-key>" https://your-app.example.com/api/orders

# OpenAPI-JSON abrufen (Swagger UI unter /api/swagger/docs)
curl -H "x-api-key: <your-api-key>" https://your-app.example.com/api/swagger
```

| Fehlergrund | Bedeutung und Lösung |
| --- | --- |
| `401 KEY_EXPIRED` / `KEY_NOT_FOUND` | Schlüssel abgelaufen, widerrufen, deaktiviert oder Konto des Inhabers deaktiviert – rotieren oder Status prüfen |
| `403 SCOPED_KEY_FORBIDDEN` | Endpunkt ist nicht für Scoped-Schlüssel freigegeben – bitten Sie Ihren Coding-Agenten, ihn bei Bedarf freizugeben |
| `403 KEY_SCOPE` | Aktion wurde dem Schlüssel nicht gewährt oder dem Benutzer entzogen – über die [Berechtigungsprüfung](roles-and-permissions.md) nachvollziehen |
| `403 KEY_HUMAN_ONLY` | Kritische Aktion, die auf Browser-Sitzungen beschränkt ist – nicht per API-Schlüssel ausführbar |

## Endpunkte mit dem Coding-Agenten für API-Schlüssel freigeben

Geschäftsendpunkte lehnen Scoped-API-Schlüssel standardmäßig ab, bis sie explizit mit Guards und Datenrichtlinien abgesichert wurden:

```prompt
Gib API-Schlüssel-Zugriff für Verkaufsaufträge frei: Erlaube das Auflisten von Aufträgen und das Aktualisieren des Versandstatus über API-Schlüssel unter Einhaltung der Rollen- oder ausgewählten Datensatz-Scopes; belasse „Auftrag stornieren“ und „Erstattung“ strikt als humanOnly-Aktionen im Browser.
```

## Weiterführende Dokumentation

- Effektive Schlüsselberechtigungen prüfen: [Rollen und Berechtigungen](roles-and-permissions.md)
- API-Schlüssel in Headless-CI mit der CLI nutzen: [CLI und MCP](cli-and-mcp.md)
- Umgebungsvariablen und Konfigurationssperren: [Anwendungskonfiguration](../operations/configuration.md)
- Entwicklerreferenz: [Entwickeln › API-Schlüssel und Dienstkonten](../../develop/app/server/authentication.md#api-schlüssel-und-dienstkonten)
