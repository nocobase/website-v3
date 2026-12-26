---
title: "Gérer les agents"
description: "Le Sales Expert de NocoCRM et ses six agents d’arrière-plan : quand ils s’exécutent, comment traiter leurs suggestions et comment les administrateurs configurent leurs modèles, skills, instructions et consignes métier."
---

NocoCRM dispose d’un agent avec lequel vous dialoguez, le [Sales Expert](assistant.md), et de six agents qui travaillent en arrière-plan. Chaque agent d’arrière-plan prend en charge un type de tâche précis et laisse ses résultats sous forme de suggestions sur lesquelles un humain doit trancher.

Ouvrez **AI › Agents** dans le menu. Le Sales Expert apparaît sous **Ask**, et les six agents de travail sous **Works in the background**. Chaque agent dispose d’une carte indiquant s’il est activé, le nombre d’exécutions en cours, son nombre d’exécutions et son taux d’acceptation sur les 30 derniers jours, ainsi que la date de sa dernière exécution. L’agent **Form capture** n’intervient que lors de la création d’une fiche ; sa carte n’affiche donc aucun de ces indicateurs.

![La page Agents, avec une carte pour le Sales Expert et pour chaque agent de travail](https://static-docs.nocobase.com/v3/apps/crm/agent-work.webp)

| Agent | Rôle |
| --- | --- |
| [Lead follow-up](lead-follow-up.md) | Analyse un lead et suggère la prochaine étape, en recherchant son entreprise sur le web si nécessaire ; propose la fusion des leads en doublon. |
| [Opportunity follow-up](opportunity-follow-up.md) | Analyse une opportunité et suggère la prochaine étape, en recherchant l’entreprise associée sur le web si nécessaire ; vérifie les conditions demandées et suggère les validations à soumettre. |
| [Approval review](approval-review.md) | Analyse une demande de validation à l’attention du valideur, avec une recommandation et un brouillon de commentaire de décision. |
| [Task preparation](task-preparation.md) | Prépare le responsable le matin d’une tâche ; structure le compte rendu de la tâche lorsque vous la terminez. |
| [Company signals](company-signals.md) | Surveille le web chaque jour pour détecter l’actualité des entreprises clientes, la consigne sur la fiche de l’entreprise et notifie les personnes concernées. |
| [Form capture](form-capture.md) | Transforme du texte collé en formulaire de nouveau lead ou de nouvelle opportunité ; préremplit une nouvelle entreprise depuis le web à partir de son seul nom. |

<span id="automatic-triggers"></span>
## Déclencheurs automatiques

La page de chaque agent liste ses déclencheurs sous **Runs automatically**, chacun doté de son propre interrupteur. L’interrupteur situé à droite du titre de la page contrôle l’ensemble de l’agent ; vous pouvez également l’activer ou le désactiver depuis sa carte. Lorsque tous les déclencheurs sont désactivés, la carte affiche **Manual only**. Par défaut, seuls les administrateurs peuvent modifier ces interrupteurs.

Tous les déclencheurs sont activés par défaut, à l’exception de **The daily check**. La vérification quotidienne s’exécute une fois chaque matin et est désactivée par défaut ; ce qu’elle contrôle est détaillé sur la page de chaque agent. L’agent **Form capture** ne possède aucun déclencheur et s’active formulaire par formulaire ; voir [Saisie de formulaires](form-capture.md#when-to-use-it).

Quel que soit l’état des interrupteurs, vous pouvez lancer un agent manuellement à tout moment : sur une fiche, cliquez sur le bouton intitulé **Run** suivi du nom de l’agent, par exemple **Run Lead follow-up**. Pour **Company signals**, cliquez sur **Check now** sous le nom de l’entreprise.

<span id="handle-suggestions"></span>
## Traiter les suggestions

Une suggestion apparaît sous forme de carte dans la chronologie de la fiche et attend sur la page [To decide](inbox.md) de son responsable.

- Le bouton d’acceptation indique précisément l’action qui sera exécutée, par exemple **Accept and plan the contact** ou **Accept and advance**. **Accept all** affiche d’abord la liste complète des actions à effectuer. Avant d’accepter, vous pouvez modifier le nom, l’horaire, le responsable et la description d’une tâche planifiée.
- **Ignore** écarte la suggestion.
- Indiquez vos ajustements dans **Tell AI what to change**, et l’agent refait la carte selon vos instructions.
- **Discuss** ouvre le [Sales Expert](assistant.md) avec cette fiche et cette carte en contexte. Aucune modification n’est effectuée.

Toute modification que vous acceptez est consignée sur la fiche en tant que proposition de l’IA confirmée par vos soins. Une carte encore non traitée est remplacée dès qu’une suggestion plus récente est générée.

<span id="models-skills-and-instructions"></span>
## Modèles, skills et instructions

Par défaut, les administrateurs configurent ces paramètres sous **Settings** sur la page d’un agent :

- **Model** : l’agent utilise le modèle sélectionné ici. Si aucun modèle n’est choisi, il utilise le premier modèle configuré dans les services de modèles. Sur la page du Sales Expert, vous choisissez plutôt les modèles autorisés dans les conversations et celui utilisé par défaut pour les nouvelles conversations ; voir [Choisir les modèles de conversation](assistant.md#choose-the-conversation-models).
- **Skills** : les skills suivis à chaque exécution. Vous pouvez en sélectionner plusieurs depuis la bibliothèque de skills. Les skills propres à l’agent sont sélectionnés par défaut ; si aucun n’est sélectionné, l’agent s’appuie uniquement sur ses instructions.
- **Instructions** : les directives que l’agent suit en priorité à chaque exécution. Les instructions modifiées peuvent être réinitialisées via **Restore the default**.

Les autres utilisateurs peuvent consulter le modèle et les skills utilisés par un agent, mais pas ses instructions, et ne peuvent pas les modifier.

Le modèle doit répondre dans un délai de 8 minutes, faute de quoi l’exécution est considérée comme en échec. Les modèles à raisonnement long ont tendance à dépasser ce délai. Si cela se produit fréquemment, optez pour un modèle plus rapide.

<span id="web-search"></span>
### Recherche web

Quatre agents effectuent des recherches sur le web : **Company signals** suit l’actualité des entreprises, **Form capture** complète les fiches des nouvelles entreprises, et **Lead follow-up** ainsi que **Opportunity follow-up** recherchent l’entreprise associée avant d’effectuer une relance. Chaque agent effectue ses recherches avec son propre modèle, et la consommation correspondante est enregistrée sous le nom de cet agent. Le [Sales Expert](assistant.md#ask-and-look-things-up) peut également rechercher sur le web dans une conversation lorsque vous activez **Search the web**, avec le modèle sélectionné dans cette conversation.

La recherche web fonctionne uniquement lorsque le service de modèle est OpenAI, Anthropic, Google, DeepSeek, Alibaba Cloud (Qwen) ou Ollama Cloud, en utilisant l’adresse officielle du fournisseur. Les recherches effectuées avec des modèles d’autres fournisseurs échouent.

<span id="business-guidance"></span>
## Consignes métier

Les consignes métier décrivent la manière dont votre entreprise vend : votre offre, vos tarifs, quand relancer et dans quels cas une validation est requise. Tous les agents, à l’exception de **Company signals**, s’appuient dessus dès le départ.

![La page Business guidance](https://static-docs.nocobase.com/v3/apps/crm/guidance.webp)

Ouvrez **System settings › AI › Business guidance** et cliquez sur **Edit** ; le bouton **Business guidance** en haut à droite de la page **AI › Agents** y mène également. Le contenu est rédigé en Markdown. Les consignes intégrées constituent un modèle de départ :

- **Company profile** : nom de votre entreprise, produits et services, éditions et tarifs, clients cibles et décideurs types. L’IA ne communique jamais à un client un tarif qui ne figure pas ici.
- **Follow-up and approvals** : délai pour contacter un nouveau lead, seuil à partir duquel un lead ou une opportunité est considéré comme à l’arrêt, moment où vérifier la date de clôture prévue, et situations dans lesquelles suggérer une demande de validation. Les délais en jours suivent [Délais](settings.md#time-limits).
- **Record boundaries** : ce que l’IA ne doit ni supposer ni promettre, et le principe selon lequel toute modification attend une confirmation humaine.

**Restore the default** rétablit le modèle d’origine ; le contenu que vous aviez rédigé ne peut pas être récupéré. Par défaut, seuls les administrateurs peuvent modifier les consignes métier.

<span id="ai-working-language"></span>
## Langue de travail de l’IA

Choisissez-la dans [Paramètres métier](settings.md#defaults), parmi les 12 langues prises en charge par l’interface. Les agents d’arrière-plan rédigent dans cette langue leurs cartes, leurs analyses de validation, les réponses structurées par l’IA et les titres de tâches, afin que les fiches générées par l’IA restent homogènes pour toute l’équipe. Tant que vous n’avez pas rédigé vos propres consignes métier, le modèle intégré suit également cette langue. Le Sales Expert répond quant à lui dans la langue dans laquelle vous lui parlez.

<span id="skills"></span>
## Skills

Un skill est une méthode suivie par un agent, rédigée en Markdown. NocoCRM est livré avec les skills suivants :

| Skill | Utilisé par |
| --- | --- |
| `lead-follow-up` | Lead follow-up |
| `opportunity-follow-up` | Opportunity follow-up, y compris les étapes commerciales et les preuves attendues à chaque étape |
| `approval-review` | Approval review, y compris les critères de validation |
| `task-preparation` | Task preparation |
| `company-signals` | Company signals |
| `form-capture` | Form capture |

Consultez-les et modifiez-les dans **System settings › AI › Skills**, ou cliquez sur le nom d’un skill depuis la page d’un agent pour l’ouvrir. Chaque enregistrement crée une nouvelle version, et vous pouvez comparer ou restaurer des versions antérieures. Dès l’enregistrement, l’agent utilise immédiatement la version active.

Lors d’une mise à niveau de NocoCRM, les skills intégrés qui n’ont jamais été modifiés sont remplacés par la nouvelle version. Dès que quelqu’un enregistre, restaure, renomme ou supprime un skill intégré, les mises à niveau n’y touchent plus.

## Performance

La section **How it did** sur la page d’un agent couvre les 7 derniers jours, les 30 derniers jours ou toute la période : **Runs**, suggestions acceptées, ignorées, en échec et **Acceptance rate** (la part des suggestions traitées qui ont été acceptées). L’agent **Company signals** affiche **Checks**, **Signals found**, **Dismissed**, **Failed checks** et **Dismiss rate**.

En dessous, **Runs** liste toutes les exécutions portant sur les fiches auxquelles vous avez accès, de la plus récente à la plus ancienne. Vous pouvez filtrer cette liste par statut, par exemple **Waiting** pour retrouver les suggestions toujours en attente de décision.

Lorsque des exécutions sont en cours, l’entrée **Agents** du menu et la carte de l’agent indiquent toutes deux leur nombre. Les appels aux modèles sont comptabilisés sous le nom de chaque agent dans **System settings › AI › Usage**.
