---
title: "Intune und Jamf verbinden"
description: "Verbinden Sie Microsoft Intune und Jamf Pro mit NocoITAM, um die Geräteliste jede Nacht zu synchronisieren, per Seriennummer mit dem Inventar abzugleichen und Abweichungen in der MDM-Prüfung zu bearbeiten."
---

NocoITAM lässt sich mit Plattformen für das Geräte-Management (MDM) verbinden: Microsoft Intune und Jamf Pro. Nach der Verbindung liest NocoITAM jede Nacht die Geräteliste der jeweiligen Plattform ein, verknüpft jedes Gerät anhand seiner Seriennummer mit dem Inventar und listet alle Abweichungen zwischen beiden Seiten auf. Die Synchronisierung erfolgt rein lesend: Sie verändert weder das Inventar noch das MDM.

## Plattform verbinden

Öffnen Sie **System settings › Business settings › MDM** und klicken Sie unter **MDM sync** neben der gewünschten Plattform auf **Connect**.

| Plattform | Vorbereitung auf der Plattform | Eingabefelder |
| --- | --- | --- |
| Intune | Registrieren Sie eine Anwendung in Entra ID, erteilen Sie ihr die Microsoft-Graph-Anwendungsberechtigung `DeviceManagementManagedDevices.Read.All` mit Administratorzustimmung und erstellen Sie anschließend einen geheimen Clientschlüssel | **Directory (tenant) ID**, **Client ID**, **Client secret** |
| Jamf Pro | Legen Sie in Jamf Pro unter „Settings › System › API roles and clients“ eine Rolle an, die ausschließlich die Berechtigungen „Read Computers“ und „Read Mobile Devices“ enthält, und erstellen Sie damit einen API-Client (erfordert Jamf Pro 10.49 oder neuer) | **Jamf Pro address**, **Client ID**, **Client secret** |

**Test connection** meldet sich an und liest die erste Seite der Geräte ein, ohne etwas zu speichern; bei Erfolg wird angezeigt, wie viele Geräte gelesen wurden. Sobald alle Angaben stimmen, klicken Sie auf **Save**.

- Der geheime Clientschlüssel wird verschlüsselt gespeichert und danach nicht mehr angezeigt. Wenn Sie die Verbindung später bearbeiten, lassen Sie das Feld leer, um den gespeicherten Schlüssel beizubehalten. Für die Verschlüsselung muss `secrets.keys` in der `config.yml` des Servers gesetzt sein; andernfalls kann die Seite keine geheimen Schlüssel speichern.
- Eine Verbindung kann auch unter `deviceSync.intune` und `deviceSync.jamf` in `config.yml` konfiguriert oder über die Umgebungsvariablen `INTUNE_TENANT_ID`, `INTUNE_CLIENT_ID`, `INTUNE_CLIENT_SECRET`, `JAMF_URL`, `JAMF_CLIENT_ID` und `JAMF_CLIENT_SECRET` bereitgestellt werden. In diesem Fall hat die Konfigurationsdatei Vorrang, und die Seite ist schreibgeschützt.
- **Disconnect** löscht die gespeicherte Verbindung samt geheimem Schlüssel. Bereits synchronisierte Gerätedatensätze bleiben erhalten, die Plattform wird jedoch nicht mehr synchronisiert.

Zum Anzeigen des Synchronisierungsstatus und zum Klicken auf **Sync now** ist die Berechtigung für die Geschäftseinstellungen erforderlich, die sowohl **IT Asset Manager** als auch **IT Support** standardmäßig besitzen.

> [!NOTE]
> Die Intune-Anbindung wurde gegen einen produktiven Mandanten verifiziert. Die Jamf-Pro-Anbindung basiert auf der veröffentlichten Jamf-API und wurde bisher noch nicht in einer realen Umgebung getestet.

