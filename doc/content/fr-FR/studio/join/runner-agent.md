---
title: Mes sessions
metaDescription: Échangez sur des sujets métier avec un Runner Agent dans Studio, créez et suivez des tâches liées depuis un même fil, inspectez les étapes d'exécution et les Skills, et partagez des instantanés en lecture seule.
---

**My Sessions** vous permet d'échanger directement dans l'interface web de Studio avec un agent de code (Runner Agent) exécuté sur un runtime connecté. Au-delà du cadrage d'une demande isolée, l'usage le plus efficace consiste à **dédier une session à un sujet métier et à y suivre toutes les tâches associées** : explorer le code ensemble, arrêter les règles ou construire un prototype HTML, créer plusieurs tâches structurées en une seule étape, puis rester dans le même fil pour suivre l'avancement global, lever les blocages et vérifier les résultats.

Avant de commencer, votre équipe doit disposer d'au moins un [runtime](../configure/runtimes.md) en ligne et d'un [agent](../configure/agents.md) activé.

## Démarrer une session

1. Ouvrez **My Sessions** dans la barre latérale gauche, cliquez sur le bouton de nouvelle session (`+`) et sélectionnez un agent.
2. Lorsque votre échange porte sur une base de code précise, **sélectionnez le projet cible sous la zone de saisie avant d'envoyer le premier message** (le projet est verrouillé dès l'envoi du premier message ; ouvrez une nouvelle session pour travailler sur un autre projet).
3. Saisissez votre demande ou votre question et envoyez. Vous pouvez joindre du texte, des images ou des fichiers ; les messages envoyés pendant que l'agent répond sont automatiquement mis en file d'attente.

![Démarrez une nouvelle conversation dans My Sessions en choisissant un agent et un projet](https://static-docs.nocobase.com/v3/studio/sessions-start-en-20261225.webp)

```prompt
Explique-moi comment la notation des fournisseurs est actuellement calculée dans ce projet. Commence par décrire les règles existantes sans modifier de code.
```

Cliquer sur **Ask Agent** en haut à droite de n'importe quelle page projet ou tâche ouvre une session préchargée avec le contexte de cette page.

## Changer d'agent ou de runtime

Vous pouvez ajuster les ressources d'exécution en cours de session tout en conservant l'intégralité de l'historique et des tâches liées :

- **Choisir un runtime** : cliquez sur le nom du runtime à côté de la zone de saisie, sélectionnez une autre machine en ligne et confirmez. Si des modifications locales non poussées existent sur la machine précédente, demandez à l'agent de pousser la branche avant de basculer.
- **Changer d'agent** : attendez la fin du tour en cours et des messages en file, puis sélectionnez un autre modèle ou un autre outil de code.
- **Runtime d'origine hors ligne** : par défaut, la session attend le retour en ligne de la machine initiale, ou vous pouvez cliquer sur **Switch runtime** pour basculer immédiatement sur un autre runner disponible.
- **Aucun agent disponible** : vérifiez qu'un runtime est en ligne, que l'outil de code y est connecté et que l'agent ciblé est activé.

## Créer des tâches depuis une session

Une fois les règles métier, les critères d'acceptation (et l'éventuel prototype HTML) validés, demandez au Runner Agent de transformer l'échange en une ou plusieurs tâches structurées :

```prompt
Transforme les évolutions de notation et les règles d'approbation de commandes convenues en tâches distinctes, sans les démarrer pour le moment.
```

