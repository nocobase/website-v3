---
title: Datensatz-Lebenszyklen
metaDescription: "Deklarieren Sie Zustandsautomaten für Datensätze, Übergangsbedingungen, bedingte Verzweigungen, Zeitauslöser, parallele Teilabläufe und Versionsisolierung in NocoBase."
---

**Datensatz-Lebenszyklen (Record lifecycles)** steuern, wie Geschäftsdatensätze – etwa Aufträge, Bestellanforderungen, Tickets oder Verträge – verschiedene Phasen durchlaufen und teamübergreifend koordiniert werden. Jeder Zustand, jeder zulässige Übergang, jede Prüfbedingung und jeder Zeitauslöser wird im Anwendungscode deklariert. Dadurch setzen Benutzeroberfläche, geplante Aufgaben, Geschäfts-Agenten und APIs exakt dieselben Regeln durch und protokollieren jeden Schritt lückenlos.

## Kernfunktionen

NocoBase liefert im Open-Source-Fundament eine Engine für Einzeldatensatz-Lebenszyklen mit; ab der Professional-Edition kommt die Koordination paralleler Teilprozesse hinzu:

![Detail-Drawer eines Kundenauftrags mit Übergangsverlauf des Datensatz-Lebenszyklus von Draft über In approval und Approved bis Shipped inklusive Akteur, Zeitstempel und Notiz pro Schritt](https://static-docs.nocobase.com/v3/manual/foundation/lifecycle-order-detail-v2.webp)

| Funktion | Leistungsumfang |
| --- | --- |
| **Zustandsautomat & Parallelitätsschutz** | Deklariert Phasen, gültige Übergänge und Vorabprüfungen (wer handeln darf und welche Felder erforderlich sind). Bei gleichzeitigen Aktionen auf demselben Datensatz gelingt genau ein gültiger Übergang |
| **Verzweigungen & Nach-Commit-Effekte** | Leitet Datensätze anhand von Feldern wie Betrag oder Kategorie weiter; löst Benachrichtigungen oder externe Synchronisationen erst nach erfolgreichem Commit des Zustands aus, inklusive automatischer Wiederholungen |
| **Zeitauslöser** | Definiert Überfälligkeitsregeln direkt im Lebenszyklus (z. B. 7 Tage nach Versand den Vertrieb erinnern und nach 30 Tagen an die Finanzabteilung eskalieren), ohne separates Cron-Skript |
| **Versionierte Definitionen & Verlauf** | Änderungen an einer Definition stören bereits laufende Datensätze nicht – sie laufen in der Version zu Ende, mit der sie gestartet sind, und jeder Übergang wird protokolliert |
| **Parallele Teilabläufe (Pro+)** | Zerlegt komplexe Phasen in unabhängige Teil-Lebenszyklen (Rechtsprüfung, Finanzprüfung, Fulfillment), schließt den übergeordneten Datensatz nach Regel ab (alle, einer oder Schwellenwert) und übernimmt kooperativen Abbruch sowie Wiederherstellung nach Abstürzen |

## Abgrenzung zu Freigaben und geplanten Aufgaben

- **Datensatz-Lebenszyklen**: Vollständiger Zustandsautomat samt parallelen Teilabläufen von der Erstellung bis zum Abschluss eines Datensatzes.
- **Freigaben**: Menschliche Prüfschritte an einem Datensatz (sequenziell, einstimmig, ein beliebiger Prüfer, Delegation, CC); eine Freigabe kann als einzelne Phase innerhalb eines Lebenszyklus dienen.
- **Geplante Aufgaben**: Wiederkehrende Stapel- oder Synchronisationsjobs (z. B. täglicher Abgleich); siehe [Geplante Aufgaben](schedules.md).

## Datensatz-Lebenszyklus per Coding-Agent hinzufügen

Lebenszyklen benötigen keine starre Administrationsmaske – Ihr Coding-Agent deklariert sie über Skills direkt im Code und rendert Statusanzeigen, verfügbare Aktionen und den Übergangsverlauf unmittelbar auf Ihrer Geschäfts-Detailseite:

```prompt
Füge einen Lebenszyklus für Kundenaufträge hinzu:
- Phasen: Entwurf, Freigabe ausstehend, Freigegeben, Versendet, Bezahlt, Abgeschlossen sowie Stornierung vor dem Versand.
- Aufträge über 100.000 € erfordern zunächst eine Freigabe. Bleibt ein Auftrag 7 Tage nach Versand unbezahlt, erinnere den zuständigen Vertriebsmitarbeiter jeden Werktag um 9:00 Uhr; nach 30 Tagen weise den Auftrag der Finanzleitung neu zu.
- Zeige auf der Auftragsdetailseite die aktuelle Phase, die zulässigen Aktionen und den vollständigen Übergangsverlauf an.
```

Für abteilungsübergreifende parallele Teilabläufe (Pro+) beschreiben Sie einfach die parallelen Zweige und die Abschlussregel:

```prompt
Sobald eine Bestellung eingereicht wird, starte parallele Teilabläufe für die Rechtsprüfung und die Finanzprüfung, die jeweils Überarbeitungen anfordern und erneut einreichen können.
Schalte die Bestellung erst weiter, wenn beide erfolgreich abgeschlossen sind; schlägt eine Prüfung fehl oder wird die Bestellung zurückgezogen, brich den jeweils anderen Zweig ab und zeige den Ausführungsgraphen sowie den Fortschritt der Zweige auf der Detailseite an.
```

## Weiterführende Dokumentation

- Wiederkehrende Hintergrundaufgaben und Warteschlangen: [Geplante Aufgaben](schedules.md)
- Mehrkanal-Benachrichtigungen bei Statusübergängen: [Benachrichtigungen](notifications.md)
- Entwicklerreferenzen: [Entwickeln › Geschäfts-Workflows](../../core/developing-apps/lifecycle.md) · [Lebenszyklus-Koordination](../../core/using-plugins/collaboration/lifecycle-coordination.md)
