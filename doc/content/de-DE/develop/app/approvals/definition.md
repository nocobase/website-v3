---
title: Definition
metaDescription: "Struktur einer Freigabedefinition: Verzeichnisaufbau, zentrale JSON-Dateien, Daten- und Berechtigungsregeln, Ablaufknoten, Verzweigungsausdrücke, Abteilungszuweisung und Testformat."
---

Jede Freigabe besteht aus einem Satz Textdateien unter `approvals/<key>/` im Anwendungs-Repository, wobei der Verzeichnisname als Freigabeschlüssel dient. Führen Sie nach dem Bearbeiten von Dateien `pnpm nocobase approvals check` aus, um jede Datei mit Zeilennummern und JSON-Pointern zu validieren; die Ausgabe der Prüfung ist maßgeblich.

## Paketaufbau und zentrale Dateien

Im Anwendungs-Repository liegt jede Freigabe unter `approvals/<key>/`, wobei der Verzeichnisname als eindeutiger Schlüssel dient. Wenn Sie Pull Requests prüfen oder im Pro-Designer **View changes › All files** öffnen, zeigt diese Übersicht, worauf sich eine Änderung auswirkt:

| Datei oder Verzeichnis | Entsprechende Funktion oder Designer-Tab | Worauf beim Review achten |
| --- | --- | --- |
| `approval.json` | Basisinformationen (Name, Symbol, Kategorie, Titelvorlage, Dokumentnummernformat, Zusammenfassungsfelder, Standard-Feldreihenfolge) | Felder aus der Titelvorlage müssen in jedem Schritt sichtbar sein; Nummernformat und Rücksetzzeitraum prüfen |
| `model.json` | Formularfelder (Feldtypen, Optionen, Validierung, Beziehungen, Anhänge) | Neue Felder sind in späteren Schritten standardmäßig schreibgeschützt; vertrauliche Felder prüfen |
| `flow.json` | Ablaufdiagramm (Knoten, Verzweigungen, Bearbeiterregeln, Freigabemethoden, zulässige Aktionen) | Verzweigungsgrenzen, Bearbeiterregeln und mögliche Änderungen an einem Knoten-`key` prüfen |
| `permissions.json` | Knoten-Tab **Fields** (verborgen, schreibgeschützt, bearbeitbar, Pflichtfeld je Schritt) | Sicherstellen, dass vertrauliche Felder in eingeschränkten Schritten und Kopieknoten verborgen sind |
| `locales/<lang>.json` | Lokalisierte Texte (Namen, Feldtitel, Optionen, Schrittnamen) | Vollständigkeit der Standardsprache prüfen; beim Umbenennen von Knoten bestehende Schlüssel beibehalten |
| `env.json` | Direkt benannte Benutzer (nur Entwicklungs- und Testkonten) | Sicherstellen, dass keine Produktivbenutzer ins Repository committet wurden |
| `hooks/` | Ereignisse (`hooks/<moment>.ts`) | Prüfen, welche Geschäftstabellen gelesen/geschrieben werden, Auslösezeitpunkte und externe Synchronisierung |
| `tests/` | Automatisierte Testfälle und Fixtures | Prüfen, ob zentrale Geschäftsregeln und Berechtigungsgrenzen abgedeckt sind |
| `notifications.json` | Pro-Tab **Notifications** (Abweichungen auf Freigabeebene) | Nur Pro; Empfänger, Kanäle und Feldsichtbarkeit prüfen |
| `steps/` | Pro-Knoten-Tab **Interface** (eigene Formularseiten) | Nur Pro; prüfen, ob keine Pflichtfelder ausgelassen wurden |
| `prints.json`, `prints/` | Pro-Einstellungen **Print** (Druckvorlagen und Word-Dateien) | Nur Pro; prüfen, wer in welchem Status drucken darf, sowie die Variablen der Word-Vorlagen |
| `connections/` | Kein Designer-Tab (Notizen und Typdateien zu externen Verbindungen) | Nur Pro; sicherstellen, dass keine Zugangsdaten enthalten sind |

