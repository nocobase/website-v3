---
title: "Wissenslücken"
description: "NocoSupport erfasst Fragen, die die Wissensdatenbank beim Entwerfen einer Antwort nicht beantworten konnte, und schlägt vor, welcher Artikel ergänzt werden sollte und was darin stehen muss."
---

Wenn der Agent [eine Antwort entwirft](summary-and-drafts.md#draft-a-reply) und die Wissensdatenbank keine Antwort auf die Frage der Kundin oder des Kunden liefert, erfasst er die Frage als **Knowledge gap** (Wissenslücke). Sobald Sie die Antwort in der Wissensdatenbank ergänzen, kann beim nächsten Mal direkt ein Antwortentwurf für dieselbe Frage erstellt werden.

## Die Seite Knowledge gaps

Öffnen Sie **Knowledge gaps** in der Seitenleiste. Unter **Open** werden die noch nicht geschlossenen Lücken aufgeführt – jede Zeile zeigt die Frage (**Question**), das zugehörige Ticket (**Ticket**) und den Zeitpunkt der Erfassung (**Found**). Unter **Resolved** stehen die bereits behobenen Wissenslücken samt der Information, wer sie wann als erledigt markiert hat.

Nachdem Sie die Antwort in der Wissensdatenbank ergänzt haben, klicken Sie auf **Mark resolved**. Falls der Inhalt noch unvollständig war, können Sie die Wissenslücke über **Reopen** wieder öffnen.

![Die Seite Knowledge gaps mit offenen Fragen und der Empfehlung, was ergänzt werden sollte](https://static-docs.nocobase.com/v3/apps/support/knowledge-gaps.webp)

<span id="advice-on-what-to-add"></span>
## Empfehlung zur Ergänzung

Öffnen Sie eine Wissenslücke und klicken Sie auf **Get advice**. Der Agent durchsucht die Wissensdatenbank und ermittelt, wohin die Frage gehört:

| Bereich | Inhalt |
| --- | --- |
| **Where it belongs** | Welcher Abschnitt eines bestehenden Artikels ergänzt werden sollte, ob ein interner Artikel in einen öffentlichen umgearbeitet werden kann oder ob ein neuer öffentlicher bzw. interner Artikel sinnvoll ist |
| **What it should answer** | Die konkreten Punkte, die der Artikel beantworten muss |
| **Text you can use** | Ein ausformulierter Textvorschlag, den Sie direkt in den Artikel übernehmen können. Liegt im Ticket noch keine bestätigte Antwort vor, wird kein Text vorgeschlagen |
| **Still to find out** | Offene Punkte, die vor dem Schreiben noch mit Kolleginnen und Kollegen geklärt werden sollten |

Klicken Sie auf den Link, um den zu ergänzenden Artikel direkt zu öffnen oder einen neuen Artikel zu verfassen. Wenn Sie mit dem Vorschlag nicht zufrieden sind, klicken Sie auf **Ask again**.

Für die Empfehlung muss der Agent aktiviert sein und auf der [Agent-Seite](agents.md) die Fähigkeit **Knowledge gap advice** eingeschaltet sein.

## Zusammen mit Insights lesen

Wissenslücken zeigen, wo der Agent keine Antwort finden konnte, während [Insights](insights.md) aufzeigt, wonach Kundinnen und Kunden in letzter Zeit am häufigsten gefragt haben. Betrachten Sie beides gemeinsam, um zu entscheiden, welche Artikel Sie zuerst ergänzen sollten.
