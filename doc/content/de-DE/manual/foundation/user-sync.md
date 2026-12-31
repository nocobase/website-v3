---
title: Benutzersynchronisierung
metaDescription: "Benutzer und Abteilungen aus LDAP / Active Directory synchronisieren: Quelle hinzufügen, gleichnamige Abteilungen und doppelte Benutzer prüfen, vor dem Schreiben eine Vorschau ansehen, den Verlauf einsehen sowie vorhandene Konten, Verzeichniswechsel und häufige Probleme behandeln."
---

Die **Benutzersynchronisierung** liest Benutzer und Abteilungen aus LDAP / Active Directory in Ihre Anwendung ein. So können Sie Konten und Abteilungen einrichten, bevor sich Mitarbeitende zum ersten Mal anmelden. Vor dem Schreiben prüfen Sie einzelne Einträge und sehen eine Vorschau; erst nach Ihrer Bestätigung werden Daten geändert. Jede Synchronisierung wird von einem Administrator manuell gestartet. Sie deaktiviert oder löscht keine Konten und löscht keine Abteilungen.

- **Admin-Bereich**: **System settings › User sync** (`/main/settings/user-sync/sources`)

![System settings › User sync: Typ, Verbindungsart, Umfang und letztes Ergebnis jeder Quelle (die Screenshots zeigen die chinesische Oberfläche)](/assets/manual/foundation/user-sync-sources-zh.webp)

## Bevor Sie beginnen

1. Registrieren Sie im Anwendungsverzeichnis das Plugin für die Benutzersynchronisierung und das LDAP-Plugin und starten Sie die Anwendung neu:

   ```bash
   pnpm nocobase plugin register user-sync auth-ldap
   ```

2. Halten Sie ein Dienstkonto bereit, das das Verzeichnis lesen darf. Es muss alle zu synchronisierenden Benutzer und Organisationseinheiten (OUs) samt ihren Attributen sehen können. Lesezugriff genügt.
3. Geben Sie der ausführenden Person die Berechtigung **Manage user sync** (unter [Rollen und Berechtigungen](roles-and-permissions.md)). Damit lassen sich Konten erstellen und verknüpfen und sämtliche Abteilungen ändern. Vergeben Sie sie daher nur an Administratoren, die die Organisationsdaten pflegen.

Für die Synchronisierung von Abteilungen ist außerdem das Abteilungs-Plugin nötig, das in der Standardvorlage enthalten ist. Ohne dieses Plugin können Sie nur Benutzer synchronisieren.

## Quelle hinzufügen

Verwalten Sie Quellen auf dieser Seite. Die Einstellungen liegen in der Datenbank. Ergänzen Sie Quellen, die bisher nur in `config.yml` standen. Bei vorhandenem Verlauf lassen Sie zuerst die ursprüngliche Quell-ID migrieren.

Eine Quelle entspricht einem Verzeichnis oder einem Teil davon. Klicken Sie im Tab **Sources** auf **Add source**, geben Sie einen Namen ein, wählen Sie den Quelltyp **LDAP / Active Directory** und anschließend die Verbindungsart:

| | Link existing authenticator (empfohlen) | Standalone |
| --- | --- | --- |
| Verbindungseinstellungen | Aus der LDAP-Anmeldemethode unter [Authentifizierung](authentication.md) | Direkt in der Quelle eingetragen |
| LDAP-Anmeldung nach der Synchronisierung | Möglich, das Konto ist bereits verknüpft | Nicht möglich, es werden nur Benutzer und Abteilungen synchronisiert |
| Name und E-Mail | Gemäß **Update the name at sign-in** und **Update the email at sign-in** der Anmeldemethode | Der Name wird aktualisiert, die E-Mail nicht |
| Berechtigungssätze neuer Konten | Gemäß den Einstellungen der Anmeldemethode | Nur die Standardberechtigungen des Systems |

Sobald Daten geschrieben wurden, lassen sich Verbindungsart, Anmeldemethode und Attribut der externen ID nicht mehr ändern.

