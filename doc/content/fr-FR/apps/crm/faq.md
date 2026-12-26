---
title: "FAQ"
description: "Réponses aux questions fréquentes sur l'IA, les données et la configuration de NocoCRM."
---

## L'IA modifie-t-elle mes fiches toute seule ?

Non. Les Agents formulent uniquement des suggestions : c'est un humain qui tranche. Les suggestions de relance, les analyses de l'Approval review Agent et les préparations de tâches restent en attente sous forme de cartes jusqu'à ce que quelqu'un les accepte, et le [Sales Expert](assistant.md) n'effectue une modification qu'après confirmation de son plan. Rien n'est envoyé à un client sans l'action d'un humain. Consultez [Traiter les suggestions](agents.md#handle-suggestions).

## Quels modèles d'IA puis-je utiliser ?

Tout modèle ajouté par un administrateur dans **Model services**, comme OpenAI, Anthropic, Google, DeepSeek ou Qwen. Chaque Agent peut utiliser un modèle différent. Les Agents qui effectuent des recherches sur le web nécessitent un modèle doté de la recherche web ; consultez [Recherche web](agents.md#web-search). Consultez également [Configurer les modèles d'IA](get-started.md#set-up-ai-models).

## Qu'est-ce qui fonctionne sans modèle d'IA ?

Tout sauf les Agents : les fiches, les tâches, les validations, les rapports, la messagerie et WhatsApp. **New** ouvre le formulaire standard, les boutons d'IA sont grisés et aucune relance automatique ne se lance. Les cartes générées précédemment peuvent toujours être traitées.

## Pourquoi une relance ne s'est-elle pas lancée ?

Vérifiez dans **AI › Agents** que l'Agent et le déclencheur sont bien activés ; la vérification quotidienne est désactivée par défaut. Une fiche qui a déjà une carte en attente n'est pas relancée de nouveau, pas plus qu'une opportunité gagnée ou perdue ou un lead présent dans le [pool de leads](leads.md#the-lead-pool), et les leads importés ne sont pas relancés lors de leur création. Vous pouvez toujours cliquer sur **Run Lead follow-up** ou **Run Opportunity follow-up** directement depuis la fiche. Consultez [Agents](agents.md#automatic-triggers).

## Pourquoi ne vois-je pas une suggestion dont un collègue m'a parlé ?

Les suggestions ne s'affichent que pour le responsable de la fiche. Les analyses de l'Approval review Agent ne sont visibles que par les valideurs destinataires de la demande, et les préparations de tâches uniquement par le responsable et les participants de la tâche.

## Comment retrouver rapidement une fiche ?

Utilisez le bouton de recherche en haut à gauche, ou appuyez sur ⌘K (Ctrl+K sous Windows), pour rechercher simultanément parmi les leads, opportunités, entreprises, contacts, tâches et validations par nom, entreprise, e-mail, téléphone, site web ou LinkedIn. Les opportunités et les contacts peuvent aussi être retrouvés par le nom de leur entreprise. La dernière ligne, **Ask AI**, transmet votre question au [Sales Expert](assistant.md).

## J'ai @mentionné un collègue dans un commentaire. Pourquoi n'a-t-il pas été notifié ?

Seules les personnes autorisées à consulter la fiche reçoivent les notifications de mention.

## Dans quelle langue l'IA écrit-elle ?

Les Agents rédigent dans la **AI working language**, qui peut être l'une des 12 langues prises en charge par l'interface, configurée dans [Paramètres métier](settings.md#defaults). **AI organise** remplit les champs dans la langue du texte que vous collez. Le **Sales Expert** répond dans la langue dans laquelle vous lui posez votre question.

## Comment changer la langue par défaut ?

NocoCRM utilise l'anglais par défaut. La langue par défaut du système détermine la langue d'interface affichée initialement aux nouveaux membres, ainsi que la langue des données de démonstration : des données en chinois simplifié sont chargées lorsque la langue par défaut est le chinois, et des données en anglais dans tous les autres cas.

Pour définir durablement le chinois simplifié comme langue par défaut, renseignez `i18n.defaultLocale: zh-CN` dans `config.yml`. Si vous vous contentez d'ajouter `APP_DEFAULT_LOCALE=zh-CN` devant la commande de démarrage, la langue par défaut reviendra à l'anglais lors du démarrage suivant sans cette variable. Une fois chargées, les données de démonstration ne changent pas de langue.

Chaque utilisateur peut par ailleurs changer sa propre langue d'interface dans le menu de son compte.

## Comment enseigner nos tarifs et nos règles aux Agents ?

Rédigez-les dans les [consignes métier](agents.md#business-guidance). Les critères de validation se trouvent quant à eux dans les skills ; consultez [Critères de validation](approval-review.md#approval-standards).

## Puis-je ajouter des champs ?

Oui. Un administrateur peut ajouter des champs aux entreprises et aux contacts dans **System settings › Custom fields** ; consultez [Champs personnalisés](custom-fields.md). L'ajout de champs à d'autres types de fiches nécessite de modifier le code ; consultez [Modèle de données](data-model.md#add-a-field).

## Puis-je modifier NocoCRM lui-même ?

Oui. NocoCRM est une application NocoBase open source : vous pouvez ajouter des champs, des pages et des règles dans [Studio](../../studio/index.md) ou avec un agent de code. Les consignes métier et les skills permettent quant à eux d'adapter le comportement des Agents sans écrire de code.

## Pourquoi la page ne s'ouvre-t-elle pas après le démarrage ?

Ouvrez l'adresse indiquée sur la ligne de sortie de `pnpm dev` qui commence par `Local:`, en incluant son chemin complet, par exemple `/main/`. Si le port 13000 est déjà occupé, un autre port est utilisé. Une seule instance de `pnpm dev` peut tourner dans un même dossier : arrêtez d'abord toute autre instance en cours.

## Pourquoi l'assistant n'est-il pas disponible ?

Le message « The assistant is not available » signifie qu'aucun modèle n'est encore configuré pour lui. Un administrateur doit ajouter un service de modèles dans **System settings › AI › Model services**, puis sélectionner les **Available models** dans les paramètres du **Sales Expert** ; consultez [Configurer les modèles d'IA](get-started.md#set-up-ai-models).

## Que faire si j'oublie le mot de passe administrateur ?

Un autre administrateur peut le réinitialiser dans **System settings › Users**, via **Reset password** dans le menu d'actions du compte. Sur une instance locale sans autre administrateur, définissez un nouveau mot de passe administrateur initial sous `users.initialAdmin` dans `config.yml`, puis [repartez d'une base de données vide](#how-do-i-start-over-with-an-empty-database).

## Pourquoi les clés enregistrées ou les boîtes mail ont-elles cessé de fonctionner ?

NocoCRM chiffre les clés de modèles, les jetons de boîtes mail et les jetons WhatsApp enregistrés à l'aide des clés de chiffrement définies dans `config.yml` (`secrets.keys`). Si `config.yml` a été perdu ou régénéré, les identifiants stockés ne peuvent plus être lus. Restaurez la sauvegarde de `config.yml`, ou saisissez de nouveau les clés de modèles puis reconnectez les boîtes mail et les numéros WhatsApp.

<span id="how-do-i-start-over-with-an-empty-database"></span>
## Comment repartir d'une base de données vide ?

Arrêtez NocoCRM et supprimez le dossier `storage/`, qui contient la base SQLite `storage/crm.sqlite` et les fichiers téléversés ; conservez `config.yml`. Le démarrage suivant crée une base de données vide. Cette opération supprime toutes les données locales. Sur PostgreSQL ou MySQL, videz également la base de données correspondante.