Die Community-Edition deckt die zentralen Freigabedefinitionsdateien und grundlegende Ereignisse (Hauptdatenbank und synchrone Serveraufrufe) ab. Mit dem Professional-Plugin (`@nocobase/app-plugin-approvals-pro`) stehen zusätzlich freigabeweite Benachrichtigungsüberschreibungen (`notifications.json`), eigene Formularseiten (`steps/`), Druckvorlagen (`prints.json`), Begleitdateien zu externen Verbindungen (`connections/`), externes DB-Zurückschreiben und asynchrone Ereignisse sowie erweiterte Ablaufoptionen wie Abstimmungen, Weiterleiten, Mitzeichner hinzufügen, Deduplizierung und Zuweisung an Administratoren bei unbesetzter Rolle zur Verfügung. Pakete mit diesen Pro-Erweiterungen benötigen das registrierte Pro-Plugin für Prüfung und Import.

```text
approvals/
  expense-claim/
    approval.json        Name, Symbol, Kategorie, Antragstitel und Zusammenfassungsfelder
    model.json           Felder des Antragsformulars
    flow.json            Knoten, Verzweigungen, Bearbeiter und zulässige Aktionen
    permissions.json     Feldberechtigungen je Schritt
    locales/<lang>.json  Lokalisierte Texte
    env.json             Konkrete Benutzer (nur Entwicklungs- und Testkonten)
    hooks/<moment>.ts    Optional: Ereignisse
    lib/*.ts             Optional: gemeinsame reine Hilfsfunktionen für Hooks und Seiten
    tests/               Optional: automatisierte Testfälle und Fixtures
    notifications.json   Optional, Pro: abweichende Benachrichtigungen auf Freigabeebene
    steps/<node>.tsx     Optional, Pro: eigene Formularseiten
    prints.json          Optional, Pro: Einstellungen der Druckvorlagen
    prints/*.docx        Optional, Pro: Word-Vorlagendateien
    connections/<name>/  Optional, Pro: Begleitdateien zu externen Verbindungen
```

Mit registriertem `@nocobase/app-plugin-approvals-pro` können Freigabepakete zusätzlich `notifications.json`, `steps/`, `prints.json`, `prints/`, `connections/` sowie Einstellungen wie `mode: "vote"`, `settings.dedupe`, `onEmpty: "admin"`, `actions.transfer`, `actions.addSigner` und knotenbezogene `notifications` nutzen. Wenn Pro in der Zielanwendung nicht aktiviert ist, entfernen Sie diese Dateien und Schlüssel vollständig (auch bei Wert `false`), damit Prüfung und Import erfolgreich sind.

- **`approval.json`**: deklariert `name` (erforderlich), `icon` (Name eines Lucide-Symbols), `category`, `title` (mit `{{field}}` referenzierte Felder müssen beim Starten, erneuten Einreichen sowie in jedem `approve`-, `handle`- und `cc`-Schritt sichtbar sein; unterstützt außerdem `{{applicant.nickname}}` und `{{documentNo}}`), optional `numbering` (Dokumentnummernformat bis 64 Zeichen mit genau einem Laufnummern-Platzhalter wie `{{0000}}` sowie beliebiger Kombination aus `YYYY`/`YY`, `MM`, `DD` und Trennzeichen wie `CG-{{YYYY-MM}}-{{0000}}` oder `CG/{{YYYY}}/{{MM}}/{{0000}}`, das sich nach der kleinsten Datumseinheit in `approvals.timeZone` zurücksetzt), `summary` (höchstens drei empfohlen; mehr als sechs schlagen bei der Schemaprüfung fehl), optional `refKey` (z. B. `"purchases:{{orderNo}}"`) sowie `startFormOrder`.
- **`model.json`**: deklariert ein geordnetes `fields`-Array (`name`, `type` sowie optional `interface`, `ui` und `validation`):
  - Standardwerte unterstützen `{{today}}`, `{{now}}` und `{{actor.id}}` (für `belongsTo` mit Ziel `users`).
  - Validierungen unterstützen `minimum` / `maximum`, `minLength` / `maxLength` / `pattern`, `minItems` / `maxItems` sowie `nullable: false` (selbst beim Speichern von Entwürfen erforderlich).
  - Einfachauswahl nutzt `type: "enum"`, Mehrfachauswahl nutzt `type: "json"` mit `interface: "multiSelect"`; Beziehungen unterstützen `belongsTo` (Snapshot), `hasOne` und Untertabellen; Anhänge nutzen `belongsTo` / `hasMany` mit Ziel `files`.