Wenn [Demodaten](demo-data.md) geladen wurden und keine echte Plattform verbunden ist, erscheinen Intune und Jamf als **Demo data**-Verbindungen: **Sync now** spielt die Demo-Datensätze erneut ein, ohne eine reale Plattform zu kontaktieren. Klicken Sie auf **Connect**, um die Demo-Verbindung durch eine echte Verbindung zu ersetzen.

## Synchronisierung und Abgleich

Die Synchronisierung läuft automatisch täglich um 01:30 Uhr; zusätzlich können Sie auf der MDM-Einstellungsseite jederzeit auf **Sync now** klicken. Die einzelnen Läufe erscheinen auch unter **Device sync** in **System settings › Schedules**. **Latest sync** zeigt das Ergebnis sowie die Kennzahlen: wie viele Geräte gelesen, hinzugefügt und verknüpft wurden und wie viele als **No longer reported** gelten.

| Ergebnis | Bedeutung |
| --- | --- |
| **Succeeded** | Alle Geräte wurden vollständig eingelesen |
| **Stopped part way** | Während des Laufs ist ein Fehler aufgetreten; diesmal wird kein Gerät als nicht mehr gemeldet gewertet, damit ein einzelner Netzwerkfehler nicht alle Geräte „verschwinden“ lässt |
| **Failed** | Beispielsweise wurde die Anmeldung abgelehnt (prüfen Sie Adresse, Mandanten-ID, Client-ID und geheimen Schlüssel), es fehlt eine Berechtigung oder die Plattform war nicht erreichbar (der nächste Versuch erfolgt in der kommenden Nacht) |

Abgleichregeln:

- **Per Seriennummer**: Groß- und Kleinschreibung sowie führende oder nachfolgende Leerzeichen werden ignoriert; Platzhalter-Seriennummern wie „To be filled by O.E.M.“ oder reine Nullfolgen werden nicht abgeglichen. Ein Abgleich über Gerätenamen oder MAC-Adressen findet nicht statt.
- Trägt genau ein Gerät im Inventar diese Seriennummer, erfolgt die Verknüpfung automatisch. Tragen mehrere Geräte dieselbe Seriennummer, wird der Eintrag mit **Serial on several devices** markiert, damit eine Person die richtige Zuordnung wählt.
- Einmal verknüpft, folgt die Zuordnung der Geräte-ID auf der MDM-Plattform – sie bleibt also selbst dann bestehen, wenn sich die Seriennummer später ändert. Manuell hergestellte Verknüpfungen sowie Geräte, bei denen Sie **Unlink** gewählt haben, bleiben bei späteren Synchronisierungen erhalten.
- Der primäre Benutzer im MDM wird anhand der E-Mail-Adresse mit einer Person im Inventar abgeglichen – jedoch nur, wenn genau eine Person diese E-Mail-Adresse besitzt.
- Geräte, die das MDM als privat (Bring Your Own Device) kennzeichnet, bleiben von allen Prüfungen ausgeschlossen, solange **Ignore personal devices** aktiviert ist.

Sobald eine Plattform verbunden ist, erscheinen MDM-Informationen an folgenden Stellen:

- Der Bereich **Management platform** auf der **Geräteseite**: Modell, Betriebssystem, primärer Benutzer, Compliance, Verschlüsselung und Zeitpunkt der letzten Synchronisierung laut Plattform sowie ein Link, der das Gerät direkt in der Intune- oder Jamf-Konsole öffnet. Abweichungen werden hier hervorgehoben – zusammen mit Schaltflächen, um Übergabe, Zuweisung und weitere Aktionen direkt zu starten.
- Die **Geräteliste**: die Spalte **Last sync**, der Filter **Sync status** (**On a platform**, **Unmanaged**, **Silent**) sowie oben in der Liste die Schaltfläche **MDM review** samt Zähler.
- **Ausscheidende Mitarbeitende**: Geräte, die weiterhin online sind und eine ausscheidende Person als primären Benutzer führen, erscheinen ganz oben im Tab **In their name** und werden zusätzlich auf der Karte der Person in der **Workbench** markiert. Siehe [Personen](people.md).

