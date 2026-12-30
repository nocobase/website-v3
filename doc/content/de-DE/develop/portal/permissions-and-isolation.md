---
title: Berechtigungen und Grenzen
metaDescription: "Setzen Sie die Portal-Zugriffskontrolle auf Basis der einheitlichen Autorisierung von NocoBase 3 um: Fünf-Schichten-Modell, automatische Durchsetzung des Hauptschalters portalAccess, Seitenfreigaben über definePortalRoutes, Ressourcen und Zeilenrichtlinien auf portalSurface, Grenzen für API-Schlüssel und Agenten sowie Isolationsgrenzen."
---

Multi-Portal baut direkt auf den Konten, Rollen und der einheitlichen Autorisierungs-Engine der Anwendung auf – ein separates Identitätssystem ist nicht erforderlich. Auf dem Modell **Seitenzugriff × Geschäftsoperationen** der Anwendung ergänzt jedes Portal genau einen **Hauptschalter** und isoliert alle seine Geschäftsoperationen auf einer dedizierten Berechtigungsoberfläche (`surface`). Zentrale Autorisierungskonzepte finden Sie unter [Autorisierung](../app/server/authorization.md) und [Authentifizierung und Autorisierung](../app/client/auth.md); Details zur Endpunkt-Anbindung bietet [Server-Erweiterungen](extensions/server.md).

## Fünf-Schichten-Zugriffsmodell und Hauptschalter

Der Portalzugriff wird auf fünf klar getrennten Ebenen durchgesetzt:

| Ebene | Bezeichner und Mechanismus | Zuständigkeit |
| --- | --- | --- |
| **Portalverwaltung** | `pageAccess('settings.portals')` und `multiPortal.management` (`read`, `install`, `uninstall`) | Steuert das Anzeigen, Installieren (`risk: 'sensitive'`), Aktivieren/Deaktivieren und Deinstallieren (`risk: 'high'`) von Portalen unter **System settings › Portals** |
| **Portal-Hauptschalter** | `portalAccess(portalId)` | Im ausgeschalteten Zustand wird das Portal ausgeblendet und jede Seite sowie jede Geschäftsoperation gesperrt – gleichermaßen für Menschen, API-Schlüssel und Agenten |
| **Client-Seitenzugriff** | `pageAccess('<key>')` innerhalb von `definePortalRoutes` oder `portalAllPagesAccess(portalId)` an einer Rolle | Steuert Browser-Navigation und URL-Zugriff (ausschließlich für Menschen; niemals von API-Schlüsseln oder Agenten gehalten) |
| **Geschäftsoperationen** | `authz.resources.define({ surface: portalSurface(portalId), ... })` | Steuert Server-Endpunkte und die Sichtbarkeit von Client-Aktionen innerhalb des Portals |
| **Zeilenbezogene Datenrichtlinie** | `c.var.authz.policy(action)` → `db.repository(...).withPolicy(policy)` | Begrenzt zulässige Datensätze und Felder selbst dann, wenn mehrere Portale einen Service oder eine Datenbank teilen |

Wenn `portalCenterService.register(...)` ein Portal auf dem Server registriert, legt Multi-Portal automatisch dessen Berechtigungsoberfläche `portalSurface(portalId)` (`portal:<portalId>`) an und erzwingt Hauptschalter sowie Verfügbarkeitsprüfungen an vier Stellen – Portal-Entwickler schreiben keine manuellen Schalterprüfungen:

1. **Portal-Wurzelroute** (`/portals/<key>`): `PortalGate` blockiert den Zugriff, sobald das Portal nicht installiert oder nicht aktiviert ist, dem Aufrufer der Hauptschalter fehlt oder der Aufrufer keine einzige Seite öffnen darf.
2. **Liste My portals** (`GET /api/portalCenter/myPortals`): Der Server gibt ausschließlich installierte, aktivierte und berechtigte (entitled) Portale zurück, für die der Aufrufer den Hauptschalter besitzt; der Browser filtert zusätzlich auf Portale mit mindestens einer erlaubten Seite.
3. **API-Dispatcher** (`/api/portals/<key>/*`): Prüft Authentifizierung, Installation, Hauptschalter, Aktivierungsstatus und Host-Berechtigung (Entitlement), bevor Anfragen an die Routenhandler des Portals weitergeleitet werden.
4. **Surface-Hook `beforeAuthorize`**: Läuft vor jeder Aktionsprüfung auf `portalSurface(portalId)` über sämtliche Einstiegspunkte hinweg – HTTP-Routen innerhalb oder außerhalb von `/api/portals/<key>`, API-Schlüssel, In-App-Agenten, Hintergrundjobs oder `snapshot()` – und prüft Host-Entitlement, Installation, Aktivierungsstatus und `portalAccess(portalId)`. Ist ein Portal deaktiviert, deinstalliert oder nicht berechtigt, wird der Zugriff selbst für uneingeschränkte Administratoren (`root`) abgelehnt.

