---
title: "Assistant de ticket"
description: "Posez vos questions à l’assistant de ticket sur un ticket NocoSupport : il recherche dans la base de connaissances, les autres tickets de l’entreprise et GitHub, rédige des notes internes et ajoute des tags en votre nom, et prépare des brouillons de tâches ou d’issues."
---

**Ticket assistant** est votre espace de conversation avec l’Agent sur un ticket. Cliquez sur **Ticket assistant** à côté de la zone de réponse et saisissez une question, par exemple :

- Cette entreprise a-t-elle déjà rencontré un problème similaire ?
- Transforme ce que nous avons trouvé jusqu’ici en note interne.
- Aide-moi à rédiger un brouillon d’issue GitHub décrivant ce bug.

![L’assistant de ticket ouvert sur un ticket, avec des questions suggérées](https://static-docs.nocobase.com/v3/apps/support/ticket-assistant.webp)

## Ce qu’il sait faire

| Capacité | Description |
| --- | --- |
| Consulter ce ticket | Lit le contenu du ticket, sa chronologie et son résumé |
| Examiner les tickets de cette entreprise | Retrouve les tickets précédents de la même entreprise |
| Rechercher dans la base de connaissances | Recherche et lit les articles de la base de connaissances |
| Lire GitHub | Dans les [dépôts que l’Agent est autorisé à lire](investigation.md#github) : recherche et lit les issues, consulte les versions publiées depuis une version donnée, et recherche et lit le code |
| Rédiger des notes internes, ajouter des tags | Rédige une note interne en votre nom ou ajoute des tags au ticket |
| Rédiger des brouillons de tâches ou d’issues | Prépare un brouillon de tâche ou d’issue sur une plateforme connectée |

Sous chaque réponse, il liste les actions effectuées pour y parvenir, par exemple « A consulté les tickets de cette entreprise » ou « A rédigé une note interne ». Les modifications apportées par l’assistant de ticket portent la mention « (by the ticket assistant) » sur la chronologie.

L’assistant de ticket ne répond jamais au client et ne modifie jamais le statut ni le responsable du ticket.

## Rédiger un brouillon de tâche ou d’issue

Une tâche ou une issue préparée par l’assistant de ticket n’est jamais créée automatiquement : la réponse comporte un bouton **Open New task** (ou le bouton de création d’issue propre à la plateforme). En cliquant dessus, le brouillon est prérempli dans la fenêtre de création, où vous pouvez le vérifier et le modifier avant de confirmer la création. Le brouillon ne mentionne jamais l’identité du client ; seuls le titre et la description que vous confirmez sont envoyés ; consultez [Ce qui est envoyé vers l’extérieur](tasks-and-approvals.md#what-is-sent-out).

Seules les personnes autorisées à traiter le ticket et à créer des tâches peuvent utiliser cette fonction.

## Conversations

Chaque utilisateur peut mener plusieurs conversations sur un même ticket : cliquez sur **New conversation** pour en démarrer une nouvelle, et retrouvez les précédentes dans **All conversations**. Vous seul pouvez voir vos conversations. Pendant que l’assistant répond, vous pouvez cliquer sur **Stop**.

Tapez `/` dans la zone de saisie pour choisir un skill, par exemple `/ticket-investigation` pour relancer une analyse, `/ticket-brief` pour faire le point sur la situation, ou `/reply-draft` pour rédiger un brouillon de réponse.

L’assistant de ticket dispose de son propre interrupteur sur la [page Agent](agents.md#capabilities) ; lorsqu’il est désactivé, son accès n’apparaît plus sur les tickets.
