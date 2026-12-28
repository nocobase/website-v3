---
title: NocoBase 2 und NocoBase 3
deprecated: true
---

## Produkte und Entwicklungsansätze

NocoBase 2 verwaltet No-Code-Seiten, Collection-Definitionen, Berechtigungen und Workflows hauptsächlich über die Plattformkonfiguration. Eine NocoBase-3-Core-Anwendung pflegt Seiten, APIs, Geschäftslogik und Datenbankmigrationen als Anwendungsquellcode. Core stellt Laufzeit, Basisbibliotheken und Plugins als npm-Pakete bereit, während Skills Agenten bei deren Verwendung anleiten.

Sowohl Agenten als auch Entwickler können den Anwendungscode pflegen. Codeänderungen durchlaufen Branches, Reviews, Tests und Deployments. Laufende Verwaltungsdaten wie Benutzer und Rollenzuweisungen können weiterhin in der Datenbank gespeichert und über die in der Anwendung eingebundenen Seiten gepflegt werden; dafür sind nicht immer Codeänderungen erforderlich. Die Abgrenzung zwischen Basisfunktionen und Fachlogik finden Sie unter [Was Core bietet](core-capabilities.md).

## AI Portal und Core-Anwendungen

[AI Portal](https://nocode.docs.nocobase.com/ai-builder/ai-portal/) erstellt individuelle Oberflächen auf Basis der Daten, Authentifizierung, Berechtigungen und APIs der No-Code-Plattform. Das Portal-Projekt selbst besteht im Wesentlichen aus Client-Code. Sein begleitender Agent kann zudem Plattform-Tools nutzen, um Collections anzulegen und Berechtigungen zu konfigurieren.

Eine V3-Core-Anwendung verwaltet Client, Server-APIs, Geschäftsservices und Datenbankmigrationen im eigenen Repository und nutzt dabei die Basisfunktionen von Core wieder. Der Unterschied liegt in der Anwendungsstruktur und der Pflege des Backends, nicht allein darin, ob KI Code schreibt. V3 übernimmt nicht die No-Code-Seiten- und Datenmodellierungsoberflächen aus V2. Informationen zu Schemaänderungen finden Sie unter [Tabellen und Dateninitialisierung](../../core/developing-apps/data-models-and-migrations.md).

## Funktionszuordnung

| NocoBase 2 | NocoBase 3 | Hinweise |
| --- | --- | --- |
| Benutzer, Rollen und Berechtigungen | Plugins für Authentifizierung, Benutzer und Autorisierung sowie drei Plugins für Standard-Datenbereiche, Freigaberegeln und Einschränkungsregeln | Die Standardvorlage registriert die relevanten Plugins; binden Sie Verwaltungsseiten nach Bedarf ein und definieren Sie Geschäftsoperationen sowie Datenbereiche |
| Datenquellen und Collections | Datenbank-Basisbibliothek und Migrationen; eine externe Datenbank wird als zweite Verbindung angebunden | Unterstützt SQLite, PostgreSQL, MySQL, SQL Server und Oracle; Dameng, KingbaseES und OceanBase sind in den kommerziellen Editionen enthalten |
| Dateiverwaltung | Datei-Plugin und Speicher-Basisbibliothek | Lokaler Speicher, S3-kompatibler Speicher und Alibaba Cloud OSS |
| Workflows | Datensatz-Lebenszyklus (Basisbibliothek) und Plugin für geplante Aufgaben | Die Prozessstruktur wird in Code geschrieben, ohne Drag-and-Drop-Designer |
| Freigaben | Freigabe-Plugin <span class="tag pro">Kommerziell</span> | Mehrstufig, Freigabe durch alle, Freigabe durch beliebige Person, Freigebende hinzufügen, Weiterleiten und Zurückweisen |
| Benachrichtigungen und In-App-Nachrichten | Plugins für Benachrichtigungen, In-App-Nachrichten und Benachrichtigungskanäle | In-App-Nachrichten; E-Mail (SMTP, Resend); Feishu- und DingTalk-Gruppenbots |
| E-Mail-Verwaltung | Mail-Plugin | Persönliche Postfächer verknüpfen sowie E-Mails senden, empfangen und synchronisieren |
| KI-Mitarbeiter und KI-Wissensdatenbank | Agents-Plugin und Wissensdatenbank-Plugin | Die Abhängigkeiten sind in der Standardvorlage enthalten; registrieren Sie Plugins, binden Sie Oberflächen ein und konfigurieren Sie Modelle oder Wissensquellen bei Bedarf |
| Lokalisierung und Themes | Lokalisierungs-Plugin; Themes sind Teil der Vorlage | |
| API-Schlüssel | API-Schlüssel-Plugin | In der Standardvorlage aktiviert |
| Vorlagendruck | Skill-Paket für Vorlagendruck | Nur Anleitung für Agenten. Der Agent setzt die Funktion in der Anwendung um |
| Diagramme, Import und Export sowie weitere Blöcke | Durch Agenten in der Anwendung umgesetzt | Die UI-Bibliothek stellt Komponenten wie Datentabellen und Dashboards bereit |
| Audit-Logs | Noch nicht verfügbar | Der Eintrag für Audit unter **App foundation** zeigt an, dass noch kein Provider erkannt wurde |
| LDAP, SAML, DingTalk, WeCom, Feishu, Slack und weitere Anmeldemethoden | Authentifizierungs-Plugin | Better Auth für den jeweiligen Provider und das Protokoll erweitern, inklusive Konfiguration oder Entwicklung sowie Prüfung von Kontenzuordnung und Callbacks; nicht jede Methode ist sofort einsatzbereit |

Siehe [Plugins verwalten](../../core/developing-apps/manage-plugins.md), um die von einer Anwendung genutzten Plugins zu prüfen, zu registrieren, zu aktualisieren oder zu entfernen.

## Erhält NocoBase 2 weiterhin Updates?

Ja. NocoBase 2 und NocoBase 3 werden parallel weiterentwickelt. Die Einführung von V3 verpflichtet nicht zum Umstieg bestehender V2-Anwendungen. Weitere Details zu dieser Richtlinie finden Sie in den [offiziellen Partnerinformationen](https://www.nocobase.com/partner/) sowie Funktionen, Verbesserungen und Fehlerbehebungen in der [Release-Chronik von NocoBase 2](https://nocode.nocobase.com/en/blog/timeline). Da sich Architekturen und Entwicklungsansätze unterscheiden, bedeutet die parallele Pflege nicht, dass jede Funktion in beiden Versionen erscheint.

## Erfordert NocoBase 3 eine Installation von NocoBase 2?

Nein. Eine V3-Core-Anwendung besitzt eine eigene Laufzeit, Datenbank und Basisfunktionen. Sie lässt sich vollständig unabhängig entwickeln, deployen und betreiben, ohne V2 zu installieren.

Wenn bereits ein V2-System im Einsatz ist, können Sie es über APIs oder andere geeignete Schnittstellen mit der neuen Anwendung integrieren. Dabei handelt es sich um eine optionale Integration und nicht um eine Laufzeitabhängigkeit von V3. Definieren Sie Identitäts-, Daten- und Berechtigungsgrenzen wie unter [Integration bestehender Systeme](existing-systems.md) beschrieben.

## Bestehende Anwendungen migrieren

Die Anwendungsstrukturen unterscheiden sich. Ein bloßes Ändern der Versionsnummer oder des Images kann eine V2-Anwendung nicht direkt auf eine V3-Core-Anwendung aktualisieren. Eine Migration bedeutet in der Regel, Seiten, APIs, Datenstrukturen und Berechtigungen für die ursprünglichen Geschäftsanforderungen neu aufzubauen und anschließend die Geschäftsdaten zu importieren.

Erfassen Sie vor der Migration alle Tabellen und Relationen, Rollen und Datenbereiche, Workflows, Anhänge sowie externen Integrationen. Überprüfen Sie im Anschluss die Datenzuordnungen und die tatsächlichen Geschäftsabläufe. Gehen Sie nicht davon aus, dass No-Code-Konfigurationen, Plugin-Einstellungen oder Konfigurationen von KI-Mitarbeitern direkt wiederverwendet werden können. Siehe [Business-KI hinzufügen](business-ai.md) für die KI-Integration sowie [Backup, Wiederherstellung und Migration](backup-and-migration.md) für den Datenumzug.

Der [Core-Upgrade-Leitfaden](../../core/developing-apps/upgrade-nocobase-core.md) aktualisiert Framework-Abhängigkeiten und Vorlagen innerhalb von V3-Anwendungen. Er ist kein automatisches Werkzeug für eine Migration von V2 auf V3.
