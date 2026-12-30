---
title: "Vue d’ensemble et rapports"
description: "Repérez ce qui requiert votre attention dans l’Overview de NocoCRM, et consultez le pipeline, la performance et les prévisions dans Reports."
---

<span id="overview"></span>
## Vue d’ensemble

**Overview** est la première page que vous voyez. Elle propose un champ pour poser une question au [Sales Expert](assistant.md), accompagné d’un maximum de trois questions suggérées tirées de vos données, ainsi que vos **Recent conversations** avec lui.

![La page Overview, avec la zone de question, Recent conversations et Needs attention](https://static-docs.nocobase.com/v3/apps/crm/overview.webp)

**Needs attention** recense ce qui prend du retard parmi les fiches auxquelles vous avez accès :

| Carte | Ce qu’elle compte |
| --- | --- |
| **New leads** | Nouveaux leads qui n’ont encore fait l’objet d’aucun suivi |
| **Lead pool** | Leads sans responsable, que chacun peut [récupérer](leads.md#the-lead-pool) |
| **Stalled leads** | Leads sans contact au-delà du seuil d’inactivité et sans aucune action planifiée |
| **Quiet companies** | Entreprises non contactées au-delà du seuil d’inactivité |
| **Stalled opportunities** | Opportunités sans contact au-delà du seuil d’inactivité et sans aucune action planifiée |
| **Closing soon** / **Past close date** | Opportunités dont la date de clôture prévue est proche ou dépassée |
| **No contacts** | Entreprises sans aucun contact |
| **No contact details** | Contacts ne disposant ni d’un numéro de téléphone ni d’une adresse e-mail |
| **To submit** | Vos brouillons de validation et vos demandes retirées |

Cliquez sur une carte pour ouvrir les fiches correspondantes. Modifiez le nombre de jours dans [Délais](settings.md#time-limits).

<span id="reports"></span>
## Rapports

**Reports** synthétise les chiffres, pour vos propres fiches (**Mine**) ou pour l’ensemble de l’équipe (**All**).

![La page Reports, présentant les indicateurs clés, la performance commerciale et l’entonnoir d’opportunités](https://static-docs.nocobase.com/v3/apps/crm/reports.webp)

| Section | Contenu |
| --- | --- |
| **Key figures** | **Open pipeline**, **Weighted pipeline** (montants multipliés par la probabilité de gain de chaque étape), **Won this month**, **New leads this month** |
| **Sales performance** | **Lead conversion rate**, **Win rate**, **Customers**, **Opportunity funnel** |
| **Revenue and forecast** | Opportunités gagnées sur les six derniers mois ; prévisions pour le mois ou le trimestre en cours (**Won**, **Commit**, **Weighted**, **Best case**) ; évolution des gains et des pertes |
| **This month** | Ce qui a été converti, terminé, résilié, validé et refusé ce mois-ci |
| **Losses and pace** | Pertes des 90 derniers jours, opportunités en pause, cycle de vente et temps passé par les opportunités dans chaque étape |
| **Lead sources** | Performance de chaque source |
| **Team** | Montant du pipeline par commercial, opportunités gagnées, nouveaux leads, fiches en sommeil et tâches en retard, ainsi que l’activité de l’équipe sur les quatre dernières semaines |

Chaque chiffre ouvre les fiches qui le composent. **Analyze sales and make a report** démarre une nouvelle conversation en demandant au Sales Expert une analyse rédigée de ces données.
