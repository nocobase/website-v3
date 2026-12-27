---
title: "Tâches et issues externes"
description: "Confiez à des tâches le travail qu’un ticket requiert de vos collègues, et laissez les tâches suivre des issues sur GitHub, Linear, Jira et NocoBase Studio."
---

Un ticket nécessite souvent l’intervention de personnes qui ne le suivent pas directement, par exemple demander à l’équipe d’ingénierie de confirmer un bug. Enregistrez ce travail sous forme de **tâche** et liez-la au ticket. Pour les décisions qui requièrent un superviseur, comme un remboursement, utilisez les [validations](approvals.md).

## Tâches

Le numéro d’une tâche commence par `T-`. Une tâche possède un titre, une description, un propriétaire, une échéance et des tickets liés, et son statut est **Not done** ou **Done**. Vous pouvez commenter une tâche et @mentionner des collègues.

- **Créer** : créez une tâche dans la section **Tasks** du panneau droit du ticket : elle est automatiquement liée au ticket. Vous pouvez aussi en créer une depuis **Tasks** dans la barre latérale et y lier des tickets. Une même tâche peut être liée à plusieurs tickets.
- **Lier une tâche existante** : choisissez **Link existing task** dans la section **Tasks** du ticket.
- **Suivre une issue externe** : choisissez **From an integration** pour lier ou créer un élément sur GitHub, Linear, Jira ou NocoBase Studio ; consultez [Suivre des issues externes](#follow-external-issues) ci-dessous.

**Tasks** dans la barre latérale propose trois vues : **My tasks**, **Not done** et **Done**. Vous recevez une notification lorsqu’une tâche vous est attribuée ou lorsque quelqu’un vous @mentionne dans une tâche.

Lorsqu’une tâche est terminée, une ligne est ajoutée à la chronologie de chaque ticket lié et le propriétaire du ticket est notifié (**Task on your ticket completed**). Dans la liste des tickets, les tickets comportant une tâche liée inachevée portent un indicateur, et la prochaine étape du [résumé de ticket](summary-and-drafts.md#ticket-summary) vous rappelle également d’en assurer le suivi.

Par défaut, les agents support peuvent créer des tâches et intervenir sur celles qu’ils possèdent ou ont créées ; les superviseurs peuvent intervenir sur toutes les tâches et les supprimer.

![La liste des tâches, affichant mes tâches avec leurs échéances et les tickets liés](https://static-docs.nocobase.com/v3/apps/support/tasks.webp)

<span id="follow-external-issues"></span>
## Suivre des issues externes

Un bug signalé par un client doit souvent être corrigé par l’équipe d’ingénierie sur GitHub, Linear, Jira ou NocoBase Studio. Une tâche peut **suivre** un élément sur ces plateformes : lorsque l’élément est fermé, la tâche passe automatiquement en terminée et le propriétaire du ticket est notifié, afin qu’il sache qu’il peut répondre au client.

<span id="connect-a-platform"></span>
### Connecter une plateforme

Connectez vos plateformes dans le groupe **Tasks** de **System settings › Connections** :

| Plateforme | Ce qu’elle peut suivre | Informations à renseigner |
| --- | --- | --- |
| **GitHub** | Issues et pull requests | Un jeton d’accès |
| **Linear** | Issues | Une clé API |
| **Jira** | Work items | L’adresse du site, l’adresse e-mail du compte et un jeton API |
| **NocoBase Studio** | Issues | L’adresse du serveur (avec le chemin de l’application) et une clé API |

GitHub, Linear et Jira peuvent être configurés avec un webhook afin que les changements effectués sur la plateforme soient synchronisés immédiatement. Vous pouvez aussi vous en passer : le système interroge alors la plateforme selon une planification, au maximum une fois toutes les cinq minutes par élément. NocoBase Studio utilise uniquement des lectures planifiées.

Une connexion GitHub permet également de définir **Repositories the agent may read**, utilisé par l’[investigation de tickets](investigation.md) pour consulter les issues, pull requests, releases et le code ; consultez [Investigation de tickets](investigation.md#github).

### Créer ou lier un élément

Dans **Tasks** dans le panneau droit du ticket, choisissez **From an integration** :

- **Lier un élément existant** : collez le lien d’une issue ou d’une pull request. Sur GitHub, l’option s’appelle **Link an issue or pull request**.
- **Nouvelle issue** (**New issue**) : choisissez la plateforme ainsi que le dépôt, l’équipe ou le projet, saisissez un titre et une description, et sélectionnez éventuellement un responsable sur la plateforme ainsi que des pièces jointes (GitHub ne prend pas en charge les pièces jointes). Vous choisissez le dépôt ou le projet à chaque fois ; il n’y a pas de valeur par défaut.

Le système crée une tâche qui suit l’élément et la lie au ticket courant. Un élément ne peut être suivi que par une seule tâche ; lorsque plusieurs tickets signalent le même bug, liez cette unique tâche à chacun d’eux. L’[assistant de ticket](ticket-assistant.md) peut aussi rédiger un brouillon d’issue pour vous, que vous relisez avant de cliquer sur créer.

### Ce que la plateforme décide

- **Décidé par la plateforme** : le titre, la description et le statut de la tâche. Lorsque l’élément est fermé sur la plateforme, la tâche est terminée automatiquement ; lorsqu’il est rouvert, la tâche se rouvre aussi. Ces champs ne peuvent pas être modifiés dans NocoSupport.
- **Reste dans NocoSupport** : le propriétaire de la tâche, son échéance et les tickets liés.

Une tâche externe n’a pas de page dédiée ; l’ouvrir affiche une boîte de dialogue contenant son contenu et un lien vers la plateforme. Les échanges se déroulent sur la plateforme. Les nouveaux commentaires publiés sur la plateforme sont ajoutés sous forme de notes internes sur les tickets liés non terminés.

Lorsque la tâche est terminée, une ligne est ajoutée à la chronologie de chaque ticket lié et le propriétaire du ticket est notifié, comme pour une tâche classique.

### En cas d’erreur de synchronisation

- **L’élément ne peut plus être lu** (il a été supprimé ou le jeton a perdu l’accès) : la ligne de la tâche affiche un avertissement, et son propriétaire est notifié une fois (**Task lost its issue**). Le système continue d’essayer de le lire.
- **La connexion elle-même échoue** (jeton expiré, limite de requêtes atteinte ou plateforme indisponible) : l’erreur s’affiche sur la page de connexion, les tâches restent inchangées et la synchronisation reprend d’elle-même dès le retour à la normale.

La déconnexion supprime le jeton et le secret du webhook. Les tâches qui suivaient des éléments conservent le dernier contenu lu, et la synchronisation reprend lorsque vous reconnectez la même intégration.

<span id="what-is-sent-out"></span>
### Ce qui est envoyé

Seul ce que vous choisissez d’envoyer est transmis : la création d’une issue envoie uniquement le titre et la description de la tâche ainsi que les fichiers que vous joignez. Le contenu du ticket n’est pas envoyé vers ces plateformes, et NocoSupport n’y publie aucun commentaire. Lorsque l’investigation de tickets lit GitHub, elle n’envoie que les termes de recherche choisis par le modèle à partir du ticket, et uniquement vers les dépôts que vous l’autorisez à lire.

## Lorsqu’un ticket attend une tâche

NocoSupport n’a pas de statut distinct « en attente interne » : le ticket reste en statut Open, tandis que l’indicateur dans la liste et la prochaine étape dans le résumé vous rappellent ce qu’il attend. L’entrée dans la chronologie et la notification vous avertissent dès que vous pouvez reprendre la main.