Nach dem Löschen des Authentifikators stoppt die Synchronisierung. Erstellen Sie ihn mit demselben Namen, Typ und Attribut für die externe ID neu. Eine Änderung des Attributs erfordert nur bei verknüpften Konten eine Bestätigung.

### Vorhandene Anmeldemethode verknüpfen

1. Öffnen Sie **System settings › Authentication**, klicken Sie rechts oben in der Liste der Anmeldemethoden auf **+** und wählen Sie **LDAP / Active Directory**.
2. Tragen Sie Verzeichnistyp, Server, Suchbasis der Benutzer und Dienstkonto ein. Verwendet der Server ein internes Zertifikat, geben Sie auch das CA-Zertifikat an.
3. Klicken Sie auf **Test connection**. Wenn „The connection works.“ erscheint, klicken Sie auf **Add and turn on**.
4. Kehren Sie zum Formular der neuen Quelle zurück und wählen Sie diese Anmeldemethode. Basis-DN und Benutzerfilter werden daraus übernommen.

![Synchronisierungsquelle hinzufügen: Nach Auswahl von LDAP und einer vorhandenen Anmeldemethode sind Basis-DN und Benutzerfilter ausgefüllt](/assets/manual/foundation/user-sync-source-zh.webp)

Eine Anmeldemethode kann nur von einer Quelle verwendet werden. Auch wenn sie deaktiviert ist, kann die verknüpfte Quelle weiterhin synchronisieren.

### Eigenständige Verbindung

Geeignet für Verzeichnisse, die Sie nur synchronisieren möchten, ohne LDAP-Anmeldung. Tragen Sie Verzeichnistyp, Attribut der externen ID, Server und Dienstkonto ein und prüfen Sie die Angaben mit **Test connection**.

Die Serveradresse muss `ldaps://` verwenden oder `ldap://` mit StartTLS-Verschlüsselung. Wenn Sie die Adresse später ändern, müssen Sie das Passwort erneut eingeben.

### Umfang und Verknüpfung von Konten

| Einstellung | Wirkung |
| --- | --- |
| **Base DN** | Es werden nur Benutzer und Abteilungen unterhalb dieser Stelle gelesen. Die Stelle selbst wird keine Abteilung |
| **User filter** | Legt fest, welche Einträge als Benutzer gelten. Wenn Sie den Filter für Active Directory selbst schreiben, müssen Sie Computerkonten ausschließen |
| **Link users by username**, **Link users by email** | Verknüpft ein vorhandenes Konto automatisch, wenn Benutzername oder E-Mail und zusätzlich der Name übereinstimmen. Ist die Option aus, bestätigt ein Administrator jeden Fall einzeln |
| **Create accounts for new users** | Ist die Option aus, werden nur vorhandene Konten verknüpft und aktualisiert. Sie muss aktiv sein, wenn beide vorherigen Optionen aus sind |
| **Parent department** | Die Abteilung, unter der die Abteilungen der Quelle eingeordnet werden. Bleibt das Feld leer, kommen sie auf die oberste Ebene |
| **Create a department** | Beim Speichern wird die Abteilung unter der gewählten übergeordneten Abteilung erstellt. Bei gleichem Namen auf dieser Ebene wählen Sie einen anderen Namen. |

Bei mehreren Quellen empfiehlt es sich, für jede weitere Quelle schon vor der ersten Synchronisierung eine übergeordnete Abteilung festzulegen und **Create a department** zu aktivieren. Liegen zum Beispiel alle Abteilungen eines Werksverzeichnisses unter „Zentrale / Werk Suzhou“, kollidieren sie nicht mit gleichnamigen Abteilungen der Zentrale.

![Für das Werk Suzhou die übergeordnete Abteilung „总公司“ (Zentrale) wählen und darunter die Abteilung „苏州工厂“ (Werk Suzhou) erstellen](/assets/manual/foundation/user-sync-scope-zh.webp)

## Synchronisierung ausführen

