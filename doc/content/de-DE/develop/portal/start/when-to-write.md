---
title: Wann ein Portal sinnvoll ist
metaDescription: "Erfahren Sie, was ein NocoBase-3-Enterprise-Portal ist, wie es sich von Arbeitsbereichsseiten, Plugins, Multi-App- und Multi-Tenant-Architekturen unterscheidet und wie die Portal-Dokumentation mit den Plugin-Leitfäden zusammenhängt."
---

In NocoBase 3 Enterprise ist ein **Portal** ein zur Anwendung gehörendes Paket (`packages/app-portal-<name>/`), das auf Standard-Client-Plugins (`defineClientPlugin`) und Standard-Server-Plugins (`defineServerPlugin`) aufbaut und durch das Enterprise-Plugin `@nocobase/app-plugin-multi-portal` verwaltet wird. Entwickeln Sie ein Portal, wenn eine einzelne Anwendung mehrere Geschäftsbereiche bedient, die jeweils ein eigenes Branding, ein eigenes Layout und eine eigene Navigation benötigen, dabei aber weiterhin ein gemeinsames Benutzerverzeichnis, dieselbe Laufzeit und denselben Release-Zyklus teilen.

## Was ein Portal ist

Ein Portal führt keine separate Plugin-Laufzeit ein. Da `app-portal-*` den vollständigen Plugin-Paketvertrag mit `app-plugin-*` teilt (Server, Client, Datenbank, CLI, Konfiguration, Internationalisierung sowie optionale Portal-Skills und `plugin eject`), ergänzt ein Portal die regulären Plugin-Funktionen gezielt um Multi-Portal-Verträge:

- **Eigenes Branding und eigener Arbeitsbereichsrahmen**: Jedes Portal besitzt eine eigene `client/layout.tsx` (auf Basis von `PortalLayout`), ein eigenes Logo und einen eigenen Navigationsbaum. `definePortalRoutes` bindet das Portal unter `/portals/<key>` ohne die Standard-Seitenleiste der Host-Anwendung ein, während gemeinsame Header-Aktionen und das Kontomenü konfigurierbar bleiben.
- **Eigener Fach-API-Präfix**: Mit `definePortalApiRoutes` deklarierte Server-Routen antworten unter `/api/portals/<key>` hinter dem Multi-Portal-Dispatcher, der vor der Weiterleitung von Anfragen die Sitzungsauthentifizierung, den Installationsstatus und den Portal-Hauptschalter prüft.
- **Hauptschalter und dedizierte Berechtigungsoberfläche**: Durch die Registrierung eines Portals am `portalCenterServiceToken` wird automatisch die zugehörige Berechtigungsoberfläche `portalSurface(portalId)` registriert. Die Editoren für Rollen und API-Schlüssel bündeln den Portal-Hauptschalter `portalAccess(portalId)`, den Seitenzugriff und die Geschäftsoperationen an einer Stelle.
- **Lebenszyklusverwaltung in der Anwendung**: Portale werden gemeinsam mit der Host-Anwendung gebaut und deployt, starten standardmäßig im nicht installierten Zustand und werden von Administratoren unter **Settings › Portals** installiert, aktiviert, deaktiviert oder deinstalliert (beim Deinstallieren bleiben Geschäftsdaten und Migrationshistorie erhalten).

## Vergleich von Portalen mit anderen Optionen

Vergleichen Sie die fünf Organisationsmodelle in NocoBase 3, bevor Sie eine Funktion in ein Portal auslagern:

| Dimension | Arbeitsbereichsseiten der App | Wiederverwendbare Plugins | Multi-Portal (Enterprise) | Multi-App | Multi-Tenant |
| --- | --- | --- | --- | --- | --- |
| Zuständigkeitseinheit | Seiten und Routen im Quellcode der Host-App | `packages/app-plugin-*` oder veröffentlichtes npm-Paket | Zur Anwendung gehörendes Paket `packages/app-portal-*` | Unabhängig deployte Apps, verbunden über eine Haupt-App | Eine dedizierte App-Instanz pro Kunde |
| Branding und Layout | Teilt Layout und Hauptnavigation der App | Integriert sich in Host-Menüs oder Komponenten-Slots | Eigenes Logo, eigene Startseite und eigener Navigationsrahmen pro Portal | Eigenes Frontend, eigene Domain und eigenes Branding pro App | Dedizierte Domain, eigenes Branding und eigene Instanz pro Mandant |
| Laufzeit und Datenbank | Einzelner Prozess und Datenbankverbindungen der App | Läuft im Prozess der Host-App | Teilt Prozess, Konfiguration und konfigurierte Datenbankverbindungen der Host-App | Eigener Prozess, eigene Konfiguration und eigene Datenbank pro App | Physisch isolierte Datenbank, Dateien und Laufzeit pro Mandant |
| Berechtigungen und Lebenszyklus | App-Seitenzugriff und Geschäftsoperationen | Aktivierung über `plugin register`, kein Portal-Hauptschalter | Verwendet App-Rollen mit Hauptschalter `portalAccess`, `portalSurface` und Install-/Enable-/Uninstall-Lebenszyklus | Eigene Rollen pro Kind-App; die Haupt-App stellt nur SSO-Identität bereit | Plattformkonsole steuert Portal-Bundles und Instanzbetrieb |
| Am besten geeignet für | Alltägliche Ansichten innerhalb einer Fachdomäne | App-übergreifende Funktionen oder modulare Domänen innerhalb einer App | Mehrere Abteilungs-Arbeitsbereiche innerhalb einer App (Lagerbestand, Aufträge, Anlagen) | Unabhängige Teams, getrennte Datenhaltung und unabhängige Release-Pläne | SaaS-/ISV-Auslieferung für mehrere Kunden oder isolierte Tochtergesellschaften |

