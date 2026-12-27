---
title: Mémoire de projet
metaDescription: Conservez les contraintes métier confirmées, les enseignements clés et les pointeurs de référence directement dans votre dépôt afin que chaque membre et chaque agent les réutilisent.
---

La **Mémoire de projet** (**Project Memory**) enregistre les règles métier confirmées, les contraintes techniques et les enseignements tirés du développement et de la réception directement au sein de votre dépôt de code. Lorsqu'un autre membre de l'équipe ou un autre modèle d'IA reprend une tâche ultérieure, les agents chargent automatiquement ces mémoires : vous n'avez plus à répéter les mêmes règles dans chaque consigne.

## D'où proviennent les mémoires

Les mémoires de projet sont stockées sous forme de fichiers individuels dans `.nb-studio/memory/` au sein de votre dépôt de code. Elles passent par la revue de code normale et sont fusionnées avec la pull request de la tâche, puis relues automatiquement par les tâches suivantes de ce dépôt.

| Type | Ce qu'il consigne | Exemple |
| --- | --- | --- |
| Feedback | Pratiques confirmées par l'équipe et corrections | Toute commande d'un fournisseur de niveau C exige une approbation quel que soit le montant |
| Project | Décisions d'architecture et contraintes peu évidentes à la seule lecture du code | Numéroter strictement les migrations de base de données dans l'ordre de fusion |
| Reference | Pointeurs vers des ressources faisant autorité hors du dépôt | Se référer à la grille de notation fournisseurs dans la base de connaissances pour les pondérations |

Les mémoires ne doivent pas dupliquer ce qui ressort déjà clairement du code, du `README` ou de `AGENTS.md`. L'avancement temporaire d'une tâche, les journaux d'exécution, les secrets et les données personnelles n'ont jamais leur place dans la mémoire de projet. Utilisez la [Base de connaissances](knowledge-base.md) pour la documentation métier vivante éditée par l'équipe, et les [Skills](skills.md) pour les procédures standardisées de développement et de revue.

## Consulter et mettre à jour

Ouvrez **Develop › Project Memory** dans la barre latérale puis sélectionnez un projet et un dépôt, ou naviguez directement depuis l'onglet **Memory** du projet. Filtrez les entrées par type ou effectuez une recherche par mot-clé, puis cliquez sur n'importe quelle entrée pour lire son contenu complet et voir le commit source qui l'a introduite.

![Parcourez les entrées partagées de la mémoire de projet pour un dépôt](https://static-docs.nocobase.com/studio-en-memory-20261111-normal-2x.webp)

Dès que vous formulez une règle durable dans un commentaire de tâche ou une session, l'agent évalue si elle a sa place dans la mémoire de projet et ajoute ou met à jour le fichier correspondant dans la PR de la tâche pour revue par l'équipe :

```prompt
Retiens cette règle projet : tous les rapports exportés doivent utiliser par défaut le fuseau horaire de l'entreprise et ajouter la date d'exportation au nom du fichier. Mets à jour la mémoire de projet pour que les prochaines fonctionnalités d'export appliquent ce standard.
```

## Nettoyer les mémoires obsolètes

Lorsqu'une mémoire existante entre en contradiction avec du code plus récent, les agents la révisent ou la suppriment dans le cadre de la PR correspondante. Vous pouvez également demander à un agent, dans un commentaire de tâche, de nettoyer des entrées périmées, ou ouvrir manuellement une PR supprimant les fichiers concernés dans `.nb-studio/memory/`.

Dans un projet multi-dépôts, chaque dépôt gère son propre répertoire `.nb-studio/memory/`. Les entrées suivent la langue conventionnelle du dépôt (anglais par défaut si rien n'est précisé). Rester sous 50 entrées par dépôt et sous 4 Ko par entrée garantit une récupération rapide et fiable.
