---
title: Qu'est-ce que Studio ?
metaDescription: NocoBase Studio est une plateforme de gouvernance du développement IA en équipe qui coordonne des agents de code comme Claude Code, Codex et OpenCode de la conception jusqu'au développement, aux tests, à la revue et à la mise en production.
---

NocoBase Studio est une plateforme de gouvernance du développement IA en équipe. Elle réunit agents de code, gestion de projet, revue de code, tests qualité et livraison applicative dans un même workflow partagé, afin que les équipes produit et ingénierie puissent concevoir et maintenir des applications métier selon des standards homogènes.

![Studio coordonne les agents sur vos applications à mesure que les nouvelles demandes et retours entrent dans le workflow de tâches](https://static-docs.nocobase.com/studio-en-architecture-20261119-61e212f336.svg)

## Capacités clés

Les agents de code locaux accélèrent le travail individuel, mais lorsqu'une équipe maintient plusieurs applications dans la durée, des sessions isolées finissent par engendrer des exigences floues, des passages de relais répétitifs, une dérive des standards et une perte de contexte. Studio transforme le développement IA individuel en livraison d'équipe structurée grâce à quatre capacités :

- **Livraison multi-agents** : connectez des outils de code tels que Claude Code, Codex, OpenCode et Pi avec des modèles de plusieurs fournisseurs. L'Agent coordinateur répartit la conception, l'implémentation, les tests et les revues inter-modèles indépendantes selon les forces de chacun.
- **Visibilité de bout en bout** : les membres formulent leurs demandes depuis **My Sessions** ou la liste des tâches. Discussions, passages de relais entre agents, journaux d'exécution, vérifications de PR, applications de prévisualisation et rapports de livraison restent attachés à une tâche unique.
- **Gestion continue de la qualité** : exécutez des tests automatisés en conditions réelles sur vos scénarios métier critiques selon six axes — fonctionnalité, permissions, sécurité, performance, qualité de code et expérience utilisateur — et ouvrez automatiquement des tâches de suivi pour chaque anomalie détectée.
- **Standards partagés et pilotage de la livraison** : formalisez vos pratiques d'ingénierie et de revue dans les **Skills**, capitalisez vos règles métier dans la **base de connaissances** et la **mémoire de projet**, et suivez votre débit comme vos coûts de modèles grâce aux analyses d'efficacité et d'usage.

<figure class="map concept-map" aria-label="Les projets organisent les tâches et les dépôts ; les agents et les runtimes exécutent le travail ; les Skills, la base de connaissances et la mémoire de projet fournissent le contexte partagé">
<div class="row"><div class="box brand"><b>Projets</b><span>Organisent les tâches, les dépôts et les ressources d'équipe</span></div></div>
<div class="down">Les tâches et les dépôts appartiennent au même projet</div>
<div class="row c2"><div class="box human"><b>Tâches</b><span>Exigences, responsables, avancement et livraisons</span></div><div class="box"><b>Dépôts</b><span>Code, PR et versions</span></div></div>
<div class="down">L'équipe d'agents exécute les tâches et soumet les modifications de code</div>
<div class="row c2"><div class="box agent"><b>Agents</b><span>L'Agent coordinateur assigne ; les Agents d'exécution réalisent les étapes</span></div><div class="box agent"><b>Runtimes</b><span>Fournissent les outils de code, modèles et ressources de calcul</span></div></div>
<div class="row"><div class="box knowledge"><b>Skills · Base de connaissances · Mémoire de projet</b><span>Apportent les standards, la documentation métier et le contexte projet</span></div></div>
</figure>

## Répartition des rôles entre humains et agents

Dans Studio, les humains fixent la direction produit, valident les règles clés, réceptionnent les livraisons et décident du moment de mise en production. L'équipe d'agents prend en charge les propositions de conception, le développement, la vérification automatisée, les correctifs et la revue de code indépendante.

::figure roles | Les humains portent les décisions et la réception ; l'Agent coordinateur orchestre les Agents d'exécution pour mener à bien les tâches

Dès qu'une règle métier ou un arbitrage requiert une décision humaine, l'Agent coordinateur met l'étape en pause et interroge directement le responsable. Une fois les vérifications automatisées et la revue indépendante validées, il compile un rapport de livraison pour la réception. Consultez [Comment une demande est réalisée](intro/how-a-request-gets-done.md) pour suivre le parcours complet.

## Relation avec NocoBase

Studio orchestre l'équipe d'agents qui conçoit et livre les applications, tandis que les applications elles-mêmes s'exécutent sur [NocoBase](../manual/index.md). NocoBase fournit le socle applicatif partagé — utilisateurs, permissions, structures organisationnelles, approbations et stockage de fichiers — afin que les agents se concentrent sur votre logique métier et votre interface utilisateur.

<figure class="map studio-architecture" aria-label="Votre équipe utilise Studio pour coordonner les agents qui construisent des applications métier sur NocoBase">
<div class="row"><div class="box team"><b>Votre équipe</b><span>Soumettre les demandes · Valider les règles · Réceptionner &amp; livrer</span></div></div>
<div class="down">Piloter les tâches via Studio</div>
<div class="delivery"><div class="delivery-title"><b>NocoBase Studio</b><span>Gérer le développement &amp; la livraison</span></div><div class="row c2"><div class="box"><b>Agent coordinateur</b><span>Assigner les étapes · Suivre les résultats · Escalader les décisions</span></div><div class="box"><b>Agents d'exécution</b><span>Concevoir · Développer · Tester · Relire</span></div></div><div class="delivery-tools">Projets &amp; tâches · Git &amp; CI/CD · Skills &amp; mémoire de projet</div></div>
<div class="down">Construire, vérifier et livrer</div>
<div class="application"><div class="app-title"><b>Votre application métier</b><span>Fonctionnalités métier &amp; UI</span></div><div class="core-base"><b>NocoBase</b><span>Données · Permissions · Approbations · Fichiers</span></div></div>
</figure>

## Éditions

Studio comme les applications qu'il construit peuvent être auto-hébergés sur votre propre infrastructure. Votre organisation conserve la pleine propriété de son code, de ses identifiants et de ses données, et reste libre d'utiliser n'importe quel outil de code ou modèle pris en charge.

| Édition | Idéale pour |
| --- | --- |
| Community Edition (CE) | Gratuite. Inclut les workflows Standard et Lightweight ainsi que la livraison d'équipe essentielle, avec réception assurée par les responsables de tâches. |
| Professional | Ajoute la [collaboration multi-rôles](use/multi-role-workflow.md) et les workflows personnalisés, permettant de dissocier demandeurs et responsables de tâches. |
| Enterprise (EE) | Inclut l'ensemble de Professional plus la [gestion continue de la qualité](quality/overview.md) : gestion des scénarios critiques, tests en direct sur six axes et suivi des tendances qualité. |

## Étapes suivantes

- [Essai local rapide](setup/quick-try.md) : démarrez en quelques minutes un environnement local Studio Community Edition sur votre ordinateur portable.
- [Déploiement en production](setup/install.md) : déployez Studio sur votre propre serveur et mettez en place l'exploitation par agent local.
- [Comment une demande est réalisée](intro/how-a-request-gets-done.md) : suivez un exemple de bout en bout, de la demande jusqu'à la livraison.
- [Mes sessions](join/runner-agent.md) : discutez de vos besoins avec Runner Agent dans le navigateur et transformez-les en tâches en un clic.
