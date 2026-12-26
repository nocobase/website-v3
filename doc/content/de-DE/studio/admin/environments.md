---
title: Umgebungen
metaDescription: Konfigurieren Sie gehostete Umgebungen im Modus Shared App Host und Docker, verwalten Sie Host-Kapazitäten, Variablen für Testanwendungen, geschützte Freigaben, Rollbacks und den Lebenszyklus von PR-Vorschauen.
---

Unter **Environments** hostet Studio PR-Vorschauanwendungen und gemeinsame Team-Testanwendungen, damit Entwickler, QA-Teams und Stakeholder Codeänderungen und Release-Artefakte unter eigenen URLs prüfen können – ganz ohne lokale Einrichtung.

![Laufzeitmodi und Lebenszyklusrichtlinien für Vorschau- und Testumgebungen](https://static-docs.nocobase.com/studio-en-environments-20261111-normal-2x.webp)

## Laufzeitmodi

Administratoren erstellen und verwalten Vorschau- und Testumgebungen unter **Environments**. Jede Umgebung legt ein eigenes URL-Muster, Umgebungsvariablen, den Laufzeitmodus sowie Kapazitätsrichtlinien fest:

- **Shared App Host (In process)**: Der Standardmodus für die Bereitstellung von Anwendungsarchivpaketen. Studio betreibt mehrere Anwendungen gemeinsam in einem App-Host-Unterprozess – ressourcenschonend, schnell startbar und ideal für PR-Vorschauen sowie reguläre Testumgebungen.
- **Docker**: Für die Bereitstellung von Container-Image-Artefakten; jede Testanwendung läuft in einem eigenen isolierten Container.

Der Laufzeitmodus einer Umgebung lässt sich nach dem Erstellen nicht mehr ändern. Für den Umstieg von Archivpaketen auf Container-Images legen Sie eine neue Docker-Testumgebung an. Produktivanwendungen werden auf Ihrer eigenen Infrastruktur betrieben, nicht in von Studio gehosteten Umgebungen – siehe [Releases](../release/overview.md).

### Shared App Host-Umgebung hinzufügen

1. Klicken Sie unter **Environments** auf **Add environment** und geben Sie einen Namen sowie eine ID an (zum Beispiel **Staging** und `staging`).
2. Wählen Sie den Zweck (**Previews** oder **Testing**) und als Laufzeitmodus **In process**.
3. Konfigurieren Sie das öffentliche URL-Muster – etwa `https://apps.example.com/{appId}/` oder mit Pfadpräfix wie `https://apps.example.com/test/{appId}/` (bei Subdomains richten Sie DNS und TLS-Zertifikate vorab ein und konfigurieren Ihren Reverse Proxy so, dass die passenden Pfade weitergeleitet werden).
4. Legen Sie bei Bedarf das Anwendungslimit sowie Zeitspannen für Leerlaufstopp und Ruhemodus fest und speichern Sie.

### Docker-Testumgebung hinzufügen

1. Stellen Sie sicher, dass der Studio-Host die lokale Docker Engine erreichen kann. Aktivieren Sie Docker unter `releases` in `config.yml`, legen Sie einen Listener-Port fest (das Beispiel geht davon aus, dass Reverse Proxy und Studio auf demselben Host laufen) und starten Sie Studio neu:

   ```yaml
   releases:
     docker:
       enabled: true
       host: 127.0.0.1
       port: 13200
   ```

2. Legen Sie unter **Environments** eine Umgebung mit dem Zweck **Testing** und dem Laufzeitmodus **Docker** an. Geben Sie ein öffentliches URL-Muster an (zum Beispiel `https://apps.example.com/{appId}/`) und leiten Sie diese Domain in Ihrem Reverse Proxy direkt an den Docker-Listener weiter (`127.0.0.1:13200` im Beispiel – der Hauptport von Studio leitet diese Anfragen nicht weiter).

   ![Testing und den Laufzeitmodus Docker auswählen sowie das öffentliche URL-Muster eintragen](https://static-docs.nocobase.com/studio-en-test-host-20261218-c660b10226.webp)

3. Wählen Sie eine Container-Registry aus oder fügen Sie eine neue mit URL, Namespace und Pull-Zugangsdaten hinzu (öffentliche Images unterstützen anonymes Pullen), klicken Sie auf **Test connection** und speichern Sie.
4. Stellen Sie ein Release mit Container-Image-Artefakt bereit. Studio führt während des Deployments einen Health-Check auf dem neuen Container aus; schlägt dieser fehl, bedient der bestehende Container den Datenverkehr unterbrechungsfrei weiter.

## Kapazität des Shared App Host

Die Karte **Shared App Host capacity** auf der Seite **Environments** überwacht den verfügbaren Arbeitsspeicher und die Parallelitätslast auf dem Host. In-process betriebene Vorschau- und Testanwendungen teilen sich den Arbeitsspeicher des Studio-Hosts:

- Vor jedem Anwendungsstart prüft Studio die verfügbare Kapazität.
- Wird der Speicher knapp, stoppt Studio automatisch geeignete inaktive Anwendungen, um Ressourcen freizugeben.
- Stehen keine inaktiven Anwendungen zum Beenden bereit, meldet die Oberfläche, dass die Kapazität erschöpft ist. Versuchen Sie es später erneut, reduzieren Sie das Anwendungslimit bzw. verkürzen Sie den Leerlauf-Timeout oder erweitern Sie den Arbeitsspeicher gemäß [Hardware- und Kapazitätsplanung](../setup/hardware.md).

## Testanwendungen verwalten

### Erstellen und kontinuierlich bereitstellen

Erstellen Sie Testanwendungen über **Environments** oder die Seite **Releases** eines Projekts – oder lassen Sie Ihre CI-Pipeline beim ersten Artefakt-Upload automatisch eine Anwendung anlegen. Der Deployment-Dialog bietet drei Einrichtungswege: einen Einrichtungs-Prompt für einen Agenten, die Generierung eines CI-Workflows sowie manuelle CLI-Befehle.

Für kontinuierliche Test-Deployments wählen Sie im Deployment-Bereich Branch-Push- oder Git-Tag-Trigger, geben die Ziel-Testumgebung und das Anwendungsverzeichnis an und erzeugen für jeden Trigger einen eigenen Workflow. Nach dem Deployment können Sie in der Detailansicht der Anwendung die Deployment-Historie und Startprotokolle einsehen oder die Anwendung stoppen, aufwecken bzw. löschen.

### Umgebungsvariablen und Beispieldaten

Variablen auf Umgebungsebene gelten für alle Anwendungen dieser Umgebung; gleichnamige Variablen auf Anwendungsebene überschreiben die Umgebungswerte. Fehlen einem Deployment erforderliche Variablen, listet die Deployment-Seite diese direkt auf.

Ist **Load sample data on deploy** in einer Umgebung aktiviert, laden sowohl Erst-Deployments als auch erneute Deployments noch nicht geschriebene Beispieldaten. Um Beispieldaten für eine einzelne Anwendung zu deaktivieren, setzen Sie `APP_SAMPLE_DATA=false` in den Variablen dieser Anwendung und klicken auf **Apply & restart**.

So verbinden Sie beispielsweise eine Inventar-Testanwendung mit einer dedizierten PostgreSQL-Testdatenbank:

1. Stellen Sie die Testdatenbank sowie einen Datenbankbenutzer mit Lese- und Schreibrechten bereit.
2. Öffnen Sie die Testanwendung unter **Releases**, wechseln Sie zum Tab **Variables** und prüfen Sie die vom Artefakt deklarierten Variablen sowie die in der Anwendung enthaltenen Datenbanktreiber.
3. Tragen Sie die Verbindungsdaten ein und ergänzen Sie `DB_PASSWORD` als geheime Variable (Secret):

   ```dotenv
   DB_DIALECT=postgres
   DB_HOST=db.example.com
   DB_PORT=5432
   DB_DATABASE=inventory_test
   DB_USERNAME=inventory_app
   ```

4. Klicken Sie auf **Apply & restart**, prüfen Sie in den Startprotokollen die erfolgreiche Datenbankverbindung und legen Sie einen Datensatz in der Anwendung an; nach einem Neuladen der Seite verifizieren Sie die Persistenz.

![Anwendungsvariablen prüfen und Apply & restart ausführen](https://static-docs.nocobase.com/studio-en-app-vars-20261119-6810922c1e.webp)

Anwendungsvariablen gelten ausschließlich für die jeweilige Testanwendung. Sollen bestehende SQLite-Daten vor einem Datenbankwechsel erhalten bleiben, migrieren Sie diese vorab manuell.

## Deployment-Freigaben und Rollback

### Geschützte Umgebungen und Freigaben

Für wichtige gemeinsame Testumgebungen aktivieren Sie in den Umgebungseinstellungen **Protected** und benennen freigabeberechtigte Personen:

- Reicht ein Mitglied mit Deployment-Berechtigung eine Deployment-Anforderung ein, prüft eine andere freigabeberechtigte Person Zielanwendung und Artefakt im [Posteingang](../use/my-tasks.md#inbox) und gibt das Deployment frei. Benannte Freigeber können direkt bereitstellen.
- Von Agenten ausgelöste Deployments übernehmen die Berechtigungen des auslösenden Mitglieds; Freigaben müssen jedoch stets durch einen Menschen erfolgen.
- In ungeschützten Umgebungen bewahrt Studio die automatisch generierten initialen Administrator-Zugangsdaten bis zum Löschen der Anwendung auf. In geschützten Umgebungen kopieren Sie die Zugangsdaten in den Passwortmanager Ihres Teams, klicken auf **I've saved it** und bestätigen ein zweites Mal – anschließend löscht Studio die gespeicherten Zugangsdaten sofort.

### Auf eine frühere Version zurücksetzen

Wählen Sie in der **Deployment history** einer Testanwendung ein beliebiges früheres Release für ein Rollback aus oder führen Sie `nb-studio app rollback` über die CLI aus. Rollbacks unterliegen denselben Freigaberegeln wie reguläre Deployments in der jeweiligen Umgebung.

> [!NOTE]
> Ein Rollback stellt ausschließlich die Anwendungsversion wieder her und macht Datenbankänderungen nicht rückgängig. Sichern Sie Testdaten vor dem Einspielen von Schemaänderungen. Nach abgeschlossenem Rollback werden die Test-Deployment-Badges von Aufgaben automatisch neu berechnet, während der Abschlussstatus der Aufgaben unverändert bleibt.

<span id="preview-lifecycle"></span>

## Lebenszyklus von Vorschauanwendungen

Alle PR-Vorschau-URLs und Build-Status finden Sie in einer gehosteten Umgebung mit dem Zweck **Previews** oder projektbezogen unter **Releases › Previews** (zur Konfiguration von Vorschau-Builds siehe [PR-Vorschauen](../configure/pr-previews.md)).

![PR-Vorschauen und deren Build-Status prüfen](https://static-docs.nocobase.com/studio-en-previews-20261111-normal-2x.webp)

Die integrierte Vorschauumgebung von Studio nutzt folgende Standardregeln für den Lebenszyklus (anpassbar in den Kapazitäts- und Leerlaufeinstellungen der Umgebung):

| Auslöser | Systemverhalten |
| --- | --- |
| 10 Minuten Leerlauf | Stoppt den Anwendungsprozess zur Speicherfreigabe; beim nächsten Aufruf wacht die Anwendung automatisch auf |
| 24 Stunden Leerlauf | Wechselt in den Ruhemodus und entfernt entpackte Dateien unter Beibehaltung von Konfiguration und Daten (der nächste Aufruf dauert etwas länger, da die Dateien erneut bereitgestellt werden) |
| PR zusammengeführt, geschlossen oder manuell gelöscht | Löscht die Vorschauanwendung samt ihren Daten dauerhaft |

Standardmäßig werden bis zu 20 Vorschauanwendungen gleichzeitig vorgehalten. Konfigurieren Sie für den produktiven Teameinsatz eine dedizierte Vorschau-Domain und einen eingeschränkten Systembenutzer – siehe [Konfigurationsreferenz](../reference/config.md#previews-and-release-artifacts).
