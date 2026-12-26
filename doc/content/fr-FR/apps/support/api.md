---
title: "Accès API"
description: "Permettez au système propre d’un client de créer des tickets via l’API de NocoSupport, d’envoyer des messages au nom du client, de lire les réponses et pièces jointes de votre équipe support et de recevoir les changements via des webhooks. Chaque accès appartient à une seule entreprise."
---

Certains clients souhaitent soumettre leurs tickets depuis leurs propres outils, par exemple en ajoutant une entrée « contacter le support fournisseur » dans leur ERP ou leur portail interne. **API access** met à disposition de ces clients un ensemble de points de terminaison : créer des tickets, envoyer des messages au nom de l’un des contacts du client, et lire les réponses ainsi que les pièces jointes.

## Créer un accès

Dans le groupe **Ticket channels** de **System settings › Connections**, ouvrez **API access**, cliquez pour ajouter un accès, indiquez le nom du système tiers et choisissez l’entreprise à laquelle il appartient. Après l’enregistrement, la clé n’est affichée **qu’une seule fois** ; transmettez-la aux développeurs du système tiers pour qu’ils la conservent en lieu sûr. Par la suite, la liste n’affiche plus que les premiers caractères de la clé ainsi que sa date de dernière utilisation.

Chaque accès appartient à une seule entreprise et ne peut accéder qu’aux tickets créés par cette entreprise via l’API. Il ne peut accéder ni aux tickets provenant du portail client, de l’e-mail ou saisis par l’équipe, ni à aucune fonctionnalité réservée à l’équipe support. Lorsque l’entreprise passe à l’état inactif, ses accès cessent de fonctionner.

![La page API access, listant les accès de deux systèmes clients ainsi que la priorité associée à chaque niveau d’impact](https://static-docs.nocobase.com/v3/apps/support/api-access.webp)

## Points de terminaison

Transmettez la clé dans l’en-tête de requête `x-api-key`. Chaque requête en écriture inclut également un en-tête `Idempotency-Key` ; une requête répétée avec la même clé dans les 24 heures renvoie le résultat de la première, évitant ainsi la création de tickets en double.

| Point de terminaison | Rôle |
| --- | --- |
| `POST /api/integration/tickets` | Créer un ticket pour un contact, éventuellement avec le numéro du système tiers `externalId` et l’impact `impact` |
| `GET /api/integration/tickets` | Lister les tickets, éventuellement filtrés par date de mise à jour ou par `externalId` |
| `GET /api/integration/tickets/:id` | Lire un ticket |
| `GET /api/integration/tickets/:id/messages` | Lire les messages |
| `POST /api/integration/tickets/:id/messages` | Envoyer un message au nom du contact du ticket |
| `POST /api/integration/files` | Téléverser une pièce jointe, à référencer lors de la création d’un ticket ou de l’envoi d’un message |
| `GET /api/integration/files/:id` | Télécharger une pièce jointe d’un ticket ou d’un message |

Les points de terminaison ne renvoient que ce que le client est autorisé à voir : le statut du ticket (en cours, en attente de votre réponse, résolu, fermé), les messages du client et les réponses de votre équipe. Les notes internes, les responsables, les SLA et les tâches ne sont jamais renvoyés. Un message envoyé via l’API se comporte comme un message envoyé par le client depuis le portail client : il remet en traitement un ticket en attente du client et rouvre un ticket résolu pendant la période de réouverture.

La référence complète des champs est disponible dans la documentation API de l’application : `<adresse de l’application>/api/swagger/docs`.

## Limites de débit

Par défaut, chaque accès peut effectuer au maximum 300 lectures, 60 écritures et 30 téléversements par minute. Au-delà, il reçoit une erreur 429 accompagnée de l’en-tête `Retry-After`, et il suffit au système tiers d’attendre avant de réessayer. La colonne **Last refused** de la page **API access** affiche les requêtes limitées. Ces limites peuvent être ajustées via des variables d’environnement côté serveur.

## Webhooks

Le système tiers peut s’abonner aux changements au lieu d’interroger l’API en continu. Configurez un webhook depuis le menu d’actions de l’accès : l’adresse de réception, les événements à envoyer et un interrupteur d’activation. Le secret de signature n’est affiché que lors du premier enregistrement, une seule fois.

| Événement | Moment d’envoi |
| --- | --- |
| `ticket.created` | L’entreprise a créé un ticket via l’API |
| `ticket.statusChanged` | Le statut visible par le client a changé |
| `message.created` | Le client a envoyé un message ou votre équipe a répondu |
| `ping` | Vous cliquez sur le test dans les paramètres |

Une notification ne contient que les numéros du ticket et du message, jamais leur contenu ; à réception, le système tiers les récupère via les points de terminaison. Chaque notification est signée avec le secret de signature, et le système tiers doit vérifier la signature ainsi que l’horodatage. Une notification dont l’envoi échoue est réessayée huit fois sur une durée allant de 1 minute à 12 heures, après quoi vous pouvez la renvoyer manuellement depuis les paramètres. L’adresse de réception doit être une adresse `https` publique.
