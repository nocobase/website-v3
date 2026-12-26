---
title: "Company signals"
description: "Der Agent Company signals durchsucht das Web täglich nach Neuigkeiten zu Ihren Kundenfirmen, trägt sie auf der Firmenseite ein und benachrichtigt die zuständigen Vertriebsmitarbeitenden."
---

Der Agent **Company signals** verfolgt Ihre Kundenfirmen im Web, erfasst für den Vertrieb relevante Veränderungen auf der Firmenseite und benachrichtigt die zuständigen Personen. Einzelpersonen werden niemals recherchiert.

## Firmensignale

Der Agent **Company signals** erkennt für eine Firma Signale der Kategorien **Funding**, **Hiring**, **Executives**, **Major news** und **Risk** aus den letzten 30 Tagen – jeweils inklusive der gelesenen Webseiten als Quellen. Routine-Meldungen gelten nicht als Signal.

Die Karte **Signals** in den Firmendetails zeigt das neueste Signal an, und **All signals** öffnet die vollständige Liste. Mit **Dismiss** blenden Sie ein irrelevantes Signal aus, sodass es nicht erneut erscheint.

![Eine Firmenseite mit Kurzbeschreibung, Zeitleiste und Details einschließlich der Signals-Karte](https://static-docs.nocobase.com/v3/apps/crm/company-detail.webp)

Ein neues Signal wird in die Zeitleiste der Firma eingetragen und an die verantwortliche Person der Firma sowie die Verantwortlichen ihrer offenen Deals gemeldet. Signale ändern niemals die Felder der Firma. Ist **The daily check** für [Opportunity follow-up](opportunity-follow-up.md) aktiviert, löst jedes neue Signal außer Stellenausschreibungen (**Hiring**) bei der nächsten Prüfung das Nachfassen für die offenen Deals dieser Firma aus.

## Wann er prüft

- **The daily check**: Sobald ein Administrator den Schalter aktiviert, prüft der Agent täglich um 08:00 Uhr alle Firmen mit offenen Deals sowie Firmen, die jemand mit **Watch** beobachtet – jede Firma höchstens einmal pro Woche und insgesamt höchstens 100 Firmen pro Tag. Den Schalter finden Sie unter [Agenten verwalten](agents.md#automatic-triggers).
- **Watch**: Klicken Sie unter dem Firmennamen auf **Watch**, um die Firma in die tägliche Prüfung aufzunehmen.
- **Check now**: Klicken Sie unter dem Firmennamen auf diese Schaltfläche, um sofort im Web nach der Firma zu suchen.

Nur Personen, die die Firma bearbeiten dürfen, können sie beobachten (**Watch**) oder sofort prüfen (**Check now**).

## Erforderliches Modell

Der Agent **Company signals** sucht mit seinem eigenen Modell im Web, das unter **Settings** auf seiner Seite ausgewählt wird; siehe [Modelle, Skills und Anweisungen](agents.md#models-skills-and-instructions). Welche Modelle im Web suchen können, erfahren Sie unter [Websuche](agents.md#web-search).

Was als Signal gilt, ist im [Skill](agents.md#skills) `company-signals` festgelegt.