Bei einer neuen Quelle klicken Sie auf **Save and start sync**. Bei einer vorhandenen Quelle wählen Sie im Menü am Zeilenende **Start sync**. Verlassen Sie die Seite, bevor Sie auf **Confirm and write** klicken, wird die Synchronisierung abgebrochen und es werden keine Daten geändert.

Quellen ohne Abteilungen haben keine Abteilungsprüfung, Quellen ohne Benutzer keine Benutzerprüfung. Gibt es in einem Schritt nichts zu prüfen, wird er übersprungen.

### Daten lesen

Das gesamte Verzeichnis wird seitenweise gelesen. Bricht die Verbindung ab, wird der Zugriff verweigert oder ist die Rückgabegrenze des Servers erreicht, stoppt die Synchronisierung und nennt den Grund. Es werden keine Daten geschrieben, und im Verlauf entsteht kein Eintrag.

### Abteilungen prüfen

Heißt eine Abteilung der Quelle genauso wie eine vorhandene Abteilung auf derselben Ebene, wählen Sie hier das Vorgehen:

![Abteilungen prüfen: Die vorhandene Abteilung „市场部“ (Marketing) wird in „市场部（原）“ (Marketing, alt) umbenannt, die Abteilung der Quelle wird synchronisiert](/assets/manual/foundation/user-sync-review-departments-zh.webp)

| Aktion | Ergebnis | Nächste Synchronisierung |
| --- | --- | --- |
| **Rename existing** | Die Abteilung der Quelle wird synchronisiert. Die vorhandene erhält einen neuen Namen und behält Mitglieder und Berechtigungen | Keine erneute Nachfrage |
| **Ignore this time** (Standard) | Diese Abteilung und alle darunter werden nicht synchronisiert. Ihre Benutzer werden synchronisiert, aber ohne diese Abteilung | Erneute Nachfrage |
| **Always ignore** | Wie oben | Keine erneute Nachfrage. In den Einstellungen der Quelle rückgängig zu machen |

Die beiden Abteilungen werden nie zusammengeführt. Eine von einer anderen Quelle synchronisierte Abteilung lässt sich nicht umbenennen. Um beide zu behalten, legen Sie für eine der Quellen eine übergeordnete Abteilung fest.

### Benutzer prüfen

Stimmt ein Benutzername oder eine E-Mail mit einem vorhandenen Konto überein, ohne dass sicher ist, dass es sich um dieselbe Person handelt, entscheidet ein Administrator:

![Benutzer prüfen: 张薇 und 张伟 haben denselben Benutzernamen, aber verschiedene Namen; der Administrator entscheidet über Verknüpfen, Erstellen oder Ignorieren](/assets/manual/foundation/user-sync-review-users-zh.webp)

- **Link to existing account**: Es ist dieselbe Person. Ab dann erfolgt die Zuordnung über die externe ID, auch wenn sich der Name ändert.
- **Create account**: Es sind zwei Personen. Ein bereits vergebener Benutzername bleibt leer, eine bereits vergebene E-Mail wird durch eine Platzhalteradresse ersetzt, die keine Nachrichten empfangen kann.
- **Ignore this time** (Standard): Diesmal wird nichts geschrieben, beim nächsten Mal wird erneut gefragt.
- **Always ignore**: Der Benutzer wird künftig immer übersprungen. In den Einstellungen der Quelle rückgängig zu machen.

**Link in bulk** gilt für alle aktuell gefilterten Benutzer mit übereinstimmender E-Mail, auch bei abweichendem Namen. Teilen sich mehrere Personen eine E-Mail-Adresse, prüfen Sie diese Benutzer zuerst einzeln.

Konten von Systemadministratoren, Dienstkonten und gelöschte Konten lassen sich nicht verknüpfen.

### Vorschau der Änderungen

Die Vorschau zeigt die Abteilungsstruktur nach der Synchronisierung und für jeden Benutzer, ob er erstellt, verknüpft, aktualisiert, ignoriert oder nur als Hinweis aufgeführt wird. Mit **Back** können Sie etwas anpassen. Ist alles richtig, klicken Sie auf **Confirm and write**.

