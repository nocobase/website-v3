---
title: "Sicherheit & Berechtigungen"
metaDescription: "Anmeldesicherheit der NocoBase Multi-Tenant-Plattform härten und Anbieterteams mit fünf vordefinierten Rollen, Mandantenbereichs-Isolation und 180-Tage-Audit-Logs steuern."
minimumEdition: enterprise
---

Systemadministratoren setzen konsolenweite Sicherheitsvorgaben unter **System settings › Login & security** durch und verwalten Rollen sowie Audit-Protokolle des Anbieterteams unter **Accounts**, **Roles & permissions** und **Logs**.

## Anmelde- und Sicherheitsrichtlinien

Öffnen Sie **System settings › Login & security**, um organisationsweite Sicherheitskontrollen für die Anbieterkonsole zu erzwingen (Änderungen greifen sofort ab den nächsten Anfragen):

![System settings › Login & security der Multi-Tenant-Plattform mit 2FA-Status, Passwortregeln und -ablauf, Kontosperre, Inaktivitäts-Timeout und IP-Allowlist](https://static-docs.nocobase.com/v3/manual/platform/multi-tenant-security.webp)

- **Zwei-Faktor-Authentifizierung (TOTP)**: Mitglieder aktivieren 2FA in ihren persönlichen Einstellungen; Administratoren können verlorene Geräte unter **Accounts** zurücksetzen.
- **Passwortregeln & Gültigkeitsdauer**: Fordern Sie Mindestlänge und Zeichenklassen (Großbuchstaben, Kleinbuchstaben, Ziffern, Sonderzeichen). Mit einer **Gültigkeitsdauer (Tage)** müssen Benutzer abgelaufene Passwörter aktualisieren, bevor sie weiterarbeiten können (`0` deaktiviert den Ablauf).
- **Kontosperre & Inaktivitäts-Timeout**: Sperrt ein Konto standardmäßig nach **5 aufeinanderfolgenden fehlgeschlagenen Anmeldungen** für **30 Minuten** (sowohl über Benutzername als auch E-Mail; Administratoren können vorzeitig entsperren). Ein **Inaktivitäts-Timeout (Stunden)** beendet ruhende Sitzungen über alle Browser-Tabs hinweg.
- **IP-Allowlist der Konsole**: Leer lassen, um alle Adressen zuzulassen, oder kommagetrennte IPv4-/IPv6-Adressen bzw. CIDR-Bereiche eintragen (nehmen Sie stets Ihre eigene aktuelle Adresse mit auf).

## Teamkonten und Rollen

Verwalten Sie Mitarbeitende des Anbieters unter **Accounts** (inklusive CSV-Massenimport und Ablaufdaten für temporäre Konten; das Deaktivieren ausscheidender Mitarbeitender entzieht sofort den Zugriff auf die Plattform und alle Mandanten; **lassen Sie Plattformrollen bei Mandanten-Admin-Konten von Kunden leer**) und weisen Sie Zuständigkeiten unter **Roles & permissions** zu.

Fünf vordefinierte Rollen decken typische Anbieterteams ab und lassen sich direkt zuweisen oder klonen:

| Vordefinierte Rolle | Typische Zuständigkeit | Kernbereich |
| --- | --- | --- |
| **Operations** | Customer Success / Sales Ops | Mandanten bereitstellen, Portale und Benutzerlimits anpassen, Lizenzen verlängern und Mandanten-Admins verwalten |
| **Release** | Produkt- / Release-Manager | App-Versionen hochladen und freigeben, Portalpakete pflegen sowie Mandanten-Upgrades und Rollbacks ausführen |
| **SRE / Ops** | Infrastruktur-Engineering | Deployment-Knoten, Alarme sowie Backups und Wiederherstellungen verwalten |
| **Support** | Kundensupport | Zugewiesene Mandanten prüfen und protokollierte Nur-Lese-Fehleranalysen starten |
| **Vendor support** | Temporärer externer Support | Zeitlich begrenzte Nur-Lese-Fehleranalyse (mit Kontoablaufdatum kombinieren) |

- **Operativer Mandantenbereich**: Über Menü- und Aktionsrechte hinaus legt jede Rolle fest, **auf welche Mandanten sie zugreifen darf** – **All tenants** (erforderlich zum Anlegen neuer Mandanten), **Specific applications** (nur eine Produktlinie) oder **Specific tenants** (nur die zugewiesenen Kunden eines Support-Mitarbeitenden). Über **Permissions by user** prüfen Sie die effektiv kombinierten Berechtigungen jedes Mitglieds.
- **180-Tage-Audit-Trail**: **Logs** bewahrt 180 Tage Anmelde- und Betriebsverlauf (Bereitstellungen, Verlängerungen, Lizenzänderungen, Upgrades und Fehleranalyse-Sitzungen) mit Filter- und Exportfunktion auf.

## Weiterführende Dokumentation

- Zurück zum Mandanten-Architekturüberblick und dem 7-Schritte-Leitfaden: [Multi-Tenant](overview.md)
- Protokollierte schreibgeschützte Fehleranalyse und Mandantenlebenszyklus verwalten: [Mandantenverwaltung](tenants.md)
- Backup-Zeitpläne, Wiederherstellungen und gruppierte Alarmregeln verwalten: [Backups & Alarme](backups-and-alerts.md)