## Was ein Portal nicht ist

Halten Sie vier Architekturgrenzen klar ein, damit Portale nicht fälschlicherweise als Isolationsschicht eingesetzt werden:

- **Keine Mandanten-Isolationsgrenze**: Alle Portale laufen im selben Anwendungsprozess und teilen ein gemeinsames Identitäts- und Rollenverzeichnis. Die Datensichtbarkeit zwischen Portalen wird über Rollen, Geschäftsaktionen und Datensatzrichtlinien gesteuert. Wenn Kunden physische Isolation benötigen, nutzen Sie [Multi-Tenant](../../../manual/platform/multi-tenant/overview.md).
- **Kein separater Prozess**: Portale starten und stoppen zusammen mit der Host-Anwendung und teilen deren Laufzeitumgebung sowie Konfigurationsspeicher.
- **Keine eigenständige Datenbank**: Die Deklaration von `database.connections.main` verweist auf eine benannte Verbindung der Host-App; sie stellt niemals selbstständig eine Datenbank bereit. Eine App kann mehrere Verbindungen für verschiedene Portale konfigurieren, aber der Host besitzt und konfiguriert sie stets zentral.
- **Keine eigenständige Release-Einheit**: Portale werden gemeinsam mit der Host-Anwendung kompiliert, paketiert, deployt und aktualisiert. Wenn Geschäftsbereiche getrennte Repositories, Datenbanken und Release-Pläne erfordern, trennen Sie sie mit [Multi-App](../../../manual/platform/multi-app.md).

## Voraussetzungen und Abgrenzung der Dokumentation

Starten Sie mit einer Enterprise-Anwendung, in der Multi-Portal aktiviert ist:

- `@nocobase/app-plugin-multi-portal` muss in der App installiert und sowohl in `client/plugins.ts` als auch in `server/plugins.ts` registriert sein.
- Wie Sie eine Enterprise-App erstellen, Multi-Portal aktivieren und Portale über die Benutzeroberfläche verwalten, lesen Sie unter [Anwendung erstellen und starten](../../../manual/start/create-and-start.md) sowie im [Multi-Portal-Leitfaden](../../../manual/platform/multi-portal.md). Dieser Abschnitt konzentriert sich auf Entwicklerverträge statt auf Betrieb oder Upgrades.

Verwenden Sie diese Leitfäden gemeinsam mit der Dokumentation zur Plugin-Entwicklung:

- **Allgemeine Plugin-Mechanismen**: Die Standardmechanismen für Server, Client, Datenbank, CLI, Konfiguration, Internationalisierung, Skills sowie Build und Tests finden Sie in [Wann ein Plugin sinnvoll ist](../../plugins/start/when-to-write.md), [Plugin-Struktur](../../plugins/start/plugin-structure.md), [Server-Erweiterungen](../../plugins/extensions/server.md), [Client-Erweiterungen](../../plugins/extensions/client.md), [Datenbankerweiterungen](../../plugins/extensions/database.md), [CLI-Erweiterungen](../../plugins/extensions/cli.md), [Konfigurationserweiterungen](../../plugins/extensions/configuration.md) und [Internationalisierungserweiterungen](../../plugins/extensions/i18n.md).
- **Portalspezifische Verträge**: Portal-Metadaten in `package.json`, Portal-Center-Registrierung, `PortalLayout` und `definePortalRoutes`, `definePortalApiRoutes` und `usePortalApi()`, Portal-Anbindung für CLI, Konfiguration und Internationalisierung (siehe [CLI-Erweiterungen](../extensions/cli.md), [Konfigurationserweiterungen](../extensions/configuration.md) und [Internationalisierungserweiterungen](../extensions/i18n.md)), der Hauptschalter `portalAccess` und `portalSurface`, portalübergreifende Abhängigkeiten sowie der Installationslebenszyklus werden in diesem Abschnitt behandelt.

## Nächste Schritte

- Entwickeln Sie ein vollständiges Portal mit Geschäftsberechtigungen, einer API-Route und einer Seite: [Ihr erstes Portal entwickeln](first-portal.md)
- Prüfen Sie den generierten Verzeichnisbaum, das Manifest-Schema und die Abhängigkeitsregeln: [Portal-Struktur](portal-structure.md)
- Passen Sie Portal-Seiten, Navigation und Layout-Rahmen an: [Client-Erweiterungen](../extensions/client.md)