![Vorschau der Änderungen: Abteilungen in der Struktur nach der Synchronisierung, neue und umbenannte sind markiert](/assets/manual/foundation/user-sync-preview-zh.webp)

Achten Sie bei der ersten Synchronisierung und nach einer Änderung von Dienstkonto, Basis-DN oder Filter besonders auf unerwartete Einträge „Not found in the source“.

### Abschluss

Während des Schreibens können Sie die Seite verlassen; der Vorgang läuft weiter. Die Abschlussseite fasst die Ergebnisse zusammen und nennt, was Ihre Aufmerksamkeit braucht:

![Synchronisierung abgeschlossen: 23 erstellt, 1 verknüpft, 1 ignoriert, mit Angabe des ignorierten Benutzers](/assets/manual/foundation/user-sync-done-zh.webp)

- **Error**: Nicht geschrieben. Beheben Sie das Problem wie beschrieben und synchronisieren Sie erneut. Bereits Geschriebenes wird nicht doppelt erstellt.
- **Ignore this time**: Die nächste Synchronisierung fragt erneut nach.
- **Reminder**: Quelle und Anwendung stimmen nicht überein. Beispielsweise ist ein Benutzer im Verzeichnis deaktiviert, kann sich hier aber noch anmelden, oder er wurde in der Quelle nicht gefunden („Not found in the source“). Die Synchronisierung ändert daran nichts. Ein Administrator entscheidet, ob das Konto oder die Abteilung deaktiviert, aktiviert oder gelöscht wird.

**Fertig, wenn**: Sie die Synchronisierung erneut starten und „Everything is up to date“ erscheint. Diesmal Ignoriertes wird erneut abgefragt, offene Hinweise werden weiterhin aufgeführt.

## Verlauf ansehen

Jede bestätigte Synchronisierung wird im Tab **History** gespeichert. Sie können nach Quelle und Ergebnis filtern. Ein Klick auf die Uhrzeit zeigt, wie viel gelesen wurde, wie sich die Abteilungen geändert haben und was mit jedem Benutzer geschehen ist.

![Details der Synchronisierung: Ergebnis, ausführende Person, Anzahl gelesener Einträge und Änderung jeder Abteilung](/assets/manual/foundation/user-sync-record-zh.webp)

| Ergebnis | Bedeutung |
| --- | --- |
| **Succeeded** | Keine Fehler. Ignorierte Einträge und Hinweise beeinflussen das Ergebnis nicht |
| **Partly succeeded** | Einige Einträge wurden nicht geschrieben, alle übrigen schon |
| **Failed** | Das Schreiben wurde unterbrochen, oder alle zu schreibenden Einträge sind fehlgeschlagen |

Wenn Sie eine Quelle löschen, bleiben die synchronisierten Benutzer und Abteilungen sowie der Verlauf erhalten.

## Wenn es bereits manuell angelegte Konten gibt

Enthält die Anwendung bereits manuell angelegte Konten, synchronisieren Sie zuerst und geben Sie die LDAP-Anmeldung erst danach frei. Andernfalls schlägt mit den Standardeinstellungen die Anmeldung bei Mitarbeitenden fehl, deren E-Mail mit einem vorhandenen Konto übereinstimmt. Wer eine andere E-Mail hat, erhält ein neues Konto, das später nicht automatisch mit dem ursprünglichen zusammengeführt wird.

### Zuerst synchronisieren

1. Fügen Sie unter **Authentication** die LDAP-Anmeldemethode hinzu. Sie ist sofort aktiv. Wählen Sie deshalb gleich danach in ihrem Menü **Turn off**.
2. Fügen Sie eine Quelle hinzu, die mit dieser Anmeldemethode verknüpft ist, und starten Sie die Synchronisierung.
3. Bestätigen Sie unter **Review users** die Konten mit abweichendem Namen einzeln. Hat ein ursprüngliches Konto keinen Benutzernamen und eine andere E-Mail als im Verzeichnis, ergänzen Sie zuerst den Benutzernamen. Sonst wird ein neues Konto erstellt.

### Danach die Anmeldung freigeben