## Client-Seitenfreigaben deklarieren

Importieren Sie `definePortalRoutes`, `pageAccess` und `actionAccess` aus `@nocobase/app-plugin-multi-portal/client/routes` in `client/routes.ts` und übergeben Sie `{ manifest, layout?, routes }`:

```ts
// client/routes.ts
import {
  actionAccess,
  definePortalRoutes,
  pageAccess,
} from '@nocobase/app-plugin-multi-portal/client/routes';
import { AlertTriangle, Boxes, LayoutDashboard, LifeBuoy } from 'lucide-react';
import manifest from '../package.json' with { type: 'json' };

export default definePortalRoutes({
  manifest,
  layout: () => import('./layout.js'),
  routes: [
    {
      name: 'overview',
      path: '',
      authz: pageAccess('overview'),
      navigation: { title: 'nav.overview', icon: LayoutDashboard, order: 10 },
      componentLoader: () => import('./pages/overview.js'),
    },
    {
      name: 'materials',
      path: 'materials',
      authz: pageAccess('materials'),
      navigation: { title: 'nav.materials', icon: Boxes, order: 20 },
      componentLoader: () => import('./pages/materials/list.js'),
      children: [
        {
          // Ohne eigenes authz wird pageAccess('materials') von der Elternroute geerbt
          name: 'materialDetail',
          path: ':id',
          componentLoader: () => import('./pages/materials/detail.js'),
        },
        {
          // Aktionsgestützte Unterseite nutzt eine Geschäftsaktion statt einer eigenen Seiten-Checkbox
          name: 'materialCreate',
          path: 'create',
          authz: actionAccess('inventory.materials', 'create'),
          componentLoader: () => import('./pages/materials/create.js'),
        },
      ],
    },
    {
      // Teilt den Seitenschlüssel 'materials', sodass beide Seiten eine einzige Rollen-Checkbox nutzen
      name: 'materialAlerts',
      path: 'material-alerts',
      authz: pageAccess('materials'),
      navigation: { title: 'nav.materialAlerts', icon: AlertTriangle, order: 30 },
      componentLoader: () => import('./pages/materials/alerts.js'),
    },
    {
      // Für alle zugänglich, die das Portal betreten dürfen (weiterhin durch den Hauptschalter geschützt)
      name: 'help',
      path: 'help',
      authz: 'skip',
      navigation: { title: 'nav.help', icon: LifeBuoy, order: 90 },
      componentLoader: () => import('./pages/help.js'),
    },
  ],
});
```

Regeln für Kompilierung und Vererbung:

- **Kompilierung für Einzelseiten und All pages**: `definePortalRoutes` kompiliert `pageAccess('<key>')` zu `[pageAccess('portal:<portalId>/<key>'), portalAllPagesAccess(portalId)]`, wobei `portalAllPagesAccess(portalId)` gleich `pageAccess('portal:<portalId>/*')` ist. Rollen können daher einzelne Seiten freigeben oder **All pages** aktivieren (was künftig hinzugefügte Seiten automatisch mit abdeckt).
- **Gemeinsame Seitenschlüssel**: Mehrere Seiten mit demselben `pageAccess('<key>')` werden im Rolleneditor zu einer einzigen Checkbox zusammengefasst.
- **Aktionsgestützte Seiten**: Dialoge oder Unterseiten zum Erstellen und Bearbeiten verwenden direkt `actionAccess('<resource>', '<action>')`, statt eigene Seitenfreigaben einzuführen.
- **Vererbung und Top-Level-Standard**: Eine Kindroute ohne `authz` erbt die Prüfungen ihrer Elternroute (jeder Vorfahre auf dem Routenpfad muss bestehen). Eine Top-Level-Route ohne `authz` verwendet standardmäßig `pageAccess('<name>')`.
- **Offene Seiten und ODER-Arrays**: `authz: 'skip'` öffnet die Seite für alle, die das Portal betreten dürfen (weiterhin durch den Hauptschalter geschützt; erscheint im Rolleneditor aktiviert und gesperrt, sofern in der Navigation aufgeführt). Ein Array `[checkA, checkB]` gewährt Zugriff, sobald mindestens eine Prüfung besteht.

