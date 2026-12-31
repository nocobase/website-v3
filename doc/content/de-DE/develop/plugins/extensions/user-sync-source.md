---
title: Quelle für die Benutzersynchronisierung entwickeln (experimentell)
metaDescription: "Ein Quellen-Plugin für NocoBase 3 schreiben, das Benutzer und Abteilungen aus HR- und anderen externen Systemen unter System settings › User sync verfügbar macht: HR-Beispiel ausführen, Quelltyp und Einstellungen deklarieren, vollständige Daten zurückgeben, Fehler behandeln und testen."
---

Mit einem Quellen-Plugin binden Sie externe Systeme wie ein HR-System oder ein Unternehmensverzeichnis an die [Benutzersynchronisierung](../../../manual/foundation/user-sync.md) an. Das Plugin stellt nur die Verbindung her und gibt Benutzer und Abteilungen zurück. Einstellungsseite, Kontozuordnung, Prüfung, Vorschau, Schreiben und Verlauf übernimmt `@nocobase/app-plugin-user-sync`.

> [!WARNING] Experimentelle Schnittstelle
> Die Schnittstelle für Quellen kann sich noch ändern, bis weitere Plattformen angebunden sind. Legen Sie die getestete Version fest und lesen Sie vor einem Upgrade von `@nocobase/app-plugin-user-sync` dessen Changelog.

## HR-Beispiel ausführen