1. Prüfen Sie in den Details der Synchronisierung, dass die ursprünglichen Konten als „Linked“ aufgeführt sind.
2. Gehen Sie zurück zu **Authentication** und aktivieren Sie die LDAP-Anmeldemethode.
3. Melden Sie sich mit einem verknüpften Mitarbeiterkonto an und prüfen Sie, dass Sie im ursprünglichen Konto landen.

## LDAP / Active Directory

Abteilungen entstehen aus den Organisationseinheiten (OUs) des Verzeichnisses. Die Hauptabteilung eines Benutzers ist die nächstgelegene übergeordnete OU. Container wie das in Active Directory vorhandene `Users` sind keine OUs und werden keine Abteilungen. Benutzer direkt darin haben daher keine Abteilung. Manuell hinzugefügte Abteilungen bleiben als zusätzliche Abteilungen erhalten.

### Mehrere Anmeldemethoden

Haben Zentrale und Werk jeweils ein eigenes Verzeichnis, fügen Sie für beide je eine Anmeldemethode und eine Quelle hinzu. Ist dieselbe Person mit einem Konto verknüpft, kann sie sich über beide Verzeichnisse anmelden. Name, E-Mail und Hauptabteilung aktualisiert die zuerst verknüpfte Quelle; Abteilungen der anderen Quelle gelten als zusätzliche Abteilungen. Synchronisieren Sie also zuerst das Verzeichnis, das maßgeblich sein soll.

Teile, die auf anderen Servern liegen, etwa untergeordnete Domänen von Active Directory, werden nicht automatisch gelesen. Die Vorschau nennt die nicht gelesenen Stellen, und bei dieser Synchronisierung wird niemand als „Not found in the source“ gemeldet. Wenn Sie diese Daten brauchen, fügen Sie für den betreffenden Server eine weitere Quelle hinzu. Untergeordnete Domänen und Verweise auf andere Server (Referrals) wurden noch nicht in einer echten Windows-AD-Umgebung getestet. Prüfen Sie bei der ersten Synchronisierung die Vorschau und die Anzahl der gelesenen Einträge sorgfältig.

### Berechtigungen des Dienstkontos

Ein Verzeichnis meldet in der Regel keinen Fehler, wenn das Dienstkonto etwas nicht sehen darf, sondern blendet es einfach aus. Die Synchronisierung wirkt dann normal, es fehlen aber Benutzer und Abteilungen. Früher bereits synchronisierte werden als „Not found in the source“ gemeldet.

Vergleichen Sie in diesem Fall zuerst **Read** in den Details der Synchronisierung mit der tatsächlichen Anzahl im Verzeichnis und prüfen Sie dann, ob das Dienstkonto die betreffenden OUs lesen darf. Deaktivieren Sie Konten und löschen Sie Abteilungen erst, wenn feststeht, dass die Personen ausgeschieden sind oder die Abteilungen nicht mehr bestehen.

### Namen aus mehreren Quellen

Ist der Name einer Person in zwei Verzeichnissen unterschiedlich, aktivieren Sie **Update the name at sign-in** nur in einer Anmeldemethode, und zwar in der, die mit der für den Namen maßgeblichen Quelle verknüpft ist. Ist die Option in beiden aktiv, übernimmt das Konto jeweils den Namen aus dem Verzeichnis, über das sich die Person anmeldet.

## Verzeichnis oder Attribut der externen ID ändern

Benutzer und Abteilungen werden an ihrer externen ID erkannt. Ändert sie sich, gilt dieselbe Person als neuer Benutzer. Ändern Sie deshalb keine Quelle direkt, die bereits synchronisiert wurde.

Hat sich nur die Adresse des Servers geändert und das Verzeichnis ist dasselbe, passen Sie einfach die Serveradresse an. Die Zuordnungen bleiben erhalten.

### Auf ein anderes Verzeichnis umstellen

