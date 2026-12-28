---
title: Schnellstart
description: Erstellen Sie eine Spesenabrechnungs-Freigabe mit Community. Beschreiben Sie den Ablauf einem Agenten, aktivieren Sie ihn, starten und genehmigen Sie einen Antrag – und installieren Sie bei Bedarf Pro.
---

Erstellen Sie mit Community eine Freigabe für Spesenabrechnungen – vom Anlegen über das Aktivieren bis zum genehmigten Antrag. Bereiten Sie vorab Folgendes vor:

- Eine NocoBase-3-Anwendung samt Quellverzeichnis sowie einen Agenten, der in diesem Verzeichnis arbeiten kann, etwa Claude Code oder Codex.
- Benutzerkonten in der Anwendung: Administrator, Mitarbeiter, Manager, Finanzprüfer und Kreditorenbuchhaltung.

Das Ergebnis entspricht der Beispielanwendung [approvals-expense-claim](https://github.com/nocobase/docs-examples-v3/tree/3123e46257239b0e93dac66ae5ea7091bddb4d24/apps/approvals-expense-claim), sodass Sie Schritt für Schritt vergleichen können.

## Bedarf dem Agenten beschreiben

Senden Sie im Quellverzeichnis der Anwendung die folgende Anforderung an den Agenten und ersetzen Sie dabei die Benutzernamen durch Konten aus Ihrer Anwendung:

```prompt
Erstelle eine Freigabe für Spesenabrechnungen. Mitarbeitende geben einen Titel, eine Ausgabenart (Reise, Verpflegung oder Bürobedarf), einen Betrag in US-Dollar, das Datum und eine Beschreibung an. Zuerst gibt der Manager frei. Liegt der Betrag über 1.000 Dollar, gibt anschließend die Finanzabteilung frei. Nach erfolgreicher Freigabe geht eine Kopie an die Kreditorenbuchhaltung. Der Manager ist mike, Finanzen ist fiona und die Kreditorenbuchhaltung ist carol.
```

Der Agent aktiviert das Approvals-Plugin, erstellt die Freigabe, führt Prüfungen und Tests aus und liefert zurück:

- den Namen der Freigabe sowie die Ergebnisse der Prüfungen und Tests;
- Details, die im Prompt nicht genannt und nach bewährter Praxis ergänzt wurden;
- Entscheidungen, die noch von einem Menschen bestätigt werden müssen – etwa die Zuständigkeit einzelner Schritte.

Bitten Sie den Agenten abschließend, die Anwendung neu zu starten – danach erscheint die neue Freigabe in der Freigabeverwaltung.

Wenn Sie zunächst nur das Plugin aktivieren möchten, sagen Sie „Aktiviere das Approvals-Plugin für mich“. Um die Befehle selbst auszuführen, siehe [Manuell installieren und registrieren](../../../core/using-plugins/approvals/index.md).

## Die Freigabe aktivieren

V1 einer neuen Freigabe ist bereits als aktuelle Version gesetzt, die Freigabe selbst ist jedoch noch nicht aktiviert, sodass andere Benutzer noch keine Anträge starten können:

1. Melden Sie sich als Administrator an, öffnen Sie **System settings › Approvals** und klicken Sie im Tab **Flows** auf die neu erstellte Freigabe (im Beispiel **Expense claim**).
2. Prüfen Sie Felder, Ablauf und Bearbeiter.
3. Klicken Sie im Kopf auf **Enable**.

![Der Tab Flows in der Freigabeverwaltung mit Kategorie, aktueller Version und Status jeder Freigabe](https://static-docs.nocobase.com/v3/manual/foundation/approvals/admin-flows-20261225.webp)

## Einen Antrag durchlaufen

1. Melden Sie sich als Mitarbeiter an, öffnen Sie **Approvals** im Hauptmenü, klicken Sie auf **Start an approval** und wählen Sie die Spesenabrechnung aus.
2. Füllen Sie das Formular aus, prüfen Sie die rechts angezeigten Schritte und Bearbeiter und klicken Sie auf **Submit**.

   ![Das Startformular für Spesenabrechnungen mit den nummerierten Schritten für den aktuellen Betrag auf der rechten Seite](https://static-docs.nocobase.com/v3/manual/foundation/approvals/start-form-20261225.webp)

3. Melden Sie sich als Manager an, öffnen Sie den Antrag unter **Waiting for me**, geben Sie einen Kommentar ein und klicken Sie auf **Approve**.
4. Liegt der Betrag über 1.000 Dollar, geben Sie ihn anschließend nochmals als Finanzprüfer frei.
5. Zurück im Mitarbeiterkonto erscheint der Antrag unter **Started by me** als freigegeben. Die Kreditorenbuchhaltung findet ihn unter **Copied to me**.

Im nächsten Schritt erfahren Sie, wie Sie [einen Ablauf für reale Geschäftsszenarien mit einem Agenten entwerfen](design-with-agent.md) oder [Freigaben per Git in weitere Umgebungen ausliefern](versions.md#git-delivery).

<span id="install-pro-optional"></span>
## Pro installieren (optional)

<span class="edition-badge professional" title="Verfügbar in der Professional- und Enterprise-Edition">Professional+</span>

Installieren Sie Pro, sobald Sie den visuellen Designer, den Online-Agenten, Weiterleitungen, Vertretungen oder Druckvorlagen benötigen. Voraussetzungen:

- eine kommerzielle NocoBase-Lizenz;
- [die eingerichtete kommerzielle Paket-Registry](../../operations/upgrade.md#auf-professional-oder-enterprise-wechseln) auf dem Rechner, auf dem der Agent läuft. Administratoren sollten das Token direkt selbst konfigurieren und es niemals an den Agenten senden.

Weisen Sie den Agenten anschließend an:

```prompt
Installiere das Pro-Approvals-Plugin für mich.
```

Nach dem Neustart ist Pro aktiv, sobald unter **System settings › Approvals** die Schaltfläche **New approval** erscheint. Bestehende Freigaben und Anträge bleiben erhalten.

### Einreichungen im Designer simulieren

Nutzen Sie die oben erstellte Spesenabrechnung weiter, um den visuellen Designer und die Simulation in Pro auszuprobieren:

1. Öffnen Sie die Spesenabrechnung unter **System settings › Approvals**, um in den Ablauf-Designer zu wechseln und den Manager-Schritt sowie die betragsabhängige Finanzverzweigung zu prüfen.

   ![Das Diagramm im Tab Flow design: eine Manager-Prüfung und eine betragsabhängige Finanzprüfung mit den Einstellungen des Startknotens rechts](https://static-docs.nocobase.com/v3/manual/foundation/approvals/designer-flow-20261225.webp)

2. Klicken Sie im Kopf auf **Simulate**, wählen Sie das Mitarbeiterkonto als Antragsteller und geben Sie `1500` als Betrag ein. Prüfen Sie, ob der Pfad rechts sowohl die Manager- als auch die Finanzprüfung durchläuft. Ändern Sie den Betrag auf `800` und prüfen Sie, ob nur der Manager durchlaufen wird. Simulationen erzeugen keine echten Anträge.

   ![Simulation einer Einreichung: Nach der Dateneingabe werden die durchlaufenen Schritte und Bearbeiter angezeigt](https://static-docs.nocobase.com/v3/manual/foundation/approvals/approvals-sim-20261225.webp)

### Pro-Funktionen mit dem Online-Agenten ergänzen

Der Online-Agent benötigt ein Chat-Modell. [Fügen Sie zuerst unter **System settings › AI › Model services** einen Dienst hinzu und aktivieren Sie ein Chat-Modell](../models.md#setup-and-operational-essentials). Ein neuer Agent besitzt standardmäßig keine Freigabeverwaltungsrechte – ein Administrator muss ihn daher unter **System settings › AI › Agents** öffnen, unter **Action permissions** die Option **Custom scope** wählen und „View approval flows“ sowie „Manage approval flows“ anhaken; siehe [Berechtigungen und Grenzen des Online-Agenten](design-with-agent.md#online-agent-permissions-and-limits). Anschließend erweitern Sie die bestehende Freigabe direkt im Browser mit dem Online-Agenten um Pro-Funktionen:

1. Klicken Sie im Designer der Spesenabrechnung auf **Ask Agent** und senden Sie:

   ```prompt
   Ändere den Schwellenwert für die Finanzprüfung auf 1.500 Dollar und erlaube der Finanzabteilung, während der Prüfung Mitzeichner hinzuzufügen.
   ```

2. Da zu V1 bereits ein Antrag vorliegt, kopiert der Online-Agent sie in einen V2-Entwurf und führt Tests aus. Prüfen Sie im Designer die Versionsnummer, die aktualisierte Betragsbedingung und den mit `Changed` markierten Finanzschritt.

   ![Ein V2-Entwurf im Designer mit hervorgehobener Versionsnummer, Betragsbedingung und Finanzprüfung](https://static-docs.nocobase.com/v3/manual/foundation/approvals/agent-review-version-20261226.webp)

3. Prüfen Sie die Testergebnisse und klicken Sie auf **Use this version**, um V2 zu aktivieren. Öffnet die Finanzabteilung eine offene Aufgabe im Freigabecenter, stehen auf der Aufgabenkarte unter **More** nun Pro-Aktionen wie **Transfer** und **Add signer** bereit.

   ![Die Pro-Aufgabenkarte im zweispaltigen Freigabecenter: Das Menü More bietet Transfer, und benutzerdefinierte Aktionen oder Add signer erscheinen, sofern sie im Schritt aktiviert sind](https://static-docs.nocobase.com/v3/manual/foundation/approvals/task-more-menu-20261225.webp)

## Nächste Schritte

- Freigabeabläufe mit lokalen oder Online-Agenten entwerfen und weiterentwickeln: [Mit einem Agenten entwerfen](design-with-agent.md)
- Formulare, Bedingungen, Bearbeiter und Knotenbenachrichtigungen visuell konfigurieren: [Ablauf-Designer](designer.md)
- Anträge einreichen, Aufgaben bearbeiten und Belege im Alltag drucken: [Freigabecenter](center.md)
