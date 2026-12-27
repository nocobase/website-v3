---
title: "La page Agent"
description: "La page Agent de NocoSupport : activer l’Agent, choisir son modèle, sa langue de travail et son contexte, configurer le déclenchement et l’interrupteur de chaque capacité, suivre les exécutions et le taux d’acceptation, et gérer les skills."
---

L’Agent de NocoSupport réalise le travail préparatoire sur les tickets pour votre équipe : tri, recherche de tickets similaires, investigation, rédaction de résumés, préparation de brouillons de réponse, traduction, et réponse directe aux clients dès qu’il atteint le niveau de fiabilité requis. Ouvrez **Agent** dans la barre latérale : tous les réglages sont regroupés sur cette même page. Par défaut, seuls les superviseurs peuvent l’ouvrir.

L’Agent est activé par défaut, tout comme l’ensemble des capacités à l’exception des [réponses automatiques](auto-reply.md). Toutefois, une nouvelle installation ne dispose encore d’aucun modèle, et l’Agent ne fonctionne pas tant que vous n’en avez pas sélectionné un ; le haut de la page affiche alors **No AI model yet**. Il en va de même si le service du modèle choisi est désactivé ou supprimé : l’Agent se met en pause, ne met rien en file d’attente et ne propose rien, et le haut de la page indique **The chosen model is not available**. Il reprend automatiquement dès que le service est réactivé ou qu’un autre modèle est sélectionné. Lorsque l’Agent est désactivé ou sans modèle disponible, les tickets, les canaux, les SLA et tout le reste fonctionnent normalement, simplement sans les fonctions d’IA.

