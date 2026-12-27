---
title: "Insights"
description: "La page Insights de NocoSupport : rapports sur le volume de tickets, les délais de réponse et de résolution ainsi que le taux de respect des SLA, principaux problèmes signalés par plusieurs tickets, et thèmes résumés chaque semaine."
---

**Insights** synthétise l’activité de votre équipe support et les questions de vos clients. Ouvrez **Insights** dans la barre latérale ; la page comporte trois onglets : **Report**, **Top issues** et **Themes**. Par défaut, seuls les superviseurs peuvent ouvrir Insights.

## Rapport

Choisissez la période (**Period** : 7, 30 ou 90 derniers jours) et la granularité (**Granularity** : par jour ou par semaine) :

| Indicateur | Description |
| --- | --- |
| **Open tickets** | Nombre de tickets qui ne sont pas encore terminés |
| **First response**, **Resolution time** | Médiane calculée sur les tickets créés au cours de la période ; le délai de résolution exclut le temps mis en pause en attente du client |
| **SLA met** | Part des SLA respectés sur la période et nombre de tickets en dépassement |
| **Ticket volume** | Tickets créés, clôturés et rouverts chaque jour ou chaque semaine |
| **Response and resolution times** | Évolution des médianes de délai de première réponse et de délai de résolution |
| **When tickets come in** | Tickets créés par tranche horaire de la semaine ; plus la couleur est foncée, plus le volume est élevé |
| **Breakdown** | Répartition des tickets créés sur la période par entreprise, niveau de service, étiquette, canal, priorité ou responsable (jusqu’à 10 éléments) |
| **Past SLA** | Tickets non terminés dont le SLA est dépassé, classés par échéance la plus ancienne |

![Le rapport Insights, présentant les indicateurs clés, le volume de tickets, les délais de réponse et de résolution, ainsi que la répartition horaire des tickets](https://static-docs.nocobase.com/v3/apps/support/insights.webp)

<span id="top-issues"></span>
## Principaux problèmes

Cette vue présente les problèmes à l’origine des tickets créés sur la période : les tickets liés à une même tâche et les tickets regroupés par [Trouver les tickets liés au même problème](triage-and-grouping.md#find-the-same-problem). Ils sont triés selon le nombre de nouveaux tickets sur la période, avec pour chacun le nombre de tickets et d’entreprises concernés ainsi que le nombre de tickets encore ouverts.

Un problème signalé par un seul ticket n’apparaît pas ici.

<span id="themes"></span>
## Thèmes

**Weekly insights** s’exécute une fois par semaine et récapitule les tickets de la semaine : comparaison du volume avec la semaine précédente, grands thèmes abordés dans les tickets et clients ayant envoyé plus de deux fois plus de tickets que d’habitude. La synthèse ne s’exécute pas si aucun nouveau ticket n’a été créé durant la semaine.

Weekly insights est une capacité de l’Agent qui nécessite l’activation de l’Agent et de cette capacité ; consultez [La page Agent](agents.md#capabilities). Ce qu’elle rédige est réservé à votre équipe.
