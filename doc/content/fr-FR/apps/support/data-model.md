---
title: "Modèle de données"
description: "Principales tables de données de NocoSupport : clients et services, tickets et chronologies, tâches et validations, canaux, Agent et base de connaissances, ainsi que leurs relations."
---

Toutes les tables de données de NocoSupport résident dans la base de données principale de l'application et sont créées par les migrations situées dans `database/main/migrations/`. Les principales tables sont répertoriées ci-dessous par domaine. Vous pouvez consulter chaque champ en lecture seule dans **System settings › Database**, ou examiner les définitions générées dans `database/main/collections/`.

## Clients et services

| Table | Contenu |
| --- | --- |
| `companies` | Entreprises clientes |
| `contacts` | Contacts, chacun rattaché à une entreprise ; un contact disposant d'un accès au portail est lié à un compte de connexion |
| `services` | Catalogue de services : horaires de travail, objectifs par priorité et seuil de risque |
| `companyServices` | Services souscrits par les entreprises, avec leurs dates de début et de fin |

## Tickets

| Table | Contenu |
| --- | --- |
| `tickets` | Tickets : numéro, titre, entreprise, contact, canal, priorité, responsable, service, ainsi que les objectifs et échéances SLA enregistrés |
| `ticketEntries` | Chronologies des tickets : messages clients, réponses, notes internes et activité |
| `ticketSubstatuses` | Les cinq statuts de tickets |
| `tags`, `ticketTags` | Tags et association entre tickets et tags |
| `ticketParticipants` | Participants aux tickets |
| `ticketNextResponses` | Objectif et résultat de chaque cycle de réponse suivante |
| `assignmentRules` | Règles d'attribution |

Les tickets et leurs chronologies sont toujours écrits via les services de l'application, et chaque entrée de chronologie enregistre son auteur ; ne modifiez jamais ces tables directement en contournant les services.

## Tâches et validations

| Table | Contenu |
| --- | --- |
| `tasks`, `taskEntries` | Tâches, ainsi que leurs commentaires et leur activité |
| `ticketTaskLinks` | Liens entre tâches et tickets |
| `issueLinks` | Issues externes suivies par les tâches et dernier contenu lu |
| `approvalFlowDocuments`, `approvalFlowTasks`, `approvalFlowEvents` | Validations, personnes devant trancher et historique des événements. Ces tables appartiennent au plugin approvals |

## Canaux

| Table | Contenu |
| --- | --- |
| `supportMailboxes`, `supportMailThreads`, `supportMailMessages` | Boîtes mail de support, fils de discussion e-mail et e-mails individuels |
| `supportFormRequests` | Demandes issues du formulaire web |
| `supportApiClients`, `supportWebhookDeliveries` | Accès API et journaux d'envoi de webhooks |
| `support<Platform>Connections` | Paramètres propres à NocoSupport sur chaque connexion de plateforme, par exemple `supportGithubConnections` |
| `messaging*` | Groupes de plateformes de messagerie, conversations, messages et réponses en attente d'envoi |
| `supportImPeople`, `supportImChatContacts` | Correspondance entre les interlocuteurs des messageries et les contacts |
| `channelNotificationRules` | Règles **Ticket push** |

## Agent et base de connaissances

| Table | Contenu |
| --- | --- |
| `supportAgentRuns` | Chaque exécution de l'Agent : capacité, mode de déclenchement, statut, version du skill utilisé et personne ayant activé le paramètre |
| `supportAgentSuggestions` | Productions de l'Agent et décisions prises par l'équipe (utilisé, modifié ou rejeté) |
| `supportAgentGroups` | Groupes de tickets similaires |
| `supportKnowledgeGaps` | Knowledge gaps |
| `supportKnowledgeSources`, `supportKnowledgePages` | Sources d'External documents et pages lues |
| `supportInsights` | **Insights** hebdomadaires |
| `supportTranslations`, `supportTextTranslations` | Traductions de messages et de contenus |
| `supportEvalRuns`, `supportEvalJobs` | Enregistrements d'évaluation et évaluations lancées depuis la page |
| `supportSettings` | Paramètres de NocoSupport, tels que les interrupteurs et niveaux de l'Agent |

Les articles de la base de connaissances sont stockés dans les tables du plugin knowledge, et les services de modèles ainsi que les skills dans les tables du plugin Agents.

## Données de démonstration

`supportDemoRecords` et `supportDemoState` recensent les enregistrements créés par les données de démonstration afin que le mode démonstration puisse effacer exactement ces données lors de sa réinitialisation.
