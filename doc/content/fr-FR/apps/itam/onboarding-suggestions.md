---
title: "Suggestions d’intégration"
description: "Onboarding suggestions choisit dans le stock les appareils, accessoires et licences destinés à un nouveau collaborateur et explique chaque choix, afin que le responsable de l’intégration puisse confirmer ou ajuster."
---

La carte **Onboarding** d’un nouveau collaborateur commence par lister ce que le stock peut fournir selon des règles fixes, qui tiennent uniquement compte du stock, de l’emplacement et de la garantie. **Onboarding suggestions** prend en outre en considération le nombre de réparations, les plans de renouvellement et vos [consignes métier](agents.md#business-guidance), choisit le meilleur élément parmi les mêmes candidats et explique son choix pour chaque ligne. Pour le fonctionnement de la carte elle-même, voir [Dotations d’arrivée et préparation des nouveaux collaborateurs](people.md#onboarding-kits-and-preparing-joiners).

## Choisir l’équipement

1. Ouvrez la fiche du nouveau collaborateur et repérez la carte **Onboarding** en haut de l’onglet **In their name**.
2. Son responsable de l’intégration (**Onboarding owner**) clique sur **Choose**.
3. Une fois l’analyse terminée, un résumé s’affiche en haut de la carte, avec une explication en regard de chaque élément.
4. Cliquez sur **Reserve** ou **Assign** élément par élément, sur **Change** si un choix ne vous convient pas, ou sur **Do all**.

![La carte Onboarding d’un nouveau collaborateur, avec le motif de chaque choix](https://static-docs.nocobase.com/v3/apps/itam/onboarding-suggestions.webp)

Lorsque le stock évolue, cliquez sur **Choose again**. Les nouvelles propositions remplacent les précédentes ; ce qui est déjà réservé est conservé.

L’agent choisit uniquement parmi les candidats disponibles en stock. Il ne suggère pas d’autres modèles et ne gère pas les achats : les éléments manquants et la date limite de commande sont calculés par les règles de la carte. Rien ne change dans le registre des actifs tant que vous n’avez pas réservé ou attribué le matériel.

Vous ne pouvez pas demander de propositions lorsque :

- la personne est déjà entièrement équipée ou n’est pas un nouveau collaborateur en cours de préparation ;
- aucun responsable de l’intégration n’est défini ;
- chaque élément n’a qu’un seul candidat, ou aucun ;
- aucun modèle n’est disponible, ou **Onboarding suggestions** est désactivé.

## Paramètres

Ouvrez **Agents** dans le menu et cliquez sur **Onboarding suggestions**. Cet agent ne possède pas de déclencheur automatique et ne s’exécute que lorsque le responsable de l’intégration clique sur **Choose**. Lorsqu’il est désactivé, personne ne peut demander de propositions, mais la carte continue d’afficher ce qui est disponible selon les règles. Pour son modèle, ses skills et ses instructions, voir [Modèles, skills et instructions](agents.md#models-skills-and-instructions).

La section **Runs** en bas de la page récapitule chaque demande de proposition effectuée au cours des 90 derniers jours pour les collaborateurs que vous êtes autorisé à consulter.
