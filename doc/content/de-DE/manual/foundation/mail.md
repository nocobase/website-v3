---
title: E-Mail
metaDescription: "Verbinden Sie Gmail, Microsoft 365 oder beliebige IMAP/SMTP-Postfächer in NocoBase – mit zeitgesteuertem und separatem Versand, Aufgaben-Markierungen, privaten Notizen und Labels, Signaturen und Datensatzvorlagen, Team mailboxes sowie von Agenten entworfenen Antworten."
---

Mit **E-Mail (Mail)** verbinden Teammitglieder **Gmail / Google Workspace**, **Microsoft 365** oder beliebige **IMAP-/SMTP**-Postfächer direkt in der Anwendung, verwalten mehrere Konten in einem Arbeitsbereich und blenden Kundenkorrespondenz unmittelbar neben Aufträgen und Kunden ein. Berechtigte Führungskräfte können zudem in **Team mailboxes** teamweit schreibgeschützt auf die Kundenhistorie zugreifen. Einweg-Systemmeldungen (Einladungen, Passwort-Resets, geschäftliche Warnungen) werden getrennt davon über [Benachrichtigungen](notifications.md) abgewickelt.

- **Persönlicher Arbeitsbereich**: **Mailboxes** (`/main/mailboxes`)
- **Team-Postfächer**: **Team mailboxes** (`/main/mailboxes/team`)
- **Kontoeinstellungen**: **Mail settings** (`/main/mailboxes/accounts`)
- **Administration**: **System settings › Mailboxes** (`/main/settings/mail`)

## Kernfunktionen

| Funktion | Leistungsumfang |
| --- | --- |
| **Mehrere Anbieter & Konten** | Bindet **Gmail / Google Workspace**, **Microsoft 365** oder beliebige **IMAP-/SMTP**-Server an; verknüpft mehrere Postfächer pro Benutzer und erlaubt das Wechseln von Absenderkonten oder Aliasen in einem Posteingang |
| **Fortsetzbare Synchronisation & Echtzeit-Push** | Synchronisations-Checkpoints werden seitenweise gespeichert, sodass Neustarts sauber ohne Duplikate oder Lücken fortsetzen; Gmail und Microsoft 365 unterstützen Webhook-Push für sofortige Zustellung |
| **Zeitgesteuerter, separater & idempotenter Versand** | Plant den serverseitigen Versand (vor Auslieferung stornierbar), sendet über **Send separately** an bis zu `100` Empfänger ohne gegenseitige Sichtbarkeit und schützt jeden Versand per Idempotenz-Schlüssel vor Doppelversand bei Wiederholungen |
| **Signaturen & Datensatzvorlagen** | Speichert wiederverwendbare Signaturen und Vorlagen mit Feldplatzhaltern (z. B. `{{record.customer.name}}`), direkt startbar aus Kunden- oder Auftragsseiten |
| **Aufgaben-Markierungen, private Notizen & Labels** | Markiert Nachfassaktionen als **to-dos**, ergänzt **private Notizen** und organisiert Nachrichten mit Farblabels – rein lokal gespeichert, nie zum Mailserver synchronisiert und nicht in Team mailboxes sichtbar |
| **Verknüpfte Datensätze & `@domain`-Filter** | Filtert exakt nach E-Mail-Adressen oder `@domain`, um jeden Kunden-Thread direkt auf Kunden- und Auftragsdetailseiten einzublenden |
| **Team-Postfächer & Agenten-Entwürfe** | Ermöglicht Führungskräften schreibgeschützten Einblick in Team-Kundenkorrespondenz (bleibt auch bei Mitarbeiter-Austritten erhalten) und lässt [Geschäfts-Agenten](business-agents.md) Antworten aus Auftrags- und Lagerkontext entwerfen, die der zuständige Mitarbeiter prüft und versendet |

## Persönlicher Arbeitsbereich

Sobald ein Administrator einen E-Mail-Anbieter eingerichtet und ein Mitglied unter **Mail settings** ein Konto verbunden hat, erfolgt die tägliche E-Mail-Arbeit in einem einheitlichen Arbeitsbereich:

![E-Mail-Arbeitsbereich: 1 Verfassen und Kontowechsel, 2 Einstieg zu Team-Postfächern und Einstellungen, 3 Suche und @domain-Filter, 4 Thread-Ansicht und Schnellantwort](https://static-docs.nocobase.com/v3/manual/foundation/mail-workspace-v2.webp)

1. **Verfassen & Kontowechsel**: Bündelt Posteingänge und Ordner aller verbundenen Konten; wechselt Absenderkonten oder Aliase, speichert lokale Entwürfe automatisch, wendet Signaturen und Vorlagen an und startet **Scheduled send** oder **Send separately**.
2. **Einstieg zu Team-Postfächern & Einstellungen**: Wechselt je nach Berechtigung zu **Team mailboxes**, **Mail settings** (Konten, Signaturen, Vorlagen, Labels, Aktivität) und **Mail management**, ohne einen offenen Entwurf zu verlieren.
3. **Suche & `@domain`-Filter**: Filtert nach exakter E-Mail-Adresse oder `@domain` (z. B. `@acme-corp.example`), um alle synchronisierten Threads mit einem Kunden ohne Fehltreffer aus bloßen Erwähnungen im Nachrichtentext aufzulisten.
4. **Thread-Ansicht & private Nachbearbeitung**: Liest mehrteilige Konversationen, antwortet oder leitet weiter, markiert Nachfassaktionen als **to-dos**, ergänzt **private Notizen** oder vergibt Farblabels. (Die IMAP-Hintergrundsynchronisation lädt Nachrichtentexte bis `2 MiB` vor und größere Nachrichten bei Bedarf bis `16 MiB` nach; IMAP unterstützt weder entfernte Entwurfssynchronisation noch ordnerübergreifendes Verschieben.)

## Team-Postfächer und Datenschutzgrenzen

**Team mailboxes** (`/main/mailboxes/team`) fasst synchronisierte Nachrichten über Teammitglieder hinweg zusammen – einschließlich deaktivierter (noch nicht entfernter) Konten für eine reibungslose Übergabe:

- **Standardmäßig schreibgeschützt**: Das Öffnen eines Threads markiert ihn beim Eigentümer nicht als gelesen und bietet weder Antworten noch Weiterleiten; filtern Sie nach Mitglied, Konto, Adresse oder `@domain` und laden Sie Anhänge herunter.
- **Privates bleibt privat**: Persönliche Notizen, To-dos, lokale Labels und nicht synchronisierte Ordner erscheinen niemals in Team mailboxes.
- **Berechtigte Sammelbearbeitung**: Schreibgeschützter Zugriff (`mail.team` View) lässt sich auch Geschäfts-Agenten gewähren, um Kundenhistorien zusammenzufassen. Sammelaktionen zum Als-gelesen-Markieren, Markieren mit Stern und Archivieren erscheinen nur bei erteiltem Recht `mail.team` **Process**.

## Konten verbinden und persönliche Einstellungen

Unter **Mail settings** (`/main/mailboxes/accounts`) verwalten Mitglieder eigene Konten, Signaturen, Vorlagen, Labels sowie Versand- und Synchronisationsaktivitäten:

- **Konto verbinden**: Wählen Sie einen aktivierten Anbieter, legen Sie das erforderliche Startdatum für die Erstsynchronisation fest, schließen Sie OAuth ab oder geben Sie IMAP-/SMTP-Zugangsdaten ein und wählen Sie **All folders** oder **Selected folders**.
- **Deaktivieren vs. Entfernen**: **Disable** pausiert die Synchronisation und blendet das Postfach im persönlichen Arbeitsbereich aus, während die synchronisierte Historie in Team mailboxes erhalten bleibt. **Remove** löscht lokale Kopien und Zugangsdaten aus der App, ohne Nachrichten auf dem Mailserver anzutasten.
- **Fehleranalyse in der Aktivität**: Prüfen Sie Einzel-, zeitgesteuerte und separate Versandläufe unter **Activity**, wiederholen Sie fehlgeschlagene Sendevorgänge oder stornieren Sie eingereihte Sendungen. Bei dem Status **unknown** prüfen Sie vor einem erneuten Versand zuerst den Gesendet-Ordner des Quellpostfachs.

## Anbieter und Administrationseinstellungen

Administratoren richten unter **System settings › Mailboxes** (`/main/settings/mail`) E-Mail-Anbieter, globale Synchronisationsparameter sowie systemweite Konto-, Synchronisations- und Versandprotokolle ein. **Administrationsansichten zeigen ausschließlich Verbindungsstatus und Metadaten – niemals Betreffzeilen, Nachrichtentexte oder unverschlüsselte Zugangsdaten.**

![System settings › Mailboxes mit konfigurierten Anbietern, Status und Anzahl verbundener Konten](https://static-docs.nocobase.com/v3/manual/foundation/mail-settings-v2.webp)

- **E-Mail-Anbieter**: Fügen Sie **Gmail / Google Workspace** (OAuth + optionales Pub/Sub-Push), **Microsoft 365** (Entra OAuth + Tenant) oder **IMAP / SMTP** (TLS-Prüfung und Kopie im Gesendet-Ordner) hinzu. Zugangsdaten werden mit `secrets.keys` verschlüsselt oder in `config.yml` deklariert.
- **Laufzeitkonfiguration**: Passen Sie das automatische Synchronisationsintervall (Standard `5` Min.), die Stapelgröße (Standard `100`), die Protokollaufbewahrung (Standard `90` Tage) sowie **Real-time mail push** (erfordert öffentlichen HTTPS-Webhook und Secret für Gmail / Microsoft 365) an. Multi-Instanz-[Cluster-Deployments](../operations/cluster/overview.md) sollten eine gemeinsame Redis-Warteschlange (`MAIL_JOBS`) nutzen.
- **Berechtigungstrennung**: [Rollen und Berechtigungen](roles-and-permissions.md) trennt `mail.workspace` (Nutzung / Versand), `mail.team` (Ansicht / Bearbeitung), `mail.admin` (Ansicht / Job-Verwaltung) und `mail.settings` (Anbieter und Laufzeitkonfiguration bearbeiten – sensibel). Operativer Admin-Zugriff ist strikt vom Lesen fremder E-Mail-Inhalte getrennt.

## E-Mail per Coding-Agent in Geschäftsseiten einbetten

```prompt
Füge auf den Detailseiten für Kunden und Aufträge einen Abschnitt „Kunden-E-Mails“ hinzu, der die synchronisierten Threads des angemeldeten Mitarbeiters passend zur Unternehmensdomain des Kunden anzeigt – samt einer Schaltfläche zum Verfassen mit einer Vorlage, die bereits mit Auftrags- und Kundenfeldern vorausgefüllt ist. Postfächer anderer Kollegen müssen privat bleiben.
```

## Weiterführende Dokumentation

- Systemeinladungen, Passwort-Resets und Ereigniswarnungen: [Benachrichtigungen](notifications.md)
- Persönliche, Team- und Admin-E-Mail-Berechtigungen vergeben: [Rollen und Berechtigungen](roles-and-permissions.md)
- Multi-Instanz-Warteschlangen und gesperrte Konfiguration: [Konfiguration](../operations/configuration.md) · [Cluster-Deployment](../operations/cluster/overview.md)
- Entwicklerreferenz: [Entwickeln › Service-Tokens](../../develop/reference/service-tokens.md)