> [!WARNING]
> Behandeln Sie veröffentlichte `pageAccess('<key>')`-Schlüssel als stabile Bezeichner. Das Umbenennen eines Seitenschlüssels entzieht bestehenden Rollen die bereits vergebenen Freigaben für diese Seite.

Verwenden Sie in Seitenkomponenten `useCan(MATERIALS.create)`, um die Sichtbarkeit von Schaltflächen zu steuern, und verlassen Sie sich für die eigentliche Durchsetzung stets auf die Server-Endpunkte.

## Serverseitige Geschäftsressourcen und Datenrichtlinien deklarieren

### Gemeinsame Zugriffskonstanten und Ressourcenregistrierung

Definieren Sie Portal-Hauptschalter, Berechtigungsoberfläche und Geschäftsaktionen einmalig in `shared/access.ts`, sodass Client und Server dieselben Bezeichner importieren:

```ts
// shared/access.ts
import {
  portalAccess,
  portalSurface,
} from '@nocobase/app-plugin-multi-portal/shared';
import { actionAccess } from '@nocobase/authorization/core';
import manifest from '../package.json' with { type: 'json' };

export const PORTAL_ID = manifest.name;
export const INVENTORY_PORTAL = portalAccess(PORTAL_ID);
export const INVENTORY_SURFACE = portalSurface(PORTAL_ID);

export const MATERIALS = {
  view: actionAccess('inventory.materials', 'view'),
  create: actionAccess('inventory.materials', 'create'),
  update: actionAccess('inventory.materials', 'update'),
} as const;
```

Registrieren Sie das Portal in `server/providers/portal-provider.ts` innerhalb von `boot()` (wodurch `portalSurface(PORTAL_ID)` automatisch angelegt wird) und definieren Sie die Geschäftsressourcen auf dieser Oberfläche. Übergeben Sie qualifizierte Portal-Seiten-IDs (`portal:<portalId>/<key>`) in `usedOn`, damit der Rolleneditor Lücken markieren kann, wenn eine Operation ohne zugehörige Seite aktiviert ist:

```ts
// server/providers/portal-provider.ts
import { authorizationToken } from '@nocobase/app-plugin-authorization/server';
import { portalCenterServiceToken } from '@nocobase/app-plugin-multi-portal/server';
import { portalFromPackage } from '@nocobase/app-plugin-multi-portal/shared';
import { ServiceProvider } from '@nocobase/service-provider';
import manifest from '../../package.json' with { type: 'json' };
import { INVENTORY_SURFACE, PORTAL_ID } from '../../shared/access.js';

export class PortalProvider extends ServiceProvider {
  override async boot(): Promise<void> {
    const portals = this.container.resolve(portalCenterServiceToken);
    const authz = this.container.resolve(authorizationToken);

    portals.register({
      ...portalFromPackage(manifest),
      defaultInstalled: false,
    });

    authz.resources.define({
      id: 'inventory.materials',
      surface: INVENTORY_SURFACE,
      title: { key: 'operations.materials', ns: PORTAL_ID },
      collection: 'invMaterials',
      recordAccess: ['allRecords', 'customFilter'],
      usedOn: [`portal:${PORTAL_ID}/materials`],
      actions: {
        view: {
          title: { key: 'actions.view', ns: PORTAL_ID },
          agentDefault: true,
        },
        create: {
          title: { key: 'actions.create', ns: PORTAL_ID },
          requires: ['view'],
        },
        update: {
          title: { key: 'actions.update', ns: PORTAL_ID },
          requires: ['view'],
        },
      },
    });
  }
}
```