1. Fügen Sie für das neue Verzeichnis eine Anmeldemethode und eine Quelle hinzu und wählen Sie **Save only**. Ersetzen Sie nicht die alte Adresse durch die des neuen Verzeichnisses.
2. Prüfen Sie die vorhandenen Konten und ergänzen Sie einen Benutzernamen, wo keiner vorhanden ist und zugleich eine Platzhalteradresse als E-Mail verwendet wird.
3. Löschen Sie die alte Quelle. Konten, Abteilungen und Verlauf bleiben erhalten. Solange die alte Quelle existiert, lassen sich ihre Abteilungen nicht umbenennen.
4. Synchronisieren Sie die neue Quelle. Benutzer mit gleichem Benutzernamen oder gleicher E-Mail und gleichem Namen werden automatisch mit ihrem ursprünglichen Konto verknüpft. Die übrigen bestätigen Sie unter **Review users**.
5. Die Abteilungen des neuen Verzeichnisses werden zusätzlich erstellt. Wählen Sie bei gleichen Namen **Rename existing**. Richten Sie Berechtigungen und Leitungen der neuen Abteilungen ein und löschen Sie danach die alten, beginnend mit der untersten Ebene.

Dieser Ablauf wurde noch nicht vollständig von Anfang bis Ende getestet. Spielen Sie ihn zuerst in einer Testumgebung durch und prüfen Sie, dass die Konten richtig zugeordnet werden, bevor Sie ihn produktiv anwenden.

### Attribut der externen ID ändern

Ändern Sie unter **Authentication** das Attribut der externen ID, nachdem bereits Daten geschrieben wurden, können sich verknüpfte Konten möglicherweise nicht mehr anmelden. Die verknüpfte Quelle zeigt außerdem „The external ID attribute was changed“ und kann nicht mehr synchronisieren.

