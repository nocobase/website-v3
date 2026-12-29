---
title: Projekte, Netzwerk und automatische Ausführungen
description: Verwalten Sie verschiedene Websites in getrennten Projekten, richten Sie einen Proxy für externe Dienste ein und ändern Sie, wann automatische Ausführungen wie die tägliche Analyse stattfinden.
---

<span id="several-projects"></span>
## Mehrere Projekte

Ein Projekt steht für eine Website oder ein Produkt. Datenquellen, Regeln, Chancen, Aufgaben und Projektwissen gehören jeweils nur zu einem Projekt. Klicken Sie oben auf der Seite auf den Projektnamen, um zu wechseln, oder wählen Sie **Projekt hinzufügen**.

Mitglieder sehen nur die Projekte, denen sie angehören. Ablaufpläne, Skills, Modelldienste und Laufzeitumgebungen werden von allen Projekten gemeinsam genutzt.

<span id="proxy-and-outbound-access"></span>
## Proxy und ausgehender Zugriff

Kann der Server Dienste wie Google oder X nicht direkt erreichen, klicken Sie unter **Einstellungen › Netzwerk** auf **Proxy einrichten**. Unterstützt werden HTTP, HTTPS und SOCKS5, Benutzername und Passwort sind optional. Der Proxy gilt für alle Projekte.

![Die Seite Netzwerk mit den Proxy-Einstellungen und der Erreichbarkeit jeder Datenquelle](https://static-docs.nocobase.com/v3/apps/reach/en/network.webp)

Legen Sie dann für jede Datenquelle fest, ob sie den **Proxy verwenden** soll, und klicken Sie auf **Erreichbarkeit prüfen**, um zu sehen, ob ihr Dienst erreichbar ist.

Folgende Verbindungen verwenden diesen Proxy nicht:

- KI-Modelle: Richten Sie das Netzwerk in der Bereitstellungsumgebung ein;
- Agenten in einer Laufzeitumgebung: Sie verwenden das Netzwerk des jeweiligen Computers;
- die Datensammler für Bilibili und Xiaohongshu: Sie verwenden das Netzwerk des Computers, auf dem sie laufen.

Verwendet der Proxy ein selbstsigniertes Zertifikat, setzen Sie auf dem Server die Umgebungsvariable `NODE_EXTRA_CA_CERTS` auf die Zertifikatsdatei.

<span id="automatic-run-times"></span>
## Zeiten der automatischen Ausführungen

**Einstellungen › Automatische Ausführungen** listet für jede automatische Ausführung, etwa die tägliche Analyse, Uhrzeit, nächste Ausführung und letztes Ergebnis auf.

![Die Seite Automatische Ausführungen mit Uhrzeit, nächster Ausführung und Status der täglichen Analyse](https://static-docs.nocobase.com/v3/apps/reach/en/schedules.webp)

Über das Menü einer Ausführung können Sie **Uhrzeit ändern**, **Jetzt ausführen** oder **Pausieren** wählen und frühere Ausführungen ansehen. Legen Sie die tägliche Analyse auf eine Zeit nach der Datensynchronisierung: Die meisten Datenquellen beginnen die Synchronisierung des Tages nach 00:00 Uhr UTC.

Damit automatische Ausführungen pünktlich stattfinden, muss der Server durchgehend laufen.
