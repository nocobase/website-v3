---
title: Lebenszyklus und Host
metaDescription: "Beherrschen Sie Lebenszykluszustände und Sperren von NocoBase-3-Portalen, die Bereinigung langlebiger Ressourcen über start(onStop), die Host-Richtlinie PortalPolicy und programmatische Steuerungen sowie das Anpassen von Portal-Center-Seiten und -APIs per plugin eject."
---

Portale werden gemeinsam mit ihrer Host-Anwendung gebaut und deployt; Installieren, Aktualisieren, Aktivieren/Deaktivieren und Deinstallieren wirken auf Portal-Pakete, die bereits im laufenden Build registriert sind. Die Bedienung über die Administrationsoberfläche beschreibt das [Multi-Portal-Handbuch](../../manual/platform/multi-portal.md). Dieser Leitfaden behandelt die Laufzeit-State-Machine, die Ressourcenbereinigung, die Host-Richtlinie (`PortalPolicy`), programmatische Steuerungen sowie die Quellcode-Anpassung des Portal Centers.

## Installations-State-Machine, Zugriffsstatus und Lebenszyklus-Sperre

### Sechs Lebenszykluszustände und das unabhängige Flag `enabled`

Jedes registrierte Portal führt sechs Installations-Lebenszykluszustände sowie ein von `installed` unabhängiges Zugriffs-Flag `enabled`:

| Zustand / Feld | Bedeutung und Verhalten |
| --- | --- |
| `uninstalled` | Nicht installiert oder bereits deinstalliert; sowohl UI-Einstieg als auch Fach-APIs sind nicht verfügbar |
| `installing` | Installation angenommen; prüft Abhängigkeiten, führt ausstehende Migrationen und Seeds aus oder startet Ressourcen |
| `installed` | Installation abgeschlossen; für berechtigte Aufrufer erreichbar, sofern Host-Entitlement besteht und `enabled !== false` gilt |
| `upgrading` | Ein bereits installiertes Portal wendet beim Anwendungsneustart neue Migrationen oder Seeds an |
| `uninstalling` | Stoppt registrierte Laufzeitressourcen und schließt den Portalzugriff |
| `failed` | Die letzte Lebenszyklusoperation ist fehlgeschlagen; das Portal bleibt nicht verfügbar und protokolliert `errorStep` |
| `enabled` (Zugriffs-Flag) | Unabhängig von `installed`: Deaktivieren sperrt sofort alle Einstiegspunkte und Geschäftsaktionen, behält jedoch Installationsstatus, laufende Ressourcen, Freigaben, Geschäftsdaten und Migrationshistorie bei |

Nur ein Portal mit abgeschlossener Installation, aktivem `enabled`-Zustand und bestehendem Host-Entitlement ist verfügbar. Unvollständige oder fehlgeschlagene Installationen werden niemals aktiv.

### Installation, Upgrade, Deinstallation und Fehlerwiederherstellung

Alle Lebenszyklusübergänge eines Portals laufen seriell unter `withLifecycleLock(...)` am `portalCenterServiceToken`:

- **Installation**: Prüft, ob jede Voraussetzung in `dependencies` bereits installiert ist, führt ausstehende portal-eigene Migrationen und Seeds über jede deklarierte benannte Verbindung aus (siehe [Datenbankerweiterungen](extensions/database.md)) und ruft anschließend `start(onStop)` auf, um Laufzeitressourcen zu aktivieren.
- **Upgrade beim Neustart**: Beim Neustart der Anwendung laufen ausstehende Migrationen und Seeds ausschließlich für Portale, die bereits `installed` sind, und zuvor angenommene unvollständige Vorgänge werden wiederhergestellt. Ein in einem Upgrade neu hinzugefügtes Portal-Paket wird nicht automatisch installiert.
- **Deinstallation**: Ruft registrierte `onStop`-Callbacks in umgekehrter Reihenfolge auf, um Laufzeitressourcen freizugeben, setzt `installed` auf `false` und schließt den Zugriff, während **alle Geschäftsdaten, Konfigurationsdatensätze und die Historie der Datenbankaufgaben erhalten bleiben**. Weder Paketcode wird gelöscht noch das Schema zurückgerollt. Installierte abhängige Portale blockieren die Deinstallation ihres vorausgesetzten Portals.
- **Fehlerprotokollierung und sichere Wiederholung**: Jeder Fehler setzt `status` auf `failed` und protokolliert die fehlgeschlagene Phase in `errorStep` (`dependencies`, `stop`, `database` oder `start`). Nach Behebung der fehlenden Abhängigkeit, der Datenbankverbindung, des Aufgabenfehlers oder des Startproblems lösen Sie den unterstützten Wiederholungspfad aus, um ab der protokollierten Aufgaben-Historie jeder Verbindung fortzufahren. **Bearbeiten Sie niemals interne `portal*`-Tabellen manuell, löschen Sie keine Ausführungshistorie und überschreiben Sie keine Prüfsummen.**

