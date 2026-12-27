---
title: "Messagerie"
description: "Connectez votre boîte de messagerie à NocoCRM, consultez sur chaque fiche les e-mails échangés avec vos clients et envoyez vos messages, y compris ceux rédigés par l’IA."
---

Chaque utilisateur connecte sa propre boîte de messagerie. Une fois connectée, NocoCRM affiche les e-mails échangés avec un client directement sur sa fiche de lead, de contact, d’entreprise ou d’opportunité, et les agents lisent ces e-mails lors de leurs relances.

## Connecter votre boîte de messagerie

Avant qu’un utilisateur puisse connecter sa boîte, un administrateur sélectionne **Add Provider** dans l’onglet **Providers** de **System settings › Mailboxes**, puis renseigne les serveurs IMAP/SMTP d’un service de messagerie ou configure la connexion via un compte Google ou Microsoft. La connexion par compte Google ou Microsoft nécessite d’enregistrer au préalable un client OAuth auprès de Google ou de Microsoft, dont l’URL de redirection correspond à l’adresse de l’application suivie de `/mail/oauth/callback`, par exemple `https://crm.example.com/main/mail/oauth/callback`.

Pour vous connecter :

1. Ouvrez **Communication › Mailboxes** et sélectionnez **Mail settings** sur la gauche.
2. Sélectionnez **Connect account**, choisissez la date à partir de laquelle importer les messages, puis sélectionnez **Account type**.
3. Connectez-vous avec votre compte Google ou Microsoft ; pour IMAP/SMTP, saisissez votre adresse e-mail et votre mot de passe. De nombreux fournisseurs de messagerie exigent ici un mot de passe d’application.
4. Une fois la connexion établie, choisissez les dossiers à synchroniser.

Vos identifiants sont conservés uniquement sur le serveur. Les boîtes de messagerie sont synchronisées chaque minute.

## La page Mailboxes

**Communication › Mailboxes** offre une boîte de messagerie complète avec dossiers, recherche, brouillons, signatures, modèles et libellés. Le nombre affiché à côté dans le menu indique vos messages non lus.

![La page Mailboxes affichant la boîte de réception d’un compte connecté](https://static-docs.nocobase.com/v3/apps/crm/mail.webp)

## Les e-mails sur une fiche

L’onglet **Mail** d’un lead, d’un contact, d’une entreprise ou d’une opportunité liste les e-mails que vous avez échangés avec ses interlocuteurs :

- un lead ou un contact : les e-mails échangés avec son adresse e-mail ;
- une entreprise : les e-mails échangés avec ses contacts, ainsi que ceux échangés avec des adresses utilisant le domaine de son site web (à l’exception des domaines de messageries publiques) ;
- une opportunité : les e-mails échangés avec ses contacts ; si l’opportunité n’a pas encore de contacts, les e-mails échangés avec les contacts de son entreprise.

![L’onglet Mail d’une opportunité affichant les e-mails échangés avec ses contacts](https://static-docs.nocobase.com/v3/apps/crm/deal-mail.webp)

Après vos propres e-mails, l’onglet liste également les e-mails liés à cette fiche présents dans les boîtes de vos collègues, sous forme de résumés uniquement : seul le propriétaire de la boîte peut les ouvrir. Les échanges apparaissent aussi dans la chronologie de la fiche, et chaque échange d’e-mails compte comme un contact avec le client.

Ouvrez un message pour lire l’intégralité de la conversation et y répondre ; la conversation est alors marquée comme lue. Vous pouvez aussi la marquer comme non lue, la mettre en favori ou la supprimer. **Write email** démarre un nouveau message à destination des interlocuteurs de la fiche. Les e-mails envoyés depuis une fiche y sont consignés comme tâches d’e-mail terminées.

## Envoyer un e-mail rédigé par l’IA

Lorsque [Lead follow-up](lead-follow-up.md) ou [Opportunity follow-up](opportunity-follow-up.md) suggère l’envoi d’un e-mail, sa carte présente un brouillon comprenant **From**, **To**, **Cc**, **Subject** et **Message**. Modifiez-le directement sur la carte ou dans l’éditeur de messagerie, puis envoyez-le depuis votre boîte. Si vous n’avez pas encore connecté de boîte de messagerie, copiez simplement le brouillon.

Le [Sales Expert](assistant.md) peut également inclure un e-mail dans un plan soumis à votre confirmation. Aucun e-mail n’est jamais envoyé sans l’action d’un humain.

## Quels e-mails les agents lisent

Les agents de suivi lisent les e-mails du responsable de la fiche ainsi que ceux des collègues dont les échanges avec le client sont rattachés à la fiche : les dix messages les plus récents échangés avec les interlocuteurs de la fiche au cours des 180 derniers jours, sans les brouillons ni le texte cité. La réponse d’un client arrive sur la fiche en une à deux minutes et déclenche une relance.
