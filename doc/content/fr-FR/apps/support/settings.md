---
title: "Configuration métier"
description: "Configurez NocoSupport dans System settings — tags, règles d'attribution, accusés de réception des nouveaux tickets et règles relatives aux pièces jointes — et retrouvez l'emplacement des autres paramètres."
---

Ouvrez **System settings** en cliquant sur la roue crantée à côté de votre avatar en haut à droite. Par défaut, les superviseurs peuvent modifier les paramètres propres à NocoSupport :

| Page | Contenu |
| --- | --- |
| **Service catalog** | Les horaires de travail de chaque service et ses objectifs pour chaque priorité ; consultez [Services et SLA](services-and-sla.md) |
| **Tags** | Les catégories de tickets ; voir ci-dessous |
| **Assignment rules** | À qui les nouveaux tickets sont attribués automatiquement ; voir ci-dessous |
| **Ticket rules** | Quand un ticket en attente du client est clôturé et pendant combien de temps un ticket terminé peut être rouvert ; consultez [Règles de tickets](ticket-rules.md) |
| **Connections** | Le portail client, l'e-mail, le formulaire web, les plateformes de messagerie, l'accès API, ainsi que les plateformes utilisées pour les tâches et la lecture par l'Agent ; consultez [Canaux et association de groupes](channels.md) |
| **Ticket push** | Transmettre les nouveaux tickets et les tickets en retard vers les groupes de votre équipe ; consultez [Ticket push](ticket-push.md) |

<span id="tags"></span>
## Tags

Les tags catégorisent les tickets et indiquent également le type de demande, par exemple « Bug », « Question » ou « Problème de compte ». Chaque tag comporte un **Name**, une **Color** et une **Description** ; il peut être désactivé, et vous pouvez réorganiser les tags par glisser-déposer. La liste affiche le nombre de tickets associés à chaque tag.

Le [tri des tickets](triage-and-grouping.md#ticket-triage) choisit uniquement parmi les tags existants et activés : plus les noms et descriptions de vos tags sont clairs, plus le tri est précis. Les tags servent également à filtrer la liste des tickets, comme conditions dans les règles d'attribution, et pour la répartition dans **Insights**.

<span id="assignment-rules"></span>
## Règles d'attribution

Lorsqu'un nouveau ticket n'a pas de responsable, il est attribué automatiquement selon les règles d'attribution. Ces règles ne s'appliquent qu'aux tickets créés sans responsable, y compris ceux soumis depuis le portail client.

Chaque règle comprend :

- **Conditions** : **Service**, **Tags** (contient l'un de ces tags), **Channel** et **Priority**, ainsi que **Only at these times** (jours de la semaine, plage horaire de début et de fin, et fuseau horaire ; une heure de fin antérieure à l'heure de début couvre le passage à minuit, par exemple 22:00–08:00). Laissez toutes les conditions vides pour cibler n'importe quel ticket.
- **Assign to** : **One person**, **Take turns within a group** ou **Whoever has the fewest open tickets (pending and paused)**.

Le système évalue les règles activées dans l'ordre, et la première règle qui correspond détermine le destinataire du ticket. Les personnes sélectionnées par une règle doivent être des collègues actifs ; toute personne inéligible est ignorée, et si personne ne convient, le ticket n'est pas attribué. Faites glisser les règles pour modifier leur ordre.

L'interrupteur **Auto-assignment** sur la page désactive globalement l'attribution automatique ; les tickets déjà attribués ne sont pas affectés.

<span id="acknowledgements"></span>
## Accusés de réception

Dès qu'un nouveau ticket est créé, le client peut recevoir un accusé de réception automatique lui confirmant la prise en compte de sa demande et lui communiquant son numéro. Les accusés de réception s'activent dans les paramètres de chaque canal :

| Canal | Où l'activer |
| --- | --- |
| E-mail | **Send an acknowledgement for new tickets** dans les paramètres de la boîte mail de support |
| Formulaire web | **Acknowledgement** dans les paramètres du formulaire web |
| Plateformes de messagerie | **Send the new ticket confirmation** dans les paramètres de chaque plateforme |

L'accusé de réception est prédéfini en 12 langues et envoyé dans la langue du client, `{{number}}` étant remplacé par le numéro du ticket. Vous pouvez modifier le texte dans n'importe quelle langue ; après modification, cliquez sur **Translate to other languages** pour que l'Agent le traduise dans les 11 autres langues, puis vérifiez et enregistrez (l'Agent doit être activé). Les langues que vous n'avez pas modifiées sont mises à jour avec le texte de la nouvelle version lors des mises à niveau de NocoSupport.

Pour savoir comment la langue du client est déterminée, consultez [Traduction](translation.md#the-language-of-acknowledgements).

## Pièces jointes

Les clients comme votre équipe peuvent téléverser des pièces jointes sur les tickets. Les règles applicables aux pièces jointes sont fixes : chaque fichier est limité à 20 Mo, chaque enregistrement accepte au maximum 10 fichiers, et les fichiers exécutables tels que les programmes et les scripts ne peuvent pas être téléversés. Les fichiers téléversés qui ne sont rattachés à aucun enregistrement sont supprimés automatiquement au bout de 24 heures.

L'onglet **Attachments** de la fiche d'une entreprise liste les pièces jointes présentes dans les tickets de cette entreprise.

## Où trouver les autres paramètres

Ces paramètres requièrent un compte administrateur, sauf mention contraire sur la page vers laquelle renvoie le lien :

| Paramètres | Usage |
| --- | --- |
| **AI** | Services de modèles, skills, consommation et évaluations ; consultez [La page Agent](agents.md) et [Evaluations](evaluations.md) |
| **Users**, **Roles & permissions** | Comptes et permissions de chaque rôle ; consultez [Rôles et permissions](roles-and-permissions.md) |
| **Authentication** | Méthodes de connexion |
| **API keys** | Clés permettant d'appeler l'API interne de l'application. Pour les systèmes clients, utilisez plutôt [Accès API](api.md) |
| **Notifications** | Canaux de notification, modèles et journal d'envoi ; consultez [Inbox](inbox.md#choose-the-channels-you-receive-on) |
| **Approvals** | Mettre les validations en pause et débloquer celles qui sont bloquées ; consultez [Validations](approvals.md#pause-approvals-and-resolve-stuck-ones) |
| **Schedules** | Tâches planifiées — rappels, synchronisation des documents, etc. — et leurs résultats |
| **File storage** | Emplacement de stockage des fichiers téléversés |
| **Database** | Parcours des tables de données en lecture seule |
| **Appearance** | Nom de l'application, logo et icône d'onglet navigateur, langue et thème par défaut, style de la barre latérale et emplacement de l'entrée **System settings** |
| **Plugins** | Plugins utilisés par l'application |