- **`permissions.json`**: setzt jedes Feld auf oberster Ebene pro Spalte (`start`, `resubmit` sowie jeder `approve`-, `handle`- und `cc`-Knotenschlüssel; ein `parallel`-Knoten hat keine eigene Spalte, wohl aber jeder Freigabeknoten innerhalb seiner Zweige) auf `hide` (Standard), `read`, `edit` oder `req` (`cc` akzeptiert nur `hide` / `read`). Aktualisieren Sie Spalten beim Hinzufügen oder Umbenennen von Knoten.
- **`locales/<lang>.json`**: enthält flache Schlüssel-Wert-Übersetzungen pro Sprache, beginnend mit der Standardsprache der Anwendung (Standard `en-US`); fehlende Schlüssel in der Standardsprache, die aus `flow.json` referenziert werden, schlagen mit `LOCALE_KEY_MISSING` fehl.
- **`env.json`**: speichert umgebungsspezifische Personen und Schrittüberschreibungen (vom Definitions-Hash ausgenommen): `start.users` und `nodes.<key>.users` befüllen `{ "type": "env" }`; `start.initiators`, `nodes.<key>.assignee` und `nodes.<key>.to` ersetzen die Standardpersonen eines beliebigen Schritts in der aktuellen Umgebung (`[]` oder `null` stellt die Standards wieder her; übergeben Sie `keep`, wenn Überschreibungen nach einer Änderung der Ablaufstandards beibehalten werden sollen). Beim Import nicht gefundene Benutzernamen werden unter `unknownUsers` protokolliert.

### Benachrichtigungsüberschreibungen auf Paketebene

<span class="edition-badge professional" title="Verfügbar in der Professional- und Enterprise-Edition">Professional+</span>

Innerhalb eines Freigabepakets unterstützt `notifications.json` einen freigabeweiten Schalter `enabled` (`false` schaltet alle Benachrichtigungen stumm und bewahrt gespeicherte Regeln), freigabeweite Standardkanäle `channels` (Weglassen erbt alle aktivierten, benutzererreichbaren Kanäle der Anwendung) sowie ereignisspezifische Überschreibungen `events`; Knoten in `flow.json` können zusätzlich knotenbezogene `notifications` angeben (mit Vorrang vor Freigabeüberschreibungen). Innerhalb jedes Ereignisses legt `"default": { "title"?, "body"? }` den kanalübergreifenden gemeinsamen Text fest, während kanalspezifische Überschreibungen nur dort ergänzt werden, wo Text oder Schalter abweichen (`false` oder `"enabled": false` deaktiviert alle Kanäle für dieses Ereignis). Behalten Sie bestehende Übersetzungsschlüssel beim Umbenennen oder Verschieben von Knoten bei; erfordert `@nocobase/app-plugin-approvals-pro`.

### Druckvorlagen

<span class="edition-badge professional" title="Verfügbar in der Professional- und Enterprise-Edition">Professional+</span>

`prints.json` enthält die Druckvorlagen einer Freigabe und entspricht den Einstellungen unter **Print** im Designer. Word-Vorlagendateien liegen in `prints/`. Ohne diese Datei steht nur das integrierte Standarddokument zur Verfügung.

