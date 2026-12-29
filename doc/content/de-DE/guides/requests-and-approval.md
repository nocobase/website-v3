---
title: Geräteanträge und Freigabe
metaDescription: Mitarbeiter stellen Geräteanträge, genehmigungspflichtige Anträge gehen an einen Asset-Manager, und der IT-Support gibt das Gerät aus und trägt es im Verzeichnis ein; Workflow und Benachrichtigungen nutzen die fertigen Core-Plugins.
deprecated: true
---

Dieses Kapitel setzt Schritt 2 des [Design-Dokuments](https://github.com/nocobase/docs-examples-v3/blob/main/apps/itam-lite/docs/design.md) um: Mitarbeiter reichen Geräteanträge ein; Anträge auf Laptops und Mobiltelefone sowie Anträge von Personen, die bereits die maximale Geräteanzahl besitzen, gehen zur Freigabe an einen Asset-Manager; danach gibt der IT-Support das Gerät aus, und das Verzeichnis trägt den Benutzer automatisch ein.

## 1. Die Anforderung stellen

```prompt
Setze Schritt 2 aus docs/design.md um: Geräteanträge und Freigabe. Benachrichtige die Beteiligten in jedem Schritt; Administratoren sollen einstellen können, welche Kategorien eine Freigabe erfordern und wie hoch das Gerätelimit pro Person ist.
Lege jetzt die Rollen Employee, IT support und Asset manager an; wer welche Datensätze sehen darf, folgt in Schritt 3.
```

Was der Agent umgesetzt hat:

| Bestandteil | Verwendete Core-Fähigkeit |
| --- | --- |
| Antrags-Workflow: Draft → Pending approval / Ready to issue → Issued, außerdem Rejected und Withdrawn | Workflows (`@nocobase/lifecycle`): Statuswechsel erfolgen ausschließlich entlang deklarierter Übergänge, jeder Schritt protokolliert Person und Zeitpunkt, und eine veraltete Browser-Ansicht kann keine fremde Entscheidung überschreiben |
| Freigaberegeln: genehmigungspflichtige Kategorien und Gerätelimit pro Person | Workflow-Parameter, die Administratoren unter **System settings › Workflow management** anpassen und die beim Einreichen eines Antrags ausgelesen werden |
| In-App-Nachrichten: Freigabe erforderlich, bereit zur Ausgabe, genehmigt, abgelehnt, ausgegeben | Das Notification- und das In-App-Message-Plugin; Versand als Folgeaktion des Workflows mit automatischer Wiederholung bei Fehlern |
| Die Rollen Employee, IT support und Asset manager | Das Berechtigungs-Plugin: Jede Aktion ist eine eigene Geschäftsberechtigung |
| Die Seite **Device requests**, der Eintrag **Inbox** in der Seitenleiste und die Seite **Workflow management** | Das Prozessdiagramm und die Workflow-Verwaltungskomponenten, die bereits mit der Vorlage ausgeliefert werden |

Eine Übersicht der Fähigkeiten finden Sie unter [NocoBase Core](../core/using-plugins/overview.md); das Paket für Workflows ist im [Core- und Tool-Paketindex](../core/reference/packages.md) aufgeführt; Details zu Benachrichtigungen stehen unter [Benachrichtigungen](../core/using-plugins/notifications/notification.md). Wenn Sie mehrstufige Freigaben, Gegenzeichnungen oder Vertretungsregelungen benötigen, verwenden Sie stattdessen [Freigaben](../manual/foundation/approvals/overview.md).

## 2. Drei Testkonten vorbereiten

```prompt
Lege drei Testbenutzer an: Alice Wang ist Employee, Ben Zhou ist IT support und Cathy Liu ist Asset manager. Teile mir ihre Benutzernamen und Passwörter mit.
```

Der Agent erstellt diese drei Konten:

| Benutzer | Rolle |
| --- | --- |
| Alice Wang | Employee (Mitarbeiter) |
| Ben Zhou | IT support (IT-Support) |
| Cathy Liu | Asset manager (Asset-Manager) |

## 3. Den Workflow durchspielen

Melden Sie sich mit jedem Konto in einem eigenen Browser (oder einem privaten Fenster) an:

1. **Alice** öffnet **Device requests › New request**, wählt einen Laptop, beschreibt den Verwendungszweck und reicht den Antrag ein. Der Antrag erhält den Status **Pending approval**. Danach reicht Alice einen Monitor-Antrag ein, der direkt auf **Ready to issue** springt.

   ![Einen Geräteantrag einreichen](https://static-docs.nocobase.com/20261030-itam-lite-requests-new-request.webp)

2. **Cathy** öffnet **Inbox**, klickt auf die Nachricht, um den Antrag zu öffnen, und klickt auf **Approve**.

   ![Die Asset-Managerin erhält eine In-App-Nachricht über einen zu genehmigenden Antrag](https://static-docs.nocobase.com/20261030-itam-lite-requests-inbox-approval.webp)

3. **Ben** öffnet in **Inbox** die Nachricht, dass das Gerät zur Ausgabe bereitsteht, klickt auf **Issue** und wählt einen verfügbaren Laptop aus dem Bestand.

   ![Der IT-Support wählt ein Gerät zur Ausgabe aus](https://static-docs.nocobase.com/20261030-itam-lite-requests-issue-device.webp)

4. Öffnen Sie **Devices**: Der Laptop hat nun den Status **In use** und ist Alice zugewiesen. Alice erhält eine In-App-Nachricht, dass ihr Gerät ausgegeben wurde.

## 4. Freigaberegeln anpassen

Ein Administrator öffnet **System settings › Workflow management** und klickt auf **Device requests**: Links steht das Prozessdiagramm, rechts stehen die Freigaberegeln. Nachdem Desktop-PCs angehakt und gespeichert wurden, gehen neue Desktop-Anträge auf **Pending approval**; bereits eingereichte Anträge bleiben unberührt.

![Workflow-Definition und Freigaberegeln](https://static-docs.nocobase.com/20261030-itam-lite-requests-workflow-definition.webp)

Unter **Executions** gibt es einen Eintrag pro Antrag – dort sehen Sie jeden durchlaufenen Schritt, die ausführende Person und ob jede In-App-Nachricht zugestellt wurde.

![Ausführungsprotokoll eines einzelnen Antrags](https://static-docs.nocobase.com/20261030-itam-lite-requests-workflow-execution.webp)

**Fertig, wenn**: nachdem ein Asset-Manager einen Laptop-Antrag genehmigt und der IT-Support ihn ausgegeben hat, das Gerät im Verzeichnis auf **In use** steht und der antragstellenden Person zugewiesen ist; ein Monitor-Antrag direkt auf **Ready to issue** wechselt; Cathy, Ben und Alice jeweils die passende In-App-Nachricht erhalten; **Workflow management** Prozessdiagramm, Freigaberegeln und Ausführungen anzeigt.
