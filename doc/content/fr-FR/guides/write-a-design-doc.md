---
title: Rédiger d'abord un document de conception
metaDescription: "Discutez de la conception d'ITAM avec l'agent et conservez le document de conception dans le dépôt, puis formulez chaque demande suivante en termes métier : qui l'utilise, que faire et quelles règles appliquer."
---

Ne demandez pas à l'agent de générer l'ensemble du système en une seule phrase. « Construis un système de gestion des actifs informatiques » laisse des dizaines de questions métier ouvertes, et l'agent n'aura d'autre choix que de deviner à votre place. Travaillez d'abord la conception avec l'agent, consignez-la dans un document versionné dans le dépôt, puis appuyez chaque demande suivante sur cette référence.

## 1. Discuter de la conception avec l'agent

Ouvrez une nouvelle session dans le répertoire `itam-lite` :

```prompt
Je souhaite construire un système léger de gestion des actifs informatiques. N'écris pas encore de code ; définissons d'abord la conception ensemble.
Trois rôles : les employés demandent des équipements, les gestionnaires d'actifs approuvent les demandes et le support IT remet les équipements et les enregistre dans le registre.
Pose-moi des questions sur tout ce que je dois trancher, un groupe de questions à la fois, avec ta recommandation pour chacune.
```

L'agent pose un groupe de questions à la fois. Ce tutoriel a retenu les décisions suivantes :

| Question de l'agent | Décision |
| --- | --- |
| Quels champs possède un équipement ? Les numéros d'inventaire et de série sont-ils uniques ? | Le numéro d'inventaire est obligatoire et unique ; le numéro de série est facultatif |
| Quelles demandes nécessitent une approbation ? | Les ordinateurs portables et les téléphones nécessitent une approbation, ainsi que toute demande d'une personne ayant déjà 2 équipements en service. Les administrateurs peuvent ajuster ces deux règles |
| Qui approuve et qui remet l'équipement ? | Tout gestionnaire d'actifs peut approuver, sauf ses propres demandes ; le support IT choisit un équipement en stock à remettre |
| Que peuvent voir les employés ? | Uniquement leurs propres demandes et les équipements qui leur sont attribués |
| Qu'est-ce qui est hors périmètre pour cette version ? | Achats, réparations, inventaires, mise au rebut, retours, approbation multi-niveaux, import et export |
| Existe-t-il un design system d'entreprise ? | Non, utiliser les conventions de design intégrées à NocoBase 3 |

Si votre entreprise dispose de son propre design system (couleurs, polices, règles de composants), placez les fichiers dans le dépôt et signalez-les à l'agent dès cette étape.

## 2. Rédiger le document

```prompt
Rédige la conception validée dans docs/design.md : rôles, données, workflows, pages, permissions, ainsi qu'un plan de livraison étape par étape avec les critères d'acceptation pour chaque étape.
Référence ce document dans AGENTS.md : lis-le avant toute évolution métier ; lorsqu'une demande modifie la conception, mets d'abord le document à jour avant de toucher au code.
```

Le document produit par l'agent est [docs/design.md](https://github.com/nocobase/docs-examples-v3/blob/main/apps/itam-lite/docs/design.md) dans le dépôt d'exemples. Sa dernière section découpe le développement en trois étapes, qui correspondent exactement aux trois pages suivantes :

| Étape | Livrables | Terminé lorsque |
| --- | --- | --- |
| 1 Registre des équipements | Table des équipements, API et pages | Vous pouvez créer, modifier et rechercher des équipements ; un numéro d'inventaire en double affiche un message à côté du champ ; les données persistent après actualisation |
| 2 Demandes et approbation | Demandes, workflow, notifications, gestion des workflows | Une demande d'ordinateur portable est approuvée puis remise par le support IT, et l'équipement passe à En service dans le registre ; une demande d'écran passe directement à Prêt pour remise ; les personnes concernées reçoivent des messages intégrés à l'application |
| 3 Rôles et permissions | Trois rôles et leurs périmètres de données | En vous connectant avec chacun des trois comptes, ce que vous voyez et pouvez faire correspond à la matrice de permissions ; les appels API hors du périmètre d'un rôle sont refusés |

Relisez le document et demandez à l'agent de corriger tout point inexact.

Pour une démarche encore plus structurée, vous pouvez utiliser [OpenSpec](https://github.com/Fission-AI/OpenSpec) (chaque évolution formalisée en proposition, conception et tâches) ou [superpowers](https://github.com/obra/superpowers) (exploration, planification, puis exécution).

## 3. Couvrir trois points dans chaque demande ultérieure

Le document de conception couvre l'ensemble du système. Une demande ponctuelle couvre trois points en termes métier :

- Qui l'utilise.
- Quelle action réaliser.
- Les règles : qui peut faire quoi et quelles données ne doivent pas être modifiées.

Voici une même demande formulée de deux façons :

```prompt
Les équipements doivent pouvoir être retournés.
```

```prompt
Ajoute une action « Retourner » dans le registre des équipements.
Le support IT clique sur Retourner sur un équipement En service et renseigne le lieu de retour ; l'équipement repasse En stock et son utilisateur attribué est vidé.
Seuls le support IT et les gestionnaires d'actifs peuvent retourner un équipement, jamais les employés. Les équipements En stock, En réparation ou Mis au rebut ne peuvent pas être retournés.
```

Avec la première formulation, l'agent doit deviner qui est autorisé à effectuer un retour et comment le statut évolue. Avec la seconde, il applique les règles sans supposer et propose un plan beaucoup plus clair.

Pour les demandes plus importantes, demandez d'abord un plan à l'agent et ne lancez l'implémentation qu'après votre confirmation :

```prompt
Ne modifie pas encore le code. Liste les parties touchées par cette évolution, les questions que je dois trancher et la façon dont tu prévois de vérifier le résultat.
```

Pour savoir comment rédiger vos demandes et réceptionner les résultats, consultez [Poursuivre le développement de votre application](../getting-started/develop-your-first-app.md#refine-and-continue-developing).

**Terminé lorsque** : le dépôt contient `docs/design.md`, ce fichier est référencé dans l'index d'`AGENTS.md`, et le document se termine par un plan de livraison étape par étape accompagné de critères d'acceptation pour chaque étape.