```json
{
  "default": "expense-form",
  "templates": [
    {
      "key": "standard",
      "type": "standard",
      "sections": ["form", "attachments", "approval"]
    },
    {
      "key": "expense-form",
      "type": "word",
      "name": "Expense form",
      "statuses": ["approved"],
      "printers": [
        { "type": "initiator" },
        { "type": "roles", "roles": ["finance"] }
      ],
      "file": { "sha256": "<sha256>", "filename": "expense-form.docx" }
    }
  ]
}
```

- **`templates`** (erforderlich, höchstens 50): `key` beginnt mit einem Kleinbuchstaben und darf Kleinbuchstaben, Ziffern, `_` und `-` enthalten; `type` ist `standard` oder `word`. `name` und `enabled` sind optional.
- **`default`**: `key` der Vorlage, die die Schaltfläche **Print** verwendet; ohne Angabe das Standarddokument.
- **`record`**: Legt fest, ob Drucken und Herunterladen im Verlauf des Antrags festgehalten werden; Standard ist `true`.
- **`statuses`**: Druckbare Status: `running`, `returned`, `approved`, `rejected`, `withdrawn`, `terminated`. Ohne Angabe sind alle eingereichten Status druckbar.
- **`printers`**: Wer drucken darf; ein zutreffender Eintrag genügt. Mögliche Werte für `type`: `viewers`, `initiator`, `handlers`, `cc`, `admins`, `roles`; bei `roles` geben Sie zusätzlich die Rollennamen an. Ohne Angabe darf jeder drucken, der den Antrag sehen kann.
- **Standarddokument** (`standard`): `heading` legt den Titel fest; `sections` wählt aus `form`, `attachments`, `approval` und `comments` (Standard: die ersten drei); `approvalDetail` ist `result` (Ergebnis je Schritt, Standard) oder `full` (gesamter Verlauf); `orientation` ist `portrait` (Standard) oder `landscape`.
- **Word-Vorlage** (`word`): `file` nennt Dateiname und SHA-256 einer `.docx`-Datei in `prints/` mit höchstens 10 MB. Erforderlich ist das Plugin [Vorlagendruck](../../../manual/foundation/template-print.md).

Aktualisieren Sie `sha256`, wenn Sie eine Word-Datei ersetzen; andernfalls schlägt der Import mit `INVALID_PACKAGE` fehl. In der Vorlage liefert `{d.form.<Feld>}` Formularwerte, Variablen wie `{d.nodes.<Knoten-key>.signer}` liefern Schrittergebnisse. Verweist eine Variable auf ein nicht vorhandenes Feld oder einen nicht vorhandenen Schritt, meldet die Prüfung `FIELD_UNKNOWN` oder `STEP_UNKNOWN`.

### Dateien zu externen Verbindungen

<span class="edition-badge professional" title="Verfügbar in der Professional- und Enterprise-Edition">Professional+</span>

Wenn Hooks eine externe Datenbank verwenden, können Sie Begleitdateien wie Notizen und Typdefinitionen in `connections/<Name>/` ablegen. Sie werden dann mit dem Freigabepaket gespeichert und ausgeliefert:

```text
connections/
  erp/
    README.md
    types.ts
```

