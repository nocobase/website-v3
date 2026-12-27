---
title: "FAQ"
description: "Réponses aux questions fréquentes sur l'IA, les canaux, les comptes clients, les données et la configuration de NocoSupport."
---

## L'Agent répond-il automatiquement aux clients ?

Pas par défaut. Le tri, la détection de problèmes similaires, l'investigation et les résumés préparent uniquement le ticket pour votre équipe, et un brouillon de réponse n'est envoyé que lorsqu'un humain clique sur envoyer. L'Agent ne répond directement aux clients que lorsque la [réponse automatique](auto-reply.md) est réglée sur **Send directly**, ce qui exige d'abord d'avoir atteint le seuil requis en mode essai. Même dans ce cas, il répond uniquement aux questions appuyées sur une documentation publique, aux formules de politesse et à une unique demande de précision, puis transmet le reste à un agent support.

## Quels modèles d'IA puis-je utiliser ?

Tout modèle ajouté par un administrateur dans **System settings › AI › Models**, comme DeepSeek, OpenAI, Claude, Gemini ou Qwen ; vous pouvez également utiliser un modèle auto-hébergé. Choisissez le modèle utilisé par l'Agent sur la [page Agent](agents.md#basics).

## Qu'est-ce qui fonctionne sans modèle d'IA ?

Tout sauf l'IA : les tickets, les canaux, les SLA, l'attribution automatique, les tâches, les validations, la base de connaissances, le Help center et les rapports fonctionnent normalement. L'Agent est activé par défaut, mais il reste inactif tant qu'aucun modèle opérationnel n'est sélectionné, et aucun contenu généré par IA n'apparaît sur les tickets avant cela.

## Pourquoi un nouveau ticket n'a-t-il pas été trié ?

Tout d'abord, ouvrez **Agent** dans la barre latérale et vérifiez que **Turn on the agent** est activé, qu'un modèle est sélectionné, que le haut de la page n'affiche pas **The chosen model is not available** (le service du modèle a été désactivé ou supprimé), et que l'interrupteur **Ticket triage** est actif. Consultez ensuite les exécutions du tri pour voir si une exécution a échoué et pourquoi — par exemple parce que le service de modèle a refusé la clé ou que le quota est épuisé.

## Pourquoi les messages d'un groupe ne sont-ils pas devenus des tickets ?

Un nouveau groupe ou client doit d'abord être associé à une entreprise. Dans **Support › Channels › <platform>** dans la barre latérale, repérez le groupe marqué **Not bound** et cliquez sur **Bind** ; consultez [Associer des groupes et conversations](channels.md#bind-groups-and-chats). Sur Slack, Discord et Teams, les clients doivent également @mentionner le bot pour ouvrir un ticket.

## Pourquoi l'e-mail d'un client n'est-il pas devenu un ticket ?

Lorsque le système ne parvient pas à identifier l'expéditeur, que le contact ne fait plus partie de l'entreprise, que l'entreprise est inactive ou que le ticket d'origine a dépassé son délai de réouverture, l'e-mail reste dans **Support › Channels › Mail** dans la barre latérale afin qu'un agent support le convertisse en ticket ou l'ignore. Consultez [E-mails en attente](mail.md#waiting-mail).

## Les clients peuvent-ils s'inscrire eux-mêmes au portail ?

Non. Votre équipe ouvre les comptes du portail sur les fiches contacts ; le système génère un mot de passe initial que vous transmettez au client. Les clients qui ne souhaitent pas de compte peuvent soumettre leurs demandes via le [formulaire web](web-form.md). Consultez [Portail client](customer-portal.md).

## Comment les échéances d'un ticket sont-elles calculées ?

À partir du service appliqué au ticket : les objectifs de première réponse, de réponse suivante et de résolution correspondant à sa priorité, décomptés pendant les horaires de travail du service. Lorsque l'entreprise ne possède aucun service actif, le service par défaut est utilisé. Consultez [Services et SLA](services-and-sla.md).

## Pourquoi ne puis-je pas supprimer un ticket ?

Seuls les tickets saisis par l'équipe et dépourvus de validation peuvent être supprimés, et seuls les superviseurs disposent par défaut de cette permission. Les tickets provenant des clients constituent une trace des échanges ; lorsqu'ils ne sont plus nécessaires, passez-les au statut **Closed**.

## Pourquoi les liens du Help center dans les réponses ne s'ouvrent-ils pas ?

Ces liens utilisent l'[adresse publique](deploy-from-source.md#configure-before-going-live) `app.publicOrigin`. Une instance en production doit la configurer sur une adresse accessible par vos clients.

## Pourquoi les clés de modèles ou les connexions de canaux enregistrées ont-elles soudainement cessé de fonctionner ?

Le fichier `config.yml` a été perdu ou régénéré, ce qui a modifié `secrets.keys`, les clés de chiffrement qu'il contient. Restaurez `config.yml` à partir d'une sauvegarde, ou saisissez à nouveau les clés de modèles, mots de passe de boîtes mail et identifiants de plateformes.

## Comment définir le chinois simplifié comme langue par défaut ?

Avant le premier démarrage, exécutez :

```bash
pnpm nocobase config set i18n.defaultLocale=zh-CN
```

La langue par défaut du système détermine la langue d'interface affichée initialement aux nouveaux membres, ainsi que la langue des données de démonstration. Chaque utilisateur peut aussi changer sa propre langue d'interface depuis le menu du compte en haut à droite. Ce que l'Agent rédige pour votre équipe utilise le paramètre **Agent working language** sur la page Agent.

## La page ne s'ouvre pas après le démarrage. Que faire ?

Ouvrez l'adresse indiquée sur la ligne commençant par `Local:` dans la sortie de `pnpm dev`, y compris le chemin tel que `/main/`. Lorsque le port 13000 est déjà occupé, un autre port est utilisé. Une seule instance de `pnpm dev` peut tourner dans un même dossier : arrêtez d'abord l'autre.

## Comment effacer les données et repartir de zéro ?

Arrêtez NocoSupport et supprimez le dossier `storage/`, qui contient la base SQLite `storage/database.sqlite` ainsi que les fichiers téléversés ; conservez `config.yml`. Le démarrage suivant crée une base vide et réinsère les données initiales. Cette opération supprime toutes les données locales. Si vous utilisez PostgreSQL ou MySQL, videz également cette base de données.

## Comment faire connaître nos produits et politiques à l'Agent ?

Renseignez votre entreprise, vos produits et éditions ainsi que vos politiques de service dans le [contexte](agents.md#basics) de la page Agent, publiez dans le Help center les réponses qui peuvent être rendues publiques, et ajoutez votre documentation produit dans [External documents](knowledge.md#external-documents). La manière dont l'Agent opère est définie dans les [skills](agents.md#skills), que vous pouvez modifier dans **System settings › AI › Skills**.

## Puis-je modifier NocoSupport lui-même ?

Oui. NocoSupport est une application NocoBase open source : vous pouvez ajouter des champs, des pages, des canaux et des règles dans [Studio](../../studio/index.md) ou avec l'aide d'un agent de code. Consultez [Vue d'ensemble du développement](development.md) et [Personnalisation](customization.md).