![Échangez sur les besoins avec un Runner Agent pendant que le panneau de droite suit les tâches liées et la consommation](https://static-docs.nocobase.com/v3/studio/sessions-active-en-20261225.webp)

- **Relire et démarrer** : vérifiez les titres, règles et critères d'acceptation générés, puis cliquez sur **Start** pour les confier à l'Agent coordinateur — ou laissez-les dans le **Backlog** pour les lancer plus tard.
- **Lier des tâches existantes** : saisissez `#<task-ID>` dans un message pour rattacher des tâches existantes à la session (par exemple `#PM-308 #PM-302 #PM-303`). Vous pouvez également revenir à tout moment vers la session d'origine depuis le panneau de propriétés d'une tâche.
- **Sessions vs tâches formelles** : un Runner Agent peut inspecter et même éditer du code dans une session (demandez-lui explicitement si vous souhaitez pousser une branche ou ouvrir une PR), mais toute évolution produit formelle gagne à être transformée en tâche afin de bénéficier des tableaux d'équipe, de la revue inter-modèles et de la [validation et fusion](../use/accept.md).
- **Identifiants Git dans les sessions** : lorsqu'un projet est sélectionné, l'agent utilise **autorisation Git personnelle → connexion d'équipe / d'organisation** et ignore la connexion Git locale du runner. Les identifiants déjà présents sur le runner ne servent que si aucun projet n'est sélectionné ou pour accéder à des dépôts non connectés dans Studio. Voir [Ordre des identifiants Git](../configure/git.md#git-credential-order).

## Inspecter les détails d'exécution

Dépliez le résumé d'exécution au-dessus de n'importe quelle réponse d'agent (par exemple « Ran 3 commands ») pour consulter chaque commande exécutée, le détail des appels d'outils et les [Skills](../project/skills.md) chargés par l'agent — pratique pour vérifier le respect des conventions d'équipe. La barre latérale droite récapitule en continu la consommation de tokens et le coût estimé de la session.

![Dépliez les étapes d'exécution d'un agent pour examiner les commandes et l'avancement des tâches liées](https://static-docs.nocobase.com/v3/studio/sessions-process-en-20261225.webp)

## Gérer les tâches liées

Lorsqu'un sujet métier couvre plusieurs tâches, inutile de naviguer en permanence entre les vues projet et les listes de tâches — suivez tout directement dans **My Sessions** :

- **Suivre l'avancement du sujet d'un coup d'œil** : la liste de sessions à gauche affiche pour chaque session le nombre de tâches liées accompagné d'une barre d'état segmentée (chaque segment reflète l'état d'une tâche). Utilisez les filtres **Needs me** et **In progress** en haut pour vous concentrer sur les sujets qui attendent votre intervention.
- **Demander une synthèse dans le fil** : demandez au Runner Agent de résumer l'ensemble des tâches liées à la session — ce qui est terminé, en cours, ou en attente de décision ou de validation — avec les prochaines étapes recommandées.
- **Parcourir et ouvrir depuis la barre droite** : la barre latérale droite liste toutes les tâches liées au sujet avec leur statut en temps réel (**In Review**, **In Progress**, **Done**, etc.). Cliquez sur une tâche pour voir ses détails ou accédez directement à sa page complète pour ouvrir un aperçu en direct, fusionner une PR ou consulter l'historique des exécutions.

## Partager un instantané

Les sessions sont privées par défaut et s'exécutent avec vos propres permissions (les tâches créées depuis une session héritent des permissions normales du projet). Si vous souhaitez qu'un collègue relise un cadrage ou une synthèse de diagnostic, cliquez sur **More (`...`) › Share** en haut à droite, puis sélectionnez des membres précis ou copiez un lien de partage :

![Partagez un instantané en lecture seule de la session avec des membres sélectionnés ou via un lien](https://static-docs.nocobase.com/v3/studio/sessions-share-en-20261225.webp)

Les destinataires accèdent à une vue en lecture seule de la conversation arrêtée au moment du partage (hors tour encore en cours). Les messages ultérieurs ne sont pas exposés automatiquement ; partagez à nouveau dès que vous souhaitez actualiser l'instantané.

## Archiver des sessions

Archivez les sessions inactives avec la touche <kbd>E</kbd>, et restaurez-les à tout moment depuis **Archived** en bas à gauche. Par défaut, Studio **supprime automatiquement les sessions archivées après 30 jours**. Consignez les règles métier et décisions durables dans les tâches, la [Base de connaissances](../project/knowledge-base.md) ou la [Mémoire de projet](../project/project-memory.md).
