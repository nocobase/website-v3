---
title: Die Arbeit des Agenten abnehmen
metaDescription: "Am Beispiel eines „Benötigt bis“-Datums bei Geräteanträgen: Spielen Sie den Ablauf selbst mit Bestandsdaten durch und geben Sie das Ergebnis bei Fehlern mit Reproduktionsschritten und erwartetem Verhalten zurück."
---

In diesem Kapitel ergänzen Sie ein „Benötigt bis“-Datum bei Geräteanträgen und spielen den gesamten Ablauf aus Abnahme und Rückgabe zur Nachbesserung durch.

## 1. Die Anforderung stellen

```prompt
Füge Geräteanträgen ein optionales „Benötigt bis“-Datum hinzu. Es darf nicht vor heute liegen und wird in der Liste sowie in den Details angezeigt. Bereits eingereichte Anträge bleiben leer.
```

## 2. Das Geschäftsszenario selbst durchspielen

Melden Sie sich als Alice an und öffnen Sie **Device requests**:

![Alte Anträge zeigen 1970, und neue Anträge enthalten zusätzlich eine Uhrzeit](https://static-docs.nocobase.com/20261030-itam-lite-accept-needed-by-wrong.webp)

Zwei Probleme fallen auf:

- Die älteren Anträge, die in „Geräteanträge und Freigabe“ sowie „Rollen und Berechtigungen“ eingereicht wurden, haben kein „Benötigt bis“-Datum, zeigen aber trotzdem `Jan 1, 1970, 7:30 AM` an.
- Der neue Antrag zeigt `Nov 6, 2026, 8:00 AM` – also eine zusätzliche Uhrzeit hinter dem Datum.

Verwenden Sie bei der Abnahme stets vorhandene Bestandsdaten und gehen Sie den Arbeitsalltag jeder Rolle durch. Sobald ein Szenario stabil steht, können Sie es vom Agenten in einen Browser-Test umwandeln lassen; siehe [Testing](../core/developing-apps/testing-and-acceptance.md#automated-verification-with-playwright).

## 3. Zur Überarbeitung zurückgeben

Geben Sie die Arbeit immer dann zurück, wenn ein Abnahmekriterium nicht erfüllt ist, Bestandsdaten falsch angezeigt oder verarbeitet werden oder Berechtigungen nicht stimmen. Nennen Sie dabei stets Reproduktionsschritte und das erwartete Ergebnis:

```prompt
Das „Benötigt bis“-Datum wird falsch dargestellt:
1. Unter „Device requests“ von Alice zeigen alte Anträge ohne Datum „Jan 1, 1970, 7:30 AM“ an; sie sollen „—“ anzeigen.
2. Ein Antrag mit dem 6. November zeigt „Nov 6, 2026, 8:00 AM“ an; es soll nur das Datum angezeigt werden.
Korrigiere sowohl die Liste als auch die Detailansicht. Prüfe anschließend erneut als Alice und füge Screenshots bei.
```

Der Agent hat eine Formatierungsfunktion ergänzt, die nur das Datum ausgibt und bei fehlendem Datum „—“ anzeigt, und den Typ als nullable deklariert; die neuen Tests laufen in drei Zeitzonen fehlerfrei durch: UTC, Los Angeles und Shanghai. Prüfen Sie erneut:

![Alte Anträge zeigen „—“, und neue Anträge zeigen nur das Datum](https://static-docs.nocobase.com/20261030-itam-lite-accept-needed-by-fixed.webp)

Wählen Sie erneut das gestrige Datum und klicken Sie auf Absenden: Neben dem Datumsfeld erscheint `Choose today or a later date.`. Melden Sie sich als Ben an – das „Benötigt bis“-Datum von Alice erscheint in der Liste.

**Fertig, wenn**: bei einem neuen Antrag das „Benötigt bis“-Datum in Liste und Details nur als Datum angezeigt wird und alte Anträge „—“ zeigen; ein Datum vor heute nicht abgesendet werden kann und direkt am Feld markiert wird; Ben das Datum sehen kann; alle Tests bestehen.
