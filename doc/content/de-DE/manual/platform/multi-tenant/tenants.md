---
title: "Mandantenverwaltung"
metaDescription: "Lebenszyklus-Leitfaden für Anbieterbetrieb und Support: Bereitstellung in 4 Schritten für Produktiv-, Test- und Private-Mandanten, Erstanmeldung und initiales Admin-Passwort, Live-Updates für Portale und Verlängerungen in 30 Sekunden, schreibgeschützter Ablaufmodus, protokollierte Fehleranalyse und Papierkorb-Wiederherstellung."
minimumEdition: enterprise
---

Sobald App-Versionen und Portalpakete bereitstehen, steuern Betriebs- und Customer-Success-Teams unter **Tenants** den gesamten Kundenlebenszyklus – vom Onboarding über laufende Erweiterungen bis zu Fehleranalyse und Offboarding.

![Mandantenliste mit Trennung zwischen Live- und Test-Mandanten, Schnellfiltern für Private, Needs attention, Expiring in 30 days, Upgradable und Disabled sowie Benutzerkontingenten, lizenzierten Portalen, Versionen und Ablauf-Countdowns](https://static-docs.nocobase.com/v3/manual/platform/multi-tenant-list.webp)

## Neue Mandanten bereitstellen

Legen Sie zunächst unter **Accounts** mindestens ein Plattformkonto für den Mandanten-Administrator des Kunden an (**Plattformrolle leer lassen** – Plattformrollen steuern ausschließlich den Zugriff auf die Anbieterkonsole und werden für Mandanten-SSO nicht benötigt; reguläre Mitarbeitende des Kunden werden innerhalb der Mandanten-App verwaltet). Klicken Sie anschließend auf **New tenant** und durchlaufen Sie den vierschrittigen Assistenten:

1. **Basisdaten & Auslieferungsmodus**:
   - Zweck (**Live** / **Test**) und Betriebsmodell (**Platform-hosted** / **Private deployment**) wählen;
   - Anwendung und Version auswählen (Produktivmandanten akzeptieren nur Versionen im Status **Released**; Testmandanten dürfen **Testing**-Versionen nutzen; die Anwendung lässt sich nach der Anlage nicht mehr ändern);
   - Bei gehosteten Mandanten einen Deployment-Knoten wählen (intakte Knoten mit ausreichend freiem Arbeitsspeicher werden empfohlen; gestörte Knoten sind mit Begründung deaktiviert) und die **isolierte Datenbank** des Mandanten konfigurieren (SQLite eignet sich für Tests; in Produktion werden dedizierte PostgreSQL-, KingbaseES-, MySQL-, SQL-Server-, Oracle-, Dameng- und OceanBase-Instanzen unterstützt – legen Sie vorab pro Kunde eine leere Datenbank oder ein dediziertes Schema an und klicken Sie auf **Test connection**; teilen Sie niemals eine Datenbank oder ein Schema zwischen mehreren Mandanten).
2. **Portale & Lizenz**: Gebuchte Portale auswählen (oder eine **Common combination** anwenden), Obergrenzen für interne und externe Benutzer festlegen (das externe Kontingent erscheint, sobald externe Portale ausgewählt sind) und das Lizenz-Ablaufdatum angeben.
3. **Anmeldung & Mandanten-Administratoren**: **Platform sign-in (SSO)** aktiviert lassen und die Mandanten-Admin-Konten des Kunden auswählen (entfernen Sie sich selbst, sofern Sie die App dieses Kunden nicht aktiv verwalten).
4. **Prüfen & bereitstellen**: Gehostete Mandanten durchlaufen automatisch **Save tenant & entitlements → Deploy isolated instance → Configure SSO → Issue license & install portals → Set admin & verify** (auf einem lokalen Knoten typischerweise ~1 Minute):

![Abgeschlossene Mandantenbereitstellung mit allen 5 automatisierten Schritten samt Laufzeiten, Basisdaten, laufender Instanz und dedizierter PostgreSQL-Datenbank](https://static-docs.nocobase.com/v3/manual/platform/multi-tenant-create.webp)

- **Erstanmeldung & lokales Initialpasswort**: Sichern Sie nach Abschluss der Bereitstellung das **initiale Administratorpasswort** des Mandanten (**wird nur einmal angezeigt** und dient der Notfallwiederherstellung über `<tenant-url>/login?auth=local`, falls SSO nicht verfügbar ist; bei gehosteten Mandanten lässt es sich in den Mandantendetails neu setzen – ebenfalls mit einmaliger Anzeige). Meldet sich der Kundenadministrator erstmals über **Sign in with platform account** an, erhält er Mandanten-Admin-Rechte – kontrollieren Sie dies in der Spalte **Sub-app** unter **Tenant admins**.
- **Fehlgeschlagene Bereitstellung fortsetzen oder Knoten wechseln**: Schlägt ein Schritt fehl (etwa durch ein falsches Datenbankpasswort oder zu wenig Arbeitsspeicher auf dem Knoten), prüfen Sie **Deployment log** oder klicken Sie auf **Diagnose**, beheben Sie die Ursache und klicken Sie auf **Retry from failed step** (bereits erstellte Ressourcen werden ohne Duplikate wiederverwendet). Bei Speichermangel schaffen Sie entweder Platz und wiederholen den Schritt oder klicken bei einem noch nie gestarteten Mandanten auf **Switch node**.
- **Schutzmechanismen für Testmandanten**: Testmandanten fließen nicht in Produktivkennzahlen ein und unterstützen **Ausgabeschutz (Outbound Isolation)** – reale E-Mails, SMS, IM-Nachrichten und externe Webhooks werden blockiert – sowie **automatisches Löschen bei Ablauf**. Über **More › New test tenant** eines Produktivmandanten kann der Support zudem einen inhaltsleeren Testmandanten mit identischer Konfiguration starten, um Fehler nachzustellen, ohne Kundendaten zu kopieren.
- **Offline-Auslieferung bei Private Deployment**: Bei Auswahl von **Private deployment** entfällt das Hosting, und der Mandant wird als **Self-hosted** geführt. Laden Sie unter **Delivery & versions** die signierte **Offline-Lizenzdatei** sowie `nocobase-tenant.env` herunter, übergeben Sie beides zusammen mit dem App-Paket an den Kunden und wählen Sie **Record delivery**. Der Kunde legt `nocobase-tenant.env` neben `dist/`, startet die App und importiert die Lizenz unter **System settings › Version & license**; bei späteren Verlängerungen oder Zusatzmodulen genügt der Import einer neu ausgestellten Lizenzdatei.

## Lizenzupdates und Verlängerungen

Klicken Sie auf einen Mandanten, um die siebenteilige Detailansicht zu öffnen (**Overview, Tenant admins, License & portals, Sign-in, Instance & version / Delivery & versions, Backup & restore und Activity log**):

![Detailübersicht eines Mandanten mit Kundeninformationen, laufender App-Instanz sowie 30/90-Tage-Verläufen zu Datenbankgröße, Dateispeicher und aktiven Benutzern der letzten 7 Tage](https://static-docs.nocobase.com/v3/manual/platform/multi-tenant-detail.webp)

- **Live-Updates in 30 Sekunden (ohne Neustart)**: Das Hinzufügen oder Entfernen von Portalen, Anpassen von Benutzerkontingenten, Klicken auf **Renew** unter **License & portals** oder Aktualisieren der **Tenant admins** synchronisiert sich innerhalb von rund **30 Sekunden** automatisch mit gehosteten Mandanten (erkennbar am Vergleich zwischen Issued- und Applied-Revision; bei kurzzeitiger Offline-Phase laufen Instanzen bis zu 1 Stunde mit der letzten Lizenz weiter). Das Abwählen eines Portals entzieht lediglich den Zugriff – **es löscht niemals Geschäftsdaten des Kunden**.
- **Automatischer Schreibschutz bei Ablauf**: Läuft eine Lizenz ab, wechselt der Mandant bis zur Verlängerung in den **Schreibschutzmodus (Read-only)** – Daten bleiben lesbar, Schreibvorgänge pausieren. Nutzen Sie in der Liste den Filter **Expiring in 30 days**, um aktive Benutzer der letzten 7 Tage und bisherige Kontaktnotizen im Blick zu behalten.
- **Vertragsreferenz nachhalten**: Hinterlegen Sie bei Lizenzänderungen und Verlängerungen eine **Vertragsnummer** und Notiz, damit kaufmännische und Compliance-Prüfungen im **Activity log** lückenlos nachvollziehbar bleiben.
- **Nutzungs- und Aktivitätstrends**: Die Übersicht gehosteter Mandanten zeigt 30/90-Tage-Trends für Datenbankwachstum, Dateispeicher und aktive Benutzer der letzten 7 Tage (Remote-Knoten melden aktive Benutzer der letzten 7 Tage sowie direkt erreichbare PostgreSQL-/MySQL-Größen; lokale Dateien und SQLite auf Remote-Knoten werden noch nicht erfasst).

## Protokollierte Nur-Lese-Fehleranalyse

Meldet ein Kunde ein Problem, muss der Support niemals nach dem Admin-Passwort des Kunden fragen:

1. Klicken Sie oben rechts auf der Detailseite des Mandanten auf **Enter tenant to troubleshoot** und dokumentieren Sie Grund und Zeitfenster.
2. Betreten Sie den Mandanten im **Nur-Lese-Modus**, um Seiten und Daten zu prüfen; Eintrittszeit, ausführende Person und Austritt werden automatisch für das Audit protokolliert.
3. **Kundenseitige Zugriffsrichtlinie**: Jeder Kunde legt in seinen eigenen Mandanteneinstellungen fest, ob die Fehleranalyse durch den Anbieter **Disabled**, **Requires temporary approval** oder **Always allowed** ist (nicht verfügbar für Private- oder deaktivierte Mandanten).

## Deaktivieren, Wiederherstellen und Papierkorb

- **Knotenübergreifende Migration**: Um Kapazitäten auszugleichen, einen Server abzuschalten oder einen ausgefallenen Remote-Knoten aufzufangen, klicken Sie in den Details eines gehosteten Mandanten auf **Migrate to another node** (siehe [Deployment-Knoten › Mandanten zwischen Knoten migrieren](nodes.md#migrating-tenants-across-nodes)).
- **Mandanten deaktivieren**: Pausiert die Lizenz eines Kunden und stoppt dessen gehostete Instanz, um Arbeitsspeicher auf dem Knoten freizugeben – alle Daten bleiben erhalten und eine Reaktivierung ist jederzeit möglich.
- **Löschen & Papierkorb**: Nur deaktivierte Mandanten lassen sich löschen. Gelöschte Mandanten landen zunächst im **Trash** (oben rechts in der Liste) und können vor der endgültigen Bereinigung wiederhergestellt werden.

## Nächste Schritte

- Knotenkapazität, Wartungsfenster und Mandantenmigration verwalten: [Deployment-Knoten](nodes.md)
- Neue Versionen stapelweise ausrollen oder Offline-Upgrade-Pakete ausliefern: [Releases & Upgrades](releases.md)
- Mandantenbereiche und protokollierte schreibgeschützte Fehleranalyse an Teams delegieren: [Sicherheit & Berechtigungen](security-and-permissions.md)
