---
title: Projets, réseau et exécutions automatiques
description: Gérez différents sites dans des projets distincts, configurez un proxy pour joindre les services externes et changez l’heure des exécutions automatiques comme l’analyse quotidienne.
---

<span id="several-projects"></span>
## Plusieurs projets

Un projet correspond à un site web ou à un produit. Chacun a ses propres sources de données, règles, opportunités, tâches et connaissances, qui ne sont partagées avec aucun autre. Cliquez sur le nom du projet en haut de la page pour changer de projet, ou choisissez **Ajouter un projet**.

Les membres ne voient que les projets dont ils font partie. Les procédures, les compétences, les services de modèles et les environnements d’exécution sont communs à tous les projets.

<span id="proxy-and-outbound-access"></span>
## Proxy et accès sortant

Lorsque le serveur ne peut pas joindre directement des services comme Google ou X, cliquez sur **Configurer un proxy** dans **Paramètres › Réseau**. HTTP, HTTPS et SOCKS5 sont pris en charge, avec un nom d’utilisateur et un mot de passe facultatifs. Le proxy s’applique à tous les projets.

![La page Réseau, avec les réglages du proxy et l’accès à chaque source de données](https://static-docs.nocobase.com/v3/apps/reach/en/network.webp)

Choisissez ensuite pour chaque source de données s’il faut **Utiliser le proxy**, et cliquez sur **Vérifier l’accès** pour savoir si son service est joignable.

Ces connexions n’utilisent pas ce proxy :

- les modèles d’IA : configurez le réseau dans l’environnement de déploiement ;
- les agents d’un environnement d’exécution : ils utilisent le réseau de leur ordinateur ;
- les collecteurs Bilibili et Xiaohongshu : ils utilisent le réseau de l’ordinateur où ils fonctionnent.

Si le proxy utilise un certificat auto-signé, définissez sur le serveur la variable d’environnement `NODE_EXTRA_CA_CERTS` avec le chemin du fichier de certificat.

<span id="automatic-run-times"></span>
## Horaires des exécutions automatiques

**Paramètres › Exécutions automatiques** indique pour chaque exécution automatique, comme l’analyse quotidienne, son heure, sa prochaine exécution et son dernier résultat.

![La page Exécutions automatiques, avec l’heure, la prochaine exécution et l’état de l’analyse quotidienne](https://static-docs.nocobase.com/v3/apps/reach/en/schedules.webp)

Dans le menu d’une exécution, vous pouvez **Modifier l’heure**, **Exécuter maintenant** ou **Mettre en pause**, et voir les exécutions passées. Placez l’analyse quotidienne après la synchronisation des données : la plupart des sources commencent la synchronisation du jour après 00:00 UTC.

Le serveur doit rester allumé pour que les exécutions automatiques aient lieu à l’heure.