<span id="mdm-review"></span>
## MDM-Prüfung

Die Seite **MDM review** listet alle Stellen auf, an denen Inventar und MDM voneinander abweichen. Sie öffnen sie über **Assets › Devices › MDM review** im Menü oder über **View details** in der Spalte für die MDM-Prüfung in der **Workbench**. Für die Ansicht ist die Berechtigung zum Anzeigen von Geräten erforderlich.

| Tab | Was hier gelistet wird | Wie Sie vorgehen |
| --- | --- | --- |
| **Mismatched** | Geräte, die auf beiden Seiten vorhanden sind, aber voneinander abweichen: **Silent** (ein genutztes Gerät hat sich zu lange nicht mehr synchronisiert), **Other user** (der primäre MDM-Benutzer stimmt nicht mit dem Nutzer im Inventar überein), **Status differs** (im Inventar nicht im Einsatz, aber im MDM kürzlich online) | Starten Sie am Gerät die Übergabe, Zuweisung, Rückführung in **In stock** oder die Verlustmeldung – oder wählen Sie im Menü ⋮ die Option **Ignore**, um den Stand im Inventar beizubehalten |
| **Only in MDM** | Geräte im MDM, die nicht im Inventar stehen | **Register**, **Link to a device** oder **Keep off the register** |
| **Only on the register** | Genutzte Geräte im Inventar aus einer verwalteten Kategorie, die kein MDM meldet | Im MDM registrieren oder als **Not to be managed** mit Begründung markieren |

- **Register** öffnet das Formular für ein neues Gerät mit bereits aus dem MDM übernommenem Modell, Lagerort und Benutzer sowie gesperrter Seriennummer; nach dem Speichern ist das Gerät sofort verknüpft.
- Bearbeitete Datensätze gehen nie verloren: **Ignored**, **Kept off the register**, **Not to be managed**, **Settled** (manuell verknüpft oder in den letzten 30 Tagen registriert) und **Long silent** werden unterhalb des jeweiligen Tabs aufgelistet, und über **Restore** stellen Sie einen Eintrag wieder zur Prüfung bereit. Eine ignorierte Abweichung erscheint automatisch erneut, sobald sich die Meldung des MDM ändert; ein als nicht zu verwalten markiertes Gerät verliert diese Markierung, sobald es im MDM auftaucht.
- Welche Schaltflächen in den einzelnen Zeilen verfügbar sind, hängt von Ihren Geräteberechtigungen ab: Zum Verknüpfen, Trennen, Ignorieren und Markieren als nicht zu verwalten benötigen Sie die Bearbeitungsberechtigung für Geräte; zum Registrieren und Ausschließen vom Inventar ist die Berechtigung zum Anlegen von Geräten erforderlich.

Die Schwellenwerte, nach denen die Tabs Abweichungen bewerten, legen Sie unter **Review rules** auf der MDM-Einstellungsseite fest:

| Einstellung | Standardwert | Funktion |
| --- | --- | --- |
| **Days without contact before a device in use is silent** | 30 | Nach Überschreiten dieser Tageszahl wird ein genutztes Gerät als **Silent** markiert |
| **Days within which contact contradicts an off-duty status** | 7 | Ein Gerät im Lagerbestand, in Reparatur oder ausgesondert, das innerhalb dieser Tage online war, wird als **Status differs** markiert |
| **Managed categories** | Laptop, Desktop, Mobile phone | Genutzte Geräte in diesen Kategorien (und deren Unterkategorien) sollten im MDM erscheinen |
| **Ignore personal devices** | Ein | Geräte, die das MDM als privat einstuft, bleiben in der Prüfung unberücksichtigt |

Die Abweichungen aus der MDM-Prüfung lassen sich an die [Nachverfolgung von MDM-Abweichungen](mdm-follow-up.md) übergeben, die daraus einen konkreten Maßnahmenplan erstellt.