## Langlebige Laufzeitressourcen mit `start(onStop)` verwalten

Belegen Sie portal-eigene Timer, Abonnements, Listener oder persistente Verbindungen innerhalb des optionalen `start(onStop)`-Callbacks von `portalCenterService.register(...)`. Starten Sie niemals Hintergrundschleifen direkt in `register()`:

```ts
// server/providers/portal-provider.ts
import { ServiceProvider } from '@nocobase/service-provider';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { portalCenterServiceToken } from '@nocobase/app-plugin-multi-portal/server';
import { portalFromPackage } from '@nocobase/app-plugin-multi-portal/shared';
import manifest from '../../package.json' with { type: 'json' };

export class PortalProvider extends ServiceProvider<AppPluginApplication> {
  public readonly name = manifest.name;

  public override register(): void {
    this.app.container.resolve(portalCenterServiceToken).register({
      ...portalFromPackage(manifest),
      defaultInstalled: false,
      async start(onStop) {
        let timer: ReturnType<typeof setInterval> | undefined;
        let client: { close(): Promise<void> } | undefined;

        // Bereinigung VOR der Ressourcenbelegung registrieren, damit Teilfehler sauber aufgeräumt werden
        onStop(async () => {
          if (timer) clearInterval(timer);
          if (client) await client.close();
        });

        client = await connectInventoryStream();
        timer = setInterval(() => {
          void syncStockSnapshots();
        }, 60_000);
      },
    });
  }
}
```

- **`onStop` vor der Ressourcenbelegung registrieren**: Wirft `start()` unterwegs einen Fehler, wird das Portal deinstalliert oder fährt der Server regulär herunter, laufen registrierte Bereinigungs-Handler in LIFO-Reihenfolge, um belegte Ressourcen wieder freizugeben.
- **`register()` frei von Laufzeit-Seiteneffekten halten**: `register()` wird beim Start für jedes registrierte Portal ausgeführt, einschließlich nicht installierter Portale. Durch das Verlagern der Ressourcenbelegung in `start(onStop)` starten Ressourcen erst nach abgeschlossener Installation und stoppen sauber bei der Deinstallation.

### Lebenszyklus-Sperren und prozesslokale Ressourcen in Mehrprozess-Deployments

- **Gemeinsamer prozessübergreifender Zustand**: Die Lebenszyklus-Sperre (gestützt durch eine Lock-Tabelle in der Standarddatenbank), der Installationsstatus und die Migrationshistorie werden über alle Prozesse hinweg geteilt, die mit derselben Standarddatenbank verbunden sind, und verhindern gleichzeitige Installationen oder doppelte Aufgabenausführungen.
- **Prozesslokaler Geltungsbereich von Ressourcen**: `start(onStop)` verwaltet Ressourcen ausschließlich innerhalb des Prozesses, in dem es ausgeführt wird. Anwendungen mit mehreren Replikas oder separaten Worker-Prozessen, die pro Prozess Listener für neu installierte Portale aktivieren müssen, müssen die Aktivierung über ihren Worker-Deployment- oder Neustart-Workflow koordinieren.

