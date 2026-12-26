---
title: "WhatsApp"
description: "Connectez vos numéros WhatsApp Business à NocoCRM, associez les conversations aux leads et aux contacts, et répondez directement depuis le CRM."
---

NocoCRM reçoit les messages envoyés à vos numéros WhatsApp Business, associe chaque conversation à un lead ou à un contact et permet à votre équipe de répondre dans la fenêtre de 24 heures de WhatsApp. Les agents lisent également ces conversations lors de leurs relances.

![La page WhatsApp affichant les conversations en attente de réponse](https://static-docs.nocobase.com/v3/apps/crm/whatsapp.webp)

<span id="connect-a-number"></span>
## Connecter un numéro

Un administrateur connecte les numéros via une application Meta :

1. Ouvrez **System settings › WhatsApp**.
2. Dans l’onglet **Setup**, saisissez l’**App secret** de l’application Meta et enregistrez.
3. Dans l’onglet **Numbers**, sélectionnez **Add number**, renseignez **Phone number ID**, **WhatsApp Business Account ID** et **Access token**, puis choisissez le **Connection mode** :
   - **Coexistence** (recommandé) : le numéro reste actif dans l’application WhatsApp Business sur le téléphone. Les réponses envoyées depuis l’application mobile sont synchronisées dans le CRM, et les conversations antérieures sont importées une fois.
   - **Cloud API only** : le numéro ne peut plus être utilisé dans l’application mobile.
4. De retour dans **Setup**, sous **Webhook**, copiez **Callback URL** et **Verify token** dans l’application Meta et abonnez-vous à `messages`. Pour un numéro en mode coexistence, abonnez-vous également à `smb_message_echoes` et `history`.

Vous pouvez connecter plusieurs numéros. La liste affiche la note de qualité de chaque numéro, sa limite d’envoi et sa dernière réception ; **Check** teste sa connexion. La section **Processing** de l’onglet **Setup** indique si les événements reçus sont bien traités et vous permet de relancer ceux qui ont échoué. Un numéro associé à des conversations ne peut pas être supprimé. S’il s’agit uniquement d’un numéro de test, un administrateur peut d’abord sélectionner **Delete conversation** dans le menu de chaque conversation, puis supprimer le numéro. Une conversation supprimée ne peut pas être récupérée : ne réalisez jamais cette opération sur de vraies conversations clients.

![La page WhatsApp dans System settings, listant les numéros connectés](https://static-docs.nocobase.com/v3/apps/crm/whatsapp-settings.webp)

## Associer les conversations aux fiches

Lorsque le numéro de téléphone d’un client correspond exactement à un lead ou à un contact, la conversation est associée automatiquement. Les autres conversations apparaissent sous **Unlinked**. Ouvrez l’une d’elles pour :

- **Link to record** : associer la conversation à un lead ou à un contact. Les messages d’un contact s’affichent également sur son entreprise et ses opportunités.
- **New lead** : créer un lead à partir de la discussion et l’y associer.
- **Not a customer** ou **Mark as spam**, et **Restore** pour annuler l’une ou l’autre action.

Si vous utilisez plusieurs numéros, filtrez la liste par numéro à l’aide de **All numbers**.

## Répondre

Dans les 24 heures suivant le dernier message du client, vous pouvez saisir une réponse ou joindre un fichier jusqu’à 20 Mo. La zone de réponse indique le temps restant dans la fenêtre, et chaque message affiche s’il a été envoyé, remis et lu. Pour répondre, il faut disposer de la permission **Send WhatsApp messages**, attribuée aux deux rôles commerciaux.

Tant que personne n’a répondu, la conversation affiche **Awaiting reply** ainsi que le nombre de messages reçus depuis la dernière réponse de l’équipe.

## WhatsApp sur une fiche

L’onglet **WhatsApp** d’un lead, d’un contact, d’une entreprise ou d’une opportunité affiche ses conversations, et le compteur sur l’onglet indique le nombre de messages. Lorsqu’il y a plusieurs contacts, passez de l’un à l’autre en haut de la vue. **Open conversation** ouvre la conversation pour y répondre. Chaque conversation ajoute une ligne à la chronologie et compte comme un contact avec le client.

![L’onglet WhatsApp d’une entreprise affichant la conversation d’un contact](https://static-docs.nocobase.com/v3/apps/crm/company-whatsapp.webp)

30 minutes après le dernier message du client, le lead et les opportunités en cours du client font l’objet d’une relance ; voir [Suivi des leads](lead-follow-up.md) et [Suivi des opportunités](opportunity-follow-up.md). Les agents de suivi lisent jusqu’à 30 messages des 180 derniers jours.

Les personnes autorisées à consulter une fiche peuvent consulter ses conversations. Les conversations non associées (**Unlinked**) sont visibles par toute personne pouvant ouvrir la page WhatsApp.

## Pas encore pris en charge

- L’envoi de messages modèles (templates) en dehors de la fenêtre de 24 heures. Avec un numéro en mode coexistence, répondez plutôt depuis le téléphone.
- L’envoi de messages à un client identifié uniquement par un nom d’utilisateur.
- L’affectation d’une conversation à une personne en particulier, ainsi que les notifications de nouveaux messages.
