---
title: "Portail client"
description: "Le portail client de NocoSupport : vos clients soumettent, suivent et résolvent leurs tickets en ligne ; découvrez comment activer l’accès d’un contact, réinitialiser son mot de passe et couper l’accès."
---

Le **Customer portal** (portail client) est un espace web dédié à vos clients : leurs contacts s’y connectent pour soumettre des tickets, suivre leur avancement, répondre à votre équipe et confirmer qu’un problème est résolu. Il s’agit de la même application que celle utilisée par votre équipe, accessible à l’adresse `<adresse de l’application>/portal`, par exemple `https://support.example.com/main/portal`.

## Ce que les clients peuvent faire

- **Soumettre un ticket** : renseigner **Subject** et **How can we help?**, choisir un niveau d’**Impact** (uniquement moi, certains de mes collègues, notre activité est interrompue ou je ne sais pas), et joindre des fichiers si nécessaire. L’impact détermine la priorité initiale du ticket ; consultez [Priorité](tickets.md#priority).
- **Consulter leurs tickets** : **Mine** liste les tickets qu’ils ont soumis ; lorsque l’option **Share tickets** est activée pour leur entreprise, l’onglet **My company's** apparaît également. Ils peuvent filtrer par statut et par auteur, et trier par activité la plus récente ou date de soumission.
- **Assurer le suivi** : les tickets ayant reçu une nouvelle réponse portent la mention **New reply**, et la page d’accueil indique combien de tickets attendent une réponse du client. Lorsqu’un client répond à un ticket, son message apparaît dans la chronologie du ticket.
- **Confirmer la résolution** : une fois le problème réglé, le client clique sur **Mark as resolved**. Après résolution, une réponse pendant le délai de réouverture rouvre le ticket ; un ticket fermé ne peut plus recevoir de réponse.
- **Compte et mot de passe** : modifier son propre mot de passe.

La page d’accueil affiche également les services de support de l’entreprise (**Support services**) ainsi que leurs dates de validité.

Les clients voient des statuts plus simples que votre équipe : **In progress**, **Waiting for you**, **Resolved** et **Closed** ; consultez [Statuts](tickets.md#statuses). Les notes internes, les propriétaires et les SLA ne sont pas visibles par les clients.

![Le portail client, où un client consulte ses tickets, les services souscrits et ses compteurs de tickets](https://static-docs.nocobase.com/v3/apps/support/portal.webp)

## Donner l’accès aux contacts

Le portail ne propose pas d’auto-inscription. C’est votre équipe qui ouvre les comptes des contacts :

1. Activez **Portal sign-in** sur le contact. Le contact doit disposer d’une adresse e-mail et être toujours en poste, et son entreprise doit être active.
2. L’adresse e-mail du contact sert d’identifiant de connexion. Le système génère un mot de passe initial (**Initial password**) affiché une seule fois ; transmettez-le au client de manière sécurisée.
3. Après connexion, le client peut modifier son mot de passe dans **Account and password**.

Si un client oublie son mot de passe, il peut le réinitialiser depuis la page de connexion (un service de messagerie est requis), ou votre équipe peut cliquer sur **Reset password** sur la fiche du contact. Lorsqu’un client n’a plus besoin d’accès, désactivez **Portal sign-in**. Les comptes portail ne peuvent pas être supprimés ; vous pouvez uniquement couper l’accès.

Un membre de votre équipe qui ouvre `/portal` voit le message « This page is for customers », et un compte client ne peut pas non plus accéder aux pages de votre équipe.

## Activer et désactiver le portail

Sur la carte **Customer portal** dans **System settings › Connections**, l’interrupteur **Turn on the support portal** active ou désactive l’ensemble du portail ; il est activé par défaut. Vous pouvez également définir la correspondance [Priority by impact](tickets.md#priority) sous **Manage** sur cette carte.

## Help center

Le **Help center**, accessible sans connexion, se trouve à l’adresse `<adresse de l’application>/help`. Les clients peuvent y rechercher et lire les articles d’aide que vous publiez ; consultez [Help center](knowledge.md#help-center). Les clients qui ne souhaitent pas de compte peuvent aussi envoyer leurs demandes via le [formulaire web](web-form.md).