## Host-Richtlinie (`PortalPolicy`) und programmatische Lebenszyklussteuerung

Wenn eine Host-Anwendung Portalsichtbarkeit, Installationsberechtigung oder administrative Schreibzugriffe anhand von Abonnements, Lizenzen oder Abrechnungszuständen steuert, registrieren Sie eine `PortalPolicy` und nutzen die programmatischen Lebenszyklus-APIs.

### Eine schreibgeschützte `PortalPolicy` registrieren

Registrieren Sie genau eine `PortalPolicy` am `portalCenterServiceToken` in einem `ServiceProvider.register()`-Aufruf des Hosts – nachdem Multi-Portal seinen Service registriert hat und bevor Datenbankaufgaben laufen (die Registrierung einer zweiten Policy wirft einen Fehler; siehe [Services und Container](../app/server/services-and-container.md)):

```ts
// Host-App: server/providers/portal-policy.ts
import { ServiceProvider } from '@nocobase/service-provider';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  portalCenterServiceToken,
  type PortalPolicy,
} from '@nocobase/app-plugin-multi-portal/server';

const hostPortalPolicy: PortalPolicy = async ({ portal, connection }) => {
  const state = await hostEntitlements.forPortal(connection, portal.id);
  return {
    entitled: state === 'active' || state === 'grace',
    canInstall: state === 'active',
    canManage: state === 'active',
    canUninstall: state === 'active' && !isLockedByHost(portal.id),
  };
};

export class HostPortalPolicyProvider extends ServiceProvider<AppPluginApplication> {
  public readonly name = 'host-portal-policy';

  public override register(): void {
    this.app.container
      .resolve(portalCenterServiceToken)
      .registerPolicy(hostPortalPolicy);
  }
}
```

Halten Sie den Callback **strikt schreibgeschützt** und bereits während des Datenbankstarts betriebsbereit. Verwenden Sie für lokale Lesezugriffe stets die übergebene `connection`, damit der Callback an einer aktiven Transaktion des Aufrufers teilnimmt, falls eine geöffnet ist.

| Entscheidungs-Flag | Standard | Wirkung |
| --- | --- | --- |
| `entitled` | Erforderlich | Steuert, ob das Portal im Verwaltungskatalog sowie in Rollen- und API-Schlüssel-Editoren erscheint; der Mitgliederzugriff verlangt zusätzlich Installation, `enabled !== false` und Aufruferfreigaben |
| `canInstall` | Standardmäßig `entitled` | Steuert, ob **Neuinstallationen** über die Verwaltungs-API, Datenbankaufgaben oder Host-Synchronisation zulässig sind (wirkt nur, wenn `entitled` gleich `true` ist) |
| `canManage` | Standardmäßig `entitled` | Steuert interaktive Schreibvorgänge für Installation, Zugriffsstatus und Portaleinstellungen; eine interaktive Installation erfordert sowohl `canInstall` als auch `canManage` |
| `canUninstall` | Folgt `canManage`, wenn weggelassen | Ist der Wert explizit `false`, wird die interaktive Deinstallation blockiert, selbst wenn andere administrative Schreibvorgänge erlaubt sind |

Ohne registrierte `PortalPolicy` verwendet die Anwendung ihr Standardverhalten für Katalog und Installation. Server-Einstiegspunkte – darunter der Dispatcher unter `/api/portals/<key>/*` und die Portal-Berechtigungsoberfläche – werten Policy-Entscheidungen bei jeder Operation neu aus (siehe [Berechtigungen und Grenzen](permissions-and-isolation.md) und [Server-Erweiterungen](extensions/server.md)).

### Schreibgeschützte Kulanzfrist und Entzug umsetzen

So setzen Sie vor Ablauf einer Berechtigung eine schreibgeschützte Kulanzfrist (Grace Period) durch:

