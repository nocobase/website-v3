---
title: "Plateformes de messagerie"
description: "Connectez Slack, Discord, Microsoft Teams, Lark / Feishu, WhatsApp et WeChat customer service à NocoSupport : les clients écrivent dans leurs groupes et discussions habituels, les agents support répondent depuis le ticket et chaque plateforme applique ses propres limites de réponse."
---

De nombreux clients B2B ont l’habitude de vous contacter dans un groupe de discussion partagé. Une fois une plateforme de messagerie connectée, les clients continuent à poser leurs questions dans leur groupe ou leur discussion comme d’habitude, leurs messages deviennent des tickets, les agents support répondent sur le ticket et la réponse repart dans le groupe ou la discussion d’origine.

## Connecter une plateforme

Dans le groupe **Ticket channels** de **System settings › Connections**, choisissez une plateforme, suivez les étapes indiquées sur la page pour créer une application ou un bot sur la plateforme, puis saisissez ses identifiants et enregistrez. Chaque plateforme requiert des identifiants différents :

| Plateforme | Informations à renseigner |
| --- | --- |
| **Slack** | Un jeton de bot (bot token) et un jeton au niveau de l’application (app-level token) |
| **Discord** | Un jeton de bot (bot token) et les identifiants de rôle de votre équipe |
| **Microsoft Teams** | L’ID d’application, le tenant et un secret client |
| **Lark / Feishu** | L’App ID, l’App Secret et l’édition (Feishu ou Lark) |
| **WhatsApp** | L’ID du numéro de téléphone, un jeton d’accès, l’App Secret et l’ID de compte WhatsApp Business utilisé pour lire les modèles de messages |
| **WeChat customer service** (via WeCom) | Le Corp ID, le secret de l’application, le jeton de callback, etc. |

Les identifiants sont stockés chiffrés à l’aide des [clés de chiffrement](deploy-from-source.md#configure-before-going-live). La page de connexion affiche le statut de la connexion (non connecté, connexion en cours, connecté ou échec de connexion) ainsi que les dernières exécutions. Pour les plateformes nécessitant une adresse de callback, la page fournit l’adresse à renseigner sur la plateforme.

Une fois connectée, la plateforme apparaît sous **Support › Channels** dans la barre latérale. Un nouveau groupe ou client doit d’abord être [associé à une entreprise](channels.md#bind-groups-and-chats) avant que ses messages ne deviennent des tickets.

## Comment les clients posent leurs questions

| Plateforme | Comment ouvrir un ticket |
| --- | --- |
| **Slack**, **Discord** | Mentionner le bot avec @ dans un canal associé à une entreprise |
| **Microsoft Teams** | Mentionner le bot avec @ dans un canal associé à une entreprise ; seuls les canaux sont pris en charge |
| **Lark / Feishu** | Dans un groupe thématique, chaque nouveau sujet crée un ticket ; dans un groupe de discussion, mentionner le bot avec @ |
| **WhatsApp** | Le client envoie un message directement à votre numéro ; les messages suivants poursuivent le même ticket |
| **WeChat customer service** | Le client envoie un message via WeChat customer service |

Lorsqu’une personne écrit dans un groupe, le système recherche un contact portant ce nom au sein de l’entreprise et crée un nouveau contact s’il n’en trouve aucun. Le ticket est enregistré au nom de la personne qui a effectivement posé la question.

![La liste des groupes Lark / Feishu, indiquant l’entreprise associée à chaque groupe et ses tickets, avec un groupe en attente d’association](https://static-docs.nocobase.com/v3/apps/support/channels-feishu.webp)

## Limites de réponse

Certaines plateformes encadrent le moment où une entreprise peut répondre. La zone de réponse indique si vous pouvez encore répondre et combien de messages vous pouvez encore envoyer, et explique la raison lorsqu’une réponse ne peut pas être remise.

<span id="whatsapp"></span>
### WhatsApp

Vous pouvez répondre librement dans les 24 heures suivant le dernier message du client. Passé ce délai de 24 heures, **Reply** dans la zone de réponse est remplacé par **Send a template**, et vous ne pouvez envoyer que des modèles de messages de catégorie `UTILITY` approuvés dans le tableau de bord Meta. Les modèles sont synchronisés toutes les heures, et vous pouvez aussi cliquer sur **Sync now** dans les paramètres WhatsApp. Meta facture selon la catégorie du modèle.

Une application Meta ne disposant que d’une seule adresse de callback, ne partagez pas la même application avec un autre système (tel que NocoCRM).

<span id="wechat-customer-service"></span>
### WeChat customer service

Vous ne pouvez plus répondre 48 heures après le dernier message du client, et vous pouvez envoyer au maximum 5 réponses avant que le client n’écrive à nouveau.

<span id="lark--feishu"></span>
### Lark / Feishu

Seules les réponses sur Lark / Feishu peuvent inclure des pièces jointes. Lorsqu’une réponse sur une autre plateforme comporte des pièces jointes qui ne peuvent pas être envoyées, une note est ajoutée sous la réponse.

## Accusés de réception

Les paramètres de chaque plateforme de messagerie incluent des **Preset replies** : des messages fixes que le bot envoie aux clients à des moments précis. Chacun existe en 12 langues et est envoyé dans la langue du client, ou en anglais si sa langue ne peut pas être déterminée :

| Message | Moment d’envoi |
| --- | --- |
| **New ticket confirmation** | Lorsque **Send the new ticket confirmation** est activé, envoyé lors de la création d’un nouveau ticket, avec `{{number}}` remplacé par le numéro du ticket |
| **Not yet recognised** | Envoyé à une personne qui écrit pour la première fois et n’est pas encore associée à une entreprise |
| **Attachments not sent** | Ajouté sous une réponse lorsque ses pièces jointes ne peuvent pas être envoyées |

## Déconnexion

La déconnexion supprime les identifiants enregistrés ; les clients et les tickets existants sont conservés. Tant que la plateforme est déconnectée, les messages clients ne sont plus reçus et les réponses aux tickets ne peuvent plus être envoyées ; vous devrez saisir à nouveau les identifiants pour vous reconnecter.

Lorsqu’un groupe a été dissous, utilisez **Remove** dans la liste des groupes de la barre latérale : les messages en attente et les réponses non encore envoyées sont abandonnés, tandis que les tickets et leurs chronologies sont conservés.
