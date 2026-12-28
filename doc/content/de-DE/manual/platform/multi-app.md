---
title: "Multi-App"
metaDescription: "Unabhängige Geschäftssysteme mit NocoBase Enterprise Multi-App trennen: zentrale Build-Artefakte, Laufzeitknoten, On-Demand-Instanzen, SSO für externe Apps, My Apps und Header-Umschalter sowie klare Berechtigungsgrenzen."
minimumEdition: enterprise
---

Nutzen Sie **Multi-App**, wenn Geschäftssysteme wie CRM, Lagersteuerung und Finanzwesen getrennte Teams, unabhängige Datenbanken und Konfigurationen sowie eigene Release-Zyklen benötigen – während sich Mitarbeitende dennoch einmalig mit einem zentralen Plattformkonto anmelden und nahtlos zwischen den Anwendungen wechseln.

## Rollen und Kernkonzepte

Multi-App kombiniert eine **Hauptanwendung (Main App)** mit beliebig vielen unabhängigen **Unteranwendungen (Child Apps)** und **externen Anwendungen**:

::figure architecture-style+architecture-apps | Die Hauptanwendung verwaltet Konten, SSO und Hosting; jede Unteranwendung läuft eigenständig mit eigener Datenbank.

| Konzept | Zuständigkeit |
| --- | --- |
| **Hauptanwendung (Main App)** | Steuerungsebene und einheitlicher Einstiegspunkt: Plattformkonten, OIDC-Plattform-SSO, **My Apps** und **Settings › Application hosting** |
| **Gehostete Unteranwendung** | Eigenständig entwickelte Enterprise-Anwendung mit eigenem Codebestand, eigener Datenbank, Konfiguration und eigenen Versionen (kann intern zusätzlich [Multi-Portal](multi-portal.md) aktivieren) |
| **Build-Artefakte & Versionen** | Unveränderliche hochgeladene Build-Archive; eine Version lässt sich in mehrere isolierte Instanzen deployen |
| **Laufzeitknoten (Runtime nodes)** | Server, auf denen gehostete Instanzen laufen – der integrierte **Local Host** sowie **Remote-Knoten**, die über den schlanken Node-Daemon angebunden werden |
| **Externe Anwendungen** | Eigenständige NocoBase-Anwendungen, OIDC-fähige Drittsysteme oder gewöhnliche Web-Apps, die anderweitig gehostet und für einheitlichen Einstieg sowie optionales Plattform-SSO registriert werden |

Der reguläre Hosting-Lebenszyklus lautet: **unveränderliches Build-Artefakt hochladen → isolierte Instanz auf einem Laufzeitknoten erstellen → Rollenzugriff erteilen → über My Apps mit Single Sign-On öffnen**. Das Hochladen einer neuen Version verändert laufende Instanzen niemals automatisch.

> Multi-App ist eine Enterprise-Funktion (kommerzielle Lizenzen erhalten Sie über das NocoBase-Kundenportal). Bitten Sie Ihren Coding-Agent, eine Hauptanwendung oder Unteranwendung zu initialisieren oder Multi-App in einem bestehenden Enterprise-Projekt zu aktivieren. Legen Sie vor dem Produktivgang eine stabile öffentliche Origin fest und leiten Sie sowohl den Hauptpfad als auch die Mount-Pfade der Unteranwendungen (inklusive WebSocket) über Ihren [Reverse-Proxy](../operations/deployment/reverse-proxy.md) weiter.

## Unteranwendungen hosten

Administratoren verwalten **Build artifacts, Application instances, External applications, Runtime nodes und Deployment records** unter **Settings › Application hosting**.

### 1. Build-Artefakte und unveränderliche Versionen

Unter **Application hosting › Build artifacts** laden Sie Archive von Unteranwendungen direkt in der Konsole hoch oder pushen sie automatisch aus der CI-Pipeline bzw. über die Deploy-CLI:

![Settings › Application hosting › Build artifacts mit Paketliste, neuester Version, Versionsanzahl, Instanzanzahl und der Schaltfläche Upload build artifact](https://static-docs.nocobase.com/v3/manual/platform/multi-app-build-artifacts.webp)

- Veröffentlichte Versionen sind unveränderlich; prüfen Sie für jede Version Zielbetriebssystem, CPU-Architektur, Node.js-Anforderung und deklarierte Variablen.
- Markieren Sie ältere Versionen als veraltet, um neue Instanzen oder Upgrades auf diese Version zu blockieren (laufende Instanzen bleiben unberührt), stellen Sie sie bei Bedarf wieder her oder löschen Sie Versionen, sobald keine Instanz und kein Verlauf mehr darauf verweist.

### 2. Instanzen: Hot-Updates für Konfiguration, automatisches Pausieren und sicheres Entfernen

Beim Anlegen einer Instanz unter **Application instances** wählen Sie Paket, Version und Knoten aus und weisen eine **isolierte Datenbank** zu (SQLite für schnelle Tests; eigene PostgreSQL- oder MySQL-Datenbanken pro Instanz in Produktion). Nach Abschluss des ersten Deployments **notieren Sie das initiale Administratorpasswort** aus dem Hinweis der Instanzdetails (nach der Bestätigung speichert die Hauptanwendung es nicht mehr).

Alle laufenden Lebenszyklus-Operationen steuern Sie direkt auf der Detailseite der Instanz:

- **Starten, Stoppen, Neustarten & On-Demand-Betrieb**: Beim Stoppen bleiben sämtliche Daten und Einstellungen erhalten. Inaktive oder gering ausgelastete Instanzen können automatisch gestoppt werden, um Arbeitsspeicher freizugeben, und beim nächsten Aufruf selbstständig wieder aufwachen.
- **Konfigurationsänderungen ohne Neustart**: Prüfen Sie vor dem Speichern in der Vorschau, wie Änderungen wirksam werden – dynamische Konfigurationsänderungen werden **ohne Neustart** im laufenden Betrieb übernommen, während Umgebungs- oder Startänderungen eine Backup-Bestätigung anfordern und sauber neu deployen.
- **Kontrollierte Upgrades, Backups & Migration**: Aktualisieren Sie Instanzen nach eigenem Zeitplan auf neuere Versionen, führen Sie vollständige Backups oder Wiederherstellungen aus (sofern Datenbank-Tools auf dem Knoten verfügbar sind) oder migrieren Sie Instanzen zwischen Online-Knoten.
- **Sicheres Löschen**: Das Löschen einer Instanz entfernt Laufzeitressourcen, **behält persistente Daten jedoch standardmäßig bei**; zum endgültigen Löschen lokaler Daten müssen Sie die Bereinigungsoption ausdrücklich ankreuzen und die Instanz-ID erneut eingeben.

### 3. Lokale und Remote-Knoten, Freigaben und Logs

Unter **Application hosting › Runtime nodes** überwachen Sie Betriebsbereitschaft, Listen-Adresse, Anzahl aktiver Instanzen und Speicherauslastung jedes Knotens:

![Application hosting › Runtime nodes mit Local Host sowie mehreren Remote-Produktions- und Staging-Knoten samt Live-Auslastung, Instanzanzahl und Add remote node](https://static-docs.nocobase.com/v3/manual/platform/multi-app-runtime-nodes.webp)

- **Local Host**: Startet automatisch zusammen mit der Hauptanwendung für sofort einsatzbereites Hosting.
- **Remote-Knoten**: Klicken Sie auf **Add remote node** und folgen Sie dem Assistenten, um den schlanken Daemon auf weiteren Linux-Servern zu installieren; der Browser-Traffic läuft weiterhin über den einheitlichen Einstiegspunkt der Hauptanwendung.
- **Knotenrichtlinien & Deployment-Freigaben**: Steuern Sie, ob ein Knoten neue Deployments annimmt, konfigurieren Sie Speicherfreigabe bei hoher Auslastung oder aktivieren Sie **Deployment-Freigaben** – dann muss ein **zweiter** berechtigter Administrator Neuanlagen, Upgrades, Konfigurationsänderungen und Löschungen freigeben (Initiatoren können sich nicht selbst freigeben).
- **Zwei getrennte Log-Streams**: Prüfen Sie **Deployment records / deployment logs** bei Problemen rund um Entpacken, Migrationen und Aktivierung (unterbrochene Deployments lassen sich direkt aus dem Datensatz fortsetzen); Anwendungsfehler finden Sie in den **Runtime logs** der Instanz.

## Externe Anwendungen anbinden

Systeme, die bereits eigenständig auf anderen Servern laufen, müssen nicht ins Hosting migriert werden – registrieren Sie sie unter **Application hosting › External applications**:

![Application hosting › External applications mit BI Analytics über Platform SSO und Partner Portal über Own sign-in](https://static-docs.nocobase.com/v3/manual/platform/multi-app-external-apps.webp)

| Anmeldemethode | Optimal für | Was die Plattform bereitstellt |
| --- | --- | --- |
| **Own sign-in (Link)** | Web-Apps, SaaS-Drittanbieter oder Tools mit eigener Anmeldung | Einstiegskarte in **My Apps**, die die Ziel-URL öffnet |
| **Platform SSO** | Eigenständige NocoBase-Anwendungen oder OIDC-fähige Drittsysteme | Eigene OIDC-Client-Zugangsdaten (Secret wird bei Erstellung einmalig angezeigt) für Single Sign-On |

Das Deaktivieren eines externen Eintrags blendet die Karte aus und blockiert neue SSO-Anmeldungen, ohne das externe System selbst zu verändern; das Trennen widerruft den SSO-Client und entfernt alle Rollenfreigaben.

## My Apps, Header-Umschalter und Berechtigungsgrenzen

### Einheitlicher Launcher und nahtloser Wechsel

Mitglieder öffnen **My Apps** in der Haupt-Seitenleiste, um alle für sie freigegebenen gehosteten Unteranwendungen und externen Anwendungen zu starten:

![Arbeitsbereich My Apps mit gehosteten Unteranwendungen und externen Anwendungen samt Badges für Hosted/External sowie Platform sign-in/Own sign-in](https://static-docs.nocobase.com/v3/manual/platform/multi-app-my-apps.webp)

In jeder per Platform SSO angebundenen Unteranwendung klicken Sie oben rechts auf den **App switcher**, um ohne erneute Anmeldung direkt in eine andere freigegebene Anwendung zu springen oder zu **My Apps** zurückzukehren:

![Anwendungsumschalter im Header einer gehosteten Unteranwendung für den Wechsel zwischen freigegebenen Apps bei weiterhin eigenen Benutzern und Rollen in der Unteranwendung](https://static-docs.nocobase.com/v3/manual/platform/multi-app-child-switcher.webp)

### Rollenfreigaben für Anwendungen und getrennte Einstiegs-/SSO-Schalter

Öffnen Sie unter **Settings › Roles & permissions** den Tab **Applications** einer Rolle, um den Zugriff je gehosteter Instanz oder externer Anwendung ein- oder auszuschalten:

![Roles & permissions › Tab Applications zum Steuern des Rollenzugriffs auf gehostete Instanzen und externe Anwendungen](https://static-docs.nocobase.com/v3/manual/platform/multi-app-role-applications.webp)

- Neue reguläre Rollen erhalten standardmäßig keinerlei Anwendungszugriff; eingeschränkte [API-Schlüssel](../foundation/api-keys.md) können nur aus Anwendungen wählen, auf die ihr Ersteller selbst zugreifen darf.
- Auf der Plattformzugriffskarte jeder Instanz oder externen Anwendung sind **Platform entry** und **Platform SSO** voneinander unabhängige Schalter: Das Deaktivieren des Einstiegs blendet den Zugang aus, während das Deaktivieren von SSO die Zugangsdaten bewahrt und auf die lokale Anmeldung der Unteranwendung zurückfällt.

### Sicherheitsgrenze: Einheitliche Anmeldung ≠ Rechte in der Unteranwendung

- **Platform SSO weist ausschließlich die Identität nach – es vergibt niemals Geschäfts- oder Admin-Rechte innerhalb von Unteranwendungen.** Ein Administrator der Hauptanwendung ist nicht automatisch Administrator einer Unteranwendung.
- Nach der SSO-Anmeldung bestimmt allein das eigene Modul **Roles & permissions** der jeweiligen Unteranwendung, was ein Mitglied sehen oder bearbeiten darf (wie im Umschalter-Screenshot oben sichtbar).
- Jede gehostete Unteranwendung behält einen lokalen Notfall-Login, damit ihr initialer Administrator Rollen einrichten oder den Zugang wiederherstellen kann, falls Plattform-SSO nicht verfügbar ist.

## Coding-Agent für Bau und Rollout von Unteranwendungen nutzen

Beauftragen Sie Ihren Coding-Agent direkt im Repository der Unteranwendung in natürlicher Sprache mit Paketierung, Upload und gestuftem Rollout:

```prompt
Baue unsere Unteranwendung „Warehouse Ops“ und lade sie auf unsere Hauptplattform hoch, aktualisiere zuerst die Staging-Instanz auf unserem Testknoten und bestätige einen sauberen Start, bevor du mir das Vorgehen für den Rollout in Produktion erklärst.
```

## Weiterführende Dokumentation

- Multi-Portal, Multi-App und Multi-Tenant vergleichen: [Plattform-Überblick](overview.md)
- Arbeitsbereiche innerhalb einer Anwendung trennen: [Multi-Portal](multi-portal.md)
- SaaS-Auslieferung mit dedizierten Kundeninstanzen: [Multi-Tenant](multi-tenant/overview.md)
- Proxy-Pfade und WebSocket-Weiterleitung: [Reverse-Proxy und HTTPS konfigurieren](../operations/deployment/reverse-proxy.md)
- Rollen- und Schlüssel-Zugriffskontrolle: [Rollen & Berechtigungen](../foundation/roles-and-permissions.md), [API-Schlüssel](../foundation/api-keys.md)