- Das Verzeichnis hat keine feste Struktur; übernommen werden nur `.json`-, `.ts`-, `.tsx`-, `.css`- und `.md`-Dateien.
- Diese Dateien werden weder kompiliert noch geprüft oder ausgeführt und legen keine Verbindung an. Hooks können nichts daraus importieren; gemeinsamer Code gehört in `lib/`.
- Speichern Sie hier keine Zugangsdaten. Die eigentliche Verbindung deklarieren Sie in der `config.yml` der Anwendung, siehe [Benannte Verbindungen hinzufügen](../database/external-databases.md#benannte-verbindungen-hinzufügen); Hooks verwenden sie über `ctx.db.connection('<Name>')`.

## Regeln zu Daten, Berechtigungen und Umgebungen

### Getrennte Speicherung und Geschäfts-Snapshots

Freigabeanträge speichern ihre eigenen Daten separat, sodass vorab keine Geschäftstabelle angelegt werden muss. Verweist ein Feld auf einen Geschäftsdatensatz (etwa einen bestehenden Kunden oder eine Bestellung), speichert das Einreichen einen Snapshot dieses Datensatzes zum Zeitpunkt der Einreichung; spätere Änderungen am Geschäftsdatensatz verändern bereits eingereichte oder abgeschlossene Anträge nicht.

Felder für Dateianhänge setzen voraus, dass der [Dateispeicher](../server/file-storage.md) mit einem Standard-Speicherlaufwerk aktiviert ist.

### Serverseitig durchgesetzte Feldberechtigungen

Welche Felder ein Schritt sehen oder bearbeiten darf, setzt der Server konsequent durch – nicht nur die Anzeige im Browser:

- **Konsistent über Formulare und APIs hinweg**: Verborgene Felder werden für diesen Schritt niemals an den Client übertragen, und schreibgeschützte Felder lassen sich nicht über Anfragen verändern.
- **Konsistent in Titeln und Zusammenfassungen**: Felder, die in der Vorlage für den Antragstitel referenziert werden, müssen beim Starten, erneuten Einreichen sowie in jedem Freigabe-, Bearbeitungs- und Kopieschritt sichtbar sein. Felder, die für einen Schritt verborgen sind, erscheinen dort niemals auf der Zusammenfassungskarte.
- **Konsistent in Benachrichtigungen**: Wenn Benachrichtigungsvorlagen Formularfelder referenzieren, werden für den Empfänger verborgene Felder aus der Nachricht ausgelassen.

### Umgebungsisolation für Abläufe und Bearbeiter

Freigabedefinitionen wandern über Code oder exportierte Pakete durch Entwicklung, Staging und Produktion, während die tatsächlichen Bearbeiter pro Umgebung verwaltet werden:

- **Rollen bevorzugen**: Bei Ein- oder Umstiegen im Team passen Sie lediglich die Rollenmitgliedschaften an, ohne den Ablauf zu ändern oder neu auszuliefern.
- **Keine echten Personen in Git**: `env.json` im Repository sollte ausschließlich Entwicklungs- und Testkonten enthalten. Auslieferungen überschreiben niemals online bereits ausgewählte Bearbeiter; sie füllen nur noch leere Schritte aus.
- **Umgebungsisolation für Abteilungs- und Vorgesetztenregeln**: Offline-`check`, `build` und `verify` laden Personenbedingungen, die von den registrierten Server-Plugins der Anwendung (einschließlich des Abteilungs-Plugins) deklariert werden, sodass relative Regeln (`from: "subject"`, `department.subjectSuperiors`) validiert und mit dem Repository ausgeliefert werden. Das direkte Nennen von Abteilungs-IDs (`departmentIds`) oder Benutzer-IDs (`type: "users"`) in `flow.json` erzeugt die Warnung `PEOPLE_NOT_PORTABLE`; im Designer werden sowohl bestimmte Benutzer als auch namentlich ausgewählte Abteilungen pro Umgebung gespeichert und beim Export ausgelassen.

## Ablaufknoten, Verzweigungsausdrücke und Abteilungszuweisung

`flow.json` deklariert `start` (`allUsers`, `initiators`, `draft`), globale `settings` (`withdraw`, `onApplicant`, `onEmpty` sowie Pro `dedupe`) und einen geordneten `nodes`-Baum:

```json
{
  "start": { "allUsers": true, "draft": true },
  "settings": { "withdraw": "beforeFirstAction" },
  "nodes": [
    {
      "key": "mgr",
      "type": "approve",
      "name": "node.mgr",
      "assignee": { "type": "env" },
      "actions": { "return": ["applicant"] }
    },
    {
      "key": "big",
      "type": "branch",
      "name": "node.big",
      "branches": [
        {
          "key": "over1k",
          "name": "br.big.over1k",
          "when": "values.amount > 1000",
          "nodes": [
            {
              "key": "fin",
              "type": "approve",
              "name": "node.fin",
              "assignee": { "type": "env" },
              "actions": { "return": ["applicant", "previous"] }
            }
          ]
        },
        { "key": "other", "name": "br.big.other", "else": true, "nodes": [] }
      ]
    },
    { "key": "cc", "type": "cc", "name": "node.cc", "to": [{ "type": "env" }] }
  ]
}
```

- **Knoten und Modi**: `key` muss im gesamten Baum eindeutig sein, mit einem Kleinbuchstaben beginnen und stabil bleiben. Integrierte Knotentypen sind `approve`, `handle`, `branch` und `cc`; Pro ergänzt `parallel` (parallele Freigabe) und `subflow`. `approve` und `handle` unterstützen `mode: "any"` (Standard), `"all"` (mit `sequential: true` für sequenzielle Freigabe) sowie Pro `"vote"` (`passCount` / `passPercentage`).
- **Parallele Freigabe (`parallel`, Pro+)**: deklariert mindestens zwei Freigabezweige unter `config.branches: [{ when?, node }]` (jeder `node` muss ein eigenständiger `approve`-Knoten sein; keine verschachtelten Bearbeitungs-, Kopie-, Verzweigungs-, Unterablauf- oder parallelen Knoten) sowie `config.join: { mode: "all" | "any", shortCircuit?: boolean, onReject?: "reject" | "return" | "continue" }`. Ein nicht auswertbarer `when`-Ausdruck schließt den Zweig standardmäßig ein; nachgelagerte Bedingungen und Unterabläufe können `steps.<key>.outcome`, `steps.<key>.values.approvedCount` / `rejectedCount` / `totalCount` sowie `steps.<branchKey>.outcome` lesen.
- **Unterablauf (`subflow`, Pro+)**: erfordert den Ziel-Freigabeschlüssel `config.flow`, mit optionalem `initiator` (Standard `[{"type":"applicant","params":{}}]`, muss auf genau einen aktiven Benutzer auflösen; `type: "users"` wird abgelehnt – nutzen Sie `{"type":"env"}` für benannte Personen), `start` (`"auto"` / `"manual"`), `input` (`{ "<childField>": "<parentFieldOrResult>" }`), `output` (`{ "<childField>": "<parentFieldOrEmpty>" }`), `onRejected` (`"reject"` / `"return"` / `"continue"`) sowie `onCancelled` (`"cancel"` / `"return"`).
- **Aktionseinstellungen**: `actions` am Knoten akzeptiert `approveNeedsComment`, `reject`, `rejectNeedsComment`, `doneNeedsComment`, `return` (`applicant` / `previous` / durchlaufene Knoten), Pro `transfer`, `delegate` und `addSigner` (`next` / `back`) sowie benutzerdefinierte Aktionen unter `extensions`.
- **Bedingungsverzweigungen**: Jeder Zweig enthält einen `when`-Ausdruck oder `else: true` (genau ein `else`, als letzter Zweig). Ausdrücke unterstützen `values.<field>`, `applicant.<field>`, `steps.<key>.outcome`, `steps.<key>.values.<field>`, Vergleiche, `and`/`or`/`not`, `in [...]`, Mengenoperatoren für Mehrfachauswahl (`hasAny [...]`, `hasAll [...]`) und Arithmetik ohne Funktionsaufrufe; Auswertungsfehler ergeben `false`.
- **Bearbeiterformate**: `{ "type": "role", "params": { "roles": ["finance"] } }`, `{ "type": "env" }` oder `{ "type": "users", "params": { "userIds": ["12"] } }` (warnt mit `PEOPLE_NOT_PORTABLE`; `cc` akzeptiert zusätzlich `{ "type": "applicant" }`; Pro ergänzt Formular-`userField` und `nodeAssignee`). Veraltetes `envScope` und `scopes` auf oberster Ebene in `env.json` sind abgekündigt und werden nur noch aus Gründen der Abwärtskompatibilität gelesen.

Bei aktiviertem Abteilungs-Plugin unterstützen sowohl laufende Anwendungen als auch Offline-`approvals check` / `build` / `verify` organisationsbasierte Bearbeiter (`departmentIds` löst weiterhin die Warnung `PEOPLE_NOT_PORTABLE` aus; bevorzugen Sie relative Regeln oder umgebungsspezifische Überschreibungen):

| `type` | `params` | Löst auf zu |
| --- | --- | --- |
| `department.leaders` | `{ "from": "subject", "up": 0, "onVacant": "ascend" }` | Leitung der Primärabteilung des Antragstellers (oder `up` Ebenen darüber); `onVacant`: `ascend` / `stop` |
| `department.leaders` | `{ "departmentIds": ["<dept ID>"] }` | Leitung bestimmter Abteilungen |
| `department.members` | `{ "from": "subject", "up": 0, "includeDescendants": true }` | Mitglieder der Primärabteilung des Antragstellers (optional inklusive Unterabteilungen) |
| `department.members` | `{ "departmentIds": ["<dept ID>"], "includeDescendants": true }` | Mitglieder bestimmter Abteilungen (optional inklusive Unterabteilungen) |
| `department.subjectSuperiors` | `{ "level": 1, "type": "department" }` | Führungskraft auf Ebene N des Antragstellers; `type: "direct"` bevorzugt direkte Vorgesetzte (Enterprise-Abteilungs-Plugin) |

`department.subjectLeaders` bleibt nur für ältere Definitionen erhalten; verwenden Sie in neuen Abläufen `department.leaders`.

## Format automatisierter Tests

Sobald ein lokaler oder Online-Agent eine Freigabe erstellt oder aktualisiert, überführt er die Geschäftsregeln in automatisierte Testfälle und führt sie aus:

- **Isolierte Ausführung**: Tests laufen gegen eine temporäre SQLite-Datenbank, ohne produktive Anwendungsdaten zu berühren; Aufrufe externer Dienste nutzen Mock-Fixtures statt realer Systeme.
- **Worauf beim Review achten**: Sie müssen die Testdateien nicht direkt lesen. Prüfen Sie, ob jede zentrale Regel durch einen bestandenen Testfall abgedeckt ist – einschließlich Verzweigungsgrenzen (unter, gleich, über), Schrittbearbeitern, verborgenen und bearbeitbaren Feldberechtigungen, Kopien und Benachrichtigungen sowie Geschäftsdaten-Schreibvorgängen für zutreffende und nicht zutreffende Ergebnisse.

Jede Datei `tests/*.test.json` läuft in einer isolierten temporären SQLite-Datenbank. `tests/fixtures/people.json` definiert Testakteure, Rollen und `env`-Überschreibungen; `tests/fixtures/documents.json` enthält wiederverwendbare Formular-Payloads:

```json
{
  "title": "A claim over $1,000 goes to finance",
  "steps": [
    { "action": "submit", "values": { "title": "Conference trip", "expenseType": "travel", "amount": 1850, "expenseDate": "2026-12-18" } },
    { "action": "approve", "as": "mike" },
    { "expect": "pendingExactly", "tasks": { "fin": ["fiona"] } }
  ]
}
```

- **Aktionen (`action`, `as` standardmäßig der Antragsteller)**: `submit`, `save`, `resubmit`, `withdraw`, `cancel`, `terminate`, `approve`, `reject`, `complete`, `return` (`target`: `applicant` oder Knotenschlüssel), `markRead`, `executeAction` (benutzerdefinierte Aktionen) und `resumeNode` (benutzerdefinierte Knoten); Pro ergänzt `transfer`, `assign`, `addSigners` und `opine`. Hängen Sie `expectError` an (z. B. `{ "reason": "FIELD_NOT_WRITABLE", "field": "amount" }`), um erwartete Fehler abzusichern.
- **Zusicherungen (`expect`)**: `path` (`startable`/`nodes`/`assignees`), `pendingExactly`, `document` (`status`/`title`/`refKey`/`data`/`revision`), `visible`, `copies`, `notices`, `calls`, `writes` und `precheck`.
