---
title: Anwendung bereitstellen
metaDescription: Lassen Sie den Agenten mit dem eigenen Dockerfile der Anwendung ein Image für itam-lite bauen und per Docker Compose auf einem Server starten – Konfiguration, Daten und Image bleiben sauber getrennt, und nach dem Go-live läuft die Anwendung eigenständig.
---

Während der Entwicklung läuft `itam-lite` über `pnpm dev` mit der Entwicklungsdatenbank. In diesem Kapitel stellen Sie die Anwendung mit Docker auf einem Server bereit, wo sie eigenständig läuft. Die Anwendung bringt bereits ein `Dockerfile` sowie den Deployment-Skill `nocobase-deployment` mit, denen der Agent folgt. Hinweise zur Wahl zwischen Docker und PM2 finden Sie unter [Deployment-Methode wählen](../core/deployment/choose-a-deployment-method.md).

## 1. Server vorbereiten

Sie benötigen einen Linux-Server mit installiertem Docker und Docker-Compose-Plugin, den Ihr Entwicklungsrechner per SSH erreichen kann. Legen Sie vorab das Deployment-Verzeichnis, die gewünschte URL und das Administratorpasswort fest. Domains, HTTPS und der Reverse Proxy werden direkt auf dem Server eingerichtet.

## 2. Deployment durch den Agenten ausführen lassen

Starten Sie im Verzeichnis `itam-lite` eine neue Sitzung und ersetzen Sie die Platzhalter in spitzen Klammern:

```prompt
Stelle diese Anwendung mit Docker auf dem Server <benutzer>@<serveradresse> im Verzeichnis <pfad>/itam-lite unter https://<domain>/itam/ mit einer neuen, leeren Datenbank bereit.
Belasse Konfiguration und Daten im Deployment-Verzeichnis, damit beim Neuerstellen des Containers nichts verloren geht. Das Administratorpasswort teile ich dir separat mit; schreibe es weder in den Code noch in den Bericht.
Melde dich nach dem Deployment an, lege ein Gerät an, erstelle den Container neu und bestätige, dass das Gerät weiterhin vorhanden ist. Teile mir abschließend mit, was noch nicht konfiguriert ist, zum Beispiel HTTPS.
```

Was der Agent ausgeführt hat:

| Schritt | Was geschieht |
| --- | --- |
| Build | Erstellt `dist/` auf dem Entwicklungsrechner für die Zielplattform des Servers, verpackt es mit dem `Dockerfile` in das Image `itam-lite:1` und überträgt es auf den Server |
| Konfiguration | Erzeugt im Deployment-Verzeichnis mit einem Befehl aus dem Image `config/config.yml` (inklusive App-Secret) und setzt das Administratorpasswort |
| Betrieb | Schreibt `compose.yml`: die Konfiguration wird schreibgeschützt unter `/app/config.yml` eingehängt, `storage/` unter `/app/storage` eingebunden und `APP_BASE_PATH` auf `/itam` gesetzt |
| Prüfung | `config check --connect` prüft Konfiguration und Datenbankverbindung, und `up -d --wait` wartet, bis der Health-Check besteht |

Alle einzelnen Befehle sowie die vollständige Compose-Datei finden Sie unter [Mit Docker bereitstellen](../core/tutorials/deploy-with-docker.md#manual-deployment).

## 3. Konfiguration, Daten und Image getrennt halten

| | Wo | Aufbewahrung |
| --- | --- | --- |
| Image | `itam-lite:1` auf dem Server oder in einer Image-Registry | Ein Tag pro Version; lässt sich jederzeit aus dem Quellcode neu bauen |
| Konfiguration | `config/config.yml` im Deployment-Verzeichnis | Enthält Geheimnisse und gehört daher weder ins Code-Repository noch ins Image; zusammen mit der Datenbank sichern und nicht neu generieren |
| Daten | `storage/` im Deployment-Verzeichnis: die SQLite-Datenbank und hochgeladene Dateien | Regelmäßig und vor jedem Upgrade sichern |

Die neue Datenbank enthält lediglich die durch Migrationen erzeugten Tabellen, das initiale Administratorkonto und die drei Rollen. Alice, Ben, Cathy sowie Geräte und Anträge aus der Entwicklung werden nicht übernommen; legen Sie nach dem Go-live die echten Benutzer unter **System settings › Users** an und weisen Sie ihre Rollen zu.

## 4. Verifizieren

Öffnen Sie `https://<domain>/itam/`, melden Sie sich als Administrator an und erfassen Sie ein Gerät:

![Das Geräteverzeichnis nach dem Deployment](https://static-docs.nocobase.com/20261030-itam-lite-deploy-docker-devices.webp)

Nachdem der Agent den Container neu erstellt hat, ist das Gerät weiterhin vorhanden – ebenso die aktive Anmeldesitzung.

Um eine neue Version auszuliefern, bauen Sie ein Image mit neuem Tag, sichern zuerst das Deployment-Verzeichnis und tauschen dann das Image aus, während Konfiguration und Daten unverändert bleiben; siehe [Ein neues Release veröffentlichen](../core/tutorials/deploy-with-docker.md#deploy-a-new-version-manually).

## 5. Deployment dokumentieren

Durch das Deployment ändert sich kein Quellcode. Lassen Sie den Agenten die Deployment-Methode und die Prüfergebnisse in der `README` festhalten.

**Fertig, wenn**: die URL erreichbar ist und sich der Administrator anmelden kann; ein vor dem Neuerstellen des Containers angelegtes Gerät danach weiterhin vorhanden ist; `config.yml` und die Datenbank im Deployment-Verzeichnis auf dem Server liegen und weder im Image noch im Code-Repository enthalten sind.
