---
title: "Personnalisation"
description: "Ce que vous pouvez ajuster dans NocoSupport sans modifier le code — services, tags, règles d'attribution, règles de tickets, accusés de réception, contexte et skills de l'Agent, rôles — et par où commencer lorsqu'une modification du code est nécessaire."
---

De nombreux ajustements ne nécessitent aucune ligne de code : vous les effectuez directement dans l'interface, ils sont enregistrés en base de données et sont conservés tels quels lors des mises à niveau. Vérifiez d'abord si les options suivantes répondent à votre besoin.

## Ajuster dans l'interface

| Ce que vous souhaitez ajuster | Où le faire |
| --- | --- |
| Les services que vous proposez, les horaires de travail et les objectifs par priorité | **System settings › Service catalog** ; consultez [Services et SLA](services-and-sla.md) |
| Les catégories de tickets | **Tags** ; consultez [Configuration métier](settings.md#tags) |
| À qui les nouveaux tickets sont attribués | **Assignment rules** ; consultez [Configuration métier](settings.md#assignment-rules) |
| Le délai de réouverture, le rappel et la clôture automatique des tickets en attente du client | **System settings › Ticket rules** ; consultez [Règles de tickets](ticket-rules.md) |
| Le nom, le logo, la langue par défaut et le thème | **System settings › Appearance** |
| La priorité associée à chaque niveau d'impact choisi par le client | **Manage** sur la carte **Customer portal** de la page **Connections** ; consultez [Priorité](tickets.md#priority) |
| Le texte des accusés de réception | Paramètres de chaque canal ; consultez [Accusés de réception](settings.md#acknowledgements) |
| Ce que l'Agent connaît de votre entreprise, de vos produits et de vos politiques | **Background** sur la page Agent ; consultez [La page Agent](agents.md#basics) |
| La manière dont l'Agent travaille et le ton de ses réponses | **System settings › AI › Skills** ; consultez [Skills](agents.md#skills) |
| Les capacités activées et le niveau des réponses automatiques | Les capacités sur la page Agent ; consultez [Réponses automatiques](auto-reply.md) |
| Qui peut faire quoi | **System settings › Roles & permissions** ; consultez [Rôles et permissions](roles-and-permissions.md) |
| Quels tickets sont poussés vers les groupes de votre équipe | **System settings › Ticket push** ; consultez [Ticket push](ticket-push.md) |
| Le contenu du Help center | **Knowledge** dans la barre latérale ; consultez [Base de connaissances](knowledge.md) |

Après avoir modifié un skill, vérifiez son effet à l'aide des [évaluations](evaluations.md).

## Modifier le code

Lorsque vous avez besoin de nouveaux champs, pages, canaux ou capacités d'Agent, il faut modifier le code. Nous recommandons de confier la tâche à un agent de code dans le dossier de NocoSupport ; formulez simplement l'objectif métier avec précision, par exemple :

- « Ajouter un champ "Version concernée" aux tickets, sélectionnable par les clients lors de la soumission sur le portail, et l'afficher sur la page du ticket ainsi que dans la liste. »
- « Ajouter un canal qui connecte notre propre système de chat en direct. »
- « Ajouter le nombre de tickets traités par chaque agent support dans les Insights hebdomadaires. »

L'agent lit les conventions dans `AGENTS.md` et `.agents/rules/`, identifie les éléments à modifier et ajoute les migrations, les permissions, les textes traduits et les tests. Pour la structure du code et les commandes courantes, consultez [Vue d'ensemble du développement](development.md).

Lorsque vous apportez des modifications, gardez à l'esprit les points suivants :

- **Textes** : tous les textes d'interface se trouvent dans `client/locales/`, et les 12 langues doivent être renseignées.
- **Permissions** : les nouveaux objets métier et actions doivent être déclarés dans l'éditeur de rôles, avec des permissions par défaut adaptées aux rôles **Agent** et **Supervisor**.
- **Agent** : tout ce qui est rédigé à destination des clients suit le skill `customer-voice` ; une nouvelle capacité nécessite son propre skill, son propre interrupteur et son propre jeu d'évaluation.
- **Données** : si une nouvelle table métier contient des données de démonstration, veillez à ce que leur réinitialisation la prenne également en compte.

## Faciliter les mises à niveau ultérieures

Placez vos personnalisations dans de nouveaux fichiers autant que possible, modifiez le moins possible les gros fichiers upstream, et commentez la raison de chaque modification. Vous réduirez ainsi les conflits lors de la fusion des nouvelles versions de NocoSupport ; consultez [Mise à niveau](upgrading.md).
