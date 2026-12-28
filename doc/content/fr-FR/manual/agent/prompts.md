---
title: Prompts courants
metaDescription: Modèles de prompts en langage naturel pour créer une application, concevoir des fonctionnalités, réaliser des prototypes HTML, relire du code, passer le relais entre sessions, mettre à niveau et déployer.
---

Remplacez les éléments entre chevrons par vos propres détails métier. Vous n'avez pas besoin d'indiquer de noms de tables internes ni de contrats d'implémentation.

## Créer une application

```prompt
Lis https://docs.nocobase.com/fr-FR/manual/start/create-and-start/ et crée une application NocoBase 3 locale dans ce répertoire avec le modèle par défaut et SQLite. Démarre-la puis partage l'URL locale et les identifiants de connexion initiaux.
```

## Discuter la conception et rédiger une note de conception (optionnel)

Mettez-vous d'accord sur les règles métier avant d'écrire le moindre code :

```prompt
Je souhaite construire un <nom du système>. N'écris pas encore de code — travaillons d'abord ensemble sur la conception.
<2 à 3 phrases décrivant les rôles et les flux principaux>
Pose-moi les décisions à trancher sous forme de questions regroupées, avec ta recommandation pour chacune.
```

Pour les projets plus conséquents, enregistrez si besoin la conception validée comme référence :

```prompt
Synthétise la conception validée dans docs/design.md : rôles, données principales, flux, pages, permissions, plan de livraison par phases et critères d'acceptation.
Indique son chemin dans AGENTS.md afin que les prochaines sessions puissent s'y référer avant toute modification.
```

## Construire d'abord un prototype HTML (recommandé)

Avant de passer au code applicatif, demandez à votre agent de code un prototype HTML interactif en un seul fichier que vous pouvez ouvrir dans le navigateur pour caler rapidement la mise en page et les interactions :

```prompt
Ne modifie pas encore le code de l'application. À partir de la conception de <nom du module> que nous venons de valider, génère un prototype HTML interactif en un seul fichier (par exemple prototypes/<module>.html) avec des données d'exemple réalistes couvrant la vue liste, les filtres, le tiroir de détail et le formulaire de création.
Je vais l'ouvrir dans le navigateur pour examiner la mise en page et les interactions avant de lancer l'implémentation.
```

Itérez directement sur les détails visuels :

```prompt
L'orientation du prototype me convient. Ajuste ces trois points avant de le figer :
1. <Colonnes ou filtres à ajouter ou retirer dans la liste>
2. <Champs à regrouper dans la vue de détail et emplacement des boutons d'action>
3. <Messages de validation du formulaire ou comportement des champs dépendants>
```

Une fois validé, passez à l'implémentation réelle :

```prompt
Le prototype HTML est validé. Implémente le backend, le frontend, les permissions et les tests complets dans cette application NocoBase en reprenant la mise en page, les champs et les interactions du prototype.
```

## Demander une fonctionnalité et valider le plan avant exécution

```prompt
<Qui l'utilise et quel objectif métier elle sert>
<Règles clés : qui peut voir quels enregistrements, quelles actions sont sensibles et quelles alertes ou quels flux s'appliquent>
Ne modifie pas encore le code — liste ce que tu prévois de changer, les points encore ouverts et la façon dont tu vérifieras le résultat.
```

## Poser des questions et diagnostiquer un problème

En cas de doute sur une capacité, un paramètre ou une erreur, commencez par une demande en lecture seule (voir [Demandez d'abord à votre agent de code](ask-coding-agent.md)) :

```prompt
J'ai une question au sujet de <capacité ou configuration>. D'après ce projet, indique-moi si cela est pris en charge et quels changements sont nécessaires. Réponds uniquement, ne modifie aucun fichier.
```

```prompt
Connecté avec le compte <compte>, l'exécution de <étapes> déclenche une erreur : <coller le journal ou le symptôme>. Diagnostique la cause racine et propose un correctif avant de modifier le code.
```

## Signaler une anomalie et lancer une revue croisée entre modèles

Appuyez-vous sur des faits précis lorsqu'un comportement pose problème :

```prompt
<Fonctionnalité> présente un problème : connecté en tant que <compte>, après <étapes>, j'obtiens <résultat observé> au lieu de <résultat attendu>. Corrige le problème et revérifie avec le même compte.
```

Avant de committer un changement important, ouvrez une session distincte avec un modèle d'un autre fournisseur :

```prompt
Relis les modifications non committées actuelles au regard de AGENTS.md. Vérifie les frontières de permissions, l'intégrité des données et les problèmes potentiels. Liste tes constats par niveau de gravité sans modifier le code.
```

## Passer le relais entre sessions et pérenniser les règles

Enchaînez proprement dans une nouvelle session :

```prompt
Lis AGENTS.md, les éventuelles notes de conception et les derniers commits, puis résume ce qui est terminé et ce qu'il reste à faire. Ensuite, implémente : <prochaine exigence>.
```

Consignez les conventions récurrentes en tant que règles de projet :

```prompt
Enregistre cette règle dans .agents/rules/<sujet>.md et référence-la dans AGENTS.md en précisant quand elle s'applique :
<convention métier ou d'ingénierie>
```

## Mettre à niveau et déployer

Mettre à niveau NocoBase :

```prompt
Mets à niveau cette application vers la dernière version de NocoBase. Présente-moi d'abord un plan de mise à niveau — couvrant les fichiers de modèle, les plugins et les éventuelles surcharges éjectées — et attends ma confirmation. Après la mise à niveau, exécute tous les tests et vérifie que les données existantes restent intactes.
```

Déployer sur un serveur avec Docker :

```prompt
Déploie cette application pour la première fois avec Docker sur <utilisateur>@<serveur>, dans le répertoire <chemin>, avec l'URL publique https://<domaine>/main/.
Conserve la configuration et les données dans le répertoire de déploiement afin que les recréations de conteneurs préservent les données. Je fournirai le mot de passe administrateur séparément — ne l'écris jamais dans le code ni dans les rapports.
Après le déploiement, vérifie la connexion, la lecture/écriture métier et la persistance après recréation du conteneur, puis liste ce qu'il reste à finaliser (comme HTTPS).
```

## Documentation associée

- Workflow itératif, prototypes HTML et revues croisées entre modèles : [Développement continu et collaboration](workflow.md)
- Vérifier la réutilisation des capacités intégrées et les limites de personnalisation locale : [Réutiliser et personnaliser les capacités intégrées](built-in-capabilities.md)
- Options de déploiement en production et mises à niveau de version : [Vue d'ensemble du déploiement en production](../operations/deployment/overview.md), [Mise à niveau de version](../operations/upgrade.md)
