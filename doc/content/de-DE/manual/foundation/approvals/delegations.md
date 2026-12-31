---
title: Freigabedelegierung
minimumEdition: professional
description: "Persönliche Delegierungsregeln in NocoBase 3 Pro einrichten, eingehende Freigaben während Abwesenheiten automatisch weiterleiten und delegierte Aufgaben verfolgen oder zurückholen."
---

Vor einer Dienstreise oder einem Urlaub können Sie festlegen, wer eingehende Freigaben während Ihrer Abwesenheit übernimmt. Vertretungen nutzen zwei Bereiche im Freigabecenter: Über **Delegation rules** ganz unten in der Seitenleiste verwalten Sie Ihre Regeln, und **Delegated by me** listet die delegierten Anträge neben dem jeweiligen Dokument auf.

## Vertretungsregeln

Öffnen Sie **Delegation rules** am unteren Ende der Seitenleiste; der Bereich umfasst zwei Tabs:

- **My delegations**: Klicken Sie auf **New delegation**, wählen Sie die Vertretung sowie Start- und Enddatum (beide Tage eingeschlossen) aus und speichern Sie.
  - Nur Freigaben, die während des aktiven Zeitraums eingehen, werden an die Vertretung weitergeleitet; bereits zugewiesene Aufgaben bleiben beim ursprünglichen Bearbeiter.
  - Schritte, die keine Vertretung zulassen, müssen weiterhin vom ursprünglichen Bearbeiter erledigt werden, und eine Vertretung entscheidet niemals über ihren eigenen Antrag.
  - Vertretungen gelten nur einstufig: Freigaben, die Ihnen jemand anders übertragen hat, werden nicht an Ihre eigene Vertretung weitergereicht.
  - Noch nicht begonnene Vertretungen lassen sich bearbeiten oder stornieren. Bei bereits laufenden Vertretungen nutzen Sie **Change end date** oder **End now**.
- **Delegated to me**: Listet Vertretungen auf, die andere Personen Ihnen übertragen haben. Delegierte Anträge erscheinen direkt unter **Waiting for me**, versehen mit dem Namen der vertretenen Person, und das Aktivitätsprotokoll vermerkt, in wessen Auftrag gehandelt wurde.

![Seitenleiste New delegation: Auswahl von Vertretung, Zeitraum und Zeitzone samt Vorschau des Gültigkeitszeitraums darunter](https://static-docs.nocobase.com/v3/manual/foundation/approvals/delegation-new-20261225.webp)

## Von mir delegiert und Rückruf

Öffnen Sie **Delegated by me** in der Seitenleiste des Freigabecenters, um delegierte Anträge neben dem jeweiligen Dokument unter **All**, **Needs assignee**, **Pending** und **Handled** zu verfolgen. Endet eine Vertretung, kehren noch nicht bearbeitete Anträge nicht automatisch zurück:

- **Sie holen sie zurück**: Wählen Sie den Antrag unter **Delegated by me** aus und klicken Sie im Kopf auf **Recall**, um ihn selbst zu bearbeiten.
- **Die Vertretung gibt sie zurück**: Die Vertretung klickt auf der Aufgabenkarte unter **More** auf **Give back**.

Ist das Konto einer Vertretung deaktiviert oder ist die Vertretung selbst der Antragsteller, greift die Vertretung nicht und der Antrag erscheint mit einem roten Badge unter **Needs assignee**. Öffnen Sie ihn und klicken Sie auf **Choose an assignee**, um ihn sich selbst oder einer anderen Person zuzuweisen.

![Die zweispaltige Liste Delegated by me mit den Tabs All, Needs assignee, Pending und Handled sowie Choose an assignee auf der rechten Seite](https://static-docs.nocobase.com/v3/manual/foundation/approvals/delegated-list-20261225.webp)