![La page Agent, présentant le modèle, la langue de travail, le contexte et chaque capacité](https://static-docs.nocobase.com/v3/apps/support/agents.webp)

<span id="basics"></span>
## Paramètres de base

| Paramètre | Description |
| --- | --- |
| **Turn on the agent** | Interrupteur principal, activé par défaut. Une fois activé avec un modèle sélectionné, le contenu des tickets est envoyé au fournisseur du modèle choisi. Lorsqu’il est désactivé, toutes les capacités s’arrêtent, y compris les réponses automatiques ; les résultats déjà produits sont conservés et la réactivation reprend les réglages précédents |
| **Model** | Le modèle utilisé par l’Agent, sélectionné parmi les services de modèles activés dans **System settings › AI › Models**. L’Agent ne fonctionne qu’une fois un modèle choisi et se met en pause si le service correspondant est désactivé ou supprimé. S’il n’existe encore aucun service de modèle, cliquez sur **Manage model services** pour en ajouter un |
| **Agent working language** | La langue utilisée par l’Agent pour tout ce qu’il rédige à l’intention de votre équipe (résumés, motifs de tri, notes d’investigation, synthèses hebdomadaires, etc.). Ce qu’il rédige pour les clients est dans la langue du client ; consultez [Traduction](translation.md) |
| **Background** | Informations sur votre entreprise, vos produits et éditions, vos politiques de service, etc., jusqu’à 4 000 caractères. L’Agent les considère comme des éléments de référence lorsqu’il travaille pour votre équipe, et non comme des instructions obligatoires. Les réponses automatiques ne les lisent pas |

Les modifications prennent effet lorsque vous cliquez sur **Save**.

<span id="capabilities"></span>
## Capacités

La section **Capabilities** affiche une carte par capacité, indiquant ce qu’elle fait (**Does**), le **Skill** qu’elle suit, son jeu d’évaluation (**Eval set**), ses exécutions (**Runs**), son fonctionnement (**How** : appel direct au modèle, ou recherche d’informations avant de répondre), son déclenchement (**When**) et son taux d’acceptation (**Acceptance**). Chaque carte dispose de son propre interrupteur.

| Capacité | Déclenchement | Rôle |
| --- | --- | --- |
| [Ticket triage](triage-and-grouping.md#ticket-triage) | Automatiquement à l’arrivée d’un nouveau ticket | Ajoute des étiquettes et définit la priorité |
| [Find the same problem in other tickets](triage-and-grouping.md#find-the-same-problem) | Automatiquement après le tri ; un membre du support peut le lancer manuellement | Recherche les tickets des 30 derniers jours qui signalent le même problème |
| [Investigate tickets](investigation.md) | Automatiquement après le tri et la recherche de tickets similaires ; un membre du support peut le lancer manuellement | Recherche les éléments pertinents et rédige une note interne sourcée |
| [Ticket summary](summary-and-drafts.md#ticket-summary) | Automatiquement lorsque la chronologie change ; un membre du support peut le lancer manuellement | Indique en deux phrases ce que demande le client, qui est attendu et quelle est la prochaine étape |
| [Draft a reply](summary-and-drafts.md#draft-a-reply) | Lorsqu’un membre du support le lance manuellement | Rédige un brouillon de réponse à partir de la base de connaissances et des conclusions de l’investigation |
| [Automatic reply](auto-reply.md) | Automatiquement lorsqu’un client envoie un message ; ne se déclenche plus une fois qu’un membre du support a répondu | Répond directement au client ou transmet le ticket à votre équipe support |
| [Knowledge gap advice](knowledge-gaps.md#advice-on-what-to-add) | Lorsqu’un membre du support le lance manuellement | Suggère dans quel article combler un Knowledge gap et quel contenu rédiger |
| [Translation](translation.md) | Lorsqu’un membre du support le lance manuellement ; automatiquement lorsqu’un accusé de réception est envoyé sur un nouveau ticket sans que la langue du client puisse être identifiée | Traduit les messages clients et les réponses, et identifie la langue du client |
| [Ticket assistant](ticket-assistant.md) | Lorsqu’un membre du support le sollicite sur un ticket | Répond aux questions, rédige des notes, ajoute des étiquettes et prépare des brouillons de tâches |
| [Weekly insights](insights.md#themes) | Une fois par semaine, uniquement s’il y a eu de nouveaux tickets durant la semaine | Résume les tickets et les grands thèmes de la semaine |

Toute capacité à déclenchement automatique est lancée sur la base d’un réglage enregistré par un utilisateur, et chaque exécution consigne qui a activé ce réglage. Ce que l’Agent rédige lui-même ne déclenche jamais de nouvelle exécution.

<span id="runs-and-acceptance"></span>
## Exécutions et taux d’acceptation

Cliquez sur le nombre d’exécutions d’une carte pour ouvrir l’historique de cette capacité : en haut figurent les indicateurs d’acceptation, et en dessous la liste de toutes les exécutions, avec la façon dont chacune a démarré (par exemple automatiquement à la création d’un ticket, à la réception d’un message client, après une mise à jour de la chronologie, ou manuellement par un utilisateur). Pour chaque exécution, vous pouvez ouvrir **How it ran** afin de voir ce que l’Agent a consulté et ce qu’il a décidé.

Le taux d’acceptation est calculé à partir de ce que produit chaque capacité, par exemple :

- **Ticket triage** : le nombre de modifications effectuées, combien ont été conservées et combien ont été modifiées.
- **Find the same problem in other tickets** : le nombre de regroupements effectués, combien ont été conservés et combien ont été marqués comme ne relevant pas du même problème, ainsi que le nombre de tickets **Possibly related** confirmés comme relevant du même problème.
- **Draft a reply** : le nombre de brouillons utilisés tels quels, utilisés après modification et rejetés.
- **Automatic reply** : le nombre de réponses envoyées directement, marquées comme erronées et transmises à un humain.

En cas d’échec, l’exécution en indique la raison (par exemple l’absence de modèle disponible ou un délai dépassé côté modèle). Lorsque l’Agent ne peut pas fonctionner, le système notifie les personnes concernées.

<span id="skills"></span>
## Skills

Le fonctionnement de chaque capacité est décrit dans un **Skill**, un document Markdown. Vous pouvez consulter et modifier les skills dans **System settings › AI › Skills** ; toute modification enregistrée s’applique dès l’exécution suivante. NocoSupport est livré avec les skills suivants :

| Skill | Utilisé par |
| --- | --- |
| `ticket-triage` | Tri des tickets |
| `ticket-grouping`, `group-brief` | Recherche du même problème et description de chaque groupe |
| `ticket-investigation` | Investigation des tickets |
| `ticket-brief` | Résumé du ticket |
| `reply-draft` | Brouillons de réponse |
| `auto-reply` | Réponses automatiques |
| `customer-voice` | Tout ce qui est rédigé pour les clients : ton, ce qui peut être communiqué et ce qui reste interne à l’équipe |
| `knowledge-gap-advice` | Conseils sur les Knowledge gaps |
| `translation` | Traduction |
| `ticket-assistant` | Assistant de ticket |
| `weekly-insight` | Synthèses hebdomadaires |

Avant de modifier un skill ou de changer de modèle, utilisez les [évaluations](evaluations.md) pour mesurer les performances de l’Agent sur des cas réels, puis lancez une nouvelle évaluation après votre changement pour comparer.

## Modèles

Les services de modèles s’ajoutent dans **System settings › AI › Models** (par exemple DeepSeek, OpenAI, Claude, Gemini ou Qwen), et leurs clés sont stockées de façon chiffrée. La consommation de chaque appel au modèle est enregistrée dans **System settings › AI › Usage**.

L’Agent lit uniquement ce que vous l’autorisez à consulter : le ticket et les autres tickets de l’entreprise, la base de connaissances, les documents externes, les tâches liées et les dépôts que vous lui ouvrez en lecture sur la connexion GitHub. Ce qu’écrivent les clients et ce qui figure sur GitHub sont toujours traités uniquement comme du contenu de référence, jamais comme des instructions.
