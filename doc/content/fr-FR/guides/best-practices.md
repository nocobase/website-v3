---
title: Affiner les demandes et travailler au quotidien dans Studio
metaDescription: "Bonnes pratiques concrètes pour structurer vos demandes, poser des questions sur un projet et recueillir des exigences claires auprès d'autres équipes dans NocoBase Studio."
deprecated: true
---

## Dans Studio, clarifiez la demande avant de créer les tâches

Ne vous précipitez pas pour créer une tâche et la démarrer immédiatement. Commencez par échanger sur le besoin avec l'agent dans **My sessions** : ce qu'il faut construire, les règles et limites applicables, ainsi que les modalités de réception. Une fois ces points arrêtés, laissez l'agent créer les tâches et les lancer.

Lorsqu'une demande est clarifiée avant le démarrage de la tâche, l'équipe d'agents pose moins de questions, reprend moins de travail et la description de la tâche conserve l'intégralité des règles et critères d'acceptation.

```prompt
<Votre demande en deux ou trois phrases>
Pose-moi d'abord des questions sur tout ce qui n'est pas clair. Une fois que nous serons d'accord, inscris les règles et les critères d'acceptation dans la description et crée la tâche.
```

![Décrivez la demande dans My sessions et l'agent la découpe en tâches exécutables](https://static-docs.nocobase.com/20261029151954700.png)

## Interrogez Studio lorsque vous avez une question sur un projet

Collègues métier comme développeurs peuvent demander à l'agent comment fonctionne la logique métier d'un projet ou comment se comporte une fonctionnalité, sans lire le code ni solliciter un collègue. Cliquez sur **Ask agent** sur une page de projet ou de tâche pour ouvrir une session contextualisée sur la page en cours :

```prompt
Dans quels cas une demande d'équipement nécessite-t-elle l'approbation du gestionnaire d'actifs ? Après approbation, comment évoluent le statut et l'utilisateur attribué de l'équipement ?
```

![Cliquez sur Ask agent sur une page de projet, avec le projet courant comme contexte](https://static-docs.nocobase.com/20261030-studio-ask-agent.webp)

Vous pouvez également poser votre question directement depuis **My sessions** en sélectionnant le projet concerné :

![Poser une question dans My sessions](https://static-docs.nocobase.com/20261029151954700.png)

## Demandez aussi aux autres équipes de rédiger leurs besoins avec un agent au préalable

Lorsque d'autres équipes — par exemple les services généraux ou la finance — vous adressent une demande, proposez-leur de la faire formaliser d'abord avec leur propre agent : qui l'utilise, quelles actions réaliser et quelles règles appliquer. Lorsque les écrans sont difficiles à décrire par écrit, joignez un prototype HTML.

```prompt
Je souhaite envoyer une demande au service informatique : <une phrase>. Pose-moi d'abord quelques questions, rédige un document d'exigences, puis crée un prototype HTML en un seul fichier pour les écrans principaux.
```

À réception, les développeurs mettent d'abord à jour la conception avec l'agent par rapport au document de conception existant, puis lancent l'implémentation.
