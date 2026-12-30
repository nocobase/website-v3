---
title: "FAQ"
description: "Réponses aux questions fréquentes sur l’IA, le MDM, les données et la configuration de NocoITAM."
---

## L’IA modifie-t-elle le registre des actifs toute seule ?

Non. Les agents en arrière-plan se contentent de formuler des suggestions, et c’est le responsable qui tranche ; les plans proposés par [Asset Steward](assistant.md) ne s’exécutent qu’après votre confirmation, et un formulaire prérempli par **AI organise** n’est enregistré que lorsque vous cliquez sur enregistrer. La soumission pour validation, la validation, la passation de commande, l’exécution d’une mise au rebut et la suppression ne peuvent être effectuées que par un humain depuis les pages de l’application. Consultez [Traiter les suggestions](agents.md#handle-suggestions).

## Quels modèles d’IA puis-je utiliser ?

Tout modèle ajouté par un administrateur dans **System settings › AI › Model services**, par exemple DeepSeek, OpenAI, Claude, Gemini ou Qwen. Chaque agent sur la page **Agents** utilise le modèle de chat par défaut du système, sauf si vous en sélectionnez un autre sur sa page, et la page d’Asset Steward définit quels modèles peuvent être utilisés dans les conversations. La recherche web nécessite un service de modèles DeepSeek, OpenAI, Claude, Gemini ou Qwen configuré avec l’adresse officielle du fournisseur. Consultez [Modèles, skills et instructions](agents.md#models-skills-and-instructions).

## Qu’est-ce qui fonctionne sans modèle d’IA ?

Tout sauf l’IA : le registre des actifs, les achats, les réparations, les audits, les mises au rebut, la synchronisation et la revue MDM, le **Workbench** et les rapports. Les fenêtres de création de fiche s’ouvrent directement sur le formulaire, les points d’entrée IA n’apparaissent pas sur les pages, le bouton de conversation en haut à droite s’affiche comme indisponible et les agents en arrière-plan ne génèrent pas de suggestions.

## Pourquoi l’Approval assistant n’a-t-il pas formulé de suggestion ?

Vérifiez d’abord dans **Agents** que l’**Approval assistant** et son déclencheur **Sent for approval** sont activés, et qu’un modèle est disponible. La suggestion ne s’affiche que pour les valideurs désignés dans la demande ; personne d’autre ne peut la voir. Un valideur peut toujours la déclencher manuellement via le bouton **Review** sur la page de la demande. Consultez [Approval assistant](approval-review.md).

## Pourquoi rien n’apparaît-il au sujet du MDM ?

Le groupe **Management platform** sur la fiche d’équipement, le statut de synchronisation dans la liste des équipements et la revue MDM n’apparaissent qu’une fois Intune ou Jamf Pro connecté. Connectez une plateforme dans **System settings › Business settings › MDM**, ou essayez les plateformes de démonstration sur une instance dotée des [données de démonstration](demo-data.md). Consultez [Connecter Intune et Jamf](device-sync.md).

## Pourquoi un document téléversé ne peut-il pas être lu ?

L’IA lit du texte : les fichiers Excel, CSV, Word, PDF textuels et texte brut fonctionnent. Les photos, les documents numérisés ainsi que les anciens fichiers `.xls` et `.doc` ne contiennent pas de texte lisible ; collez leur contenu à la place.

## Les employés peuvent-ils se connecter à NocoITAM ?

Non. Seule l’équipe IT dispose de comptes. Les employés figurent comme personnes dans le registre des actifs : ils détiennent des équipements, des accessoires et des licences, mais ne se connectent pas. Lorsqu’une personne quitte l’entreprise, le compte utilisateur qui lui est lié est désactivé automatiquement. Consultez [Rôles et permissions](roles-and-permissions.md).

## Comment retrouver rapidement une fiche ?

Appuyez sur ⌘K (Ctrl+K sous Windows) pour rechercher des équipements, collaborateurs, bons de commande et données de référence par nom, numéro ou numéro de série ; rechercher « MacBook » retrouve également les équipements à partir du nom de leur modèle. Les résultats sont regroupés par liste et les pastilles en haut indiquent le nombre de correspondances par liste : sélectionnez-en une pour afficher davantage de résultats de cette liste, ou cliquez sur **All N in …** pour ouvrir la liste filtrée par vos termes. Basculez vers **Ask AI** pour poser votre question librement et laisser Asset Steward vous répondre.

## Dans quelle langue l’IA écrit-elle ?

Les contenus générés en arrière-plan (diagnostics, **AI organise**, suggestions de l’**Approval assistant** et **MDM difference follow-up**) sont rédigés dans la **AI working language** configurée dans **System settings › Business settings › General**. Asset Steward répond dans la langue dans laquelle vous lui posez votre question.

## Comment définir le chinois simplifié comme langue par défaut ?

Exécutez cette commande avant le premier démarrage :

```bash
pnpm nocobase config set i18n.defaultLocale=zh-CN
```

La langue par défaut du système détermine la langue d’interface affichée initialement aux nouveaux membres. Elle détermine aussi la langue des catégories, emplacements, départements et consignes métier écrits à l’installation, ainsi que la devise et le fuseau horaire initiaux (CNY et heure de Shanghai). Une fois créées, ces données ne changent pas avec la langue ; vous pouvez modifier la devise et le fuseau horaire par la suite dans **General**. Chaque utilisateur peut également choisir sa propre langue d’interface depuis le menu de son compte en haut à droite.

## Les clés de modèles enregistrées ou les connexions MDM ont soudainement cessé de fonctionner ?

Le fichier `config.yml` a été perdu ou régénéré, ce qui a modifié les clés `secrets.keys` utilisées pour le chiffrement. Restaurez `config.yml` depuis une sauvegarde, ou saisissez de nouveau les clés de modèles puis reconnectez les plateformes MDM.

## La page ne s’ouvre pas après le démarrage ?

Ouvrez l’adresse indiquée sur la ligne commençant par `Local:` dans la sortie de `pnpm dev`, en incluant le chemin complet, par exemple `/main/`. Si le port 13000 est déjà occupé, un autre port est utilisé. Une seule instance de `pnpm dev` peut s’exécuter dans un même dossier : arrêtez d’abord l’autre instance.

## Que faire si j’oublie le mot de passe administrateur ?

Un autre administrateur peut le réinitialiser depuis **System settings › Users**, via **Reset password** dans le menu d’actions du compte. Sur une instance locale sans autre administrateur, définissez un nouveau mot de passe administrateur initial sous `users.initialAdmin` dans `config.yml`, puis [effacez les données et repartez à zéro](#how-do-i-clear-the-data-and-start-over).

<span id="how-do-i-clear-the-data-and-start-over"></span>
## Comment effacer les données et repartir à zéro ?

Arrêtez NocoITAM et supprimez le dossier `storage/`, qui contient la base de données SQLite `storage/itam.sqlite`, les fichiers téléversés et les fichiers lus par l’IA ; conservez `config.yml`. Le démarrage suivant crée une base de données vide et réécrit les données initiales. Cette opération supprime toutes les données locales. Sur PostgreSQL ou MySQL, videz également la base de données correspondante.

## Comment enseigner nos règles aux agents ?

Rédigez vos dotations standard, budgets, cycles de remplacement et exigences de validation dans les [consignes métier](agents.md#business-guidance) ; les méthodes de travail de l’IA sont décrites dans les [skills](agents.md#models-skills-and-instructions). Modifiez-les respectivement dans **Business guidance** et **Skills** sous **System settings › AI** ; les instructions propres à chaque agent peuvent également être réécrites sur sa page.

## Puis-je modifier NocoITAM lui-même ?

Oui. NocoITAM est une application NocoBase open source : vous pouvez ajouter des champs, des pages et des règles dans [Studio](../../studio/index.md) ou avec un agent de code. Les consignes métier et les skills permettent par ailleurs d’adapter le comportement des agents sans écrire de code. Consultez [Vue d’ensemble du développement](development.md).
