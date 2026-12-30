---
title: "Suivi des leads"
description: "L’agent Lead follow-up analyse les leads et suggère la prochaine étape. Il propose également comment fusionner les leads en doublon."
---

L’agent **Lead follow-up** lit l’ensemble des informations d’un lead : ses champs, tâches, commentaires, e-mails, messages WhatsApp et fiches associées. Il suggère ensuite la prochaine étape. Il ne modifie jamais rien de lui-même. La suggestion apparaît sous forme de carte dans la chronologie du lead et attend sur la page [To decide](inbox.md) de son responsable.

![Une carte Lead follow-up en attente de décision dans la chronologie d’un lead](https://static-docs.nocobase.com/v3/apps/crm/lead-detail.webp)

## Quand il s’exécute

| Déclencheur | Description |
| --- | --- |
| **A lead is created** | Création via un formulaire, la saisie IA ou le Sales Expert. Les imports et les données de démonstration ne le déclenchent pas. |
| **The daily check** | Nouveaux leads non contactés dans les temps, leads à l’arrêt et leads en nurturing arrivant à échéance de revue |
| **A task is completed** | Une tâche associée au lead est terminée |
| **The customer writes** | L’e-mail du client est synchronisé dans la chronologie du lead, ou 30 minutes se sont écoulées après son dernier message WhatsApp |
| **The company changes** | Quelqu’un modifie le nom de l’entreprise ou le site web du lead |
| **Leads are merged** | Des leads en doublon ont été fusionnés |

Les délais en jours proviennent de [Délais](settings.md#time-limits). Les leads présents dans le [pool de leads](leads.md#the-lead-pool) ne sont pas suivis tant que personne ne les a pris en charge. Pour lancer un suivi manuellement, cliquez sur **Run Lead follow-up** en haut de la fiche du lead. Pour les interrupteurs et les règles de la vérification quotidienne, voir [Gérer les agents](agents.md#automatic-triggers).

<span id="lead-card"></span>
## Carte de lead

| Section | Contenu |
| --- | --- |
| Verdict | **Follow up**, **Nurture**, **Convert** ou **Invalid** |
| **Grade** | Note A, B ou C. La note reste inchangée sauf si un fait nouveau la remet en cause. |
| **Why** et **Reasons** | Les éléments sur lesquels repose le verdict |
| **Edition** | L’édition à recommander, d’après vos [consignes métier](agents.md#business-guidance) |
| **Next step** | Une tâche ou un e-mail : l’action à mener, **To prepare**, **To ask**, ainsi qu’un **Email draft** lorsque la prochaine étape est un e-mail |
| **Since last time** | Ce qui a changé depuis la dernière relance |
| Déclencheur | La raison de cette exécution, par exemple aucun contact depuis 7 jours |

Avant de proposer une relance, l’agent Lead follow-up peut utiliser son modèle pour rechercher l’entreprise sur le web : son activité, ses changements récents et son éventuelle utilisation de vos produits. Il ne recherche jamais de personnes physiques. Pour les modèles compatibles avec la recherche web, voir [Recherche web](agents.md#web-search). La carte affiche **Looked the company up on the web** ; dépliez cette section pour consulter les résultats et leurs sources. Dans **Found on the web** et **Suggested field updates**, cochez les valeurs que vous souhaitez enregistrer.

Pour la gestion générale d’une carte, voir [Traiter les suggestions](agents.md#handle-suggestions). De plus :

- Lorsque la prochaine étape est un e-mail, vous pouvez modifier le brouillon et l’envoyer depuis votre boîte de messagerie, ou l’envoyer vous-même. Rien n’est envoyé tant que vous n’avez pas cliqué sur **Send email**.
- Accepter une conversion ouvre la boîte de dialogue de conversion ; voir [Leads](leads.md#convert-a-lead).

## Fusionner les leads en doublon

Lorsque vous fusionnez des leads en doublon, l’agent Lead follow-up propose les modalités de fusion ; voir [Leads en doublon et fusion](leads.md#duplicate-leads-and-merging). La création d’un lead à partir de texte collé est quant à elle assurée par l’agent [Form capture](form-capture.md#new-lead).

## Ajuster le suivi

- Modifiez les délais à partir desquels un lead est considéré comme « à l’arrêt » ou « à relancer » dans [Délais](settings.md#time-limits).
- Indiquez ce que vous vendez et à quel tarif dans les [consignes métier](agents.md#business-guidance).
- La méthode elle-même est définie dans le skill `lead-follow-up` ; voir [Skills](agents.md#skills).
