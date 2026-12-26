---
title: "E-mail"
description: "Connectez votre boîte mail de support à NocoSupport via Gmail, Microsoft 365 ou IMAP/SMTP : les e-mails clients deviennent des tickets, les réponses reviennent sur le ticket d’origine, et les e-mails que le système ne peut pas rattacher sont convertis en tickets ou ignorés manuellement."
---

Une fois votre boîte mail de support (par exemple `support@example.com`) connectée à NocoSupport, les e-mails envoyés par les clients deviennent des tickets, leurs réponses s’ajoutent au ticket d’origine et les réponses rédigées par les agents support sur les tickets sont expédiées depuis cette boîte mail.

<span id="connect-a-support-mailbox"></span>
## Connecter une boîte mail de support

Dans le groupe **Ticket channels** de **System settings › Connections**, ouvrez **Email** et ajoutez votre boîte mail de support :

- **Gmail** ou **Microsoft 365** : suivez les instructions à l’écran pour autoriser l’accès.
- **IMAP/SMTP** : renseignez les serveurs et ports IMAP et SMTP, indiquez s’il faut utiliser TLS de bout en bout, puis saisissez le nom d’utilisateur et le mot de passe. Pour **Sent copies**, indiquez si les copies envoyées sont conservées par le serveur de messagerie ou par NocoSupport : les réponses clients étant rattachées aux tickets grâce aux e-mails envoyés, choisissez NocoSupport si votre serveur ne conserve pas les e-mails expédiés via SMTP.

Le système vérifie l’arrivée de nouveaux e-mails toutes les 15 secondes. Chaque boîte mail de support permet également de configurer :

| Paramètre | Description |
| --- | --- |
| **Sender display name** | Le nom d’expéditeur que voient les clients sur les e-mails reçus |
| Valeurs par défaut des nouveaux tickets | Le service, la priorité et les tags par défaut des nouveaux tickets |
| **Ignored senders** | Les e-mails provenant de ces adresses ou domaines ne créent pas de tickets |
| **Send an acknowledgement for new tickets** | Envoie un accusé de réception automatique dès qu’un nouveau ticket est créé ; consultez [Accusés de réception](settings.md#acknowledgements) |

**Mail activity** liste les e-mails reçus et envoyés par cette boîte mail, ainsi que la manière dont chacun a été traité.

## Comment les e-mails deviennent des tickets

- **Nouvel e-mail** : lorsque l’expéditeur est un contact d’une entreprise active, l’e-mail devient un nouveau ticket pour ce contact.
- **Réponse** : lorsqu’il répond à un e-mail d’un ticket, ou que son objet contient un numéro de ticket, il s’ajoute à la chronologie de ce ticket. Un ticket résolu qui reçoit une réponse pendant la période de réouverture est rouvert.
- **Cc** : les destinataires en copie (Cc) de l’e-mail sont enregistrés et conservés lorsque vous répondez.

Les e-mails provenant d’expéditeurs automatiques tels que `noreply` et `mailer-daemon`, ou dont l’objet indique une réponse automatique ou un rejet de livraison, sont filtrés automatiquement et ne créent pas de tickets.

<span id="waiting-mail"></span>
## E-mails en attente

Les e-mails que le système ne sait pas traiter avec certitude arrivent dans **Support › Channels › Mail** dans la barre latérale afin qu’un agent support puisse trancher. Motifs les plus fréquents :

- L’expéditeur est inconnu : l’adresse n’appartient à aucun contact.
- Le contact ne fait plus partie de l’entreprise, ou l’entreprise est inactive.
- L’e-mail auquel il répond n’existe pas dans le système, par exemple si le client a répondu à un message envoyé depuis une boîte personnelle, ou si le numéro de ticket indiqué dans l’objet n’existe pas.
- Le numéro de ticket dans l’objet et le fil de réponse de l’e-mail pointent vers deux tickets différents.
- Le ticket d’origine a dépassé sa période de réouverture.

Sélectionnez un e-mail pour :

- **Create ticket** : choisissez **Add to ticket** (un ticket existant) ou **Create a new ticket**. Sélectionnez l’entreprise et le contact ; si l’expéditeur n’est pas encore enregistré comme contact, vous pouvez créer un **New contact** ou ajouter cette adresse à un contact existant.
- **Ignore mail** : choisissez ce qu’il faut **Ignore** : cet e-mail uniquement, tous les e-mails provenant de cette adresse ou tous les e-mails provenant de ce domaine. Les e-mails ignorés passent dans « Ignored », et vous pouvez les traiter de nouveau à tout moment.

Les e-mails ayant rencontré une erreur lors de leur traitement sont réessayés automatiquement à chaque relevé de la boîte mail ; vous pouvez aussi cliquer sur **Retry**.

![E-mails en attente, chacun indiquant la raison pour laquelle il n’est pas devenu un ticket](https://static-docs.nocobase.com/v3/apps/support/pending-mail.webp)

## Réponses

Lorsqu’un agent support répond sur un ticket, l’e-mail est envoyé depuis cette boîte mail de support dans le fil d’e-mails d’origine, et il suffit au client d’y répondre. Une réponse dont l’envoi échoue est signalée sur le ticket et peut être renvoyée, et l’auteur de la réponse est notifié (**Reply not delivered**).

Une fois une boîte mail de support désactivée, il n’est plus possible de répondre par e-mail aux tickets qui en dépendent, et la zone de réponse l’indique.