- **Während der Kulanzfrist**: Geben Sie `entitled: true`, `canInstall: false` und `canManage: false` zurück. Berechtigte Mitglieder können das Portal weiterhin ansehen und Administratoren mit Rollenverwaltungsrechten können Rollenfreigaben für berechtigte Portale weiterhin bearbeiten. Neuinstallationen und interaktive Verwaltungsschreibvorgänge sind gesperrt, während eine zuvor abgeschlossene Installation beim Neustart oder über `ensureInstalled` weiterhin wiederhergestellt werden kann. Setzen Sie die Nur-Lese-Regel des Hosts zusätzlich in jedem geschützten fachlichen Schreibbefehl (und entsprechenden Hintergrundjob-Einstiegspunkten) durch.
- **Bei Entzug oder Ablauf**: Geben Sie `entitled: false` zurück. Das Portal wird sofort aus Katalog und Mitglieder-Einstiegspunkten entfernt, und direkte Fach-API-Aufrufe werden sowohl von der Portal-Surface als auch vom Dispatcher abgelehnt. Gespeicherte Rollenfreigaben und der gespeicherte `enabled`-Status bleiben erhalten, sodass eine Verlängerung den Zugriff sauber wiederherstellt.

### Programmatische Installationssynchronisation, Zugriffsstatus-Endpunkt und Vorinstallation auf neuen Datenbanken

Host-Integrationen verfügen über vier unterstützte Einstiegspunkte für automatisierte Orchestrierung und Deployment-Einrichtung:

- **Installation nach Freigabe synchronisieren (`ensureInstalled`)**: Belassen Sie Portale in verwalteten Hosts bei `defaultInstalled: false`. Rufen Sie nach dem Commit einer Freigabe im Host `await portals.ensureInstalled(portalId)` **außerhalb jeder offenen Transaktion oder Lebenszyklus-Sperre** auf. Die Methode erwirbt die gemeinsame Lebenszyklus-Sperre, kehrt bei bereits erfolgter Installation sofort zurück oder prüft die Berechtigung und führt Migrationen, Seeds sowie Aktivierung aus. Prüfen Sie den zurückgegebenen `status` und `errorStep` und wiederholen Sie den Aufruf nach Behebung etwaiger Fehler oder Sperrkonflikte.
- **Zugriffsstatus programmatisch umschalten (`setEnabled`)**: Erwerben Sie `withLifecycleLock` und aktualisieren Sie innerhalb einer Datenbanktransaktion über `portals.setEnabled(id, { enabled, revision }, tx, subject)`:

```ts
await portals.withLifecycleLock(() =>
  connection.transaction((tx) =>
    portals.setEnabled(
      portalId,
      { enabled: false, revision },
      tx,
      operatorUserId,
    ),
  ),
);
```

- **Verwaltungs-Endpunkt für den Zugriffsstatus**: Rufen Sie `PUT /api/portalCenter/portals/{id}/accessState` auf (mit `{id}` URL-kodiert via `encodeURIComponent`), übergeben Sie `{ enabled, revision }` im JSON-Body und setzen Sie einen `Idempotency-Key`-Header. Der Endpunkt verlangt die Aktion `install` auf `multiPortal.management` sowie die Host-Freigabe `canManage`. Idempotenzbelege stützen sich auf die Tabelle `mutationReceipts` der Host-Vorlage – belassen Sie diese Migration unverändert. Das Deaktivieren sperrt sämtlichen Zugriff von Mitgliedern, API-Schlüsseln und Agenten, während Installationsstatus, laufende Ressourcen, Freigaben, Geschäftsdaten und Migrationshistorie erhalten bleiben; eine Synchronisation bewahrt den gespeicherten `enabled`-Wert.
- **Vorinstallation auf fabrikneuen Datenbanken in eigenständigen Hosts**: Wenn ein eigenständiges Deployment auf einer neuen Datenbank eine Grundausstattung an Portalen vorinstalliert, rufen Sie `seedPortalInstallation(context, portalId, true)` in einem Host-eigenen Initialisierungs-Seed auf, während jedes Portal-Paket selbst bei `defaultInstalled: false` bleibt. Auf einer bereits initialisierten Datenbank läuft dieser Seed nicht erneut, sodass in späteren Upgrades hinzugefügte Portale nicht installiert bleiben, bis sie explizit installiert werden (siehe [Seeds und Beispieldaten](../app/database/seeds.md)).

