---
title: Nutzung und Preise
metaDescription: "Verfolgen Sie den teamweiten KI-Verbrauch über Chat-Agenten, Coding-Agenten sowie Wissens- und Hintergrund-Modellaufrufe in NocoBase 3: mehrdimensionale Auswertungen, CSV-/JSON-Exporte, dynamische Mehrwährungspreise und pauschale Abo-Regeln."
---

**Nutzung und Preise (Usage and pricing)** ist das zentrale KI-Verbrauchsbuch für Ihr Team. Ob der Verbrauch durch **Chat-Agenten** auf Basis von [Modelldienste](models.md), **Coding-Agenten** auf Basis von [Runtimes](runtimes.md) oder Hintergrund-Indexierung und -Inferenz in der Wissensdatenbank entsteht – für jeden Lauf werden Turns, Tokens, Cache-Trefferquote, Dauer und geschätzte Kosten automatisch für Kostenkontrolle und Finanzabstimmung erfasst.

- **Team-Übersicht**: **System settings › AI › Usage** (`/main/settings/usage`, mit den Tabs **Usage** und **Prices**)
- **Persönliche Nutzung**: Reguläre Mitglieder benötigen keine Admin-Rechte – sie sehen ihren eigenen 30-Tage-Verbrauch direkt unter **Personal settings › Agent** (`/main/me/agent`).

![Dashboard unter System settings › AI › Usage mit Datums- und Mehrdimensionsfiltern, Kennzahlen zu geschätzten Kosten und Cache-Trefferquote, täglichem Verlaufsdiagramm und Aufschlüsselung pro Agent](https://static-docs.nocobase.com/v3/manual/foundation/agents/usage-dashboard.webp)

## Mehrdimensionale Auswertungen und Exporte

Im Tab **Usage** schlüsseln Administratoren den Teamverbrauch sowohl operativ als auch finanziell auf:

- **Flexible Zeiträume und 8 Gruppierungsdimensionen**: Standardmäßig die letzten 30 Tage (benutzerdefiniert bis zu 366 Tage), filterbar nach **Agententyp, einzelnem Agenten, Aufrufer und Geschäftsgruppe** und gruppierbar nach **Agent, Caller, Group, Subject, Date, Model, Source oder Agent type**.
- **Teilbare URLs und Exporte**: Aktive Filter werden direkt mit der Seiten-URL synchronisiert, sodass Sie Ansichten als Lesezeichen speichern oder mit der Finanzabteilung teilen können; Berichte lassen sich sauber als **CSV** oder **JSON** exportieren.
- **Eigene Tabelle „Other model use“**: Nicht-Agenten-Aufrufe – wie Embeddings, Reranking in der Wissensdatenbank und geschäftliche Hintergrund-Inferenz – erscheinen in einem eigenen Abschnitt unterhalb der Hauptübersicht, damit Indexierungen die Chat-Agenten-Kosten nicht verzerren.

## Dynamische Preise und Abo-Tarife

Wechseln Sie in den Tab **Prices**, um Preise pro Million Tokens für Eingabe-, Ausgabe- und gecachte Tokens zu pflegen:

- **Live-Neuberechnung der Historie**: Unterstützt gängige Währungen (`USD`, `CNY`, `EUR`, `GBP`, `JPY`, `KRW`, `HKD`, `SGD`). Kosten werden beim Abruf berechnet statt beim Schreiben eingefroren – eine Preisänderung aktualisiert Berichte sofort über alle Zeiträume hinweg.
- **Getrennt nach Quelle + Modell**: Dieselbe Modell-ID wird je Anbieter oder Coding-Tool unabhängig bepreist, was Vermischungen verhindert. Beim Löschen eines alten Modelldienstes bleiben historische Verbrauchsdaten und Preisregeln für Audits erhalten.
- **`$0`-Abo-Schalter und Platzhalter für Coding-Agenten**: Für pauschale Coding-Abonnements (wie Claude-Code- oder Codex-Lizenzplätze) aktivieren Sie bei dem jeweiligen Tool **Subscription (no cost)**, sodass `$0` ausgewiesen wird, während sämtliche Lauf- und Token-Telemetriedaten erhalten bleiben. Coding-Tools unterstützen sowohl exakte Modell-IDs als auch `*`-Platzhalter (z. B. `claude-sonnet-4*`).

## Berechtigungen und Datenschutz

- **Von Anbieter-Schlüsseln entkoppelt**: **Usage** besitzt eigene Ansichts- und Preisverwaltungsrechte, sodass Finanz- oder Abteilungsleitungen Kosten prüfen können, ohne Zugriff auf [Modelldienste](models.md) oder API-Schlüssel zu erhalten.
- **Kennzahlen ohne Einsicht in private Chats**: Das Team-Dashboard aggregiert Verbrauch und Kosten, ohne private Konversationstitel oder Nachrichteninhalte anderer Mitglieder offenzulegen.
- **Nur menschliche Änderungen (`humanOnly`)**: Das Ändern von Preisregeln oder Abo-Schaltern erfordert eine interaktive Browser-Sitzung und ist nicht über API-Schlüssel möglich.

## Weiterführende Dokumentation

- Die erfassten Online-Assistenten kennenlernen: [Geschäfts-Agenten](business-agents.md)
- Modellanbieter hinter Chat-Agenten und Wissensdatenbank verwalten: [Modelldienste](models.md)
- Runtimes für Coding-Agenten und automatische Kontingent-Pausen steuern: [Runtimes](runtimes.md)
- Verstehen, was Hintergrund-Embedding- und Rerank-Aufrufe auslöst: [Wissensdatenbank](knowledge.md)
