---
title: Agents métier
metaDescription: "Utilisez et composez les agents métier intégrés dans NocoBase 3 : intégrez l'IA dans des boutons, formulaires, tâches planifiées/événements en arrière-plan ou widgets personnalisés au-delà du tiroir de chat par défaut, avec les socles Model services et Runtimes et des garde-fous stricts de permissions."
---

Les **agents métier** sont des briques IA composables directement intégrées à votre application NocoBase 3, sans interface de chat séparée ni couche d'authentification supplémentaire à développer. Vous pouvez les greffer à n'importe quel écran, bouton, formulaire ou flux en arrière-plan pour interroger des données en direct, pré-contrôler une validation, rédiger une réponse client, traduire un contenu en un clic ou mener un diagnostic en plusieurs étapes.

Trois propriétés les distinguent des outils de chat autonomes : ils **comprennent le contexte métier en temps réel**, ils **ne dépassent jamais les permissions de l'utilisateur actif** (en respectant chaque rôle et chaque portée par ligne), et **les actions sensibles se mettent en pause pour attendre une confirmation humaine** avant exécution (tandis que les décisions critiques restent strictement réservées aux humains).

- **Entrée par défaut** : cliquez sur l'icône de chat en haut à droite (ou appuyez sur `⌘J` / `Ctrl+J`) depuis n'importe quelle page pour ouvrir le panneau latéral ; déployez sur `/main/chat` pour **My chats** ; réglez vos préférences personnelles dans **Personal settings › Agent** (`/main/me/agent`).
- **Gestion administrateur** : **System settings › AI › Agents** (`/main/settings/agents`).

## Intégrer les agents métier dans vos écrans et processus

Le panneau latéral en haut à droite n'est que l'**entrée prête à l'emploi par défaut**, pas la seule façon d'exploiter les agents métier. Lorsque vous développez vos fonctionnalités avec votre agent de code, vous pouvez intégrer des agents métier sous la forme qui sert le mieux l'usage :

