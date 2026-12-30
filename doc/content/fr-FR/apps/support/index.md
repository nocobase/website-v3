---
title: "Qu’est-ce que NocoSupport ?"
description: "NocoSupport est un système open source de tickets support basé sur NocoBase 3, conçu pour les entreprises B2B. Les tickets proviennent de l’e-mail, du portail client, du formulaire web, de l’API et des messageries déjà utilisées par vos clients. L’Agent trie, enquête et rédige des brouillons de réponse, et votre équipe décide de ce qui est envoyé."
---

<figure class="crm-banner support-banner">
<div class="cb-text">
<img src="https://static-docs.nocobase.com/v3/apps/support/nocosupport-logo.svg" alt="NocoSupport" width="167" height="22">
<p><span>Le système de tickets support</span><span><b>conçu pour humains et agents</b></span></p>
</div>
<img class="cb-art" src="https://static-docs.nocobase.com/v3/apps/support/nocosupport-banner.svg" alt="" width="640" height="340">
</figure>

NocoSupport est un **système open source de tickets support** basé sur NocoBase 3, conçu pour les entreprises dont les clients sont des professionnels (B2B). Les tickets proviennent de l’e-mail, du portail client, du formulaire web, des propres systèmes de vos clients et des messageries qu’ils utilisent déjà. Les échéances de chaque ticket suivent le service souscrit par le client, et chaque réponse repart par le canal d’origine du ticket.

## Comment l’Agent et les humains se partagent le travail

| L’Agent | Votre équipe |
| --- | --- |
| Ajoute des tags et définit la priorité dès l’arrivée d’un nouveau ticket, et repère les tickets des 30 derniers jours qui signalent le même problème | Les ajuste si nécessaire, ou indique qu’un ticket ne relève pas du même problème |
| Consulte les tickets récents de la même entreprise, les tickets similaires, la base de connaissances, les tâches liées et les dépôts GitHub que vous autorisez, puis rédige une note d’investigation en citant ses sources | Lit les conclusions et décide de la marche à suivre |
| Résume en deux phrases ce que demande le client, qui doit agir et quelle est la prochaine étape | Passe à l’étape suivante |
| Rédige un brouillon de réponse à partir de la base de connaissances, des notes internes et des résultats de l’investigation, en précisant ses sources | L’envoie tel quel, le modifie avant envoi ou le rejette |
| Répond aux questions que la base de connaissances permet déjà de traiter et transmet le reste à votre équipe | L’exécute d’abord en mode essai, puis active l’envoi direct dès que le niveau de qualité attendu est atteint |
| Traduit les messages des clients dans votre langue, et vos réponses dans celle du client | Vérifie la traduction avant envoi |
| Récapitule chaque semaine les demandes récurrentes des clients et consigne les questions auxquelles il n’a pas pu répondre | Enrichit la base de connaissances |

L’Agent ne lit que ce que vous l’autorisez à lire. Aucun message destiné à un client n’est envoyé tant qu’un humain ne clique pas sur envoyer, à l’exception des réponses automatiques une fois celles-ci activées après validation du niveau de qualité.

## Ce que couvre NocoSupport

- **Tickets** : [tickets et statuts](tickets.md), [traiter un ticket](ticket-page.md), [SLA](services-and-sla.md) adapté à chaque service et attribution automatique.
- **Clients** : [entreprises et contacts](customers.md), services qu’elles ont souscrits et [portail client](customer-portal.md) permettant aux clients de soumettre et suivre leurs tickets.
- **Collaboration** : [tâches](tasks-and-approvals.md), [validations](approvals.md), [suivi d’issues sur GitHub, Linear, Jira et NocoBase Studio](tasks-and-approvals.md#follow-external-issues) et [Inbox](inbox.md).
- **Connaissances** : [base de connaissances](knowledge.md), [Knowledge gaps](knowledge-gaps.md) et [Insights](insights.md).
- **IA et Agent** : la [page Agent](agents.md), avec [tri et tickets similaires](triage-and-grouping.md), [investigation de tickets](investigation.md), [résumés et brouillons de réponse](summary-and-drafts.md), [réponse automatique](auto-reply.md), [assistant de ticket](ticket-assistant.md), [traduction](translation.md) et [évaluations](evaluations.md).
- **Canaux** : [e-mail](mail.md), [formulaire web](web-form.md), [Slack, Discord, Teams, Lark / Feishu, WhatsApp et le service client WeChat](chat-platforms.md), [accès API](api.md) et [Ticket push](ticket-push.md), qui publie les nouveaux tickets et les tickets en retard dans les groupes de messagerie de votre équipe. Pour une vue d’ensemble, consultez [Canaux et liaison de groupes](channels.md).
- **Administration** : [rôles et permissions](roles-and-permissions.md), [configuration métier](settings.md), [règles de tickets](ticket-rules.md) et [données de démonstration](demo-data.md).

Depuis n’importe quelle page, appuyez sur ⌘K (Ctrl+K sous Windows) pour rechercher des tickets, tâches, validations, entreprises et contacts par numéro, titre ou nom.

NocoSupport fonctionne sur votre propre serveur, utilise les modèles d’IA de votre choix et son interface est disponible en 12 langues. Comme il s’agit d’une application NocoBase, vous pouvez la faire évoluer dans [Studio](../../studio/index.md) ou avec un agent de code, comme n’importe quelle autre application NocoBase. Consultez [Vue d’ensemble du développement](development.md).

## Essayer en ligne

La [démo en ligne](https://solutions.nocobase.com/support/) exécute NocoSupport avec des données de démonstration. Elle vous connecte automatiquement à l’ouverture ; les données sont en lecture seule et réinitialisées chaque jour.

Pour déployer votre propre instance NocoSupport, consultez [Démarrer](get-started.md).