## Portal-Center-Seiten und -APIs anpassen (`plugin eject`)

Wenn eine Host-Anwendung die integrierten Seiten oder Verwaltungsendpunkte des Portal Centers anpassen muss, übernehmen Sie mit `nocobase plugin eject` gezielt einzelne Einheiten, während der Rest von `@nocobase/app-plugin-multi-portal` weiterhin vom Paket verwaltet wird (siehe [Quellcode-Anpassung](../plugins/delivery/source-customization.md)).

Listen Sie alle von Multi-Portal deklarierten auslagerbaren Einheiten auf:

```bash
pnpm nocobase plugin eject multi-portal --list
```

Das Plugin deklariert 3 auslagerbare Client-Seiten und 5 auslagerbare Server-Operationen:

| Seite | Schlüssel der Eject-Einheit | Zweck |
| --- | --- | --- |
| Client-Seite | `myPortals` | Seite My portals für Mitglieder |
| Client-Seite | `workbenchRedirect` | Kompatibilitätsweiterleitung zu My portals |
| Client-Seite | `portalCatalog` | Administratorseite Settings › Portals (Portalkatalog) |
| Server-Operation | `portalsCatalogue` | Portale im Verwaltungskatalog auflisten |
| Server-Operation | `portalRoleModuleOptions` | Portaloptionen für Rollen- und API-Schlüssel-Editoren auflisten |
| Server-Operation | `portalsListMyPortals` | Laufende Portale auflisten, auf die das angemeldete Mitglied zugreifen darf |
| Server-Operation | `portalsInstallation` | Ein Portal installieren oder deinstallieren |
| Server-Operation | `portalsUpdateAccessState` | Ein Portal aktivieren oder deaktivieren |

Lagern Sie beispielsweise sowohl die Mitglieder-Portalliste als auch deren zugehörigen Endpunkt aus:

```bash
pnpm nocobase plugin eject multi-portal myPortals portalsListMyPortals
```

Befolgen Sie beim Bearbeiten ausgelagerter Dateien zwei Regeln, damit künftige Upgrades wartbar bleiben:

- **Öffentliche Plugin-Exporte wiederverwenden statt Interna duplizieren**:
  - Client-Seiten nutzen `MyPortalsView`, `useMyPortals`, `PortalCatalog` und `MY_PORTALS_PATH` aus `@nocobase/app-plugin-multi-portal/client/pages`.
  - Server-Endpunkte nutzen `portalCenterServiceToken`, `info`, `mutation`, `requirePermission`, `requestPortalLocale` sowie Schemata (`ModuleOptionsQuery`, `PortalParams`, `enabledInput`, `installationInput`, `installationView`) aus `@nocobase/app-plugin-multi-portal/server/route-kit`.
- **Öffentlichen Vertrag bewahren und prüfen**: Behalten Sie HTTP-Methode, Pfad, `operationId` sowie Authentifizierungs- und Autorisierungs-Guards der Route unverändert bei und führen Sie vor der Auslieferung die Override-Prüfung sowie Anwendungstests aus (siehe [Testen](delivery/testing.md)):

```bash
pnpm nocobase plugin eject --check
```

## Weiterführende Dokumentation

- Portal-Zugriffsschalter, Datensatzrichtlinien und Sperren bei deaktivierten Portalen: [Berechtigungen und Grenzen](permissions-and-isolation.md)
- Datenbankmigrationen im Lebenszyklus, Fehlerbehebung und Datenaufbewahrung: [Datenbankerweiterungen](extensions/database.md)
- Allgemeiner `nocobase plugin eject`-Vertrag und Upgrade-Kompatibilitätsprüfungen: [Quellcode-Anpassung](../plugins/delivery/source-customization.md)
- End-to-End-Prüfliste für den gesamten Portal-Lebenszyklus: [Testen](delivery/testing.md)
