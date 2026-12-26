---
title: "Signaux d’entreprise"
description: "L’agent Company signals surveille le web chaque jour pour détecter l’actualité des entreprises de vos clients, la consigne sur la fiche de l’entreprise et notifie les commerciaux concernés."
---

L’agent **Company signals** suit les entreprises de vos clients sur le web, consigne sur la fiche de l’entreprise les événements méritant l’attention d’un commercial et notifie les personnes concernées. Il ne recherche jamais de personnes physiques.

## Signaux d’entreprise

L’agent Company signals détecte pour une entreprise les signaux de type **Funding**, **Hiring**, **Executives**, **Major news** et **Risk** au cours des 30 derniers jours, chacun accompagné des pages web consultées comme sources. Les actualités de routine ne constituent pas un signal.

La carte **Signals** dans les détails de l’entreprise affiche le signal le plus récent, et **All signals** ouvre la liste complète. Cliquez sur **Dismiss** pour écarter un signal sans intérêt : il ne réapparaîtra plus.

![Une fiche d’entreprise avec sa présentation, sa chronologie et ses détails, dont la carte Signals](https://static-docs.nocobase.com/v3/apps/crm/company-detail.webp)

Tout nouveau signal est inscrit dans la chronologie de l’entreprise et notifié au responsable de l’entreprise ainsi qu’aux responsables de ses opportunités en cours. Les signaux ne modifient jamais les champs de l’entreprise. Lorsque **The daily check** est activé pour [Opportunity follow-up](opportunity-follow-up.md), tout nouveau signal autre qu’un recrutement déclenche lors de la vérification suivante un suivi des opportunités en cours de cette entreprise.

## Quand il effectue ses vérifications

- **The daily check** : une fois activé par un administrateur, l’agent vérifie chaque jour à 08 h 00 les entreprises ayant des opportunités en cours et les entreprises que quelqu’un a choisi de suivre via **Watch**, au maximum une fois par semaine par entreprise et jusqu’à 100 entreprises par jour. L’interrupteur se trouve dans [Gérer les agents](agents.md#automatic-triggers).
- **Watch** : cliquez sur **Watch** sous le nom de l’entreprise pour l’ajouter à la vérification quotidienne.
- **Check now** : cliquez sur ce bouton sous le nom de l’entreprise pour lancer immédiatement une recherche web sur celle-ci.

Seules les personnes autorisées à modifier l’entreprise peuvent la suivre (**Watch**) ou lancer **Check now**.

## Modèle requis

L’agent Company signals effectue ses recherches sur le web avec son propre modèle, choisi dans **Settings** sur sa page ; voir [Modèles, skills et instructions](agents.md#models-skills-and-instructions). Pour les modèles compatibles avec la recherche web, voir [Recherche web](agents.md#web-search).

Les critères définissant un signal sont précisés dans le [skill](agents.md#skills) `company-signals`.
