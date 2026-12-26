---
title: "Formulaire web"
description: "Le formulaire web de NocoSupport est une page publique accessible sans compte : les visiteurs renseignent leur nom, e-mail, entreprise et question, un agent support confirme la création du ticket et la conversation se poursuit par e-mail. Vous pouvez y renvoyer par un lien ou l’intégrer à votre site web."
---

**Web form** permet aux personnes ne disposant pas de compte sur le portail client de soumettre également leurs questions : il s’agit d’une page publique de contact support sur laquelle les visiteurs remplissent les champs **Name**, **Email**, **Company**, **Subject** et **How can we help?**, puis valident. Le formulaire ne prend pas en charge les pièces jointes.

![Le formulaire web public, avec les champs nom, e-mail, entreprise, objet et question](https://static-docs.nocobase.com/v3/apps/support/web-form.webp)

## Ouvrir le formulaire

Dans le groupe **Ticket channels** de **System settings › Connections**, ouvrez **Web form** :

1. Dans **Form settings**, choisissez la **Mailbox that answers**. Les personnes qui remplissent le formulaire ne pouvant recevoir de réponses que par e-mail, commencez par [connecter une boîte mail de support](mail.md#connect-a-support-mailbox).
2. Activez **Open the form**. Le formulaire est fermé par défaut.
3. Si vous le souhaitez, activez **Acknowledgement** : dès qu’une demande issue du formulaire devient un ticket, un accusé de réception est envoyé à l’expéditeur depuis la boîte mail choisie, en remplaçant `{{number}}` par le numéro du ticket.

L’**Address of the form** est `<adresse de l’application>/support-request` ; vous pouvez y renvoyer depuis votre site web ou vos pages d’aide. **Embed in a web page** vous fournit un extrait HTML à coller dans une page de votre site pour afficher le formulaire à cet emplacement. Lorsqu’il est intégré, il n’affiche pas le logo NocoSupport et sa langue s’adapte au navigateur du visiteur.

## Traiter les demandes du formulaire

Chaque envoi devient d’abord une **demande de formulaire**, qui apparaît dans **Support › Channels › Web form** dans la barre latérale :

- Chaque demande reste dans **Waiting** jusqu’à ce qu’un agent support la confirme : **Create ticket** (en choisissant ou en créant l’entreprise et le contact) ou **Set aside**. Avant cette validation, aucun e-mail n’est envoyé et l’Agent n’intervient pas dessus.
- Lorsque l’adresse e-mail appartient à un contact d’une entreprise active, la demande affiche ce contact et cette entreprise. Le formulaire ne vérifiant pas les adresses e-mail, assurez-vous que la demande est cohérente pour ce contact avant de créer le ticket.

Les demandes traitées et écartées se trouvent sous **Processed** et **Set aside**. Si vous avez écarté une demande par erreur, cliquez sur **Process again** pour la replacer dans **Waiting**.

Le canal du ticket est **Web form**, et la conversation se poursuit par e-mail ; il suffit au client de répondre à l’e-mail. Consultez [E-mail](mail.md).

Le formulaire est protégé contre les abus : en cas d’envois trop fréquents, le visiteur voit le message « Trop de demandes ont été envoyées. Veuillez réessayer plus tard. »