### Routen-Guards und zeilenbezogene Datenrichtlinien

Schützen Sie in `server/routes.ts` nach den portalweiten Prüfungen des Dispatchers jeden Endpunkt mit `authz.guard(...)` und binden Sie `c.var.authz.policy(...)` an das Repository:

```ts
// server/routes.ts (Auszug)
router.get('/materials', authz.guard(MATERIALS.view), async (c) => {
  const policy = await c.var.authz.policy(MATERIALS.view);
  const repository = db
    .repository<MaterialRow>('invMaterials')
    .withPolicy(policy);
  const [data, total] = await Promise.all([
    repository.findMany({ limit: 50 }),
    repository.count({}),
  ]);
  return c.json({ data, meta: { total } });
});
```

Server-Endpunkte prüfen niemals `type: 'page'`. Administrative Endpunkte zur Verwaltung des Portal-Lebenszyklus oder von Systemeinstellungen müssen auf `surface: 'settings'` deklariert werden – getrennt von der Geschäftsoperations-Oberfläche des Portals.

### Automatische Darstellung unter Roles and permissions

Nach der Registrierung zeigt **Roles and permissions › Portals** automatisch eine Portalauswahl, den Portal-Hauptschalter sowie zwei Unter-Tabs – **Page access** und **Business operations** –, ohne dass für Geschäftsoperationen eine Client-Registrierung erforderlich wäre (die Administratorbedienung beschreibt das [Multi-Portal-Handbuch](../../manual/platform/multi-portal.md)):

- **Erhaltene Auswahlen im ausgeschalteten Zustand**: Das Ausschalten des Hauptschalters sperrt den Zugriff sofort, behält aber die Auswahlen für Seiten und Operationen ausgegraut bei, sodass ein erneutes Einschalten sie wiederherstellt.
- **Datensatzbereiche pro Aktion**: Geschäftsoperationen erscheinen im selben Tabellenlayout wie in der Hauptanwendung. Jede Aktion behält ihren eigenen Datensatzbereich, begrenzt auf die in `recordAccess` aufgeführten und von der Collection unterstützten Schlüssel; gespeicherte benutzerdefinierte Filter bleiben erhalten, und Multi-Scope-Operationen mit abweichenden Bereichen werden schreibgeschützt angezeigt und unverändert gespeichert, sodass kein einzelnes Steuerelement versehentlich den Zugriff auf eine andere Tabelle ausweitet.
- **Statusisolation nicht laufender Portale**: Portale, die aktuell nicht laufen (deaktiviert, deinstalliert, in Installation, im Upgrade, in Deinstallation oder fehlgeschlagen), erscheinen in der Auswahl nur mit Namen und Lebenszyklusstatus – ohne Seiten oder Ressourcen offenzulegen (`GET /api/portalCenter/module-options` liefert sowohl für den Rollen- als auch für den API-Schlüssel-Editor ausschließlich Name und Status). Bestehende Freigaben bleiben erhalten, und vom Host gemeldete abgelaufene Freigaben stehen zum Entfernen am unteren Rand.

## Eingeschränkte API-Schlüssel, In-App-Agenten und Endpunkte außerhalb des Präfixes

Nicht-menschliche Aufrufer unterliegen strikten Portal-Autorisierungsgrenzen:

