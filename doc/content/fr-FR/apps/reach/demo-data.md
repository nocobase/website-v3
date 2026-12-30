---
title: Données de démonstration
description: Ajoutez au premier démarrage les données de deux produits fictifs pour essayer NocoReach, et connectez-vous avec des comptes de démonstration aux rôles différents.
---

Les données de démonstration remplissent NocoReach avec le travail de croissance de deux produits fictifs. Vous pouvez ainsi essayer toutes les pages, dont les enseignements, les opportunités, les tâches, les mots-clés et les discussions des communautés, avant de connecter vos propres données.

## Ajouter les données de démonstration

Elles s’ajoutent une seule fois par système :

- **Au premier démarrage** : ajoutez `--sample-data` lors de l’installation avec Docker, ou définissez `APP_SAMPLE_DATA=true` lorsque vous exécutez depuis le code source.

  ```bash
  APP_SAMPLE_DATA=true pnpm dev
  ```

- **Plus tard, en développement** : sur un système déjà démarré, exécutez `pnpm nocobase db sample`.

Les données de démonstration suivent la langue par défaut du système et ne changent plus avec elle ensuite. Elles existent en anglais et en chinois simplifié : un système dont la langue par défaut est le chinois simplifié reçoit les données chinoises, tout autre reçoit les données anglaises. La langue par défaut est l’anglais, sauf si vous la changez.

## Ce qu’elles comprennent

Il y a deux projets : **Acme**, un logiciel de gestion de projet, et **Acme CRM**, un logiciel de gestion de clientèle. Ils comprennent :

- 16 mois de données de trafic et de recherche ;
- des mots-clés, la recherche IA, des concurrents, GitHub, des téléchargements et des discussions de communautés ;
- les constats de l’analyse quotidienne, ainsi que des opportunités et des tâches à différents stades ;
- des articles et des modifications de pages à relire, et les résultats de modifications déjà en ligne ;
- la mémoire du projet, une base de connaissances et des notifications.

Les projets de démonstration ne contactent jamais de services externes et l’analyse quotidienne les ignore. Vous pouvez consulter et relire leurs tâches, mais pour qu’un agent en réalise vraiment une, connectez votre propre [environnement d’exécution](agents.md#runtimes).

## Comptes de démonstration

Outre l’administrateur, les données de démonstration créent cinq membres. Leur mot de passe est le nom d’utilisateur suivi de `123`, par exemple `grace123`.

| Données anglaises | Données chinoises | Fonction |
| --- | --- | --- |
| `grace` | `xulan` | Responsable de la croissance |
| `ethan` | `linyao` | Rédaction de contenu |
| `sophie` | `zhouning` | Membre |
| `henry` | `hechuan` | Communauté et relations développeurs |
| `chloe` | `chencheng` | Consultation seule |

Connectez-vous avec différents comptes pour comparer ce que chaque rôle voit et peut faire.

## Passer à un usage réel

Les données de démonstration ne peuvent pas être supprimées, et les mots de passe des comptes de démonstration sont publics. Pour un usage réel, démarrez NocoReach sur une base de données neuve sans données de démonstration ; consultez [Prise en main](get-started.md#install).
