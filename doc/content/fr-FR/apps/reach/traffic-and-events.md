---
title: Trafic et événements
description: Distinguez les vrais visiteurs des robots, voyez d’où viennent les visites et où elles arrivent, classez les événements GA4 par niveau et lisez l’entonnoir de conversion et l’attribution des événements.
---

Les pages Trafic et Événements s’appuient sur les données GA4 pour répondre à deux questions : d’où viennent les vrais visiteurs et que regardent-ils, et quelles actions utiles effectuent-ils ? Les deux pages nécessitent d’abord que [Google soit connecté](google.md).

## Quel trafic compter

Les visites d’un site comprennent souvent des robots et des sessions anormales. NocoReach les reconnaît à leur source, au temps passé sur le site, à l’appareil et à d’autres caractéristiques. Changez de vue en haut de la page :

- **Real visitors** (vrais visiteurs) : sans les robots et les sessions anormales reconnus ; à utiliser pour juger de l’activité ;
- **Bots & anomalies** (robots et anomalies) : uniquement ce qui a été écarté, pour voir d’où cela vient ;
- **All traffic** (tout le trafic) : les chiffres d’origine de GA4, pour les rapprocher de GA4.

Cette reconnaissance est une estimation et ne peut pas être exacte pour chaque session. GA4 traite encore les deux derniers jours, dont les chiffres peuvent donc changer.

## Sources et pages de destination

**Trafic** répartit les visites par canal, source, pays/région et appareil, et répertorie la première page sur laquelle arrivent les visiteurs. Chaque chiffre est comparé à la période précédente de même durée, et vous pouvez changer la période en haut.

Les visites issues d’assistants IA comme ChatGPT et Perplexity ont leur propre analyse dans [Recherche IA](ai-search.md#ai-traffic).

## Niveaux d’événements

GA4 enregistre de nombreux événements, dont la plupart en disent peu sur l’intérêt des visiteurs. NocoReach les classe en quatre niveaux d’après leur nom et répertorie les problèmes à part :

| Niveau | Signification | Exemples |
| --- | --- | --- |
| **L1 Deep attention** (attention soutenue) | A vraiment lu ou regardé le contenu | Terminer un article, faire une recherche sur le site |
| **L2 Active evaluation** (évaluation active) | Se demande si le produit convient | Consulter les tarifs, ouvrir une démo |
| **L3 Hands-on adoption** (prise en main) | Commence à utiliser le produit | Copier une commande d’installation, télécharger |
| **L4 Commercial conversion** (conversion commerciale) | A laissé ses coordonnées ou s’est inscrit | Envoyer un formulaire, démarrer un essai |
| **Friction & errors** (freins et erreurs) | A rencontré un problème | Erreurs, pages introuvables |

Si le classement automatique ne convient pas à votre activité, cliquez sur **Configure events** pour changer le nom affiché d’un événement, son niveau et les étapes de l’entonnoir. **GA4 setup** signale ce qui mérite votre attention dans GA4, par exemple un événement automatique marqué par erreur comme événement clé.

## Entonnoir de conversion

L’entonnoir montre combien de sessions atteignent tour à tour chaque niveau, et quelle part cela représente. Chaque session est comptée une fois. Il y a deux façons de compter :

- **Tier coverage** (par niveau) : une session compte pour un niveau si un événement de ce niveau s’y est produit ;
- **Sequential** (dans l’ordre) : une session ne compte que si elle a franchi les étapes de l’entonnoir dans l’ordre.

## Attribution des événements

Cliquez sur un événement pour voir quelles visites l’ont provoqué :

- **Channels** et **Sources & AI** : d’où venaient les visiteurs ;
- **Landing pages** : la page par laquelle ils sont entrés sur le site ;
- **Pages** : la page où l’événement s’est produit ;
- **Parameters** : une répartition par paramètre d’événement, par exemple le fichier téléchargé. Vous devez d’abord créer dans GA4 une dimension personnalisée pour ce paramètre.