- **Eingeschränkte API-Schlüssel (Scoped API Keys)**: Der API-Schlüssel-Editor zeigt ausschließlich den Portal-Hauptschalter und **Business operations** – niemals Seitenfreigaben und niemals `multiPortal.management` unter der einheitlichen Richtlinie. Jede Anfrage wertet zur Laufzeit die Schnittmenge mit den aktuellen Freigaben des Ausstellers aus; der Datensatzbereich pro Ressource folgt entweder dem Aussteller oder wählt explizit bis zu `100` Datensätze aus denen aus, die der Aussteller sehen darf.
- **In-App-Agenten**: Agenten besitzen niemals Seitenfreigaben und erben niemals Aktionen von `surface: 'settings'`. Im benutzerdefinierten Modus starten sie standardmäßig mit Aktionen, die mit `agentDefault: true` markiert sind, und jeder Tool-Aufruf durchläuft dennoch den `beforeAuthorize`-Hook der Portal-Surface, der Portalverfügbarkeit und Hauptschalter verlangt.
- **Sensible und risikoreiche Aktionen**: Aktionen mit `risk: 'sensitive'` oder `risk: 'high'` sind von „Alle auswählen“-Steuerelementen ausgeschlossen und müssen explizit freigegeben werden. Installation und Deinstallation von Portalen (`multiPortal.management`) sind vollständig von `portalAccess` getrennt.
- **Endpunkte und Agent-Tools außerhalb von `/api/portals/<key>`**: Jede Route und jedes Agent-Tool, das eine auf `portalSurface(portalId)` definierte Aktion prüft, erbt über den `beforeAuthorize`-Hook der Surface automatisch die Prüfungen für Entitlement, Installations-/Aktivierungsstatus und Hauptschalter – ohne zusätzliche Portal-Middleware. Damit eingeschränkte API-Schlüssel einen Endpunkt außerhalb von `/api/portals/<key>` aufrufen dürfen, konfigurieren Sie explizit `authenticationToken.required({ scopedKeys: true })`; andernfalls werden eingeschränkte Schlüssel mit `403 SCOPED_KEY_FORBIDDEN` abgelehnt.

## Laufzeitisolation und architektonische Sicherheitsgrenzen

Portale laufen innerhalb eines einzigen NocoBase-Anwendungsprozesses und teilen Laufzeit, Authentifizierungssystem, Rollen sowie (standardmäßig) die Haupt-Datenbankverbindung (zur Architekturwahl siehe [Wann ein Portal sinnvoll ist](start/when-to-write.md)):

- **Datenisolation innerhalb der Anwendung**: Erzwingen Sie Zeilen- und Feldisolation über `c.var.authz.policy(...)` und `.withPolicy(policy)` und konfigurieren Sie eine eigene Datenbankverbindung, wenn eine Trennung von Schema oder Zugangsdaten erforderlich ist (siehe [Datenbankerweiterungen](extensions/database.md) und [Lebenszyklus und Host](lifecycle-and-host.md)).
- **Harte Isolationsanforderungen**: Verlangen Ihre Anforderungen Prozessisolation, getrennte Benutzerverzeichnisse, unabhängige Deployments oder strikte Mandantenisolation, verwenden Sie [Multi-App](../../manual/platform/multi-app.md) oder [Multi-Tenant](../../manual/platform/multi-tenant/overview.md) anstelle von Multi-Portal.

Prüfen Sie vor der Auslieferung mit einer regulären Fachrolle (niemals mit `root`):

1. Ist `portalAccess` ausgeschaltet, verschwindet das Portal aus **My portals**, und direkte Zugriffe auf `/portals/<key>` sowie `/api/portals/<key>/*` werden abgelehnt; das erneute Einschalten stellt die vorherigen Seiten- und Operationsauswahlen wieder her.
2. Ist `portalAccess` eingeschaltet, aber keine einzige Seite freigegeben, wird das Öffnen von `/portals/<key>` verweigert.
3. Mit alleinigem Seitenzugriff öffnet sich die Seite, während API-Anfragen `403` zurückgeben; mit alleinigen Geschäftsaktionen lässt sich die Seite nicht öffnen, während API-Anfragen weiterhin Zeilenrichtlinien einhalten.
4. Nach dem Deaktivieren oder Deinstallieren des Portals wird jede Anfrage – einschließlich der von uneingeschränkten Administratoren und bestehenden API-Schlüsseln – sofort abgelehnt.

## Weiterführende Dokumentation

- Portal-Guards und Datensatzrichtlinien in API-Routen und Services durchsetzen: [Server-Erweiterungen](extensions/server.md), [Client-Erweiterungen](extensions/client.md)
- Installations-Zustandsautomat, Aktivieren/Deaktivieren und Host-Integration: [Lebenszyklus und Host](lifecycle-and-host.md)
- Isolationsgrenzen zwischen Multi-Portal, Multi-App und Multi-Tenant vergleichen: [Wann ein Portal sinnvoll ist](start/when-to-write.md), [Handbuch › Multi-Portal](../../manual/platform/multi-portal.md)