Das [HR-Beispiel](https://github.com/nocobase/nocobase/tree/914da4ef1a5e417119059f67aee44e7455bd9e41/packages/plugins/app-plugin-user-sync/examples/hr) ist eine vollständige, minimale Synchronisierungsquelle mit eigener simulierter HR-API. Es ist Beispielcode im Quellcode des Plugins für die Benutzersynchronisierung, nicht Teil des veröffentlichten npm-Pakets, und wird im NocoBase-Quellcode-Repository ausgeführt.

1. Installieren Sie im Stammverzeichnis des Repositorys die Abhängigkeiten, wechseln Sie in die Standardvorlage und erzeugen Sie die Konfiguration, hier am Beispiel von SQLite:

   ```bash
   pnpm install
   cd packages/templates/app-template-default
   pnpm nocobase config init --dialect sqlite
   ```

2. Registrieren Sie das Plugin für die Benutzersynchronisierung und kopieren Sie das Beispiel in die Anwendung:

   ```bash
   pnpm nocobase plugin register user-sync --workspace-root ../../.. --app app-template-default
   cp -R ../../plugins/app-plugin-user-sync/examples/hr server/hr-example
   ```

3. Binden Sie das Beispiel in `server/app.ts` ein und starten Sie die Anwendung mit `pnpm dev`:

   ```ts
   import { addHrExample } from './hr-example/index.js';

   // In createApp():
   app.addRuntimeContributions(runtime);
   addHrExample(app);
   ```

4. Melden Sie sich als Administrator an, öffnen Sie **System settings › User sync**, klicken Sie auf **Add source** und wählen Sie den Quelltyp **HR system**.
5. Tragen Sie als **API URL** die beim Start angezeigte `Local:`-Adresse mit dem Zusatz `/api/userSyncExample` ein, zum Beispiel `http://127.0.0.1:13000/main/api/userSyncExample`, und als **API key** den Wert `demo-hr-key`.
6. Klicken Sie auf **Test connection**, dann auf **Save and start sync** und in der Vorschau auf **Confirm and write**.

![HR-System als Quelle hinzufügen: API-URL und Schlüssel eintragen, der Verbindungstest ist erfolgreich (der Screenshot zeigt die chinesische Oberfläche)](/assets/develop/plugins/user-sync-hr-source-zh.webp)

**Fertig, wenn**: In einer leeren Anwendung zeigt die Vorschau 4 neue Abteilungen und 7 neue Benutzer. Nach dem Schreiben meldet eine erneute Synchronisierung „Everything is up to date“.

Die Beispieldaten enthalten Mitarbeitende ohne E-Mail, mit gemeinsam genutzter E-Mail, mit ungültigem Benutzernamen und bereits ausgeschiedene. Anhand der Hinweise in der Vorschau sehen Sie, wie jeder Fall behandelt wird. Die Schritte oben ändern die `package.json` der Vorlage, die Dateien der Plugin-Registrierung, `server/app.ts` und die Lock-Datei. Stellen Sie diese wieder her und löschen Sie `server/hr-example`, bevor Sie Code committen.

## Quellen-Plugin erstellen

Erstellen Sie zuerst ein Plugin wie unter [Ihr erstes Plugin schreiben](../start/first-plugin.md) beschrieben. Nehmen Sie `@nocobase/app-plugin-user-sync` in die `peerDependencies` auf und registrieren Sie in der Anwendung sowohl das Plugin für die Benutzersynchronisierung als auch Ihr Plugin.

Ein Quellen-Plugin braucht meist nur zwei Serverdateien: den Quelltyp und den Provider, der ihn registriert.

### Quelltyp deklarieren

Der folgende Code wandelt die Daten einer HR-API in das Format um, das die Benutzersynchronisierung benötigt:

```ts
// server/hr-source.ts
import {
  UserSyncSourceError,
  type UserSyncSettings,
  type UserSyncSourceType,
  type UserSyncText,
} from '@nocobase/app-plugin-user-sync/server';

const text = (key: string, defaultValue: string): UserSyncText => ({
  ns: '@acme/app-plugin-hr-sync', // Paketname des Plugins
  key,
  defaultValue,
});

interface HrData {
  departments: { id: string; name: string; parentId: string | null }[];
  employees: {
    id: string;
    account: string;
    name: string;
    email?: string;
    departmentId?: string;
    active?: boolean;
  }[];
}

async function request(
  { baseUrl, apiKey }: UserSyncSettings,
  signal: AbortSignal,
): Promise<HrData> {
  const response = await fetch(
    `${String(baseUrl).replace(/\/+$/u, '')}/organization`,
    { headers: { authorization: `Bearer ${String(apiKey)}` }, signal },
  ).catch(() => {
    throw new UserSyncSourceError(
      'UNREACHABLE',
      text('unreachable', 'The HR system cannot be reached.'),
    );
  });
  if (response.status === 401 || response.status === 403)
    throw new UserSyncSourceError(
      'ACCESS_DENIED',
      text('denied', 'The HR system refused the API key.'),
    );
  if (!response.ok) throw new UserSyncSourceError('UNREACHABLE');
  const data = (await response.json().catch(() => undefined)) as
    Partial<HrData> | undefined;
  if (!Array.isArray(data?.departments) || !Array.isArray(data.employees))
    throw new UserSyncSourceError('INVALID_DATA');
  return data as HrData;
}

export const hrSource: UserSyncSourceType = {
  type: 'hr',
  label: text('title', 'HR system'),
  connectionFields: [
    {
      path: 'baseUrl',
      type: 'string',
      label: text('baseUrl', 'API URL'),
      required: true,
      validate: (value) =>
        URL.canParse(String(value)) && /^https?:/iu.test(String(value))
          ? null
          : text('invalidUrl', 'Enter a full http or https address.'),
    },
    {
      path: 'apiKey',
      type: 'string',
      label: text('apiKey', 'API key'),
      required: true,
      secret: true,
    },
  ],
  optionFields: [],
  async test(connection, signal) {
    await request(connection, signal);
  },
  async read(connection, { includeUsers, includeDepartments, signal }) {
    const { departments, employees } = await request(connection, signal);
    return {
      ...(includeDepartments ? { departments } : {}),
      ...(includeUsers
        ? {
            users: employees.map((employee) => ({
              id: employee.id,
              username: employee.account,
              name: employee.name,
              email: employee.email,
              disabled: employee.active === false,
              ...(includeDepartments
                ? {
                    departments: employee.departmentId
                      ? [{ id: employee.departmentId }]
                      : [],
                    primaryDepartmentId: employee.departmentId,
                  }
                : {}),
            })),
          }
        : {}),
      issues: [],
    };
  },
};
```

- `type` darf nur Kleinbuchstaben, Ziffern und Bindestriche enthalten, muss mit einem Buchstaben beginnen und ist höchstens 64 Zeichen lang. Ändern Sie ihn nicht mehr, sobald eine Quelle ihn verwendet, sonst zeigen diese Quellen „The sync source plugin is not enabled“.
- Die Übersetzungen zu `text()` gehören in die **serverseitigen** Sprachdateien des Plugins, siehe [Internationalisierungserweiterungen](i18n.md).
- `test()` wird von **Test connection** verwendet. Werfen Sie bei einem Fehlschlag einen `UserSyncSourceError`.

### Quelle registrieren

Registrieren Sie die Quelle in `boot()` eines Server-Providers und entfernen Sie sie in `shutdown()`:

```ts
// server/provider.ts
import { userSyncSourceTypesToken } from '@nocobase/app-plugin-user-sync/server';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { ServiceProvider } from '@nocobase/service-provider';

import { hrSource } from './hr-source.js';

export class HrSyncProvider extends ServiceProvider<AppPluginApplication> {
  public readonly name: string = '@acme/app-plugin-hr-sync';
  private release?: () => void;

  public override boot(): Promise<void> {
    this.release = this.app.container
      .resolve(userSyncSourceTypesToken)
      .register(hrSource);
    return Promise.resolve();
  }

  public override shutdown(): Promise<void> {
    this.release?.();
    return Promise.resolve();
  }
}
```

Fügen Sie `HrSyncProvider` den `serviceProviders` von `defineServerPlugin()` hinzu, siehe [Server-Erweiterungen](server.md). Nach einem Neustart erscheint „HR system“ unter **Add source** in den Quelltypen.

## Einstellungen

Das Einstellungsformular wird aus den Felddeklarationen erzeugt. `connectionFields` beschreiben die Verbindung, `optionFields` den zu synchronisierenden Inhalt. Geben Sie mindestens `connectionFields` oder `authenticator` an.

Die Benutzersynchronisierung speichert Quellen in `userSyncSources` und verschlüsselt `connection` und `options` gemeinsam. Die Einstellungen bleiben bei deaktiviertem Plugin erhalten. Eine Registrierung in der Anwendungskonfiguration ist nicht erforderlich.

### Verbindungseinstellungen und Geheimnisse

- Kennzeichnen Sie jedes Passwort, Token und jeden Schlüssel mit `secret: true`. Der Wert wird verschlüsselt gespeichert und nie an die Seite zurückgegeben. `test()` und `read()` erhalten den entschlüsselten Wert.
- Speichern Sie eine Serveradresse als eine vollständige URL mit Protokoll, zum Beispiel `https://hr.example.com/api`. Teilen Sie sie nicht in Host und Port auf und prüfen Sie sie in `validate`. Anhand der URL erkennt die Benutzersynchronisierung, ob der Server gewechselt wurde, und verlangt dann alle Geheimnisse erneut. Bei nicht erkennbaren Adressen könnten gespeicherte Geheimnisse an einen anderen Server gesendet werden.
- Verbindungsfelder, die die externe ID bestimmen, führen Sie in `identityFields` auf. Nachdem Daten geschrieben wurden, lassen sie sich nicht mehr ändern.

### Synchronisierungsoptionen

`optionFields` eignen sich für Einstellungen wie Umfang und Filter. In `read()` lesen Sie sie aus `context.options`:

```ts
optionFields: [
  {
    path: 'employeeType',
    type: 'string',
    label: text('employeeType', 'Employee type'),
    onlyFor: 'users',
  },
],
```

`onlyFor` kann `'users'` oder `'departments'` sein. Wird der entsprechende Inhalt nicht synchronisiert, wird das Feld weder angezeigt noch geprüft. Standardwerte liefert `defaultOptions()`. Die Funktion läuft beim Ausfüllen des Formulars und darf keine Verbindung zum externen System herstellen.

Kann das externe System die Grenze von 10.000 Benutzern und 2.500 Abteilungen pro Synchronisierung überschreiten, bieten Sie eine Option zum Eingrenzen an, damit Administratoren mehrere Quellen bilden können.

### Anmeldemethode verknüpfen

Geben Sie `authenticator` nur an, wenn sich Benutzer auch über dieses System anmelden:

- `type`: Typ der Anmeldemethode, zum Beispiel `ldap`.
- `toConnection(entry)`: wandelt die Einstellungen der Anmeldemethode in Verbindungseinstellungen um. Werfen Sie `CONFIG_INVALID`, wenn eine nötige Einstellung fehlt. Die Funktion läuft beim Ausfüllen des Formulars und darf keine Verbindung zum externen System herstellen.
- `accountPolicy(entry)`: optional. Gibt zurück, ob Name und E-Mail aktualisiert werden und welche Berechtigungssätze neue Konten erhalten.

Die zurückgegebene `id` eines Benutzers muss exakt der externen Konto-ID entsprechen, die bei der Anmeldung gespeichert wird. Erzeugen Sie beide mit demselben Code, sonst erhalten synchronisierte Benutzer bei der Anmeldung ein anderes Konto. Eine vollständige Implementierung ist die [LDAP-Quelle](https://github.com/nocobase/nocobase/tree/9fe0d7d5a8ae8569c3a360ef163f09f36e359456/packages/plugins/app-plugin-auth-ldap/server/user-sync).

### Eigenes Verbindungsformular

Reicht das erzeugte Formular nicht aus, registrieren Sie in `boot()` eines Client-Providers ein eigenes und entfernen Sie es in `shutdown()`:

```ts
import { clientUserSyncSourceTypesToken } from '@nocobase/app-plugin-user-sync/client';

this.release = this.app.container
  .resolve(clientUserSyncSourceTypesToken)
  .register({
    type: 'hr',
    connectionForm: () => import('./connection-form.js'),
  });
```

Die Komponente ist der Standardexport und erhält `UserSyncConnectionFormProps`:

| Eigenschaft | Zweck |
| --- | --- |
| `value`, `onChange`, `disabled` | Aktueller Wert, Änderungs-Callback und Deaktivierungszustand |
| `fields` | Die übersetzten `connectionFields` |
| `savedSecrets` | Felder mit gespeichertem Geheimnis. Ihr Wert ist leer; bleibt er leer, ändert sich nichts |
| `problems` | Fehler je Feld. Das Formular muss sie neben dem Feld anzeigen und `aria-invalid` setzen |
| `lockedFields` | Nicht mehr änderbare Felder mit Begründung |

## Daten zurückgeben

`read()` gibt entweder alle Daten zurück oder wirft einen Fehler. Liefert die API mehrere Seiten, lesen Sie erst alle und geben dann das Ergebnis zurück; übergeben Sie `signal` an jede Anfrage. Geben Sie nur einen Teil zurück, werden alle übrigen Personen fälschlich als „Not found in the source“ gemeldet.

Geben Sie `users` nur zurück, wenn `includeUsers` wahr ist, und `departments` nur, wenn `includeDepartments` wahr ist. Verletzen die Daten die folgenden Regeln, bricht die gesamte Synchronisierung mit `INVALID_DATA` ab.

### Benutzer

| Feld | Anforderungen |
| --- | --- |
| `id` | Pflichtfeld. Eindeutige, im externen System unveränderliche Kennung mit höchstens 320 Zeichen. Verwenden Sie weder Namen noch E-Mail oder Kontonamen |
| `username`, `email`, `name` | Weglassen, wenn nicht vorhanden. Ersetzen Sie einen leeren Namen nicht durch den Benutzernamen, denn der Name beeinflusst, ob ein vorhandenes Konto automatisch verknüpft wird |
| `disabled` | `true` für ausgeschiedene oder deaktivierte Personen. Lassen Sie diese nicht einfach weg |
| `departments` | Pflichtfeld, wenn Abteilungen synchronisiert werden. Ohne Abteilung ein leeres Array zurückgeben. Jede `id` muss unter den Abteilungen dieser Synchronisierung vorkommen |
| `primaryDepartmentId` | Pflichtfeld, wenn Abteilungen vorhanden sind; muss eine davon aus `departments` sein |
| `path` | Optional, nur zur Fehlersuche |

`isLeader` in `departments` wird derzeit nicht verwendet. Abteilungsleitungen legen Sie weiterhin in der Abteilungsverwaltung der Anwendung fest.

### Abteilungen

| Feld | Anforderungen |
| --- | --- |
| `id` | Pflichtfeld, gleiche Regeln wie bei Benutzern |
| `name` | Den Originalnamen zurückgeben. `/` wird automatisch in `／` umgewandelt. Abteilungen mit mehr als 100 Zeichen oder doppeltem Namen auf derselben Ebene werden als Fehler aufgeführt; sie und alle darunter werden nicht geschrieben |
| `parentId` | `null` für Abteilungen der obersten Ebene. Alle anderen verweisen auf eine in dieser Synchronisierung zurückgegebene Abteilung, ohne eine Schleife zu bilden |
| `path` | Optional, nur zur Fehlersuche |

### Nicht lesbare Einträge

Lassen sich einzelne Einträge nicht lesen, führen Sie sie in `issues` auf und geben die übrigen Daten wie gewohnt zurück:

```ts
issues: [{ item: 'Entwicklung / Wang Fang', code: 'UNREADABLE' }];
```

Verwenden Sie `MISSING_ID`, wenn die externe ID fehlt, sonst `UNREADABLE`. Die Vorschau listet diese Einträge auf, und bei dieser Synchronisierung werden weder Benutzer noch Abteilungen als „Not found in the source“ gemeldet.

## Fehler behandeln

Schlägt das Verbinden oder Lesen fehl, werfen Sie `UserSyncSourceError(code, text)`. `text` wird dem Administrator unverändert angezeigt und darf höchstens 500 Zeichen lang sein. Beschreiben Sie, was zu prüfen ist, und nehmen Sie weder Geheimnisse noch die Rohantwort auf. Ohne `text` erscheint die Standardbeschreibung des Fehlercodes.

| Fehlercode | Verwendung |
| --- | --- |
| `CONFIG_INVALID` | Die Einstellungen sind unvollständig oder unbrauchbar |
| `UNREACHABLE` | Keine Verbindung möglich, oder das externe System gibt einen Fehler zurück |
| `ACCESS_DENIED` | Zugangsdaten falsch oder Berechtigungen unzureichend |
| `INCOMPLETE` | Das Lesen wurde unterbrochen, hat zu lange gedauert oder eine Grenze erreicht |
| `INVALID_DATA` | Das Format ist falsch, oder die Daten verletzen die Regeln |

Andere Ausnahmen landen im Serverprotokoll. Der Administrator sieht nur „The connection failed. See the service log.“

## Testen und prüfen

Automatisierte Tests können anstelle des externen Systems einen lokalen HTTP-Server starten, siehe die [Tests des HR-Beispiels](https://github.com/nocobase/nocobase/blob/914da4ef1a5e417119059f67aee44e7455bd9e41/packages/plugins/app-plugin-user-sync/tests/server/hr-example.test.ts). Decken Sie mindestens Folgendes ab:

- richtiger und falscher Schlüssel, nicht erreichbarer Server, falsches Antwortformat;
- nur Benutzer und nur Abteilungen synchronisieren;
- alle Seiten werden gelesen, und ein Fehlschlag mittendrin wirft einen Fehler;
- nach dem Abbruch über `signal` enden die Anfragen.

Prüfen Sie anschließend in der Anwendung:

1. Ein falscher Schlüssel zeigt Ihre Meldung, der richtige „Connection succeeded“.
2. Beim erneuten Öffnen einer gespeicherten Quelle ist das Geheimnis leer und als gesetzt gekennzeichnet. Ändern Sie die Adresse auf einen anderen Server, verlangen Speichern und Testen das Geheimnis erneut.
3. Benutzer, Abteilungen und Hauptabteilungen in der Vorschau stimmen mit dem externen System überein, und vor der Bestätigung wurden keine Daten geschrieben.
4. Eine erneute Synchronisierung direkt nach dem Schreiben zeigt „Everything is up to date“.
5. Ändern Sie im externen System einen Namen oder verschieben Sie eine Abteilung, aktualisiert die nächste Synchronisierung das ursprüngliche Konto und die ursprüngliche Abteilung, ohne Duplikate zu erstellen.
