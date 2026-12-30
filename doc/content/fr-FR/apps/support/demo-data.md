---
title: "Données de démonstration"
description: "Testez NocoSupport avec les données de l'équipe support d'un éditeur logiciel fictif, chargées au premier démarrage, et utilisez les comptes de démonstration pour découvrir le système du point de vue des agents support, des superviseurs et des clients."
---

Les données de démonstration peuplent NocoSupport avec l'activité de l'équipe support d'un éditeur logiciel fictif, afin que vous puissiez essayer chaque page et chaque capacité de l'Agent avant de connecter vos propres canaux et clients.

## Charger les données de démonstration

Les données de démonstration sont insérées via le mécanisme de données d'exemple de NocoBase, une seule fois par instance :

- **Au premier démarrage** : démarrez avec `APP_SAMPLE_DATA=true`, ou définissez `app.sampleData: true` dans `config.yml`.

  ```bash
  APP_SAMPLE_DATA=true pnpm dev
  ```

  Les démarrages suivants ne les réinsèrent pas.
- **Plus tard en développement** : sur une instance déjà démarrée, exécutez `pnpm nocobase db sample`.

La langue des données de démonstration suit la langue par défaut du système : données en chinois simplifié lorsque la langue par défaut est le chinois, et données en anglais dans tous les autres cas. Le système utilise l'anglais par défaut ; pour charger les données en chinois simplifié, définissez d'abord `i18n.defaultLocale: zh-CN` dans `config.yml`, ou placez `APP_DEFAULT_LOCALE=zh-CN` devant la commande de démarrage. Lors de l'insertion des données, la langue de travail de l'Agent est également réglée sur la langue des données de démonstration.

## Contenu du jeu de données

Le scénario s'articule autour de **Perchwood** (栖木 dans les données en chinois simplifié), un éditeur logiciel fictif dont l'équipe support accompagne des entreprises clientes utilisant **Perchwood ERP** :

- **15 entreprises clientes** et 42 contacts issus de secteurs variés, y compris des partenaires et des distributeurs. Les services qu'elles ont souscrits couvrent tous les états : actifs, proches de l'expiration, expirés, non démarrés ou aucun service. La plupart des entreprises disposent d'un logo créé pour la démonstration.
- **99 tickets**, provenant principalement du portail client et pour le reste d'e-mails, Lark / Feishu, Slack, Discord, Teams, WeChat Customer Service, WhatsApp, de l'API et du formulaire web, répartis sur tous les statuts. Dix tickets supplémentaires sont rédigés en japonais, coréen, espagnol, allemand, russe et anglais.
- Un **pic d'activité** volontaire : les tickets d'une entreprise sur les sept derniers jours représentent six fois son volume habituel. Et un **même incident** signalé par trois entreprises, pour tester la détection de problèmes similaires et **Top issues**.
- Des **tâches** liées à des tickets sur GitHub, Linear, Jira et NocoBase Studio, ainsi que des **validations** dans tous les statuts.
- Des articles d'aide dans la **base de connaissances**, dont certains répondent exactement aux questions de plusieurs tickets ; plus des **Knowledge gaps** et une semaine d'**Insights** hebdomadaires.
- Les résultats de chaque capacité de l'Agent : tri, groupes de tickets similaires, notes d'investigation, résumés, etc. sont des enregistrements d'exécutions réelles de modèles, et leur chargement n'appelle aucun modèle. Les réponses automatiques sont réglées sur **On trial**.
- Des enregistrements d'évaluation, ainsi qu'une règle **Ticket push** qui envoie les notifications vers Slack.

### Connexions de démonstration

Les données de démonstration créent une **connexion de démonstration** pour l'e-mail, Lark / Feishu, Slack, Discord, Teams, WhatsApp et WeChat Customer Service, ainsi que pour GitHub, Linear, Jira et NocoBase Studio (uniquement lorsque le système ne possède pas encore de connexion de ce type). Elles répondent uniquement en local et ne contactent jamais les plateformes réelles. La boîte mail de support est `support@perchwood.demo.example`, et sa page de paramètres précise qu'il s'agit d'une boîte de démonstration qui n'envoie ni ne reçoit aucun e-mail.

## Comptes de démonstration

Le compte administrateur a pour nom d'utilisateur `nocobase` et pour mot de passe `admin123`. Lors d'une installation avec Docker, l'administrateur est `admin`, avec le mot de passe affiché par l'installateur à la fin. Dans les données de démonstration, ce compte est également superviseur et dispose de quelques tickets et tâches qui lui sont attribués.

Les données de démonstration créent aussi des comptes pour l'équipe support :

| Langue | Superviseur | Agents support |
| --- | --- | --- |
| Chinois | `shenjiayi` (沈嘉怡) | `limingxuan` (李明轩), `wangsiqi` (王思琪) |
| Anglais | `sarahmitchell` | `danielbrooks`, `oliviagrant` |

Les contacts clients disposent également de comptes sur le [portail client](customer-portal.md), avec des adresses e-mail de la forme `<name>@<company>.demo.example`, visibles dans la fiche du contact. Le mot de passe de chaque compte de démonstration correspond à la partie de l'adresse e-mail avant le `@` suivie de `123`, par exemple `sarahmitchell123` ou `shenjiayi123`.

Connectez-vous avec le compte d'un agent support pour observer ce que ce rôle permet ou interdit, et ouvrez `/portal` avec un compte client pour découvrir le portail tel que les clients le voient.

## Passer en utilisation réelle

Les données de démonstration ne peuvent pas être supprimées. Pour une utilisation réelle, démarrez NocoSupport sur une nouvelle base de données sans `APP_SAMPLE_DATA` ; consultez [Premiers pas](get-started.md#install).

La [démonstration en ligne](https://solutions.nocobase.com/support/) utilise les mêmes données de démonstration, générées par le plugin demo mode de NocoBase. Elle vous connecte automatiquement avec un compte de démonstration à l'ouverture, vous permet de changer de compte dans la barre supérieure, et les données sont en lecture seule et réinitialisées automatiquement chaque jour. Dans la démonstration en ligne, l'Agent s'appuie sur un modèle simulé : il n'appelle donc jamais de modèle réel et n'envoie aucun e-mail.
