---
title: Présentation de la qualité
metaDescription: Découvrez comment le module Qualité de Studio Enterprise Edition vérifie en continu les projets selon quatre types de tests et six dimensions, maintient les scénarios clés et complète les contrôles de PR.
---

Le module **Qualité** (**Quality**) permet aux équipes de vérifier en continu chaque projet selon des standards explicites et mesurables. Les agents exécutent des outils de test éprouvés dans des environnements isolés, le serveur Studio analyse directement les sorties brutes des outils (JUnit, SARIF, audits de dépendances, Lighthouse, etc.) pour produire les rapports de livraison et de dimension, et les constats sont regroupés par cause racine en tâches de suivi que les tests ultérieurs revérifient une fois les correctifs fusionnés.

La gestion de la qualité est disponible dans Studio **Enterprise Edition**. Accédez-y depuis **Develop › Quality** dans la barre latérale ou via l'onglet **Quality** d'un projet, organisé en six vues : **Overview**, **Testing issues**, **Core scenarios**, **Follow-ups**, **Metrics** et **Settings**.

![Flux complet de test qualité](https://static-docs.nocobase.com/studio-guide-flow-en-20261127-9b41b1faf872.svg)

![Sélectionnez une fenêtre de 7, 30 ou 90 jours pour suivre le volume de tests, les constats ouverts et l'évolution du taux de réussite](https://static-docs.nocobase.com/studio-guide-en-quality-20261127-974c6ade0ca0.webp)

<span id="test-types"></span>

## Quatre types de tests

Chaque exécution crée une tâche de test. Chaque dimension prépare son propre environnement isolé et ses données de test sur un Runner, s'exécute en parallèle et renvoie ses résultats afin d'assembler un rapport de livraison consolidé :

| Type | Périmètre | Déclenchement |
| --- | --- | --- |
| Quotidien (Daily) | Tâches métier récemment terminées et pas encore testées | Planification quotidienne dès que le nombre de tâches terminées atteint le seuil configuré |
| Version (Release) | Tâches en attente non encore livrées en production | Déclenchement manuel, ou automatique lorsque le nombre de nouvelles tâches en attente atteint le seuil défini |
| Projet (Project) | Scénarios clés et base de code complète de tout le projet | Déclenchement manuel, ou planifié chaque semaine ou chaque mois |
| Personnalisé (Custom) | Tâches terminées sélectionnées manuellement, ou l'ensemble de la base de code du projet | Déclenchement manuel, avec choix des dimensions par exécution |

Pour activer les déclenchements automatiques, consultez [Paramètres qualité](settings.md#settings-by-test-type). Pour lancer des tests manuellement et suivre les exécutions, consultez [Lancer des tests](runs.md).

<span id="six-dimensions"></span>

## Six dimensions

Studio intègre six dimensions natives — Fonctionnel, Permissions, Sécurité, Performances, Qualité du code et Expérience utilisateur — chacune dotée de critères de réussite explicites par défaut et d'outils de test concrets. Les vérifications impossibles à exécuter faute d'environnement, de compte ou de jeu de données sont signalées en toute transparence comme **Unverified** et ne sont jamais comptées comme réussies. Les projets peuvent personnaliser leurs standards en remplaçant le Skill d'une dimension ou en ajoutant des dimensions personnalisées dans [Paramètres qualité](settings.md#customize-dimension-standards).

| Dimension | Ce qui est vérifié | Critères de réussite par défaut | Outils principaux |
| --- | --- | --- | --- |
| Fonctionnel (Functional) | Scénarios des tâches métier, scénarios clés et suites de tests automatisés | Scénarios de tâche en échec = 0 ; scénarios clés en échec = 0 ; échecs de tests dus à des défauts produit = 0 | Vitest, Playwright, navigateur |
| Permissions (Permissions) | Blocage des accès non authentifiés, accès non autorisés en lecture/écriture entre rôles, contrôles positifs et déclarations de permissions des endpoints | Contournements sans authentification = 0 ; lectures non autorisées = 0 ; écritures non autorisées = 0 ; échecs de contrôles positifs = 0 ; endpoints non déclarés = 0 | Moteur universel de permissions, Vitest |
| Sécurité (Security) | Vulnérabilités de dépendances, secrets exposés dans le code et l'historique Git, revue sécurité du code source et analyse des réponses API | Vulnérabilités critiques/élevées de dépendances = 0 ; secrets exposés = 0 ; constats critiques/élevés de revue source = 0 ; alertes élevées d'analyse passive = 0 | pnpm audit, gitleaks, Agent, OWASP ZAP |
| Performances (Performance) | Taille initiale du bundle de page, latence P95 et taille des réponses API, nombre de requêtes SQL par requête et requêtes lentes | JS initial ≤ 2 Mo ; API P95 ≤ 500 ms (10 échantillons par endpoint) ; corps de réponse API ≤ 500 Ko ; requêtes SQL par requête ≤ 20 ; requête SQL la plus lente ≤ 50 ms (`EXPLAIN`) | Lighthouse, autocannon, PostgreSQL |
| Qualité du code (Code quality) | Taux de duplication, fonctions à forte complexité cognitive, fichiers et dépendances inutilisés, dépendances circulaires et revue de conception modulaire | Duplication ≤ 3 % ; nouvelles fonctions avec complexité cognitive > 15 = 0 (> 50 signalé comme critique) ; nouveaux fichiers inutilisés = 0 ; nouvelles dépendances inutilisées = 0 ; nouvelles dépendances circulaires = 0 ; constats élevés de revue par agent = 0 | jscpd, eslint-plugin-sonarjs, knip, dependency-cruiser, Agent |
| Expérience utilisateur (User experience) | Standards d'interface desktop et mobile, qualité d'interaction et accessibilité | Évalué selon les standards UI du projet avec étapes de reproduction et captures d'écran ; les violations **Must** sur une même page sont regroupées en un seul défaut, tandis que les recommandations **Should** figurent dans le rapport | Navigateur, axe |

Précisions complémentaires :

- **Isolation des tests de sécurité** : les analyses de sécurité s'exécutent uniquement sur l'environnement isolé démarré pour le test et n'interagissent jamais avec votre production ni avec les systèmes internes de l'équipe. Les contournements de contrôle d'accès relèvent de la dimension Permissions.
- **Référence de qualité du code** : Studio compare par rapport à un commit de référence afin d'isoler les problèmes nouvellement introduits tout en continuant à suivre la dette technique préexistante dans le rapport et les tâches de nettoyage. Lors du tout premier test sans référence antérieure, tous les constats sont comptés comme nouveaux. Le linting et la vérification de types restent assurés par la CI du dépôt.

<span id="scenarios"></span>

## Scénarios clés

Chaque scénario clé décrit un objectif métier critique et son résultat attendu — par exemple : « Les fournisseurs suspendus ne peuvent pas créer de nouvelles commandes. » Ouvrez **Quality › Core scenarios** dans votre projet pour parcourir chaque scénario par module métier avec son résultat attendu et son dernier statut de vérification.

![Scénarios clés organisés par module avec leur dernier statut de vérification](https://static-docs.nocobase.com/studio-en-quality-scenarios-20261111-normal-2x.webp)

Les scénarios clés sont enregistrés dans `.nb-studio/scenarios/` au sein du dépôt du projet : ils bénéficient ainsi de la même revue de code et du même versionnage que le code applicatif.

<span id="maintain-core-scenarios"></span>

## Maintenir les scénarios clés

L'inventaire des scénarios dans `.nb-studio/scenarios/` évolue en continu au fil du développement et des tests :

- **Consulter et auditer** : ouvrez **Quality › Core scenarios** pour examiner tous les scénarios, résultats attendus et derniers résultats de vérification regroupés par module.
- **Rester synchronisé automatiquement** : les agents mettent à jour les scénarios impactés lors des tâches de développement courantes, et les tests Projet complètent les scénarios manquants tout en nettoyant automatiquement les entrées obsolètes.
- **Ajouter des règles métier explicites** : dès qu'une exigence de conformité critique ou un cas limite apparaît, mentionnez-le dans la description ou les commentaires d'une tâche afin que l'agent l'ajoute à l'inventaire des scénarios clés pour les futurs tests de non-régression.

Configurez la langue utilisée pour les nouvelles descriptions de scénarios dans [Paramètres qualité](settings.md#scenario-language).

## Comment Qualité complète les contrôles de PR

- **Contrôles de PR et CI** : garde-fous rapides sur une pull request isolée — vérification de types, linting, tests unitaires et validation du build avant fusion pour garder la branche principale saine. Voir [Contrôles](../configure/checks.md).
- **Qualité** : vérification à l'échelle du système après l'intégration de plusieurs tâches ou avant une mise en version — couvrant les parcours métier de bout en bout, l'application des permissions entre rôles, l'analyse sécurité, les tests de charge réels et les audits UX, avec tâches de suivi et indicateurs de tendance.

Pour démarrer :

1. Configurez les déclencheurs et dimensions dans [Paramètres qualité](settings.md) (les déclenchements automatiques sont désactivés par défaut sur les nouveaux projets).
2. Lancez votre première exécution et suivez son déroulement dans [Lancer des tests](runs.md).
3. Examinez les preuves, validez l'exécution et traitez les constats dans [Rapports de test](reports.md).
