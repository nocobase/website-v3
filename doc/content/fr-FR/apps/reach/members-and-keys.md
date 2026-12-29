---
title: Membres, rôles et clés API
description: Invitez des membres dans les projets, décidez avec les rôles de ce que chacun peut faire, créez des rôles personnalisés et gérez les clés API personnelles et de l’organisation.
---

Les membres tiennent leurs droits de leurs rôles, qui déterminent quels projets ils voient et ce qu’ils peuvent faire. L’agent conversationnel et les clés API suivent les mêmes droits.

## Inviter des membres

Dans **Paramètres › Membres et rôles**, cliquez sur **Inviter un membre**, saisissez jusqu’à 50 adresses e-mail à la fois, séparées par des retours à la ligne, des virgules ou des espaces, et choisissez les projets concernés. Un lien d’invitation est valable 7 jours. Si l’e-mail n’est pas configuré, copiez le lien et envoyez-le vous-même.

![La page des membres, avec leurs rôles et leurs projets](https://static-docs.nocobase.com/v3/apps/reach/en/members.webp)

Les personnes qui acceptent arrivent avec le rôle **Membre**. Vous pouvez ensuite changer leurs rôles et leurs projets, réinitialiser leur mot de passe ou les retirer. Les invitations pas encore acceptées se trouvent dans l’onglet **Invitations en attente**.

<span id="roles-and-what-they-can-do"></span>
## Les rôles et ce qu’ils permettent

Il y a trois rôles intégrés :

| Rôle | Projets | Ce qu’il permet |
| --- | --- | --- |
| **Administrateur système** | Tous | Tout, y compris les paramètres système |
| **Administrateur métier** | Tous | Toutes les fonctionnalités métier de NocoReach et leur administration |
| **Membre** | Ceux dont il fait partie | Consulter les données, lancer des recherches et des analyses, créer et traiter des tâches, utiliser et configurer les sources de données |

Une personne peut avoir plusieurs rôles, et leurs droits s’additionnent.

<span id="custom-roles"></span>
## Rôles personnalisés

Dans l’onglet **Rôles**, créez un rôle, choisissez les projets qu’il couvre et cochez ce qu’il permet :

- **Activités du projet** : consulter les données, lancer des recherches et des analyses, créer et traiter des tâches, modifier les paramètres du projet ;
- **Sources de données** : pour chaque source, si elle peut être utilisée et si elle peut être configurée, séparément ;
- **Administration** : créer des projets, et gérer les membres et les rôles, les clés API de l’organisation, les compétences, l’équipe d’agents IA, le réseau, etc.

![Le formulaire de nouveau rôle, avec les projets couverts et ce qu’il permet](https://static-docs.nocobase.com/v3/apps/reach/en/role-form.webp)

Par exemple, donnez à un consultant externe un rôle qui permet seulement de consulter les données, ou aux personnes chargées du contenu un rôle qui permet de traiter les tâches mais pas de modifier les sources de données. Un rôle encore attribué à des membres ne peut pas être supprimé.

<span id="personal-and-organization-keys"></span>
## Clés personnelles et clés de l’organisation

Les autres systèmes et les agents de code accèdent à NocoReach avec une clé API, envoyée dans l’en-tête de requête `x-api-key`. Créez-en une dans **Paramètres › Clés API** :

- **Clés personnelles** : elles vous représentent, sans jamais dépasser les droits de vos rôles ;
- **Clés de l’organisation** : elles représentent l’équipe et conviennent aux automatisations. Elles restent valables après le départ de la personne qui les a créées et sont gérées par les administrateurs qui en ont le droit.

![Le formulaire de nouvelle clé API, avec les projets couverts, le droit et l’expiration](https://static-docs.nocobase.com/v3/apps/reach/en/api-key.webp)

Lorsque vous créez une clé, choisissez les projets couverts, son droit (lecture, lecture et écriture, ou administration métier) et sa durée de validité : de 1 à 365 jours, 90 par défaut. La clé n’est affichée qu’une fois : enregistrez-la aussitôt. Lorsque vous renouvelez une clé, l’ancienne cesse immédiatement de fonctionner.
