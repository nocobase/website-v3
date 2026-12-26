---
title: Demandez d'abord à votre agent de code
metaDescription: "À chaque question sur NocoBase, erreur rencontrée, inspection de votre application ou changement de configuration ou de mise en page, commencez par interroger l'agent de code dans le répertoire de votre projet."
---

Lorsque vous développez ou maintenez une application NocoBase, **dès que vous rencontrez un point inconnu, que vous ne trouvez pas un réglage, que vous faites face à une erreur ou que vous souhaitez modifier le comportement de l'application, commencez par demander à l'agent de code dans le répertoire de votre projet.**

Votre dépôt contient déjà les conventions du projet, les Skills, le code source, la configuration et les journaux d'exécution. Parce que l'agent de code connaît à la fois votre version exacte de NocoBase et l'état réel de votre application, ses réponses correspondent directement à votre projet plutôt qu'à des hypothèses génériques.

## Quand poser la question en premier

Exprimez-vous en langage naturel — vous n'avez pas besoin de mémoriser les noms de paquets ni les commandes CLI :

### 1. Vérifier si une capacité est prise en charge et comment la configurer

```prompt
Est-ce que NocoBase prend en charge le SSO avec Microsoft Entra ID ? Quels identifiants dois-je préparer dans Entra au préalable ? Réponds uniquement, ne modifie aucun fichier pour l'instant.
```

```prompt
Je souhaite faire passer cette application de SQLite à PostgreSQL. Qu'est-ce qui doit changer et comment migrer les données existantes ? Donne-moi d'abord la marche à suivre.
```

### 2. Inspecter l'état actuel de votre application

```prompt
Inspecte ce projet et indique-moi quels plugins intégrés sont activés, ainsi que les pages, actions et portées par ligne dont dispose actuellement le rôle sales_rep sur Orders.
```

### 3. Diagnostiquer une erreur ou un comportement de permissions inattendu

Collez le message d'erreur exact, le journal terminal ou une capture d'écran, et laissez l'agent remonter jusqu'à la cause racine dans le code et la configuration :

```prompt
En me connectant en tant que commercial et en ouvrant la page Orders, j'obtiens une erreur 403. Voici le journal serveur : <coller l'erreur>.
Identifie la cause racine et explique comment la corriger avant de modifier le code.
```

### 4. Modifier la mise en page, importer des données ou effectuer une maintenance

```prompt
Je souhaite remplacer la barre latérale gauche par défaut par une barre de navigation supérieure et passer le thème sur une palette bleu marine professionnelle. Propose-moi d'abord un plan.
```

```prompt
J'ai placé l'annuaire de l'entreprise dans org-roster.csv à la racine du projet. Inspecte ses colonnes et montre-moi un aperçu de l'import avant d'écrire dans Departments et Users.
```

## Trois bons réflexes

1. **Demandez d'abord en lecture seule** : terminez vos questions d'exploration ou de diagnostic par **« Réponds / diagnostique d'abord, ne modifie aucun fichier »** afin que l'agent inspecte le projet avant toute intervention.
2. **Fournissez trois éléments pour les bugs** : **le compte utilisé + les étapes exactes + le texte d'erreur ou une capture d'écran**. Cela suffit généralement à identifier le problème en un seul échange.
3. **Ne partagez jamais de secrets dans le chat** : ne collez pas de mots de passe de base de données, de clés API de LLM ni de secrets SSO dans vos prompts. Demandez plutôt à l'agent quel fichier de configuration ou quelle variable d'environnement renseigner, puis saisissez la valeur vous-même.

## Étapes suivantes

- Découvrez la boucle complète de prototypage, d'itération et de revue croisée : [Développement continu et collaboration](workflow.md)
- Voyez comment les capacités intégrées sont réutilisées et personnalisées : [Réutiliser et personnaliser les capacités intégrées](built-in-capabilities.md)
- Récupérez des modèles prêts à copier selon chaque étape du cycle de travail : [Prompts courants](prompts.md)
