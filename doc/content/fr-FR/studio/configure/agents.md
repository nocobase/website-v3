---
title: Configurer l'équipe d'agents
metaDescription: Configurez les Agents d'exécution de l'espace de travail, leurs descriptions de capacités et leur niveau de raisonnement, ainsi que l'Agent coordinateur, les principes d'attribution et les limites d'exécutions par commentaire.
---

Dès qu'un runtime passe en ligne, chaque couple **Outil de code · Modèle** qu'il déclare peut être configuré comme agent au sein de votre équipe. Définir clairement les points forts, le niveau de raisonnement, les modèles de l'Agent coordinateur et les principes d'attribution garantit que la planification, le développement, la revue de code indépendante et le débogage soient systématiquement confiés au modèle le plus adapté.

## Ajouter des Agents d'exécution

Ouvrez **Agent Management › Agents** dans la barre latérale. Les modèles courants remontés par un nouveau runtime sont ajoutés et activés automatiquement. Pour en ajouter d'autres, cliquez sur **Add Agent**, sélectionnez un modèle déclaré et décrivez ses points forts.

![Points forts de l'équipe d'agents, runtimes disponibles et niveau de raisonnement](https://static-docs.nocobase.com/studio-en-agents-20261111-normal-2x.webp)

- **Portée du runtime** : **Where it runs** liste les runtimes proposant ce modèle. Un agent disponible uniquement sur un runtime personnel travaille exclusivement pour le propriétaire de ce runtime et n'est jamais attribué aux autres membres.
- **Statut et désactivation** : si un modèle affiche un avertissement de configuration ou de version, connectez-vous ou mettez à jour l'outil sur l'hôte Runner puis relancez une vérification — voir [Runtimes](runtimes.md). Désactivez l'option **Enabled** pour ne plus assigner de nouvelles tâches à un agent, et cochez **Show disabled** pour le réactiver ultérieurement. Si un modèle disparaît de la liste, vérifiez l'authentification de l'outil et la connectivité du runtime.

## Descriptions des capacités

Lors de l'édition d'un agent, rédigez une description précise dans le champ **Good at**. L'Agent coordinateur s'appuie directement sur ces descriptions pour orienter chaque étape :

| Domaine de spécialité | Exemple de description |
| --- | --- |
| Conception et revue | Propositions d'architecture, investigations complexes et revue de code indépendante |
| Développement de fonctionnalités | Implémentation standard de fonctionnalités, évolutions transverses et refactorisation |
| Petites modifications | Correctifs ciblés, ajout de tests et analyse d'échecs CI |

Plus vos descriptions sont précises, plus le routage devient prévisible — évitant de mobiliser des modèles lents ou coûteux sur des retouches mineures.

## Niveau de raisonnement

Sélectionnez un niveau **Reasoning effort** pour chaque modèle dans l'éditeur d'agent. L'Agent coordinateur respecte strictement le niveau configuré et ne le surcharge jamais :

- Attribuez un niveau de raisonnement élevé aux agents chargés de la conception d'architecture, du débogage complexe ou de la revue de code indépendante afin de détecter les cas limites subtils.
- Attribuez un niveau de raisonnement modéré aux agents chargés de l'implémentation courante, de la couverture de tests ou des petits correctifs afin d'équilibrer vitesse et coût.

## Configurer l'Agent coordinateur

Tous les projets d'un espace de travail partagent un même Agent coordinateur chargé de découper les étapes, d'assigner les Agents d'exécution et de synthétiser les livraisons. Cliquez sur **Settings** dans la carte **Lead Agent** en haut de **Agent Management › Agents** :

![Sélectionner les modèles de premier choix et de secours de l'Agent coordinateur](https://static-docs.nocobase.com/studio-en-coordinator-20261111-normal-2x.webp)

- **Premier choix et secours** : sélectionnez un modèle solide en planification et raisonnement comme **First choice**, et définissez un modèle **Fallback** si un second modèle est disponible.
- **Bascule automatique** : si le modèle principal patiente dans la file au-delà du délai configuré (120 secondes par défaut), un modèle de secours disponible prend automatiquement le relais. Si aucun runtime en ligne ne prend en charge le modèle principal, Studio sollicite immédiatement le modèle de secours afin qu'aucune tâche ne reste bloquée.

## Principes d'attribution

Configurez **Assignment principles** dans le panneau **Settings** de l'Agent coordinateur afin de préciser quel Agent d'exécution privilégier pour chaque catégorie de travail. Les étapes et standards propres à chaque projet sont encadrés par les [Workflows](../project/workflows.md) et les [Skills](../project/skills.md) ; consultez [Fonctionnement de l'équipe d'agents](../intro/agent-team.md) pour le modèle de coordination complet.

Par exemple, pour coordonner avec Codex tout en implémentant avec Claude Code : définissez Codex en **First choice** de l'Agent coordinateur, décrivez les points forts de l'agent Claude Code comme l'implémentation de fonctionnalités et les tests, puis indiquez dans **Assignment principles** que les étapes de développement et de tests doivent être confiées en priorité à Claude Code. Ne modifier que le modèle principal de l'Agent coordinateur sans définir de principes d'attribution laisse encore Codex recevoir des étapes de développement.

## Limite d'exécutions par commentaire

Dans le panneau **Settings** de l'Agent coordinateur, configurez **Task run limit** pour plafonner le nombre d'exécutions d'agent déclenchées automatiquement par des commentaires sur une même tâche au cours d'une fenêtre glissante de 24 heures (20 par défaut).

Lorsqu'une tâche atteint ce plafond, Studio suspend les exécutions automatiques suivantes et avertit le responsable de la tâche afin d'éviter toute boucle incontrôlée qui épuiserait vos quotas. Consultez [Suivre l'avancement](../use/follow-progress.md) pour diagnostiquer et relancer une tâche en pause.
