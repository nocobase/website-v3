---
title: "Investigation des tickets"
description: "L’investigation des tickets de NocoSupport rassemble les informations utiles avant même qu’un membre du support n’ouvre le ticket, et rédige une note interne sourcée : conclusion, vérifications effectuées, éléments associés et prochaines étapes. En cas de bug, elle consulte également les dépôts GitHub autorisés."
---

Lorsqu’un nouveau ticket arrive et que le tri ainsi que la recherche de tickets similaires sont terminés, l’Agent **mène l’investigation sur le ticket** : il parcourt les sources pertinentes et rédige une note interne. Lorsque le membre du support ouvre le ticket, l’investigation est souvent déjà achevée.

## Ce que l’Agent consulte

| Source | Description |
| --- | --- |
| Ce ticket | Le titre, le contenu et les messages ultérieurs du client |
| Les tickets de la même entreprise | Les autres tickets de l’entreprise créés au cours des 7 derniers jours |
| Tickets similaires | Les tickets regroupés par [Trouver les tickets liés au même problème](triage-and-grouping.md#find-the-same-problem), ainsi que les tâches qui leur sont liées |
| Base de connaissances | Les articles de la base de connaissances et les documents externes |
| Tâches liées et issues externes | Les tâches liées à ce ticket, ainsi que les éléments GitHub, Linear, Jira et NocoBase Studio qu’elles suivent |
| GitHub | Lorsqu’il estime que le problème est un bug : les issues et pull requests, les releases et le code dans les dépôts qu’il est autorisé à lire |

Pour toute source qu’il n’a pas pu consulter, la note précise pourquoi, par exemple que GitHub n’est pas connecté.

## La note d’investigation

Le résultat prend la forme d’une **note interne** sur la chronologie du ticket, invisible pour le client. Elle comprend quatre parties :

- **Conclusion et statut** : l’origine probable du problème.
- **Ce qui a été fait** : les sources qui ont été consultées.
- **Informations associées** : les tickets, articles, issues, releases et extraits de code trouvés, chacun accompagné de sa source cliquable pour vérification. Les conclusions tirées uniquement du code sont signalées séparément et ne sont pas présentées comme des faits confirmés.
- **Prochaines étapes suggérées** : ce que le membre du support devrait faire ensuite, et ce qu’il vaut mieux éviter.

L’investigation se contente d’écrire cette note : elle ne modifie pas le ticket et ne répond pas au client. Pour relancer une investigation, cliquez sur l’icône **Investigation** à côté du titre du résumé.

![Une note d’investigation rédigée par l’Agent sur la chronologie d’un ticket, affichant sa conclusion, son statut et les vérifications effectuées](https://static-docs.nocobase.com/v3/apps/support/tickets.webp)

<span id="github"></span>
## GitHub

Pour que l’investigation puisse lire GitHub, configurez deux éléments :

1. Connectez GitHub dans **System settings › Connections** ; consultez [Suivre des issues externes](tasks-and-approvals.md#connect-a-platform).
2. Sous **Agent reading** sur la connexion GitHub, définissez **Repositories the agent may read** (jusqu’à 10 dépôts). Le jeton doit disposer d’un accès en lecture seule sur Issues et Pull requests ; pour lire le code et les releases, il lui faut également un accès en lecture seule sur Contents.

L’Agent lit exclusivement ces dépôts et n’envoie que les termes de recherche choisis par le modèle à partir du ticket. Il ne transmet jamais le contenu du ticket à GitHub et n’y écrit jamais rien. Le [Ticket assistant](ticket-assistant.md) utilise la même connexion pour lire GitHub.

## Interrupteur et coût

L’investigation des tickets dispose de son propre interrupteur sur la [page Agent](agents.md#capabilities). Elle sollicite le modèle une fois pour chaque nouveau ticket et interroge plusieurs fois la base de connaissances et GitHub au cours de ses recherches, ce qui en fait l’une des capacités les plus consommatrices de l’Agent. La consommation est enregistrée dans **System settings › AI › Usage**.
