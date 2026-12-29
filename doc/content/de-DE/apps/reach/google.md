---
title: Google verbinden
description: Erstellen und autorisieren Sie einen Google-OAuth-Client, wählen Sie GA4-Property und Search-Console-Website, synchronisieren Sie frühere Daten und aktivieren Sie tägliche Aktualisierungen.
---

Eine einzige Google-Autorisierung gilt für GA4 und Search Console und liefert die Daten für Traffic, Ereignisse, Suchleistung und Ergebnisse. NocoReach liest nur Daten und ändert nie Ihre Google-Einstellungen.

![Der Google-Bereich mit dem autorisierten Konto und den ausgewählten Ressourcen](https://static-docs.nocobase.com/v3/apps/reach/en/google.webp)

## Autorisieren

NocoReach verwendet Ihren eigenen Google-OAuth-Client, den ein Administrator einmalig einrichtet:

1. Erstellen oder wählen Sie ein Projekt in [Google Cloud](https://console.cloud.google.com/).
2. Aktivieren Sie **Google Analytics Admin API**, **Google Analytics Data API** und **Google Search Console API**.
3. Erstellen Sie einen OAuth-Client vom Typ „Webanwendung“ und tragen Sie die von NocoReach angezeigte Rücksprungadresse unter „Autorisierte Weiterleitungs-URIs“ ein.
4. Veröffentlichen Sie die App unter „Zielgruppe“ für die Produktion. Solange sie im Teststatus ist, läuft die Autorisierung alle 7 Tage ab.
5. Öffnen Sie Google unter **Einstellungen › Datenquellen**, geben Sie Client-ID und Clientschlüssel ein und speichern Sie.

Klicken Sie dann auf **Google-Konto autorisieren**, melden Sie sich mit einem Konto an, das Zugriff auf GA4 und Search Console hat, und haken Sie auf der Seite beide Berechtigungen an. Clientschlüssel und Autorisierung werden verschlüsselt gespeichert.

## GA4 und Search Console auswählen

Wählen Sie die GA4-Property und die Search-Console-Website, die zur Website dieses Projekts gehören. Fehlt die gewünschte in der Liste, prüfen Sie in Google die Berechtigungen des autorisierten Kontos.

Wählen Sie bei der Search Console möglichst eine Domain-Property. Sie umfasst die gesamte Domain mit allen Subdomains und Protokollen.

Wechseln Sie zu einer anderen Property, bleiben die früheren Daten erhalten, werden aber nicht mehr angezeigt; beim Zurückwechseln erscheinen sie wieder. Aufgaben, deren Ergebnisse gerade verfolgt werden, können deshalb „Nicht genügend Daten“ anzeigen.

## Synchronisieren

Wählen Sie für die erste Synchronisierung **Letzte 56 Tage**, damit sich die letzten 28 Tage mit den 28 Tagen davor vergleichen lassen, und klicken Sie auf **Jetzt synchronisieren**. Ältere Seitendaten werden im Hintergrund weiter eingelesen. Wählen Sie danach **Tägliche Aktualisierungen aktivieren**: NocoReach synchronisiert täglich und liest die letzten 7 Tage erneut ein, um von Google nachträglich aktualisierte Daten zu übernehmen.

Daten der Search Console kommen meist 2–3 Tage später, und die letzten zwei Tage in GA4 können sich noch ändern.

Verweigert Google den Zugriff oder läuft die Autorisierung ab, autorisieren Sie im selben Bereich erneut; bereits synchronisierte Daten sind davon nicht betroffen. Benötigt der Server für Google einen Proxy, siehe [Proxy und ausgehender Zugriff](projects-network-schedules.md#proxy-and-outbound-access).
