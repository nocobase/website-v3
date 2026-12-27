---
title: "Canaux et association de groupes"
description: "Vue d’ensemble des canaux de tickets de NocoSupport : les groupes de la page Connections, la façon dont chaque canal crée des tickets et renvoie les réponses, et l’association des groupes et discussions aux entreprises clientes."
---

Les clients peuvent vous contacter via les canaux suivants. Chaque message arrive sur la chronologie du ticket, et toute réponse repart par le canal d’origine du message :

| Canal | Comment les clients soumettent leur demande | Détails |
| --- | --- | --- |
| Customer portal | Se connecter au portail client pour soumettre un ticket et répondre | [Customer portal](customer-portal.md) |
| E-mail | Envoyer un e-mail à votre boîte mail de support | [E-mail](mail.md) |
| Formulaire web | Soumettre une demande depuis la page publique du formulaire | [Formulaire web](web-form.md) |
| Slack, Discord, Microsoft Teams | Mentionner le bot avec @ dans un canal partagé avec vous | [Plateformes de messagerie](chat-platforms.md) |
| Lark / Feishu | Ouvrir un nouveau sujet dans un groupe thématique, ou mentionner le bot avec @ dans un groupe de discussion | [Plateformes de messagerie](chat-platforms.md#lark--feishu) |
| WhatsApp | Envoyer un message à votre numéro | [Plateformes de messagerie](chat-platforms.md#whatsapp) |
| WeChat customer service | Envoyer un message via WeChat customer service de WeCom | [Plateformes de messagerie](chat-platforms.md#wechat-customer-service) |
| API | Le propre système du client appelle l’API | [Accès API](api.md) |

Les agents support peuvent également saisir des tickets manuellement, par exemple pour consigner un appel téléphonique.

## La page Connections

Chaque canal se configure dans **System settings › Connections**. La page est organisée par usage :

| Groupe | Contenu |
| --- | --- |
| **Ticket channels** | Les points d’entrée depuis lesquels les clients peuvent soumettre des tickets : portail client, e-mail, formulaire web, plateformes de messagerie et accès API |
| **Ticket push** | Les bots qui poussent les nouveaux tickets et les tickets en retard vers les groupes de votre équipe ; consultez [Ticket push](ticket-push.md) |
| **Tasks** | GitHub, Linear, Jira et NocoBase Studio, pour créer ou suivre des issues externes ; consultez [Suivre des issues externes](tasks-and-approvals.md#follow-external-issues) |
| **Agent reading** | Les ressources que l’Agent peut uniquement consulter en lecture, comme des dépôts GitHub |

Cliquez sur une carte pour ouvrir la page de la connexion correspondante : le statut et l’interrupteur d’activation figurent en haut, et les onglets ci-dessous donnent accès à la connexion elle-même, à chacune de ses fonctionnalités (discussions, notifications, etc.) ainsi qu’à ses exécutions. La configuration des connexions requiert les permissions de superviseur.

![La page Connections, listant le portail client, l’e-mail, le formulaire web, chaque plateforme de messagerie et l’accès API](https://static-docs.nocobase.com/v3/apps/support/connections.webp)

## Les canaux dans la barre latérale

La section **Support › Channels** de la barre latérale regroupe le traitement quotidien des canaux :

- **Mail** : les e-mails dont le système ne peut pas identifier l’expéditeur attendent l’intervention d’un agent support ; consultez [E-mail](mail.md#waiting-mail).
- **Web form** : les demandes soumises via le formulaire attendent d’être confirmées par un agent support ; consultez [Formulaire web](web-form.md).
- **Discord**, **Slack**, **Teams**, **WhatsApp**, **Feishu / Lark**, **WeChat** : les groupes et discussions de chaque plateforme, ainsi que les groupes en attente d’association. Une plateforme n’apparaît qu’une fois connectée ou lorsqu’elle possède déjà des groupes.

**Mail** et **Web form** n’apparaissent également que lorsqu’ils sont utilisés.

<span id="bind-groups-and-chats"></span>
## Associer des groupes et des discussions

Sur une plateforme de messagerie, un groupe ou une discussion doit être **associé** à une entreprise avant que ses messages ne deviennent des tickets pour cette entreprise. Lorsque le bot est ajouté à un nouveau groupe, ou qu’un nouveau client envoie un message, l’entrée apparaît dans la liste de la plateforme dans la barre latérale avec le statut **Not bound**, et les personnes autorisées reçoivent une notification (**Group waits to be bound**).

Sélectionnez le groupe dans la liste et cliquez sur **Bind** :

1. Choisissez l’entreprise.
2. Si besoin, choisissez un **Default contact**.
3. Une fois enregistré, les messages reçus pendant que le groupe attendait d’être associé deviennent des tickets, et les messages suivants sont traités normalement.

Lorsqu’une personne écrit dans le groupe pour la première fois, le système recherche un contact portant ce nom au sein de l’entreprise et crée un nouveau contact s’il n’en trouve aucun. Vous pouvez modifier ces correspondances dans l’onglet **Channels** de la fiche du contact ; consultez [Entreprises et contacts](customers.md#contacts).

Les groupes de la liste portent le statut **Not bound**, **External** (associé à une entreprise cliente) ou **Internal** (les propres groupes de votre équipe). Vous pouvez utiliser **Change binding**, **Unbind** ou **Remove** pour un groupe dont vous n’avez plus besoin.

L’association de groupes relève du travail quotidien : cette permission peut être accordée séparément aux agents support, sans leur donner le droit de configurer les connexions ; consultez [Rôles et permissions](roles-and-permissions.md).

## Où partent les réponses

Une réponse repart par le canal dont provient le ticket : les réponses par e-mail retournent dans le fil d’e-mails d’origine, les réponses de messagerie dans le groupe ou la discussion d’origine, et pour les tickets issus du portail client ou de l’API, la réponse s’affiche dans le portail et via l’API. Pour un ticket fusionné, vous pouvez choisir par le canal de quel ticket la réponse doit être envoyée ; consultez [Fusionner des tickets](ticket-page.md#merge-tickets).

Lorsqu’une réponse ne peut pas être remise — par exemple parce que la fenêtre de réponse de la plateforme est expirée, que le groupe a été supprimé ou que la boîte mail a été désactivée — la zone de réponse en explique la raison et l’auteur de la réponse est notifié (**Reply not delivered**).

## Accusés de réception

Un nouveau ticket peut déclencher un accusé de réception automatique informant le client que sa demande a bien été reçue et lui communiquant son numéro de ticket. Pour l’e-mail, activez-le dans les paramètres de la boîte mail de support ; pour le formulaire web et chaque plateforme de messagerie, dans leurs paramètres respectifs ; consultez [Accusés de réception](settings.md#acknowledgements).