| Format d'intégration | Tiroir de chat requis ? | Exemples concrets |
| --- | --- | --- |
| **Actions métier en un clic** | **Non** | Un bouton intégré **« Draft reply »** sous un e-mail client (qui consulte commandes et stocks en direct pour préparer un brouillon à valider), un bouton **« Translate »** sur des fiches produits ou tickets, **« Extract clauses »** sur un contrat, ou le **préremplissage IA de formulaire** (remplit uniquement le brouillon local ; l'humain soumet) |
| **Automatisation silencieuse en arrière-plan** | **Non** | Un point quotidien planifié à 8 h envoyé via les notifications ; une pré-analyse silencieuse dès qu'une commande entre en validation, consignant ses notes de risque directement dans l'enregistrement ; des investigations techniques asynchrones confiées à un runtime d'agent de code |
| **Widgets et assistants sur mesure** | **Au choix** | Un **assistant flottant à l'effigie de votre marque** dans un coin de l'écran, une **carte de pré-revue épinglée** au cœur d'une page de validation, ou une **barre de questions-réponses direction** sur une seule ligne en haut d'un tableau de bord — comme les composants d'interface font partie du code source modifiable de votre projet (voir [Bibliothèque de composants UI](ui-components.md)), tous les formats d'interaction sont ouverts |
| **Panneau latéral par défaut et chat plein écran** | **Prêt à l'emploi** | Cliquez sur l'icône en haut à droite (`⌘J` / `Ctrl+J`) ou sur **Ask Agent** depuis n'importe quel écran pour rattacher automatiquement l'enregistrement actif, avec pièces jointes, recherche web isolée, cartes de confirmation intégrées et partage d'instantanés en lecture seule |

### Exemple 1 : intégré directement dans un écran métier (sans tiroir de chat)

Dans la messagerie d'équipe (Team Mail), lorsqu'un client demande une date de livraison, l'Agent commercial consulte les commandes et le planning entrepôt puis rédige directement sous l'e-mail un brouillon de réponse marqué **Waiting for you** : le commercial n'ouvre jamais de panneau latéral, il relit simplement et envoie :

![Agent métier intégré dans un fil de messagerie : le Sales Agent prépare une réponse sur la livraison à partir des commandes et des stocks et la marque Waiting for you sans ouvrir de tiroir de chat](https://static-docs.nocobase.com/v3/manual/foundation/ai-maildraft.webp)

### Exemple 2 : pré-contrôle dans le panneau latéral avec confirmation intégrée

Pour une analyse interactive plus poussée, cliquez sur **Ask Agent** depuis une page de validation de commande afin d'ouvrir le panneau latéral ancré. L'Agent de validation examine automatiquement la commande, l'encours client et les stocks, puis s'arrête sur une carte **Waiting for your confirmation** avant d'exécuter une action d'écriture telle que la création d'une demande de réapprovisionnement :

![Page de détail d'une validation de commande avec l'Approval Agent dans le panneau latéral analysant la remise, l'encours client et le stock, et se mettant en pause sur une carte de confirmation avant de créer une demande de réapprovisionnement](https://static-docs.nocobase.com/v3/manual/foundation/ai-panel-context.webp)

Le passage en plein écran sur `/main/chat` conserve intacts vos brouillons non envoyés, jusqu'à 10 pièces jointes et le contexte de la page. Les modèles officiels compatibles offrent une recherche web isolée en un clic (aucune donnée métier n'est transmise aux moteurs de recherche), et les échanges terminés peuvent être partagés sous forme d'**instantanés en lecture seule** révocables avec vos collègues connectés.

![Espace plein écran My chats avec les filtres de conversations à gauche et le fil de discussion actif et les réglages de modèle à droite](https://static-docs.nocobase.com/v3/manual/foundation/agents/chat-workspace.webp)

## Chat Agent et Coding Agent

NocoBase 3 propose deux types d'agents en ligne — **Chat Agent** et **Coding Agent** — adossés à deux socles parallèles, **[Services de modèles](models.md)** et **[Runtimes](runtimes.md)**. Activez l'un ou l'autre, ou faites fonctionner les deux côte à côte :

| Type d'agent | Socle associé | Lieu d'exécution | Usages recommandés | Cycle de vie |
| --- | --- | --- | --- | --- |
| **Chat Agent** | Modèles de chat issus de **[Services de modèles](models.md)** (LLM cloud ou Ollama / vLLM sur site) | Bac à sable isolé intégré au serveur applicatif — **aucune machine supplémentaire requise** | Questions-réponses métier, actions en un clic (traduire, extraire, rédiger), requêtes filtrées par permissions, préremplissage IA de formulaires, recherche web, raisonnement structuré planifié ou événementiel | Modifiable, désactivable ou supprimable (l'historique reste consultable en lecture seule) |
| **Coding Agent** | Outils de code issus de **[Runtimes](runtimes.md)** (Claude Code, Codex, etc. sur serveurs, VM ou postes) | Machine hôte du runtime connecté | Investigations techniques en plusieurs étapes, exécution de l'App CLI, lecture/édition de code et de journaux, exécution de tests, tâches asynchrones | Modifiable ou désactivable (non supprimable) |

Les deux partagent les mêmes garde-fous de sécurité, les [Skills](skills.md), la [base de connaissances](knowledge.md) et le suivi [Consommation et tarification](usage.md).

## Mise en place et configuration

### 1. Connecter un socle

- **Démarrer rapidement avec les Chat Agents** : ajoutez un fournisseur dans **[Services de modèles](models.md)** et cochez un ou plusieurs modèles de chat. L'enregistrement crée automatiquement les **Chat Agents** correspondants, immédiatement disponibles dans le panneau de chat par défaut comme pour vos boutons métier et flux d'arrière-plan.
- **Activer des Coding Agents** : connectez un serveur, une VM ou un poste équipé d'outils de code authentifiés dans **[Runtimes](runtimes.md)**, puis cliquez sur **Add agent** sur la page **Agents** pour activer l'outil et le modèle remontés.

### 2. Configurer l'agent par défaut, l'audience et les permissions

Gérez l'ensemble des Chat Agents et Coding Agents dans **System settings › AI › Agents** :

![Page System settings › AI › Agents avec repères sur l'agent par défaut de l'équipe, les filtres de type et de statut, et la liste des Chat Agents et Coding Agents](https://static-docs.nocobase.com/v3/manual/foundation/ai-agents.webp)

1. **Agent par défaut de l'équipe (Team default Agent)** : utilisé pour les nouvelles discussions lorsqu'un membre n'a pas choisi de préférence personnelle. Seul un agent activé et ouvert à tous les membres peut être sélectionné (à défaut, le premier Chat Agent disponible est utilisé).
2. **Filtres de type et de statut** : filtrez par type Chat / Coding et par état Enabled / Disabled. Désactiver un agent le retire des nouvelles discussions tout en préservant l'historique et en permettant sa réactivation instantanée.
3. **Paramètres de l'agent** : ouvrez un agent pour configurer deux onglets :
   - **Basic settings** : nom affiché, description de spécialité (affichée dans le sélecteur pour aider les utilisateurs à choisir le bon assistant), niveau de raisonnement, **Who can chat** (tous les membres ou rôles précis), ainsi que **Web search** (Chat Agent uniquement) ou **Coding tool permission mode** (`Read and plan` / `Edit code` / `Unrestricted`, Coding Agent uniquement).
   - **Action permissions** : défini par défaut sur **Follow current user (business actions only)**, ce qui reflète les droits métier de l'appelant tout en excluant les réglages système. Passez en **Custom scope** (avec préréglages intégrés en lecture seule) pour restreindre davantage les actions autorisées.

### 3. Associer Skills et base de connaissances

- **Rattacher des procédures métier ([Skills](skills.md))** : la fiche d'un agent **ne comporte pas de sélecteur individuel de Skills**. Les Skills se rattachent par **portée** : activez **Global attachment** dans **System settings › AI › Skills** pour que chaque nouvelle conversation de Chat Agent et chaque exécution de Coding Agent reçoive automatiquement ce Skill. Pour limiter un Skill à un module, un projet ou un point d'entrée donné (comme le pré-contrôle des validations de commandes ou un bouton précis), laissez l'attachement global désactivé et demandez à votre agent de code de le lier à ce périmètre métier.
- **Connecter la documentation d'équipe ([Base de connaissances](knowledge.md))** : stockez politiques internes, guides et fichiers PDF/Office dans la base de connaissances afin que les agents recherchent et citent automatiquement les passages faisant foi dans la limite des permissions de l'appelant, sans modifier les documents sources.
- **Préférences personnelles** : chaque membre connecté peut ouvrir **Personal settings › Agent** (`/main/me/agent`) pour choisir son agent par défaut, son niveau de raisonnement et sa préférence de runtime, ainsi que consulter sa propre consommation sur 30 jours.

## Frontières de sécurité

Qu'un agent soit déclenché depuis le tiroir de chat, un bouton intégré, un widget personnalisé ou un flux d'arrière-plan, le serveur applique trois barrières strictes à chaque exécution :

1. **Intersection, jamais escalade** : les droits effectifs correspondent toujours à l'intersection des actions autorisées pour l'agent et des propres permissions de l'utilisateur actif. Ce que l'appelant ne peut ni voir ni exécuter directement reste inaccessible.
2. **Application systématique de la portée au niveau des lignes** : chaque requête est filtrée par les règles de données exactes de l'appelant : un directeur régional ne voit que les commandes de sa région, et un technicien support uniquement les tickets qui lui sont assignés.
3. **Confirmation humaine et garde-fou `humanOnly`** : les outils sensibles (envoi d'e-mail, création d'une demande de réapprovisionnement ou modification d'enregistrements critiques) se mettent en pause dans l'attente d'une validation explicite du demandeur. Les actions à haut risque marquées `humanOnly` (décision finale de validation, clôture de ticket ou modification des paramètres de sécurité) sont bloquées pour tout agent.

## Demander à votre agent de code d'intégrer des agents métier

Indiquez précisément à votre agent de code où et comment vous souhaitez faire intervenir l'IA, sans vous limiter au panneau latéral par défaut :

```prompt
Ajoute deux interactions IA légères sans ouvrir de tiroir de chat :
1. Sur les formulaires Produits et Tickets support, ajoute un bouton « Traduire » qui appelle un Chat Agent en arrière-plan pour traduire le titre et la description en anglais et remplir le brouillon non enregistré pour relecture humaine ;
2. Sous les e-mails clients entrants, fais rédiger automatiquement par le Sales Agent un brouillon de réponse basé sur l'état en direct des commandes et des stocks, marqué « Waiting for you » afin que le commercial relise et clique lui-même sur Envoyer.
```

```prompt
Ajoute un bouton « Ask Agent » sur la page de détail des validations de commande pour que l'Approval Agent charge automatiquement la commande en cours, le plafond de crédit du client et son historique de paiement afin de pré-analyser les risques et joindre ses notes.
En cas de rupture de stock, autorise-le à proposer une demande de réapprovisionnement uniquement après que le demandeur a cliqué sur Approuver dans une carte de confirmation intégrée. La décision finale d'approbation ou de rejet doit rester strictement humaine.
```

```prompt
Ajoute un avatar d'assistant repliable (« Sales Copilot ») flottant en bas à droite de l'espace Ventes pour les recherches rapides de suivi client ; planifie également un Analytics Agent qui s'exécute silencieusement chaque matin à 8 h 00 et envoie le point quotidien de chaque agence à la direction via les notifications dans l'application.
```

## Documentation associée

- Connecter des LLM cloud et locaux (socle des Chat Agents) : [Services de modèles](models.md)
- Connecter des hôtes et outils de code (socle des Coding Agents) : [Runtimes](runtimes.md)
- Gérer les procédures métier et portées d'attachement des Skills : [Skills](skills.md)
- Permettre aux agents de rechercher et citer la documentation interne selon les permissions : [Base de connaissances](knowledge.md)
- Suivre la consommation de jetons de l'équipe et l'estimation dynamique des coûts : [Consommation et tarification](usage.md)
- Personnaliser les composants front-end et mises en page : [Bibliothèque de composants UI](ui-components.md)
- Exposer les API de l'application aux clients IA externes : [CLI et MCP](cli-and-mcp.md)
- Guide développeur pour les agents, contextes et outils sur mesure : [Développer › Plugin Agents](../../core/using-plugins/agents-and-knowledge/agents.md)