- **Versehentlich geändert**: Stellen Sie den ursprünglichen Wert wieder her. Die Quelle funktioniert sofort wieder, und die bisherigen Zuordnungen bleiben gültig.
- **Änderung ist nötig**: Lassen Sie die ursprüngliche Anmeldemethode unverändert und fügen Sie eine neue mit dem neuen Attribut hinzu. Folgen Sie dann [Auf ein anderes Verzeichnis umstellen](#auf-ein-anderes-verzeichnis-umstellen): neue Quelle hinzufügen, alte löschen, synchronisieren. Können sich die Mitarbeitenden über die neue Anmeldemethode anmelden, deaktivieren Sie die ursprüngliche.

Eine Quelle, die noch keine Daten geschrieben hat, können Sie direkt ändern.

### Eine alte Synchronisierung ungültig machen

Ändern Sie Anmeldemethode, Verbindungsart oder Attribut der externen ID einer Quelle, während eine Synchronisierung bei der Prüfung oder Vorschau wartet, wird diese Synchronisierung ungültig. Stellen Sie danach jedoch den ursprünglichen Wert wieder her, kann sie unter Umständen doch fortgesetzt werden und die vor der Änderung gelesenen Daten schreiben.

Wenn Sie diese Synchronisierung nicht mehr möchten, klicken Sie auf **Cancel sync**. Ist sie bei einer anderen Person geöffnet, wählen Sie im Menü der Quelle erneut **Start sync**. Sobald die neue Synchronisierung läuft, meldet die alte, dass eine neue gestartet wurde und sie nicht mehr gültig ist. Sie kann dann nichts mehr schreiben.

## Umfang und Einschränkungen

- Eine Synchronisierung liest höchstens **10.000 Benutzer und 2.500 Abteilungen**. Teilen Sie größere Verzeichnisse mit unterschiedlichen Basis-DNs auf mehrere Quellen auf. Sind nur die Benutzer zu zahlreich, können Sie auch mit unterschiedlichen Benutzerfiltern aufteilen. Da eine Anmeldemethode nur von einer Quelle verwendet werden kann, braucht jede Quelle eine eigene Anmeldemethode oder die Verbindungsart Standalone.
- Eine Anwendung kann immer nur aus einer Quelle gleichzeitig schreiben.
- Während Abteilungen geschrieben werden, müssen andere beim Speichern von Abteilungen warten, und zwar umso länger, je mehr Daten es sind. Planen Sie die erste Synchronisierung und große Änderungen außerhalb der Stoßzeiten.
- Nicht unterstützt werden zeitgesteuerte Synchronisierungen, das Zusammenführen einer Abteilung der Quelle mit einer vorhandenen und das Rückgängigmachen einer geschriebenen Synchronisierung.
- Berechtigungssätze, die LDAP-Gruppen zugeordnet sind, werden nicht durch die Synchronisierung aktualisiert, sondern weiterhin bei der Anmeldung.
- Nur bei Active Directory lässt sich erkennen, ob ein Benutzer deaktiviert ist.

> [!NOTE] Erste Synchronisierung direkt nach einem Massenimport von Benutzern
> Wenn Sie unter PostgreSQL direkt nach einem Massenimport auf anderem Weg synchronisieren, sind die Statistiken der Datenbank möglicherweise noch nicht aktuell. Das Schreiben von Abteilungen dauert dann länger, und andere warten beim Speichern von Abteilungen länger oder werden gebeten, es später erneut zu versuchen. Warten Sie, bis die Statistiken automatisch aktualisiert sind, oder lassen Sie vor der Synchronisierung `ANALYZE` durch die Datenbankadministration ausführen.

## Häufige Probleme

| Symptom | Lösung |
| --- | --- |
| „No sync source available“ wird angezeigt | Registrieren Sie ein Plugin, das eine Quelle bereitstellt, etwa das LDAP-Plugin, und starten Sie die Anwendung neu |
| Rotes Ausrufezeichen vor dem Namen der Quelle, die Synchronisierung lässt sich nicht starten | Zeigen oder tippen Sie auf das Symbol, um den Grund zu sehen, etwa eine entfernte Anmeldemethode oder eine gelöschte übergeordnete Abteilung |
| „The base DN does not exist, another server holds it, or the service account cannot see it.“ | Prüfen Sie die Schreibweise des Basis-DN und die Berechtigungen des Dienstkontos |
| „The server limits how much it returns“ | Lassen Sie die Rückgabegrenze für das Dienstkonto durch die Verzeichnisadministration erhöhen oder verkleinern Sie den Umfang |
| Viele aktive Mitarbeitende erscheinen als „Not found in the source“ | Prüfen Sie zuerst die [Berechtigungen des Dienstkontos](#berechtigungen-des-dienstkontos), den Basis-DN und den Filter. Deaktivieren Sie die Konten nicht vorschnell |
| Eine andere Person „started a new sync“ | Eine Anwendung behält nur die neueste unbestätigte Synchronisierung. Sprechen Sie sich ab und starten Sie erneut |
| Manuell geänderte Abteilungen werden durch die Synchronisierung zurückgesetzt | Für Name und übergeordnete Abteilung synchronisierter Abteilungen und für die Hauptabteilung der Benutzer ist die Quelle maßgeblich. Ändern Sie sie im Verzeichnis. Um alles an eine andere Stelle zu verschieben, ändern Sie die übergeordnete Abteilung der Quelle |
| Ein neues Konto hat keinen Benutzernamen | Der Benutzername aus dem Verzeichnis ist vergeben oder entspricht nicht den Regeln, etwa wegen eines Bindestrichs. Ergänzen Sie ihn unter [Benutzer](users.md). Die Zuordnung bleibt davon unberührt |
| Das Speichern einer Abteilung dauert lange oder Sie sollen es später erneut versuchen | Warten Sie, bis der laufende Schreibvorgang beendet ist. Nach einem Massenimport von Benutzern siehe [Umfang und Einschränkungen](#umfang-und-einschränkungen) |

## Weiterführende Dokumentation

- Konten verwalten und ausgeschiedene Mitglieder deaktivieren: [Benutzer](users.md)
- Abteilungen, zusätzliche Zugehörigkeiten und Leitungen pflegen: [Organisation](organization.md)
- Anmeldemethoden verwalten: [Authentifizierung](authentication.md)
- HR- und andere Systeme anbinden: [Quelle für die Benutzersynchronisierung entwickeln](../../develop/plugins/extensions/user-sync-source.md)
