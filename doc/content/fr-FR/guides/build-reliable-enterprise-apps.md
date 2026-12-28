---
title: Construire des applications d'entreprise fiables avec NocoBase 3
metaDescription: NocoBase Core est le socle open source pour développer et exécuter des systèmes métier avec l'IA, et NocoBase Studio est la plateforme de gouvernance où humains et agents développent ensemble.
deprecated: true
---

## Introduction

Lorsque vous laissez un agent générer un système métier par « vibe-coding », une première version sort généralement très vite, puis les problèmes suivants apparaissent :

1. Les permissions, workflows, approbations et autres capacités fondamentales doivent être reconstruits de zéro, au risque d'être peu fiables ou de casser facilement.
2. Chaque nouveau modèle, nouvel intervenant ou nouvelle session introduit une façon différente d'écrire le code, et l'architecture finit par dériver.
3. Lorsque de nombreuses tâches avancent en parallèle, les humains peinent à suivre et à confirmer tous les messages et changements des agents.
4. Le contexte des besoins, les règles métier et les enseignements tirés s'éparpillent entre les sessions et se perdent dès qu'un membre ou un agent change.

Pour résoudre ces difficultés, NocoBase 3 introduit [NocoBase Core](https://www.nocobase.com/core/) et [NocoBase Studio](https://www.nocobase.com/studio/). Ils permettent aux entreprises de développer rapidement leurs propres applications métier à l'ère des agents IA tout en évitant ces écueils. En s'appuyant sur un cas de gestion des actifs informatiques, ce tutoriel couvre le parcours complet : préparation de l'environnement, développement et déploiement avec Core, puis collaboration en équipe dans Studio. Si vous souhaitez simplement faire tourner votre première application en 15 minutes, commencez par [Développer votre première application](../getting-started/develop-your-first-app.md).

## Core : le socle open source pour développer et exécuter des systèmes métier avec l'IA

**Les capacités transverses n'ont plus à être reconstruites ni revérifiées de zéro.** Plus de 30 capacités courantes — utilisateurs et permissions, données et fichiers, workflows et validations, messagerie, IA et agents — sont prêtes à l'emploi, maintenues et mises à niveau par NocoBase. Pour la liste des capacités, consultez [NocoBase Core](../core/using-plugins/overview.md).

**Une architecture unique et un ensemble cohérent de conventions.** Une nouvelle application dispose d'une structure fixe où les pages, les API, les migrations et les tests ont chacun leur emplacement. `AGENTS.md` et les Skills livrées avec les paquets précisent où placer le code métier et quelles capacités réutiliser telles quelles. Quel que soit le développeur, le modèle ou la session, l'agent développe toujours selon les mêmes standards. Consultez [Structure du projet](../core/developing-apps/project-structure.md).

Vous pouvez voir quelles capacités Core utilise une application dans **System settings › App foundation**. Consultez [Socle applicatif](../core/using-plugins/application-support/foundation.md).

![App foundation : les capacités Core utilisées par l'application](https://static-docs.nocobase.com/20261030-itam-lite-ego-preview-foundation-2x.webp)

## Studio : la plateforme de gouvernance où humains et agents développent ensemble

**L'équipe d'agents fait avancer le travail de manière autonome.** Claude Code, Codex et d'autres outils de code rejoignent Studio sous forme d'équipe d'agents. L'Agent coordinateur répartit la conception, le développement, les tests et la revue selon les points forts de chaque agent, et plusieurs tâches progressent en parallèle, chacune sur sa propre branche. Pour chaque tâche, vous voyez d'un coup d'œil son avancement, qui y travaille et quelle est l'étape suivante.

**Les humains prennent les décisions clés.** Un travail n'arrive jusqu'à un humain qu'après avoir passé les tests et la revue. Les intervenants lisent le rapport de livraison, examinent les captures d'écran et testent l'aperçu, puis valident ou renvoient pour correction. Les experts métier qui ne codent pas peuvent également formuler des demandes, arbitrer les règles et valider directement les livraisons.

**Les méthodes et l'expérience restent dans l'équipe.** Les Skills formalisent les méthodes de travail, la base de connaissances rassemble les documents métier et la mémoire de projet conserve ce que les agents ont appris, afin que la personne ou l'agent suivant puisse reprendre le relais sans perte de contexte. Consultez [Qu'est-ce que Studio](../studio/index.md).

Core suffit à lui seul pour développer et mettre en production une application complète. Adoptez Studio dès que votre équipe mène plusieurs projets de front ou que vos collègues métier souhaitent participer directement.

> [!NOTE] Éditions de Studio
> Studio Community Edition est gratuit : aucune édition commerciale n'est nécessaire pour réaliser l'ensemble du parcours de collaboration d'équipe et de livraison de la Partie 2. Les capacités avancées telles que les workflows multi-rôles et personnalisés, les approbations de déploiement et la gestion de la qualité sont proposées dans les éditions Professional et Enterprise. Consultez [Tarifs](https://www.nocobase.com/pricing/).

## L'exemple du tutoriel : la gestion des actifs informatiques

Nous l'appellerons ITAM ci-dessous. L'entreprise met à disposition des employés des ordinateurs portables et des écrans ; elle doit savoir où se trouve chaque équipement, qui l'utilise et quel est son statut, et certaines demandes d'équipement nécessitent une approbation. Trois rôles interviennent :

| Rôle | Actions dans le système |
| --- | --- |
| Employé | Consulte les équipements qui lui sont attribués et soumet des demandes d'équipement |
| Support IT | Traite les demandes d'équipement, remet et récupère les équipements et tient leur statut à jour |
| Gestionnaire d'actifs | Maintient le registre des équipements, approuve les demandes et organise les inventaires |

La Partie 1 construit le registre des équipements, les demandes d'équipement avec approbation ainsi que les permissions des trois rôles. La Partie 2 confie à l'équipe d'agents le développement de l'inventaire des équipements et invite le gestionnaire d'actifs à participer directement.

Le code du tutoriel est disponible dans [nocobase/docs-examples-v3](https://github.com/nocobase/docs-examples-v3/tree/main/apps/itam-lite). Pour découvrir un système de gestion des actifs informatiques plus complet, consultez la [démo en ligne NocoITAM](https://solutions.nocobase.com/itam/).

## Feuille de route du tutoriel

### Pour commencer

1. [Construire des applications d'entreprise fiables avec NocoBase 3](build-reliable-enterprise-apps.md) : cette page.
2. [Préparer votre environnement de développement](../manual/start/create-and-start.md) : installer Node.js, pnpm et Git.
3. [Choisir un agent et un modèle](../manual/start/create-and-start.md) : sélectionner un outil de code et un modèle.

### Partie 1 : Construire une application avec Core

4. [Créer l'application](create-app.md) : demander à l'agent de créer l'application, de la démarrer, de vous connecter et d'effectuer le premier commit.
5. [Rédiger d'abord un document de conception](write-a-design-doc.md) : définir ce que doit faire ITAM avec l'agent et le consigner dans un document de conception.
6. [Première fonctionnalité : le registre des équipements](first-feature-devices.md) : saisir, rechercher et suivre le statut des équipements.
7. [Demandes d'équipement et approbation](requests-and-approval.md) : les employés soumettent des demandes d'équipement et les équipements sont remis après approbation.
8. [Rôles et permissions](roles-and-permissions.md) : définir ce que chacun des trois rôles peut voir et faire.
9. [Valider le travail de l'agent](accept-agent-work.md) : vérifier ce que l'agent livre et demander des corrections.
10. [Déployer l'application](deploy.md) : déployer l'application sur un serveur.

### Partie 2 : Utiliser Studio en équipe

11. [Intégrer le projet dans Studio](bring-into-studio.md) : connecter le dépôt de code ITAM à un projet Studio.
12. [Confier une demande à l'équipe d'agents](agent-team-request.md) : faire développer l'inventaire des équipements par l'équipe d'agents.
13. [Impliquer les collègues métier](business-colleagues.md) : inviter le gestionnaire d'actifs à soumettre des demandes, répondre aux questions et valider les livraisons.
14. [Capitaliser les méthodes et l'expérience](capture-knowledge.md) : consigner les méthodes et les connaissances métier dans les Skills, la base de connaissances et la mémoire de projet.
15. [Mettre en production](release.md) : déployer dans un environnement de test, créer un tag de version et déployer sur vos propres serveurs.

### Bonnes pratiques

- [Affiner les demandes et travailler au quotidien dans Studio](best-practices.md) : habitudes pratiques pour clarifier les demandes, interroger Studio sur un projet et recueillir des exigences claires auprès d'autres équipes.
- [Exploiter Studio avec un agent local](../studio/admin/local-agent-ops.md) : connecter votre poste de travail à Studio et à chaque hôte d'exécution afin qu'un agent de code local puisse intégrer des machines, inspecter les journaux et corriger des incidents.
- [Optimiser les runtimes Studio pour le travail multi-agents](../studio/configure/runtime-tuning.md) : réglages système et systemd ainsi que colocalisation multi-agents sur un même hôte pour augmenter le débit, réduire la consommation de ressources et éviter le gaspillage de tokens.

### Annexe

- [Prompts courants](../manual/agent/prompts.md) : tous les prompts utilisés dans le tutoriel regroupés au même endroit.
- [Mettre à niveau NocoBase Core](../core/developing-apps/upgrade-nocobase-core.md) : mettre à niveau Core vers la dernière version à l'aide de la Skill de mise à niveau.
