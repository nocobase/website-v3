---
title: FAQ
description: Réponses aux questions courantes sur l’IA, les données, les coûts, la publication et le déploiement de NocoReach.
---

## L’IA modifie-t-elle mon site ou publie-t-elle des articles d’elle-même ?

Non. Les modifications du site et les articles doivent être relus par le responsable de la tâche ou un administrateur, et ne sont publiés qu’une fois approuvés. Les réponses à la communauté et les e-mails de netlinking ne sont que des brouillons, que vous envoyez vous-même. Consultez [Exécution et relecture](execution-and-review.md).

## Quels modèles d’IA puis-je utiliser ?

Tout modèle qu’un administrateur ajoute dans les services de modèles. L’analyse quotidienne, l’édition et les suggestions, et le panneau de conversation peuvent chacun en utiliser un différent. Les tâches sont réalisées par Claude Code ou Codex sur votre ordinateur. Consultez [Gestion des agents](agents.md).

## Qu’est-ce qui fonctionne sans modèle d’IA ?

Les connexions aux données, les pages de données, l’audit du site, la situation actuelle et les résultats fonctionnent, et vous pouvez créer et terminer des tâches à la main. L’analyse quotidienne, l’organisation et la réécriture avec l’IA et les conversations avec un modèle cloud nécessitent un service de modèles. Pour que des agents réalisent des tâches, un [environnement d’exécution](agents.md#runtimes) suffit.

## Combien coûte NocoReach ?

NocoReach est open source et gratuit. Vous ne payez que les services tiers que vous choisissez : les modèles d’IA, un compte Claude Code ou Codex et, si vous le souhaitez, DataForSEO et l’API X. Vous pouvez fixer une limite mensuelle pour ces deux derniers. Consultez [Coûts et quotas](connections.md#costs-and-quotas).

## Puis-je l’utiliser sans DataForSEO ?

Oui. Le trafic, les événements, les performances de recherche, l’audit du site, GitHub, les téléchargements, les forums et Hacker News n’en dépendent pas. Les mots-clés, les backlinks, les questions et mentions de la marque de la recherche IA, Google Trends, Reddit et YouTube en ont besoin.

## Où sont stockées mes données ?

Dans la base de données et sur le serveur que vous déployez vous-même. Pendant les analyses et les tâches, le contenu concerné est envoyé au fournisseur de modèles ou à l’agent que vous avez choisi. Les identifiants des sources de données sont stockés chiffrés.

## Pourquoi n’y a-t-il pas de nouvelles opportunités aujourd’hui ?

Les variations des données ne justifient peut-être pas une opportunité, ou un problème est survenu dans les données ou l’analyse. Vérifiez dans l’ordre :

1. si l’analyse quotidienne du jour a réussi, dans **Paramètres › Exécutions automatiques** ;
2. si les sources de données se synchronisent, dans [État des données](connections.md#data-health) ;
3. si des variations sont encore suivies, dans **Opportunités › En observation** ;
4. si trop de [règles d’analyse](daily-analysis.md#adjust-the-rules) sont désactivées, ou s’il manque les sources de données dont elles ont besoin.

## Pourquoi ma tâche n’a-t-elle pas démarré ?

Une tâche ne démarre qu’après que vous avez cliqué sur **Démarrer** sur sa page. Si vous l’avez confirmée et qu’elle attend toujours dans la file, c’est en général qu’aucun environnement d’exécution n’est en ligne : assurez-vous que l’ordinateur est allumé et en ligne, et que le Runner fonctionne.

## Pourquoi certains menus sont-ils absents ?

Une page de données n’apparaît qu’une fois sa source connectée. Si elle est connectée et que vous ne voyez toujours pas la page, demandez à un administrateur de vérifier votre [rôle](members-and-keys.md#roles-and-what-they-can-do).

## Pourquoi les chiffres diffèrent-ils de ceux de Google ?

Il y a trois raisons courantes. La page Trafic écarte par défaut les robots reconnus : passez à **All traffic** avant de comparer. Les données de Search Console ont 2 à 3 jours de retard et ne comprennent pas les requêtes très peu recherchées. Ou bien les périodes ou les propriétés ne sont pas les mêmes des deux côtés.

## Pourquoi l’autorisation Google expire-t-elle tous les quelques jours ?

L’application dans Google Cloud est encore en test, un état où les autorisations expirent tous les 7 jours. Sous « Audience », publiez l’application en production, puis autorisez de nouveau.

## Puis-je gérer plusieurs sites web ?

Oui. [Ajoutez un projet](projects-network-schedules.md#several-projects) pour chaque site ; leurs données, opportunités et tâches sont séparées.

## Dans quelle langue l’IA écrit-elle ?

L’analyse, les opportunités, les documents des tâches et la mémoire du projet utilisent la **Langue du contenu généré par l’IA** du projet, que vous pouvez changer dans les connaissances du projet. Les articles utilisent les langues choisies dans la tâche. Chacun choisit la langue de son interface dans le menu du compte, et les deux ne s’influencent pas.

## Les dépôts de code autres que GitHub sont-ils pris en charge ?

Pour l’instant, les modifications du site ne peuvent être envoyées que sous forme de PR GitHub. Avec un autre hébergeur de code, vous pouvez publier des articles par une [API d’articles](publishing-targets.md#blog-cms), ou demander à l’agent de produire un document et modifier le site vous-même.

## Pourquoi mes clés enregistrées ne fonctionnent-elles plus ?

NocoReach chiffre les identifiants enregistrés avec les clés de chiffrement (`secrets.keys`) de `config.yml`. Si `config.yml` est perdu ou généré de nouveau, ils deviennent illisibles. Restaurez `config.yml` depuis une sauvegarde ; à défaut, saisissez de nouveau les clés de modèles et reconnectez chaque source de données.

## Que faire si j’ai oublié le mot de passe de l’administrateur ?

Un autre administrateur peut le réinitialiser dans **Paramètres › Membres et rôles**. Si vous avez installé NocoReach avec Docker, le mot de passe généré au départ se trouve dans `~/.nocoreach/.env`.

## Comment effacer les données et repartir de zéro ?

Si vous exécutez NocoReach depuis le code source, arrêtez-le, supprimez le répertoire `storage/` et gardez `config.yml` ; le démarrage suivant crée une base vide. Avec Docker, désinstallez avec `--uninstall --purge` et réinstallez. Les deux méthodes suppriment toutes les données : faites d’abord une sauvegarde. Si vous utilisez votre propre PostgreSQL ou MySQL, videz aussi cette base.
